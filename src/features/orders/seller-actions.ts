"use server";

import { revalidatePath } from "next/cache";
import { requireApprovedVendor } from "@/features/auth/session";
import { updateSubOrderStatus } from "./api";
import { SUB_ORDER_STATUSES, type SubOrderStatus } from "./types";

/** Seller status change, scoped to the seller's own store; transitions are checked server-side. */
export async function updateVendorOrderStatusAction(number: number, status: SubOrderStatus): Promise<{ ok: boolean; message: string }> {
  const v = await requireApprovedVendor();
  if (!SUB_ORDER_STATUSES.includes(status)) return { ok: false, message: "Choose a valid status." };
  const err = await updateSubOrderStatus(v.storeId, Number(number), status);
  if (err) return { ok: false, message: err };
  revalidatePath(`/vendor/orders/${number}`);
  revalidatePath("/vendor/orders");
  revalidatePath("/vendor");
  return { ok: true, message: `Order #${number} marked ${status.toLowerCase()}` };
}
