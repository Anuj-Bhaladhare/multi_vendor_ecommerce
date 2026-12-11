import { Suspense } from "react";
import { Boxes, Package, ShoppingBag, Tag, Warehouse } from "lucide-react";
import { FilterPanel } from "@/components/data/FilterPanel";
import { StatCard } from "@/components/data/StatCard";
import { TableSkeleton } from "@/components/data/TableSkeleton";
import { requireApprovedVendor } from "@/features/auth/session";
import { getStore } from "@/features/catalog/api";
import { getProductReport } from "@/features/reports/api";
import { DonutCard, ReportChartCard } from "@/features/reports/components/ReportCharts";
import { ReportHeader } from "@/features/reports/components/ReportHeader";
import { ProductReportTable } from "@/features/reports/components/ReportTables";
import { PERIOD_FIELD, str } from "@/features/reports/filters";
import { parsePeriod, rangeText } from "@/features/reports/periods";
import type { ProductReportRow } from "@/features/reports/types";
import { money, num } from "@/lib/format";

export const metadata = { title: "Product report · Seller hub" };

const BASE = "/vendor/reports/products";
const TABS = [{ label: "All products", href: BASE, icon: Package }, { label: "Product stock", href: `${BASE}?tab=stock`, icon: Warehouse }];
const LEVELS: ProductReportRow["level"][] = ["In stock", "Low stock", "Out of stock", "Digital"];

export default function VendorProductReportPage({ searchParams }: PageProps<"/vendor/reports/products">) {
  return (
    <Suspense fallback={<TableSkeleton withFilters withStats={3} />}>
      <Report searchParams={searchParams} />
    </Suspense>
  );
}

async function Report({ searchParams }: { searchParams: PageProps<"/vendor/reports/products">["searchParams"] }) {
  const [viewer, sp] = await Promise.all([requireApprovedVendor(), searchParams]);
  const period = parsePeriod(str(sp, "period"));
  const stock = str(sp, "tab") === "stock";
  const level = LEVELS.find((l) => l === str(sp, "level")) ?? "all";
  const [store, r] = await Promise.all([getStore(viewer.storeId), getProductReport({ storeId: viewer.storeId, period, level: stock ? level : "all" })]);
  return (
    <>
      <ReportHeader icon={Package} title="Product report" description="Sales and stock for your products only." storeName={store?.name} tabs={TABS} active={stock ? TABS[1].href : BASE} range={stock ? undefined : rangeText(r.range)} />
      {stock ? (
        <>
          <FilterPanel fields={[{ key: "level", label: "Stock level", type: "select", allValue: "all", options: [{ value: "all", label: "All levels" }, ...LEVELS.map((l) => ({ value: l, label: l }))] }]} />
          <div className="grid grid-cols-1 gap-6 @min-[1000px]/main:grid-cols-[minmax(0,1fr)_minmax(0,1fr)]">
            <div className="grid grid-cols-1 gap-4 @min-[640px]/main:grid-cols-2 @min-[1000px]/main:grid-cols-1">
              <StatCard icon={Boxes} label="Products" value={num(r.totals.products)} />
              <StatCard icon={Warehouse} label="Stock value" value={money(r.totals.stockValue)} tone="info" hint="Current stock × unit price" />
            </div>
            <DonutCard title="Stock levels" value="count" centerLabel="Products" emptyText="No products" slices={r.levels.map((l, i) => ({ label: l.label, value: l.value, color: ["var(--success-500)", "var(--warning-500)", "var(--error-500)", "var(--info-500)"][i] }))} />
          </div>
          <ProductReportTable rows={r.rows} mode="stock" exportName="product-stock" productHref="/vendor/products/:id/edit" />
        </>
      ) : (
        <>
          <FilterPanel fields={[PERIOD_FIELD]} />
          <div className="grid grid-cols-1 gap-4 @min-[640px]/main:grid-cols-3">
            <StatCard icon={Package} label="Total products" value={num(r.totals.products)} />
            <StatCard icon={ShoppingBag} label="Total products sold" value={num(r.totals.unitsSold)} tone="success" hint="Units sold in this period, excluding canceled orders" />
            <StatCard icon={Tag} label="Total discount given" value={money(r.totals.discount)} tone="accent" hint="Product discounts on these sales" />
          </div>
          <ReportChartCard title="Product statistics" kind="line" value="count" labels={r.chart.labels} series={[{ label: "Products sold", data: r.chart.data.units, fill: true }, { label: "Orders", data: r.chart.data.orders, dashed: true }]} />
          <ProductReportTable rows={r.rows} mode="sales" exportName={`product-sales-${period}`} productHref="/vendor/products/:id/edit" />
        </>
      )}
    </>
  );
}
