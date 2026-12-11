import { REPORT_TODAY } from "@/features/reports/periods";
import type { CsvRow } from "@/lib/csv";
import { slugify } from "@/lib/utils";
import { SUB_ORDER_STATUSES, type SubOrderRow, type SubOrderStatus } from "./types";

export const PAYMENT_FILTERS = ["All", "Paid", "Awaiting payment", "Refunded"] as const;
export const PLACED_FILTERS = [["14d", "Last 14 days"], ["all", "All time"]] as const;

export interface SubOrderFilters {
  status: SubOrderStatus | "All";
  pay: (typeof PAYMENT_FILTERS)[number];
  when: "14d" | "all";
  seller?: string;
}

export function statusFromSlug(slug: string | undefined): SubOrderStatus | "All" {
  return SUB_ORDER_STATUSES.find((s) => slugify(s) === slug) ?? "All";
}

export function parseSubOrderFilters(sp: Record<string, string | string[] | undefined>): SubOrderFilters {
  const str = (k: string) => (typeof sp[k] === "string" ? (sp[k] as string) : undefined);
  const pay = PAYMENT_FILTERS.find((p) => slugify(p) === str("pay")) ?? "All";
  return { status: statusFromSlug(str("status")), pay, when: str("when") === "14d" ? "14d" : "all", seller: str("seller") };
}

/** Filters everything except status, so status counts reflect the other filters. */
export function filterSubOrders(rows: SubOrderRow[], f: Omit<SubOrderFilters, "status">): SubOrderRow[] {
  const since = new Date(new Date(`${REPORT_TODAY}T00:00:00Z`).getTime() - 13 * 864e5).toISOString().slice(0, 10);
  return rows.filter((r) => {
    if (f.pay === "Paid" && !(r.paymentStatus === "Paid" || r.paymentStatus === "Authorized")) return false;
    if (f.pay === "Awaiting payment" && r.paymentStatus !== "Awaiting payment") return false;
    if (f.pay === "Refunded" && !(r.paymentStatus === "Refunded" || r.paymentStatus === "Voided")) return false;
    if (f.when === "14d" && r.placedAt.slice(0, 10) < since) return false;
    if (f.seller && r.storeId !== f.seller) return false;
    return true;
  });
}

export function statusCounts(rows: SubOrderRow[]): Record<SubOrderStatus | "All", number> {
  const c = Object.fromEntries([["All", rows.length], ...SUB_ORDER_STATUSES.map((s) => [s, 0])]) as Record<SubOrderStatus | "All", number>;
  rows.forEach((r) => c[r.status]++);
  return c;
}

/** One package's invoice lines (CSV). */
export function invoiceRows(r: SubOrderRow): CsvRow[] {
  const lines: CsvRow[] = r.items.map((it) => ({ Order: `#${r.number}`, Seller: r.seller, Item: it.name, Variant: it.variant, SKU: it.sku, Qty: it.qty, "Unit price": (it.unitPrice / 100).toFixed(2), Amount: ((it.unitPrice * it.qty) / 100).toFixed(2) }));
  const extra = (Item: string, cents: number): CsvRow => ({ Order: `#${r.number}`, Seller: r.seller, Item, Variant: "", SKU: "", Qty: "", "Unit price": "", Amount: (cents / 100).toFixed(2) });
  return [...lines, extra("Shipping", r.shipping), extra("Tax", r.tax), extra("Total (USD)", r.total)];
}
