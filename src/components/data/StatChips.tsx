"use client";

import type { Tone } from "@/lib/status";
import { cn } from "@/lib/utils";

const DOT: Record<Tone, string> = {
  success: "bg-success-500", warning: "bg-warning-500", error: "bg-error-500", info: "bg-info-500", brand: "bg-brand-600", accent: "bg-accent-500", neutral: "bg-neutral-400",
};
const VALUE: Record<Tone, string> = {
  success: "text-success-700", warning: "text-warning-700", error: "text-error-700", info: "text-info-700", brand: "text-primary", accent: "text-accent-700", neutral: "text-fg",
};

export interface StatChip<V extends string> {
  value: V;
  label: string;
  count: number | string;
  tone: Tone;
}

/** Clickable filter chips (radio group) with a count. */
export function StatChips<V extends string>({ chips, value, onChange, label, className }: { chips: StatChip<V>[]; value: V; onChange: (v: V) => void; label: string; className?: string }) {
  return (
    <div role="radiogroup" aria-label={label} className={cn("grid grid-cols-1 gap-3 min-[400px]:grid-cols-2 lg:grid-cols-4", className)}>
      {chips.map((c) => {
        const on = c.value === value;
        return (
          <button
            key={c.value}
            type="button"
            role="radio"
            aria-checked={on}
            onClick={() => onChange(c.value)}
            className={cn("flex items-center justify-between gap-3 rounded-md bg-surface px-4 py-3.5 text-left transition-shadow hover:shadow-md", on ? "ring-selected" : "shadow-sm")}
          >
            <span className="flex min-w-0 items-center gap-2.5">
              <span aria-hidden className={cn("size-2.5 shrink-0 rounded-full", DOT[c.tone])} />
              <span className="truncate text-[14px] font-semibold">{c.label}</span>
            </span>
            <span className={cn("font-display text-[22px] font-semibold tabular-nums", VALUE[c.tone])}>{c.count}</span>
          </button>
        );
      })}
    </div>
  );
}
