"use server";

import { revalidatePath } from "next/cache";
import { requireApprovedVendor } from "@/features/auth/session";
import { compact, phone, str, type FieldErrors } from "@/features/auth/validation";
import { updateStoreOwner } from "@/features/catalog/api";

export interface VendorProfileState {
  ok: boolean;
  errors?: FieldErrors<"firstName" | "lastName" | "phone">;
  formError?: string;
  message?: string;
  stamp?: number;
}

export async function saveVendorProfileAction(_prev: VendorProfileState, fd: FormData): Promise<VendorProfileState> {
  const v = await requireApprovedVendor();
  const firstName = str(fd, "firstName");
  const lastName = str(fd, "lastName");
  const tel = str(fd, "phone");
  const errors = compact<"firstName" | "lastName" | "phone">({
    firstName: firstName ? (firstName.length > 40 ? "Keep it under 40 characters." : undefined) : "Enter your first name.",
    lastName: lastName ? (lastName.length > 40 ? "Keep it under 40 characters." : undefined) : "Enter your last name.",
    phone: tel ? phone(tel) : undefined,
  });
  if (Object.keys(errors).length) return { ok: false, errors, stamp: Date.now() };
  const code = str(fd, "phoneCode") || "+1";
  const saved = await updateStoreOwner(v.storeId, { name: `${firstName} ${lastName}`, phone: tel ? `${code} ${tel}` : "" });
  if (!saved) return { ok: false, formError: "We couldn’t find your store. Nothing was saved.", stamp: Date.now() };
  revalidatePath("/vendor/profile");
  return { ok: true, message: "Profile saved (preview: kept in memory until the server restarts).", stamp: Date.now() };
}
