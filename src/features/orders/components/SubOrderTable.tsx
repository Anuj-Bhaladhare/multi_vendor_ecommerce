"use client";

import { useState } from "react";
import Link from "next/link";
import { Download, Eye, Receipt, SlidersHorizontal, Store } from "lucide-react";
import { DataTable, type Column } from "@/components/data/DataTable";
import { Avatar } from "@/components/ui/Avatar";
import { Badge, StatusBadge } from "@/components/ui/Badge";
import { Card, CardHeader } from "@/components/ui/Card";
import { Select } from "@/components/ui/Field";
import { exportCsv } from "@/lib/csv";
import { fmtDate, money } from "@/lib/format";
import { toneFor } from "@/lib/status";
import { useQueryState } from "@/lib/use-query-state";
import { cn, slugify } from "@/lib/utils";
import { invoiceRows, PAYMENT_FILTERS, PLACED_FILTERS } from "../seller";
import { SUB_ORDER_STATUSES, type SubOrderRow, type SubOrderStatus } from "../types";

const ICON_BTN = "flex size-9 items-center justify-center rounded-full text-fg-muted hover:bg-surface-sunken hover:text-fg";
const DOT: Record<string, string> = { success: "bg-success-500", warning: "bg-warning-500", error: "bg-error-500", info: "bg-info-500", brand: "bg-brand-600", accent: "bg-accent-500", neutral: "bg-neutral-400" };

export interface SubOrderTableProps {
  rows: SubOrderRow[];
  counts: Record<SubOrderStatus | "All", number>;
  status: SubOrderStatus | "All";
  totalAll: number;
  /** Detail page base; omit when there's no detail page for this audience. */
  hrefBase?: string;
  showSeller?: boolean;
  /** Admin: store filter options. */
  sellers?: { id: string; name: string }[];
  emptyText: string;
}

