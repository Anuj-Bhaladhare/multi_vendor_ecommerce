import { Suspense } from "react";
import { BadgeCheck, CircleX, Clock, RefreshCw } from "lucide-react";
import { LinkTabs } from "@/components/data/LinkTabs";
import { PageHeader } from "@/components/data/PageHeader";
import { TableSkeleton } from "@/components/data/TableSkeleton";
import { requireAdmin } from "@/features/auth/session";
import { listStores, listVendorProducts, queueOf, type RequestQueue } from "@/features/catalog/api";
import { AdminProductTable } from "@/features/catalog/components/AdminProductTable";

export const metadata = { title: "Vendor products · Admin" };

const QUEUES: { value: RequestQueue; label: string; heading: string; icon: typeof Clock }[] = [
  { value: "new", label: "New requests", heading: "New product requests", icon: Clock },
  { value: "update", label: "Update requests", heading: "Update requests", icon: RefreshCw },
  { value: "approved", label: "Approved", heading: "Approved products", icon: BadgeCheck },
  { value: "denied", label: "Denied", heading: "Denied products", icon: CircleX },
];

export default function AdminVendorProductsPage({ searchParams }: PageProps<"/admin/vendor-products">) {
  return (
    <Suspense fallback={<TableSkeleton withFilters />}>
      <Queue searchParams={searchParams} />
    </Suspense>
  );
}

async function Queue({ searchParams }: { searchParams: PageProps<"/admin/vendor-products">["searchParams"] }) {
  const [, sp] = await Promise.all([requireAdmin(), searchParams]);
  const [all, stores] = await Promise.all([listVendorProducts(), listStores({ includeInactive: true })]);
  const q = QUEUES.find((x) => x.value === sp.status) ?? QUEUES[0];
  const inQueue = all.filter((p) => queueOf(p) === q.value);
  const seller = typeof sp.seller === "string" ? sp.seller : "";
  const type = typeof sp.type === "string" ? sp.type : "";
  const rows = inQueue.filter((p) => (!seller || p.storeId === seller) && (!type || p.productType.toLowerCase() === type));
  return (
    <>
      <PageHeader
        title={<>{q.heading} <span className="ml-1 align-middle text-[14px] font-semibold text-fg-muted tabular-nums">{inQueue.length}</span></>}
        description="Products listed by marketplace sellers. Review new listings before they go live on Stoa."
      />
      <LinkTabs label="Review queues" active={`/admin/vendor-products?status=${q.value}`} tabs={QUEUES.map((x) => ({ label: x.label, href: `/admin/vendor-products?status=${x.value}`, icon: x.icon, count: all.filter((p) => queueOf(p) === x.value).length }))} />
      <AdminProductTable key={q.value} rows={rows} total={inQueue.length} mode="vendor" primary={{ param: "seller", label: "Seller", options: stores.filter((s) => !s.isInHouse).map((s) => [s.id, s.name]) }} />
    </>
  );
}
