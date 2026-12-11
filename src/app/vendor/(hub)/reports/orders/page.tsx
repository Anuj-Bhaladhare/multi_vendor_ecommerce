import { Suspense } from "react";
import { Banknote, ShoppingBag, ShoppingCart } from "lucide-react";
import { FilterPanel } from "@/components/data/FilterPanel";
import { StatCard } from "@/components/data/StatCard";
import { TableSkeleton } from "@/components/data/TableSkeleton";
import { requireApprovedVendor } from "@/features/auth/session";
import { getStore } from "@/features/catalog/api";
import { getOrderReport } from "@/features/reports/api";
import { DonutCard, ReportChartCard } from "@/features/reports/components/ReportCharts";
import { ReportHeader } from "@/features/reports/components/ReportHeader";
import { OrderReportTable } from "@/features/reports/components/ReportTables";
import { PERIOD_FIELD, str } from "@/features/reports/filters";
import { parsePeriod, rangeText } from "@/features/reports/periods";
import { money, num } from "@/lib/format";

export const metadata = { title: "Order report · Seller hub" };

export default function VendorOrderReportPage({ searchParams }: PageProps<"/vendor/reports/orders">) {
  return (
    <Suspense fallback={<TableSkeleton withFilters withStats={2} />}>
      <Report searchParams={searchParams} />
    </Suspense>
  );
}

async function Report({ searchParams }: { searchParams: PageProps<"/vendor/reports/orders">["searchParams"] }) {
  const [viewer, sp] = await Promise.all([requireApprovedVendor(), searchParams]);
  const period = parsePeriod(str(sp, "period"));
  const [store, r] = await Promise.all([getStore(viewer.storeId), getOrderReport({ storeId: viewer.storeId, period })]);
  return (
    <>
      <ReportHeader icon={ShoppingBag} title="Order report" description="Orders and earnings from your store only." storeName={store?.name} range={rangeText(r.range)} />
      <FilterPanel fields={[PERIOD_FIELD]} />
      <div className="grid grid-cols-1 gap-4 @min-[640px]/main:grid-cols-2">
        <StatCard icon={ShoppingCart} label="Total orders" value={num(r.totals.orders)} hint="All statuses, including canceled" />
        <StatCard icon={Banknote} label="Total order amount" value={money(r.totals.amount)} tone="success" hint={`Your earnings ${money(r.totals.earnings)} after Stoa commission`} />
      </div>
      <div className="grid grid-cols-1 gap-6 @min-[1000px]/main:grid-cols-[minmax(0,2fr)_minmax(0,1fr)]">
        <ReportChartCard title="Order statistics" kind="bar" value="count" labels={r.chart.labels} series={[{ label: "Completed", data: r.chart.data.completed }, { label: "Ongoing", data: r.chart.data.ongoing, color: "var(--brand-300)" }]} />
        <DonutCard title="Payment statistics" slices={r.payments} value="money" centerLabel="Completed payments" footnote="stripe" emptyText="No payments in this period" />
      </div>
      <OrderReportTable rows={r.rows} mode="orders" orderHref="/vendor/orders" exportName={`order-report-${period}`} />
    </>
  );
}
