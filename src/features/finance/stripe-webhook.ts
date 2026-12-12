import "server-only";

import { z } from "zod";

import { isStripeConfigured, stripeRequest } from "@/features/checkout/stripe";
import type { RefundStatus } from "@/generated/prisma/enums";
import { audit } from "@/lib/audit";
import type { Tx } from "@/lib/db";
import { postLedgerEntries } from "@/lib/ledger";
import { fromCents, toCents } from "@/lib/money";
import { notify } from "@/lib/notifications";
import { serializable } from "@/lib/tx";

import { reversePayoutLedger } from "./withdrawal";

// Stripe webhooks (CLAUDE.md §12.6). Every handler is idempotent: rows are found by their unique Stripe id,
// locked, and only moved forward; ledger rows are posted only on the transition that creates them.
// Stripe retries on non-2xx, so unexpected errors propagate (500) and known-irrelevant events return 200.

export interface StripeEvent {
  id: string;
  type: string;
  data: { object: unknown };
}

export interface WebhookOutcome {
  handled: boolean;
  note?: string;
}

const metadata = z.record(z.string(), z.string()).nullish().transform((m) => m ?? {});

const paymentIntentSchema = z.object({
  id: z.string(),
  amount: z.number().int(),
  amount_received: z.number().int().nullish(),
  metadata,
  last_payment_error: z.object({ code: z.string().nullish(), decline_code: z.string().nullish() }).nullish(),
});

const refundSchema = z.object({
  id: z.string(),
  amount: z.number().int(),
  status: z.string().nullish(),
  reason: z.string().nullish(),
  metadata,
});

const chargeSchema = z.object({
  id: z.string(),
  payment_intent: z.string().nullish(),
  amount: z.number().int(),
  amount_refunded: z.number().int(),
  refunds: z.object({ data: z.array(refundSchema) }).nullish(),
});

const payoutSchema = z.object({
  id: z.string(),
  arrival_date: z.number().int().nullish(),
  failure_message: z.string().nullish(),
  failure_code: z.string().nullish(),
  metadata,
});

export async function handleStripeEvent(event: StripeEvent): Promise<WebhookOutcome> {
  switch (event.type) {
    case "payment_intent.succeeded":
      return onPaymentIntent(paymentIntentSchema.parse(event.data.object), "succeeded");
    case "payment_intent.payment_failed":
      return onPaymentIntent(paymentIntentSchema.parse(event.data.object), "failed");
    case "charge.refunded":
      return onChargeRefunded(chargeSchema.parse(event.data.object));
    case "payout.paid":
      return onPayout(payoutSchema.parse(event.data.object), "paid");
    case "payout.failed":
      return onPayout(payoutSchema.parse(event.data.object), "failed");
    default:
      return { handled: false, note: `ignored ${event.type}` };
  }
}

async function findPaymentForIntent(tx: Tx, intentId: string, paymentIdHint?: string) {
  let payment = await tx.payment.findUnique({ where: { stripePaymentIntentId: intentId }, select: { id: true } });
  if (!payment && paymentIdHint && z.uuid().safeParse(paymentIdHint).success) {
    // PaymentIntent created but our update with its id didn't land: link it now.
    const byHint = await tx.payment.findFirst({ where: { id: paymentIdHint, provider: "stripe", stripePaymentIntentId: null }, select: { id: true } });
    if (byHint) {
      await tx.payment.update({ where: { id: byHint.id }, data: { stripePaymentIntentId: intentId } });
      payment = byHint;
    }
  }
  if (!payment) return null;
  await tx.$queryRaw`SELECT id FROM payments WHERE id = ${payment.id}::uuid FOR UPDATE`;
  return tx.payment.findUniqueOrThrow({
    where: { id: payment.id },
    select: { id: true, orderId: true, amount: true, status: true, order: { select: { paymentStatus: true } } },
  });
}

