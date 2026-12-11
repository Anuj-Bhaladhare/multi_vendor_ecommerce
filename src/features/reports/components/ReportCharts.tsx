"use client";

import { useState } from "react";
import { ChartLine, Lock } from "lucide-react";
import { BarChart } from "@/components/charts/BarChart";
import { DonutChart } from "@/components/charts/DonutChart";
import { LineChart } from "@/components/charts/LineChart";
import { EmptyState } from "@/components/data/EmptyState";
import { Tabs } from "@/components/data/Tabs";
import { Card, CardHeader } from "@/components/ui/Card";
import { compactMoney, money, num } from "@/lib/format";

export type ValueKind = "money" | "count";
const fmt = (k: ValueKind) => (k === "money" ? money : num);
const axis = (k: ValueKind) => (k === "money" ? compactMoney : num);

export interface ChartSeriesSpec {
  label: string;
  data: number[];
  color?: string;
  dashed?: boolean;
  fill?: boolean;
}

/** Report chart card: line or stacked bar from serialisable props (server pages pass data, not formatters). */
export function ReportChartCard({ title, kind, labels, series, value, emptyText = "No sales in this period" }: { title: string; kind: "line" | "bar"; labels: string[]; series: ChartSeriesSpec[]; value: ValueKind; emptyText?: string }) {
  const empty = series.every((s) => s.data.every((d) => d === 0));
  return (
    <Card>
      <CardHeader icon={ChartLine} title={title} />
      {empty ? (
        <EmptyState icon={ChartLine} title={emptyText} description="Try a longer period or different filters." />
      ) : kind === "line" ? (
        <LineChart ariaLabel={`${title} chart`} labels={labels} series={series} format={fmt(value)} axisFormat={axis(value)} />
      ) : (
        <BarChart ariaLabel={`${title} chart`} labels={labels} series={series} format={fmt(value)} axisFormat={axis(value)} />
      )}
    </Card>
  );
}

export function DonutCard({ title, slices, value, centerLabel, footnote, emptyText }: { title: string; slices: { label: string; value: number; color?: string }[]; value: ValueKind; centerLabel: string; footnote?: "stripe"; emptyText: string }) {
  const total = slices.reduce((a, s) => a + s.value, 0);
  return (
    <Card>
      <CardHeader title={title} />
      {total === 0 ? <EmptyState icon={ChartLine} title={emptyText} /> : <DonutChart slices={slices} format={fmt(value)} centerLabel={centerLabel} ariaLabel={`${title} chart`} />}
      {footnote === "stripe" && <p className="mt-4 flex items-center gap-1.5 text-[12.5px] text-fg-muted"><Lock className="size-3.5" aria-hidden />All payments are processed by Stripe</p>}
    </Card>
  );
}

export interface RangeSeriesSpec {
  key: string;
  label: string;
  color?: string;
  dashed?: boolean;
  fill?: boolean;
}

/** Chart card with This year / month / week tabs over pre-computed series (dashboards). */
export function RangeChartCard({ title, data, series, value, emptyTitle, emptyText }: { title: string; data: Record<"year" | "month" | "week", { labels: string[]; data: Record<string, number[]> }>; series: RangeSeriesSpec[]; value: ValueKind; emptyTitle: string; emptyText: string }) {
  const [range, setRange] = useState<"year" | "month" | "week">("year");
  const s = data[range];
  const totals = series.map((x) => (s.data[x.key] ?? []).reduce((a, b) => a + b, 0));
  return (
    <Card>
      <CardHeader icon={ChartLine} title={title} actions={<Tabs size="sm" label={`${title} range`} options={[{ value: "year", label: "This year" }, { value: "month", label: "This month" }, { value: "week", label: "This week" }]} value={range} onChange={setRange} />} />
      <dl className="mb-4 flex flex-wrap gap-x-8 gap-y-3">
        {series.map((x, i) => <div key={x.key}><dt className="text-[12.5px] text-fg-muted">{x.label}</dt><dd className="font-display text-[20px] font-semibold tabular-nums">{fmt(value)(totals[i])}</dd></div>)}
      </dl>
      {totals.every((t) => t === 0) ? (
        <EmptyState icon={ChartLine} title={emptyTitle} description={emptyText} />
      ) : (
        <LineChart ariaLabel={`${title} chart`} labels={s.labels} series={series.map((x) => ({ label: x.label, data: s.data[x.key], color: x.color, dashed: x.dashed, fill: x.fill }))} format={fmt(value)} axisFormat={axis(value)} />
      )}
    </Card>
  );
}
