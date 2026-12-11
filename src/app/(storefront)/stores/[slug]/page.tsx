import type { Metadata } from "next";
import Link from "next/link";
import { notFound } from "next/navigation";
import { Suspense } from "react";
import { BadgeCheck, Calendar, ChevronRight, MapPin, PackageCheck, SearchX, Star } from "lucide-react";
import { filterProducts, getStore, listCategories, listStores } from "@/features/catalog/api";
import { PRODUCTS } from "@/features/catalog/mock";
import { PAGE_SIZE, parseListingParams } from "@/features/catalog/listing";
import { ActiveFilterChips, ListingFilters, ListingPagination, ListingSortControls, ResetFiltersButton } from "@/features/catalog/components/ListingFilters";
import { QuerySearch } from "@/features/catalog/components/StoreFilters";
import { StoreActions } from "@/features/catalog/components/StoreActions";
import { ProductCard } from "@/components/commerce/ProductCard";
import { EmptyState } from "@/components/data/EmptyState";
import { Avatar } from "@/components/ui/Avatar";
import { Skeleton } from "@/components/ui/Skeleton";
import { kfmt, num } from "@/lib/format";

export async function generateStaticParams() {
  return (await listStores()).map((s) => ({ slug: s.slug }));
}

export async function generateMetadata({ params }: PageProps<"/stores/[slug]">): Promise<Metadata> {
  const store = await getStore((await params).slug);
  return { title: store?.name ?? "Store not found" };
}

export default function VendorStorePage({ params, searchParams }: PageProps<"/stores/[slug]">) {
  return (
    <main className="mx-auto flex max-w-page flex-col gap-6 px-[var(--gutter)] pt-6">
      <Suspense fallback={<Skeleton className="h-[420px] rounded-2xl" />}>
        <StoreView params={params} searchParams={searchParams} />
      </Suspense>
    </main>
  );
}

