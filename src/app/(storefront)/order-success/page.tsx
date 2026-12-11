import type { Metadata } from "next";
import Link from "next/link";
import { Suspense } from "react";
import { ChevronRight, CircleCheck, CreditCard, PackageSearch, ReceiptText, ShieldCheck } from "lucide-react";
import { requireCustomer } from "@/features/auth/session";
import { PRODUCTS } from "@/features/catalog/mock";
import { ClearCartOnSuccess } from "@/features/checkout/components/ClearCartOnSuccess";
import { sellerMeta } from "@/features/checkout/sellers";
import { isStripeConfigured, StripeError, stripeRequest, type StripeCheckoutSession } from "@/features/checkout/stripe";
import { getCustomerOrder } from "@/features/orders/api";
import { orderTotals } from "@/features/orders/calc";
import { SubOrderCard } from "@/features/orders/components/SubOrderCard";
import { EmptyState } from "@/components/data/EmptyState";
import { ButtonLink } from "@/components/ui/Button";
import { Badge } from "@/components/ui/Badge";
import { Skeleton } from "@/components/ui/Skeleton";
import { fmtDateTime, money } from "@/lib/format";
import { pluralize } from "@/lib/utils";

export const metadata: Metadata = { title: "Order confirmation" };

type SP = Record<string, string | string[] | undefined>;
const one = (v: SP[string]) => (Array.isArray(v) ? v[0] : v) ?? "";

export default function OrderSuccessPage({ searchParams }: PageProps<"/order-success">) {
  return (
    <main className="mx-auto flex max-w-page flex-col gap-6 px-[var(--gutter)] pt-6">
      <Suspense fallback={<Confirming />}>
        <Result searchParams={searchParams} />
      </Suspense>
    </main>
  );
}

function Crumbs({ current }: { current: string }) {
  return (
    <nav aria-label="Breadcrumb">
      <ol className="flex items-center gap-1.5 text-small text-fg-muted">
        <li><Link href="/" className="hover:text-fg">Home</Link></li>
        <li className="flex items-center gap-1.5"><ChevronRight className="size-3.5" aria-hidden /><Link href="/account/orders" className="hover:text-fg">My orders</Link></li>
        <li className="flex items-center gap-1.5"><ChevronRight className="size-3.5" aria-hidden /><span aria-current="page" className="font-semibold text-fg">{current}</span></li>
      </ol>
    </nav>
  );
}

function Confirming() {
  return (
    <div aria-live="polite" aria-busy="true" className="flex flex-col items-center gap-3 rounded-xl bg-surface px-6 py-16 text-center shadow-xs">
      <Skeleton className="size-14 rounded-full" />
      <span className="text-h4">Confirming your payment…</span>
      <span className="max-w-[420px] text-small text-fg-muted">Stripe is confirming the charge. Please don’t close this page.</span>
    </div>
  );
}

function Failure({ title, body, code }: { title: string; body: string; code: string }) {
  return (
    <div role="alert" className="flex flex-col items-center gap-3 rounded-xl bg-surface px-6 py-14 text-center shadow-xs">
      <span className="flex size-14 items-center justify-center rounded-full bg-error-50 text-error-700"><CreditCard className="size-6" aria-hidden /></span>
      <h1 className="text-h3">{title}</h1>
      <p className="max-w-[440px] text-small text-pretty text-fg-muted">{body}</p>
      <div className="flex flex-wrap justify-center gap-2"><ButtonLink href="/checkout/payment">Back to payment</ButtonLink><ButtonLink href="/cart" variant="secondary">Go to cart</ButtonLink></div>
      <span className="font-mono text-[12px] text-fg-subtle">{code}</span>
    </div>
  );
}

