import "server-only";

import { z } from "zod";

import { ActionError } from "@/lib/action";
import { audit } from "@/lib/audit";
import type { Tx } from "@/lib/db";
import { postLedgerEntries } from "@/lib/ledger";
import { dec, sumMoney } from "@/lib/money";
import { serializable } from "@/lib/tx";

// Withdrawals (doc §8.10, §22): the store's available ledger balance becomes a pending payout.
// Swept entries are linked to the payout and marked paid_out; a negative `payout` entry records the
// withdrawal (wallet "already withdrawn"). If Stripe reports the payout failed, reversePayoutLedger undoes it.

export interface WithdrawalResult {
  payoutId: string;
  amount: string;
  entries: number;
}

export async function requestWithdrawalForStore(actor: { userId: string; storeId: string }): Promise<WithdrawalResult> {
  const storeId = z.uuid().parse(actor.storeId);
  return serializable(async (tx) => {
    await tx.$queryRaw`SELECT id FROM stores WHERE id = ${storeId}::uuid FOR UPDATE`;
    const account = await tx.storePayoutAccount.findUnique({ where: { storeId }, select: { payoutsEnabled: true } });
    if (!account?.payoutsEnabled) {
      throw new ActionError("payouts_not_ready", "Connect a Stripe payout account in your profile before withdrawing.");
    }
    const open = await tx.payout.findFirst({ where: { storeId, status: { in: ["pending", "in_transit"] } }, select: { id: true } });
    if (open) throw new ActionError("payout_in_progress", "You already have a withdrawal in progress.");

    const entries = await tx.$queryRaw<{ id: bigint; amount: string }[]>`
      SELECT id, amount::text AS amount FROM ledger_entries
      WHERE account = 'store' AND store_id = ${storeId}::uuid AND status = 'available' AND payout_id IS NULL
      ORDER BY id FOR UPDATE`;
    const amount = sumMoney(entries, (e) => dec(e.amount));
    if (amount.lessThanOrEqualTo(0)) throw new ActionError("nothing_to_withdraw", "There's no available balance to withdraw yet.");

    const payout = await tx.payout.create({
      data: { storeId, amount, trigger: "manual_withdraw", status: "pending", requestedBy: actor.userId },
      select: { id: true },
    });
    await tx.ledgerEntry.updateMany({ where: { id: { in: entries.map((e) => e.id) } }, data: { status: "paid_out", payoutId: payout.id } });
    await postLedgerEntries(tx, [
      { account: "store", storeId, entryType: "payout", amount: amount.neg(), status: "paid_out", payoutId: payout.id, description: "Withdrawal requested" },
    ]);

    await audit(tx, {
      actorUserId: actor.userId, storeId, action: "payout.request", entityType: "payout", entityId: payout.id,
      after: { amount: amount.toFixed(2), entries: entries.length },
    });
    return { payoutId: payout.id, amount: amount.toFixed(2), entries: entries.length };
  });
}

/** Payout failed or was cancelled: release the swept entries and net out the withdrawal entry. */
export async function reversePayoutLedger(tx: Tx, payoutId: string, storeId: string): Promise<void> {
  const withdrawal = await tx.ledgerEntry.findMany({
    where: { payoutId, entryType: "payout", status: "paid_out" },
    select: { amount: true },
  });
  if (withdrawal.length === 0) return;
  await tx.ledgerEntry.updateMany({ where: { payoutId, entryType: { not: "payout" }, status: "paid_out" }, data: { status: "available", payoutId: null } });
  await tx.ledgerEntry.updateMany({ where: { payoutId, entryType: "payout", status: "paid_out" }, data: { status: "reversed" } });
  const total = sumMoney(withdrawal, (w) => w.amount);
  await postLedgerEntries(tx, [
    { account: "store", storeId, entryType: "payout", amount: total.neg(), status: "reversed", payoutId, description: "Withdrawal failed — returned to balance" },
  ]);
}
