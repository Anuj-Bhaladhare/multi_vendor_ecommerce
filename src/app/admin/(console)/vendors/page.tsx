import { Suspense } from "react";
import { PageHeader } from "@/components/data/PageHeader";
import { TableSkeleton } from "@/components/data/TableSkeleton";
import { requireAdmin } from "@/features/auth/session";
import { listAllProducts, listStores } from "@/features/catalog/api";
import { listSubOrders } from "@/features/orders/api";
import { str } from "@/features/reports/filters";
import { VendorTable, type VendorRow } from "@/features/vendors/components/VendorTable";

export const metadata = { title: "Vendors · Admin" };

export default function AdminVendorsPage({ searchParams }: PageProps<"/admin/vendors">) {
  return (
    <Suspense fallback={<TableSkeleton />}>
      <Vendors searchParams={searchParams} />
    </Suspense>
  );
}

async function Vendors({ searchParams }: { searchParams: PageProps<"/admin/vendors">["searchParams"] }) {
  const [, sp] = await Promise.all([requireAdmin(), searchParams]);
  const [stores, products, subs] = await Promise.all([listStores({ includeInactive: true }), listAllProducts(), listSubOrders()]);
  const count = (list: { storeId: string }[], id: string) => list.filter((x) => x.storeId === id).length;
  const order = str(sp, "order") ?? "newest";
  const rows: VendorRow[] = stores.filter((s) => !s.isInHouse).map((s) => ({
    id: s.id, slug: s.slug, name: s.name, initials: s.initials, owner: s.owner.name, email: s.owner.email, phone: s.owner.phone, joinedAt: s.joinedAt, status: s.status,
    products: count(products, s.id), orders: count(subs, s.id),
  }));
  rows.sort((a, b) => order === "oldest" ? a.joinedAt.localeCompare(b.joinedAt) : order === "az" ? a.name.localeCompare(b.name) : order === "products" ? b.products - a.products : order === "orders" ? b.orders - a.orders : b.joinedAt.localeCompare(a.joinedAt));
  return (
    <>
      <PageHeader title={<>Vendor list <span className="ml-1 align-middle text-[14px] font-semibold text-fg-muted tabular-nums">{rows.length}</span></>} description="Every seller on Stoa — status, catalog size and order volume at a glance." />
      <VendorTable rows={rows} />
    </>
  );
}
