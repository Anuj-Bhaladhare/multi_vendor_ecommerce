export type Tone = "success" | "warning" | "error" | "info" | "brand" | "accent" | "neutral";

/** Status label → badge tone (DESIGN_SYSTEM.md §2.6). */
const TONES: Record<string, Tone> = {
  delivered: "success",
  completed: "success",
  active: "success",
  approved: "success",
  "in stock": "success",
  paid: "success",
  published: "success",
  resolved: "success",
  open: "success",
  pending: "warning",
  "low stock": "warning",
  processing: "warning",
  "awaiting reply": "warning",
  scheduled: "warning",
  "unapplied changes": "warning",
  failed: "error",
  "failed to deliver": "error",
  "delivery failed": "error",
  canceled: "error",
  cancelled: "error",
  rejected: "error",
  denied: "error",
  "out of stock": "error",
  refunded: "error",
  blocked: "error",
  suspended: "error",
  expired: "neutral",
  confirmed: "info",
  authorized: "info",
  "awaiting payment": "warning",
  voided: "neutral",
  "out for delivery": "info",
  shipped: "info",
  "in progress": "info",
  new: "brand",
  packaging: "brand",
  featured: "brand",
  returned: "accent",
  promotion: "accent",
  inactive: "neutral",
  draft: "neutral",
  closed: "neutral",
  hidden: "neutral",
};

export function toneFor(status: string): Tone {
  return TONES[status.toLowerCase()] ?? "neutral";
}

/** Product stock thresholds (PRD §5.5). */
export type StockStatus = "Out of stock" | "Low stock" | "In stock";
export const LOW_STOCK_MAX = 10;
export function stockStatus(stock: number): StockStatus {
  if (stock <= 0) return "Out of stock";
  if (stock <= LOW_STOCK_MAX) return "Low stock";
  return "In stock";
}