async function onPaymentIntent(pi: z.infer<typeof paymentIntentSchema>, outcome: "succeeded" | "failed"): Promise<WebhookOutcome> {
  return serializable(async (tx) => {
    const payment = await findPaymentForIntent(tx, pi.id, pi.metadata.payment_id);
    if (!payment) return { handled: false, note: "no payment for this PaymentIntent" };
    if (payment.status === "succeeded") return { handled: true, note: "already succeeded" };

    if (outcome === "succeeded") {
      const received = pi.amount_received ?? pi.amount;
      if (received !== toCents(payment.amount)) {
        await tx.payment.update({ where: { id: payment.id }, data: { failureCode: "amount_mismatch" } });
        console.error(`Stripe amount mismatch on payment ${payment.id}: received ${received} cents`);
        return { handled: true, note: "amount mismatch; not marked paid" };
      }
      await tx.payment.update({ where: { id: payment.id }, data: { status: "succeeded", capturedAt: new Date(), failureCode: null } });
      if (["pending", "failed", "authorized"].includes(payment.order.paymentStatus)) {
        await tx.order.update({ where: { id: payment.orderId }, data: { paymentStatus: "paid" } });
      }
      return { handled: true };
    }

    // A failed attempt; the customer can retry on the same PaymentIntent, so the order stays open.
    const code = pi.last_payment_error?.decline_code ?? pi.last_payment_error?.code ?? "payment_failed";
    await tx.payment.update({ where: { id: payment.id }, data: { status: "failed", failureCode: code.slice(0, 64) } });
    if (payment.order.paymentStatus === "pending") {
      await tx.order.update({ where: { id: payment.orderId }, data: { paymentStatus: "failed" } });
    }
    return { handled: true };
  });
}

function refundStatus(stripeStatus: string | null | undefined): RefundStatus {
  if (stripeStatus === "succeeded") return "succeeded";
  if (stripeStatus === "failed" || stripeStatus === "canceled") return "failed";
  return "pending";
}

async function onChargeRefunded(charge: z.infer<typeof chargeSchema>): Promise<WebhookOutcome> {
  if (!charge.payment_intent) return { handled: false, note: "charge has no PaymentIntent" };
  // Since API 2022-11-15 the charge payload no longer embeds refunds; list them when it doesn't.
  let refunds = charge.refunds?.data;
  if (!refunds && isStripeConfigured()) {
    const list = await stripeRequest<{ data: unknown[] }>("GET", "/refunds", { charge: charge.id, limit: 100 });
    refunds = z.array(refundSchema).parse(list.data);
  }
  if (!refunds) return { handled: false, note: "refunds not in payload and Stripe isn't configured" };

  const notes: string[] = [];
  for (const refund of refunds) {
    const note = await serializable((tx) => recordRefund(tx, charge.payment_intent!, refund));
    if (note) notes.push(note);
  }

  await serializable(async (tx) => {
    const payment = await findPaymentForIntent(tx, charge.payment_intent!);
    if (!payment || !["paid", "partially_refunded"].includes(payment.order.paymentStatus)) return;
    await tx.order.update({
      where: { id: payment.orderId },
      data: { paymentStatus: charge.amount_refunded >= charge.amount ? "refunded" : "partially_refunded" },
    });
  });
  return { handled: true, ...(notes.length ? { note: notes.join("; ") } : {}) };
}

