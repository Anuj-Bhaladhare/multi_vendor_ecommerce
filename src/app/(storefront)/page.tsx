import Link from "next/link";
import { ArrowRight, ArrowUpRight, BadgeCheck, CircleQuestionMark, Headphones, Info, Newspaper, RotateCcw, ShieldCheck, Star, Truck, Zap } from "lucide-react";
import { getHomeData, listCategories } from "@/features/catalog/api";
import { Countdown } from "@/features/catalog/components/Countdown";
import { DealOfDay } from "@/features/catalog/components/DealOfDay";
import { HeroSlider } from "@/features/catalog/components/HeroSlider";
import { ProductCarousel } from "@/features/catalog/components/ProductCarousel";
import { RankedTabs } from "@/features/catalog/components/RankedTabs";
import { CATEGORY_TINTS, CategoryIcon } from "@/components/commerce/CategoryIcon";
import { ProductCard } from "@/components/commerce/ProductCard";
import { SectionHeading } from "@/components/commerce/SectionHeading";
import { MegaMenuPanel } from "@/components/shell/MegaMenu";
import { Avatar } from "@/components/ui/Avatar";
import { EmptyState } from "@/components/data/EmptyState";
import { kfmt } from "@/lib/format";
import { cn } from "@/lib/utils";

const TRUST = [
  [Truck, "Fast, tracked delivery", "Free over $50 · most orders in 2–4 days"],
  [ShieldCheck, "Secure checkout", "One payment, split safely across sellers"],
  [RotateCcw, "30-day returns", "Return any item through Stoa, not the seller"],
  [BadgeCheck, "Verified sellers", "Every store is ID-checked and rated"],
] as const;
const INFO = [
  [Info, "About us", "Our story & mission"],
  [Headphones, "Contact us", "We reply within 2 hours"],
  [CircleQuestionMark, "FAQ", "Orders, returns, payments"],
  [Newspaper, "Journal", "Seller stories & guides"],
] as const;

