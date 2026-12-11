import type { Metadata } from "next";
import Link from "next/link";
import { Suspense } from "react";
import { ArrowLeft, BadgeCheck, Clock, CopyCheck, CreditCard, PackageSearch, SearchX, ShieldCheck, Store } from "lucide-react";
import { requireCustomer } from "@/features/auth/session";
import { listStores } from "@/features/catalog/api";
import { PRODUCTS } from "@/features/catalog/mock";
import { getCustomerOrder } from "@/features/orders/api";
import { orderTotals, subOrderSubtotal } from "@/features/orders/calc";
import { deliveryCode, orderLabel, subLabel } from "@/features/orders/customer";
import { CancelPackages, CopyButton, InvoiceButton, ReviewRow } from "@/features/orders/components/OrderClientActions";
import { SubOrderTimeline } from "@/features/orders/components/SubOrderTimeline";
import { listCustomerReviewKeys } from "@/features/reviews/api";
import { EmptyState } from "@/components/data/EmptyState";
import { LinkTabs } from "@/components/data/LinkTabs";
import { TableSkeleton } from "@/components/data/TableSkeleton";
import { ProductImage } from "@/components/commerce/ProductImage";
import { Avatar } from "@/components/ui/Avatar";
import { StatusBadge } from "@/components/ui/Badge";
import { ButtonLink } from "@/components/ui/Button";
import { fmtDate, fmtDateTime, kfmt, money } from "@/lib/format";
import { pluralize } from "@/lib/utils";

export const metadata: Metadata = { title: "Order details" };

const TABS = [["summary", "Order summary"], ["sellers", "Seller info"], ["delivery", "Delivery info"], ["reviews", "Reviews"], ["track", "Track order"]] as const;
type Tab = (typeof TABS)[number][0];

export default function OrderDetailPage({ params, searchParams }: PageProps<"/account/orders/[id]">) {
  return (
    <Suspense fallback={<TableSkeleton rows={4} />}>
      <Detail params={params} searchParams={searchParams} />
    </Suspense>
  );
}

