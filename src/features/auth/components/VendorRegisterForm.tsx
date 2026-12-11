"use client";

import Link from "next/link";
import { useActionState, useRef, useState } from "react";
import { ArrowLeft, ArrowRight, CircleAlert, CreditCard, ImagePlus } from "lucide-react";
import { Button } from "@/components/ui/Button";
import { Field, Input, Select, Textarea } from "@/components/ui/Field";
import { cn, slugify } from "@/lib/utils";
import { registerVendor, type FormState } from "../actions";
import { email, password, phone, type FieldErrors } from "../validation";
import { FormBanner } from "./FormBanner";

type Keys = "email" | "phone" | "password" | "confirm" | "storeName" | "country" | "storeAddress" | "terms";
const SHIPS_FROM = ["United States", "United Kingdom", "Australia", "Germany", "France", "Canada"];
const CODES = [["+1", "US +1"], ["+44", "UK +44"], ["+61", "AU +61"], ["+49", "DE +49"]] as const;

export function VendorRegisterForm() {
  const [state, action, pending] = useActionState(registerVendor, { ok: false } as FormState<Keys>);
  const [step, setStep] = useState<1 | 2>(1);
  const [local, setLocal] = useState<FieldErrors<Keys>>({});
  const [shop, setShop] = useState("");
  const formRef = useRef<HTMLFormElement>(null);
  const e: FieldErrors<Keys> = { ...local, ...(state.errors ?? {}) };
  const stepOf = (k: Keys) => (["email", "phone", "password", "confirm"].includes(k) ? 1 : 2);
  const serverStep1Err = Object.keys(state.errors ?? {}).some((k) => stepOf(k as Keys) === 1);

  const next = () => {
    const fd = new FormData(formRef.current!);
    const pw = String(fd.get("password") ?? "");
    const errs: FieldErrors<Keys> = {};
    const em = email(String(fd.get("email") ?? "")); if (em) errs.email = em;
    const ph = phone(String(fd.get("phone") ?? "")); if (ph) errs.phone = ph;
    const pe = password(pw); if (pe) errs.password = pe;
    if (String(fd.get("confirm") ?? "") !== pw) errs.confirm = "Passwords don’t match.";
    setLocal(errs);
    if (!Object.keys(errs).length) setStep(2);
  };
  const err = (k: Keys) => ({ invalid: Boolean(e[k]), "aria-describedby": e[k] ? `vr-${k}-error` : undefined });
  const shown = serverStep1Err ? 1 : step;

  return (
    <div className="flex flex-col gap-5">
      <div className="flex items-baseline justify-between">
        <h2 className="text-h3">{shown === 1 ? "Create an account" : "Tell us about your shop"}</h2>
        <span className="text-small text-fg-muted">Step {shown} of 2</span>
      </div>
      <ol aria-label="Registration steps" className="grid grid-cols-2 gap-2">
        {["Account", "Shop details"].map((l, i) => (
          <li key={l} aria-current={i + 1 === shown ? "step" : undefined} className="flex flex-col gap-1.5">
            <span className={cn("h-1.5 rounded-full", i + 1 <= shown ? "bg-primary" : "bg-neutral-150")} />
            <span className={cn("text-[12.5px] font-semibold", i + 1 <= shown ? "text-primary" : "text-fg-subtle")}>{l}</span>
          </li>
        ))}
      </ol>
      <FormBanner error={state.formError} />
      <form ref={formRef} action={action} noValidate className="flex flex-col gap-4">
        <div hidden={shown !== 1} className="flex flex-col gap-4">
          <Field label="Email" required htmlFor="vr-email" error={e.email}><Input id="vr-email" name="email" type="email" placeholder="you@yourstore.com" autoComplete="email" {...err("email")} /></Field>
          <Field label="Phone" required htmlFor="vr-phone" error={e.phone}>
            <div className="flex gap-2">
              <Select name="phoneCode" aria-label="Country code" wrapperClassName="w-[110px] shrink-0">{CODES.map(([v, l]) => <option key={v} value={v}>{l}</option>)}</Select>
              <Input id="vr-phone" name="phone" type="tel" placeholder="(555) 000-0000" autoComplete="tel-national" {...err("phone")} />
            </div>
          </Field>
          <div className="grid gap-4 sm:grid-cols-2">
            <Field label="Password" required htmlFor="vr-password" error={e.password}><Input id="vr-password" name="password" type="password" placeholder="Minimum 8 characters" autoComplete="new-password" {...err("password")} /></Field>
            <Field label="Confirm password" required htmlFor="vr-confirm" error={e.confirm}><Input id="vr-confirm" name="confirm" type="password" placeholder="Re-enter password" autoComplete="new-password" {...err("confirm")} /></Field>
          </div>
          <Button size="lg" onClick={next}>Continue<ArrowRight className="size-4" aria-hidden /></Button>
        </div>
        <div hidden={shown !== 2} className="flex flex-col gap-4">
          <Field label="Shop name" required htmlFor="vr-storeName" error={e.storeName} hint={<>stoa.market/s/<b>{slugify(shop) || "your-shop"}</b></>}>
            <Input id="vr-storeName" name="storeName" value={shop} onChange={(ev) => setShop(ev.target.value)} placeholder="e.g. Marlow & Finch" {...err("storeName")} />
          </Field>
          <Field label="Ships from" required htmlFor="vr-country" error={e.country}><Select id="vr-country" name="country" defaultValue="United States" {...err("country")}>{SHIPS_FROM.map((c) => <option key={c}>{c}</option>)}</Select></Field>
          <Field label="Shop address" required htmlFor="vr-storeAddress" error={e.storeAddress}><Textarea id="vr-storeAddress" name="storeAddress" rows={2} placeholder="Street, city, postcode — used for returns and tax" className="min-h-[72px]" {...err("storeAddress")} /></Field>
          <div className="grid grid-cols-2 gap-3">
            {[["Shop logo", "1:1"], ["Shop banner", "3:1"]].map(([l, r]) => (
              <div key={l} className="flex flex-col gap-2">
                <span className="text-[14px] font-semibold">{l}</span>
                <span className="flex h-20 flex-col items-center justify-center gap-1 rounded-[var(--radius-sm)] bg-surface-muted text-[12.5px] text-fg-subtle shadow-[inset_0_0_0_1.5px_var(--border-strong)]" aria-disabled="true">
                  <ImagePlus className="size-4" aria-hidden />Upload · {r}
                </span>
              </div>
            ))}
          </div>
          <p className="text-[12.5px] text-fg-subtle">Logo and banner uploads need file storage, which isn’t connected yet — add them from your Seller Hub profile later.</p>
          <div className="flex flex-col gap-2 rounded-lg bg-surface-muted p-4">
            <span className="text-[14px] font-semibold">Payouts with Stripe</span>
            <span className="text-[13px] text-fg-muted">Stoa pays you through Stripe after each delivery. You’ll connect your Stripe account once your application is approved.</span>
            <Button variant="secondary" size="sm" disabled className="self-start" title="Stripe Connect isn’t configured in this environment"><CreditCard className="size-4" aria-hidden />Connect with Stripe</Button>
          </div>
          <label className="flex items-start gap-2.5 text-[13.5px]">
            <input type="checkbox" name="terms" className="mt-0.5 size-4 accent-[var(--primary)]" aria-invalid={Boolean(e.terms) || undefined} aria-describedby={e.terms ? "vr-terms-error" : undefined} />
            <span>I agree to the Seller terms, fees (10% commission per sale) and privacy policy.</span>
          </label>
          {e.terms && <span id="vr-terms-error" className="flex items-center gap-1.5 text-[12.5px] text-error-700"><CircleAlert className="size-3.5" aria-hidden />{e.terms}</span>}
          <div className="flex gap-2">
            <Button variant="secondary" size="lg" onClick={() => setStep(1)}><ArrowLeft className="size-4" aria-hidden />Back</Button>
            <Button type="submit" size="lg" className="flex-1" disabled={pending} aria-busy={pending}>{pending ? "Submitting…" : "Submit application"}</Button>
          </div>
        </div>
      </form>
      <p className="text-center text-[14px] text-fg-muted">Already selling on Stoa? <Link href="/vendor/login" className="font-semibold text-primary">Log in</Link></p>
    </div>
  );
}
