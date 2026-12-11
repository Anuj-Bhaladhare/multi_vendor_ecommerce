"use server";

import { revalidatePath } from "next/cache";
import { requireApprovedVendor } from "@/features/auth/session";
import { replyToReview, reportReview } from "./api";

export async function replyToReviewAction(id: string, reply: string): Promise<{ ok: boolean; message: string }> {
  const v = await requireApprovedVendor();
  const text = String(reply ?? "").trim();
  if (text.length < 2) return { ok: false, message: "Write a reply first." };
  if (text.length > 1000) return { ok: false, message: "Keep replies under 1,000 characters." };
  if (!(await replyToReview(v.storeId, String(id), text))) return { ok: false, message: "That review isn’t on one of your products." };
  revalidatePath("/vendor/reviews");
  return { ok: true, message: "Reply published" };
}

export async function reportReviewAction(id: string, reason: string): Promise<{ ok: boolean; message: string }> {
  const v = await requireApprovedVendor();
  const text = String(reason ?? "").trim();
  if (text.length < 5) return { ok: false, message: "Tell Stoa what’s wrong with this review." };
  if (!(await reportReview(v.storeId, String(id), text.slice(0, 500)))) return { ok: false, message: "That review isn’t on one of your products." };
  revalidatePath("/vendor/reviews");
  revalidatePath("/admin/reviews");
  return { ok: true, message: "Reported to Stoa for review" };
}
