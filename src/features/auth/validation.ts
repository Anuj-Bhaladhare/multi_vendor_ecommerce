/** Shared, dependency-free validators (used by server actions; mirrored in forms for inline errors). */

export type FieldErrors<K extends string = string> = Partial<Record<K, string>>;

export const EMAIL_RE = /^[^\s@]+@[^\s@]+\.[^\s@]{2,}$/;

export function required(v: string, label: string): string | undefined {
  return v.trim() ? undefined : `Enter your ${label}.`;
}

export function email(v: string): string | undefined {
  if (!v.trim()) return "Enter your email address.";
  return EMAIL_RE.test(v.trim()) ? undefined : "Enter a valid email address, like name@example.com.";
}

export function password(v: string): string | undefined {
  if (!v) return "Enter a password.";
  if (v.length < 8) return "Use at least 8 characters.";
  if (!/[A-Za-z]/.test(v) || !/\d/.test(v)) return "Use a mix of letters and numbers.";
  return undefined;
}

export function phone(v: string): string | undefined {
  const digits = v.replace(/\D/g, "");
  if (!digits) return "Enter a phone number.";
  return digits.length >= 7 && digits.length <= 15 ? undefined : "Enter a valid phone number.";
}

export function passwordStrength(v: string): { score: 0 | 1 | 2 | 3 | 4; label: string } {
  let s = 0;
  if (v.length >= 8) s++;
  if (/[A-Z]/.test(v) && /[a-z]/.test(v)) s++;
  if (/\d/.test(v)) s++;
  if (/[^A-Za-z0-9]/.test(v) || v.length >= 14) s++;
  const labels = ["Too short", "Weak", "Fair", "Good", "Strong"];
  return { score: s as 0 | 1 | 2 | 3 | 4, label: v ? labels[s] : "" };
}

export function str(fd: FormData, key: string): string {
  const v = fd.get(key);
  return typeof v === "string" ? v : "";
}

export function compact<K extends string>(errors: FieldErrors<K>): FieldErrors<K> {
  return Object.fromEntries(Object.entries(errors).filter(([, v]) => v)) as FieldErrors<K>;
}
