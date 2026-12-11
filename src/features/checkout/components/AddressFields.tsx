"use client";

import { Field, Input, Select, Textarea } from "@/components/ui/Field";
import { cn } from "@/lib/utils";
import { ADDRESS_TYPES, COUNTRIES, PHONE_CODES, type AddressErrors, type CheckoutAddress } from "../address";

export interface AddressFieldsProps {
  idPrefix: string;
  value: CheckoutAddress;
  errors: AddressErrors;
  onChange: (patch: Partial<CheckoutAddress>) => void;
}

export function AddressFields({ idPrefix, value, errors, onChange }: AddressFieldsProps) {
  const id = (k: string) => `${idPrefix}-${k}`;
  const err = (k: keyof CheckoutAddress) => ({ invalid: Boolean(errors[k]), "aria-describedby": errors[k] ? `${id(k)}-error` : undefined });
  return (
    <div className="grid gap-4 sm:grid-cols-2">
      <Field label="Contact person name" htmlFor={id("name")} required error={errors.name}>
        <Input id={id("name")} value={value.name} onChange={(e) => onChange({ name: e.target.value })} placeholder="Full name" autoComplete="name" {...err("name")} />
      </Field>
      <Field label="Phone" htmlFor={id("phone")} required error={errors.phone}>
        <div className="flex gap-2">
          <Select value={value.code} onChange={(e) => onChange({ code: e.target.value })} aria-label="Country code" wrapperClassName="w-[92px] shrink-0">
            {PHONE_CODES.map((c) => <option key={c} value={c}>{c}</option>)}
          </Select>
          <Input id={id("phone")} value={value.phone} onChange={(e) => onChange({ phone: e.target.value })} placeholder="(555) 000-0000" type="tel" autoComplete="tel-national" {...err("phone")} />
        </div>
      </Field>
      <Field label="Email" htmlFor={id("email")} required error={errors.email}>
        <Input id={id("email")} value={value.email} onChange={(e) => onChange({ email: e.target.value })} placeholder="you@email.com" type="email" autoComplete="email" {...err("email")} />
      </Field>
      <div className="flex flex-col gap-2">
        <span id={id("type-label")} className="text-[14px] font-semibold">Address type</span>
        <div role="radiogroup" aria-labelledby={id("type-label")} className="flex gap-2">
          {ADDRESS_TYPES.map((t) => (
            <button key={t} type="button" role="radio" aria-checked={value.type === t} onClick={() => onChange({ type: t })} className={cn("h-[46px] flex-1 rounded-full text-[14px] font-semibold transition-colors", value.type === t ? "bg-primary-subtle text-primary ring-selected" : "bg-surface ring-field hover:bg-surface-muted")}>{t}</button>
          ))}
        </div>
      </div>
      <Field label="Country" htmlFor={id("country")} required error={errors.country}>
        <Select id={id("country")} value={value.country} onChange={(e) => onChange({ country: e.target.value })} {...err("country")}>
          <option value="">Select…</option>
          {COUNTRIES.map((c) => <option key={c} value={c}>{c}</option>)}
        </Select>
      </Field>
      <Field label="City" htmlFor={id("city")} required error={errors.city}>
        <Input id={id("city")} value={value.city} onChange={(e) => onChange({ city: e.target.value })} placeholder="City" autoComplete="address-level2" {...err("city")} />
      </Field>
      <Field label="ZIP / Postal code" htmlFor={id("zip")} required error={errors.zip}>
        <Input id={id("zip")} value={value.zip} onChange={(e) => onChange({ zip: e.target.value })} placeholder="e.g. 11249" autoComplete="postal-code" {...err("zip")} />
      </Field>
      <Field label="Address" htmlFor={id("address")} required error={errors.address} className="sm:col-span-2">
        <Textarea id={id("address")} value={value.address} onChange={(e) => onChange({ address: e.target.value })} placeholder="Street address, apartment, suite, floor" rows={3} autoComplete="street-address" {...err("address")} />
      </Field>
    </div>
  );
}
