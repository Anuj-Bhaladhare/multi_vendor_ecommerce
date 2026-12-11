import type { Metadata } from "next";
import Link from "next/link";
import { notFound } from "next/navigation";
import { Suspense } from "react";
import { BadgeCheck, Bot, Calendar, ChevronRight, Lock, PackageCheck, RotateCcw, Store, Truck } from "lucide-react";
import { getCategory, getProduct, getSimilarProducts, getStore, isPublic, listProducts } from "@/features/catalog/api";
import { STOREFRONT_PRODUCTS } from "@/features/catalog/mock";
import { PurchasePanel } from "@/features/catalog/components/PurchasePanel";
import { listProductReviews, ratingBreakdown } from "@/features/reviews/api";
import { ReviewList, ReviewSummary } from "@/features/reviews/components/ReviewList";
import { ProductCard } from "@/components/commerce/ProductCard";
import { SectionHeading } from "@/components/commerce/SectionHeading";
import { Avatar } from "@/components/ui/Avatar";
import { kfmt, price } from "@/lib/format";
import { Skeleton } from "@/components/ui/Skeleton";

export async function generateStaticParams() {
  return STOREFRONT_PRODUCTS.slice(0, 12).map((p) => ({ id: p.id }));
}

export async function generateMetadata({ params }: PageProps<"/product/[id]">): Promise<Metadata> {
  const p = await getProduct((await params).id);
  return p ? { title: p.name, description: `${p.name} from ${p.seller} on Stoa.` } : { title: "Product not found" };
}

export default function ProductPage({ params }: PageProps<"/product/[id]">) {
  return (
    <Suspense fallback={<ProductSkeleton />}>
      <ProductContent params={params} />
    </Suspense>
  );
}