async function Detail({ params, searchParams }: { params: Promise<{ id: string }>; searchParams: Promise<Record<string, string | string[] | undefined>> }) {
  const viewer = await requireCustomer();
  const [{ id }, sp] = await Promise.all([params, searchParams]);
  const num = Number(id);
  const order = Number.isInteger(num) ? await getCustomerOrder(viewer.id, num) : null;
  if (!order)
    return (
      <div className="rounded-xl bg-surface shadow-xs">
        <EmptyState icon={SearchX} title="We couldn’t find that order" description="It may belong to a different account, or the link is mistyped. Your recent orders are all in My orders." action={<ButtonLink href="/account/orders">Back to My orders</ButtonLink>} />
      </div>
    );
  const tab: Tab = TABS.some(([k]) => k === sp.tab) ? (sp.tab as Tab) : "summary";
  const [stores, reviewed] = await Promise.all([listStores({ includeInactive: true }), listCustomerReviewKeys(viewer.name)]);
  const meta = new Map(stores.map((s) => [s.id, s]));
  const img = new Map(PRODUCTS.map((p) => [p.id, p.imgLabel]));
  const t = orderTotals(order);
  const cancellable = order.subOrders.filter((s) => s.status === "Pending" || s.status === "Confirmed");
  const blocked = order.subOrders.filter((s) => s.status === "Packaging" || s.status === "Out for delivery");
  const base = `/account/orders/${order.number}`;
  const a = order.shippingAddress;
  const reviewItems = order.subOrders.flatMap((s) => s.items.map((it) => ({
    orderNumber: order.number, productId: it.productId, name: it.name, seller: s.seller, done: reviewed.includes(`#${order.number}:${it.productId}`),
    lockText: s.status === "Delivered" ? null : s.status === "Canceled" ? "This item was cancelled." : s.status === "Returned" ? "Returned items can’t be reviewed." : `You can review this once ${s.seller} delivers it.`,
  })));
  const startIndex = order.subOrders.map((_, i) => order.subOrders.slice(0, i).reduce((x, so) => x + so.items.length, 0));
  const invoiceRows = order.subOrders.flatMap((s) => s.items.map((it) => ({ order: `#${order.number}`, subOrder: `#${s.id}`, seller: s.seller, item: it.name, variant: it.variant, qty: it.qty, unitPrice: (it.unitPrice / 100).toFixed(2), total: ((it.unitPrice * it.qty) / 100).toFixed(2) })));

  return (
    <div className="flex flex-col gap-5">
      <Link href="/account/orders" className="flex w-fit items-center gap-1.5 text-[14px] font-semibold text-fg-muted hover:text-fg"><ArrowLeft className="size-4" aria-hidden />All orders</Link>
      <div className="flex flex-wrap items-end justify-between gap-3">
        <div className="flex flex-col gap-1">
          <div className="flex flex-wrap items-center gap-2"><h1 className="text-h2 tabular-nums">Order #{order.number}</h1><StatusBadge status={orderLabel(order)} /></div>
          <span className="text-small text-fg-muted">Placed {fmtDateTime(order.placedAt)} · {pluralize(order.subOrders.length, "package")} from {pluralize(order.subOrders.length, "seller")}</span>
        </div>
        <InvoiceButton filename={`stoa-invoice-${order.number}.csv`} rows={invoiceRows} />
      </div>
      <LinkTabs label="Order sections" active={`${base}?tab=${tab}`} tabs={TABS.map(([k, l]) => ({ label: l, href: `${base}?tab=${k}`, count: k === "sellers" ? order.subOrders.length : k === "reviews" ? reviewItems.filter((r) => !r.lockText && !r.done).length || undefined : undefined }))} />

      {tab === "summary" && (
        <div className="flex flex-col gap-4">
          <section className="grid gap-4 rounded-xl bg-surface p-5 shadow-xs sm:p-6 md:grid-cols-3">
            <div className="flex flex-col gap-3">
              <h2 className="text-caption font-semibold tracking-wide text-fg-muted uppercase">Order info</h2>
              <dl className="flex flex-col gap-2 text-[14px]">
                <div className="flex justify-between gap-2"><dt className="text-fg-muted">Order type</dt><dd className="font-semibold">{order.subOrders.length > 1 ? `Multi-seller · ${order.subOrders.length} packages` : "Single seller"}</dd></div>
                <div className="flex justify-between gap-2"><dt className="text-fg-muted">Payment status</dt><dd><StatusBadge status={order.paymentStatus} /></dd></div>
                <div className="flex justify-between gap-2"><dt className="text-fg-muted">Payment method</dt><dd className="flex items-center gap-1.5 font-semibold"><CreditCard className="size-4" aria-hidden />{order.paymentLabel}</dd></div>
              </dl>
            </div>
            <div className="flex flex-col gap-2 rounded-lg bg-surface-muted p-4">
              <h2 className="flex items-center justify-between text-caption font-semibold tracking-wide text-fg-muted uppercase">Delivery verification code<ShieldCheck className="size-4 text-primary" aria-hidden /></h2>
              <div className="flex items-center justify-between gap-2"><span className="font-mono text-h3 tracking-[0.2em] tabular-nums">{deliveryCode(order)}</span><CopyButton value={deliveryCode(order)} /></div>
              <p className="text-[12.5px] text-fg-muted">Share this code with each seller’s courier when your package arrives.</p>
            </div>
            <div className="flex flex-col gap-2">
              <h2 className="flex items-center justify-between text-caption font-semibold tracking-wide text-fg-muted uppercase">Shipping address<span className="normal-case">{a.label}</span></h2>
              <dl className="grid grid-cols-[auto_1fr] gap-x-3 gap-y-1 text-[13.5px]">
                <dt className="text-fg-muted">Name</dt><dd className="font-semibold">{a.name}</dd>
                <dt className="text-fg-muted">Phone</dt><dd>{a.phone}</dd>
                <dt className="text-fg-muted">City / ZIP</dt><dd>{a.city}, {a.state} {a.zip}</dd>
                <dt className="text-fg-muted">Address</dt><dd>{[a.line1, a.line2].filter(Boolean).join(", ")}</dd>
              </dl>
              <span className="mt-1 flex items-center gap-1.5 text-[12.5px] text-fg-muted"><CopyCheck className="size-3.5" aria-hidden />Billing: same as shipping address</span>
            </div>
          </section>
          {order.subOrders.map((s, si) => {
            const m = meta.get(s.storeId);
            return (
              <section key={s.id} aria-label={`${s.seller} package`} className="overflow-hidden rounded-xl bg-surface shadow-xs">
                <header className="flex flex-wrap items-center gap-3 px-4 py-3 divider-b sm:px-5">
                  <Avatar name={s.seller} label={m?.initials} tint={m?.tint} size={34} />
                  <span className="flex min-w-0 flex-1 flex-col"><span className="flex items-center gap-1 font-semibold">{s.seller}<BadgeCheck className="size-4 text-primary" aria-label="Verified seller" /></span><span className="text-[12px] text-fg-muted tabular-nums">#{s.id} · {s.shippingMethod} {s.shipping ? money(s.shipping) : "· free"}</span></span>
                  <StatusBadge status={subLabel(s)} />
                  {(s.status === "Pending" || s.status === "Confirmed") && <CancelPackages orderNumber={order.number} subIds={[s.id]} label="Cancel package" size="sm" variant="ghost" description={`${s.seller} hasn’t started packing yet, so this package can be cancelled. Nothing is charged for it.`} />}
                </header>
                <div className="hidden grid-cols-[32px_1fr_60px_100px_100px_100px] gap-3 px-5 py-2 text-[12px] font-semibold text-fg-muted divider-b md:grid">
                  <span>#</span><span>Item</span><span className="text-center">Qty</span><span className="text-right">Price</span><span className="text-right">Discount</span><span className="text-right">Total</span>
                </div>
                <ul>
                  {s.items.map((it, ii) => {
                    const n = startIndex[si] + ii + 1;
                    const disc = it.compareAt ? (it.compareAt - it.unitPrice) * it.qty : 0;
                    return (
                      <li key={`${it.productId}-${it.variant}`} className="grid grid-cols-[56px_1fr] items-center gap-3 px-4 py-3 divider-b sm:px-5 md:grid-cols-[32px_1fr_60px_100px_100px_100px]">
                        <span className="hidden text-[13px] text-fg-subtle tabular-nums md:block">{n}</span>
                        <span className="flex min-w-0 items-center gap-3 max-md:contents">
                          <ProductImage label={img.get(it.productId) ?? it.name} ratio="1/1" className="w-14 shrink-0 rounded-md" />
                          <span className="flex min-w-0 flex-col">
                            <Link href={`/product/${it.productId}`} className="line-clamp-1 text-[14px] font-semibold hover:text-primary">{it.name}</Link>
                            <span className="text-[12px] text-fg-muted tabular-nums">{[it.variant, `Unit price ${money(it.unitPrice)}`].filter(Boolean).join(" · ")}</span>
                            <span className="text-[12.5px] tabular-nums md:hidden">Qty {it.qty} · <b>{money(it.unitPrice * it.qty)}</b>{disc ? <span className="text-success-700"> (−{money(disc)})</span> : null}</span>
                          </span>
                        </span>
                        <span className="hidden text-center tabular-nums md:block">{it.qty}</span>
                        <span className="hidden text-right tabular-nums md:block">{money((it.compareAt ?? it.unitPrice) * it.qty)}</span>
                        <span className={disc ? "hidden text-right text-success-700 tabular-nums md:block" : "hidden text-right text-fg-muted tabular-nums md:block"}>{disc ? `−${money(disc)}` : money(0)}</span>
                        <span className="hidden text-right font-semibold tabular-nums md:block">{money(it.unitPrice * it.qty)}</span>
                      </li>
                    );
                  })}
                </ul>
              </section>
            );
          })}
          <section className="flex flex-col gap-4 rounded-xl bg-surface p-5 shadow-xs sm:p-6 md:flex-row md:items-start md:justify-between">
            <div className="flex max-w-[420px] flex-col gap-2">
              {cancellable.length > 0 && (
                <>
                  <CancelPackages orderNumber={order.number} subIds={cancellable.map((s) => s.id)} label={blocked.length ? `Cancel ${pluralize(cancellable.length, "eligible package")}` : "Cancel order"} description={blocked.length ? `${blocked.map((s) => s.seller).join(" and ")} ${blocked.length > 1 ? "are" : "is"} already packing, so ${blocked.length > 1 ? "those packages" : "that package"} can’t be cancelled — you can return it after delivery.` : "Nothing has been charged yet — your payment authorization is released right away."} />
                  <span className="text-[12.5px] text-fg-muted">{blocked.length ? `${blocked.map((s) => s.seller).join(" and ")} ${blocked.length > 1 ? "are" : "is"} already packing your items, so ${blocked.length > 1 ? "those packages" : "that package"} can’t be cancelled.` : "Packages can be cancelled until the seller starts packing."}</span>
                </>
              )}
            </div>
            <dl className="flex w-full flex-col gap-2 text-[14px] md:w-[320px]">
              {[["Total items", String(t.itemsCount)], ["Item price", money(t.listTotal)], ["Item discount", `−${money(t.discount)}`], ["Subtotal", money(t.subtotal)], ["Coupon discount", `−${money(t.coupon)}`], ["Tax (8%)", money(t.tax)], ["Shipping", t.shipping ? money(t.shipping) : "Free"]].map(([k, v]) => (
                <div key={k} className="flex justify-between"><dt className="text-fg-muted">{k}</dt><dd className="font-semibold tabular-nums">{v}</dd></div>
              ))}
              <div className="flex justify-between pt-2 divider-t"><dt className="font-semibold">Total</dt><dd className="font-display text-price font-semibold tabular-nums">{money(t.total)}</dd></div>
            </dl>
          </section>
        </div>
      )}

      {tab === "sellers" && (
        <div className="grid gap-4 md:grid-cols-2">
          {order.subOrders.map((s) => {
            const m = meta.get(s.storeId);
            return (
              <section key={s.id} className="flex flex-col gap-4 rounded-xl bg-surface p-5 shadow-xs">
                <div className="flex items-center gap-3"><Avatar name={s.seller} label={m?.initials} tint={m?.tint} size={44} /><span className="flex flex-col"><span className="flex items-center gap-1 font-semibold">{s.seller}<BadgeCheck className="size-4 text-primary" aria-label="Verified seller" /></span><span className="text-[12.5px] text-fg-muted">{m?.city} · on Stoa since {m?.since}</span></span></div>
                <div className="grid grid-cols-3 gap-2 text-center">
                  {[[`★ ${m?.rating.toFixed(1) ?? "—"}`, "Rating"], [kfmt(m?.reviews ?? 0), "Reviews"], [String(m?.productCount ?? 0), "Products"]].map(([v, l]) => <div key={l} className="rounded-lg bg-surface-muted p-2.5"><b className="block tabular-nums">{v}</b><span className="text-[12px] text-fg-muted">{l}</span></div>)}
                </div>
                <span className="text-[13px] text-fg-muted">Fulfils #{s.id} · {pluralize(s.items.reduce((x, it) => x + it.qty, 0), "item")} · {money(subOrderSubtotal(s))}</span>
                {m && m.status === "Active" && <ButtonLink href={`/stores/${m.slug}`} variant="secondary" size="sm" className="self-start"><Store className="size-4" aria-hidden />Visit store</ButtonLink>}
              </section>
            );
          })}
        </div>
      )}

      {tab === "delivery" && (
        <div className="grid gap-4 md:grid-cols-2">
          {order.subOrders.map((s) => {
            const shipped = ["Out for delivery", "Delivered", "Returned"].includes(s.status);
            return (
              <section key={s.id} className="flex flex-col gap-3 rounded-xl bg-surface p-5 shadow-xs">
                <div className="flex items-center justify-between gap-2"><span className="flex flex-col"><span className="font-semibold">{s.seller}</span><span className="text-[12px] text-fg-muted">#{s.id}</span></span><StatusBadge status={subLabel(s)} /></div>
                {shipped ? (
                  <dl className="grid grid-cols-2 gap-3 text-[13.5px]">
                    <div><dt className="text-fg-muted">Carrier</dt><dd className="font-semibold">{s.carrier ?? "—"}</dd></div>
                    <div><dt className="text-fg-muted">Tracking</dt><dd className="font-mono font-semibold break-all">{s.tracking ?? "—"}</dd></div>
                    <div><dt className="text-fg-muted">Courier</dt><dd className="font-semibold">{s.courier ?? "—"}</dd></div>
                    <div><dt className="text-fg-muted">{s.status === "Delivered" ? "Delivered" : "Estimated arrival"}</dt><dd className="font-semibold">{s.status === "Delivered" && s.timeline[5] ? fmtDate(s.timeline[5]) : s.etaDate ? fmtDate(s.etaDate) : "—"}</dd></div>
                  </dl>
                ) : (
                  <span className="flex items-center gap-2 rounded-lg bg-surface-muted p-3 text-[13px] text-fg-muted"><Clock className="size-4 shrink-0" aria-hidden />{s.status === "Canceled" ? "Cancelled before shipping — no courier assigned." : `${s.seller} hasn’t shipped yet. Courier details appear once the package is handed over.`}</span>
                )}
              </section>
            );
          })}
        </div>
      )}

      {tab === "reviews" && (
        <section className="rounded-xl bg-surface px-5 shadow-xs sm:px-6">
          <ul>{reviewItems.map((r) => <ReviewRow key={r.productId} item={r} />)}</ul>
        </section>
      )}

      {tab === "track" && (
        <div className="grid gap-4 md:grid-cols-2">
          {order.subOrders.map((s) => (
            <section key={s.id} className="flex flex-col gap-4 rounded-xl bg-surface p-5 shadow-xs">
              <div className="flex items-center justify-between gap-2"><span className="flex flex-col"><span className="font-semibold">{s.seller}</span><span className="text-[12px] text-fg-muted">#{s.id}</span></span><StatusBadge status={subLabel(s)} /></div>
              <SubOrderTimeline sub={s} />
            </section>
          ))}
          <ButtonLink href={`${base}/track`} variant="secondary" className="self-start"><PackageSearch className="size-4" aria-hidden />Open live tracking</ButtonLink>
        </div>
      )}
    </div>
  );
}
