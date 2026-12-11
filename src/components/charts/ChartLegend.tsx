import { cn } from "@/lib/utils";

export interface LegendItem {
  label: string;
  color: string;
  dashed?: boolean;
  value?: string;
}

export function ChartLegend({ items, className }: { items: LegendItem[]; className?: string }) {
  return (
    <ul className={cn("flex flex-wrap gap-x-4 gap-y-1.5 text-[13px] text-fg-muted", className)}>
      {items.map((i) => (
        <li key={i.label} className="flex items-center gap-2">
          <svg width="18" height="8" aria-hidden><line x1="1" y1="4" x2="17" y2="4" stroke={i.color} strokeWidth="3" strokeLinecap="round" strokeDasharray={i.dashed ? "4 4" : undefined} /></svg>
          {i.label}
          {i.value && <b className="text-fg tabular-nums">{i.value}</b>}
        </li>
      ))}
    </ul>
  );
}
