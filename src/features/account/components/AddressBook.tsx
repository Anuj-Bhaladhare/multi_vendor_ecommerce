"use client";

import { useActionState, useState, useTransition } from "react";
import { Building2, Check, CircleAlert, House, MapPin, MapPinPlus, MessageSquareText, Pencil, Phone, Plus, Trash2, X } from "lucide-react";
import { EmptyState } from "@/components/data/EmptyState";
import { Button } from "@/components/ui/Button";
import { Field, Input, Select, Textarea } from "@/components/ui/Field";
import { toast } from "@/components/ui/Toaster";
import { COUNTRIES, PHONE_CODES } from "@/features/checkout/address";
import { cn, pluralize } from "@/lib/utils";
import { deleteAddressAction, saveAddressAction, setDefaultAddressAction, type ActionState } from "../actions";
import { ADDRESS_LABELS, type AddressLabel, type SavedAddress } from "../types";

const ICONS = { Home: House, Office: Building2, Other: MapPin } as const;

function AddressForm({ initial, onDone }: { initial?: SavedAddress; onDone: () => void }) {
  const [state, action, pending] = useActionState(saveAddressAction, { ok: false } as ActionState);
  const [label, setLabel] = useState<AddressLabel>(initial?.label ?? "Home");
  const [isDefault, setIsDefault] = useState(initial?.isDefault ?? false);
  const [lastStamp, setLastStamp] = useState<number | undefined>(undefined);
  if (state.stamp !== lastStamp) {
    setLastStamp(state.stamp);
    if (state.ok) { toast(state.message ?? "Saved"); onDone(); }
  }
  const e = state.errors ?? {};
  const nErr = Object.keys(e).length;
  const title = initial ? "Edit address" : "Add a new address";
  const err = (k: keyof typeof e) => ({ invalid: Boolean(e[k]), "aria-describedby": e[k] ? `ad-${k}-error` : undefined });
  return (
    <section aria-label={title} className="flex flex-col gap-5 rounded-xl bg-surface p-5 shadow-sm ring-selected sm:p-6">
      <div className="flex items-start gap-3">
        <span className="flex size-10 items-center justify-center rounded-full bg-primary-subtle text-primary"><MapPinPlus className="size-5" aria-hidden /></span>
        <span className="flex flex-1 flex-col"><h2 className="text-h4">{title}</h2><span className="text-[12.5px] text-fg-muted">Fields marked * are required.</span></span>
        <button type="button" onClick={onDone} aria-label="Close form" className="flex size-9 items-center justify-center rounded-full hover:bg-surface-sunken"><X className="size-4" aria-hidden /></button>
      </div>
      {(nErr > 0 || state.formError) && <div role="alert" className="flex items-center gap-2 rounded-lg bg-error-50 px-4 py-3 text-[13.5px] font-semibold text-error-700"><CircleAlert className="size-4" aria-hidden />{state.formError ?? `${pluralize(nErr, "field")} need${nErr === 1 ? "s" : ""} attention.`}</div>}
      <form action={action} noValidate className="flex flex-col gap-4">
        {initial && <input type="hidden" name="id" value={initial.id} />}
        <input type="hidden" name="label" value={label} />
        <div className="flex flex-col gap-2">
          <span id="ad-label" className="text-[14px] font-semibold">Address label<span className="text-error-500" aria-hidden>*</span></span>
          <div role="radiogroup" aria-labelledby="ad-label" className="flex gap-2">
            {ADDRESS_LABELS.map((l) => <button key={l} type="button" role="radio" aria-checked={label === l} onClick={() => setLabel(l)} className={cn("h-10 rounded-full px-5 text-[14px] font-semibold", label === l ? "bg-primary-subtle text-primary ring-selected" : "bg-surface ring-field")}>{l}</button>)}
          </div>
        </div>
        <div className="grid gap-4 sm:grid-cols-2">
          <Field label="Contact name" required htmlFor="ad-name" error={e.name}><Input id="ad-name" name="name" defaultValue={initial?.name} placeholder="Who should receive the package?" autoComplete="name" {...err("name")} /></Field>
          <Field label="Phone" required htmlFor="ad-phone" error={e.phone}>
            <div className="flex gap-2">
              <Select name="phoneCode" defaultValue={initial?.phoneCode ?? "+1"} aria-label="Country code" wrapperClassName="w-[92px] shrink-0">{PHONE_CODES.map((c) => <option key={c}>{c}</option>)}</Select>
              <Input id="ad-phone" name="phone" type="tel" defaultValue={initial?.phone} placeholder="(555) 000-0000" autoComplete="tel-national" {...err("phone")} />
            </div>
          </Field>
          <Field label="Street address" required htmlFor="ad-street" error={e.street}><Input id="ad-street" name="street" defaultValue={initial?.street} placeholder="Street and house number" autoComplete="address-line1" {...err("street")} /></Field>
          <Field label={<>Apartment, suite, floor <span className="font-normal text-fg-subtle">optional</span></>} htmlFor="ad-apt"><Input id="ad-apt" name="apt" defaultValue={initial?.apt} placeholder="e.g. Apt 5C" autoComplete="address-line2" /></Field>
          <Field label="City" required htmlFor="ad-city" error={e.city}><Input id="ad-city" name="city" defaultValue={initial?.city} placeholder="City" autoComplete="address-level2" {...err("city")} /></Field>
          <Field label="State / region" required htmlFor="ad-region" error={e.region}><Input id="ad-region" name="region" defaultValue={initial?.region} placeholder="e.g. NY" autoComplete="address-level1" {...err("region")} /></Field>
          <Field label="ZIP / postal code" required htmlFor="ad-zip" error={e.zip}><Input id="ad-zip" name="zip" defaultValue={initial?.zip} placeholder="e.g. 11249" autoComplete="postal-code" {...err("zip")} /></Field>
          <Field label="Country" required htmlFor="ad-country" error={e.country}>
            <Select id="ad-country" name="country" defaultValue={initial?.country ?? "United States"} {...err("country")}><option value="">Select country…</option>{COUNTRIES.map((c) => <option key={c}>{c}</option>)}</Select>
          </Field>
          <Field label={<>Delivery instructions <span className="font-normal text-fg-subtle">optional</span></>} htmlFor="ad-note" hint="Shared with the seller and courier for every package." className="sm:col-span-2">
            <Textarea id="ad-note" name="note" defaultValue={initial?.note} rows={2} maxLength={200} placeholder="Gate code, leave with doorman, call on arrival…" className="min-h-[72px]" />
          </Field>
        </div>
        <label className="flex cursor-pointer items-center gap-2.5 text-[14px] font-semibold">
          <input type="checkbox" name="isDefault" checked={isDefault} onChange={(ev) => setIsDefault(ev.target.checked)} className="peer sr-only" />
          <span aria-hidden className={cn("flex size-5 items-center justify-center rounded-xs peer-focus-visible:shadow-[0_0_0_2px_var(--ring)]", isDefault ? "bg-primary text-primary-fg" : "shadow-[inset_0_0_0_1.5px_var(--neutral-300)]")}>{isDefault && <Check className="size-3.5" />}</span>
          Set as my default delivery address
        </label>
        <div className="flex justify-end gap-2 pt-4 divider-t">
          <Button variant="secondary" onClick={onDone}>Cancel</Button>
          <Button type="submit" disabled={pending}>{pending ? "Saving…" : initial ? "Save changes" : "Save address"}</Button>
        </div>
      </form>
    </section>
  );
}

