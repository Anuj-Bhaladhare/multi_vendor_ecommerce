"use client";

import { useState, useTransition } from "react";
import { BadgeCheck, Eye, Flag, MessageSquareText, Reply, SlidersHorizontal, Star } from "lucide-react";
import { DataTable, type Column } from "@/components/data/DataTable";
import { Avatar } from "@/components/ui/Avatar";
import { Badge } from "@/components/ui/Badge";
import { Button } from "@/components/ui/Button";
import { Dialog } from "@/components/ui/Dialog";
import { Field, Textarea } from "@/components/ui/Field";
import { toast } from "@/components/ui/Toaster";
import { fmtDate } from "@/lib/format";
import { useQueryState } from "@/lib/use-query-state";
import { cn } from "@/lib/utils";
import { replyToReviewAction, reportReviewAction } from "../actions";
import type { Review } from "../types";

export const RATING_FILTERS = [["all", "All"], ["5", "5★"], ["4", "4★"], ["3", "3★"], ["low", "≤2★"]] as const;
export const REPLY_FILTERS = [["all", "All"], ["needs-reply", "Needs reply"], ["replied", "Replied"]] as const;
const ICON_BTN = "flex size-9 items-center justify-center rounded-full text-fg-muted hover:bg-surface-sunken hover:text-fg";

