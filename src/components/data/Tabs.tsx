"use client";

import type { LucideIcon } from "lucide-react";
import { cn } from "@/lib/utils";

export interface TabOption<V extends string> {
  value: V;
  label: string;
  icon?: LucideIcon;
  count?: number | string;
}

/** Pill tabs for in-page state (role=tablist). */
export function Tabs<V extends string>({ options, value, onChange, label, className, size = "md" }: { options: TabOption<V>[]; value: V; onChange: (v: V) => void; label: string; className?: string; size?: "sm" | "md" }) {
  return (
    <div role="tablist" aria-label={label} className={cn("flex w-max max-w-full gap-1 self-start overflow-x-auto rounded-full bg-surface-sunken p-1 scrollbar-none", className)}>
      {options.map((o) => {
        const on = o.value === value;
        return (
          <button
            key={o.value}
            type="button"
            role="tab"
            aria-selected={on}
            onClick={() => onChange(o.value)}
            className={cn("flex shrink-0 items-center gap-2 rounded-full font-semibold whitespace-nowrap transition-colors", size === "sm" ? "h-8 px-3.5 text-[13px]" : "h-10 px-[18px] text-[14px]", on ? "bg-surface text-fg shadow-sm" : "text-fg-muted hover:text-fg")}
          >
            {o.icon && <o.icon className="size-4" aria-hidden />}
            {o.label}
            {o.count != null && <span className={cn("rounded-full px-2 py-px text-[12px] tabular-nums", on ? "bg-primary-subtle text-primary" : "bg-surface text-fg-muted")}>{o.count}</span>}
          </button>
        );
      })}
    </div>
  );
}
