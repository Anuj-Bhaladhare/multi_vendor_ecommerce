"use client";

import Link from "next/link";
import { useState } from "react";
import { Check, Eye, Heart, Plus } from "lucide-react";
import type { Product } from "@/features/catalog/types";
import { cart, useWishlist, wishlist } from "@/features/cart/store";
import { toast } from "@/components/ui/Toaster";
import { Skeleton } from "@/components/ui/Skeleton";
import { Progress } from "@/components/ui/Progress";
import { discountLabel } from "@/lib/format";
import { cn } from "@/lib/utils";
import { Price } from "./Price";
import { ProductImage } from "./ProductImage";
import { Rating } from "./Rating";
import { SellerTag } from "./SellerTag";
import { openQuickView } from "./product-events";

export interface ProductCardProps {
  product: Product;
  variant?: "grid" | "row";
  /** Flash deal: % of stock claimed. */
  claimed?: number;
  quickView?: boolean;
  ratio?: "4/5" | "1/1";
  className?: string;
}

export function addProductToCart(product: Product, qty = 1, variant?: string) {
  const v = variant ?? product.variants.map((o) => o.values[0]).join(" · ");
  cart.add(
    {
      productId: product.id,
      name: product.name,
      seller: product.seller,
      storeId: product.storeId,
      price: product.price,
      compareAt: product.compareAt,
      imgLabel: product.imgLabel,
      variant: v || "Standard",
      maxQty: product.stock,
    },
    qty,
  );
  toast("Added to cart", { description: product.name, action: { label: "View cart", href: "/cart" } });
}

function useCardActions(product: Product) {
  const { has } = useWishlist();
  const [added, setAdded] = useState(false);
  const wished = has(product.id);
  const soldOut = product.stock === 0;
  return {
    wished,
    added,
    soldOut,
    onWish: () => {
      const now = wishlist.toggle(product.id);
      toast(now ? "Saved to wishlist" : "Removed from wishlist", { description: product.name });
    },
    onAdd: () => {
      if (soldOut) return;
      addProductToCart(product);
      setAdded(true);
      window.setTimeout(() => setAdded(false), 1400);
    },
  };
}

