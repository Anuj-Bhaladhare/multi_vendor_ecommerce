"use server";

import { revalidatePath } from "next/cache";
import { requireApprovedVendor } from "@/features/auth/session";
import { deleteCoupon, isCodeTaken, saveCoupon, setCouponActive } from "./api";
import { validateCouponForm, type CouponFormErrors } from "./coupon-form";
import type { CouponFormValues } from "./types";

export interface CouponActionResult {
  ok: boolean;
  message: string;
  errors?: CouponFormErrors;
}

export async function saveCouponAction(values: CouponFormValues, id?: string): Promise<CouponActionResult> {
  const v = await requireApprovedVendor();
  const { errors, input } = validateCouponForm(values);
  if (!input) return { ok: false, message: "Fix the highlighted fields.", errors };
  if (await isCodeTaken(input.code, id)) return { ok: false, message: "Fix the highlighted fields.", errors: { code: "This code is already in use on Stoa. Try another." } };
  const saved = await saveCoupon(v.storeId, input, id);
  if (!saved) return { ok: false, message: "That coupon isn’t in your store." };
  revalidatePath("/vendor/coupons");
  return { ok: true, message: id ? "Coupon updated" : "Coupon created" };
}

export async function setCouponActiveAction(id: string, active: boolean): Promise<CouponActionResult> {
  const v = await requireApprovedVendor();
  if (!(await setCouponActive(v.storeId, String(id), Boolean(active)))) return { ok: false, message: "That coupon isn’t in your store." };
  revalidatePath("/vendor/coupons");
  return { ok: true, message: active ? "Coupon turned on" : "Coupon paused" };
}

export async function deleteCouponAction(id: string): Promise<CouponActionResult> {
  const v = await requireApprovedVendor();
  if (!(await deleteCoupon(v.storeId, String(id)))) return { ok: false, message: "That coupon isn’t in your store." };
  revalidatePath("/vendor/coupons");
  return { ok: true, message: "Coupon deleted" };
}
