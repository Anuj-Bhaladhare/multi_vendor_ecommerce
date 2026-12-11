import { Suspense } from "react";
import { Store } from "lucide-react";
import { PageHeader } from "@/components/data/PageHeader";
import { TableSkeleton } from "@/components/data/TableSkeleton";
import { requireApprovedVendor } from "@/features/auth/session";
import { getStore, listStoreProducts } from "@/features/catalog/api";
import { VendorProductTable } from "@/features/catalog/components/VendorProductTable";

export const metadata = { title: "Products · Seller hub" };

export default function VendorProductsPage({ searchParams }: PageProps<"/vendor/products">) {
  return (
    <Suspense fallback={<TableSkeleton withFilters />}>
      <Products searchParams={searchParams} />
    </Suspense>
  );
}

async function Products({ searchParams }: { searchParams: PageProps<"/vendor/products">["searchParams"] }) {
  const [viewer, sp] = await Promise.all([requireApprovedVendor(), searchParams]);
  const [store, all] = await Promise.all([getStore(viewer.storeId), listStoreProducts(viewer.storeId)]);
  const type = typeof sp.type === "string" ? sp.type : "all";
  const status = typeof sp.status === "string" ? sp.status : "all";
  const rows = all.filter((p) => (type === "all" || p.productType.toLowerCase() === type) && (status === "all" || p.approval.toLowerCase() === status));
  return (
    <>
      <PageHeader
        title={<>Product list <span className="ml-1 align-middle text-[14px] font-semibold text-fg-muted tabular-nums">{all.length}</span></>}
        description={<span className="inline-flex flex-wrap items-center gap-1.5">Only products from your store appear here.<span className="inline-flex items-center gap-1 font-semibold text-fg"><Store className="size-4" aria-hidden />{store?.name}</span></span>}
      />
      <VendorProductTable rows={rows} total={all.length} />
    </>
  );
}