export default async function HomePage() {
  const [home, categories] = await Promise.all([getHomeData(), listCategories()]);
  const sellers = home.topSellers.slice(0, 3).map((s) => ({ name: s.name, slug: s.slug, initials: s.initials, rating: s.rating, tint: s.tint }));

  return (
    <div className="mx-auto flex max-w-page flex-col gap-[var(--section-gap)] px-[var(--gutter)] pt-6">
      {/* Hero: mega-nav + slider */}
      <div className="grid gap-5 nav:grid-cols-[272px_minmax(0,1fr)]">
        <aside aria-label="Shop by category" className="hidden rounded-xl bg-surface shadow-xs nav:block">
          <MegaMenuPanel categories={categories} sellers={sellers} />
        </aside>
        <HeroSlider />
      </div>

      {/* Flash deal */}
      <section aria-labelledby="flash-title" className="grid gap-5 rounded-xl bg-neutral-950 p-3 text-fg-inverse sm:p-6 nav:grid-cols-[300px_minmax(0,1fr)]">
        <div className="flex flex-col gap-5 p-3">
          <div className="flex flex-col gap-2">
            <span className="flex items-center gap-1.5 text-caption font-semibold tracking-[0.1em] text-accent-500 uppercase"><Zap className="size-3.5" aria-hidden />Flash deal</span>
            <h2 id="flash-title" className="text-h2">Up to 40% off, today only</h2>
            <p className="text-small text-pretty text-on-dark-70">Limited stock from five top‑rated sellers. Prices return at midnight.</p>
          </div>
          <div className="flex flex-col gap-2">
            <span className="text-caption font-semibold tracking-[0.1em] text-on-dark-70 uppercase">Ends in</span>
            <Countdown tone="dark" label="Flash deal ends in" />
          </div>
          <Link href="/category/all?quick=sale" className="inline-flex items-center gap-1.5 text-[14px] font-semibold text-brand-200 hover:text-fg-inverse">See all flash deals<ArrowRight className="size-4" aria-hidden /></Link>
        </div>
        {home.flash.length ? (
          <ul className="grid auto-cols-[calc((100%-16px)/2.2)] grid-flow-col gap-4 overflow-x-auto text-fg scrollbar-none md:auto-cols-auto md:grid-flow-row md:grid-cols-3 nav:grid-cols-5">
            {home.flash.map(({ product, claimed }) => <li key={product.id}><ProductCard product={product} claimed={claimed} /></li>)}
          </ul>
        ) : (
          <EmptyState icon={Zap} title="No live flash deals right now" description="The next drop starts at 6:00 PM. Turn on alerts and we’ll tell you when it goes live." className="text-fg-inverse" />
        )}
      </section>

      {/* Featured products */}
      <section aria-labelledby="featured">
        <SectionHeading eyebrow="Editor’s picks" title="Featured products" href="/category/all" />
        <ProductCarousel products={home.featured} label="Featured products" />
      </section>

      {/* Categories */}
      <section>
        <SectionHeading eyebrow="Browse" title="Shop by category" href="/category/all" />
        <ul className="grid grid-cols-2 gap-3 sm:grid-cols-4">
          {categories.slice(0, 8).map((c, i) => (
            <li key={c.slug}>
              <Link href={`/category/${c.slug}`} className="flex items-center gap-3 rounded-lg bg-surface p-4 shadow-xs transition-[box-shadow,transform] hover:-translate-y-0.5 hover:shadow-md">
                <span className={cn("flex size-11 shrink-0 items-center justify-center rounded-full", CATEGORY_TINTS[i % 5])}><CategoryIcon icon={c.icon} className="size-5" /></span>
                <span className="min-w-0"><span className="block truncate text-[14.5px] font-semibold">{c.name}</span><span className="text-[12.5px] text-fg-muted tabular-nums">{c.countLabel} items</span></span>
              </Link>
            </li>
          ))}
        </ul>
      </section>

      {/* Featured deals */}
      <section className="rounded-xl bg-surface p-4 shadow-xs sm:p-8">
        <SectionHeading eyebrow="Handpicked weekly" title="Featured deals" description="Our merch team’s favorite markdowns from verified sellers." href="/category/all?quick=sale" />
        <div className="grid gap-3 md:grid-cols-2">
          {home.featuredDeals.map((p) => <ProductCard key={p.id} product={p} variant="row" />)}
        </div>
      </section>

      {/* Seller spotlight */}
      <section className="grid overflow-hidden rounded-xl bg-brand-900 text-fg-inverse md:grid-cols-[1.1fr_1fr]">
        <div className="flex flex-col justify-center gap-4 p-8 sm:p-12">
          <span className="text-caption font-semibold tracking-[0.1em] text-brand-200 uppercase">Northwind Audio · Seller spotlight</span>
          <h2 className="text-h1">Hear every detail.</h2>
          <p className="max-w-[440px] text-pretty text-on-dark-70">Sony WH‑1000XM5 with industry-leading noise cancelling — now $348, shipped free by a Stoa-verified audio specialist.</p>
          <Link href="/product/sony-wh-1000xm5-wireless-headphones" className="inline-flex h-12 items-center gap-2 self-start rounded-full bg-neutral-0 px-6 text-[15px] font-semibold text-brand-900 hover:bg-neutral-100">Shop now<ArrowRight className="size-4" aria-hidden /></Link>
        </div>
        <div className="relative m-6 min-h-[220px] rounded-lg bg-[repeating-linear-gradient(135deg,var(--on-dark-10)_0_12px,var(--on-dark-6)_12px_24px)]">
          <span className="absolute bottom-3 left-3 font-mono text-[11px] text-on-dark-70">lifestyle shot · over-ear headphones</span>
        </div>
      </section>

      {/* Top sellers */}
      <section>
        <SectionHeading eyebrow="Independent stores" title="Top sellers" href="/stores" linkLabel="All sellers" />
        <ul className="grid gap-4 sm:grid-cols-2 nav:grid-cols-4">
          {home.topSellers.map((s) => (
            <li key={s.id}>
              <article className="flex h-full flex-col overflow-hidden rounded-lg bg-surface shadow-xs">
                <div className="ph h-24"><span className="sr-only">Store banner</span></div>
                <div className="-mt-7 flex flex-1 flex-col gap-3 p-4">
                  <Avatar name={s.name} label={s.initials} tint={s.tint} size={56} className="shadow-[0_0_0_4px_var(--surface)]" />
                  <div>
                    <h3 className="flex items-center gap-1 text-[16px] font-semibold">{s.name}<BadgeCheck className="size-4 text-primary" aria-label="Verified seller" /></h3>
                    <p className="text-[13px] text-fg-muted">{s.tagline} · {s.city}</p>
                  </div>
                  <div className="flex items-center gap-4 text-[13px] text-fg-muted">
                    <span className="flex items-center gap-1"><Star className="size-3.5 fill-accent-500 text-accent-500" aria-hidden /><b className="text-fg">{s.rating.toFixed(1)}</b>({kfmt(s.reviews)})</span>
                    <span className="tabular-nums">{s.productCount} products</span>
                  </div>
                  <Link href={`/stores/${s.slug}`} className="mt-auto flex h-10 items-center justify-center rounded-full bg-primary-subtle text-[14px] font-semibold text-primary hover:bg-brand-100">Visit store</Link>
                </div>
              </article>
            </li>
          ))}
        </ul>
      </section>

      {/* Deal of the day + Latest */}
      <section className="grid gap-6 nav:grid-cols-[360px_minmax(0,1fr)]">
        <DealOfDay product={home.dealOfDay} />
        <div>
          <SectionHeading eyebrow="Just listed" title="Latest products" href="/category/all?sort=new" />
          <ul className="grid grid-cols-[repeat(auto-fill,minmax(150px,1fr))] gap-4 sm:grid-cols-[repeat(auto-fill,minmax(190px,1fr))]">
            {home.latest.map((p) => <li key={p.id}><ProductCard product={p} quickView /></li>)}
          </ul>
        </div>
      </section>

      {/* New arrivals */}
      <section>
        <SectionHeading eyebrow="This week" title="New arrivals" href="/category/all?sort=new" />
        <div className="grid gap-3 md:grid-cols-2">
          {home.arrivals.map((p) => <ProductCard key={p.id} product={p} variant="row" />)}
        </div>
      </section>

      {/* Best selling / Top rated */}
      <section className="rounded-xl bg-surface p-4 shadow-xs sm:p-8">
        <RankedTabs best={home.best} top={home.top} />
      </section>

      {/* Twin banners */}
      <section className="grid gap-5 md:grid-cols-2">
        {[
          { eyebrow: "Audio week", title: "Elevate your listening", cta: "Explore audio", href: "/category/electronics?q=headphones", img: "product shot · earbuds", cls: "bg-info-50 text-info-700" },
          { eyebrow: "Little Sprout", title: "Cozy comfort for little ones", cta: "Shop baby essentials", href: "/stores/little-sprout", img: "product shot · plush toy", cls: "bg-accent-100 text-accent-900" },
        ].map((b) => (
          <div key={b.title} className={cn("grid grid-cols-[1.2fr_1fr] overflow-hidden rounded-xl", b.cls)}>
            <div className="flex flex-col justify-center gap-3 p-6 sm:p-8">
              <span className="text-caption font-semibold tracking-[0.1em] uppercase">{b.eyebrow}</span>
              <h3 className="text-h3 text-fg">{b.title}</h3>
              <Link href={b.href} className="self-start rounded-full bg-neutral-900 px-4 py-2.5 text-[13.5px] font-semibold text-fg-inverse hover:bg-neutral-800">{b.cta}</Link>
            </div>
            <div className="ph relative m-4 rounded-lg"><span className="absolute bottom-2 left-2 font-mono text-[10.5px] text-fg-subtle">{b.img}</span></div>
          </div>
        ))}
      </section>

      {/* Brands */}
      <section>
        <SectionHeading eyebrow="Authorized resellers" title="Brands" href="/category/all" linkLabel="All brands" />
        <ul className="grid grid-cols-2 gap-3 sm:grid-cols-4 nav:grid-cols-8">
          {home.brands.map((b) => (
            <li key={b}><Link href={`/category/all?q=${encodeURIComponent(b)}`} className="flex h-20 items-center justify-center rounded-lg bg-surface font-display text-[17px] font-semibold text-fg-muted shadow-xs hover:text-fg hover:shadow-md">{b}</Link></li>
          ))}
        </ul>
      </section>

      {/* Category rails */}
      {home.rails.map((r) => (
        <section key={r.title}>
          <SectionHeading eyebrow={r.sub} title={r.title} href={`/category/${r.slug}`} />
          <ul className="grid auto-cols-[calc((100%-16px)/2.2)] grid-flow-col gap-4 overflow-x-auto pb-2 scrollbar-none md:auto-cols-auto md:grid-flow-row md:grid-cols-3 nav:grid-cols-6">
            {r.items.map((p) => <li key={p.id}><ProductCard product={p} quickView /></li>)}
          </ul>
        </section>
      ))}

      {/* Trust + info */}
      <section className="flex flex-col gap-4">
        <ul className="grid gap-3 rounded-xl bg-surface p-5 shadow-xs sm:grid-cols-2 nav:grid-cols-4">
          {TRUST.map(([Icon, title, body]) => (
            <li key={title} className="flex items-center gap-3 p-2">
              <span className="flex size-11 shrink-0 items-center justify-center rounded-full bg-primary-subtle text-primary"><Icon className="size-5" aria-hidden /></span>
              <span><span className="block text-[14.5px] font-semibold">{title}</span><span className="text-[13px] text-pretty text-fg-muted">{body}</span></span>
            </li>
          ))}
        </ul>
        <ul className="grid gap-3 sm:grid-cols-2 nav:grid-cols-4">
          {INFO.map(([Icon, title, body]) => (
            <li key={title}>
              <span className="flex items-center gap-3 rounded-lg bg-surface p-4 shadow-xs">
                <Icon className="size-5 shrink-0 text-fg-muted" aria-hidden />
                <span className="min-w-0 flex-1"><span className="block text-[14px] font-semibold">{title}</span><span className="text-[12.5px] text-fg-muted">{body}</span></span>
                <ArrowUpRight className="size-4 text-fg-subtle" aria-hidden />
              </span>
            </li>
          ))}
        </ul>
      </section>
    </div>
  );
}
