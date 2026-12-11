import { EMAIL_RE } from "@/features/auth/validation";

export const ADDRESS_TYPES = ["Home", "Office", "Other"] as const;
export const COUNTRIES = ["United States", "Canada", "United Kingdom", "Australia"] as const;
export const PHONE_CODES = ["+1", "+44", "+61"] as const;

export interface CheckoutAddress {
  name: string;
  code: string;
  phone: string;
  email: string;
  type: (typeof ADDRESS_TYPES)[number];
  country: string;
  city: string;
  zip: string;
  address: string;
}
export type AddressErrors = Partial<Record<keyof CheckoutAddress, string>>;

export const EMPTY_ADDRESS: CheckoutAddress = { name: "", code: "+1", phone: "", email: "", type: "Home", country: "United States", city: "", zip: "", address: "" };

export function validateAddress(a: CheckoutAddress): AddressErrors {
  const e: AddressErrors = {};
  if (a.name.trim().length < 2) e.name = "Enter the contact person’s full name.";
  if (a.phone.replace(/\D/g, "").length < 7) e.phone = "Enter a valid phone number.";
  if (!EMAIL_RE.test(a.email.trim())) e.email = "Enter a valid email address.";
  if (!a.country) e.country = "Select a country.";
  if (!a.city.trim()) e.city = "Enter a city.";
  if (!/^[A-Za-z0-9 -]{3,10}$/.test(a.zip.trim())) e.zip = "Enter a valid ZIP or postal code.";
  if (a.address.trim().length < 5) e.address = "Enter the street address.";
  return e;
}

export function addressLine(a: CheckoutAddress): string {
  return [a.address, a.city, a.zip, a.country].filter(Boolean).join(", ");
}
