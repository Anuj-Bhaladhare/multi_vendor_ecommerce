import { Suspense } from "react";
import Link from "next/link";
import { ChevronLeft, ChevronRight, CreditCard, FileText, Info, MapPin, ReceiptText, SearchX, Store, Truck, UserRound } from "lucide-react";
import { EmptyState } from "@/components/data/EmptyState";
import { PageHeader } from "@/components/data/PageHeader";
import { PageSkeleton } from "@/components/data/TableSkeleton";
import { ProductImage } from "@/components/commerce/ProductImage";
import { Avatar } from "@/components/ui/Avatar";
import { Badge, StatusBadge } from "@/components/ui/Badge";
import { ButtonLink } from "@/components/ui/Button";
import { Card, CardHeader } from "@/components/ui/Card";
import { requireApprovedVendor } from "@/features/auth/session";
import { getStore } from "@/features/catalog/api";
import { getSubOrder, listSubOrders } from "@/features/orders/api";
import { COMMISSION_RATE, nextStatuses } from "@/features/orders/calc";
import { deliveryCode } from "@/features/orders/customer";
import { CopyButton } from "@/features/orders/components/OrderClientActions";
import { OrderStatusControl, PrintButton } from "@/features/orders/components/OrderStatusControl";
import { earningsOf } from "@/features/reports/calc";
import { fmtDateTime, money } from "@/lib/format";
import { toneFor } from "@/lib/status";
import { maskEmail } from "@/lib/utils";

export const metadata = { title: "Order details · Seller hub" };

export default function VendorOrderDetailPage({ params }: PageProps<"/vendor/orders/[id]">) {
  return (
    <Suspense fallback={<PageSkeleton />}>
      <OrderDetail params={params} />
    </Suspense>
  );
}

const ICON_BTN = "flex size-10 items-center justify-center rounded-full bg-surface-sunken text-fg-muted hover:bg-neutral-150 hover:text-fg aria-disabled:pointer-events-none aria-disabled:opacity-40";

