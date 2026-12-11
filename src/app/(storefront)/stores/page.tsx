import type { Metadata } from "next";
import Link from "next/link";
import { Suspense } from "react";
import { ChevronRight, Store as StoreIcon } from "lucide-react";
import { listCategories, listStores } from "@/features/catalog/api";
import { StoreCard, StoreCardSkeleton } from "@/features/catalog/components/StoreCard";
import { ClearStoreFilters, QuerySearch, StoreChips, StoreFilters } from "@/features/catalog/components/StoreFilters";
import type { Store } from "@/features/catalog/types";
import { EmptyState } from "@/components/data/EmptyState";
import { Skeleton } from "@/components/ui/Skeleton";

export const metadata: Metadata = { title: "All stores" };

type SP = Record<string, string | string[] | undefined>;
const one = (v: SP[string]) => (Array.isArray(v) ? v[0] : v) ?? "";

function applyStoreQuery(stores: Store[], sp: SP): Store[] {
  const q = one(sp.q).trim().toLowerCase();
  const cat = one(sp.cat);
  const brands = one(sp.brand).split(",").filter(Boolean);
  const show = one(sp.show);
  const list = stores.filter((s) => {
    if (q && !`${s.name} ${s.city}`.toLowerCase().includes(q)) return false;
    if (cat && !s.categorySlugs.includes(cat)) return false;
    if (brands.length && !brands.some((b) => s.brands.includes(b))) return false;
    if (show === "open" && !s.isOpen) return false;
    if (show === "top" && s.rating < 4.8) return false;
    if (show === "new" && s.since < 2024) return false;
    return true;
  });
  const sort = one(sp.sort);
  const by: Record<string, (a: Store, b: Store) => number> = {
    rating: (a, b) => b.rating - a.rating,
    products: (a, b) => b.productCount - a.productCount,
    new: (a, b) => b.since - a.since,
    az: (a, b) => a.name.localeCompare(b.name),
  };
  return by[sort] ? [...list].sort(by[sort]) : list;
}

export default function StoresPage({ searchParams }: PageProps<"/stores">) {
  return (
    <main className="mx-auto flex max-w-page flex-col gap-6 px-[var(--gutter)] pt-6">
      <nav aria-label="Breadcrumb">
        <ol className="flex items-center gap-1.5 text-small text-fg-muted">
          <li><Link href="/" className="hover:text-fg">Home</Link></li>
          <li className="flex items-center gap-1.5"><ChevronRight className="size-3.5" aria-hidden /><span aria-current="page" className="font-semibold text-fg">All sellers</span></li>
        </ol>
      </nav>
      <section className="flex flex-col gap-5 rounded-2xl bg-surface p-6 shadow-xs md:flex-row md:items-end md:justify-between md:p-8">
        <div>
          <span className="text-caption font-semibold tracking-wide text-primary uppercase">Independent sellers</span>
          <h1 className="mt-1 text-display">All stores</h1>
          <p className="mt-2 max-w-[520px] text-body-lg text-pretty text-fg-muted">Find the shops you love — every one verified by Stoa, all in one cart.</p>
        </div>
        <Suspense fallback={<Skeleton className="h-12 w-full rounded-full md:w-[380px]" />}>
          <QuerySearch placeholder="Search stores by name or city" label="Search stores" className="w-full md:w-[380px]" />
        </Suspense>
      </section>
      <Suspense fallback={<StoresSkeleton />}>
        <StoreResults searchParams={searchParams} />
      </Suspense>
    </main>
  );
}

async function StoreResults({ searchParams }: { searchParams: Promise<SP> }) {
  const [sp, stores, categories] = await Promise.all([searchParams, listStores(), listCategories()]);
  const results = applyStoreQuery(stores, sp);
  const catNames = Object.fromEntries(categories.map((c) => [c.slug, c.name]));
  const catFacets = categories.map((c) => ({ slug: c.slug, name: c.name, count: stores.filter((s) => s.categorySlugs.includes(c.slug)).length })).filter((c) => c.count);
  const brandFacets = [...new Set(stores.flatMap((s) => s.brands))].sort().map((b) => ({ value: b, count: stores.filter((s) => s.brands.includes(b)).length }));
  const filtered = Boolean(one(sp.q) || one(sp.cat) || one(sp.brand) || one(sp.show));
  return (
    <div className="flex gap-6">
      <StoreFilters mode="sidebar" categories={catFacets} brands={brandFacets} resultCount={results.length} />
      <div className="flex min-w-0 flex-1 flex-col gap-4">
        <div className="flex items-center justify-between gap-3">
          <span className="text-small text-fg-muted tabular-nums" aria-live="polite">Showing {results.length} of {stores.length} stores</span>
          <StoreFilters mode="sheet" categories={catFacets} brands={brandFacets} resultCount={results.length} />
        </div>
        <StoreChips categoryNames={catNames} />
        {results.length ? (
          <ul className="grid gap-4 sm:grid-cols-2 xl:grid-cols-3">
            {results.map((s) => <li key={s.id}><StoreCard store={s} categoryLabel={s.categorySlugs.map((c) => catNames[c]).filter(Boolean).slice(0, 2).join(", ")} /></li>)}
          </ul>
        ) : (
          <div className="rounded-xl bg-surface shadow-xs">
            <EmptyState
              icon={StoreIcon}
              title={filtered ? "No stores match these filters" : "No stores here yet"}
              description={filtered ? "Try another category, clear a brand, or search by city instead of name." : "Sellers are onboarding every week. Check back soon — or open your own store on Stoa."}
              action={<>{filtered && <ClearStoreFilters className="h-10 rounded-full bg-primary px-4 text-[14px] font-semibold text-primary-fg">Clear all filters</ClearStoreFilters>}<Link href="/vendor/register" className="flex h-10 items-center rounded-full bg-surface-sunken px-4 text-[14px] font-semibold">Become a seller</Link></>}
            />
          </div>
        )}
      </div>
    </div>
  );
}

function StoresSkeleton() {
  return (
    <div aria-busy="true" aria-label="Loading stores" className="flex gap-6">
      <Skeleton className="hidden h-[560px] w-[280px] shrink-0 rounded-xl nav:block" />
      <div className="grid flex-1 gap-4 sm:grid-cols-2 xl:grid-cols-3">{Array.from({ length: 6 }, (_, i) => <StoreCardSkeleton key={i} />)}</div>
    </div>
  );
}