async function ProductContent({ params }: { params: Promise<{ id: string }> }) {
  const { id } = await params;
  const p = await getProduct(id);
  if (!p || !isPublic(p)) notFound();
  const [store, category, reviews, similar, more] = await Promise.all([
    getStore(p.storeId),
    getCategory(p.categorySlug),
    listProductReviews(p.id),
    getSimilarProducts(p, 5),
    listProducts({ storeId: p.storeId }),
  ]);
  if (!store) notFound();

  return (
    <main className="mx-auto flex max-w-page flex-col gap-10 px-[var(--gutter)] pt-6">
      <nav aria-label="Breadcrumb">
        <ol className="flex flex-wrap items-center gap-1.5 text-small text-fg-muted">
          <li><Link href="/" className="hover:text-fg">Home</Link></li>
          {category && <li className="flex items-center gap-1.5"><ChevronRight className="size-3.5" aria-hidden /><Link href={`/category/${category.slug}`} className="hover:text-fg">{category.name}</Link></li>}
          <li className="flex items-center gap-1.5"><ChevronRight className="size-3.5" aria-hidden /><Link href={`/category/${p.categorySlug}?kind=${encodeURIComponent(p.kind)}`} className="hover:text-fg">{p.kind}</Link></li>
          <li className="flex min-w-0 items-center gap-1.5"><ChevronRight className="size-3.5" aria-hidden /><span aria-current="page" className="truncate font-semibold text-fg">{p.name}</span></li>
        </ol>
      </nav>

      <PurchasePanel product={p} store={{ name: store.name, slug: store.slug, initials: store.initials, tint: store.tint, city: store.city }} />

      <div className="grid gap-8 nav:grid-cols-[minmax(0,1fr)_360px]">
        <div className="flex flex-col gap-8">
          <section aria-labelledby="desc" className="rounded-xl bg-surface p-5 shadow-xs sm:p-8">
            <h2 id="desc" className="mb-3 text-h3">Detail description</h2>
            <p className="text-pretty text-fg-muted">{p.description}</p>
            <h3 className="mt-6 mb-3 text-h4">Specifications</h3>
            <dl className="grid gap-x-6 gap-y-3 sm:grid-cols-2">
              {[["Brand", p.brand], ["Category", `${category?.name ?? ""} · ${p.kind}`], ["SKU", p.sku], ["Sold by", p.seller], ...p.variants.map((v) => [v.name, v.values.join(", ")])].map(([k, v]) => (
                <div key={k} className="flex flex-col gap-0.5 rounded-md bg-surface-muted px-3.5 py-2.5"><dt className="text-[12px] text-fg-subtle">{k}</dt><dd className="text-[14px] font-medium">{v}</dd></div>
              ))}
            </dl>
          </section>
          <section id="reviews" aria-labelledby="reviews-title" className="scroll-mt-28 rounded-xl bg-surface p-5 shadow-xs sm:p-8">
            <h2 id="reviews-title" className="mb-5 text-h3">Reviews</h2>
            <ReviewSummary rating={p.rating} total={p.reviewCount} breakdown={ratingBreakdown(p.reviewCount, p.rating)} />
            <p className="mt-4 text-small text-fg-muted">Only buyers who received this item from {store.name} can leave a review.</p>
            <ReviewList reviews={reviews} seller={store.name} />
          </section>
        </div>
        <aside className="flex flex-col gap-5">
          <section aria-label="Shopping with Stoa" className="flex flex-col gap-3 rounded-xl bg-surface p-5 shadow-xs">
            {[[Truck, "Fast delivery", "Free over $50 · arrives in 2–3 days"], [Lock, "Secure payment", "Encrypted checkout powered by Stripe"], [RotateCcw, "30-day returns", "Handled by Stoa, not the seller"], [BadgeCheck, "100% authentic", "Brand-authorized seller, verified by Stoa"]].map(([Icon, t, b]) => {
              const I = Icon as typeof Truck;
              return (
                <div key={t as string} className="flex items-center gap-3">
                  <span className="flex size-10 shrink-0 items-center justify-center rounded-full bg-primary-subtle text-primary"><I className="size-[18px]" aria-hidden /></span>
                  <span><span className="block text-[14px] font-semibold">{t as string}</span><span className="text-[12.5px] text-fg-muted">{b as string}</span></span>
                </div>
              );
            })}
          </section>
          <section aria-label="Seller" className="flex flex-col gap-4 rounded-xl bg-surface p-5 shadow-xs">
            <span className="text-caption font-semibold tracking-[0.08em] text-fg-subtle uppercase">Sold &amp; shipped by</span>
            <div className="flex items-center gap-3">
              <Avatar name={store.name} label={store.initials} tint={store.tint} size={48} />
              <span><span className="flex items-center gap-1 text-[16px] font-semibold">{store.name}<BadgeCheck className="size-4 text-primary" aria-label="Verified seller" /></span><span className="text-[13px] text-fg-muted">{store.tagline} · {store.city}</span></span>
            </div>
            <div className="grid grid-cols-3 gap-2 text-center">
              {[[`★ ${store.rating.toFixed(1)}`, "Rating"], [kfmt(store.reviews), "Reviews"], [String(store.productCount), "Products"]].map(([v, l]) => (
                <div key={l} className="rounded-md bg-surface-muted py-2.5"><span className="block font-display text-[17px] font-semibold tabular-nums">{v}</span><span className="text-[12px] text-fg-muted">{l}</span></div>
              ))}
            </div>
            <span className="flex items-center gap-2 text-[13px] text-fg-muted"><PackageCheck className="size-4" aria-hidden />Ships within 1 business day</span>
            <span className="flex items-center gap-2 text-[13px] text-fg-muted"><Calendar className="size-4" aria-hidden />Selling on Stoa since {store.since}</span>
            <Link href={`/stores/${store.slug}`} className="flex h-11 items-center justify-center gap-2 rounded-full bg-primary-subtle text-[14px] font-semibold text-primary hover:bg-brand-100"><Store className="size-4" aria-hidden />Visit store</Link>
            <button type="button" disabled title="Stoa Assist isn’t connected yet" className="flex h-11 items-center justify-center gap-2 rounded-full bg-surface-sunken text-[14px] font-semibold disabled:opacity-60"><Bot className="size-4" aria-hidden />Ask Stoa Assist about this item</button>
          </section>
          <section aria-labelledby="more-store" className="flex flex-col gap-3 rounded-xl bg-surface p-5 shadow-xs">
            <div className="flex items-center justify-between"><h2 id="more-store" className="text-h4">More from {store.name}</h2><Link href={`/stores/${store.slug}`} className="text-[13px] font-semibold text-primary">View all</Link></div>
            <ul className="flex flex-col gap-2">
              {more.filter((x) => x.id !== p.id).slice(0, 5).map((x) => (
                <li key={x.id}>
                  <Link href={`/product/${x.id}`} className="flex items-center gap-3 rounded-md p-1.5 hover:bg-surface-muted">
                    <span aria-hidden className="ph size-14 shrink-0 rounded-sm" />
                    <span className="min-w-0 flex-1"><span className="block truncate text-[13.5px] font-medium">{x.name}</span><span className="text-[13px] font-semibold tabular-nums">{price(x.price)}</span></span>
                  </Link>
                </li>
              ))}
            </ul>
          </section>
        </aside>
      </div>

      <section id="similar" aria-label="Similar products" className="scroll-mt-28">
        <SectionHeading title="Similar products" description="From other sellers on Stoa" href={`/category/${p.categorySlug}`} />
        <ul className="grid grid-cols-2 gap-4 md:grid-cols-3 nav:grid-cols-5">
          {similar.map((s) => <li key={s.id}><ProductCard product={s} quickView /></li>)}
        </ul>
      </section>
    </main>
  );
}

function ProductSkeleton() {
  return (
    <div aria-busy="true" aria-label="Loading product" className="mx-auto grid max-w-page gap-8 px-[var(--gutter)] pt-6 nav:grid-cols-2">
      <Skeleton className="aspect-square rounded-xl" />
      <div className="flex flex-col gap-4">
        <Skeleton className="h-8 w-48 rounded-full" />
        <Skeleton className="h-12 w-full rounded-lg" />
        <Skeleton className="h-6 w-2/3 rounded-full" />
        <Skeleton className="h-10 w-40 rounded-full" />
        <Skeleton className="h-40 w-full rounded-lg" />
      </div>
    </div>
  );
}
