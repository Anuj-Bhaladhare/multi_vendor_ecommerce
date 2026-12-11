import { price as fmt } from "@/lib/format";
import { cn } from "@/lib/utils";

export interface PriceProps {
  cents: number;
  compareAt?: number;
  size?: "sm" | "md" | "lg";
  stacked?: boolean;
  className?: string;
}

export function Price({ cents, compareAt, size = "md", stacked, className }: PriceProps) {
  const discounted = !!compareAt && compareAt > cents;
  const sizeCls = { sm: "text-[17px]", md: "text-price", lg: "text-price-lg leading-none" }[size];
  return (
    <span className={cn("inline-flex min-w-0 gap-x-2 gap-y-px", stacked ? "flex-col-reverse items-start" : "flex-wrap items-baseline", className)}>
      <span className={cn("font-display font-semibold tracking-[-0.01em] tabular-nums", sizeCls, discounted ? "text-primary" : "text-fg")}>
        <span className="sr-only">{discounted ? "Sale price " : "Price "}</span>
        {fmt(cents)}
      </span>
      {discounted && (
        <span className="text-[12px] text-fg-subtle line-through tabular-nums">
          <span className="sr-only">Was </span>
          {fmt(compareAt)}
        </span>
      )}
    </span>
  );
}
