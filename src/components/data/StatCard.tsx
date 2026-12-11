import type { ReactNode } from "react";
import type { LucideIcon } from "lucide-react";
import { TrendingDown, TrendingUp } from "lucide-react";
import type { Tone } from "@/lib/status";
import { cn } from "@/lib/utils";

const WELL: Record<Tone, string> = {
  success: "bg-success-50 text-success-700",
  warning: "bg-warning-50 text-warning-700",
  error: "bg-error-50 text-error-700",
  info: "bg-info-50 text-info-700",
  brand: "bg-primary-subtle text-primary",
  accent: "bg-accent-50 text-accent-700",
  neutral: "bg-surface-sunken text-neutral-700",
};

export interface StatCardProps {
  icon: LucideIcon;
  label: string;
  value: ReactNode;
  tone?: Tone;
  delta?: { value: string; positive: boolean; note?: string };
  hint?: ReactNode;
  className?: string;
}

/** Overview stat card: icon well + caption label + large display value + delta. */
export function StatCard({ icon: Icon, label, value, tone = "brand", delta, hint, className }: StatCardProps) {
  return (
    <div className={cn("flex min-w-0 flex-col gap-3 rounded-lg bg-surface p-5 shadow-sm", className)}>
      <div className="flex items-center justify-between gap-3">
        <span className="text-caption font-semibold tracking-[0.08em] text-fg-subtle uppercase">{label}</span>
        <span className={cn("flex size-9 items-center justify-center rounded-full", WELL[tone])}>
          <Icon className="size-[17px]" aria-hidden />
        </span>
      </div>
      <span className="font-display text-[clamp(22px,2.4vw,30px)] leading-none font-semibold tracking-[-0.02em] tabular-nums">{value}</span>
      {(delta || hint) && (
        <span className="flex flex-wrap items-center gap-1.5 text-[12.5px] text-fg-muted">
          {delta && (
            <span className={cn("inline-flex items-center gap-1 font-semibold", delta.positive ? "text-success-700" : "text-error-700")}>
              {delta.positive ? <TrendingUp className="size-3.5" aria-hidden /> : <TrendingDown className="size-3.5" aria-hidden />}
              {delta.value}
            </span>
          )}
          {delta?.note ?? hint}
        </span>
      )}
    </div>
  );
}

export function StatTile({ icon: Icon, label, value, tone = "neutral", href }: { icon: LucideIcon; label: string; value: ReactNode; tone?: Tone; href?: string }) {
  const body = (
    <>
      <span className="flex min-w-0 items-center gap-2.5">
        <span className={cn("flex size-9 shrink-0 items-center justify-center rounded-full", WELL[tone])}>
          <Icon className="size-4" aria-hidden />
        </span>
        <span className="truncate text-[14px] font-semibold">{label}</span>
      </span>
      <span className="font-display text-[22px] font-semibold tabular-nums">{value}</span>
    </>
  );
  const cls = "flex flex-col items-start gap-2 rounded-md bg-surface-muted p-4 transition-shadow sm:flex-row sm:items-center sm:justify-between";
  return href ? <a href={href} className={cn(cls, "hover:bg-surface hover:shadow-md")}>{body}</a> : <div className={cls}>{body}</div>;
}
