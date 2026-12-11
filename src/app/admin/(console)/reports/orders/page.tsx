import { Suspense } from "react";
import { Banknote, ShoppingBag, ShoppingCart, Wallet } from "lucide-react";
import { FilterPanel } from "@/components/data/FilterPanel";
import { StatCard } from "@/components/data/StatCard";
import { TableSkeleton } from "@/components/data/TableSkeleton";
import { requireAdmin } from "@/features/auth/session";
import { listStores } from "@/features/catalog/api";
import { getAdminOrderReport } from "@/features/reports/api";
import { DonutCard, ReportChartCard } from "@/features/reports/components/ReportCharts";
import { ReportHeader } from "@/features/reports/components/ReportHeader";
import { OrderReportTable } from "@/features/reports/components/ReportTables";
import { PERIOD_FIELD, str } from "@/features/reports/filters";
import { parsePeriod, rangeText } from "@/features/reports/periods";
import { money, num } from "@/lib/format";

export const metadata = { title: "Order report · Admin" };

export default function AdminOrderReportPage({ searchParams }: PageProps<"/admin/reports/orders">) {
  return (
    <Suspense fallback={<TableSkeleton withFilters withStats={3} />}>
      <Report searchParams={searchParams} />
    </Suspense>
  );
}

async function Report({ searchParams }: { searchParams: PageProps<"/admin/reports/orders">["searchParams"] }) {
  const [, sp] = await Promise.all([requireAdmin(), searchParams]);
  const period = parsePeriod(str(sp, "period"));
  const seller = str(sp, "seller");
  const [r, stores] = await Promise.all([getAdminOrderReport({ period, seller }), listStores({ includeInactive: true })]);
  return (
    <>
      <ReportHeader icon={ShoppingBag} title="Order report" description="Every seller order across Stoa, with commission and what’s still due to sellers." range={rangeText(r.range)} />
      <FilterPanel fields={[PERIOD_FIELD, { key: "seller", label: "Seller", type: "select", allValue: "", options: [{ value: "", label: "All sellers" }, ...stores.map((s) => ({ value: s.id, label: s.isInHouse ? `${s.name} (in-house)` : s.name }))] }]} />
      <div className="grid grid-cols-1 gap-4 @min-[640px]/main:grid-cols-3">
        <StatCard icon={ShoppingCart} label="Total orders" value={num(r.totals.orders)} hint="Seller sub-orders, all statuses" />
        <StatCard icon={Banknote} label="Total order amount" value={money(r.totals.amount)} tone="success" />
        <StatCard icon={Wallet} label="Stoa commission" value={money(r.totals.commission)} tone="accent" />
      </div>
      <div className="grid grid-cols-1 gap-6 @min-[1000px]/main:grid-cols-[minmax(0,2fr)_minmax(0,1fr)]">
        <ReportChartCard title="Order statistics" kind="bar" value="money" labels={r.settle.labels} series={[{ label: "Settled", data: r.settle.data.settled }, { label: "Due to sellers", data: r.settle.data.due, color: "var(--accent-500)" }]} />
        <DonutCard title="Order status" value="money" centerLabel="Order value" emptyText="No orders in this period" slices={r.statusSlices.map((s, i) => ({ ...s, color: ["var(--brand-600)", "var(--info-500)", "var(--error-500)"][i] }))} />
      </div>
      <OrderReportTable rows={r.rows} mode="orders" showSeller exportName={`admin-order-report-${period}`} />
    </>
  );
}
