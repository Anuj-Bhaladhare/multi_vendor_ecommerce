import { Suspense } from "react";
import { FilterPanel } from "@/components/data/FilterPanel";
import { PageHeader } from "@/components/data/PageHeader";
import { TableSkeleton } from "@/components/data/TableSkeleton";
import { requireAdmin } from "@/features/auth/session";
import { listCustomersWithStats } from "@/features/orders/api";
import { CustomerTable } from "@/features/people/components/CustomerTable";
import { str } from "@/features/reports/filters";

export const metadata = { title: "Customers · Admin" };

const SORTS = [["joined", "Newest joined"], ["orders", "Most orders"], ["spent", "Highest spend"], ["name", "Name A–Z"]] as const;

export default function AdminCustomersPage({ searchParams }: PageProps<"/admin/customers">) {
  return (
    <Suspense fallback={<TableSkeleton withFilters />}>
      <Customers searchParams={searchParams} />
    </Suspense>
  );
}

async function Customers({ searchParams }: { searchParams: PageProps<"/admin/customers">["searchParams"] }) {
  const [, sp] = await Promise.all([requireAdmin(), searchParams]);
  const all = await listCustomersWithStats();
  const orderedAfter = str(sp, "ordered") ?? "";
  const joinedAfter = str(sp, "joined") ?? "";
  const status = str(sp, "status") ?? "all";
  const sort = SORTS.find(([v]) => v === str(sp, "sortby"))?.[0] ?? "joined";
  const limit = Math.max(0, Number(str(sp, "limit")) || 0);
  const rows = all
    .filter((c) => (!orderedAfter || (c.lastOrderAt ?? "") >= orderedAfter) && (!joinedAfter || c.joinedAt >= joinedAfter) && (status === "all" || c.status.toLowerCase() === status))
    .sort((a, b) => (sort === "orders" ? b.ordersCount - a.ordersCount : sort === "spent" ? b.totalSpent - a.totalSpent : sort === "name" ? a.name.localeCompare(b.name) : b.joinedAt.localeCompare(a.joinedAt)))
    .slice(0, limit || undefined);
  return (
    <>
      <PageHeader title={<>Customer list <span className="ml-1 align-middle text-[14px] font-semibold text-fg-muted tabular-nums">{all.length}</span></>} description="Everyone who shops on Stoa. Blocking a customer stops sign-in and checkout across all sellers." />
      <FilterPanel
        title="Filter customers"
        fields={[
          { key: "ordered", label: "Ordered on or after", type: "date" },
          { key: "joined", label: "Joined on or after", type: "date" },
          { key: "status", label: "Customer status", type: "select", allValue: "all", options: [{ value: "all", label: "All" }, { value: "active", label: "Active" }, { value: "blocked", label: "Blocked" }] },
          { key: "sortby", label: "Sort by", type: "select", allValue: "joined", options: SORTS.map(([value, label]) => ({ value, label })) },
          { key: "limit", label: "Show first", type: "select", allValue: "", options: [{ value: "", label: "All customers" }, ...[10, 25, 50, 100].map((n) => ({ value: String(n), label: `First ${n}` }))] },
        ]}
      />
      <CustomerTable rows={rows} total={all.length} />
    </>
  );
}
