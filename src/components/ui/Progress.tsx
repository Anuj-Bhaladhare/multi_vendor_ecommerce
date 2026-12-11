import { cn } from "@/lib/utils";

export interface ProgressProps {
  value: number;
  max?: number;
  label?: string;
  className?: string;
  trackClassName?: string;
  barClassName?: string;
}

export function Progress({ value, max = 100, label, className, trackClassName, barClassName }: ProgressProps) {
  const pct = Math.max(0, Math.min(100, (value / max) * 100));
  return (
    <div
      role="progressbar"
      aria-valuemin={0}
      aria-valuemax={max}
      aria-valuenow={value}
      aria-label={label}
      className={cn("h-1.5 overflow-hidden rounded-full bg-surface-sunken", trackClassName, className)}
    >
      <div className={cn("h-full rounded-full bg-accent-500", barClassName)} style={{ width: `${pct}%` }} />
    </div>
  );
}
