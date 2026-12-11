import type { Order, OrderTotals, SubOrder, SubOrderStatus } from "./types";

/** [Assumption — PRD §5.3] Flat 8% sales tax in the prototype. */
export const TAX_RATE = 0.08;
/** [Assumption — PRD §5.1] Global 10% commission. */
export const COMMISSION_RATE = 0.1;
export const FREE_SHIPPING_THRESHOLD = 5000;
export const SHIPPING_RATES = { Standard: 499, Express: 1299, "Pickup point": 0 } as const;

export function subOrderSubtotal(s: SubOrder): number {
  return s.items.reduce((a, it) => a + it.unitPrice * it.qty, 0);
}

export function orderTotals(o: Order): OrderTotals {
  const live = o.subOrders.filter((s) => s.status !== "Canceled");
  let list = 0, sale = 0, ship = 0, count = 0;
  for (const s of live) {
    for (const it of s.items) {
      list += (it.compareAt ?? it.unitPrice) * it.qty;
      sale += it.unitPrice * it.qty;
      count += it.qty;
    }
    ship += s.shipping;
  }
  const coupon = sale ? o.couponDiscount : 0;
  const tax = Math.round((sale - coupon) * TAX_RATE);
  return { itemsCount: count, listTotal: list, subtotal: sale, discount: list - sale, shipping: ship, coupon, tax, total: sale - coupon + tax + ship };
}

/** Customer-facing label (PRD §5.2: friendlier labels in the customer view). */
export function customerStatus(s: SubOrderStatus): string {
  switch (s) {
    case "Packaging": return "Processing";
    case "Out for delivery": return "Shipped";
    case "Canceled": return "Cancelled";
    case "Failed to deliver": return "Delivery failed";
    default: return s;
  }
}

/** Overall status for a parent order with several seller sub-orders. */
export function overallStatus(subs: SubOrder[]): SubOrderStatus {
  const st = subs.map((s) => s.status);
  const uniq = [...new Set(st)];
  if (uniq.length === 1) return uniq[0];
  const live = st.filter((s) => s !== "Canceled" && s !== "Returned");
  if (!live.length) return "Canceled";
  for (const k of ["Out for delivery", "Packaging", "Confirmed", "Pending"] as const) if (live.includes(k)) return k;
  return "Delivered";
}

export const TRACK_STEPS = ["Order placed", "Confirmed by seller", "Packed", "Shipped", "Out for delivery", "Delivered"] as const;

export function stepIndex(s: SubOrderStatus): number {
  switch (s) {
    case "Pending": return 0;
    case "Confirmed": return 1;
    case "Packaging": return 2;
    case "Out for delivery": return 4;
    case "Delivered":
    case "Returned": return 5;
    default: return -1;
  }
}

/** Allowed next states along the lifecycle for a seller. */
export function nextStatuses(s: SubOrderStatus): SubOrderStatus[] {
  switch (s) {
    case "Pending": return ["Confirmed", "Canceled"];
    case "Confirmed": return ["Packaging", "Canceled"];
    case "Packaging": return ["Out for delivery", "Canceled"];
    case "Out for delivery": return ["Delivered", "Failed to deliver"];
    case "Delivered": return ["Returned"];
    default: return [];
  }
}
