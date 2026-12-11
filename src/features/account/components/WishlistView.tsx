"use client";

import Link from "next/link";
import { useState } from "react";
import { ArrowUpDown, BadgeCheck, Bell, Check, Heart, ShoppingBag, Star, X } from "lucide-react";
import { addProductToCart } from "@/components/commerce/ProductCard";
import { ProductImage } from "@/components/commerce/ProductImage";
import { EmptyState } from "@/components/data/EmptyState";
import { Avatar, type AvatarTint } from "@/components/ui/Avatar";
import { Badge } from "@/components/ui/Badge";
import { Button, ButtonLink } from "@/components/ui/Button";
import { Select } from "@/components/ui/Field";
import { Skeleton } from "@/components/ui/Skeleton";
import { toast } from "@/components/ui/Toaster";
import { cart, useCart, useHydrated, useWishlist, wishlist } from "@/features/cart/store";
import type { Product } from "@/features/catalog/types";
import { discountLabel, money, num } from "@/lib/format";
import { cn, pluralize } from "@/lib/utils";

export interface WishSeller {
  slug: string;
  initials: string;
  tint: AvatarTint;
}

const SORTS = [["recent", "Recently saved"], ["low", "Price: low to high"], ["high", "Price: high to low"], ["seller", "Seller A–Z"]] as const;

