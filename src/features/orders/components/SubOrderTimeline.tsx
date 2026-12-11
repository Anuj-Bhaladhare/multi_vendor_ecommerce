import { Check, Loader, X } from "lucide-react";
import { fmtDateTime } from "@/lib/format";
import { cn } from "@/lib/utils";
import type { SubOrder } from "../types";

const LABELS = ["Order placed", "Confirmed by seller", "Packed", "Shipped", "Out for delivery", "Delivered"];

/** Vertical step list built from a sub-order's timeline timestamps. */
export function SubOrderTimeline({ sub }: { sub: SubOrder }) {
  const closed = sub.status === "Canceled" || sub.status === "Failed to deliver";
  const steps = closed
    ? [{ label: "Order placed", time: sub.timeline[0] }, { label: sub.status === "Canceled" ? "Cancelled" : "Delivery failed", time: null, bad: true }]
    : [...LABELS.map((label, i) => ({ label, time: sub.timeline[i] })), ...(sub.status === "Returned" ? [{ label: "Returned & refunded", time: null }] : [])];
  const lastReached = closed ? 1 : Math.max(...steps.map((s, i) => (s.time ? i : -1)), sub.status === "Returned" ? steps.length - 1 : -1);
  return (
    <ol className="flex flex-col">
      {steps.map((s, i) => {
        const reached = i <= lastReached;
        const bad = "bad" in s && s.bad;
        const current = !closed && i === lastReached && sub.status !== "Delivered" && sub.status !== "Returned";
        return (
          <li key={s.label} className="relative flex gap-3 pb-5 last:pb-0">
            {i < steps.length - 1 && <span aria-hidden className={cn("absolute top-6 left-[11px] h-[calc(100%-24px)] w-0.5", i < lastReached ? "bg-primary" : "bg-border-strong")} />}
            <span className={cn("relative flex size-6 shrink-0 items-center justify-center rounded-full", bad ? "bg-error-500 text-fg-inverse" : reached ? "bg-primary text-primary-fg" : "bg-surface shadow-[inset_0_0_0_2px_var(--border-strong)]")}>
              {bad ? <X className="size-3.5" aria-hidden /> : current ? <Loader className="size-3.5" aria-hidden /> : reached ? <Check className="size-3.5" aria-hidden /> : null}
            </span>
            <span className="flex flex-col">
              <span className={cn("text-[14px]", reached ? "font-semibold text-fg" : "text-fg-muted")}>{s.label}{current ? <span className="sr-only"> (current step)</span> : null}</span>
              <span className="text-[12.5px] text-fg-subtle tabular-nums">{s.time ? fmtDateTime(s.time) : reached ? "" : "Pending"}</span>
            </span>
          </li>
        );
      })}
    </ol>
  );
}
