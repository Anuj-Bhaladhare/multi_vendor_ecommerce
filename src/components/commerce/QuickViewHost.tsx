"use client";

import Link from "next/link";
import { useEffect, useState } from "react";
import { useRouter } from "next/navigation";
import { ArrowRight, BadgeCheck, Heart, Minus, Plus, RotateCcw, ShieldCheck, ShoppingBag, Truck, Zap } from "lucide-react";
import type { Product } from "@/features/catalog/types";
import { useWishlist, wishlist } from "@/features/cart/store";
import { Dialog } from "@/components/ui/Dialog";
import { Avatar, type AvatarTint } from "@/components/ui/Avatar";
import { money, kfmt, price } from "@/lib/format";
import { cn } from "@/lib/utils";
import { addProductToCart } from "./ProductCard";
import { Price } from "./Price";
import { ProductImage } from "./ProductImage";
import { Rating } from "./Rating";
import { onQuickView } from "./product-events";

export interface StoreSummary {
  name: string;
  slug: string;
  initials: string;
  rating: number;
  productCount: number;
  tint: AvatarTint;
}

const VIEWS = ["front", "side", "detail", "in use"];

export function QuickViewHost({ stores }: { stores: Record<string, StoreSummary> }) {
  const [product, setProduct] = useState<Product | null>(null);
  const [img, setImg] = useState(0);
  const [qty, setQty] = useState(1);
  const { has } = useWishlist();
  const router = useRouter();

  useEffect(
    () =>
      onQuickView((p) => {
        setProduct(p);
        setImg(0);
        setQty(1);
      }),
    [],
  );

  const close = () => setProduct(null);
  const p = product;
  const store = p ? stores[p.storeId] : undefined;
  const wished = p ? has(p.id) : false;
  const maxQty = p?.stock ?? 99;

  return (
    <Dialog open={!!p} onClose={close} label={p ? `Quick view: ${p.name}` : "Quick view"} className="[--w:920px]">
      {p && (
        <div className="grid gap-6 p-4 sm:p-8 md:grid-cols-[minmax(0,1.05fr)_minmax(0,1fr)]">
          <div className="flex flex-col gap-3">
            <ProductImage label={`${p.imgLabel} · ${VIEWS[img]}`} ratio="1/1" className="rounded-lg">
              {p.compareAt && <span className="absolute top-3 left-3 rounded-full bg-accent-200 px-2.5 py-1 text-[12px] font-semibold text-accent-900">−{Math.round((1 - p.price / p.compareAt) * 100)}%</span>}
            </ProductImage>
            <div className="grid grid-cols-4 gap-2" role="group" aria-label="Product images">
              {VIEWS.map((v, i) => (
                <button key={v} type="button" onClick={() => setImg(i)} aria-label={`Show ${v} view`} aria-pressed={i === img} className={cn("ph aspect-square rounded-sm", i === img ? "shadow-[0_0_0_2px_var(--primary)]" : "opacity-70 hover:opacity-100")} />
              ))}
            </div>
          </div>
          <div className="flex min-w-0 flex-col gap-4">
            {store && (
              <div className="flex items-center gap-3 rounded-md bg-surface-muted p-3 pr-12 sm:pr-3">
                <Avatar name={store.name} label={store.initials} tint={store.tint} size={40} />
                <span className="min-w-0 flex-1">
                  <span className="flex items-center gap-1 truncate text-[14px] font-semibold">{store.name}<BadgeCheck className="size-[14px] text-primary" aria-label="Verified seller" /></span>
                  <span className="block text-[12.5px] text-fg-muted">★ {store.rating.toFixed(1)} seller rating · {store.productCount} products</span>
                </span>
                <Link href={`/stores/${store.slug}`} onClick={close} className="shrink-0 text-[13px] font-semibold text-primary hover:text-primary-hover">Visit store</Link>
              </div>
            )}
            <h2 className="text-h3 text-balance">{p.name}</h2>
            <div className="flex flex-wrap items-center gap-x-4 gap-y-1 text-[13px] text-fg-muted">
              <Rating value={p.rating} count={p.reviewCount} size="md" />
              <span><b className="text-fg tabular-nums">{kfmt(p.sold)}</b> orders</span>
              <span><b className="text-fg tabular-nums">{p.wishlisted + (wished ? 1 : 0)}</b> wishlisted</span>
              <span className={p.stock === 0 ? "font-semibold text-error-700" : "font-semibold text-success-700"}>{p.stock === 0 ? "Out of stock" : "In stock"}</span>
            </div>
            <div className="flex flex-wrap items-baseline gap-3">
              <Price cents={p.price} compareAt={p.compareAt} size="lg" />
              {p.compareAt && <span className="rounded-full bg-accent-50 px-2.5 py-1 text-[12px] font-semibold text-accent-700">You save {price(p.compareAt - p.price)}</span>}
            </div>
            <p className="text-small text-pretty text-fg-muted">{p.description}</p>
            <div className="flex flex-wrap items-end justify-between gap-3">
              <div className="flex flex-col gap-1.5">
                <span className="text-[13px] font-semibold">Quantity</span>
                <div className="flex h-11 items-center rounded-full bg-surface-sunken p-1">
                  <button type="button" onClick={() => setQty((q) => Math.max(1, q - 1))} aria-label="Decrease quantity" className="flex size-9 items-center justify-center rounded-full hover:bg-surface"><Minus className="size-4" aria-hidden /></button>
                  <span className="w-9 text-center font-semibold tabular-nums" aria-live="polite">{qty}</span>
                  <button type="button" onClick={() => setQty((q) => Math.min(maxQty, q + 1))} aria-label="Increase quantity" className="flex size-9 items-center justify-center rounded-full hover:bg-surface"><Plus className="size-4" aria-hidden /></button>
                </div>
              </div>
              <span className="flex flex-col items-end">
                <span className="text-[12px] text-fg-subtle">Total</span>
                <span className="font-display text-[22px] font-semibold tabular-nums">{money(p.price * qty)}</span>
              </span>
            </div>
            <div className="flex flex-wrap gap-2">
              <button type="button" disabled={p.stock === 0} onClick={() => { addProductToCart(p, qty); close(); router.push("/cart"); }} className="flex h-11 flex-1 items-center justify-center gap-2 rounded-full bg-neutral-900 px-5 text-[14px] font-semibold text-fg-inverse hover:bg-neutral-800 disabled:opacity-40">
                <Zap className="size-4" aria-hidden />Buy now
              </button>
              <button type="button" disabled={p.stock === 0} onClick={() => { addProductToCart(p, qty); close(); }} className="flex h-11 flex-1 items-center justify-center gap-2 rounded-full bg-primary px-5 text-[14px] font-semibold text-primary-fg hover:bg-primary-hover disabled:opacity-40">
                <ShoppingBag className="size-4" aria-hidden />Add to cart
              </button>
              <button type="button" onClick={() => wishlist.toggle(p.id)} aria-pressed={wished} aria-label={wished ? "Remove from wishlist" : "Add to wishlist"} className="flex size-11 items-center justify-center rounded-full bg-surface-sunken hover:bg-neutral-150">
                <Heart className={cn("size-[18px]", wished && "fill-error-500 text-error-500")} aria-hidden />
              </button>
            </div>
            <ul className="flex flex-col gap-2 rounded-md bg-surface-muted p-3 text-[13px]">
              {[[Truck, "Free delivery", "on orders over $50 from participating sellers"], [RotateCcw, "30-day returns", "handled by Stoa, not the seller"], [ShieldCheck, "Buyer protection", "on every order"]].map(([Icon, t, b]) => {
                const I = Icon as typeof Truck;
                return (
                  <li key={t as string} className="flex items-center gap-2.5">
                    <I className="size-4 shrink-0 text-primary" aria-hidden />
                    <span><b className="font-semibold">{t as string}</b> <span className="text-fg-muted">{b as string}</span></span>
                  </li>
                );
              })}
            </ul>
            <Link href={`/product/${p.id}`} onClick={close} className="inline-flex items-center gap-1.5 text-[14px] font-semibold text-primary hover:text-primary-hover">
              View full product details<ArrowRight className="size-4" aria-hidden />
            </Link>
          </div>
        </div>
      )}
    </Dialog>
  );
}