/** Seller/admin package list: status summary (URL), payment/date filters, table → cards < 640px. */
export function SubOrderTable({ rows, counts, status, totalAll, hrefBase, showSeller, sellers, emptyText }: SubOrderTableProps) {
  const { get, set } = useQueryState();
  const pay = get("pay", "all");
  const when = get("when", "all");
  const seller = get("seller", "");
  const filterCount = Number(pay !== "all") + Number(when !== "all") + Number(!!seller);
  const [open, setOpen] = useState(filterCount > 0);

  const actions = (r: SubOrderRow) => (
    <div className="flex items-center justify-end gap-0.5">
      {hrefBase && <Link href={`${hrefBase}/${r.number}`} className={ICON_BTN} aria-label={`View order #${r.number}`} title="View order"><Eye className="size-4" aria-hidden /></Link>}
      <button type="button" onClick={() => exportCsv(`invoice-${r.number}`, invoiceRows(r))} className={ICON_BTN} aria-label={`Download invoice for #${r.number}`} title="Download invoice (CSV)"><Download className="size-4" aria-hidden /></button>
    </div>
  );

  const columns: Column<SubOrderRow>[] = [
    { key: "id", header: "Order ID", sortValue: (r) => r.number, csv: (r) => r.number, mobile: false, cell: (r) => <span className="font-semibold tabular-nums">#{r.number}</span> },
    { key: "date", header: "Order date", sortValue: (r) => r.placedAt, csv: (r) => r.placedAt, cell: (r) => <span className="flex flex-col"><span>{fmtDate(r.placedAt)}</span><span className="text-[12px] text-fg-subtle tabular-nums">{r.placedAt.slice(11, 16)}</span></span> },
    {
      key: "customer", header: "Customer", className: "min-w-[200px]", sortValue: (r) => r.customerName, csv: (r) => r.customerName,
      cell: (r) => <span className="flex items-center gap-2.5"><Avatar name={r.customerName} size={32} /><span className="flex min-w-0 flex-col"><span className="truncate font-medium">{r.customerName}</span><span className="text-[12px] text-fg-subtle tabular-nums">{r.customerPhone}</span></span></span>,
    },
    ...(showSeller ? [{ key: "seller", header: "Seller", sortValue: (r: SubOrderRow) => r.seller, csv: (r: SubOrderRow) => r.seller, cell: (r: SubOrderRow) => <span className="inline-flex items-center gap-1.5"><Store className="size-3.5 text-fg-subtle" aria-hidden />{r.seller}</span> }] : []),
    { key: "items", header: "Items", align: "right", sortValue: (r) => r.itemsCount, csv: (r) => r.itemsCount, cell: (r) => r.itemsCount },
    {
      key: "total", header: "Total", align: "right", sortValue: (r) => r.total, csv: (r) => (r.total / 100).toFixed(2),
      cell: (r) => <span className="flex flex-col items-end gap-1"><span className="font-semibold">{money(r.total)}</span><Badge tone={toneFor(r.paymentStatus)} className="h-5">{r.paymentStatus}</Badge></span>,
    },
    { key: "status", header: "Status", sortValue: (r) => r.status, csv: (r) => r.status, mobile: false, cell: (r) => <StatusBadge status={r.status} /> },
    { key: "actions", header: "Actions", srOnlyHeader: true, mobile: false, align: "right", cell: actions },
  ];

  const tiles: (SubOrderStatus | "All")[] = ["All", ...SUB_ORDER_STATUSES];
  return (
    <>
      <Card>
        <CardHeader title="Current order summary" description="Select a status to filter the list" />
        <div role="radiogroup" aria-label="Order status" className="grid grid-cols-2 gap-2.5 @min-[640px]/main:grid-cols-3 @min-[1000px]/main:grid-cols-5">
          {tiles.map((s) => {
            const on = s === status;
            return (
              <button key={s} type="button" role="radio" aria-checked={on} onClick={() => set({ status: s === "All" ? null : slugify(s) })}
                className={cn("flex items-center justify-between gap-2 rounded-md bg-surface-muted px-3.5 py-3 text-left transition-shadow hover:bg-surface hover:shadow-md", on && "bg-surface ring-selected")}>
                <span className="flex min-w-0 items-center gap-2"><span aria-hidden className={cn("size-2 shrink-0 rounded-full", s === "All" ? "bg-neutral-900" : DOT[toneFor(s)])} /><span className="truncate text-[13.5px] font-semibold">{s === "All" ? "All orders" : s}</span></span>
                <span className="font-display text-[18px] font-semibold tabular-nums">{counts[s]}</span>
              </button>
            );
          })}
        </div>
      </Card>
      <DataTable
        rows={rows}
        columns={columns}
        getRowId={(r) => r.id}
        noun="orders"
        title={status === "All" ? "All orders" : `${status} orders`}
        icon={Receipt}
        searchPlaceholder="Search by order ID or customer"
        searchText={(r) => `${r.number} ${r.orderNumber} ${r.customerName} ${r.customerPhone}${showSeller ? ` ${r.seller}` : ""}`}
        defaultSort={{ key: "date", dir: "desc" }}
        exportName="orders"
        rowHref={hrefBase ? (r) => `${hrefBase}/${r.number}` : undefined}
        mobileTitle={(r) => `#${r.number}`}
        mobileSubtitle={(r) => r.customerName}
        mobileBadge={(r) => <StatusBadge status={r.status} />}
        mobileActions={actions}
        emptyIcon={Receipt}
        emptyTitle={totalAll ? "No orders match" : "No orders yet"}
        emptyDescription={totalAll ? "Nothing matches this status or filter. Try widening the date range." : emptyText}
        emptyAction={totalAll && (filterCount || status !== "All") ? <button type="button" onClick={() => set({ status: null, pay: null, when: null, seller: null })} className="h-10 rounded-full bg-primary-subtle px-4 text-[14px] font-semibold text-primary hover:bg-brand-100">Clear filters</button> : undefined}
        toolbar={
          <button type="button" onClick={() => setOpen((o) => !o)} aria-expanded={open} className="inline-flex h-10 items-center gap-2 rounded-full bg-surface-sunken px-4 text-[14px] font-semibold hover:bg-neutral-150">
            <SlidersHorizontal className="size-4" aria-hidden />Filter
            {filterCount > 0 && <span className="rounded-full bg-primary px-1.5 text-[12px] text-primary-fg tabular-nums">{filterCount}</span>}
          </button>
        }
        header={open ? (
          <div className="mb-4 flex flex-wrap gap-x-8 gap-y-3 rounded-md bg-surface-muted p-4">
            {sellers && (
              <label className="flex flex-col gap-2">
                <span className="text-[13px] font-semibold">Store</span>
                <Select compact value={seller} onChange={(e) => set({ seller: e.target.value || null })} wrapperClassName="w-[220px]">
                  <option value="">All stores</option>
                  {sellers.map((x) => <option key={x.id} value={x.id}>{x.name}</option>)}
                </Select>
              </label>
            )}
            <Segment label="Payment" value={pay} onChange={(v) => set({ pay: v === "all" ? null : v })} options={PAYMENT_FILTERS.map((p) => [slugify(p), p])} />
            <Segment label="Placed" value={when} onChange={(v) => set({ when: v === "all" ? null : v })} options={PLACED_FILTERS.map(([v, l]) => [v, l])} />
          </div>
        ) : null}
      />
    </>
  );
}

function Segment({ label, options, value, onChange }: { label: string; options: [string, string][]; value: string; onChange: (v: string) => void }) {
  return (
    <div className="flex flex-col gap-2">
      <span className="text-[13px] font-semibold">{label}</span>
      <div role="group" aria-label={label} className="flex flex-wrap gap-1 rounded-full bg-surface p-1 shadow-xs">
        {options.map(([v, l]) => (
          <button key={v} type="button" aria-pressed={value === v} onClick={() => onChange(v)} className={cn("h-8 rounded-full px-3.5 text-[13px] font-semibold", value === v ? "bg-primary text-primary-fg" : "text-fg-muted hover:text-fg")}>{l}</button>
        ))}
      </div>
    </div>
  );
}
