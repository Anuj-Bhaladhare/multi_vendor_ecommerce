import type { SubOrderRow, SubOrderStatus } from "@/features/orders/types";

export type OrderOutcome = "Completed" | "Ongoing" | "Canceled";
export type TxStatus = "Paid out" | "On hold" | "Refunded";
export const TX_STATUSES: TxStatus[] = ["Paid out", "On hold", "Refunded"];

const CLOSED: SubOrderStatus[] = ["Canceled", "Returned", "Failed to deliver"];

export function outcomeOf(s: SubOrderStatus): OrderOutcome {
  if (s === "Delivered") return "Completed";
  return CLOSED.includes(s) ? "Canceled" : "Ongoing";
}

/** Seller payout state of a package's money. */
export function txStatusOf(r: SubOrderRow): TxStatus {
  if (r.paymentStatus === "Refunded" || r.paymentStatus === "Voided") return "Refunded";
  return r.status === "Delivered" ? "Paid out" : "On hold";
}

/** Money that still counts (not refunded/voided). */
export function isCounted(r: SubOrderRow): boolean {
  return txStatusOf(r) !== "Refunded";
}

/** Seller earnings for a package: items + shipping − Stoa commission (tax is remitted, not earned). */
export function earningsOf(r: SubOrderRow): number {
  return r.subtotal + r.shipping - r.commission;
}

export function sum<T>(rows: T[], fn: (r: T) => number): number {
  return rows.reduce((a, r) => a + fn(r), 0);
}

/** Completed-payment totals by Stripe payment method. */
export function paymentSlices(rows: SubOrderRow[]): { label: string; value: number }[] {
  const by = new Map<string, number>();
  for (const r of rows) if (isCounted(r) && r.paymentStatus === "Paid") by.set(r.paymentChannel, (by.get(r.paymentChannel) ?? 0) + r.total);
  return [...by.entries()].sort((a, b) => b[1] - a[1]).map(([label, value]) => ({ label, value }));
}
