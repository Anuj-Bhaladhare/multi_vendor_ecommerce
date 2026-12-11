import type { Metadata } from "next";
import Link from "next/link";
import { Suspense } from "react";
import { ArrowRight, MapPin, SearchX } from "lucide-react";
import { listAddresses } from "@/features/account/api";
import { requireCustomer } from "@/features/auth/session";
import { listStores } from "@/features/catalog/api";
import { listCustomerOrders, getCustomerOrder } from "@/features/orders/api";
import { stepIndex } from "@/features/orders/calc";
import { orderLabel, subLabel } from "@/features/orders/customer";
import { CopyButton } from "@/features/orders/components/OrderClientActions";
import { TrackLookup } from "@/features/orders/components/TrackLookup";
import { EmptyState } from "@/components/data/EmptyState";
import { TableSkeleton } from "@/components/data/TableSkeleton";
import { Avatar } from "@/components/ui/Avatar";
import { StatusBadge } from "@/components/ui/Badge";
import { ButtonLink } from "@/components/ui/Button";
import { fmtDate, fmtDateTime } from "@/lib/format";
import { cn, pluralize } from "@/lib/utils";

export const metadata: Metadata = { title: "Track order" };

const STAGES = ["Placed", "Confirmed", "Packed", "Shipped", "Out for delivery", "Delivered"];
const EVENT_TITLES = ["Order placed", "Confirmed by seller", "Packed and ready to ship", "Handed to carrier", "Out for delivery", "Delivered"];

export default function TrackOrderPage({ params, searchParams }: PageProps<"/account/orders/[id]/track">) {
  return (
    <div className="flex flex-col gap-5">
      <div><h1 className="text-h2">Track order</h1><p className="text-small text-fg-muted">Each seller ships separately — track the whole order or a single package.</p></div>
      <Suspense fallback={<TableSkeleton rows={4} />}>
        <Tracking params={params} searchParams={searchParams} />
      </Suspense>
    </div>
  );
}

