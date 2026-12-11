import Link from "next/link";
import type { ReactNode } from "react";
import { BadgeCheck, Check, Lock, RotateCcw, Truck } from "lucide-react";
import { Avatar, type AvatarTint } from "@/components/ui/Avatar";
import { money } from "@/lib/format";
import { cn, pluralize } from "@/lib/utils";
import type { CartTotals } from "../pricing";

const STEPS = [
  { label: "Cart", href: "/cart" },
  { label: "Shipping & billing", href: "/checkout" },
  { label: "Payment", href: "/checkout/payment" },
];

export function CheckoutSteps({ current }: { current: 1 | 2 }) {
  return (
    <nav aria-label="Checkout steps" className="flex items-center gap-2 overflow-x-auto scrollbar-none text-[13.5px]">
      {STEPS.map((s, i) => {
        const done = i < current;
        const active = i === current;
        return (
          <div key={s.label} className="flex shrink-0 items-center gap-2">
            {i > 0 && <span className={cn("h-px w-6 sm:w-12", done || active ? "bg-primary" : "bg-border")} aria-hidden />}
            {done ? (
              <Link href={s.href} className="flex items-center gap-2 font-semibold text-primary hover:text-primary-hover">
                <span className="flex size-6 items-center justify-center rounded-full bg-primary text-primary-fg"><Check className="size-3.5" aria-hidden /></span>{s.label}
              </Link>
            ) : (
              <span aria-current={active ? "step" : undefined} className={cn("flex items-center gap-2", active ? "font-semibold text-fg" : "text-fg-subtle")}>
                <span className={cn("flex size-6 items-center justify-center rounded-full text-[12px] font-bold", active ? "bg-primary-subtle text-primary ring-2 ring-primary" : "bg-surface-sunken")}>{i + 1}</span>{s.label}
              </span>
            )}
          </div>
        );
      })}
    </nav>
  );
}

export interface SellerMeta {
  name: string;
  slug: string;
  initials: string;
  tint: AvatarTint;
  rating: number;
  city: string;
}

export function OrderSummary({ totals, sellers, children, showGroups }: { totals: CartTotals; sellers: Record<string, SellerMeta>; children?: ReactNode; showGroups?: boolean }) {
  return (
    <section aria-label="Order summary" className="flex flex-col gap-4 rounded-xl bg-surface p-5 shadow-sm sm:p-6">
      <div className="flex items-baseline justify-between">
        <h2 className="text-h3">Order summary</h2>
        <span className="text-small text-fg-muted tabular-nums">{pluralize(totals.items, "item")}</span>
      </div>
      <dl className="flex flex-col gap-2.5 text-[14px]">
        <Row label="Subtotal" value={money(totals.list)} />
        <Row label="Shipping" value={totals.shipping ? money(totals.shipping) : "Free"} />
        <Row label="Discount on products" value={totals.discount ? `−${money(totals.discount)}` : money(0)} tone={totals.discount ? "success" : undefined} />
        <Row label="Estimated tax (8%)" value={money(totals.tax)} />
      </dl>
      <div className="flex items-end justify-between pt-4 divider-t">
        <span className="flex flex-col"><span className="font-semibold">Total</span><span className="text-[12px] text-fg-subtle">USD, taxes included</span></span>
        <span className="font-display text-price-lg font-semibold tabular-nums">{money(totals.total)}</span>
      </div>
      {showGroups && totals.groups.length > 0 && (
        <div className="flex flex-col gap-2.5 rounded-lg bg-surface-muted p-3">
          <span className="text-caption font-semibold tracking-wide text-fg-muted uppercase">Ships as {pluralize(totals.groups.length, "package")}</span>
          {totals.groups.map((g) => {
            const m = sellers[g.storeId];
            return (
              <div key={g.storeId} className="flex items-center gap-2.5 text-[13px]">
                <Avatar name={g.seller} label={m?.initials} tint={m?.tint} size={28} />
                <span className="flex min-w-0 flex-1 flex-col"><span className="truncate font-semibold">{g.seller}</span><span className="text-[12px] text-fg-muted">{pluralize(g.count, "item")} · {g.method.label} · {g.method.eta}</span></span>
                <span className="font-semibold tabular-nums">{money(g.sale + g.shipCost)}</span>
              </div>
            );
          })}
        </div>
      )}
      <div>
        <span className="text-caption font-semibold tracking-wide text-fg-muted uppercase">Why shop with Stoa</span>
        <ul className="mt-2 grid grid-cols-2 gap-2 text-[12.5px] text-fg-muted">
          {[[Truck, "Fast delivery nationwide"], [Lock, "Secure Stripe payments"], [RotateCcw, "30-day returns"], [BadgeCheck, "100% authentic"]].map(([Icon, l]) => {
            const I = Icon as typeof Truck;
            return <li key={l as string} className="flex items-center gap-1.5"><I className="size-3.5 shrink-0 text-primary" aria-hidden />{l as string}</li>;
          })}
        </ul>
      </div>
      {children}
    </section>
  );
}

function Row({ label, value, tone }: { label: string; value: string; tone?: "success" }) {
  return (
    <div className="flex justify-between gap-3">
      <dt className="text-fg-muted">{label}</dt>
      <dd className={cn("font-semibold tabular-nums", tone === "success" && "text-success-700")}>{value}</dd>
    </div>
  );
}

export function SummarySkeleton() {
  return <div aria-hidden className="h-[420px] animate-pulse-soft rounded-xl bg-surface-sunken" />;
}
