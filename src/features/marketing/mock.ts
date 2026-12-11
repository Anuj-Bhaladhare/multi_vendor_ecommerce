import type { Coupon } from "./types";

export const COUPONS: Coupon[] = [
  { id: "cp-mf-1", storeId: "marlow-and-finch", title: "Winter warm-up — 15% off", code: "WINTER15", type: "Discount on purchase", customerId: null, limitPerUser: 1, discountType: "Percent", amount: 15, maxDiscount: 3000, minPurchase: 5000, startsAt: "2026-12-01", endsAt: "2027-01-15", isActive: true, used: 42 },
  { id: "cp-mf-2", storeId: "marlow-and-finch", title: "Welcome to Marlow & Finch", code: "HELLO10", type: "First order", customerId: null, limitPerUser: 1, discountType: "Amount", amount: 1000, minPurchase: 3000, startsAt: "2026-06-01", endsAt: "2026-12-31", isActive: true, used: 118 },
  { id: "cp-mf-3", storeId: "marlow-and-finch", title: "Free delivery weekend", code: "SHIPFREE", type: "Free delivery", customerId: null, limitPerUser: 2, discountType: "Amount", amount: 0, minPurchase: 2500, startsAt: "2026-12-12", endsAt: "2026-12-14", isActive: true, used: 0 },
  { id: "cp-mf-4", storeId: "marlow-and-finch", title: "Summer studio sale", code: "SUMMER20", type: "Discount on purchase", customerId: null, limitPerUser: 1, discountType: "Percent", amount: 20, maxDiscount: 4000, minPurchase: 0, startsAt: "2026-07-01", endsAt: "2026-08-31", isActive: false, used: 87 },
  { id: "cp-mf-5", storeId: "marlow-and-finch", title: "Thank you, Maya", code: "THANKYOU25", type: "Discount on purchase", customerId: "cus-001", limitPerUser: 1, discountType: "Amount", amount: 2500, minPurchase: 10000, startsAt: "2026-11-20", endsAt: "2027-02-28", isActive: true, used: 0 },
];
