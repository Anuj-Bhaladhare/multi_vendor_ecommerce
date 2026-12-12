import "server-only";

import { z } from "zod";

import type { SubOrderStatus } from "@/generated/prisma/enums";
import { ActionError } from "@/lib/action";
import { audit } from "@/lib/audit";
import { db } from "@/lib/db";
import { sumMoney } from "@/lib/money";
import { notify } from "@/lib/notifications";

// Doc §23: pending → confirmed → processing → shipped → out_for_delivery → delivered; cancel only before shipped.
// Delivery failures can be retried or sent back. Customer returns of delivered parcels go through return
// requests (open decision, CLAUDE.md §12.9), so `delivered` is final here.
export const SUB_ORDER_TRANSITIONS: Record<SubOrderStatus, readonly SubOrderStatus[]> = {
  pending: ["confirmed", "cancelled"],
  confirmed: ["processing", "cancelled"],
  processing: ["shipped", "cancelled"],
  shipped: ["out_for_delivery", "delivered", "delivery_failed"],
  out_for_delivery: ["delivered", "delivery_failed"],
  delivery_failed: ["out_for_delivery", "returned"],
  delivered: [],
  cancelled: [],
  returned: [],
};

export function canTransition(from: SubOrderStatus, to: SubOrderStatus): boolean {
  return SUB_ORDER_TRANSITIONS[from].includes(to);
}

export const changeStatusInputSchema = z
  .object({
    to: z.enum(["confirmed", "processing", "shipped", "out_for_delivery", "delivered", "delivery_failed", "cancelled", "returned"]),
    note: z.string().trim().max(500).optional(),
    cancelReason: z.string().trim().min(3).max(300).optional(),
    shipment: z.object({ carrierId: z.uuid(), trackingNumber: z.string().trim().min(4).max(64) }).optional(),
  })
  .superRefine((v, ctx) => {
    if (v.to === "cancelled" && !v.cancelReason) ctx.addIssue({ code: "custom", path: ["cancelReason"], message: "Tell the customer why it's cancelled." });
    if (v.shipment && v.to !== "shipped") ctx.addIssue({ code: "custom", path: ["shipment"], message: "Tracking is added when the package ships." });
  });
export type ChangeStatusInput = z.input<typeof changeStatusInputSchema>;

export interface StatusChangeResult {
  subOrderId: string;
  from: SubOrderStatus;
  to: SubOrderStatus;
}

const CUSTOMER_TITLE: Partial<Record<SubOrderStatus, (seller: string) => string>> = {
  confirmed: (s) => `${s} confirmed your order`,
  processing: (s) => `${s} is preparing your package`,
  shipped: (s) => `Your ${s} package has shipped`,
  out_for_delivery: (s) => `Your ${s} package is out for delivery`,
  delivered: (s) => `Your ${s} package was delivered`,
  delivery_failed: (s) => `We couldn't deliver your ${s} package`,
  cancelled: (s) => `${s} cancelled your package`,
  returned: (s) => `Your ${s} package is being returned to the seller`,
};

const SHIPMENT_EVENT: Partial<Record<SubOrderStatus, { status: "in_transit" | "out_for_delivery" | "delivered" | "exception" | "returned"; code: string; text: string }>> = {
  out_for_delivery: { status: "out_for_delivery", code: "out_for_delivery", text: "Out for delivery" },
  delivered: { status: "delivered", code: "delivered", text: "Delivered" },
  delivery_failed: { status: "exception", code: "delivery_failed", text: "Delivery attempt failed" },
  returned: { status: "returned", code: "returned_to_sender", text: "Returned to sender" },
};

/**
 * Seller changes the status of one of their sub-orders: history row, customer notification, audit,
 * delivered_at, and on cancel: restock, cancel items, reverse held ledger entries.
 */
