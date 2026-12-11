import { Star } from "lucide-react";
import { kfmt } from "@/lib/format";
import { cn } from "@/lib/utils";

export interface RatingProps {
  value: number;
  count?: number;
  className?: string;
  size?: "sm" | "md";
}

export function Rating({ value, count, className, size = "sm" }: RatingProps) {
  return (
    <span className={cn("inline-flex items-center gap-[5px] text-fg-muted", size === "sm" ? "text-[12.5px]" : "text-[14px]", className)}>
      <Star className={cn("fill-accent-500 text-accent-500", size === "sm" ? "size-[13px]" : "size-4")} aria-hidden />
      <span className="font-medium text-fg tabular-nums">
        <span className="sr-only">Rated </span>
        {value.toFixed(1)}
      </span>
      {count != null && <span className="tabular-nums">({kfmt(count)}<span className="sr-only"> reviews</span>)</span>}
    </span>
  );
}

export function Stars({ value, className }: { value: number; className?: string }) {
  return (
    <span className={cn("inline-flex items-center gap-0.5", className)} role="img" aria-label={`${value} out of 5 stars`}>
      {[1, 2, 3, 4, 5].map((i) => (
        <Star key={i} aria-hidden className={cn("size-3.5", i <= Math.round(value) ? "fill-accent-500 text-accent-500" : "fill-neutral-150 text-neutral-150")} />
      ))}
    </span>
  );
}
