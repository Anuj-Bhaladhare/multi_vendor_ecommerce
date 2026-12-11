import Link from "next/link";
import { ArrowRight, BadgeCheck, MapPin, Star } from "lucide-react";
import { Avatar } from "@/components/ui/Avatar";
import { Skeleton } from "@/components/ui/Skeleton";
import { num } from "@/lib/format";
import type { Store } from "../types";

export function StoreCard({ store, categoryLabel }: { store: Store; categoryLabel: string }) {
  return (
    <Link href={`/stores/${store.slug}`} aria-label={`${store.name} store`} className="group flex flex-col overflow-hidden rounded-xl bg-surface shadow-xs transition-shadow duration-[var(--dur-base)] hover:shadow-md">
      <div className="ph relative flex h-[110px] items-end p-3">
        <span className="rounded-full bg-surface-glass px-2.5 py-1 text-[11.5px] font-semibold backdrop-blur">{store.tagline}</span>
      </div>
      <div className="flex flex-1 flex-col gap-3 p-4">
        <div className="-mt-10 flex items-end gap-3">
          <Avatar name={store.name} label={store.initials} tint={store.tint} size={56} className="ring-4 ring-surface" />
          <div className="min-w-0 pb-0.5">
            <span className="flex items-center gap-1 font-semibold"><span className="truncate">{store.name}</span><BadgeCheck className="size-4 shrink-0 text-primary" aria-label="Verified seller" /></span>
            <span className="flex items-center gap-1 text-[12.5px] text-fg-muted tabular-nums"><Star className="size-3.5 fill-current text-accent-500" aria-hidden /><b className="text-fg">{store.rating.toFixed(1)}</b>·{num(store.reviews)} reviews</span>
          </div>
        </div>
        <span className="flex items-center gap-1.5 text-[13px] text-fg-muted"><MapPin className="size-3.5 shrink-0" aria-hidden /><span className="truncate">{store.city} · {categoryLabel}</span></span>
        <div className="mt-auto flex items-center justify-between pt-3 divider-t">
          <span className="text-[13px] text-fg-muted tabular-nums"><b className="text-fg">{num(store.productCount)}</b> products</span>
          <span className="flex items-center gap-1 text-[13px] font-semibold text-primary">Visit<ArrowRight className="size-3.5 transition-transform group-hover:translate-x-0.5" aria-hidden /></span>
        </div>
      </div>
    </Link>
  );
}

export function StoreCardSkeleton() {
  return (
    <div className="flex flex-col overflow-hidden rounded-xl bg-surface shadow-xs">
      <Skeleton className="h-[110px] rounded-none" />
      <div className="flex flex-col gap-3 p-4"><Skeleton className="h-10 w-2/3" /><Skeleton className="h-4 w-1/2" /><Skeleton className="h-4 w-full" /></div>
    </div>
  );
}