async function Result({ searchParams }: { searchParams: Promise<SP> }) {
  const sp = await searchParams;
  const sessionId = one(sp.session_id);
  const orderParam = Number(one(sp.order));

  if (sessionId) {
    if (!/^cs_[A-Za-z0-9_]+$/.test(sessionId)) return <Failure title="We couldn’t find that payment" body="The confirmation link is invalid. No order was placed from it." code="invalid_session" />;
    if (!isStripeConfigured()) return <Failure title="Payments aren’t set up yet" body="This store isn’t connected to Stripe, so this payment can’t be confirmed." code="stripe_not_configured" />;
    let session: StripeCheckoutSession;
    try {
      session = await stripeRequest<StripeCheckoutSession>("GET", `/checkout/sessions/${sessionId}`, { expand: ["line_items"] });
    } catch (e) {
      return <Failure title="We couldn’t confirm your payment" body="We couldn’t reach Stripe to confirm this payment. If you were charged, your receipt from Stripe is on its way — try this page again in a moment." code={e instanceof StripeError ? e.code : "stripe_error"} />;
    }
    if (session.payment_status !== "paid") return <Failure title="Your payment didn’t go through" body="Stripe hasn’t confirmed this payment, so no order was placed and you haven’t been charged. Try another card or payment method." code={`payment_${session.payment_status}`} />;
    return (
      <>
        <ClearCartOnSuccess sessionId={session.id} />
        <Crumbs current="Payment confirmed" />
        <section className="flex flex-col gap-4 rounded-xl bg-surface p-6 shadow-xs">
          <Badge tone="success" dot className="w-fit">Paid · confirmed by Stripe</Badge>
          <h1 className="text-h1">Thank you{session.customer_details?.name ? `, ${session.customer_details.name.split(" ")[0]}` : ""}!</h1>
          <p className="text-fg-muted">Your payment of <b className="text-fg tabular-nums">{money(session.amount_total ?? 0)}</b> was confirmed on {fmtDateTime(new Date(session.created * 1000).toISOString())}. {session.metadata.packages ? `It ships as ${pluralize(Number(session.metadata.packages), "package")}, one per seller.` : ""} A receipt was sent to {session.customer_details?.email ?? "your email"}.</p>
          <ul className="flex flex-col">
            {session.line_items?.data.map((li, i) => (
              <li key={i} className="flex justify-between gap-3 py-2.5 text-[14px] divider-b"><span>{li.description} <span className="text-fg-subtle">× {li.quantity}</span></span><b className="tabular-nums">{money(li.amount_total)}</b></li>
            ))}
          </ul>
          <span className="font-mono text-[12px] text-fg-subtle">Stripe reference {session.id}</span>
          <div className="flex flex-wrap gap-2"><ButtonLink href="/account/orders">View my orders</ButtonLink><ButtonLink href="/" variant="secondary">Continue shopping</ButtonLink></div>
        </section>
      </>
    );
  }

  if (Number.isInteger(orderParam) && orderParam > 0) {
    const viewer = await requireCustomer();
    const order = await getCustomerOrder(viewer.id, orderParam);
    if (order && (order.paymentStatus === "Paid" || order.paymentStatus === "Authorized")) {
      const [sellers] = await Promise.all([sellerMeta()]);
      const t = orderTotals(order);
      const img = Object.fromEntries(PRODUCTS.map((p) => [p.id, p.imgLabel]));
      const a = order.shippingAddress;
      return (
        <>
          <Crumbs current={`Order #${order.number}`} />
          <section className="flex flex-wrap items-end justify-between gap-4">
            <div className="flex flex-col gap-2">
              <Badge tone="success" dot className="w-fit"><CircleCheck className="size-3.5" aria-hidden />Payment {order.paymentStatus.toLowerCase()} · {order.paymentLabel}</Badge>
              <h1 className="text-h1 tabular-nums">Order #{order.number}</h1>
              <span className="text-fg-muted">Placed {fmtDateTime(order.placedAt)} · {pluralize(order.subOrders.length, "package")} from {pluralize(order.subOrders.length, "seller")}</span>
            </div>
            <div className="flex gap-2">
              <ButtonLink href={`/account/orders/${order.number}`} variant="secondary"><ReceiptText className="size-4" aria-hidden />Order details</ButtonLink>
              <ButtonLink href={`/account/orders/${order.number}/track`}><PackageSearch className="size-4" aria-hidden />Track order</ButtonLink>
            </div>
          </section>
          <div className="grid items-start gap-6 lg:grid-cols-[1fr_360px]">
            <div className="flex flex-col gap-4">
              {order.subOrders.map((s) => <SubOrderCard key={s.id} sub={s} seller={sellers[s.storeId]} imgLabels={img} />)}
            </div>
            <aside className="flex flex-col gap-4">
              <section className="flex flex-col gap-1 rounded-xl bg-surface p-5 text-[14px] shadow-xs">
                <span className="text-caption font-semibold tracking-wide text-fg-muted uppercase">Delivery address</span>
                <span className="font-semibold">{a.name}</span>
                <span className="text-fg-muted">{[a.line1, a.line2, `${a.city}, ${a.state} ${a.zip}`, a.country].filter(Boolean).join(", ")}</span>
                <span className="text-fg-muted">{a.phone}</span>
              </section>
              <section className="flex flex-col gap-3 rounded-xl bg-surface p-5 text-[14px] shadow-xs">
                <span className="text-caption font-semibold tracking-wide text-fg-muted uppercase">Payment</span>
                <span className="flex items-center gap-2 font-semibold"><ShieldCheck className="size-4 text-primary" aria-hidden />{order.paymentLabel}</span>
                <dl className="flex flex-col gap-2">
                  {[["Subtotal", money(t.listTotal)], ["Shipping", t.shipping ? money(t.shipping) : "Free"], ["Discount", `−${money(t.discount + t.coupon)}`], ["Tax", money(t.tax)]].map(([k, v]) => (
                    <div key={k} className="flex justify-between"><dt className="text-fg-muted">{k}</dt><dd className="font-semibold tabular-nums">{v}</dd></div>
                  ))}
                  <div className="flex justify-between pt-2 divider-t"><dt className="font-semibold">Total paid</dt><dd className="font-display text-price font-semibold tabular-nums">{money(t.total)}</dd></div>
                </dl>
              </section>
            </aside>
          </div>
        </>
      );
    }
  }

  return (
    <>
      <Crumbs current="Order confirmation" />
      <div className="rounded-xl bg-surface shadow-xs">
        <EmptyState icon={ReceiptText} title="No recent order to show" description="Once you place an order, its confirmation and every seller’s shipment will appear here." action={<><ButtonLink href="/">Start shopping</ButtonLink><ButtonLink href="/cart" variant="secondary">Go to cart</ButtonLink></>} />
      </div>
    </>
  );
}
