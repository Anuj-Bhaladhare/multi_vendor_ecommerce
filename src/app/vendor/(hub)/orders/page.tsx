import { Suspense } from "react";
import { Store } from "lucide-react";
import { PageHeader } from "@/components/data/PageHeader";
import { TableSkeleton } from "@/components/data/TableSkeleton";
import { requireApprovedVendor } from "@/features/auth/session";
import { getStore } from "@/features/catalog/api";
import { listSubOrders } from "@/features/orders/api";
import { SubOrderTable } from "@/features/orders/components/SubOrderTable";
import { filterSubOrders, parseSubOrderFilters, statusCounts } from "@/features/orders/seller";

export const metadata = { title: "Orders · Seller hub" };

export default function VendorOrdersPage({ searchParams }: PageProps<"/vendor/orders">) {
  return (
    <Suspense fallback={<TableSkeleton withStats={4} />}>
      <Orders searchParams={searchParams} />
    </Suspense>
  );
}

async function Orders({ searchParams }: { searchParams: PageProps<"/vendor/orders">["searchParams"] }) {
  const [viewer, sp] = await Promise.all([requireApprovedVendor(), searchParams]);
  const [store, all] = await Promise.all([getStore(viewer.storeId), listSubOrders({ storeId: viewer.storeId })]);
  const f = parseSubOrderFilters(sp);
  const base = filterSubOrders(all, { pay: f.pay, when: f.when });
  const rows = f.status === "All" ? base : base.filter((r) => r.status === f.status);
  return (
    <>
      <PageHeader
        title={f.status === "All" ? "All orders" : `${f.status} orders`}
        description={<span className="inline-flex flex-wrap items-center gap-1.5">Orders placed with your store only — other sellers’ items are never shown.<span className="inline-flex items-center gap-1 font-semibold text-fg"><Store className="size-4" aria-hidden />{store?.name}</span></span>}
      />
      <SubOrderTable
        rows={rows}
        counts={statusCounts(base)}
        status={f.status}
        totalAll={all.length}
        hrefBase="/vendor/orders"
        emptyText={`When shoppers buy from ${store?.name ?? "your store"}, their orders land here — split out from any other sellers in the same checkout.`}
      />
    </>
  );
}
