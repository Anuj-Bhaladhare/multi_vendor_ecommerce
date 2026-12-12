"use server";

import { revalidatePath } from "next/cache";
import { requireCustomer } from "@/features/auth/session";
import { addReview, listCustomerReviewKeys } from "@/features/reviews/api";
import { runAction, type ActionResult } from "@/lib/action";
import { requirePermission } from "@/lib/auth/permissions";
import { getStoreScope } from "@/lib/auth/scope";
import { cancelCustomerSubOrders, getCustomerOrder } from "./api";
import { changeSubOrderStatusForStore, type ChangeStatusInput, type StatusChangeResult } from "./status";

export async function cancelPackagesAction(orderNumber: number, subIds: string[]): Promise<{ ok: boolean; message: string }> {
  const viewer = await requireCustomer();
  const res = await cancelCustomerSubOrders(viewer.id, orderNumber, subIds.slice(0, 20));
  if (!res) return { ok: false, message: "We couldn’t find that order on your account." };
  revalidatePath(`/account/orders/${orderNumber}`);
  revalidatePath("/account/orders");
  if (!res.cancelled.length) return { ok: false, message: "That package is already being packed, so it can’t be cancelled. You can return it after delivery." };
  return { ok: true, message: res.cancelled.length > 1 ? "Packages cancelled" : "Package cancelled" };
}

export async function submitReviewAction(orderNumber: number, productId: string, rating: number, body: string): Promise<{ ok: boolean; message: string }> {
  const viewer = await requireCustomer();
  const r = Math.round(rating);
  if (r < 1 || r > 5) return { ok: false, message: "Choose a star rating." };
  const order = await getCustomerOrder(viewer.id, orderNumber);
  const sub = order?.subOrders.find((s) => s.items.some((it) => it.productId === productId));
  const item = sub?.items.find((it) => it.productId === productId);
  if (!order || !sub || !item) return { ok: false, message: "That item isn’t in this order." };
  if (sub.status !== "Delivered") return { ok: false, message: `You can review this once ${sub.seller} delivers it.` };
  const ref = `#${order.number}`;
  if ((await listCustomerReviewKeys(viewer.name)).includes(`${ref}:${productId}`)) return { ok: false, message: "You’ve already reviewed this item." };
  await addReview({ productId, productName: item.name, storeId: sub.storeId, seller: sub.seller, customerName: viewer.name, rating: r, body: body.trim().slice(0, 1000), variant: item.variant, date: new Date().toISOString().slice(0, 10), verified: true, orderRef: ref });
  revalidatePath(`/account/orders/${orderNumber}`);
  revalidatePath(`/product/${productId}`);
  return { ok: true, message: `Thanks — your ${r}★ review is live.` };
}

/** Seller Hub: move one of the store's sub-orders to its next status (doc §23 transitions). */
export async function changeSubOrderStatus(subOrderId: string, input: ChangeStatusInput): Promise<ActionResult<StatusChangeResult>> {
  return runAction(async () => {
    const scope = await getStoreScope();
    await requirePermission(scope, "orders.update_status");
    const result = await changeSubOrderStatusForStore({ userId: scope.userId, storeId: scope.storeId }, subOrderId, input);
    revalidatePath("/vendor/orders");
    revalidatePath(`/vendor/orders/${result.subOrderId}`);
    return result;
  });
}
