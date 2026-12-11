"use client";

import { useActionState, useState } from "react";
import { Avatar } from "@/components/ui/Avatar";
import { Button } from "@/components/ui/Button";
import { Card } from "@/components/ui/Card";
import { Field, Input, Select } from "@/components/ui/Field";
import { FormBanner } from "@/features/auth/components/FormBanner";
import { PHONE_CODES } from "@/features/checkout/address";
import { initials } from "@/lib/utils";
import { saveVendorProfileAction, type VendorProfileState } from "../actions";

export interface VendorProfileFormProps {
  firstName: string;
  lastName: string;
  phoneCode: string;
  phone: string;
  email: string;
  storeLine: string;
}

export function VendorProfileForm({ firstName, lastName, phoneCode, phone, email, storeLine }: VendorProfileFormProps) {
  const [state, action, pending] = useActionState(saveVendorProfileAction, { ok: false } as VendorProfileState);
  const [dirty, setDirty] = useState(false);
  const [formKey, setFormKey] = useState(0);
  const [lastStamp, setLastStamp] = useState<number | undefined>(undefined);
  if (state.stamp !== lastStamp) {
    setLastStamp(state.stamp);
    if (state.ok) setDirty(false);
  }
  const e = state.errors ?? {};
  const name = `${firstName} ${lastName}`.trim();
  return (
    <Card className="flex flex-col gap-6">
      <div className="flex items-center gap-4 rounded-md bg-surface-muted p-4">
        <Avatar name={name} label={initials(name)} tint="brand" size={64} />
        <span className="flex min-w-0 flex-col">
          <span className="text-[12.5px] text-fg-muted">{storeLine}</span>
          <span className="text-h4">{name}</span>
          <span className="text-[12.5px] text-fg-subtle">Owner · photo uploads need file storage, which isn’t configured yet</span>
        </span>
      </div>
      <div>
        <h2 className="text-h4">Basic information</h2>
        <p className="text-small text-fg-muted">Used on invoices and messages from Stoa — never shown to buyers.</p>
      </div>
      <FormBanner error={state.formError} message={state.ok ? state.message : undefined} />
      <form key={formKey} action={action} noValidate onChange={() => setDirty(true)} className="flex flex-col gap-5">
        <div className="grid gap-4 @min-[640px]/main:grid-cols-2">
          <Field label="First name" htmlFor="vp-first" required error={e.firstName}><Input id="vp-first" name="firstName" defaultValue={firstName} placeholder="e.g. James" autoComplete="given-name" invalid={!!e.firstName} /></Field>
          <Field label="Last name" htmlFor="vp-last" required error={e.lastName}><Input id="vp-last" name="lastName" defaultValue={lastName} placeholder="e.g. Dawson" autoComplete="family-name" invalid={!!e.lastName} /></Field>
          <Field label="Phone number" htmlFor="vp-phone" error={e.phone} hint="Only for order alerts and account security codes.">
            <div className="flex gap-2">
              <Select name="phoneCode" defaultValue={phoneCode} aria-label="Country code" wrapperClassName="w-[92px] shrink-0">{PHONE_CODES.map((c) => <option key={c}>{c}</option>)}</Select>
              <Input id="vp-phone" name="phone" type="tel" defaultValue={phone} placeholder="(415) 555-0187" autoComplete="tel-national" invalid={!!e.phone} />
            </div>
          </Field>
          <Field label="Email" htmlFor="vp-email" hint="Your sign-in email. Contact Stoa support to change it.">
            <Input id="vp-email" value={email} readOnly aria-readonly="true" className="bg-surface-muted" />
          </Field>
        </div>
        <div className="flex flex-wrap items-center justify-end gap-3 pt-4 divider-t">
          <span className="mr-auto text-[13px] text-fg-muted" aria-live="polite">{pending ? "Saving…" : dirty ? "You have unsaved changes" : ""}</span>
          <Button variant="secondary" onClick={() => { setFormKey((k) => k + 1); setDirty(false); }} disabled={!dirty || pending}>Discard</Button>
          <Button type="submit" disabled={pending}>{pending ? "Saving…" : "Save changes"}</Button>
        </div>
      </form>
    </Card>
  );
}
