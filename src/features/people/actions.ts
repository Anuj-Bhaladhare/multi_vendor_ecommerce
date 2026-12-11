"use server";

import { revalidatePath } from "next/cache";
import { requireAdmin } from "@/features/auth/session";
import { PREVIEW_CUSTOMER_ID } from "./mock";
import { deleteCustomer, setCustomerStatus } from "./api";

export async function setCustomerBlockedAction(id: string, blocked: boolean): Promise<{ ok: boolean; message: string }> {
  await requireAdmin();
  if (!(await setCustomerStatus(String(id), blocked ? "Blocked" : "Active"))) return { ok: false, message: "That customer no longer exists." };
  revalidatePath("/admin/customers");
  return { ok: true, message: blocked ? "Customer blocked — sign-in and checkout are off" : "Customer unblocked" };
}

export async function deleteCustomerAction(id: string): Promise<{ ok: boolean; message: string }> {
  await requireAdmin();
  // The preview shopper backs the /account pages; deleting it would break the preview.
  if (id === PREVIEW_CUSTOMER_ID) return { ok: false, message: "The preview shopper can’t be deleted." };
  if (!(await deleteCustomer(String(id)))) return { ok: false, message: "That customer no longer exists." };
  revalidatePath("/admin/customers");
  return { ok: true, message: "Customer deleted" };
}