export function WishlistView({ products, sellers }: { products: Product[]; sellers: Record<string, WishSeller> }) {
  const hydrated = useHydrated();
  const { ids } = useWishlist();
  const { lines } = useCart();
  const [sort, setSort] = useState<(typeof SORTS)[number][0]>("recent");
  const byId = new Map(products.map((p) => [p.id, p]));
  const saved = ids.map((id) => byId.get(id)).filter((p): p is Product => Boolean(p));
  const items = sort === "recent" ? [...saved].reverse() : [...saved].sort((a, b) => (sort === "low" ? a.price - b.price : sort === "high" ? b.price - a.price : a.seller.localeCompare(b.seller)));
  const inCart = (id: string) => lines.some((l) => l.productId === id && !l.savedForLater);
  const addable = saved.filter((p) => p.stock !== 0 && !inCart(p.id));

  return (
    <section aria-labelledby="wish-h" className="flex flex-col gap-4">
      <div className="flex flex-wrap items-end justify-between gap-3">
        <div><h1 id="wish-h" className="text-h2">Wishlist</h1><p className="text-small text-fg-muted tabular-nums">{hydrated ? `${pluralize(saved.length, "product")} from ${pluralize(new Set(saved.map((p) => p.storeId)).size, "seller")}` : "Loading…"}</p></div>
        {saved.length > 0 && (
          <div className="flex flex-wrap gap-2">
            <label className="flex items-center gap-2 rounded-full bg-surface pl-3.5 shadow-xs">
              <ArrowUpDown className="size-4 text-fg-subtle" aria-hidden /><span className="text-[13px] text-fg-muted">Sort by</span>
              <Select compact value={sort} onChange={(e) => setSort(e.target.value as typeof sort)} className="bg-transparent pl-1" aria-label="Sort by">{SORTS.map(([v, l]) => <option key={v} value={v}>{l}</option>)}</Select>
            </label>
            <Button onClick={() => { addable.forEach((p) => addProductToCart(p)); toast(`Added ${pluralize(addable.length, "item")} to cart`, { action: { label: "View cart", href: "/cart" } }); }} disabled={!addable.length}>
              <ShoppingBag className="size-4" aria-hidden />Add {addable.length} in stock to cart
            </Button>
          </div>
        )}
      </div>
      {!hydrated ? (
        <div aria-busy="true" aria-label="Loading wishlist" className="grid gap-4 sm:grid-cols-2">{[0, 1, 2, 3].map((i) => <Skeleton key={i} className="h-[180px] rounded-xl" />)}</div>
      ) : !items.length ? (
        <div className="rounded-xl bg-surface shadow-xs">
          <EmptyState icon={Heart} title="Your wishlist is empty" description="Tap the heart on any product, from any seller, to save it here. It’s kept on this device until sign-in is connected." action={<ButtonLink href="/">Discover products</ButtonLink>} />
        </div>
      ) : (
        <ul aria-label="Saved products" className="grid gap-4 sm:grid-cols-2">
          {items.map((p) => {
            const s = sellers[p.storeId];
            const oos = p.stock === 0;
            const added = inCart(p.id);
            return (
              <li key={p.id}>
                <article className="flex gap-4 rounded-xl bg-surface p-4 shadow-xs">
                  <Link href={`/product/${p.id}`} className="relative w-28 shrink-0 sm:w-32">
                    <ProductImage label={p.imgLabel} ratio="1/1" className="rounded-lg" />
                    {p.compareAt && <Badge tone="accent" className="absolute top-2 left-2">{discountLabel(p.price, p.compareAt)}</Badge>}
                  </Link>
                  <div className="flex min-w-0 flex-1 flex-col gap-1.5">
                    <div className="flex items-start gap-2">
                      <Link href={s ? `/stores/${s.slug}` : "#"} className="flex min-w-0 flex-1 items-center gap-1.5 text-[12.5px] text-fg-muted hover:text-fg">
                        <Avatar name={p.seller} label={s?.initials} tint={s?.tint} size={20} /><span className="truncate">Sold by <b className="text-fg">{p.seller}</b></span><BadgeCheck className="size-3.5 shrink-0 text-primary" aria-label="Verified seller" />
                      </Link>
                      <button type="button" onClick={() => { wishlist.toggle(p.id); toast("Removed from wishlist", { description: p.name, action: { label: "Undo", onClick: () => wishlist.toggle(p.id) } }); }} aria-label={`Remove ${p.name} from wishlist`} title="Remove from wishlist" className="flex size-8 shrink-0 items-center justify-center rounded-full text-fg-muted hover:bg-surface-sunken hover:text-fg"><X className="size-4" aria-hidden /></button>
                    </div>
                    <Link href={`/product/${p.id}`} className="line-clamp-2 text-[14.5px] font-semibold hover:text-primary">{p.name}</Link>
                    <span className="flex flex-wrap items-center gap-x-2 text-[12.5px] text-fg-muted tabular-nums">
                      <span>Brand: {p.brand}</span>
                      <span className="flex items-center gap-0.5"><Star className="size-3.5 fill-accent-500 text-accent-500" aria-hidden />{p.rating.toFixed(1)} ({num(p.reviewCount)})</span>
                      <span className={cn("font-semibold", oos ? "text-error-700" : p.stock !== null && p.stock <= 10 ? "text-warning-700" : "text-success-700")}>{oos ? "Out of stock" : p.stock !== null && p.stock <= 10 ? `Only ${p.stock} left` : "In stock"}</span>
                    </span>
                    <div className="mt-auto flex flex-wrap items-center justify-between gap-2 pt-1">
                      <span className="flex items-baseline gap-1.5"><b className="font-display text-price tabular-nums">{money(p.price)}</b>{p.compareAt && <s className="text-[12.5px] text-fg-subtle tabular-nums">{money(p.compareAt)}</s>}</span>
                      {oos ? (
                        <Button size="sm" variant="secondary" onClick={() => toast("Restock alerts aren’t connected yet", { description: "Check back on the product page.", tone: "error" })}><Bell className="size-4" aria-hidden />Notify me</Button>
                      ) : added ? (
                        <Button size="sm" variant="soft" onClick={() => cart.remove(p.id, p.variants.map((o) => o.values[0]).join(" · ") || "Standard")}><Check className="size-4" aria-hidden />In cart</Button>
                      ) : (
                        <Button size="sm" onClick={() => addProductToCart(p)}><ShoppingBag className="size-4" aria-hidden />Add to cart</Button>
                      )}
                    </div>
                  </div>
                </article>
              </li>
            );
          })}
        </ul>
      )}
    </section>
  );
}
