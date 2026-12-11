import { Suspense } from "react";
import { PageHeader } from "@/components/data/PageHeader";
import { TableSkeleton } from "@/components/data/TableSkeleton";
import { requireAdmin } from "@/features/auth/session";
import { listStores } from "@/features/catalog/api";
import { str } from "@/features/reports/filters";
import { listAllReviews } from "@/features/reviews/api";
import { AdminReviewTable } from "@/features/reviews/components/AdminReviewTable";

export const metadata = { title: "Customer reviews · Admin" };

export default function AdminReviewsPage({ searchParams }: PageProps<"/admin/reviews">) {
  return (
    <Suspense fallback={<TableSkeleton withFilters />}>
      <Reviews searchParams={searchParams} />
    </Suspense>
  );
}

async function Reviews({ searchParams }: { searchParams: PageProps<"/admin/reviews">["searchParams"] }) {
  const [, sp] = await Promise.all([requireAdmin(), searchParams]);
  const [all, stores] = await Promise.all([listAllReviews(), listStores({ includeInactive: true })]);
  const seller = str(sp, "seller");
  const rating = str(sp, "rating");
  const vis = str(sp, "visibility");
  const rows = all.filter((r) =>
    (!seller || r.storeId === seller) &&
    (!rating || (rating === "low" ? r.rating <= 2 : r.rating === Number(rating))) &&
    (!vis || (vis === "visible" ? r.status === "Published" : vis === "hidden" ? r.status !== "Published" : !!r.reportedAt)));
  const withReviews = new Set(all.map((r) => r.storeId));
  return (
    <>
      <PageHeader title={<>Customer reviews <span className="ml-1 align-middle text-[14px] font-semibold text-fg-muted tabular-nums">{all.length}</span></>} description="Product reviews from every seller’s storefront. Hide reviews that break policy; sellers can reply from their hub." />
      <AdminReviewTable rows={rows} total={all.length} sellers={stores.filter((s) => withReviews.has(s.id)).map((s) => [s.id, s.name])} />
    </>
  );
}
