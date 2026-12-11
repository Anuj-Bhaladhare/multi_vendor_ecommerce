import { REVIEWS } from "./mock";
import type { Review, ReviewStatus } from "./types";

export async function listProductReviews(productId: string): Promise<Review[]> {
  return REVIEWS.filter((r) => r.productId === productId && r.status === "Published");
}

export async function listStoreReviews(storeId: string): Promise<Review[]> {
  return REVIEWS.filter((r) => r.storeId === storeId);
}

export async function listAllReviews(): Promise<Review[]> {
  return REVIEWS;
}

export async function replyToReview(storeId: string, id: string, reply: string): Promise<boolean> {
  const r = REVIEWS.find((x) => x.id === id);
  if (!r || r.storeId !== storeId) return false;
  r.reply = reply;
  return true;
}

/** Seller flags a review for admin moderation; it stays visible until an admin acts. */
export async function reportReview(storeId: string, id: string, reason: string): Promise<boolean> {
  const r = REVIEWS.find((x) => x.id === id);
  if (!r || r.storeId !== storeId) return false;
  r.reportedAt = new Date().toISOString().slice(0, 16);
  r.reportReason = reason;
  return true;
}

export async function setReviewStatus(id: string, status: ReviewStatus): Promise<boolean> {
  const r = REVIEWS.find((x) => x.id === id);
  if (!r) return false;
  r.status = status;
  return true;
}

export async function deleteReview(id: string): Promise<boolean> {
  const i = REVIEWS.findIndex((x) => x.id === id);
  if (i < 0) return false;
  REVIEWS.splice(i, 1);
  return true;
}

export function ratingBreakdown(reviewCount: number, rating: number): { stars: number; count: number }[] {
  const w5 = Math.max(0.3, Math.min(0.9, (rating - 3.6) / 1.5));
  const shares = [w5, (1 - w5) * 0.6, (1 - w5) * 0.2, (1 - w5) * 0.12, (1 - w5) * 0.08];
  return shares.map((s, i) => ({ stars: 5 - i, count: Math.round(reviewCount * s) }));
}

/** Reviews left by a customer, keyed by `${orderRef}:${productId}`. */
export async function listCustomerReviewKeys(customerName: string): Promise<string[]> {
  return REVIEWS.filter((r) => r.customerName === customerName).map((r) => `${r.orderRef}:${r.productId}`);
}

export async function addReview(input: Omit<Review, "id" | "number" | "status" | "helpful" | "attachments" | "reply" | "verified" | "title"> & { verified: true }): Promise<Review> {
  const num = Math.max(0, ...REVIEWS.map((r) => r.number)) + 1;
  const r: Review = { ...input, id: `rev-${num}`, number: num, title: input.body.split(/[.!?]/)[0].slice(0, 48) || `${input.rating}-star review`, status: "Published", helpful: 0, attachments: [] };
  REVIEWS.unshift(r);
  return r;
}
