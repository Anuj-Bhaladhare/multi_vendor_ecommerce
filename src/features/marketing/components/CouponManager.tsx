"use client";

import { useState, useTransition } from "react";
import { Copy, Eye, Pencil, Sparkles, Store, TicketPercent, Trash2 } from "lucide-react";
import { DataTable, type Column } from "@/components/data/DataTable";
import { Badge } from "@/components/ui/Badge";
import { Button } from "@/components/ui/Button";
import { Card, CardHeader } from "@/components/ui/Card";
import { AlertDialog, Dialog } from "@/components/ui/Dialog";
import { Field, Input, Select, Switch } from "@/components/ui/Field";
import { toast } from "@/components/ui/Toaster";
import { REPORT_TODAY } from "@/features/reports/periods";
import { fmtDate, money } from "@/lib/format";
import { cn } from "@/lib/utils";
import { deleteCouponAction, saveCouponAction, setCouponActiveAction } from "../actions";
import { couponToForm, EMPTY_COUPON_FORM, validateCouponForm, type CouponFormErrors } from "../coupon-form";
import { COUPON_TYPES, type Coupon, type CouponFormValues } from "../types";

const ICON_BTN = "flex size-9 items-center justify-center rounded-full text-fg-muted hover:bg-surface-sunken hover:text-fg";

function phase(c: Coupon): "Expired" | "Scheduled" | null {
  if (c.endsAt < REPORT_TODAY) return "Expired";
  if (c.startsAt > REPORT_TODAY) return "Scheduled";
  return null;
}
function valueLabel(c: Coupon): string {
  if (c.type === "Free delivery") return "Free delivery";
  return c.discountType === "Percent" ? `${c.amount}% off${c.maxDiscount ? ` (up to ${money(c.maxDiscount)})` : ""}` : `${money(c.amount)} off`;
}