async function OrderDetail({ params }: { params: PageProps<"/vendor/orders/[id]">["params"] }) {
  const [viewer, { id }] = await Promise.all([requireApprovedVendor(), params]);
  const [store, found, all] = await Promise.all([getStore(viewer.storeId), getSubOrder(viewer.storeId, Number(id)), listSubOrders({ storeId: viewer.storeId })]);
  const storeName = store?.name ?? "your store";
  if (!found) {
    return (
      <>
        <PageHeader title="Order details" />
        <Card><EmptyState icon={SearchX} title="We can’t find that order" description={`It may belong to another seller, or the link is out of date. You can only open orders placed with ${storeName}.`} action={<ButtonLink href="/vendor/orders" size="sm">Back to orders</ButtonLink>} /></Card>
      </>
    );
  }
  const { order, sub } = found;
  const idx = all.findIndex((r) => r.number === sub.number);
  const prev = all[idx + 1];
  const next = all[idx - 1];
  const listTotal = sub.items.reduce((a, it) => a + (it.compareAt ?? it.unitPrice) * it.qty, 0);
  const customerOrders = all.filter((r) => r.customerId === sub.customerId).length;
  const a = order.shippingAddress;
  const addressText = [a.name, a.phone, a.line1, a.line2, `${a.city}, ${a.state} ${a.zip}`, a.country].filter(Boolean).join("\n");
  const sellers = order.subOrders.length;

  return (
    <>
      <PageHeader
        title="Order details"
        description={<span className="inline-flex flex-wrap items-center gap-1.5">Order #{sub.number} · placed with<span className="inline-flex items-center gap-1 font-semibold text-fg"><Store className="size-4" aria-hidden />{storeName}</span></span>}
        actions={
          <>
            <Link href={prev ? `/vendor/orders/${prev.number}` : "#"} aria-disabled={!prev} aria-label="Previous order" title="Previous order" className={ICON_BTN}><ChevronLeft className="size-5" aria-hidden /></Link>
            <Link href={next ? `/vendor/orders/${next.number}` : "#"} aria-disabled={!next} aria-label="Next order" title="Next order" className={ICON_BTN}><ChevronRight className="size-5" aria-hidden /></Link>
          </>
        }
      />
      <div className="grid grid-cols-1 items-start gap-6 @min-[1000px]/main:grid-cols-[minmax(0,1fr)_360px]">
        <div className="flex min-w-0 flex-col gap-6">
          <Card>
            <CardHeader icon={ReceiptText} title={<span className="inline-flex items-center gap-2">Order #{sub.number}<StatusBadge status={sub.status} /></span>} description={fmtDateTime(sub.placedAt)} actions={<PrintButton />} />
            <div className="mb-4 flex flex-wrap items-center gap-x-6 gap-y-2 rounded-md bg-surface-muted px-4 py-3 text-[13.5px]">
              <span className="inline-flex items-center gap-1.5">Verification code <b className="font-mono tracking-widest">{deliveryCode(order)}</b><span title="The customer gives this code to the courier at delivery"><Info className="size-3.5 text-fg-subtle" aria-label="The customer gives this code to the courier at delivery" /></span></span>
              <span className="text-fg-muted">Stoa checkout <b className="text-fg">#{order.number}</b>{sellers > 1 ? ` · split across ${sellers} sellers. You only see your items.` : ""}</span>
            </div>
            <p className="mb-2 flex items-center justify-between text-[13.5px]"><span className="inline-flex items-center gap-1.5 font-semibold"><Store className="size-4" aria-hidden />Sold by {storeName}</span><span className="text-fg-muted">{sub.itemsCount} items</span></p>
            <ul className="flex flex-col">
              {sub.items.map((it) => {
                const disc = Math.max(0, (it.compareAt ?? it.unitPrice) - it.unitPrice) * it.qty;
                return (
                  <li key={it.productId + it.variant} className="flex items-center gap-3 py-3 divider-b last:shadow-none">
                    <ProductImage label="product shot" ratio="1/1" className="size-14 shrink-0 rounded-sm" />
                    <span className="flex min-w-0 flex-1 flex-col">
                      <span className="truncate text-[14px] font-semibold">{it.name}</span>
                      <span className="truncate text-[12.5px] text-fg-muted">{it.variant} · {it.sku}</span>
                      <span className="text-[12.5px] text-fg-muted tabular-nums">{money(it.compareAt ?? it.unitPrice)} × {it.qty}{disc ? <span className="text-accent-700"> · −{money(disc)}</span> : null}</span>
                    </span>
                    <span className="text-[14px] font-semibold tabular-nums">{money(it.unitPrice * it.qty)}</span>
                  </li>
                );
              })}
            </ul>
            <dl className="mt-4 ml-auto flex max-w-[380px] flex-col gap-2 rounded-md bg-surface-muted p-4 text-[13.5px]">
              {([["Item price", listTotal], ["Item discount", -sub.productDiscount], ["Subtotal", sub.subtotal], ["Coupon discount", -sub.couponShare], ["Sales tax", sub.tax], ["Shipping", sub.shipping]] as const).map(([l, val]) => (
                <div key={l} className="flex justify-between"><dt className="text-fg-muted">{l}</dt><dd className="tabular-nums">{val < 0 ? `−${money(-val)}` : money(val)}</dd></div>
              ))}
              <div className="flex justify-between pt-2 font-semibold divider-t"><dt>Total paid by customer</dt><dd className="tabular-nums">{money(sub.total - sub.couponShare)}</dd></div>
              <div className="flex justify-between text-fg-muted"><dt>Stoa commission ({Math.round(COMMISSION_RATE * 100)}%)</dt><dd className="tabular-nums">−{money(sub.commission)}</dd></div>
              <div className="flex justify-between text-[15px] font-semibold text-primary"><dt>Your payout</dt><dd className="tabular-nums">{money(earningsOf(sub))}</dd></div>
              <p className="text-[12px] text-fg-subtle">Paid to your Stripe account after delivery. Sales tax is remitted by Stoa.</p>
            </dl>
          </Card>
        </div>

        <div className="flex min-w-0 flex-col gap-6">
          <Card>
            <CardHeader icon={CreditCard} title="Payment" actions={<Badge tone={toneFor(sub.paymentStatus)}>{sub.paymentStatus}</Badge>} />
            <dl className="flex flex-col gap-2 text-[13.5px]">
              <div className="flex justify-between gap-3"><dt className="text-fg-muted">Method</dt><dd className="text-right">{order.paymentLabel} · Stripe</dd></div>
              <div className="flex justify-between gap-3"><dt className="text-fg-muted">Amount</dt><dd className="tabular-nums">{money(sub.total - sub.couponShare)}</dd></div>
            </dl>
          </Card>
          <Card>
            <CardHeader icon={Truck} title="Order & shipping" />
            <div className="flex flex-col gap-4">
              <OrderStatusControl number={sub.number} status={sub.status} next={nextStatuses(sub.status)} />
              <div className="flex items-center justify-between gap-3 text-[13.5px]"><span className="text-fg-muted">Payment status</span><span className="font-semibold">Managed by Stripe</span></div>
              <p className="flex gap-2 rounded-md bg-info-50 p-3 text-[13px] text-info-800"><Info className="mt-0.5 size-4 shrink-0" aria-hidden /><span><b>Stoa {sub.shippingMethod}</b> — chosen by the customer at checkout.{sub.tracking ? ` Tracking ${sub.carrier ?? ""} ${sub.tracking}.` : " Ship with this service so tracking syncs to their order."}</span></p>
            </div>
          </Card>
          <Card>
            <CardHeader icon={MapPin} title="Shipping address" actions={<CopyButton value={addressText} label="Copy" />} />
            <address className="text-[13.5px] whitespace-pre-line not-italic">{addressText}</address>
          </Card>
          <Card>
            <CardHeader icon={UserRound} title="Customer" />
            <div className="flex items-center gap-3">
              <Avatar name={sub.customerName} size={44} />
              <span className="flex min-w-0 flex-col text-[13.5px]">
                <span className="font-semibold">{sub.customerName}</span>
                <span className="text-fg-muted"><b className="text-fg">{customerOrders} {customerOrders === 1 ? "order" : "orders"}</b> from your store</span>
                <span className="truncate text-fg-subtle">{maskEmail(order.customerEmail)}</span>
              </span>
            </div>
          </Card>
          <Card>
            <CardHeader icon={FileText} title="Shop information" />
            <div className="flex items-center gap-3 text-[13.5px]">
              <Avatar name={storeName} label={store?.initials} size={44} />
              <span className="flex flex-col"><span className="font-semibold">{storeName}</span><span className="text-fg-muted"><b className="text-fg">{all.length}</b> orders served · {store?.city}</span></span>
            </div>
          </Card>
        </div>
      </div>
    </>
  );
}
