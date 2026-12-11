import { MOCK_TODAY } from "@/lib/random";

/** "Today" for reporting. Mock data is generated relative to MOCK_TODAY; swap for the real date with a backend. */
export const REPORT_TODAY = MOCK_TODAY;

export const REPORT_PERIODS = [
  { value: "this-year", label: "This year" },
  { value: "this-month", label: "This month" },
  { value: "last-30", label: "Last 30 days" },
  { value: "last-year", label: "Last year" },
] as const;
export type ReportPeriod = (typeof REPORT_PERIODS)[number]["value"];

export const DASHBOARD_PERIODS = [
  { value: "overall", label: "Overall statistics" },
  { value: "today", label: "Today" },
  { value: "week", label: "This week" },
  { value: "month", label: "This month" },
] as const;
export type DashboardPeriod = (typeof DASHBOARD_PERIODS)[number]["value"];

export const EARNING_RANGES = [
  { value: "year", label: "This year" },
  { value: "month", label: "This month" },
  { value: "week", label: "This week" },
] as const;
export type EarningRange = (typeof EARNING_RANGES)[number]["value"];

export interface DateRange {
  /** Inclusive, YYYY-MM-DD. */
  from: string;
  to: string;
  bucket: "month" | "day";
}

const MON = ["Jan", "Feb", "Mar", "Apr", "May", "Jun", "Jul", "Aug", "Sep", "Oct", "Nov", "Dec"];
const day = (iso: string) => new Date(`${iso}T00:00:00Z`);
const iso = (d: Date) => d.toISOString().slice(0, 10);
const addDays = (s: string, n: number) => iso(new Date(day(s).getTime() + n * 864e5));

export function parsePeriod(v: string | string[] | undefined): ReportPeriod {
  return REPORT_PERIODS.some((p) => p.value === v) ? (v as ReportPeriod) : "this-year";
}

export function periodLabel(p: ReportPeriod): string {
  return REPORT_PERIODS.find((x) => x.value === p)!.label;
}

export function periodRange(p: ReportPeriod | EarningRange | DashboardPeriod): DateRange | null {
  const t = REPORT_TODAY;
  const y = t.slice(0, 4);
  switch (p) {
    case "this-year":
    case "year": return { from: `${y}-01-01`, to: t, bucket: "month" };
    case "last-year": return { from: `${Number(y) - 1}-01-01`, to: `${Number(y) - 1}-12-31`, bucket: "month" };
    case "this-month":
    case "month": return { from: `${t.slice(0, 7)}-01`, to: t, bucket: "day" };
    case "last-30": return { from: addDays(t, -29), to: t, bucket: "day" };
    case "week": return { from: addDays(t, -6), to: t, bucket: "day" };
    case "today": return { from: t, to: t, bucket: "day" };
    case "overall": return null;
  }
}

export function inRange(isoDate: string, r: DateRange | null): boolean {
  if (!r) return true;
  const d = isoDate.slice(0, 10);
  return d >= r.from && d <= r.to;
}

export function rangeText(r: DateRange): string {
  const f = (s: string) => `${MON[Number(s.slice(5, 7)) - 1]} ${Number(s.slice(8, 10))}, ${s.slice(0, 4)}`;
  return r.from === r.to ? f(r.from) : `${f(r.from)} – ${f(r.to)}`;
}

export interface Bucket {
  key: string;
  label: string;
}

/** Chart x-axis buckets for a range: months of the year, or each day. */
export function bucketsOf(r: DateRange): Bucket[] {
  if (r.bucket === "month") {
    const y = r.from.slice(0, 4);
    const last = r.to.slice(0, 4) === y ? Number(r.to.slice(5, 7)) : 12;
    return Array.from({ length: 12 }, (_, i) => ({ key: `${y}-${String(i + 1).padStart(2, "0")}`, label: MON[i] })).slice(0, Math.max(last, 1));
  }
  const out: Bucket[] = [];
  for (let d = r.from; d <= r.to; d = addDays(d, 1)) out.push({ key: d, label: `${MON[Number(d.slice(5, 7)) - 1]} ${Number(d.slice(8, 10))}` });
  return out;
}

export function bucketKey(isoDate: string, r: DateRange): string {
  return r.bucket === "month" ? isoDate.slice(0, 7) : isoDate.slice(0, 10);
}

/** Sum each metric per bucket. */
export function seriesBy<T extends { placedAt: string }>(rows: T[], r: DateRange, metrics: Record<string, (row: T) => number>): { labels: string[]; data: Record<string, number[]> } {
  const buckets = bucketsOf(r);
  const index = new Map(buckets.map((b, i) => [b.key, i]));
  const data = Object.fromEntries(Object.keys(metrics).map((k) => [k, buckets.map(() => 0)]));
  for (const row of rows) {
    const i = index.get(bucketKey(row.placedAt, r));
    if (i === undefined) continue;
    for (const [k, fn] of Object.entries(metrics)) data[k][i] += fn(row);
  }
  return { labels: buckets.map((b) => b.label), data };
}
