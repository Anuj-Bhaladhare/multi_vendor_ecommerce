"use client";

import { useState, useTransition } from "react";
import { Check, CircleCheck, CircleX, Copy, FileDown, Lock, Star } from "lucide-react";
import { Button } from "@/components/ui/Button";
import { AlertDialog } from "@/components/ui/Dialog";
import { toast } from "@/components/ui/Toaster";
import { exportCsv, type CsvRow } from "@/lib/csv";
import { cn } from "@/lib/utils";
import { cancelPackagesAction, submitReviewAction } from "../actions";

export function CopyButton({ value, label = "Copy" }: { value: string; label?: string }) {
  const [copied, setCopied] = useState(false);
  return (
    <button type="button" aria-label={`${label} ${value}`} onClick={async () => { try { await navigator.clipboard.writeText(value); setCopied(true); setTimeout(() => setCopied(false), 1500); } catch { toast("Couldn’t copy", { tone: "error" }); } }}
      className={cn("inline-flex h-8 items-center gap-1.5 rounded-full px-3 text-[13px] font-semibold shadow-xs", copied ? "bg-success-50 text-success-700" : "bg-surface hover:bg-surface-muted")}>
      {copied ? <Check className="size-3.5" aria-hidden /> : <Copy className="size-3.5" aria-hidden />}{copied ? "Copied" : label}
    </button>
  );
}

export function InvoiceButton({ filename, rows }: { filename: string; rows: CsvRow[] }) {
  return <Button variant="secondary" onClick={() => exportCsv(filename, rows)}><FileDown className="size-4" aria-hidden />Invoice (CSV)</Button>;
}

export function CancelPackages({ orderNumber, subIds, label, description, variant = "destructive-soft", size }: { orderNumber: number; subIds: string[]; label: string; description: string; variant?: "destructive-soft" | "ghost"; size?: "sm" | "default" }) {
  const [open, setOpen] = useState(false);
  const [pending, start] = useTransition();
  const confirm = () =>
    start(async () => {
      const res = await cancelPackagesAction(orderNumber, subIds);
      setOpen(false);
      toast(res.message, { tone: res.ok ? "success" : "error" });
    });
  return (
    <>
      <Button variant={variant} size={size} onClick={() => setOpen(true)}><CircleX className="size-4" aria-hidden />{label}</Button>
      <AlertDialog open={open} onClose={() => setOpen(false)} title={`${label}?`} description={description} confirmLabel={label} onConfirm={confirm} pending={pending} icon={<CircleX className="size-6" aria-hidden />} />
    </>
  );
}

export interface ReviewItem {
  orderNumber: number;
  productId: string;
  name: string;
  seller: string;
  /** null = can review; otherwise the reason it's locked. */
  lockText: string | null;
  done: boolean;
}

export function ReviewRow({ item }: { item: ReviewItem }) {
  const [rating, setRating] = useState(0);
  const [text, setText] = useState("");
  const [done, setDone] = useState(item.done);
  const [msg, setMsg] = useState("");
  const [pending, start] = useTransition();
  const submit = () =>
    start(async () => {
      const res = await submitReviewAction(item.orderNumber, item.productId, rating, text);
      if (res.ok) { setDone(true); setMsg(res.message); } else toast(res.message, { tone: "error" });
    });
  return (
    <li className="flex flex-col gap-3 py-4 divider-b">
      <span className="flex flex-col"><span className="font-semibold">{item.name}</span><span className="text-[12.5px] text-fg-muted">Sold by {item.seller}</span></span>
      {done ? (
        <span className="flex items-center gap-1.5 text-[13.5px] font-semibold text-success-700"><CircleCheck className="size-4" aria-hidden />{msg || "You reviewed this item."}</span>
      ) : item.lockText ? (
        <span className="flex items-center gap-1.5 text-[13px] text-fg-muted"><Lock className="size-3.5" aria-hidden />{item.lockText}</span>
      ) : (
        <>
          <div role="radiogroup" aria-label={`Rating for ${item.name}`} className="flex gap-1">
            {[1, 2, 3, 4, 5].map((n) => (
              <button key={n} type="button" role="radio" aria-checked={rating === n} aria-label={`${n} star${n > 1 ? "s" : ""}`} onClick={() => setRating(n)} className="flex size-9 items-center justify-center rounded-full hover:bg-surface-muted">
                <Star className={cn("size-6", n <= rating ? "fill-accent-500 text-accent-500" : "text-neutral-300")} aria-hidden />
              </button>
            ))}
          </div>
          {rating > 0 && (
            <div className="flex flex-col gap-2">
              <label htmlFor={`rv-${item.productId}`} className="sr-only">Your review</label>
              <textarea id={`rv-${item.productId}`} value={text} onChange={(e) => setText(e.target.value)} maxLength={1000} rows={3} placeholder={`What did you like? How was delivery from ${item.seller}?`} className="rounded-[var(--radius-sm)] bg-surface p-3 text-[14px] ring-field outline-none focus:ring-field-focus" />
              <Button size="sm" className="self-start" onClick={submit} disabled={pending}>{pending ? "Submitting…" : "Submit review"}</Button>
            </div>
          )}
        </>
      )}
    </li>
  );
}
