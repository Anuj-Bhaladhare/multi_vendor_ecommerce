"use client";

import Link from "next/link";
import { useState } from "react";
import { useRouter } from "next/navigation";
import { BadgeCheck, BellRing, ChevronLeft, ChevronRight, Flame, Heart, Lock, Minus, Plus, Share2, ShoppingBag, Truck, Zap, Check } from "lucide-react";
import type { Product, Store } from "@/features/catalog/types";
import { useWishlist, wishlist } from "@/features/cart/store";
import { addProductToCart } from "@/components/commerce/ProductCard";
import { ProductImage } from "@/components/commerce/ProductImage";
import { Stars } from "@/components/commerce/Rating";
import { Avatar } from "@/components/ui/Avatar";
import { toast } from "@/components/ui/Toaster";
import { discountLabel, kfmt, money, num } from "@/lib/format";
import { LOW_STOCK_MAX } from "@/lib/status";
import { cn } from "@/lib/utils";

const VIEWS = ["Front", "Side", "Detail", "In use"];

export function PurchasePanel({ product: p, store }: { product: Product; store: Pick<Store, "name" | "slug" | "initials" | "tint" | "city"> }) {
  const [img, setImg] = useState(0);
  const [qty, setQty] = useState(1);
  const [copied, setCopied] = useState(false);
  const [choice, setChoice] = useState<Record<string, string>>(() => Object.fromEntries(p.variants.map((v) => [v.name, v.values[0]])));
  const { has } = useWishlist();
  const router = useRouter();
  const wished = has(p.id);
  const inStock = p.stock !== 0;
  const max = p.stock ?? 99;
  const variant = p.variants.map((v) => choice[v.name]).join(" · ") || "Standard";

  const share = async () => {
    try {
      await navigator.clipboard.writeText(window.location.href);
      setCopied(true);
      window.setTimeout(() => setCopied(false), 1600);
    } catch {
      toast("Couldn’t copy the link", { tone: "error" });
    }
  };

  return (
    <div className="grid gap-8 nav:grid-cols-[minmax(0,1.1fr)_minmax(0,1fr)]">
      <div className="flex flex-col gap-3">
        <ProductImage label={`${p.imgLabel} · ${VIEWS[img].toLowerCase()}`} ratio="1/1" className="rounded-xl" priority>
          {p.compareAt && <span className="absolute top-4 left-4 rounded-full bg-accent-200 px-3 py-1 text-[13px] font-semibold text-accent-900">{discountLabel(p.price, p.compareAt)}</span>}
          <div className="absolute top-3 right-3 flex flex-col gap-2">
            <button type="button" onClick={() => wishlist.toggle(p.id)} aria-pressed={wished} aria-label={wished ? "Remove from wishlist" : "Add to wishlist"} className="flex size-11 items-center justify-center rounded-full bg-surface-glass shadow-xs backdrop-blur-sm"><Heart className={cn("size-[18px]", wished && "fill-error-500 text-error-500")} aria-hidden /></button>
            <button type="button" onClick={share} aria-label="Copy product link" title={copied ? "Link copied" : "Copy link"} className="flex size-11 items-center justify-center rounded-full bg-surface-glass shadow-xs backdrop-blur-sm">{copied ? <Check className="size-[18px] text-success-700" aria-hidden /> : <Share2 className="size-[18px]" aria-hidden />}</button>
          </div>
          <div className="absolute bottom-4 left-1/2 flex -translate-x-1/2 items-center gap-2 rounded-full bg-surface-glass p-1 shadow-xs backdrop-blur-sm">
            <button type="button" onClick={() => setImg((i) => (i + 3) % 4)} aria-label="Previous image" className="flex size-8 items-center justify-center rounded-full hover:bg-surface"><ChevronLeft className="size-4" aria-hidden /></button>
            <span className="text-[12.5px] font-semibold tabular-nums" aria-live="polite">{img + 1} / 4</span>
            <button type="button" onClick={() => setImg((i) => (i + 1) % 4)} aria-label="Next image" className="flex size-8 items-center justify-center rounded-full hover:bg-surface"><ChevronRight className="size-4" aria-hidden /></button>
          </div>
        </ProductImage>
        <div className="grid grid-cols-4 gap-2">
          {VIEWS.map((v, i) => (
            <button key={v} type="button" onClick={() => setImg(i)} aria-label={`${v} view`} aria-pressed={i === img} className={cn("ph relative aspect-square rounded-md", i === img ? "shadow-[0_0_0_2px_var(--primary)]" : "opacity-70 hover:opacity-100")}>
              <span className="absolute bottom-1.5 left-2 font-mono text-[10px] text-fg-subtle lowercase">{v}</span>
            </button>
          ))}
        </div>
      </div>

      <div className="flex min-w-0 flex-col gap-5">
        <Link href={`/stores/${store.slug}`} className="flex items-center gap-2 self-start rounded-full bg-surface py-1 pr-3 pl-1 text-[13.5px] font-semibold shadow-xs hover:shadow-md">
          <Avatar name={store.name} label={store.initials} tint={store.tint} size={28} />
          <span className="font-normal text-fg-muted">Sold by</span>{store.name}<BadgeCheck className="size-4 text-primary" aria-label="Verified seller" />
        </Link>
        <h1 className="text-h1 text-balance">{p.name}</h1>
        <div className="flex flex-wrap items-center gap-x-4 gap-y-1.5 text-[14px] text-fg-muted">
          <span className="flex items-center gap-1.5"><Stars value={p.rating} /><b className="text-fg">{p.rating.toFixed(1)}</b></span>
          <a href="#reviews" className="hover:text-primary"><b className="text-fg tabular-nums">{num(p.reviewCount)}</b> reviews</a>
          <span><b className="text-fg tabular-nums">{kfmt(p.sold)}</b> orders</span>
          <span><b className="text-fg tabular-nums">{p.wishlisted + (wished ? 1 : 0)}</b> wishlisted</span>
        </div>
        <div className="flex flex-wrap items-baseline gap-3">
          <span className={cn("font-display text-price-lg font-semibold tabular-nums", p.compareAt ? "text-primary" : "text-fg")}>{money(p.price)}</span>
          {p.compareAt && <span className="text-[17px] text-fg-subtle line-through tabular-nums">{money(p.compareAt)}</span>}
          {p.compareAt && <span className="rounded-full bg-accent-50 px-2.5 py-1 text-[13px] font-semibold text-accent-700">You save {money(p.compareAt - p.price)}</span>}
        </div>

        {p.variants.map((v) => (
          <fieldset key={v.name} className="flex flex-col gap-2.5">
            <legend className="mb-2.5 text-[14px] text-fg-muted">{v.name} · <b className="text-fg">{choice[v.name]}</b></legend>
            <div role="radiogroup" aria-label={v.name} className="flex flex-wrap gap-2">
              {v.values.map((val) => {
                const on = choice[v.name] === val;
                return (
                  <button key={val} type="button" role="radio" aria-checked={on} onClick={() => setChoice((c) => ({ ...c, [v.name]: val }))} className={cn("h-10 min-w-12 rounded-full px-4 text-[13.5px] font-semibold", on ? "bg-primary-subtle text-primary shadow-[inset_0_0_0_1.5px_var(--primary)]" : "bg-surface ring-field hover:bg-surface-muted")}>
                    {val}
                  </button>
                );
              })}
            </div>
          </fieldset>
        ))}

        {inStock ? (
          <div className="flex flex-col gap-4 rounded-lg bg-surface p-4 shadow-xs">
            <div className="flex flex-wrap items-end justify-between gap-3">
              <div className="flex flex-col gap-1.5">
                <span className="text-[13px] font-semibold">Quantity</span>
                <div className="flex items-center gap-3">
                  <div className="flex h-11 items-center rounded-full bg-surface-sunken p-1">
                    <button type="button" onClick={() => setQty((q) => Math.max(1, q - 1))} aria-label="Decrease quantity" className="flex size-9 items-center justify-center rounded-full hover:bg-surface"><Minus className="size-4" aria-hidden /></button>
                    <span className="w-9 text-center font-semibold tabular-nums" aria-live="polite">{qty}</span>
                    <button type="button" onClick={() => setQty((q) => Math.min(max, q + 1))} disabled={qty >= max} aria-label="Increase quantity" className="flex size-9 items-center justify-center rounded-full hover:bg-surface disabled:opacity-40"><Plus className="size-4" aria-hidden /></button>
                  </div>
                  {p.stock != null && p.stock <= LOW_STOCK_MAX && <span className="flex items-center gap-1 text-[13px] font-semibold text-accent-700"><Flame className="size-4" aria-hidden />Only {p.stock} left</span>}
                </div>
              </div>
              <span className="flex flex-col items-end"><span className="text-[12px] text-fg-subtle">Total</span><span className="font-display text-[24px] font-semibold tabular-nums">{money(p.price * qty)}</span></span>
            </div>
            <div className="flex flex-wrap gap-2">
              <button type="button" onClick={() => { addProductToCart(p, qty, variant); router.push("/checkout"); }} className="flex h-12 flex-1 items-center justify-center gap-2 rounded-full bg-neutral-900 px-5 text-[15px] font-semibold text-fg-inverse hover:bg-neutral-800"><Zap className="size-4" aria-hidden />Buy now</button>
              <button type="button" onClick={() => addProductToCart(p, qty, variant)} className="flex h-12 flex-1 items-center justify-center gap-2 rounded-full bg-primary px-5 text-[15px] font-semibold text-primary-fg hover:bg-primary-hover"><ShoppingBag className="size-4" aria-hidden />Add to cart</button>
            </div>
          </div>
        ) : (
          <div className="flex flex-col gap-3 rounded-lg bg-error-50 p-4 text-error-700">
            <span><b className="block text-[15px]">Out of stock</b><span className="text-small">{store.name} hasn’t set a restock date yet.</span></span>
            <div className="flex flex-wrap gap-2">
              <button type="button" onClick={() => toast("Restock alerts aren’t connected yet", { description: "No email service is configured for this environment.", tone: "error" })} className="flex h-11 items-center gap-2 rounded-full bg-surface px-4 text-[14px] font-semibold text-fg"><BellRing className="size-4" aria-hidden />Notify me</button>
              <a href="#similar" className="flex h-11 items-center px-2 text-[14px] font-semibold text-primary">See similar in stock</a>
            </div>
          </div>
        )}
        <ul className="flex flex-col gap-2 text-[13.5px]">
          <li className="flex items-center gap-2.5"><Truck className="size-4 text-primary" aria-hidden /><span><b>Free delivery over $50</b> <span className="text-fg-muted">· ships from {store.city}</span></span></li>
          <li className="flex items-center gap-2.5"><Lock className="size-4 text-primary" aria-hidden /><span><b>Secure checkout with Stripe</b> <span className="text-fg-muted">· cards, Apple Pay, Google Pay</span></span></li>
        </ul>
      </div>
    </div>
  );
}
