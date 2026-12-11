/** Coupons data boundary (mock-backed). Sellers only ever touch coupons with their storeId. */
import { COUPONS } from "./mock";
import type { CouponInput } from "./coupon-form";
import type { Coupon } from "./types";

export async function listStoreCoupons(storeId: string): Promise<Coupon[]> {
  return COUPONS.filter((c) => c.storeId === storeId);
}

export async function isCodeTaken(code: string, exceptId?: string): Promise<boolean> {
  return COUPONS.some((c) => c.code === code && c.id !== exceptId);
}

export async function saveCoupon(storeId: string, input: CouponInput, id?: string): Promise<Coupon | null> {
  if (id) {
    const c = COUPONS.find((x) => x.id === id && x.storeId === storeId);
    if (!c) return null;
    Object.assign(c, input);
    return c;
  }
  const c: Coupon = { ...input, id: `cp-${Date.now().toString(36)}`, storeId, isActive: true, used: 0 };
  COUPONS.unshift(c);
  return c;
}

export async function setCouponActive(storeId: string, id: string, active: boolean): Promise<Coupon | null> {
  const c = COUPONS.find((x) => x.id === id && x.storeId === storeId);
  if (!c) return null;
  c.isActive = active;
  return c;
}

export async function deleteCoupon(storeId: string, id: string): Promise<boolean> {
  const i = COUPONS.findIndex((x) => x.id === id && x.storeId === storeId);
  if (i < 0) return false;
  COUPONS.splice(i, 1);
  return true;
}
