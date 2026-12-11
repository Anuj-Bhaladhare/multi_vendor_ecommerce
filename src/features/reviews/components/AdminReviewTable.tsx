"use client";

import { useState, useTransition } from "react";
import { Eye, Flag, MessageSquareText, SlidersHorizontal, Star, Store, Trash2 } from "lucide-react";
import { DataTable, type Column } from "@/components/data/DataTable";
import { QuerySelect } from "@/components/data/QuerySelect";
import { Avatar } from "@/components/ui/Avatar";
import { Badge } from "@/components/ui/Badge";
import { Button } from "@/components/ui/Button";
import { AlertDialog, Dialog } from "@/components/ui/Dialog";
import { Switch } from "@/components/ui/Field";
import { toast } from "@/components/ui/Toaster";
import { fmtDate } from "@/lib/format";
import { useQueryState } from "@/lib/use-query-state";
import { cn } from "@/lib/utils";
import { deleteReviewAction, setReviewVisibleAction } from "../admin-actions";
import type { Review } from "../types";

const ICON_BTN = "flex size-9 items-center justify-center rounded-full text-fg-muted hover:bg-surface-sunken hover:text-fg";

export function AdminReviewTable({ rows, total, sellers }: { rows: Review[]; total: number; sellers: [string, string][] }) {
  const { get, set } = useQueryState();
  const filterCount = ["seller", "rating", "visibility"].filter((k) => get(k)).length;
  const [open, setOpen] = useState(filterCount > 0);
  const [view, setView] = useState<Review | null>(null);
  const [confirm, setConfirm] = useState<Review | null>(null);
  const [pending, start] = useTransition();
  const run = (fn: () => Promise<{ ok: boolean; message: string }>, after?: () => void) => start(async () => { const r = await fn(); toast(r.message, { tone: r.ok ? "success" : "error" }); after?.(); });

  const visible = (r: Review) => <Switch label={`Show review #${r.number} on storefront`} checked={r.status === "Published"} disabled={pending} onChange={(e) => run(() => setReviewVisibleAction(r.id, e.target.checked))} />;
  const actions = (r: Review) => (
    <div className="flex items-center justify-end gap-0.5">
      <button type="button" onClick={() => setView(r)} className={ICON_BTN} aria-label={`View review #${r.number}`} title="View review"><Eye className="size-4" aria-hidden /></button>
      <button type="button" onClick={() => setConfirm(r)} className={cn(ICON_BTN, "hover:bg-error-50 hover:text-error-700")} aria-label={`Delete review #${r.number}`} title="Delete review"><Trash2 className="size-4" aria-hidden /></button>
    </div>
  );
  const columns: Column<Review>[] = [
    { key: "id", header: "ID", sortValue: (r) => r.number, csv: (r) => r.number, mobile: false, cell: (r) => <span className="flex flex-col gap-1"><span className="font-semibold tabular-nums">#{r.number}</span>{r.reportedAt && <Badge tone="warning" className="h-5"><Flag aria-hidden />Reported</Badge>}</span> },
    { key: "product", header: "Product · seller", className: "min-w-[220px]", sortValue: (r) => r.productName, csv: (r) => `${r.productName} — ${r.seller}`, cell: (r) => <span className="flex flex-col"><span className="line-clamp-1 font-medium">{r.productName}</span><span className="inline-flex items-center gap-1 text-[12.5px] text-fg-muted"><Store className="size-3.5" aria-hidden />{r.seller}</span></span> },
    { key: "customer", header: "Customer", sortValue: (r) => r.customerName, csv: (r) => r.customerName, cell: (r) => <span className="flex items-center gap-2 whitespace-nowrap"><Avatar name={r.customerName} size={28} />{r.customerName}</span> },
    { key: "rating", header: "Rating", sortValue: (r) => r.rating, csv: (r) => r.rating, cell: (r) => <Badge tone={r.rating >= 4 ? "success" : r.rating === 3 ? "warning" : "error"}><Star className="fill-current" aria-hidden />{r.rating}</Badge> },
    { key: "body", header: "Review", className: "min-w-[240px]", csv: (r) => r.body, mobile: false, cell: (r) => <span className="line-clamp-2 text-fg-muted">{r.body}</span> },
    { key: "reply", header: "Reply", csv: (r) => r.reply ?? "", cell: (r) => <Badge tone={r.reply ? "success" : "neutral"}>{r.reply ? "Replied" : "No reply"}</Badge> },
    { key: "date", header: "Date", sortValue: (r) => r.date, csv: (r) => r.date, cell: (r) => <span className="whitespace-nowrap">{fmtDate(r.date)}</span> },
    { key: "visible", header: "Visible", align: "center", csv: (r) => r.status, cell: visible },
    { key: "actions", header: "Action", srOnlyHeader: true, mobile: false, align: "right", cell: actions },
  ];
  return (
    <>
      <DataTable rows={rows} columns={columns} getRowId={(r) => r.id} noun="reviews" title="Reviews" icon={MessageSquareText} searchPlaceholder="Search by ID, product or customer" searchText={(r) => `${r.number} ${r.productName} ${r.customerName} ${r.seller}`}
        defaultSort={{ key: "date", dir: "desc" }} exportName="customer-reviews" mobileTitle={(r) => r.productName} mobileSubtitle={(r) => `${r.customerName} · ${r.seller}`} mobileActions={actions}
        emptyIcon={MessageSquareText} emptyTitle={total ? "No reviews match" : "No reviews yet"} emptyDescription={total ? "Try clearing a filter." : "Reviews appear after customers receive their orders."}
        emptyAction={filterCount ? <button type="button" onClick={() => set({ seller: null, rating: null, visibility: null })} className="h-10 rounded-full bg-primary-subtle px-4 text-[14px] font-semibold text-primary hover:bg-brand-100">Clear filters</button> : undefined}
        toolbar={<button type="button" onClick={() => setOpen((o) => !o)} aria-expanded={open} className="inline-flex h-10 items-center gap-2 rounded-full bg-surface-sunken px-4 text-[14px] font-semibold hover:bg-neutral-150"><SlidersHorizontal className="size-4" aria-hidden />Filter{filterCount > 0 && <span className="rounded-full bg-primary px-1.5 text-[12px] text-primary-fg tabular-nums">{filterCount}</span>}</button>}
        header={open ? (
          <div className="mb-4 flex flex-wrap gap-3 rounded-md bg-surface-muted p-4">
            <QuerySelect param="seller" label="Store" options={[["", "All stores"], ...sellers]} defaultValue="" />
            <QuerySelect param="rating" label="Rating" options={[["", "All"], ["5", "5★"], ["4", "4★"], ["3", "3★"], ["low", "≤2★"]]} defaultValue="" />
            <QuerySelect param="visibility" label="Visibility" options={[["", "All"], ["visible", "Visible"], ["hidden", "Hidden"], ["reported", "Reported by seller"]]} defaultValue="" />
          </div>
        ) : null} />
      <Dialog open={!!view} onClose={() => setView(null)} label="Review details" className="[--w:520px]">
        {view && (
          <div className="flex flex-col gap-4 p-6">
            <div><h2 className="text-h4">Review #{view.number}</h2><p className="text-small text-fg-muted">{view.customerName} · {fmtDate(view.date)} · Order {view.orderRef}</p></div>
            <p className="flex items-center justify-between gap-3 rounded-md bg-surface-muted p-3 text-[13.5px]"><span><b>{view.productName}</b><span className="block text-fg-muted">{view.seller}</span></span><Badge tone="brand"><Star className="fill-current" aria-hidden />{view.rating}</Badge></p>
            <p className="text-[14px] text-pretty">{view.body}</p>
            {view.reply && <div className="rounded-md bg-primary-subtle p-3 text-[13.5px]"><b className="block text-primary">Response from {view.seller}</b>{view.reply}</div>}
            {view.reportedAt && <div className="rounded-md bg-warning-50 p-3 text-[13.5px] text-warning-800"><b className="block">Reported by {view.seller} · {fmtDate(view.reportedAt)}</b>{view.reportReason}</div>}
            <div className="flex flex-wrap items-center justify-between gap-3 pt-2 divider-t">
              <label className="flex items-center gap-2 text-[14px] font-medium">{visible(view)}Visible on storefront</label>
              <Button variant="secondary" onClick={() => setView(null)}>Close</Button>
            </div>
          </div>
        )}
      </Dialog>
      <AlertDialog open={!!confirm} onClose={() => setConfirm(null)} title={`Delete review #${confirm?.number ?? ""}?`} description="It’s removed from the product page and the seller’s hub, and the product rating is recalculated. This can’t be undone. Hiding keeps a record instead." confirmLabel="Delete review" pending={pending} icon={<Trash2 className="size-5" aria-hidden />} onConfirm={() => confirm && run(() => deleteReviewAction(confirm.id), () => setConfirm(null))} />
    </>
  );
}
