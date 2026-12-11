"use client";

import { useState } from "react";
import { cn } from "@/lib/utils";
import { niceTicks, SERIES, type ValueFormat } from "./chart-theme";
import { ChartLegend } from "./ChartLegend";

export interface BarSeries {
  label: string;
  data: number[];
  color?: string;
}

export interface BarChartProps {
  labels: string[];
  series: BarSeries[];
  format: ValueFormat;
  axisFormat?: ValueFormat;
  height?: number;
  ariaLabel: string;
  className?: string;
}

const W = 720;
const PAD = { l: 48, r: 8, t: 12, b: 28 };

/** Stacked SVG bar chart (2px surface gap between segments, rounded data-ends), per-bar tooltip. */
export function BarChart({ labels, series, format, axisFormat = format, height = 280, ariaLabel, className }: BarChartProps) {
  const [hover, setHover] = useState<number | null>(null);
  const H = height;
  const totals = labels.map((_, i) => series.reduce((a, s) => a + (s.data[i] ?? 0), 0));
  const ticks = niceTicks(Math.max(0, ...totals));
  const top = ticks[ticks.length - 1] || 1;
  const iw = W - PAD.l - PAD.r;
  const ih = H - PAD.t - PAD.b;
  const slot = iw / Math.max(1, labels.length);
  const bw = Math.min(28, slot * 0.6);
  const y = (v: number) => PAD.t + ih - (v / top) * ih;
  const colors = series.map((s, i) => s.color ?? SERIES[i]);
  const step = Math.max(1, Math.ceil(labels.length / 12));

  return (
    <figure className={cn("flex flex-col gap-3", className)}>
      {series.length > 1 && <ChartLegend items={series.map((s, i) => ({ label: s.label, color: colors[i] }))} />}
      <div className="relative">
        <svg viewBox={`0 0 ${W} ${H}`} className="h-auto w-full overflow-visible" role="img" aria-label={ariaLabel}>
          {ticks.map((t) => (
            <g key={t}>
              <line x1={PAD.l} x2={W - PAD.r} y1={y(t)} y2={y(t)} stroke="var(--neutral-150)" />
              <text x={PAD.l - 8} y={y(t)} dy="0.32em" textAnchor="end" className="fill-fg-subtle text-[11px] tabular-nums">{axisFormat(t)}</text>
            </g>
          ))}
          {labels.map((l, i) => {
            const cx = PAD.l + slot * i + slot / 2;
            let acc = 0;
            return (
              <g key={l + i} onPointerEnter={() => setHover(i)} onPointerLeave={() => setHover(null)}>
                <rect x={PAD.l + slot * i} y={PAD.t} width={slot} height={ih} fill={hover === i ? "var(--neutral-50)" : "transparent"} />
                {series.map((s, si) => {
                  const v = s.data[i] ?? 0;
                  if (v <= 0) return null;
                  const y0 = y(acc), y1 = y(acc + v);
                  acc += v;
                  const isTop = series.slice(si + 1).every((n) => (n.data[i] ?? 0) <= 0);
                  const h = Math.max(0, y0 - y1 - (si > 0 ? 2 : 0));
                  const r = isTop ? Math.min(4, h / 2, bw / 2) : 0;
                  return <path key={si} d={`M${cx - bw / 2},${y1 + h} V${y1 + r} Q${cx - bw / 2},${y1} ${cx - bw / 2 + r},${y1} H${cx + bw / 2 - r} Q${cx + bw / 2},${y1} ${cx + bw / 2},${y1 + r} V${y1 + h} Z`} transform={si > 0 ? "translate(0,0)" : undefined} fill={colors[si]} />;
                })}
                {(i % step === 0 || i === labels.length - 1) && <text x={cx} y={H - 8} textAnchor="middle" className="fill-fg-subtle text-[11px]">{l}</text>}
              </g>
            );
          })}
        </svg>
        {hover !== null && (
          <div className="pointer-events-none absolute top-2 z-10 rounded-md bg-neutral-900 px-3 py-2 text-[12.5px] text-fg-inverse shadow-lg" style={{ left: `${((PAD.l + slot * hover + slot / 2) / W) * 100}%`, transform: `translateX(${hover > labels.length / 2 ? "calc(-100% - 12px)" : "12px"})` }}>
            <div className="mb-1 font-semibold">{labels[hover]}</div>
            {series.map((s, si) => <div key={si} className="flex items-center gap-2 whitespace-nowrap"><span className="size-2 rounded-full" style={{ background: colors[si] }} />{s.label}<b className="ml-auto pl-3 tabular-nums">{format(s.data[hover] ?? 0)}</b></div>)}
          </div>
        )}
      </div>
      <table className="sr-only">
        <caption>{ariaLabel}</caption>
        <thead><tr><th scope="col">Period</th>{series.map((s) => <th key={s.label} scope="col">{s.label}</th>)}</tr></thead>
        <tbody>{labels.map((l, i) => <tr key={l + i}><th scope="row">{l}</th>{series.map((s) => <td key={s.label}>{format(s.data[i] ?? 0)}</td>)}</tr>)}</tbody>
      </table>
    </figure>
  );
}