export function CouponManager({ coupons, customers, storeName }: { coupons: Coupon[]; customers: { id: string; name: string }[]; storeName: string }) {
  const [v, setV] = useState<CouponFormValues>(EMPTY_COUPON_FORM);
  const [editing, setEditing] = useState<string | null>(null);
  const [errors, setErrors] = useState<CouponFormErrors>({});
  const [viewing, setViewing] = useState<Coupon | null>(null);
  const [confirm, setConfirm] = useState<Coupon | null>(null);
  const [pending, start] = useTransition();
  const free = v.type === "Free delivery";
  const custName = (id: string | null) => (id ? (customers.find((c) => c.id === id)?.name ?? "One customer") : "All customers");

  const set = <K extends keyof CouponFormValues>(k: K, val: CouponFormValues[K]) => {
    setV((s) => ({ ...s, [k]: val }));
    if (errors[k]) setErrors((e) => ({ ...e, [k]: undefined }));
  };
  const reset = () => { setV(EMPTY_COUPON_FORM); setEditing(null); setErrors({}); };
  const submit = () => {
    const local = validateCouponForm(v);
    setErrors(local.errors);
    if (!local.input) return;
    start(async () => {
      const r = await saveCouponAction(v, editing ?? undefined);
      if (!r.ok) { setErrors(r.errors ?? {}); toast(r.message, { tone: "error" }); return; }
      toast(r.message, { tone: "success" });
      reset();
    });
  };
  const edit = (c: Coupon) => {
    setEditing(c.id);
    setV(couponToForm(c));
    setErrors({});
    document.getElementById("coupon-form")?.scrollIntoView({ behavior: "smooth", block: "start" });
  };
  const run = (fn: () => Promise<{ ok: boolean; message: string }>, after?: () => void) => start(async () => { const r = await fn(); toast(r.message, { tone: r.ok ? "success" : "error" }); after?.(); });
  const err = (k: keyof CouponFormValues) => ({ "aria-invalid": errors[k] ? true : undefined, "aria-describedby": errors[k] ? `c-${k}-error` : undefined });

  const actions = (c: Coupon) => (
    <div className="flex items-center justify-end gap-0.5">
      <button type="button" onClick={() => setViewing(c)} className={ICON_BTN} aria-label={`View ${c.title}`} title="View coupon"><Eye className="size-4" aria-hidden /></button>
      <button type="button" onClick={() => edit(c)} className={ICON_BTN} aria-label={`Edit ${c.title}`} title="Edit coupon"><Pencil className="size-4" aria-hidden /></button>
      <button type="button" onClick={() => setConfirm(c)} className={cn(ICON_BTN, "hover:bg-error-50 hover:text-error-700")} aria-label={`Delete ${c.title}`} title="Delete coupon"><Trash2 className="size-4" aria-hidden /></button>
    </div>
  );

  const columns: Column<Coupon>[] = [
    { key: "title", header: "Coupon", className: "min-w-[220px]", sortValue: (c) => c.title, csv: (c) => `${c.title} (${c.code})`, mobile: false, cell: (c) => <span className="flex flex-col"><span className="font-semibold">{c.title}</span><span className="text-[12.5px] text-fg-muted">Code <b className="font-mono text-fg">{c.code}</b></span></span> },
    { key: "type", header: "Type", sortValue: (c) => c.type, csv: (c) => c.type, cell: (c) => <span className="flex flex-col"><span>{c.type}</span><span className="text-[12.5px] text-fg-muted">{valueLabel(c)}</span></span> },
    {
      key: "duration", header: "Duration", sortValue: (c) => c.startsAt, csv: (c) => `${c.startsAt} – ${c.endsAt}`,
      cell: (c) => { const p = phase(c); return <span className="flex flex-col gap-1"><span className="whitespace-nowrap tabular-nums">{fmtDate(c.startsAt)} – {fmtDate(c.endsAt)}</span>{p && <Badge tone={p === "Expired" ? "neutral" : "info"} className="h-5 self-start">{p}</Badge>}</span>; },
    },
    { key: "limit", header: "Limit", sortValue: (c) => c.used, csv: (c) => `Per user ${c.limitPerUser}; used ${c.used}`, cell: (c) => <span className="flex flex-col text-[13px]"><span>Per user {c.limitPerUser}</span><span className="text-fg-muted">Used {c.used} times</span></span> },
    { key: "bearer", header: "Discount bearer", csv: () => "Seller", cell: (c) => <span className="flex flex-col text-[13px]"><span>Seller</span><span className="text-fg-muted">{custName(c.customerId)}</span></span> },
    {
      key: "active", header: "Active", align: "center", csv: (c) => (c.isActive ? "Yes" : "No"),
      cell: (c) => <Switch label={`${c.title} active`} checked={c.isActive && phase(c) !== "Expired"} disabled={pending || phase(c) === "Expired"} title={phase(c) === "Expired" ? "Expired coupons can’t be turned on — edit the dates first" : "Turn a coupon off to pause it without deleting it"} onChange={(e) => run(() => setCouponActiveAction(c.id, e.target.checked))} />,
    },
    { key: "actions", header: "Actions", srOnlyHeader: true, mobile: false, align: "right", cell: actions },
  ];

  return (
    <>
      <Card id="coupon-form" className="scroll-mt-24">
        <CardHeader icon={TicketPercent} title={editing ? "Edit coupon" : "Add new coupon"} actions={editing ? <Badge tone="info">Editing {v.code}</Badge> : undefined} />
        <form noValidate onSubmit={(e) => { e.preventDefault(); submit(); }} className="grid grid-cols-1 gap-5 @min-[640px]/main:grid-cols-2 @min-[1000px]/main:grid-cols-3">
          <Field label="Coupon type" htmlFor="c-type" required error={errors.type}>
            <Select id="c-type" value={v.type} onChange={(e) => set("type", e.target.value as CouponFormValues["type"])} {...err("type")}>
              <option value="">Select coupon type</option>
              {COUPON_TYPES.map((t) => <option key={t}>{t}</option>)}
            </Select>
          </Field>
          <Field label="Coupon title" htmlFor="c-title" required error={errors.title}>
            <Input id="c-title" value={v.title} onChange={(e) => set("title", e.target.value)} placeholder="e.g. Winter warm-up — 15% off" {...err("title")} />
          </Field>
          <Field label="Coupon code" htmlFor="c-code" required error={errors.code} labelAside={<button type="button" onClick={() => set("code", Math.random().toString(36).slice(2, 10).toUpperCase())} className="inline-flex items-center gap-1 text-[13px] font-semibold text-primary hover:underline"><Sparkles className="size-3.5" aria-hidden />Generate code</button>}>
            <Input id="c-code" value={v.code} onChange={(e) => set("code", e.target.value.toUpperCase())} placeholder="e.g. WINTER15" className="font-mono uppercase" {...err("code")} />
          </Field>
          <Field label="Customer" htmlFor="c-customer">
            <Select id="c-customer" value={v.customerId} onChange={(e) => set("customerId", e.target.value)}>
              <option value="">All customers</option>
              {customers.map((c) => <option key={c.id} value={c.id}>{c.name}</option>)}
            </Select>
          </Field>
          <Field label="Limit for same user" htmlFor="c-limitPerUser" required error={errors.limitPerUser}>
            <Input id="c-limitPerUser" type="number" min="1" value={v.limitPerUser} onChange={(e) => set("limitPerUser", e.target.value)} placeholder="e.g. 1" {...err("limitPerUser")} />
          </Field>
          {!free && (
            <>
              <Field label="Discount type" htmlFor="c-discountType">
                <Select id="c-discountType" value={v.discountType} onChange={(e) => set("discountType", e.target.value as CouponFormValues["discountType"])}>
                  <option value="Amount">Amount ($)</option>
                  <option value="Percent">Percent (%)</option>
                </Select>
              </Field>
              <Field label={v.discountType === "Percent" ? "Discount (%)" : "Discount amount ($)"} htmlFor="c-amount" required error={errors.amount}>
                <Input id="c-amount" type="number" min="0" step={v.discountType === "Percent" ? "1" : "0.01"} value={v.amount} onChange={(e) => set("amount", e.target.value)} {...err("amount")} />
              </Field>
              {v.discountType === "Percent" && (
                <Field label="Maximum discount ($)" htmlFor="c-maxDiscount" error={errors.maxDiscount} hint="Optional cap per order.">
                  <Input id="c-maxDiscount" type="number" min="0" step="0.01" value={v.maxDiscount} onChange={(e) => set("maxDiscount", e.target.value)} {...err("maxDiscount")} />
                </Field>
              )}
            </>
          )}
          <Field label="Minimum purchase ($)" htmlFor="c-minPurchase" error={errors.minPurchase} hint="Counts only items from your store.">
            <Input id="c-minPurchase" type="number" min="0" step="0.01" value={v.minPurchase} onChange={(e) => set("minPurchase", e.target.value)} placeholder="e.g. 50" {...err("minPurchase")} />
          </Field>
          <Field label="Start date" htmlFor="c-startsAt" required error={errors.startsAt}>
            <Input id="c-startsAt" type="date" value={v.startsAt} onChange={(e) => set("startsAt", e.target.value)} {...err("startsAt")} />
          </Field>
          <Field label="Expire date" htmlFor="c-endsAt" required error={errors.endsAt}>
            <Input id="c-endsAt" type="date" value={v.endsAt} min={v.startsAt || undefined} onChange={(e) => set("endsAt", e.target.value)} {...err("endsAt")} />
          </Field>
          <div className="flex items-end justify-end gap-2 @min-[640px]/main:col-span-2 @min-[1000px]/main:col-span-3">
            <Button variant="secondary" onClick={reset} disabled={pending}>{editing ? "Cancel edit" : "Reset"}</Button>
            <Button type="submit" disabled={pending}>{pending ? "Saving…" : editing ? "Update coupon" : "Submit"}</Button>
          </div>
        </form>
      </Card>

      <DataTable
        rows={coupons}
        columns={columns}
        getRowId={(c) => c.id}
        noun="coupons"
        title="Coupon list"
        icon={TicketPercent}
        searchPlaceholder="Search by title or code"
        searchText={(c) => `${c.title} ${c.code}`}
        exportName="coupons"
        mobileTitle={(c) => c.title}
        mobileSubtitle={(c) => <span className="font-mono">{c.code}</span>}
        mobileActions={actions}
        emptyIcon={TicketPercent}
        emptyTitle="No coupons yet"
        emptyDescription="Create a coupon above. It only discounts your items, and you cover the discount."
      />

      <Dialog open={!!viewing} onClose={() => setViewing(null)} label="Coupon details" className="[--w:440px]">
        {viewing && (
          <div className="flex flex-col gap-4 p-6">
            <span className="inline-flex items-center gap-1.5 text-[13px] font-semibold text-fg-muted"><Store className="size-4" aria-hidden />{storeName} coupon</span>
            <div className="flex items-center justify-between gap-4 rounded-md bg-primary-subtle p-5 text-primary">
              <span className="flex flex-col"><h2 className="text-h4 text-fg">{viewing.title}</h2><span className="text-small">{viewing.type}</span></span>
              <span className="text-right font-display text-[30px] leading-none font-semibold">{viewing.type === "Free delivery" ? "Free" : viewing.discountType === "Percent" ? `${viewing.amount}%` : money(viewing.amount)}<span className="block text-[13px] font-medium">{viewing.type === "Free delivery" ? "delivery" : "off"}</span></span>
            </div>
            <button type="button" onClick={async () => { try { await navigator.clipboard.writeText(viewing.code); toast("Code copied", { tone: "success" }); } catch { toast("Couldn’t copy", { tone: "error" }); } }} className="inline-flex h-10 items-center justify-center gap-2 rounded-full bg-surface-sunken font-mono text-[15px] font-semibold tracking-widest hover:bg-neutral-150">
              {viewing.code}<Copy className="size-4" aria-hidden /><span className="sr-only">Copy code</span>
            </button>
            <dl className="grid grid-cols-2 gap-3 text-[13.5px]">
              {([["Customer", custName(viewing.customerId)], ["Limit per user", String(viewing.limitPerUser)], ["Minimum purchase", viewing.minPurchase ? money(viewing.minPurchase) : "None"], ["Used", `${viewing.used} times`], ["Starts", fmtDate(viewing.startsAt)], ["Expires", fmtDate(viewing.endsAt)]] as const).map(([k, val]) => (
                <div key={k}><dt className="text-fg-muted">{k}</dt><dd className="font-semibold">{val}</dd></div>
              ))}
            </dl>
          </div>
        )}
      </Dialog>
      <AlertDialog
        open={!!confirm}
        onClose={() => setConfirm(null)}
        title={`Delete “${confirm?.title ?? ""}”?`}
        description="Shoppers can no longer apply this code. Orders that already used it keep their discount."
        confirmLabel="Delete coupon"
        pending={pending}
        icon={<Trash2 className="size-5" aria-hidden />}
        onConfirm={() => confirm && run(() => deleteCouponAction(confirm.id), () => { if (editing === confirm.id) reset(); setConfirm(null); })}
      />
    </>
  );
}
