import { COUPON_TYPES, type Coupon, type CouponFormValues } from "./types";

export type CouponFormErrors = Partial<Record<keyof CouponFormValues, string>>;
export type CouponInput = Omit<Coupon, "id" | "storeId" | "isActive" | "used">;

export const EMPTY_COUPON_FORM: CouponFormValues = { type: "", title: "", code: "", customerId: "", limitPerUser: "1", discountType: "Amount", amount: "", maxDiscount: "", minPurchase: "", startsAt: "", endsAt: "" };

export function couponToForm(c: Coupon): CouponFormValues {
  return {
    type: c.type, title: c.title, code: c.code, customerId: c.customerId ?? "", limitPerUser: String(c.limitPerUser), discountType: c.discountType,
    amount: c.type === "Free delivery" ? "" : c.discountType === "Percent" ? String(c.amount) : (c.amount / 100).toFixed(2),
    maxDiscount: c.maxDiscount ? (c.maxDiscount / 100).toFixed(2) : "", minPurchase: c.minPurchase ? (c.minPurchase / 100).toFixed(2) : "", startsAt: c.startsAt, endsAt: c.endsAt,
  };
}

const num = (s: string) => (s.trim() === "" ? NaN : Number(s));
const date = /^\d{4}-\d{2}-\d{2}$/;

export function validateCouponForm(v: CouponFormValues): { errors: CouponFormErrors; input?: CouponInput } {
  const e: CouponFormErrors = {};
  if (!COUPON_TYPES.includes(v.type as Coupon["type"])) e.type = "Choose a coupon type.";
  const title = String(v.title ?? "").trim();
  if (!title) e.title = "Give the coupon a title.";
  else if (title.length > 80) e.title = "Keep the title under 80 characters.";
  const code = String(v.code ?? "").trim().toUpperCase();
  if (!/^[A-Z0-9]{4,16}$/.test(code)) e.code = "Use 4–16 letters or numbers.";
  const limit = num(v.limitPerUser);
  if (!Number.isInteger(limit) || limit < 1 || limit > 100) e.limitPerUser = "Set how many times one shopper can use it (1–100).";
  const free = v.type === "Free delivery";
  const amount = num(v.amount);
  if (!free) {
    if (v.discountType === "Percent" && (!Number.isInteger(amount) || amount < 1 || amount > 90)) e.amount = "Use a whole percent from 1 to 90.";
    if (v.discountType === "Amount" && (!(amount > 0) || amount > 10000)) e.amount = "Enter a discount above $0.";
  }
  const max = num(v.maxDiscount);
  if (v.maxDiscount.trim() && !(max > 0)) e.maxDiscount = "Use a positive amount or leave it empty.";
  const min = num(v.minPurchase);
  if (v.minPurchase.trim() && !(min >= 0)) e.minPurchase = "Use 0 or a positive amount.";
  if (!date.test(v.startsAt)) e.startsAt = "Pick a start date.";
  if (!date.test(v.endsAt)) e.endsAt = "Pick an expire date.";
  else if (date.test(v.startsAt) && v.endsAt < v.startsAt) e.endsAt = "Expire date must be after the start date.";
  if (Object.keys(e).length) return { errors: e };
  return {
    errors: {},
    input: {
      type: v.type as Coupon["type"], title, code, customerId: v.customerId || null, limitPerUser: limit,
      discountType: free ? "Amount" : v.discountType, amount: free ? 0 : v.discountType === "Percent" ? amount : Math.round(amount * 100),
      maxDiscount: !free && v.discountType === "Percent" && max > 0 ? Math.round(max * 100) : undefined,
      minPurchase: min > 0 ? Math.round(min * 100) : 0, startsAt: v.startsAt, endsAt: v.endsAt,
    },
  };
}
