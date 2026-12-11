import type { FilterField } from "@/components/data/FilterPanel";
import { TX_STATUSES, type TxStatus } from "./calc";
import { REPORT_PERIODS } from "./periods";

export const PERIOD_FIELD: FilterField = { key: "period", label: "Period", type: "select", allValue: "this-year", options: REPORT_PERIODS.map((p) => ({ value: p.value, label: p.label })) };

export const TX_STATUS_FIELD: FilterField = { key: "status", label: "Status", type: "select", allValue: "all", options: [{ value: "all", label: "All" }, ...TX_STATUSES.map((s) => ({ value: s, label: s }))] };

export function str(sp: Record<string, string | string[] | undefined>, k: string): string | undefined {
  return typeof sp[k] === "string" ? (sp[k] as string) : undefined;
}

export function parseTxStatus(v: string | undefined): TxStatus | "all" {
  return TX_STATUSES.includes(v as TxStatus) ? (v as TxStatus) : "all";
}
