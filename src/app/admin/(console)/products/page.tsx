import { Suspense } from "react";
import { PageHeader } from "@/components/data/PageHeader";
import { TableSkeleton } from "@/components/data/TableSkeleton";
import { requireAdmin } from "@/features/auth/session";
import { listAllProducts, listCategories, listStores } from "@/features/catalog/api";
import { AdminProductTable } from "@/features/catalog/components/AdminProductTable";

export const metadata = { title: "In-house products · Admin" };

export default function AdminProductsPage({ searchParams }: PageProps<"/admin/products">) {
  return (
    <Suspense fallback={<TableSkeleton withFilters />}>
      <Products searchParams={searchParams} />
    </Suspense>
  );
}

async function Products({ searchParams }: { searchParams: PageProps<"/admin/products">["searchParams"] }) {
  const [, sp] = await Promise.all([requireAdmin(), searchParams]);
  const [products, stores, categories] = await Promise.all([listAllProducts(), listStores({ includeInactive: true }), listCategories()]);
  const inHouse = new Set(stores.filter((s) => s.isInHouse).map((s) => s.id));
  const all = products.filter((p) => inHouse.has(p.storeId));
  const category = typeof sp.category === "string" ? sp.category : "";
  const type = typeof sp.type === "string" ? sp.type : "";
  const rows = all.filter((p) => (!category || p.categorySlug === category) && (!type || p.productType.toLowerCase() === type));
  return (
    <>
      <PageHeader
        title={<>In-house product list <span className="ml-1 align-middle text-[14px] font-semibold text-fg-muted tabular-nums">{all.length}</span></>}
        description="Products sold by Stoa Essentials, our in-house store. Changes go live immediately."
      />
      <AdminProductTable rows={rows} total={all.length} mode="inhouse" primary={{ param: "category", label: "Category", options: categories.map((c) => [c.slug, c.name]) }} />
    </>
  );
}
