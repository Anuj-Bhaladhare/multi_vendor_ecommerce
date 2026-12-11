"use client";

import { useId, useState } from "react";
import { cn } from "@/lib/utils";
import { niceTicks, SERIES, type ValueFormat } from "./chart-theme";
import { ChartLegend } from "./ChartLegend";

export interface LineSeries {
  label: string;
  data: number[];
  color?: string;
  dashed?: boolean;
  /** Soft gradient fill under the line (first series only by convention). */
  fill?: boolean;
}

export interface LineChartProps {
  labels: string[];
  series: LineSeries[];
  format: ValueFormat;
  axisFormat?: ValueFormat;
  height?: number;
  ariaLabel: string;
  className?: string;
}

const W = 720;
const PAD = { l: 52, r: 12, t: 12, b: 28 };

/** SVG line/area chart with crosshair tooltip and HTML legend. One y-axis only. */
export function LineChart({ labels, series, format, axisFormat = format, height = 300, ariaLabel, className }: LineChartProps) {
  const id = useId();
  const [hover, setHover] = useState<number | null>(null);
  const H = height;
  const max = Math.max(0, ...series.flatMap((s) => s.data));
  const ticks = niceTicks(max);
  const top = ticks[ticks.length - 1] || 1;
  const iw = W - PAD.l - PAD.r;
  const ih = H - PAD.t - PAD.b;
  const x = (i: number) => PAD.l + (labels.length <= 1 ? iw / 2 : (i / (labels.length - 1)) * iw);
  const y = (v: number) => PAD.t + ih - (v / top) * ih;
  const path = (d: number[]) => d.map((v, i) => `${i ? "L" : "M"}${x(i).toFixed(1)},${y(v).toFixed(1)}`).join(" ");
  const step = Math.max(1, Math.ceil(labels.length / 8));
  const colors = series.map((s, i) => s.color ?? SERIES[i]);

  const onMove = (e: React.PointerEvent<SVGRectElement>) => {
    const r = e.currentTarget.getBoundingClientRect();
    const px = ((e.clientX - r.left) / r.width) * iw;
    setHover(Math.max(0, Math.min(labels.length - 1, Math.round((px / iw) * (labels.length - 1)))));
  };

  return (
    <figure className={cn("flex flex-col gap-3", className)}>
      <ChartLegend items={series.map((s, i) => ({ label: s.label, color: colors[i], dashed: s.dashed }))} />
      <div className="relative">
        <svg viewBox={`0 0 ${W} ${H}`} className="h-auto w-full overflow-visible" role="img" aria-label={ariaLabel}>
          <defs>
            <linearGradient id={`${id}-fill`} x1="0" x2="0" y1="0" y2="1">
              <stop offset="0" stopColor={colors[0]} stopOpacity="0.22" />
              <stop offset="1" stopColor={colors[0]} stopOpacity="0" />
            </linearGradient>
          </defs>
          {ticks.map((t) => (
            <g key={t}>
              <line x1={PAD.l} x2={W - PAD.r} y1={y(t)} y2={y(t)} stroke="var(--neutral-150)" />
              <text x={PAD.l - 8} y={y(t)} dy="0.32em" textAnchor="end" className="fill-fg-subtle text-[11px] tabular-nums">{axisFormat(t)}</text>
            </g>
          ))}
          {labels.map((l, i) => (i % step === 0 || i === labels.length - 1) && (
            <text key={l + i} x={x(i)} y={H - 8} textAnchor="middle" className="fill-fg-subtle text-[11px]">{l}</text>
          ))}
          {series.map((s, si) => s.fill && <path key={`f${si}`} d={`${path(s.data)} L${x(s.data.length - 1)},${y(0)} L${x(0)},${y(0)} Z`} fill={`url(#${id}-fill)`} />)}
          {series.map((s, si) => <path key={si} d={path(s.data)} fill="none" stroke={colors[si]} strokeWidth={2} strokeLinejoin="round" strokeLinecap="round" strokeDasharray={s.dashed ? "5 5" : undefined} />)}
          {hover !== null && (
            <g>
              <line x1={x(hover)} x2={x(hover)} y1={PAD.t} y2={PAD.t + ih} stroke="var(--neutral-300)" />
              {series.map((s, si) => <circle key={si} cx={x(hover)} cy={y(s.data[hover] ?? 0)} r={5} fill={colors[si]} stroke="var(--surface)" strokeWidth={2} />)}
            </g>
          )}
          <rect x={PAD.l} y={PAD.t} width={iw} height={ih} fill="transparent" onPointerMove={onMove} onPointerLeave={() => setHover(null)} />
        </svg>
        {hover !== null && (
          <div className="pointer-events-none absolute top-2 z-10 rounded-md bg-neutral-900 px-3 py-2 text-[12.5px] text-fg-inverse shadow-lg" style={{ left: `${(x(hover) / W) * 100}%`, transform: `translateX(${hover > labels.length / 2 ? "calc(-100% - 12px)" : "12px"})` }}>
            <div className="mb-1 font-semibold">{labels[hover]}</div>
            {series.map((s, si) => (
              <div key={si} className="flex items-center gap-2 whitespace-nowrap"><span className="size-2 rounded-full" style={{ background: colors[si] }} />{s.label}<b className="ml-auto pl-3 tabular-nums">{format(s.data[hover] ?? 0)}</b></div>
            ))}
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
