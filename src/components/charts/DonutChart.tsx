"use client";

import { useState } from "react";
import { cn } from "@/lib/utils";
import { SERIES, type ValueFormat } from "./chart-theme";

export interface DonutSlice {
  label: string;
  value: number;
  color?: string;
}

/** Donut with a centre total, 2px surface gaps between slices and an HTML legend with values. */
export function DonutChart({ slices, format, centerLabel, ariaLabel, className }: { slices: DonutSlice[]; format: ValueFormat; centerLabel: string; ariaLabel: string; className?: string }) {
  const [hover, setHover] = useState<number | null>(null);
  const total = slices.reduce((a, s) => a + s.value, 0);
  const R = 70, r = 48, C = 90;
  const colors = slices.map((s, i) => s.color ?? SERIES[i]);
  let a0 = -Math.PI / 2;
  const arcs = slices.map((s, i) => {
    const frac = total ? s.value / total : 0;
    const a1 = a0 + frac * Math.PI * 2;
    const large = a1 - a0 > Math.PI ? 1 : 0;
    const p = (rad: number, a: number) => `${C + rad * Math.cos(a)},${C + rad * Math.sin(a)}`;
    const d = frac >= 0.999 ? `M${C},${C - R} A${R},${R} 0 1 1 ${C - 0.01},${C - R} L${C - 0.01},${C - r} A${r},${r} 0 1 0 ${C},${C - r} Z` : `M${p(R, a0)} A${R},${R} 0 ${large} 1 ${p(R, a1)} L${p(r, a1)} A${r},${r} 0 ${large} 0 ${p(r, a0)} Z`;
    a0 = a1;
    return { d, i, frac };
  });
  const shown = hover !== null ? slices[hover] : null;
  return (
    <figure className={cn("flex flex-col items-center gap-4 sm:flex-row", className)}>
      <svg viewBox="0 0 180 180" className="size-[180px] shrink-0" role="img" aria-label={ariaLabel}>
        {total === 0 ? <circle cx={C} cy={C} r={(R + r) / 2} fill="none" stroke="var(--neutral-150)" strokeWidth={R - r} /> : arcs.map((a) => a.frac > 0 && (
          <path key={a.i} d={a.d} fill={colors[a.i]} stroke="var(--surface)" strokeWidth={2} opacity={hover === null || hover === a.i ? 1 : 0.45} onPointerEnter={() => setHover(a.i)} onPointerLeave={() => setHover(null)} />
        ))}
        <text x={C} y={C - 4} textAnchor="middle" className="fill-fg font-display text-[18px] font-semibold tabular-nums">{format(shown ? shown.value : total)}</text>
        <text x={C} y={C + 16} textAnchor="middle" className="fill-fg-subtle text-[11px]">{shown ? shown.label : centerLabel}</text>
      </svg>
      <ul className="flex w-full flex-col gap-2 text-[13px]">
        {slices.map((s, i) => (
          <li key={s.label} className="flex items-center gap-2" onPointerEnter={() => setHover(i)} onPointerLeave={() => setHover(null)}>
            <span className="size-2.5 shrink-0 rounded-full" style={{ background: colors[i] }} />
            <span className="flex-1 text-fg-muted">{s.label}</span>
            <b className="tabular-nums">{format(s.value)}</b>
            <span className="w-11 text-right text-fg-subtle tabular-nums">{total ? Math.round((s.value / total) * 100) : 0}%</span>
          </li>
        ))}
      </ul>
    </figure>
  );
}