async function recordRefund(tx: Tx, intentId: string, refund: z.infer<typeof refundSchema>): Promise<string | null> {
  const payment = await findPaymentForIntent(tx, intentId);
  if (!payment) return `refund ${refund.id}: no payment`;

  const parts = await tx.subOrder.findMany({ where: { orderId: payment.orderId }, select: { id: true, storeId: true } });
  const hinted = refund.metadata.sub_order_id;
  const part = hinted ? parts.find((p) => p.id === hinted) : parts.length === 1 ? parts[0] : undefined;
  // A multi-seller refund made outside the app (no sub_order_id) can't be attributed to a seller safely.
  if (!part) return `refund ${refund.id}: no sub_order_id for a multi-seller order; record it manually`;

  const status = refundStatus(refund.status);
  const borneBy = refund.metadata.borne_by === "platform" ? "platform" : "seller";
  const existing = await tx.refund.findUnique({ where: { stripeRefundId: refund.id }, select: { id: true, status: true } });
  if (existing) await tx.$queryRaw`SELECT id FROM refunds WHERE id = ${existing.id}::uuid FOR UPDATE`;
  if (existing?.status === "succeeded") return null;

  const amount = fromCents(refund.amount);
  const now = new Date();
  await tx.refund.upsert({
    where: { stripeRefundId: refund.id },
    create: {
      subOrderId: part.id, paymentId: payment.id, amount, status, stripeRefundId: refund.id, borneBy,
      reason: (refund.metadata.reason ?? refund.reason ?? "refund").slice(0, 500),
      processedAt: status === "succeeded" ? now : null,
    },
    update: { status, processedAt: status === "succeeded" ? now : null },
  });

  if (status === "succeeded") {
    // Ledger once, on the transition to succeeded. Funds still held stay held; otherwise it reduces the balance.
    const held = await tx.ledgerEntry.count({ where: { subOrderId: part.id, account: "store", status: "on_hold" } });
    await postLedgerEntries(tx, [
      borneBy === "seller"
        ? { account: "store", storeId: part.storeId, orderId: payment.orderId, subOrderId: part.id, entryType: "refund", amount: amount.neg(), status: held ? "on_hold" : "available", description: `Stripe refund ${refund.id}` }
        : { account: "platform", orderId: payment.orderId, subOrderId: part.id, entryType: "refund", amount: amount.neg(), status: "available", description: `Stripe refund ${refund.id}` },
    ]);
  }
  return null;
}

async function onPayout(payload: z.infer<typeof payoutSchema>, outcome: "paid" | "failed"): Promise<WebhookOutcome> {
  return serializable(async (tx) => {
    let payout = await tx.payout.findUnique({ where: { stripePayoutId: payload.id }, select: { id: true } });
    const hint = payload.metadata.payout_id;
    if (!payout && hint && z.uuid().safeParse(hint).success) {
      payout = await tx.payout.findFirst({ where: { id: hint, stripePayoutId: null }, select: { id: true } });
      if (payout) await tx.payout.update({ where: { id: payout.id }, data: { stripePayoutId: payload.id } });
    }
    if (!payout) return { handled: false, note: "no payout for this Stripe payout" };
    await tx.$queryRaw`SELECT id FROM payouts WHERE id = ${payout.id}::uuid FOR UPDATE`;
    const current = await tx.payout.findUniqueOrThrow({
      where: { id: payout.id },
      select: { id: true, status: true, storeId: true, amount: true, store: { select: { ownerUserId: true } } },
    });

    if (outcome === "paid") {
      if (current.status === "paid" || current.status === "failed" || current.status === "canceled") return { handled: true, note: `already ${current.status}` };
      await tx.payout.update({
        where: { id: current.id },
        data: { status: "paid", arrivalOn: payload.arrival_date ? new Date(payload.arrival_date * 1000) : null },
      });
    } else {
      if (current.status === "failed" || current.status === "canceled") return { handled: true, note: `already ${current.status}` };
      // Stripe can fail a payout even after payout.paid (bank rejects it), so this also undoes a paid payout.
      await tx.payout.update({
        where: { id: current.id },
        data: { status: "failed", failureReason: (payload.failure_message ?? payload.failure_code ?? "Payout failed").slice(0, 500) },
      });
      await reversePayoutLedger(tx, current.id, current.storeId);
    }

    await notify(tx, {
      userId: current.store.ownerUserId,
      storeId: current.storeId,
      type: outcome === "paid" ? "payout.paid" : "payout.failed",
      title: outcome === "paid" ? `Your $${current.amount.toFixed(2)} withdrawal was paid` : `Your $${current.amount.toFixed(2)} withdrawal failed`,
      body: outcome === "failed" ? "The amount is back in your available balance. Check your payout account details." : null,
      linkUrl: "/vendor/reports/transactions",
      data: { payoutId: current.id },
    });
    await audit(tx, {
      actorUserId: null, actorRole: "system", storeId: current.storeId, action: `payout.${outcome}`, entityType: "payout", entityId: current.id,
      before: { status: current.status }, after: { status: outcome, stripePayoutId: payload.id },
    });
    return { handled: true };
  });
}
