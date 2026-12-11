"use client";

import { useActionState, useState } from "react";
import { CircleCheck, ShieldCheck, TriangleAlert } from "lucide-react";
import { Avatar } from "@/components/ui/Avatar";
import { Button } from "@/components/ui/Button";
import { Field, Input, Select } from "@/components/ui/Field";
import { FormBanner } from "@/features/auth/components/FormBanner";
import { PHONE_CODES } from "@/features/checkout/address";
import { initials } from "@/lib/utils";
import { saveProfileAction, type ActionState } from "../actions";
import type { Profile } from "../types";

export function ProfileForm({ profile, statsLine }: { profile: Profile; statsLine: string }) {
  const [state, action, pending] = useActionState(saveProfileAction, { ok: false } as ActionState);
  const [dirty, setDirty] = useState(false);
  const [formKey, setFormKey] = useState(0);
  const [lastStamp, setLastStamp] = useState<number | undefined>(undefined);
  if (state.stamp !== lastStamp) {
    setLastStamp(state.stamp);
    if (state.ok) setDirty(false);
  }
  const e = state.errors ?? {};
  const name = `${profile.firstName} ${profile.lastName}`.trim();
  const hint = pending ? "Saving…" : dirty ? "You have unsaved changes" : state.ok ? "All changes saved" : "Leave password blank to keep your current one";

  return (
    <section aria-labelledby="profile-h" className="flex flex-col gap-6 rounded-xl bg-surface p-5 shadow-xs sm:p-6">
      <div>
        <h1 id="profile-h" className="text-h2">Profile info</h1>
        <p className="text-small text-fg-muted">Your name, contact details and password</p>
      </div>
      {(!profile.firstName || !profile.phone) && (
        <div className="flex items-center gap-2.5 rounded-lg bg-warning-50 p-3.5 text-[13.5px] text-warning-800"><TriangleAlert className="size-4 shrink-0" aria-hidden /><span><b>Finish setting up your profile.</b> Add your name and phone so sellers can reach you about deliveries.</span></div>
      )}
      <div className="flex items-center gap-4">
        <Avatar name={name} label={initials(name)} tint="brand" size={64} />
        <span className="flex flex-col"><span className="text-h4">{name || "Your name"}</span><span className="flex items-center gap-1.5 text-[13px] text-fg-muted"><ShieldCheck className="size-4 text-primary" aria-hidden />{statsLine}</span></span>
      </div>
      <FormBanner error={state.formError} message={state.ok ? state.message : undefined} />
      <form key={formKey} action={action} noValidate onChange={() => setDirty(true)} className="flex flex-col gap-5">
        <div className="grid gap-4 sm:grid-cols-2">
          <Field label="First name" htmlFor="pf-first" error={e.firstName}><Input id="pf-first" name="firstName" defaultValue={profile.firstName} placeholder="First name" autoComplete="given-name" invalid={!!e.firstName} /></Field>
          <Field label="Last name" htmlFor="pf-last" error={e.lastName}><Input id="pf-last" name="lastName" defaultValue={profile.lastName} placeholder="Last name" autoComplete="family-name" invalid={!!e.lastName} /></Field>
          <Field label="Phone number" htmlFor="pf-phone" error={e.phone}>
            <div className="flex gap-2">
              <Select name="phoneCode" defaultValue={profile.phoneCode} aria-label="Country code" wrapperClassName="w-[92px] shrink-0">{PHONE_CODES.map((c) => <option key={c}>{c}</option>)}</Select>
              <Input id="pf-phone" name="phone" type="tel" defaultValue={profile.phone} placeholder="(555) 000-0000" autoComplete="tel-national" invalid={!!e.phone} />
            </div>
          </Field>
          <Field label="Email" htmlFor="pf-email" error={e.email} labelAside={profile.emailVerified ? <span className="flex items-center gap-1 text-[12px] font-semibold text-success-700"><CircleCheck className="size-3.5" aria-hidden />Verified</span> : <span className="text-[12px] text-fg-subtle">Not verified</span>}>
            <Input id="pf-email" name="email" type="email" defaultValue={profile.email} placeholder="you@email.com" autoComplete="email" invalid={!!e.email} />
          </Field>
          <Field label="New password" htmlFor="pf-pw" error={e.password}><Input id="pf-pw" name="password" type="password" placeholder="Minimum 8 characters" autoComplete="new-password" invalid={!!e.password} /></Field>
          <Field label="Confirm password" htmlFor="pf-pw2" error={e.confirm}><Input id="pf-pw2" name="confirm" type="password" placeholder="Minimum 8 characters" autoComplete="new-password" invalid={!!e.confirm} /></Field>
        </div>
        <div className="flex flex-wrap items-center justify-end gap-3 pt-4 divider-t">
          <span className="mr-auto text-[13px] text-fg-muted" aria-live="polite">{hint}</span>
          <Button variant="secondary" onClick={() => { setFormKey((k) => k + 1); setDirty(false); }} disabled={!dirty || pending}>Discard</Button>
          <Button type="submit" disabled={pending} aria-busy={pending}>{pending ? "Saving…" : "Save changes"}</Button>
        </div>
      </form>
    </section>
  );
}
