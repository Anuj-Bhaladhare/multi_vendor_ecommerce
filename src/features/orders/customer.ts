import type { Order, SubOrder, SubOrderStatus } from "./types";
import { customerStatus, overallStatus } from "./calc";

export type OrderGroup = "active" | "delivered" | "closed";
export const ORDER_SHOW = [["all", "All orders"], ["active", "In progress"], ["delivered", "Delivered"], ["closed", "Cancelled & refunded"]] as const;

const ACTIVE: SubOrderStatus[] = ["Pending", "Confirmed", "Packaging", "Out for delivery"];

export function groupOf(o: Order): OrderGroup {
  const s = overallStatus(o.subOrders);
  if (ACTIVE.includes(s)) return "active";
  if (s === "Delivered") return "delivered";
  return "closed";
}

export function isActiveSub(s: SubOrder): boolean {
  return ACTIVE.includes(s.status);
}

/** Order-level label for the customer, accounting for refunds. */
export function orderLabel(o: Order): string {
  if (o.paymentStatus === "Refunded") return "Refunded";
  return customerStatus(overallStatus(o.subOrders));
}

export function subLabel(s: SubOrder): string {
  return s.status === "Returned" ? "Refunded" : customerStatus(s.status);
}

/** Six-digit code shown to couriers at hand-over. Derived until delivery codes are stored. */
export function deliveryCode(o: Order): string {
  return String((o.number * 7919 + 104729) % 1000000).padStart(6, "0");
}