export function AddressBook({ addresses }: { addresses: SavedAddress[] }) {
  const [editing, setEditing] = useState<SavedAddress | "new" | null>(null);
  const [confirmId, setConfirmId] = useState<string | null>(null);
  const [, start] = useTransition();
  const run = (fn: () => Promise<boolean>, msg: string) => start(async () => { const ok = await fn(); toast(ok ? msg : "Something went wrong — try again", { tone: ok ? "success" : "error" }); setConfirmId(null); });

  return (
    <section aria-labelledby="addr-h" className="flex flex-col gap-4">
      <div className="flex flex-wrap items-end justify-between gap-3">
        <div><h1 id="addr-h" className="text-h2">My addresses</h1><p className="text-small text-fg-muted tabular-nums">{pluralize(addresses.length, "address", "addresses")} · every seller ships to the address you pick at checkout.</p></div>
        {editing === null && addresses.length > 0 && <Button onClick={() => setEditing("new")}><Plus className="size-4" aria-hidden />Add new address</Button>}
      </div>
      {editing !== null && <AddressForm key={editing === "new" ? "new" : editing.id} initial={editing === "new" ? undefined : editing} onDone={() => setEditing(null)} />}
      {!addresses.length && editing === null ? (
        <div className="rounded-xl bg-surface shadow-xs"><EmptyState icon={MapPin} title="No saved addresses yet" description="Add a delivery address once and use it at checkout with any seller." action={<Button onClick={() => setEditing("new")}><Plus className="size-4" aria-hidden />Add your first address</Button>} /></div>
      ) : (
        <ul aria-label="Saved addresses" className="grid gap-4 md:grid-cols-2">
          {addresses.map((a) => {
            const Icon = ICONS[a.label];
            return (
              <li key={a.id}>
                <article className={cn("flex h-full flex-col gap-3 rounded-xl bg-surface p-5 shadow-xs", a.isDefault && "ring-selected")}>
                  <div className="flex items-center gap-2">
                    <span className="flex items-center gap-1.5 font-semibold"><Icon className="size-4 text-fg-muted" aria-hidden />{a.label}</span>
                    {a.isDefault && <span className="flex items-center gap-1 rounded-full bg-primary-subtle px-2 py-0.5 text-[11.5px] font-semibold text-primary"><Check className="size-3" aria-hidden />Default</span>}
                    <span className="ml-auto text-[12px] text-fg-subtle tabular-nums">{a.usedCount ? `Used for ${pluralize(a.usedCount, "order")}` : "Not used yet"}</span>
                  </div>
                  <address className="flex flex-col text-[14px] not-italic">
                    <b>{a.name}</b>
                    <span className="text-fg-muted">{[a.street, a.apt].filter(Boolean).join(", ")}</span>
                    <span className="text-fg-muted">{a.city}, {a.region} {a.zip}, {a.country}</span>
                    <span className="mt-1 flex items-center gap-1.5 text-fg-muted"><Phone className="size-3.5" aria-hidden />{a.phoneCode} {a.phone}</span>
                    {a.note && <span className="mt-1 flex items-start gap-1.5 text-[13px] text-fg-muted"><MessageSquareText className="mt-0.5 size-3.5 shrink-0" aria-hidden />{a.note}</span>}
                  </address>
                  {confirmId === a.id ? (
                    <div role="alert" className="mt-auto flex flex-wrap items-center gap-2 rounded-lg bg-error-50 p-3 text-[13.5px]">
                      <span className="flex-1 font-semibold text-error-700">Remove this address?</span>
                      <Button size="sm" variant="secondary" onClick={() => setConfirmId(null)}>Keep</Button>
                      <Button size="sm" variant="destructive" onClick={() => run(() => deleteAddressAction(a.id), "Address removed")}>Remove</Button>
                    </div>
                  ) : (
                    <div className="mt-auto flex flex-wrap items-center gap-2 pt-3 divider-t">
                      <Button size="sm" variant="ghost" onClick={() => setEditing(a)}><Pencil className="size-3.5" aria-hidden />Edit</Button>
                      {!a.isDefault && <Button size="sm" variant="ghost" onClick={() => run(() => setDefaultAddressAction(a.id), "Default address updated")}>Set as default</Button>}
                      <button type="button" onClick={() => setConfirmId(a.id)} aria-label={`Remove ${a.label} address`} className="ml-auto flex size-9 items-center justify-center rounded-full text-fg-muted hover:bg-error-50 hover:text-error-700"><Trash2 className="size-4" aria-hidden /></button>
                    </div>
                  )}
                </article>
              </li>
            );
          })}
          {editing === null && addresses.length > 0 && (
            <li><button type="button" onClick={() => setEditing("new")} className="flex h-full min-h-[180px] w-full flex-col items-center justify-center gap-2 rounded-xl text-[14px] font-semibold text-fg-muted shadow-[inset_0_0_0_1.5px_var(--border-strong)] hover:bg-surface hover:text-primary"><Plus className="size-5" aria-hidden />Add a new address</button></li>
          )}
        </ul>
      )}
    </section>
  );
}
