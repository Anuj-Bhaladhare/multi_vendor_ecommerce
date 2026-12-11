import { Suspense } from "react";
import { Boxes, Package, PackageX, Warehouse } from "lucide-react";
import { FilterPanel } from "@/components/data/FilterPanel";
import { StatCard } from "@/components/data/StatCard";
import { TableSkeleton } from "@/components/data/TableSkeleton";
import { requireAdmin } from "@/features/auth/session";
import { listCategories, listStores } from "@/features/catalog/api";
import { ADMIN_PRODUCT_REPORT_TABS as PRODUCT_REPORT_TABS } from "@/features/reports/admin-tabs";
import { getProductReport } from "@/features/reports/api";
import { DonutCard } from "@/features/reports/components/ReportCharts";
import { ReportHeader } from "@/features/reports/components/ReportHeader";
import { ProductReportTable } from "@/features/reports/components/ReportTables";
import { str } from "@/features/reports/filters";
import type { ProductReportRow } from "@/features/reports/types";
import { money, num } from "@/lib/format";

export const metadata = { title: "Product stock · Admin" };

const LEVELS: ProductReportRow["level"][] = ["In stock", "Low stock", "Out of stock", "Digital"];

export default function AdminStockReportPage({ searchParams }: PageProps<"/admin/reports/stock">) {
  return (
    <Suspense fallback={<TableSkeleton withFilters withStats={3} />}>
      <Report searchParams={searchParams} />
    </Suspense>
  );
}

async function Report({ searchParams }: { searchParams: PageProps<"/admin/reports/stock">["searchParams"] }) {
  const [, sp] = await Promise.all([requireAdmin(), searchParams]);
  const seller = str(sp, "seller");
  const category = str(sp, "category");
  const level = LEVELS.find((l) => l === str(sp, "level")) ?? "all";
  const [r, stores, categories] = await Promise.all([getProductReport({ period: "this-year", seller, category, level }), listStores({ includeInactive: true }), listCategories()]);
  const low = r.levels.find((l) => l.label === "Low stock")?.value ?? 0;
  const out = r.levels.find((l) => l.label === "Out of stock")?.value ?? 0;
  return (
    <>
      <ReportHeader icon={Package} title="Product report" description="Stock levels across every seller. Low stock means 10 or fewer left." tabs={PRODUCT_REPORT_TABS} active={PRODUCT_REPORT_TABS[1].href} />
      <FilterPanel
        fields={[
          { key: "seller", label: "Seller", type: "select", allValue: "", options: [{ value: "", label: "All sellers" }, ...stores.map((s) => ({ value: s.id, label: s.isInHouse ? `${s.name} (in-house)` : s.name }))] },
          { key: "category", label: "Category", type: "select", allValue: "", options: [{ value: "", label: "All categories" }, ...categories.map((c) => ({ value: c.slug, label: c.name }))] },
          { key: "level", label: "Stock level", type: "select", allValue: "all", options: [{ value: "all", label: "All levels" }, ...LEVELS.map((l) => ({ value: l, label: l }))] },
        ]}
      />
      <div className="grid grid-cols-1 gap-6 @min-[1000px]/main:grid-cols-2">
        <div className="grid grid-cols-1 gap-4 @min-[640px]/main:grid-cols-2">
          <StatCard icon={Boxes} label="Products" value={num(r.totals.products)} />
          <StatCard icon={Warehouse} label="Stock value" value={money(r.totals.stockValue)} tone="info" />
          <StatCard icon={Package} label="Low stock" value={num(low)} tone="warning" />
          <StatCard icon={PackageX} label="Out of stock" value={num(out)} tone="error" />
        </div>
        <DonutCard title="Stock levels" value="count" centerLabel="Products" emptyText="No products" slices={r.levels.map((l, i) => ({ label: l.label, value: l.value, color: ["var(--success-500)", "var(--warning-500)", "var(--error-500)", "var(--info-500)"][i] }))} />
      </div>
      <ProductReportTable rows={r.rows} mode="stock" showSeller exportName="admin-product-stock" productHref="/admin/products/:id" />
    </>
  );
}
