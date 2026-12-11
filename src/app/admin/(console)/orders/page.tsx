import { Suspense } from "react";
import { PageHeader } from "@/components/data/PageHeader";
import { TableSkeleton } from "@/components/data/TableSkeleton";
import { requireAdmin } from "@/features/auth/session";
import { listStores } from "@/features/catalog/api";
import { listSubOrders } from "@/features/orders/api";
import { SubOrderTable } from "@/features/orders/components/SubOrderTable";
import { filterSubOrders, parseSubOrderFilters, statusCounts } from "@/features/orders/seller";

export const metadata = { title: "All orders · Admin" };

export default function AdminOrdersPage({ searchParams }: PageProps<"/admin/orders">) {
  return (
    <Suspense fallback={<TableSkeleton withStats={4} />}>
      <Orders searchParams={searchParams} />
    </Suspense>
  );
}

async function Orders({ searchParams }: { searchParams: PageProps<"/admin/orders">["searchParams"] }) {
  const [, sp] = await Promise.all([requireAdmin(), searchParams]);
  const [all, stores] = await Promise.all([listSubOrders(), listStores({ includeInactive: true })]);
  const f = parseSubOrderFilters(sp);
  const base = filterSubOrders(all, { pay: f.pay, when: f.when, seller: f.seller });
  const rows = f.status === "All" ? base : base.filter((r) => r.status === f.status);
  return (
    <>
      <PageHeader
        title={<>{f.status === "All" ? "All orders" : `${f.status} orders`} <span className="ml-1 align-middle text-[14px] font-semibold text-fg-muted tabular-nums">{rows.length}</span></>}
        description="Every order across Stoa — one row per seller, so split carts show as separate sub-orders."
      />
      <SubOrderTable
        rows={rows}
        counts={statusCounts(base)}
        status={f.status}
        totalAll={all.length}
        showSeller
        sellers={stores.map((s) => ({ id: s.id, name: s.name }))}
        emptyText="When customers check out, each seller’s part of the order appears here."
      />
    </>
  );
}
