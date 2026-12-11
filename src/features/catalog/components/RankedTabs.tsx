"use client";

import Link from "next/link";
import { useState } from "react";
import { ArrowRight, Award, TrendingUp } from "lucide-react";
import type { Product } from "@/features/catalog/types";
import { ProductCard } from "@/components/commerce/ProductCard";
import { Tabs } from "@/components/data/Tabs";

export function RankedTabs({ best, top }: { best: Product[]; top: Product[] }) {
  const [tab, setTab] = useState<"best" | "top">("best");
  const list = tab === "best" ? best : top;
  return (
    <div className="flex flex-col gap-5">
      <div className="flex flex-wrap items-center justify-between gap-3">
        <Tabs label="Ranking" value={tab} onChange={setTab} options={[{ value: "best", label: "Best selling", icon: TrendingUp }, { value: "top", label: "Top rated", icon: Award }]} />
        <Link href={`/category/all?sort=${tab === "best" ? "reviews" : "rating"}`} className="flex items-center gap-1 text-[14px] font-semibold text-primary hover:text-primary-hover">View all<ArrowRight className="size-4" aria-hidden /></Link>
      </div>
      <div role="tabpanel" className="grid gap-3 md:grid-cols-2 nav:grid-cols-3">
        {list.map((p) => <ProductCard key={p.id} product={p} variant="row" />)}
      </div>
    </div>
  );
}