export function VendorReviewTable({ rows, total, storeName }: { rows: Review[]; total: number; storeName: string }) {
  const { get, set } = useQueryState();
  const rating = get("rating", "all");
  const reply = get("reply", "all");
  const filterCount = Number(rating !== "all") + Number(reply !== "all");
  const [open, setOpen] = useState(filterCount > 0);
  const [active, setActive] = useState<{ review: Review; mode: "view" | "report" } | null>(null);
  const [text, setText] = useState("");
  const [pending, start] = useTransition();

  const openDialog = (review: Review, mode: "view" | "report") => {
    setActive({ review, mode });
    setText(mode === "view" ? (review.reply ?? "") : "");
  };
  const submit = () =>
    active &&
    start(async () => {
      const r = active.mode === "view" ? await replyToReviewAction(active.review.id, text) : await reportReviewAction(active.review.id, text);
      toast(r.message, { tone: r.ok ? "success" : "error" });
      if (r.ok) setActive(null);
    });

  const actions = (r: Review) => (
    <div className="flex items-center justify-end gap-0.5">
      <button type="button" onClick={() => openDialog(r, "view")} className={ICON_BTN} aria-label={`View review #${r.number}`} title="View review"><Eye className="size-4" aria-hidden /></button>
      <button type="button" onClick={() => openDialog(r, "view")} className={ICON_BTN} aria-label={`Reply to review #${r.number}`} title="Reply"><Reply className="size-4" aria-hidden /></button>
      <button type="button" onClick={() => openDialog(r, "report")} disabled={!!r.reportedAt} className={cn(ICON_BTN, "disabled:opacity-40")} aria-label={`Report review #${r.number}`} title={r.reportedAt ? "Already reported" : "Report abuse"}><Flag className="size-4" aria-hidden /></button>
    </div>
  );

  const columns: Column<Review>[] = [
    { key: "id", header: "Review", sortValue: (r) => r.number, csv: (r) => r.number, mobile: false, cell: (r) => <span className="font-semibold tabular-nums">#{r.number}</span> },
    { key: "product", header: "Product", className: "min-w-[200px]", sortValue: (r) => r.productName, csv: (r) => r.productName, cell: (r) => <span className="line-clamp-2 font-medium">{r.productName}</span> },
    {
      key: "customer", header: "Customer", className: "min-w-[180px]", sortValue: (r) => r.customerName, csv: (r) => r.customerName,
      cell: (r) => <span className="flex items-center gap-2"><Avatar name={r.customerName} size={30} /><span className="flex flex-col"><span className="font-medium">{r.customerName}</span>{r.verified && <span className="inline-flex items-center gap-1 text-[12px] text-success-700"><BadgeCheck className="size-3.5" aria-hidden />Verified buyer</span>}</span></span>,
    },
    { key: "rating", header: "Rating", sortValue: (r) => r.rating, csv: (r) => r.rating, cell: (r) => <span className="inline-flex items-center gap-1 font-semibold tabular-nums"><Star className="size-3.5 fill-current text-accent-500" aria-hidden />{r.rating}</span> },
    { key: "comment", header: "Comment", className: "min-w-[260px]", csv: (r) => r.body, mobile: false, cell: (r) => <span className="line-clamp-2 text-pretty text-fg-muted">{r.body}</span> },
    { key: "reply", header: "Your reply", csv: (r) => r.reply ?? "", cell: (r) => (r.reply ? <Badge tone="success">Replied</Badge> : <Badge tone="warning">Needs reply</Badge>) },
    { key: "date", header: "Date", sortValue: (r) => r.date, csv: (r) => r.date, cell: (r) => fmtDate(r.date) },
    {
      key: "visible", header: "Visibility", csv: (r) => r.status,
      cell: (r) => <span className="flex flex-col gap-1"><Badge tone={r.status === "Published" ? "success" : "neutral"}>{r.status === "Published" ? "Visible" : r.status}</Badge>{r.reportedAt && <span className="text-[12px] text-warning-700">Reported</span>}</span>,
    },
    { key: "actions", header: "Actions", srOnlyHeader: true, mobile: false, align: "right", cell: actions },
  ];

  const d = active?.review;
  return (
    <>
      <DataTable
        rows={rows}
        columns={columns}
        getRowId={(r) => r.id}
        noun="reviews"
        searchPlaceholder="Search by review ID, product or customer"
        searchText={(r) => `${r.number} ${r.productName} ${r.customerName} ${r.body}`}
        defaultSort={{ key: "date", dir: "desc" }}
        exportName="reviews"
        mobileTitle={(r) => r.customerName}
        mobileSubtitle={(r) => r.productName}
        mobileActions={actions}
        emptyIcon={MessageSquareText}
        emptyTitle={total ? "No reviews match" : "No reviews yet"}
        emptyDescription={total ? "Try another rating or reply filter." : "Buyers can review products after delivery. Their reviews appear here so you can reply."}
        emptyAction={total && filterCount ? <button type="button" onClick={() => set({ rating: null, reply: null })} className="h-10 rounded-full bg-primary-subtle px-4 text-[14px] font-semibold text-primary hover:bg-brand-100">Clear filters</button> : undefined}
        toolbar={
          <button type="button" onClick={() => setOpen((o) => !o)} aria-expanded={open} className="inline-flex h-10 items-center gap-2 rounded-full bg-surface-sunken px-4 text-[14px] font-semibold hover:bg-neutral-150">
            <SlidersHorizontal className="size-4" aria-hidden />Filter{filterCount > 0 && <span className="rounded-full bg-primary px-1.5 text-[12px] text-primary-fg tabular-nums">{filterCount}</span>}
          </button>
        }
        header={open ? (
          <div className="mb-4 flex flex-wrap gap-x-8 gap-y-3 rounded-md bg-surface-muted p-4">
            <Segment label="Rating" value={rating} options={RATING_FILTERS} onChange={(v) => set({ rating: v === "all" ? null : v })} />
            <Segment label="Reply" value={reply} options={REPLY_FILTERS} onChange={(v) => set({ reply: v === "all" ? null : v })} />
          </div>
        ) : null}
      />
      <Dialog open={!!active} onClose={() => setActive(null)} label={d ? `Review #${d.number}` : "Review"} className="[--w:560px]">
        {d && (
          <div className="flex flex-col gap-4 p-6">
            <div>
              <h2 className="text-h4">Review #{d.number}</h2>
              <p className="text-small text-fg-muted">{d.productName} · Sold by {storeName} · Order {d.orderRef}</p>
            </div>
            <div className="flex items-center gap-3">
              <Avatar name={d.customerName} size={40} />
              <span className="flex flex-col"><span className="font-semibold">{d.customerName}</span><span className="text-[12.5px] text-fg-muted">{fmtDate(d.date)}</span></span>
              <span className="ml-auto flex" aria-label={`${d.rating} out of 5 stars`}>{Array.from({ length: 5 }, (_, i) => <Star key={i} className={cn("size-4", i < d.rating ? "fill-current text-accent-500" : "text-neutral-300")} aria-hidden />)}</span>
            </div>
            <p className="text-[14px] text-pretty">{d.body}</p>
            {active.mode === "view" ? (
              <Field label="Public reply" htmlFor="rv-reply" hint={`Shown under the review as “Response from ${storeName}”.`} counter={`${text.length}/1000`}>
                <Textarea id="rv-reply" rows={4} maxLength={1000} value={text} onChange={(e) => setText(e.target.value)} placeholder="Thank the customer, answer their question, or explain how you’ll make it right." />
              </Field>
            ) : (
              <Field label="Why should Stoa review this?" htmlFor="rv-report" hint="Stoa moderators decide whether to hide it. It stays visible until then." counter={`${text.length}/500`}>
                <Textarea id="rv-report" rows={3} maxLength={500} value={text} onChange={(e) => setText(e.target.value)} placeholder="e.g. Contains personal information, or is about a different product." />
              </Field>
            )}
            <div className="flex justify-end gap-2">
              <Button variant="secondary" onClick={() => setActive(null)}>Cancel</Button>
              <Button variant={active.mode === "report" ? "destructive" : "default"} disabled={pending} onClick={submit}>{pending ? "Saving…" : active.mode === "report" ? "Report review" : d.reply ? "Update reply" : "Publish reply"}</Button>
            </div>
          </div>
        )}
      </Dialog>
    </>
  );
}

function Segment({ label, options, value, onChange }: { label: string; options: readonly (readonly [string, string])[]; value: string; onChange: (v: string) => void }) {
  return (
    <div className="flex flex-col gap-2">
      <span className="text-[13px] font-semibold">{label}</span>
      <div role="group" aria-label={label} className="flex flex-wrap gap-1 rounded-full bg-surface p-1 shadow-xs">
        {options.map(([v, l]) => (
          <button key={v} type="button" aria-pressed={value === v} onClick={() => onChange(v)} className={cn("h-8 rounded-full px-3.5 text-[13px] font-semibold", value === v ? "bg-primary text-primary-fg" : "text-fg-muted hover:text-fg")}>{l}</button>
        ))}
      </div>
    </div>
  );
}
