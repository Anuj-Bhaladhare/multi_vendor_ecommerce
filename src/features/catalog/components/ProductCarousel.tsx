"use client";

import { useRef } from "react";
import { ChevronLeft, ChevronRight } from "lucide-react";
import type { Product } from "@/features/catalog/types";
import { ProductCard } from "@/components/commerce/ProductCard";

/** Horizontal swipe rail (~2.2 cards on mobile, 5 on wide) with prev/next on wide screens. */
export function ProductCarousel({ products, label, quickView = true }: { products: Product[]; label: string; quickView?: boolean }) {
  const ref = useRef<HTMLUListElement>(null);
  const scroll = (dir: 1 | -1) => {
    const el = ref.current;
    if (!el) return;
    const atEnd = el.scrollLeft + el.clientWidth >= el.scrollWidth - 4;
    el.scrollBy({ left: dir === 1 && atEnd ? -el.scrollWidth : dir * el.clientWidth, behavior: "smooth" });
  };
  return (
    <div className="relative">
      <ul ref={ref} aria-label={label} className="grid snap-x snap-mandatory auto-cols-[calc((100%-16px)/2.2)] grid-flow-col gap-4 overflow-x-auto pb-2 scrollbar-none md:auto-cols-[calc((100%-48px)/3.5)] nav:auto-cols-[calc((100%-64px)/5)]">
        {products.map((p) => (
          <li key={p.id} className="snap-start"><ProductCard product={p} quickView={quickView} /></li>
        ))}
      </ul>
      <button type="button" onClick={() => scroll(-1)} aria-label="Previous products" className="absolute top-[38%] -left-4 hidden size-11 items-center justify-center rounded-full bg-surface shadow-md hover:text-primary nav:flex"><ChevronLeft className="size-5" aria-hidden /></button>
      <button type="button" onClick={() => scroll(1)} aria-label="Next products" className="absolute top-[38%] -right-4 hidden size-11 items-center justify-center rounded-full bg-surface shadow-md hover:text-primary nav:flex"><ChevronRight className="size-5" aria-hidden /></button>
    </div>
  );
}