export function ProductCard({ product, variant = "grid", claimed, quickView, ratio = "4/5", className }: ProductCardProps) {
  const { wished, added, soldOut, onWish, onAdd } = useCardActions(product);
  const discount = discountLabel(product.price, product.compareAt);
  const href = `/product/${product.id}`;
  const heart = <Heart className={cn("size-[17px]", wished && "fill-error-500 text-error-500")} aria-hidden />;

  if (variant === "row") {
    return (
      <article className={cn("flex items-center gap-4 rounded-lg bg-surface p-3 transition-shadow duration-200 ease-stoa hover:shadow-md", className)}>
        <Link href={href} className="relative shrink-0" tabIndex={-1} aria-hidden>
          <ProductImage label={product.imgLabel.replace("product shot · ", "")} ratio="1/1" className="size-[92px]">
            {discount && <span className="absolute top-1.5 left-1.5 rounded-full bg-accent-200 px-[7px] py-px text-[11px] font-semibold text-accent-900">{discount}</span>}
          </ProductImage>
        </Link>
        <div className="flex min-w-0 flex-1 flex-col gap-1">
          <SellerTag name={product.seller} />
          <h3 className="truncate text-[14.5px] leading-[1.35] font-medium">
            <Link href={href} className="hover:text-primary">{product.name}</Link>
          </h3>
          <Rating value={product.rating} count={product.reviewCount} />
          <Price cents={product.price} compareAt={product.compareAt} size="sm" />
        </div>
        <div className="flex shrink-0 flex-col gap-1.5">
          <button type="button" onClick={onWish} aria-pressed={wished} aria-label={wished ? "Remove from wishlist" : "Add to wishlist"} className="flex size-9 items-center justify-center rounded-full bg-surface-muted hover:bg-surface-sunken">
            {heart}
          </button>
          <button type="button" onClick={onAdd} disabled={soldOut} aria-label={soldOut ? "Out of stock" : "Add to cart"} className={cn("flex size-9 items-center justify-center rounded-full text-primary-fg transition-colors disabled:opacity-40", added ? "bg-success-700" : "bg-primary hover:bg-primary-hover")}>
            {added ? <Check className="size-4" aria-hidden /> : <Plus className="size-4" aria-hidden />}
          </button>
        </div>
      </article>
    );
  }

  return (
    <article className={cn("group relative flex h-full flex-col gap-3 rounded-lg bg-surface p-2 transition-[box-shadow,transform] duration-200 ease-stoa hover:-translate-y-[3px] hover:shadow-md", className)}>
      <ProductImage label={product.imgLabel} ratio={ratio}>
        <Link href={href} className="absolute inset-0" aria-label={product.name} />
        {discount && <span className="absolute top-2.5 left-2.5 flex h-6 items-center rounded-full bg-accent-200 px-[9px] text-[12px] font-semibold text-accent-900 tabular-nums">{discount}</span>}
        <button type="button" onClick={onWish} aria-pressed={wished} aria-label={wished ? "Remove from wishlist" : "Add to wishlist"} className="absolute top-2 right-2 flex size-9 items-center justify-center rounded-full bg-surface-glass shadow-xs backdrop-blur-sm transition-transform duration-150 hover:scale-[1.08] active:scale-[0.92]">
          {heart}
        </button>
        {quickView && (
          <>
            <span aria-hidden className="pointer-events-none absolute inset-0 bg-brand-200 opacity-0 mix-blend-multiply transition-opacity duration-200 [@media(hover:hover)]:group-hover:opacity-55" />
            <button type="button" onClick={() => openQuickView(product)} aria-label={`Quick view: ${product.name}`} title="Quick view" className="absolute top-1/2 left-1/2 flex size-[52px] -translate-x-1/2 -translate-y-1/2 items-center justify-center rounded-full bg-surface-glass text-fg opacity-100 shadow-md backdrop-blur-sm transition-[opacity,transform,color] duration-200 hover:text-primary focus-visible:opacity-100 [@media(hover:hover)]:scale-[0.85] [@media(hover:hover)]:opacity-0 [@media(hover:hover)]:group-hover:scale-100 [@media(hover:hover)]:group-hover:opacity-100">
              <Eye className="size-[22px]" aria-hidden />
            </button>
          </>
        )}
      </ProductImage>
      <div className="flex flex-1 flex-col gap-1.5 px-1 pb-1">
        <SellerTag name={product.seller} />
        <h3 className="line-clamp-2 min-h-[39px] text-[14.5px] leading-[1.35] font-medium">
          <Link href={href} className="hover:text-primary">{product.name}</Link>
        </h3>
        <Rating value={product.rating} count={product.reviewCount} />
        {claimed != null && (
          <div className="mt-0.5 flex flex-col gap-1">
            <Progress value={claimed} label={`${claimed}% claimed`} className="h-1" />
            <span className="text-[11.5px] text-fg-muted tabular-nums">{claimed}% claimed</span>
          </div>
        )}
        <div className="mt-auto flex items-end justify-between gap-2 pt-1.5">
          <Price cents={product.price} compareAt={product.compareAt} stacked />
          <button type="button" onClick={onAdd} disabled={soldOut} className={cn("flex h-9 shrink-0 items-center gap-1.5 rounded-full pr-3 pl-2.5 text-[13px] font-semibold text-primary-fg transition-[background-color,transform] duration-200 active:scale-95 disabled:bg-neutral-400", added ? "bg-success-700" : "bg-primary hover:bg-primary-hover")}>
            {added ? <Check className="size-[15px]" aria-hidden /> : <Plus className="size-[15px]" aria-hidden />}
            {soldOut ? "Sold out" : added ? "Added" : "Add"}
            <span className="sr-only"> {product.name} to cart</span>
          </button>
        </div>
      </div>
    </article>
  );
}

export function ProductCardSkeleton({ variant = "grid" }: { variant?: "grid" | "row" }) {
  if (variant === "row")
    return (
      <div aria-hidden className="flex items-center gap-4 rounded-lg bg-surface p-3">
        <Skeleton className="size-[92px] shrink-0" />
        <div className="flex flex-1 flex-col gap-2">
          <Skeleton className="h-2.5 w-2/5 rounded-full" />
          <Skeleton className="h-3 w-[85%] rounded-full" />
          <Skeleton className="h-4 w-[30%] rounded-full" />
        </div>
      </div>
    );
  return (
    <div aria-hidden className="flex flex-col gap-3 rounded-lg bg-surface p-2">
      <Skeleton className="aspect-[4/5]" />
      <div className="flex flex-col gap-2 px-1 pb-1">
        <Skeleton className="h-2.5 w-[45%] rounded-full" />
        <Skeleton className="h-3 w-[90%] rounded-full" />
        <Skeleton className="h-3 w-[65%] rounded-full" />
        <div className="mt-2.5 flex items-center justify-between">
          <Skeleton className="h-[18px] w-[38%] rounded-full" />
          <Skeleton className="h-9 w-16 rounded-full" />
        </div>
      </div>
    </div>
  );
}
