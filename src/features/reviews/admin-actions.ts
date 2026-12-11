"use server";

import { revalidatePath } from "next/cache";
import { requireAdmin } from "@/features/auth/session";
import { deleteReview, listAllReviews, setReviewStatus } from "./api";

function refresh(productId?: string) {
  revalidatePath("/admin/reviews");
  revalidatePath("/vendor/reviews");
  if (productId) {
    revalidatePath(`/product/${productId}`);
    revalidatePath(`/admin/products/${productId}`);
  }
}

export async function setReviewVisibleAction(id: string, visible: boolean): Promise<{ ok: boolean; message: string }> {
  await requireAdmin();
  const r = (await listAllReviews()).find((x) => x.id === id);
  if (!r || !(await setReviewStatus(r.id, visible ? "Published" : "Hidden"))) return { ok: false, message: "That review no longer exists." };
  refresh(r.productId);
  return { ok: true, message: visible ? "Review is visible on the storefront" : "Review hidden from the storefront" };
}

export async function deleteReviewAction(id: string): Promise<{ ok: boolean; message: string }> {
  await requireAdmin();
  const r = (await listAllReviews()).find((x) => x.id === id);
  if (!r || !(await deleteReview(r.id))) return { ok: false, message: "That review no longer exists." };
  refresh(r.productId);
  return { ok: true, message: "Review deleted" };
}
