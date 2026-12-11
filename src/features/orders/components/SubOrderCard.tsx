import Link from "next/link";
import type { ReactNode } from "react";
import { BadgeCheck, Check, Truck } from "lucide-react";
import { ProductImage } from "@/components/commerce/ProductImage";
import { Avatar, type AvatarTint } from "@/components/ui/Avatar";
import { StatusBadge } from "@/components/ui/Badge";
import { fmtDate, money } from "@/lib/format";
import { cn } from "@/lib/utils";
import { customerStatus, stepIndex, subOrderSubtotal } from "../calc";
import type { SubOrder } from "../types";

const STEPS = ["Placed", "Confirmed", "Packed", "Shipped"];

export interface SubOrderCardProps {
  sub: SubOrder;
  seller: { slug: string; initials: string; tint: AvatarTint } | undefined;
  imgLabels: Record<string, string>;
  actions?: ReactNode;
}

/** One seller's package inside a customer order: header, progress, items and delivery. */
export function SubOrderCard({ sub, seller, imgLabels, actions }: SubOrderCardProps) {
  const idx = stepIndex(sub.status);
  const reached = idx < 0 ? -1 : Math.min(idx, 3);
  const total = subOrderSubtotal(sub) + sub.shipping;
  return (
    <section aria-label={`${sub.seller} sub-order`} className="overflow-hidden rounded-xl bg-surface shadow-xs">
      <header className="flex flex-wrap items-center gap-3 px-4 py-3 divider-b sm:px-5">
        <Avatar name={sub.seller} label={seller?.initials} tint={seller?.tint} size={36} />
        <span className="flex min-w-0 flex-1 flex-col">
          <span className="flex items-center gap-1 font-semibold">
            {seller ? <Link href={`/stores/${seller.slug}`} className="truncate hover:text-primary">{sub.seller}</Link> : <span className="truncate">{sub.seller}</span>}
            <BadgeCheck className="size-4 shrink-0 text-primary" aria-label="Verified seller" />
          </span>
          <span className="text-[12px] text-fg-muted tabular-nums">Sub-order #{sub.number}</span>
        </span>
        <StatusBadge status={customerStatus(sub.status)} />
      </header>
      {idx >= 0 && (
        <ol aria-label="Progress" className="grid grid-cols-4 gap-1 px-4 pt-4 sm:px-5">
          {STEPS.map((s, i) => (
            <li key={s} className="flex flex-col gap-1.5">
              <span className={cn("h-1.5 rounded-full", i <= reached ? "bg-primary" : "bg-surface-sunken")} />
              <span className={cn("flex items-center gap-1 text-[11.5px]", i <= reached ? "font-semibold text-fg" : "text-fg-subtle")}>{i <= reached && <Check className="size-3 text-primary" aria-hidden />}{s}</span>
            </li>
          ))}
        </ol>
      )}
      <ul className="flex flex-col px-4 sm:px-5">
        {sub.items.map((it) => (
          <li key={`${it.productId}-${it.variant}`} className="flex items-center gap-3 py-3 divider-b">
            <ProductImage label={imgLabels[it.productId] ?? it.name} ratio="1/1" className="w-14 shrink-0 rounded-md" />
            <span className="flex min-w-0 flex-1 flex-col">
              <Link href={`/product/${it.productId}`} className="line-clamp-1 text-[14px] font-semibold hover:text-primary">{it.name}</Link>
              <span className="text-[12px] text-fg-muted tabular-nums">{[it.variant, `Qty ${it.qty}`, `${money(it.unitPrice)} each`].filter(Boolean).join(" · ")}</span>
            </span>
            <span className="font-semibold tabular-nums">{money(it.unitPrice * it.qty)}</span>
          </li>
        ))}
      </ul>
      <footer className="flex flex-wrap items-center gap-3 px-4 py-3 text-[13px] sm:px-5">
        <span className="flex flex-1 items-center gap-1.5 text-fg-muted">
          <Truck className="size-4 shrink-0 text-primary" aria-hidden />
          <span><b className="text-fg">{sub.shippingMethod}</b>{sub.etaDate && sub.status !== "Delivered" ? ` · arrives ${fmtDate(sub.etaDate)}` : ""}{sub.carrier ? ` · ${sub.carrier}` : ""}</span>
        </span>
        {actions}
        <span className="text-fg-muted">Seller total <b className="text-fg tabular-nums">{money(total)}</b></span>
      </footer>
    </section>
  );
}
