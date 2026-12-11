import { Suspense } from "react";
import { Package, ShoppingBag, Tag } from "lucide-react";
import { FilterPanel } from "@/components/data/FilterPanel";
import { StatCard } from "@/components/data/StatCard";
import { TableSkeleton } from "@/components/data/TableSkeleton";
import { requireAdmin } from "@/features/auth/session";
import { listAllProducts, listStores } from "@/features/catalog/api";
import { ADMIN_PRODUCT_REPORT_TABS as PRODUCT_REPORT_TABS } from "@/features/reports/admin-tabs";
import { getProductReport, getProductsListed } from "@/features/reports/api";
import { ReportChartCard } from "@/features/reports/components/ReportCharts";
import { ReportHeader } from "@/features/reports/components/ReportHeader";
import { ProductReportTable, WishlistTable } from "@/features/reports/components/ReportTables";
import { PERIOD_FIELD, str } from "@/features/reports/filters";
import { parsePeriod, rangeText } from "@/features/reports/periods";
import { money, num } from "@/lib/format";

export const metadata = { title: "Product report · Admin" };

export default function AdminProductReportPage({ searchParams }: PageProps<"/admin/reports/products">) {
  return (
    <Suspense fallback={<TableSkeleton withFilters withStats={3} />}>
      <Report searchParams={searchParams} />
    </Suspense>
  );
}

async function Report({ searchParams }: { searchParams: PageProps<"/admin/reports/products">["searchParams"] }) {
  const [, sp] = await Promise.all([requireAdmin(), searchParams]);
  const period = parsePeriod(str(sp, "period"));
  const seller = str(sp, "seller");
  const wish = str(sp, "tab") === "wishlist";
  const stores = await listStores({ includeInactive: true });
  const sellerField = { key: "seller", label: "Seller", type: "select" as const, allValue: "", options: [{ value: "", label: "All sellers" }, ...stores.map((s) => ({ value: s.id, label: s.isInHouse ? `${s.name} (in-house)` : s.name }))] };

  if (wish) {
    const products = (await listAllProducts()).filter((p) => p.approval === "Approved" && (!seller || p.storeId === seller));
    return (
      <>
        <ReportHeader icon={Package} title="Product report" description="Which products shoppers save for later." tabs={PRODUCT_REPORT_TABS} active={PRODUCT_REPORT_TABS[2].href} />
        <FilterPanel fields={[sellerField]} />
        <WishlistTable rows={products.map((p) => ({ id: p.id, name: p.name, seller: p.seller, price: p.price, wishlisted: p.wishlisted, stock: p.stock }))} />
      </>
    );
  }

  const [r, listed] = await Promise.all([getProductReport({ period, seller }), getProductsListed({ period, seller })]);
  return (
    <>
      <ReportHeader icon={Package} title="Product report" description="Listings and sales across every seller." tabs={PRODUCT_REPORT_TABS} active={PRODUCT_REPORT_TABS[0].href} range={rangeText(r.range)} />
      <FilterPanel fields={[PERIOD_FIELD, sellerField]} />
      <div className="grid grid-cols-1 gap-4 @min-[640px]/main:grid-cols-3">
        <StatCard icon={Package} label="Total products" value={num(r.totals.products)} />
        <StatCard icon={ShoppingBag} label="Total products sold" value={num(r.totals.unitsSold)} tone="success" hint="Units, excluding canceled orders" />
        <StatCard icon={Tag} label="Total discount given" value={money(r.totals.discount)} tone="accent" />
      </div>
      <ReportChartCard title="Product statistics" kind="bar" value="count" labels={listed.labels} series={[{ label: "Products listed", data: listed.data.listed }]} emptyText="No products listed in this period" />
      <ProductReportTable rows={r.rows} mode="sales" showSeller exportName={`admin-product-sales-${period}`} productHref="/admin/products/:id" />
    </>
  );
}