async function StoreView({ params, searchParams }: { params: Promise<{ slug: string }>; searchParams: Promise<Record<string, string | string[] | undefined>> }) {
  const [{ slug }, sp] = await Promise.all([params, searchParams]);
  const store = await getStore(slug);
  if (!store || store.status !== "Active") notFound();
  const query = parseListingParams(sp);
  const scope = filterProducts(PRODUCTS, { publicOnly: true, storeId: store.id });
  const results = filterProducts(scope, { ...query, sellers: [] });
  const pages = Math.max(1, Math.ceil(results.length / PAGE_SIZE));
  const page = Math.min(query.page, pages);
  const visible = results.slice((page - 1) * PAGE_SIZE, page * PAGE_SIZE);
  const brands = [...new Set(scope.map((p) => p.brand))].sort().map((v) => ({ value: v, count: scope.filter((p) => p.brand === v).length }));
  const kinds = [...new Set(scope.map((p) => p.kind))].sort();
  const categories = await listCategories();
  const catNames = store.categorySlugs.map((c) => categories.find((x) => x.slug === c)?.name).filter(Boolean);
  const filtered = results.length !== scope.length || Boolean(query.q);
  const filters = { kinds, brands, sellers: [], resultCount: results.length, hideSellers: true };

  return (
    <>
      <nav aria-label="Breadcrumb">
        <ol className="flex items-center gap-1.5 text-small text-fg-muted">
          <li><Link href="/" className="hover:text-fg">Home</Link></li>
          <li className="flex items-center gap-1.5"><ChevronRight className="size-3.5" aria-hidden /><Link href="/stores" className="hover:text-fg">All sellers</Link></li>
          <li className="flex items-center gap-1.5"><ChevronRight className="size-3.5" aria-hidden /><span aria-current="page" className="font-semibold text-fg">{store.name}</span></li>
        </ol>
      </nav>
      <section aria-label={`${store.name} store`} className="overflow-hidden rounded-2xl bg-surface shadow-xs">
        <div className="ph flex h-[180px] items-end p-6 md:h-[240px] md:p-8">
          <div className="max-w-[520px] rounded-xl bg-surface-glass p-4 backdrop-blur">
            <span className="text-caption font-semibold tracking-wide text-primary uppercase">{catNames.join(" · ")}</span>
            <h2 className="mt-1 text-h2 text-balance">{store.tagline}</h2>
          </div>
        </div>
        <div className="flex flex-col gap-4 p-5 md:flex-row md:items-end md:p-6">
          <Avatar name={store.name} label={store.initials} tint={store.tint} size={88} className="-mt-16 ring-4 ring-surface md:-mt-20" />
          <div className="flex min-w-0 flex-1 flex-col gap-2">
            <div className="flex flex-wrap items-center gap-2">
              <h1 className="text-h1">{store.name}</h1>
              <span className="flex items-center gap-1 rounded-full bg-primary-subtle px-2.5 py-1 text-[12px] font-semibold text-primary"><BadgeCheck className="size-3.5" aria-hidden />Verified seller</span>
            </div>
            <div className="flex flex-wrap items-center gap-x-3 gap-y-1 text-small text-fg-muted tabular-nums">
              <span className="flex items-center gap-1"><Star className="size-4 fill-current text-accent-500" aria-hidden /><b className="text-fg">{store.rating.toFixed(1)}</b></span>
              <span><b className="text-fg">{num(store.reviews)}</b> reviews</span>
              <span><b className="text-fg">{kfmt(store.ordersCount)}</b> orders</span>
            </div>
            <div className="flex flex-wrap gap-x-4 gap-y-1 text-[13px] text-fg-muted">
              <span className="flex items-center gap-1.5"><MapPin className="size-3.5" aria-hidden />{store.city}</span>
              <span className="flex items-center gap-1.5"><PackageCheck className="size-3.5" aria-hidden />Ships within 1 business day</span>
              <span className="flex items-center gap-1.5"><Calendar className="size-3.5" aria-hidden />On Stoa since {store.since}</span>
            </div>
          </div>
          <StoreActions storeId={store.id} storeName={store.name} />
        </div>
        <div className="flex flex-wrap items-center gap-3 px-5 pb-5 md:px-6">
          <span role="heading" aria-level={2} className="flex h-10 items-center gap-2 rounded-full bg-neutral-900 px-4 text-[14px] font-semibold text-fg-inverse">All products<span className="rounded-full bg-on-dark-20 px-1.5 text-[12px] tabular-nums">{scope.length}</span></span>
          <QuerySearch placeholder={`Search in ${store.name}`} label={`Search in ${store.name}`} className="h-10 min-w-[220px] flex-1 bg-surface-sunken shadow-none" />
          <ListingFilters mode="sheet" {...filters} />
          <ListingSortControls />
        </div>
      </section>
      <div className="flex gap-6">
        <ListingFilters mode="sidebar" {...filters} />
        <div className="flex min-w-0 flex-1 flex-col gap-4">
          <ActiveFilterChips />
          {visible.length ? (
            <ul className="grid grid-cols-2 gap-3 sm:gap-4 md:grid-cols-3 xl:grid-cols-4">
              {visible.map((p) => <li key={p.id}><ProductCard product={p} quickView /></li>)}
            </ul>
          ) : (
            <div className="rounded-xl bg-surface shadow-xs">
              <EmptyState
                icon={SearchX}
                title={filtered ? "No products match these filters" : `${store.name} hasn’t listed anything yet`}
                description={filtered ? "Try widening the price range, removing a brand, or searching this store for something broader." : "Follow the store to hear when new pieces drop, or browse similar sellers in the meantime."}
                action={filtered ? <ResetFiltersButton /> : <Link href="/stores" className="flex h-10 items-center rounded-full bg-primary px-4 text-[14px] font-semibold text-primary-fg">Browse stores</Link>}
              />
            </div>
          )}
          <ListingPagination page={page} pages={pages} />
        </div>
      </div>
    </>
  );
}

