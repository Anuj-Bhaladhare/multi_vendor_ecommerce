import { Suspense } from "react";
import { Landmark, Percent, Store, TrendingUp, Truck, Undo2, Wallet } from "lucide-react";
import { FilterPanel } from "@/components/data/FilterPanel";
import { StatCard } from "@/components/data/StatCard";
import { TableSkeleton } from "@/components/data/TableSkeleton";
import { requireAdmin } from "@/features/auth/session";
import { listStores } from "@/features/catalog/api";
import { getAdminEarningReport } from "@/features/reports/api";
import { ReportChartCard } from "@/features/reports/components/ReportCharts";
import { ReportHeader } from "@/features/reports/components/ReportHeader";
import { EarningBucketTable, SellerEarningTable } from "@/features/reports/components/ReportTables";
import { PERIOD_FIELD, str } from "@/features/reports/filters";
import { parsePeriod, rangeText } from "@/features/reports/periods";
import { money } from "@/lib/format";

export const metadata = { title: "Earning reports · Admin" };

const BASE = "/admin/reports/earnings";
const TABS = [{ label: "Admin earning", href: BASE, icon: Landmark }, { label: "Vendor earning", href: `${BASE}?tab=vendor`, icon: Store }];

export default function AdminEarningReportPage({ searchParams }: PageProps<"/admin/reports/earnings">) {
  return (
    <Suspense fallback={<TableSkeleton withFilters withStats={3} />}>
      <Report searchParams={searchParams} />
    </Suspense>
  );
}

async function Report({ searchParams }: { searchParams: PageProps<"/admin/reports/earnings">["searchParams"] }) {
  const [, sp] = await Promise.all([requireAdmin(), searchParams]);
  const period = parsePeriod(str(sp, "period"));
  const vendorTab = str(sp, "tab") === "vendor";
  const seller = str(sp, "seller");
  const [r, stores] = await Promise.all([getAdminEarningReport({ period, seller }), listStores({ includeInactive: true })]);
  return (
    <>
      <ReportHeader icon={TrendingUp} title="Earning reports" description="What Stoa earns from in-house sales, commission and delivery — and what sellers earn." tabs={TABS} active={vendorTab ? TABS[1].href : BASE} range={rangeText(r.range)} />
      {vendorTab ? (
        <>
          <FilterPanel fields={[PERIOD_FIELD, { key: "seller", label: "Seller", type: "select", allValue: "", options: [{ value: "", label: "All sellers" }, ...stores.filter((s) => !s.isInHouse).map((s) => ({ value: s.id, label: s.name }))] }]} />
          <div className="grid grid-cols-1 gap-4 @min-[640px]/main:grid-cols-2 @min-[1000px]/main:grid-cols-4">
            <StatCard icon={Store} label="Seller sales" value={money(r.vendor.totals.sales)} />
            <StatCard icon={Percent} label="Commission" value={money(r.vendor.totals.commission)} tone="accent" />
            <StatCard icon={Wallet} label="Seller earnings" value={money(r.vendor.totals.earnings)} tone="success" hint="Sales + shipping − commission" />
            <StatCard icon={Undo2} label="Refunded" value={money(r.vendor.totals.refunded)} tone="error" />
          </div>
          <ReportChartCard title="Vendor earning statistics" kind="line" value="money" labels={r.vendor.chart.labels} series={[{ label: "Seller sales", data: r.vendor.chart.data.sales, fill: true }, { label: "Seller earnings", data: r.vendor.chart.data.earnings, color: "var(--info-500)" }, { label: "Commission", data: r.vendor.chart.data.commission, color: "var(--accent-700)", dashed: true }]} emptyText="No seller sales in this period" />
          <SellerEarningTable rows={r.vendor.rows} />
        </>
      ) : (
        <>
          <FilterPanel fields={[PERIOD_FIELD]} />
          <div className="grid grid-cols-1 gap-4 @min-[640px]/main:grid-cols-3">
            <StatCard icon={Store} label="In-house sales" value={money(r.admin.totals.inHouse)} />
            <StatCard icon={Percent} label="Commission" value={money(r.admin.totals.commission)} tone="accent" hint="From vendor sales, excluding refunds" />
            <StatCard icon={Truck} label="Shipping" value={money(r.admin.totals.shipping)} tone="info" hint="In-house deliveries" />
          </div>
          <ReportChartCard title="Admin earning statistics" kind="bar" value="money" labels={r.admin.chart.labels} series={[{ label: "In-house", data: r.admin.chart.data.inHouse }, { label: "Commission", data: r.admin.chart.data.commission, color: "var(--accent-700)" }, { label: "Shipping", data: r.admin.chart.data.shipping, color: "var(--info-500)" }]} emptyText="No earnings in this period" />
          <EarningBucketTable rows={r.admin.rows} />
        </>
      )}
    </>
  );
}
