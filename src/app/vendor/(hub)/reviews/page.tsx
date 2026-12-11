import { Suspense } from "react";
import { Star, Store } from "lucide-react";
import { PageHeader } from "@/components/data/PageHeader";
import { TableSkeleton } from "@/components/data/TableSkeleton";
import { requireApprovedVendor } from "@/features/auth/session";
import { getStore } from "@/features/catalog/api";
import { listStoreReviews } from "@/features/reviews/api";
import { VendorReviewTable } from "@/features/reviews/components/VendorReviewTable";

export const metadata = { title: "Product reviews · Seller hub" };

export default function VendorReviewsPage({ searchParams }: PageProps<"/vendor/reviews">) {
  return (
    <Suspense fallback={<TableSkeleton withFilters />}>
      <Reviews searchParams={searchParams} />
    </Suspense>
  );
}

async function Reviews({ searchParams }: { searchParams: PageProps<"/vendor/reviews">["searchParams"] }) {
  const [viewer, sp] = await Promise.all([requireApprovedVendor(), searchParams]);
  const [store, all] = await Promise.all([getStore(viewer.storeId), listStoreReviews(viewer.storeId)]);
  const rating = typeof sp.rating === "string" ? sp.rating : "all";
  const reply = typeof sp.reply === "string" ? sp.reply : "all";
  const rows = all.filter((r) =>
    (rating === "all" || (rating === "low" ? r.rating <= 2 : r.rating === Number(rating))) &&
    (reply === "all" || (reply === "replied" ? !!r.reply : !r.reply)));
  const avg = all.length ? all.reduce((a, r) => a + r.rating, 0) / all.length : 0;
  const needReply = all.filter((r) => !r.reply).length;
  return (
    <>
      <PageHeader
        title={<>Product reviews <span className="ml-1 align-middle text-[14px] font-semibold text-fg-muted tabular-nums">{all.length}</span></>}
        description={<span className="inline-flex flex-wrap items-center gap-1.5">What customers say about your products.<span className="inline-flex items-center gap-1 font-semibold text-fg"><Store className="size-4" aria-hidden />{store?.name}</span></span>}
        actions={all.length ? <span className="inline-flex h-10 items-center gap-1.5 rounded-full bg-surface px-4 text-[13.5px] shadow-xs"><Star className="size-4 fill-current text-accent-500" aria-hidden /><b className="tabular-nums">{avg.toFixed(1)}</b> average · <b className="tabular-nums">{needReply}</b> need a reply</span> : undefined}
      />
      <VendorReviewTable rows={rows} total={all.length} storeName={store?.name ?? "your store"} />
    </>
  );
}
