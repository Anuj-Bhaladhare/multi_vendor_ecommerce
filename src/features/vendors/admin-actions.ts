"use server";

import { revalidatePath } from "next/cache";
import { requireAdmin } from "@/features/auth/session";
import { compact, email, password, phone, str, type FieldErrors } from "@/features/auth/validation";
import { getStore, listStores, setStoreStatus } from "@/features/catalog/api";

const TRANSITIONS: Record<string, { to: "Active" | "Suspended"; from: string[]; message: string }> = {
  approve: { to: "Active", from: ["Pending"], message: "Vendor approved — their store is live" },
  suspend: { to: "Suspended", from: ["Active"], message: "Vendor suspended — their store and products are hidden" },
  reactivate: { to: "Active", from: ["Suspended"], message: "Vendor reactivated" },
};

export async function setVendorStatusAction(storeId: string, action: "approve" | "suspend" | "reactivate"): Promise<{ ok: boolean; message: string }> {
  await requireAdmin();
  const t = TRANSITIONS[action];
  const store = await getStore(String(storeId));
  if (!t || !store || store.isInHouse) return { ok: false, message: "That vendor no longer exists." };
  if (!t.from.includes(store.status)) return { ok: false, message: `This vendor is ${store.status.toLowerCase()}.` };
  await setStoreStatus(store.id, t.to);
  for (const p of ["/admin/vendors", "/admin", "/stores", `/stores/${store.slug}`, "/"]) revalidatePath(p);
  return { ok: true, message: t.message };
}

type AddVendorKeys = "firstName" | "lastName" | "phone" | "email" | "password" | "confirm" | "shopName" | "shopAddress" | "tin" | "tinExpiry";

export interface AddVendorState {
  ok: boolean;
  errors?: FieldErrors<AddVendorKeys>;
  formError?: string;
}

/** Validates server-side; creating seller logins needs an auth backend, which isn't configured, so nothing is saved. */
export async function addVendorAction(_prev: AddVendorState, fd: FormData): Promise<AddVendorState> {
  await requireAdmin();
  const pw = str(fd, "password");
  const shopName = str(fd, "shopName");
  const exp = str(fd, "tinExpiry");
  const taken = (await listStores({ includeInactive: true })).some((s) => s.name.toLowerCase() === shopName.toLowerCase());
  const errors = compact<AddVendorKeys>({
    firstName: str(fd, "firstName") ? undefined : "Enter the owner’s first name.",
    lastName: str(fd, "lastName") ? undefined : "Enter the owner’s last name.",
    phone: phone(str(fd, "phone")),
    email: email(str(fd, "email")),
    password: password(pw),
    confirm: str(fd, "confirm") === pw ? undefined : "Passwords don’t match.",
    shopName: !shopName ? "Enter a shop name." : taken ? "A shop with this name already exists." : undefined,
    shopAddress: str(fd, "shopAddress") ? undefined : "Enter the shop address.",
    tin: !str(fd, "tin") || /^[0-9-]{9,11}$/.test(str(fd, "tin")) ? undefined : "Use the 9-digit TIN, e.g. 12-3456789.",
    tinExpiry: exp && str(fd, "tin") && exp <= new Date().toISOString().slice(0, 10) ? "The TIN certificate has expired." : undefined,
  });
  if (Object.keys(errors).length) return { ok: false, errors };
  return { ok: false, formError: "Vendor accounts can’t be created yet: no authentication backend is configured, so no login or store was saved. Everything you entered is valid." };
}
