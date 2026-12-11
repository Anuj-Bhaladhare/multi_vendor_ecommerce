import type { Metadata } from "next";
import Link from "next/link";
import { notFound } from "next/navigation";
import { Suspense } from "react";
import { ChevronRight, SearchX } from "lucide-react";
import { filterProducts, getCategory, listCategories, listStores } from "@/features/catalog/api";
import { PRODUCTS } from "@/features/catalog/mock";
import { PAGE_SIZE, parseListingParams } from "@/features/catalog/listing";
import { ActiveFilterChips, ListingFilters, ListingPagination, ListingSortControls, ResetFiltersButton } from "@/features/catalog/components/ListingFilters";
import { ProductCard, ProductCardSkeleton } from "@/components/commerce/ProductCard";
import { EmptyState } from "@/components/data/EmptyState";
import { Skeleton } from "@/components/ui/Skeleton";
import { num } from "@/lib/format";

export async function generateStaticParams() {
  const cats = await listCategories();
  return [{ slug: "all" }, ...cats.map((c) => ({ slug: c.slug }))];
}

export async function generateMetadata({ params }: PageProps<"/category/[slug]">): Promise<Metadata> {
  const { slug } = await params;
  const c = slug === "all" ? null : await getCategory(slug);
  return { title: c?.name ?? "All products" };
}

export default function CategoryPage({ params, searchParams }: PageProps<"/category/[slug]">) {
  return (
    <main className="mx-auto flex max-w-page flex-col gap-6 px-[var(--gutter)] pt-6">
      <Suspense fallback={<ListingSkeleton />}>
        <Listing params={params} searchParams={searchParams} />
      </Suspense>
    </main>
  );
}

async function Listing({ params, searchParams }: { params: Promise<{ slug: string }>; searchParams: Promise<Record<string, string | string[] | undefined>> }) {
  const [{ slug }, sp] = await Promise.all([params, searchParams]);
  const category = slug === "all" ? null : await getCategory(slug);
  if (slug !== "all" && !category) notFound();
  const query = parseListingParams(sp);
  const scope = filterProducts(PRODUCTS, { publicOnly: true, category: category?.slug });
  const results = filterProducts(scope, query);
  const stores = await listStores();
  const pages = Math.max(1, Math.ceil(results.length / PAGE_SIZE));
  const page = Math.min(query.page, pages);
  const visible = results.slice((page - 1) * PAGE_SIZE, page * PAGE_SIZE);
  const count = (key: "brand" | "seller", v: string) => scope.filter((p) => (key === "brand" ? p.brand : p.seller) === v).length;
  const brands = [...new Set(scope.map((p) => p.brand))].sort().map((v) => ({ value: v, count: count("brand", v) }));
  const sellers = [...new Set(scope.map((p) => p.seller))]
    .map((v) => { const s = stores.find((x) => x.name === v); return { value: v, count: count("seller", v), initials: s?.initials ?? v.slice(0, 2), rating: s?.rating ?? 4.7, tint: s?.tint ?? ("neutral" as const) }; })
    .sort((a, b) => b.count - a.count);
  const kinds = category?.types ?? [...new Set(scope.map((p) => p.kind))].sort();
  const title = query.q && !category ? `Results for “${query.q}”` : (category?.name ?? "All products");
  const nSellers = new Set(results.map((p) => p.storeId)).size;

  return (
    <>
      <section className="flex flex-col gap-4">
        <nav aria-label="Breadcrumb">
          <ol className="flex items-center gap-1.5 text-small text-fg-muted">
            <li><Link href="/" className="hover:text-fg">Home</Link></li>
            <li className="flex items-center gap-1.5"><ChevronRight className="size-3.5" aria-hidden /><Link href={`/category/${slug}`} className={query.kind ? "hover:text-fg" : "font-semibold text-fg"} aria-current={query.kind ? undefined : "page"}>{category?.name ?? "All products"}</Link></li>
            {query.kind && <li className="flex items-center gap-1.5"><ChevronRight className="size-3.5" aria-hidden /><span aria-current="page" className="font-semibold text-fg">{query.kind}</span></li>}
          </ol>
        </nav>
        <div className="flex flex-wrap items-end justify-between gap-4">
          <div>
            <h1 className="text-h1">{query.kind ? `${category?.name ?? ""} · ${query.kind}` : title}</h1>
            <p className="mt-1 text-fg-muted tabular-nums">{num(results.length)} products from {nSellers} seller{nSellers === 1 ? "" : "s"}</p>
          </div>
          <div className="flex flex-wrap items-center gap-2">
            <ListingFilters mode="sheet" kinds={kinds} brands={brands} sellers={sellers} resultCount={results.length} />
            <ListingSortControls />
          </div>
        </div>
      </section>
      <div className="flex gap-6">
        <ListingFilters mode="sidebar" kinds={kinds} brands={brands} sellers={sellers} resultCount={results.length} />
        <div className="flex min-w-0 flex-1 flex-col gap-4">
          <ActiveFilterChips />
          {visible.length ? (
            <ul className="grid grid-cols-2 gap-3 sm:gap-4 md:grid-cols-3 xl:grid-cols-4">
              {visible.map((p) => <li key={p.id}><ProductCard product={p} quickView /></li>)}
            </ul>
          ) : (
            <div className="rounded-xl bg-surface shadow-xs">
              <EmptyState icon={SearchX} title="No products match these filters" description="Try removing a filter or widening the price range — new products from independent sellers land every day." action={<><ResetFiltersButton /><Link href="/" className="flex h-10 items-center rounded-full bg-surface-sunken px-4 text-[14px] font-semibold">Back to home</Link></>} />
            </div>
          )}
          <ListingPagination page={page} pages={pages} />
        </div>
      </div>
    </>
  );
}

function ListingSkeleton() {
  return (
    <div aria-busy="true" aria-label="Loading products" className="flex flex-col gap-6">
      <Skeleton className="h-12 w-80 rounded-full" />
      <div className="flex gap-6">
        <Skeleton className="hidden h-[560px] w-[280px] shrink-0 rounded-xl nav:block" />
        <div className="grid flex-1 grid-cols-2 gap-4 md:grid-cols-3 xl:grid-cols-4">
          {Array.from({ length: 8 }, (_, i) => <ProductCardSkeleton key={i} />)}
        </div>
      </div>
    </div>
  );
}
