"use client";

import Link from "next/link";
import { Heart } from "lucide-react";
import { useWishlist } from "@/features/cart/store";

export function WishlistButton() {
  const { count } = useWishlist();
  return (
    <Link href="/account/wishlist" aria-label={`Wishlist, ${count} items`} className="relative flex size-11 items-center justify-center rounded-full hover:bg-surface-sunken">
      <Heart className="size-[19px]" aria-hidden />
      {count > 0 && <span className="absolute top-1 right-0.5 flex h-[18px] min-w-[18px] items-center justify-center rounded-full bg-neutral-900 px-1 text-[11px] font-bold text-fg-inverse tabular-nums">{count}</span>}
    </Link>
  );
}
