"use client";

import { Flame, ShoppingBag } from "lucide-react";
import type { Product } from "@/features/catalog/types";
import { addProductToCart } from "@/components/commerce/ProductCard";
import { ProductImage } from "@/components/commerce/ProductImage";
import { Rating } from "@/components/commerce/Rating";
import { SellerTag } from "@/components/commerce/SellerTag";
import { discountLabel, price } from "@/lib/format";
import { Countdown } from "./Countdown";

export function DealOfDay({ product: p }: { product: Product }) {
  return (
    <article className="flex flex-col gap-4 rounded-xl bg-surface p-5 shadow-xs">
      <div className="flex items-center justify-between">
        <span className="flex items-center gap-2 font-display text-h4 font-semibold"><Flame className="size-5 text-accent-500" aria-hidden />Deal of the day</span>
        <span className="rounded-full bg-accent-200 px-2.5 py-1 text-[12px] font-semibold text-accent-900">{discountLabel(p.price, p.compareAt)}</span>
      </div>
      <ProductImage label={p.imgLabel} ratio="1/1" />
      <div className="flex flex-col gap-1.5">
        <SellerTag name={p.seller} />
        <h3 className="text-[17px] font-semibold">{p.name}</h3>
        <Rating value={p.rating} count={p.reviewCount} />
      </div>
      <div className="flex flex-wrap items-baseline gap-2.5">
        <span className="font-display text-[28px] font-semibold text-primary tabular-nums">{price(p.price)}</span>
        {p.compareAt && <span className="text-[14px] text-fg-subtle line-through tabular-nums">{price(p.compareAt)}</span>}
        {p.compareAt && <span className="text-[13px] font-semibold text-success-700">You save {price(p.compareAt - p.price)}</span>}
      </div>
      <Countdown label="Deal ends in" />
      <button type="button" onClick={() => addProductToCart(p)} className="flex h-11 items-center justify-center gap-2 rounded-full bg-primary text-[14px] font-semibold text-primary-fg hover:bg-primary-hover">
        <ShoppingBag className="size-4" aria-hidden />Add to cart
      </button>
    </article>
  );
}
