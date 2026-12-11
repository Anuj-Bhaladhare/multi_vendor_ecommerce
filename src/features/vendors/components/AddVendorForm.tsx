"use client";

import { useActionState, useState } from "react";
import { ImagePlus } from "lucide-react";
import { Button } from "@/components/ui/Button";
import { Card, CardHeader } from "@/components/ui/Card";
import { Field, Input, Select } from "@/components/ui/Field";
import { FormBanner } from "@/features/auth/components/FormBanner";
import { PHONE_CODES } from "@/features/checkout/address";
import { addVendorAction, type AddVendorState } from "../admin-actions";

export function AddVendorForm() {
  const [state, action, pending] = useActionState(addVendorAction, { ok: false } as AddVendorState);
  const [key, setKey] = useState(0);
  const e = state.errors ?? {};
  const f = (id: string, name: keyof NonNullable<AddVendorState["errors"]>, label: string, props: React.ComponentProps<typeof Input> = {}, required = true) => (
    <Field label={label} htmlFor={id} required={required} error={e[name]}>
      <Input id={id} name={name} invalid={!!e[name]} {...props} />
    </Field>
  );
  return (
    <form key={key} action={action} noValidate className="flex flex-col gap-6">
      <FormBanner error={state.formError} />
      <Card>
        <CardHeader title="Vendor information" description="The shop owner’s contact details." />
        <div className="grid gap-4 @min-[640px]/main:grid-cols-2">
          {f("f-first", "firstName", "First name", { placeholder: "e.g. Ingrid", autoComplete: "off" })}
          {f("f-last", "lastName", "Last name", { placeholder: "e.g. Sørensen", autoComplete: "off" })}
          <Field label="Phone" htmlFor="f-phone" required error={e.phone}>
            <div className="flex gap-2">
              <Select name="phoneCode" aria-label="Country code" wrapperClassName="w-[92px] shrink-0">{PHONE_CODES.map((c) => <option key={c}>{c}</option>)}</Select>
              <Input id="f-phone" name="phone" type="tel" placeholder="(415) 555-0132" invalid={!!e.phone} />
            </div>
          </Field>
        </div>
      </Card>
      <Card>
        <CardHeader title="Account information" description="The vendor signs in to the seller hub with these." />
        <div className="grid gap-4 @min-[640px]/main:grid-cols-3">
          {f("f-email", "email", "Email", { type: "email", placeholder: "name@yourshop.com", autoComplete: "off" })}
          {f("f-pw", "password", "Password", { type: "password", placeholder: "Minimum 8 characters", autoComplete: "new-password" })}
          {f("f-pw2", "confirm", "Confirm password", { type: "password", placeholder: "Re-enter password", autoComplete: "new-password" })}
        </div>
      </Card>
      <Card>
        <CardHeader title="Shop information" />
        <div className="grid gap-4 @min-[640px]/main:grid-cols-2">
          {f("f-shop", "shopName", "Shop name", { placeholder: "e.g. Kiln & Co. Ceramics" })}
          {f("f-addr", "shopAddress", "Shop address", { placeholder: "Street, city, state, ZIP" })}
          <Unavailable label="Shop logo" />
          <Unavailable label="Shop banner" />
        </div>
      </Card>
      <Card>
        <CardHeader title="Business information" description="Optional. Needed before the first payout." />
        <div className="grid gap-4 @min-[640px]/main:grid-cols-2">
          {f("f-tin", "tin", "Taxpayer identification number (TIN)", { placeholder: "e.g. 12-3456789" }, false)}
          {f("f-exp", "tinExpiry", "Expiry date", { type: "date" }, false)}
          <Unavailable label="Tax certificate" />
        </div>
      </Card>
      <div className="flex justify-end gap-2">
        <Button variant="secondary" onClick={() => setKey((k) => k + 1)} disabled={pending}>Reset</Button>
        <Button type="submit" disabled={pending}>{pending ? "Checking…" : "Add vendor"}</Button>
      </div>
    </form>
  );
}

function Unavailable({ label }: { label: string }) {
  return (
    <div className="flex flex-col gap-2">
      <span className="text-[14px] font-semibold">{label}</span>
      <div aria-disabled="true" className="flex items-center gap-3 rounded-md bg-surface-muted p-4 text-[12.5px] text-fg-subtle shadow-[inset_0_0_0_1.5px_var(--border-strong)]">
        <ImagePlus className="size-5 shrink-0" aria-hidden />File storage isn’t configured, so uploads aren’t available yet.
      </div>
    </div>
  );
}
