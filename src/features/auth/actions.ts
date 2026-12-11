"use server";

import { AUTH_CONFIGURED } from "./session";
import { compact, email, password, phone, str, type FieldErrors } from "./validation";

export interface FormState<K extends string = string> {
  ok: boolean;
  errors?: FieldErrors<K>;
  formError?: string;
  message?: string;
}

const NOT_CONFIGURED =
  "Sign-in isn’t connected yet. This environment has no authentication backend configured, so no account was created or signed in.";

export async function signIn(_prev: FormState, fd: FormData): Promise<FormState<"email" | "password">> {
  const errors = compact({ email: email(str(fd, "email")), password: str(fd, "password") ? undefined : "Enter your password." });
  if (Object.keys(errors).length) return { ok: false, errors };
  if (!AUTH_CONFIGURED) return { ok: false, formError: NOT_CONFIGURED };
  return { ok: false, formError: "Unexpected state." };
}

export async function requestPasswordReset(_prev: FormState, fd: FormData): Promise<FormState<"email">> {
  const errors = compact({ email: email(str(fd, "email")) });
  if (Object.keys(errors).length) return { ok: false, errors };
  return { ok: false, formError: "Password reset emails aren’t available yet: no email service is configured for this environment." };
}

type CustomerKeys = "name" | "email" | "password";

export async function registerCustomer(_prev: FormState, fd: FormData): Promise<FormState<CustomerKeys>> {
  const name = str(fd, "name");
  const errors = compact<CustomerKeys>({
    name: name.length < 2 ? "Enter your full name." : undefined,
    email: email(str(fd, "email")),
    password: password(str(fd, "password")),
  });
  if (Object.keys(errors).length) return { ok: false, errors };
  if (!AUTH_CONFIGURED) return { ok: false, formError: NOT_CONFIGURED };
  return { ok: false, formError: "Unexpected state." };
}

type VendorKeys = "email" | "phone" | "password" | "confirm" | "storeName" | "country" | "storeAddress" | "terms";

export async function registerVendor(_prev: FormState, fd: FormData): Promise<FormState<VendorKeys>> {
  const pw = str(fd, "password");
  const errors = compact<VendorKeys>({
    email: email(str(fd, "email")),
    phone: phone(str(fd, "phone")),
    password: password(pw),
    confirm: str(fd, "confirm") === pw ? undefined : "Passwords don’t match.",
    storeName: str(fd, "storeName").trim().length >= 3 ? undefined : "Use at least 3 characters for your shop name.",
    country: str(fd, "country") ? undefined : "Choose where you ship from.",
    storeAddress: str(fd, "storeAddress").trim().length >= 8 ? undefined : "Enter the full shop address — it’s used for returns and tax.",
    terms: fd.get("terms") ? undefined : "Accept the seller terms to continue.",
  });
  if (Object.keys(errors).length) return { ok: false, errors };
  return { ok: false, formError: "Seller applications can’t be submitted yet: no authentication backend is configured, so nothing was saved. Once connected, new stores start as Pending until an admin approves them." };
}

type PasswordKeys = "current" | "password" | "confirm";

export async function changePassword(_prev: FormState, fd: FormData): Promise<FormState<PasswordKeys>> {
  const pw = str(fd, "password");
  const errors = compact<PasswordKeys>({
    current: str(fd, "current") ? undefined : "Enter your current password.",
    password: password(pw) ?? (pw && pw === str(fd, "current") ? "Choose a password you haven’t used here before." : undefined),
    confirm: str(fd, "confirm") === pw ? undefined : "Passwords don’t match.",
  });
  if (Object.keys(errors).length) return { ok: false, errors };
  return { ok: false, formError: "Passwords can’t be changed yet: no authentication backend is configured. Nothing was changed." };
}
