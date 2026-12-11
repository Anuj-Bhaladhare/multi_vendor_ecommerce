import type { ComponentProps } from "react";
import { cn } from "@/lib/utils";
import { toneFor, type Tone } from "@/lib/status";

const TONE_CLASSES: Record<Tone, string> = {
  success: "bg-success-50 text-success-700",
  warning: "bg-warning-50 text-warning-700",
  error: "bg-error-50 text-error-700",
  info: "bg-info-50 text-info-700",
  brand: "bg-primary-subtle text-primary",
  accent: "bg-accent-50 text-accent-700",
  neutral: "bg-surface-sunken text-neutral-700",
};

export interface BadgeProps extends ComponentProps<"span"> {
  tone?: Tone | "discount" | "ink";
  dot?: boolean;
}

export function Badge({ tone = "neutral", dot, className, children, ...props }: BadgeProps) {
  const toneClass =
    tone === "discount" ? "bg-accent-200 text-accent-900" : tone === "ink" ? "bg-neutral-900 text-fg-inverse" : TONE_CLASSES[tone];
  return (
    <span
      className={cn(
        "inline-flex h-6 shrink-0 items-center gap-1.5 whitespace-nowrap rounded-full px-[9px] text-[12px] font-semibold tabular-nums [&_svg]:size-3.5",
        toneClass,
        className,
      )}
      {...props}
    >
      {dot && <span aria-hidden className="size-1.5 rounded-full bg-current" />}
      {children}
    </span>
  );
}

export interface StatusBadgeProps extends Omit<BadgeProps, "tone" | "children"> {
  status: string;
  tone?: Tone;
}

/** Table status badge: 26px, dot + label, tone from the status map. */
export function StatusBadge({ status, tone, className, ...props }: StatusBadgeProps) {
  return (
    <Badge tone={tone ?? toneFor(status)} dot className={cn("h-[26px]", className)} {...props}>
      {status}
    </Badge>
  );
}
