import type { Metadata } from "next";
import Link from "next/link";
import { Suspense } from "react";
import { ArrowRight, ListFilter, Package } from "lucide-react";
import { requireCustomer } from "@/features/auth/session";
import { listStores } from "@/features/catalog/api";
import { listCustomerOrders } from "@/features/orders/api";
import { orderTotals } from "@/features/orders/calc";
import { groupOf, ORDER_SHOW, orderLabel, subLabel } from "@/features/orders/customer";
import { EmptyState } from "@/components/data/EmptyState";
import { QuerySelect } from "@/components/data/QuerySelect";
import { TableSkeleton } from "@/components/data/TableSkeleton";
import { Avatar } from "@/components/ui/Avatar";
import { StatusBadge } from "@/components/ui/Badge";
import { ButtonLink } from "@/components/ui/Button";
import { fmtDateTime, money } from "@/lib/format";
import { pluralize } from "@/lib/utils";

export const metadata: Metadata = { title: "My orders" };

export default function OrdersPage({ searchParams }: PageProps<"/account/orders">) {
  return (
    <section aria-labelledby="orders-h" className="flex flex-col gap-4">
      <Suspense fallback={<TableSkeleton rows={3} />}>
        <OrderList searchParams={searchParams} />
      </Suspense>
    </section>
  );
}

async function OrderList({ searchParams }: { searchParams: Promise<Record<string, string | string[] | undefined>> }) {
  const viewer = await requireCustomer();
  const [sp, orders, stores] = await Promise.all([searchParams, listCustomerOrders(viewer.id), listStores({ includeInactive: true })]);
  const show = typeof sp.show === "string" ? sp.show : "all";
  const list = orders.filter((o) => show === "all" || groupOf(o) === show).sort((a, b) => b.placedAt.localeCompare(a.placedAt));
  const meta = new Map(stores.map((s) => [s.id, s]));
  return (
    <>
      <div className="flex flex-wrap items-end justify-between gap-3">
        <div>
          <h1 id="orders-h" className="text-h2">My orders</h1>
          <p className="text-small text-fg-muted tabular-nums">{pluralize(orders.length, "order")} · every order is split by seller so each package is tracked on its own</p>
        </div>
        <QuerySelect param="show" label="Show" icon={<ListFilter />} options={ORDER_SHOW} />
      </div>
      {!list.length ? (
        <div className="rounded-xl bg-surface shadow-xs">
          <EmptyState icon={Package} title={orders.length ? "No orders in this view" : "No orders yet"} description={orders.length ? "Try “All orders” instead." : "When you buy from any seller, each order shows up here — split by seller so every package can be tracked on its own."} action={<ButtonLink href="/">Start shopping</ButtonLink>} />
        </div>
      ) : (
        <ul aria-label="Orders" className="flex flex-col gap-4">
          {list.map((o) => {
            const t = orderTotals(o);
            const href = `/account/orders/${o.number}`;
            const nSellers = new Set(o.subOrders.map((s) => s.storeId)).size;
            return (
              <li key={o.number}>
                <article className="overflow-hidden rounded-xl bg-surface shadow-xs">
                  <header className="flex flex-wrap items-center gap-3 px-4 py-3.5 divider-b sm:px-5">
                    <span className="flex size-10 items-center justify-center rounded-lg bg-surface-sunken text-fg-muted"><Package className="size-5" aria-hidden /></span>
                    <span className="flex min-w-0 flex-1 flex-col">
                      <span className="flex flex-wrap items-center gap-2"><Link href={href} className="font-semibold tabular-nums hover:text-primary">Order #{o.number}</Link><StatusBadge status={orderLabel(o)} /></span>
                      <span className="text-[12.5px] text-fg-muted tabular-nums"><b className="text-fg">{t.itemsCount}</b> products from <b className="text-fg">{nSellers}</b> {nSellers === 1 ? "seller" : "sellers"} · {fmtDateTime(o.placedAt)} · {o.paymentLabel}</span>
                    </span>
                  </header>
                  <ul className="flex flex-col px-4 sm:px-5">
                    {o.subOrders.map((s) => {
                      const m = meta.get(s.storeId);
                      return (
                        <li key={s.id} className="flex items-center gap-3 py-3 divider-b">
                          <Avatar name={s.seller} label={m?.initials} tint={m?.tint} size={32} />
                          <span className="flex min-w-0 flex-1 flex-col"><span className="truncate text-[14px] font-semibold">{s.seller}</span><span className="truncate text-[12.5px] text-fg-muted">{s.items.map((it) => (it.qty > 1 ? `${it.name} ×${it.qty}` : it.name)).join(", ")}</span></span>
                          <StatusBadge status={subLabel(s)} />
                        </li>
                      );
                    })}
                  </ul>
                  <footer className="flex items-center justify-between gap-3 px-4 py-3 sm:px-5">
                    <span className="flex flex-col"><span className="text-[12px] text-fg-muted">Total</span><span className="font-display text-price font-semibold tabular-nums">{money(t.total)}</span></span>
                    <Link href={href} className="flex items-center gap-1 text-[14px] font-semibold text-primary hover:text-primary-hover">View details<ArrowRight className="size-4" aria-hidden /></Link>
                  </footer>
                </article>
              </li>
            );
          })}
        </ul>
      )}
    </>
  );
}