export async function changeSubOrderStatusForStore(
  actor: { userId: string; storeId: string },
  subOrderId: string,
  rawInput: unknown,
): Promise<StatusChangeResult> {
  const id = z.uuid().parse(subOrderId);
  const input = changeStatusInputSchema.parse(rawInput);

  return db.$transaction(async (tx) => {
    const locked = await tx.$queryRaw<{ id: string }[]>`
      SELECT id FROM sub_orders WHERE id = ${id}::uuid AND store_id = ${actor.storeId}::uuid FOR UPDATE`;
    if (locked.length === 0) throw new ActionError("sub_order_not_found", "That order isn't in your store.");
    const sub = await tx.subOrder.findUniqueOrThrow({
      where: { id },
      select: {
        id: true, status: true, orderId: true, partNo: true, total: true,
        store: { select: { name: true } },
        order: { select: { id: true, orderNumber: true, customerId: true, paymentMethod: true } },
        items: { select: { id: true, productId: true, variantId: true, quantity: true, status: true, isDigital: true } },
      },
    });
    const from = sub.status;
    const to = input.to;
    if (!canTransition(from, to)) {
      throw new ActionError("invalid_transition", `An order that is ${from.replaceAll("_", " ")} can't move to ${to.replaceAll("_", " ")}.`);
    }
    const now = new Date();

    await tx.subOrder.update({
      where: { id },
      data: {
        status: to,
        ...(to === "delivered" ? { deliveredAt: now } : {}),
        ...(to === "cancelled" ? { cancelledAt: now, cancelReason: input.cancelReason, cancelledBy: actor.userId, settlementStatus: "settled" as const } : {}),
      },
    });
    await tx.subOrderStatusHistory.create({
      data: { subOrderId: id, fromStatus: from, toStatus: to, note: input.note ?? null, changedBy: actor.userId, customerNotifiedAt: sub.order.customerId ? now : null },
    });

    // Shipments
    if (to === "shipped" && input.shipment) {
      const carrier = await tx.carrier.findUnique({ where: { id: input.shipment.carrierId }, select: { id: true } });
      if (!carrier) throw new ActionError("invalid_carrier", "Choose a carrier.");
      const clash = await tx.shipment.findFirst({ where: { carrierId: carrier.id, trackingNumber: input.shipment.trackingNumber }, select: { id: true } });
      if (clash) throw new ActionError("duplicate_tracking", "That tracking number is already used on another package.");
      const shipment = await tx.shipment.create({
        data: { subOrderId: id, carrierId: carrier.id, trackingNumber: input.shipment.trackingNumber, status: "in_transit", shippedAt: now },
        select: { id: true },
      });
      await tx.shipmentEvent.create({ data: { shipmentId: shipment.id, eventCode: "shipped", description: "Shipped by the seller", occurredAt: now, source: "seller" } });
    }
    const event = SHIPMENT_EVENT[to];
    if (event) {
      const shipment = await tx.shipment.findFirst({ where: { subOrderId: id }, orderBy: { createdAt: "desc" }, select: { id: true } });
      if (shipment) {
        await tx.shipment.update({ where: { id: shipment.id }, data: { status: event.status, ...(to === "delivered" ? { deliveredAt: now } : {}) } });
        await tx.shipmentEvent.create({ data: { shipmentId: shipment.id, eventCode: event.code, description: event.text, occurredAt: now, source: "seller" } });
      }
    }

    // Cancel: restock, cancel items, reverse the held ledger entries.
    if (to === "cancelled") {
      const physical = sub.items.filter((i) => i.status === "active" && !i.isDigital && i.productId);
      const productIds = [...new Set(physical.map((i) => i.productId!))].sort();
      if (productIds.length) await tx.$queryRaw`SELECT id FROM products WHERE id = ANY(${productIds}::uuid[]) ORDER BY id FOR UPDATE`;
      for (const item of physical) {
        let balance: number;
        if (item.variantId) {
          const rows = await tx.$queryRaw<{ stock_qty: number }[]>`
            UPDATE product_variants SET stock_qty = stock_qty + ${item.quantity}, updated_at = now() WHERE id = ${item.variantId}::uuid RETURNING stock_qty`;
          await tx.$executeRaw`UPDATE products SET stock_qty = stock_qty + ${item.quantity}, stock_updated_at = now(), updated_at = now() WHERE id = ${item.productId}::uuid`;
          if (rows.length === 0) continue;
          balance = rows[0].stock_qty;
        } else {
          const rows = await tx.$queryRaw<{ stock_qty: number }[]>`
            UPDATE products SET stock_qty = stock_qty + ${item.quantity}, stock_updated_at = now(), updated_at = now() WHERE id = ${item.productId}::uuid RETURNING stock_qty`;
          if (rows.length === 0) continue;
          balance = rows[0].stock_qty;
        }
        await tx.stockMovement.create({
          data: { productId: item.productId!, variantId: item.variantId, deltaQty: item.quantity, reason: "order_cancelled", subOrderId: id, balanceAfter: balance, createdBy: actor.userId },
        });
      }
      await tx.orderItem.updateMany({ where: { subOrderId: id, status: "active" }, data: { status: "cancelled" } });
      await tx.ledgerEntry.updateMany({ where: { subOrderId: id, status: { in: ["pending", "on_hold"] } }, data: { status: "reversed" } });
    }

    // COD: cash is collected when the last live package is delivered.
    if (to === "delivered" && sub.order.paymentMethod === "cod") {
      const parts = await tx.subOrder.findMany({ where: { orderId: sub.orderId }, select: { status: true, total: true } });
      const live = parts.filter((p) => p.status !== "cancelled");
      if (live.every((p) => p.status === "delivered")) {
        await tx.payment.updateMany({
          where: { orderId: sub.orderId, provider: "cod", status: { not: "succeeded" } },
          data: { status: "succeeded", capturedAt: now, amount: sumMoney(live, (p) => p.total) },
        });
        await tx.order.update({ where: { id: sub.orderId }, data: { paymentStatus: "paid" } });
      }
    }

    if (sub.order.customerId) {
      await notify(tx, {
        userId: sub.order.customerId,
        type: "order.status_changed",
        title: CUSTOMER_TITLE[to]!(sub.store.name),
        body: to === "cancelled" ? input.cancelReason : input.note,
        linkUrl: `/account/orders/${sub.order.orderNumber}`,
        data: { orderId: sub.orderId, subOrderId: id, from, to },
      });
    }
    await audit(tx, {
      actorUserId: actor.userId, storeId: actor.storeId, action: "order.status_change", entityType: "sub_order", entityId: id,
      before: { status: from }, after: { status: to, note: input.note, cancelReason: input.cancelReason, shipment: input.shipment },
    });
    return { subOrderId: id, from, to };
  });
}
