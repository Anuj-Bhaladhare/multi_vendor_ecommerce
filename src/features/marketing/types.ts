export const COUPON_TYPES = ["Discount on purchase", "Free delivery", "First order"] as const;
export type CouponType = (typeof COUPON_TYPES)[number];

export interface Coupon {
  id: string;
  /** null = Stoa-wide coupon. */
  storeId: string | null;
  title: string;
  code: string;
  type: CouponType;
  /** "All customers" or one customer's id. */
  customerId: string | null;
  limitPerUser: number;
  discountType: "Amount" | "Percent";
  /** Cents for Amount, whole percent for Percent; 0 for free delivery. */
  amount: number;
  /** Cents; caps percent discounts. */
  maxDiscount?: number;
  /** Cents; counts only this seller's items. */
  minPurchase: number;
  /** YYYY-MM-DD, inclusive. */
  startsAt: string;
  endsAt: string;
  isActive: boolean;
  used: number;
}

export interface CouponFormValues {
  type: CouponType | "";
  title: string;
  code: string;
  customerId: string;
  limitPerUser: string;
  discountType: "Amount" | "Percent";
  amount: string;
  maxDiscount: string;
  minPurchase: string;
  startsAt: string;
  endsAt: string;
}