async function Tracking({ params, searchParams }: { params: Promise<{ id: string }>; searchParams: Promise<Record<string, string | string[] | undefined>> }) {
  const viewer = await requireCustomer();
  const [{ id }, sp] = await Promise.all([params, searchParams]);
  const [order, orders, stores, addresses] = await Promise.all([getCustomerOrder(viewer.id, Number(id)), listCustomerOrders(viewer.id), listStores({ includeInactive: true }), listAddresses(viewer.id)]);
  const recent = [...orders].sort((a, b) => b.placedAt.localeCompare(a.placedAt)).slice(0, 4).map((o) => ({ number: o.number, label: orderLabel(o) }));
  if (!order)
    return (
      <>
        <TrackLookup recent={recent} initial={`#${id}`} />
        <div className="rounded-xl bg-surface shadow-xs"><EmptyState icon={SearchX} title={`We couldn’t find order #${id}`} description="Check the ID on your confirmation email. Only orders on this account can be tracked here." /></div>
      </>
    );
  const pkgId = typeof sp.pkg === "string" ? sp.pkg : "";
  const pkg = order.subOrders.find((s) => s.id === pkgId) ?? order.subOrders[0];
  const store = stores.find((s) => s.id === pkg.storeId);
  const idx = stepIndex(pkg.status);
  const reached = pkg.timeline.reduce((acc, t, i) => (t ? i : acc), -1);
  const events = pkg.timeline.map((t, i) => (t ? { title: EVENT_TITLES[i], place: i <= 3 ? store?.city ?? "" : i === 4 ? "Local delivery hub" : `${order.shippingAddress.city}, ${order.shippingAddress.state}`, time: t } : null)).filter((e): e is NonNullable<typeof e> => e !== null).reverse();
  const addr = addresses.find((x) => x.isDefault);
  const head = pkg.status === "Delivered" ? ["Delivered", pkg.timeline[5] ? fmtDate(pkg.timeline[5]) : "—"] : pkg.status === "Canceled" ? ["Cancelled", "No delivery"] : ["Estimated arrival", pkg.etaDate ? fmtDate(pkg.etaDate) : "To be confirmed"];

  return (
    <>
      <TrackLookup recent={recent} />
      <section aria-label="Tracking result" className="flex flex-col gap-4">
        <div className="flex flex-wrap items-center justify-between gap-3 rounded-xl bg-surface p-5 shadow-xs">
          <span className="flex flex-col"><span className="text-[12px] text-fg-muted">Order</span><span className="text-h3 tabular-nums">#{order.number}</span><span className="text-[13px] text-fg-muted">Placed {fmtDateTime(order.placedAt)} · {pluralize(order.subOrders.length, "package")}</span></span>
          <Link href={`/account/orders/${order.number}`} className="flex items-center gap-1 text-[14px] font-semibold text-primary">Order details<ArrowRight className="size-4" aria-hidden /></Link>
        </div>
        <nav aria-label="Packages" className="flex gap-2 overflow-x-auto scrollbar-none">
          {order.subOrders.map((s) => {
            const m = stores.find((x) => x.id === s.storeId);
            const on = s.id === pkg.id;
            return (
              <Link key={s.id} href={`/account/orders/${order.number}/track?pkg=${s.id}`} aria-current={on ? "page" : undefined} scroll={false} className={cn("flex shrink-0 items-center gap-2.5 rounded-xl p-3 pr-4", on ? "bg-primary-subtle ring-selected" : "bg-surface shadow-xs hover:bg-surface-muted")}>
                <Avatar name={s.seller} label={m?.initials} tint={m?.tint} size={32} />
                <span className="flex flex-col text-left"><span className="text-[13.5px] font-semibold">{s.seller}</span><span className="text-[12px] text-fg-muted tabular-nums">#{s.id} · {subLabel(s)}</span></span>
              </Link>
            );
          })}
        </nav>
        <div className="grid items-start gap-4 lg:grid-cols-[1fr_320px]">
          <div className="flex flex-col gap-4 rounded-xl bg-surface p-5 shadow-xs sm:p-6">
            <div className="flex flex-wrap items-end justify-between gap-2">
              <span className="flex flex-col"><span className="text-[12px] text-fg-muted">{head[0]}</span><span className="text-h2">{head[1]}</span></span>
              <span className="flex items-center gap-2 text-[13px] text-fg-muted"><StatusBadge status={subLabel(pkg)} />{pkg.shippingMethod}</span>
            </div>
            {idx >= 0 && (
              <ol aria-label="Delivery progress" className="grid grid-cols-6 gap-1">
                {STAGES.map((s, i) => (
                  <li key={s} className="flex flex-col gap-1.5">
                    <span className={cn("h-1.5 rounded-full", i <= reached ? "bg-primary" : "bg-surface-sunken")} />
                    <span className={cn("text-[11px] leading-tight sm:text-[12px]", i <= reached ? "font-semibold" : "text-fg-subtle")}>{s}</span>
                  </li>
                ))}
              </ol>
            )}
            <h2 className="text-h4">Shipment history</h2>
            <ol className="flex flex-col">
              {events.map((e, i) => (
                <li key={e.title} className="relative flex gap-3 pb-5 last:pb-0">
                  {i < events.length - 1 && <span aria-hidden className="absolute top-4 left-[5px] h-[calc(100%-12px)] w-0.5 bg-border-strong" />}
                  <span className={cn("relative mt-1 size-3 shrink-0 rounded-full", i === 0 ? "bg-primary shadow-[0_0_0_4px_var(--primary-subtle)]" : "bg-neutral-300")} />
                  <span className="flex flex-col"><span className="text-[14px] font-semibold">{e.title}</span><span className="text-[12.5px] text-fg-muted">{e.place} · {fmtDateTime(e.time)}</span></span>
                </li>
              ))}
            </ol>
          </div>
          <aside className="flex flex-col gap-4">
            <section className="flex flex-col gap-2.5 rounded-xl bg-surface p-5 text-[13.5px] shadow-xs">
              <h2 className="text-caption font-semibold tracking-wide text-fg-muted uppercase">Shipment</h2>
              <div className="flex justify-between gap-2"><span className="text-fg-muted">Carrier</span><b>{pkg.carrier ?? "Not assigned yet"}</b></div>
              <div className="flex items-center justify-between gap-2"><span className="text-fg-muted">Tracking #</span>{pkg.tracking ? <span className="flex items-center gap-1.5"><b className="font-mono text-[12.5px]">{pkg.tracking}</b><CopyButton value={pkg.tracking} label="Copy" /></span> : <b>—</b>}</div>
              <div className="flex justify-between gap-2"><span className="text-fg-muted">Courier</span><b>{pkg.courier ?? "—"}</b></div>
              <div className="flex justify-between gap-2"><span className="text-fg-muted">Ships from</span><b>{store?.city ?? "—"}</b></div>
            </section>
            <section className="flex flex-col gap-2.5 rounded-xl bg-surface p-5 text-[13.5px] shadow-xs">
              <h2 className="text-caption font-semibold tracking-wide text-fg-muted uppercase">In this package</h2>
              {pkg.items.map((it) => <span key={it.productId + it.variant} className="flex flex-col"><span className="font-semibold">{it.name}</span><span className="text-[12px] text-fg-muted">{[it.variant, `Qty ${it.qty}`].filter(Boolean).join(" · ")}</span></span>)}
            </section>
            <section className="flex flex-col gap-1.5 rounded-xl bg-surface p-5 text-[13.5px] shadow-xs">
              <h2 className="flex items-center gap-1.5 text-caption font-semibold tracking-wide text-fg-muted uppercase"><MapPin className="size-3.5" aria-hidden />Delivering to</h2>
              <b>{order.shippingAddress.name} · {order.shippingAddress.label}</b>
              <span className="text-fg-muted">{[order.shippingAddress.line1, order.shippingAddress.line2].filter(Boolean).join(", ")}, {order.shippingAddress.city}, {order.shippingAddress.state} {order.shippingAddress.zip}</span>
              {addr && <ButtonLink href="/account/addresses" variant="ghost" size="sm" className="self-start px-0">Manage addresses</ButtonLink>}
            </section>
          </aside>
        </div>
      </section>
    </>
  );
}
