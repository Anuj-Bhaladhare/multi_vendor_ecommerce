"use client";

import Link from "next/link";
import { useRef, useState, useTransition } from "react";
import { CalendarClock, Check, ChevronLeft, CircleAlert, CreditCard, ExternalLink, Lock, MapPin, ShieldCheck, ShoppingBag, Smartphone, Wallet, ArrowLeft } from "lucide-react";
import { EmptyState } from "@/components/data/EmptyState";
import { Button } from "@/components/ui/Button";
import { Skeleton } from "@/components/ui/Skeleton";
import { useHydrated } from "@/features/cart/store";
import { money } from "@/lib/format";
import { cn, pluralize } from "@/lib/utils";
import { startCheckout, type StartCheckoutResult } from "../actions";
import { addressLine, validateAddress } from "../address";
import { useCheckoutDraft } from "../store";
import { useCheckoutCart } from "../use-checkout-cart";
import { OrderSummary, SummarySkeleton, type SellerMeta } from "./CheckoutChrome";

type PayKey = "card" | "apple" | "google" | "klarna";

export function PaymentView({ sellers }: { sellers: Record<string, SellerMeta> }) {
  const hydrated = useHydrated();
  const draft = useCheckoutDraft();
  const { selected, prefs, totals } = useCheckoutCart();
  const [pay, setPay] = useState<PayKey>("card");
  const [agree, setAgree] = useState(false);
  const [agreeErr, setAgreeErr] = useState(false);
  const [result, setResult] = useState<Extract<StartCheckoutResult, { ok: false }> | null>(null);
  const [pending, start] = useTransition();
  const attempt = useRef<string>("");

  const options: { key: PayKey; icon: typeof CreditCard; label: string; sub: string }[] = [
    { key: "card", icon: CreditCard, label: "Credit or debit card", sub: "Visa, Mastercard, American Express, Discover" },
    { key: "apple", icon: Smartphone, label: "Apple Pay", sub: "Confirm with Face ID or Touch ID" },
    { key: "google", icon: Wallet, label: "Google Pay", sub: "Use a card saved to your Google account" },
    { key: "klarna", icon: CalendarClock, label: "Klarna · Pay in 4", sub: `4 interest-free payments of ${money(Math.ceil(totals.total / 4))}` },
  ];

  const place = () => {
    if (!agree) { setAgreeErr(true); return; }
    attempt.current ||= crypto.randomUUID();
    setResult(null);
    start(async () => {
      const res = await startCheckout({
        lines: selected.map((l) => ({ productId: l.productId, variant: l.variant, qty: l.qty })),
        shipping: prefs.shipping,
        address: draft.shipping,
        agreed: agree,
        attemptId: attempt.current,
      });
      if (res.ok) window.location.assign(res.url);
      else { setResult(res); attempt.current = ""; }
    });
  };

  if (!hydrated)
    return (
      <div aria-busy="true" aria-label="Loading payment" className="grid gap-6 lg:grid-cols-[1fr_380px]">
        <Skeleton className="h-[560px] rounded-xl" />
        <SummarySkeleton />
      </div>
    );

  if (!selected.length)
    return (
      <div className="rounded-xl bg-surface shadow-xs">
        <EmptyState icon={ShoppingBag} title="Nothing to pay for" description="Your cart has no selected items. Add something, then come back to pay." action={<><Link href="/cart" className="flex h-10 items-center rounded-full bg-primary px-4 text-[14px] font-semibold text-primary-fg">Back to cart</Link><Link href="/" className="flex h-10 items-center rounded-full bg-surface-sunken px-4 text-[14px] font-semibold">Continue shopping</Link></>} />
      </div>
    );

  if (!draft.ready || Object.keys(validateAddress(draft.shipping)).length)
    return (
      <div className="rounded-xl bg-surface shadow-xs">
        <EmptyState icon={MapPin} title="Add your shipping details first" description="We need a delivery address before you can pay." action={<Link href="/checkout" className="flex h-10 items-center rounded-full bg-primary px-4 text-[14px] font-semibold text-primary-fg">Go to shipping</Link>} />
      </div>
    );

  const walletName = pay === "apple" ? "Apple Pay" : pay === "google" ? "Google Pay" : pay === "klarna" ? "Klarna" : "";

  return (
    <div className="grid items-start gap-6 lg:grid-cols-[1fr_380px]">
      <section aria-labelledby="pay-h" className="flex min-w-0 flex-col gap-5 rounded-xl bg-surface p-5 shadow-xs sm:p-6">
        <div className="flex items-center justify-between">
          <h2 id="pay-h" className="text-h3">Payment method</h2>
          <Link href="/checkout" className="flex items-center gap-1 text-[14px] font-semibold text-fg-muted hover:text-fg"><ChevronLeft className="size-4" aria-hidden />Go back</Link>
        </div>
        <div className="flex items-center gap-3 rounded-lg bg-surface-muted p-4">
          <span className="flex size-9 shrink-0 items-center justify-center rounded-full bg-surface text-primary shadow-xs"><MapPin className="size-4" aria-hidden /></span>
          <span className="flex min-w-0 flex-1 flex-col text-[14px]"><span className="text-[12px] text-fg-subtle">Shipping to</span><span className="font-semibold">{draft.shipping.name}</span><span className="truncate text-fg-muted">{addressLine(draft.shipping)}</span></span>
          <Link href="/checkout" className="text-[14px] font-semibold text-primary">Edit</Link>
        </div>
        <span id="pay-label" className="text-[14px] font-semibold">Select a payment method to proceed</span>
        <div role="radiogroup" aria-labelledby="pay-label" className="flex flex-col gap-2.5">
          {options.map((o) => {
            const on = pay === o.key;
            return (
              <button key={o.key} type="button" role="radio" aria-checked={on} onClick={() => setPay(o.key)} className={cn("flex items-center gap-3 rounded-lg p-4 text-left transition-shadow", on ? "bg-primary-subtle ring-selected" : "bg-surface ring-field hover:bg-surface-muted")}>
                <span className={cn("flex size-5 shrink-0 items-center justify-center rounded-full", on ? "bg-primary" : "shadow-[inset_0_0_0_1.5px_var(--neutral-300)]")}>{on && <span className="size-2 rounded-full bg-primary-fg" />}</span>
                <span className="flex size-9 shrink-0 items-center justify-center rounded-md bg-surface shadow-xs"><o.icon className="size-4" aria-hidden /></span>
                <span className="flex min-w-0 flex-1 flex-col"><span className="font-semibold">{o.label}</span><span className="text-[12.5px] text-fg-muted">{o.sub}</span></span>
              </button>
            );
          })}
        </div>
        <div className="flex items-start gap-2.5 rounded-lg bg-info-50 p-4 text-[13.5px] text-info-800">
          <ExternalLink className="mt-0.5 size-4 shrink-0" aria-hidden />
          <span>{pay === "card" ? "You’ll enter your card on Stripe’s secure checkout page after you place your order." : `You’ll confirm with ${walletName} in a secure Stripe window after you place your order.`}</span>
        </div>
        {result && (
          <div role="alert" className="flex items-start gap-2.5 rounded-lg bg-error-50 p-4 text-[13.5px] text-error-800">
            <CircleAlert className="mt-0.5 size-4 shrink-0" aria-hidden />
            <span className="flex flex-col gap-1">
              <b>{result.title}</b>
              <span>{result.message}</span>
              {result.problems?.map((p) => <span key={p}>• {p}</span>)}
              {result.code === "cart_changed" && <Link href="/cart" className="font-semibold underline">Review cart</Link>}
              {result.code === "address" && <Link href="/checkout" className="font-semibold underline">Back to shipping</Link>}
            </span>
          </div>
        )}
        <div className="flex items-center gap-2.5 rounded-lg bg-surface-muted p-4 text-[13px] text-fg-muted">
          <ShieldCheck className="size-4 shrink-0 text-primary" aria-hidden />
          <span className="flex-1">Payments are processed by Stripe. Stoa never sees or stores your card number.</span>
          <span className="shrink-0 text-[12px] font-semibold">Powered by Stripe</span>
        </div>
      </section>
      <aside className="lg:sticky lg:top-[150px]">
        <OrderSummary totals={totals} sellers={sellers} showGroups>
          <div className="flex flex-col gap-1.5">
            <label className="flex cursor-pointer items-start gap-2.5 text-[13px] text-fg-muted">
              <button type="button" role="checkbox" aria-checked={agree} aria-invalid={agreeErr && !agree} aria-label="Agree to terms" onClick={() => { setAgree(!agree); setAgreeErr(false); }} className={agree ? "mt-0.5 flex size-5 shrink-0 items-center justify-center rounded-xs bg-primary text-primary-fg" : cn("mt-0.5 size-5 shrink-0 rounded-xs", agreeErr ? "shadow-[inset_0_0_0_1.5px_var(--error-500)]" : "shadow-[inset_0_0_0_1.5px_var(--neutral-300)]")}>
                {agree && <Check className="size-3.5" aria-hidden />}
              </button>
              <span>I agree to Stoa’s Terms &amp; conditions, Privacy policy and Refund policy.</span>
            </label>
            {agreeErr && !agree && <span role="alert" className="flex items-center gap-1.5 text-[12.5px] text-error-700"><CircleAlert className="size-3.5" aria-hidden />Please accept the terms to place your order.</span>}
          </div>
          <Button size="lg" className="w-full" onClick={place} disabled={pending} aria-busy={pending}>
            <Lock className="size-4" aria-hidden />{pending ? "Connecting to Stripe…" : `Place order · ${money(totals.total)}`}
          </Button>
          <span className="flex items-center justify-center gap-1.5 text-[12.5px] text-fg-subtle"><Lock className="size-3" aria-hidden />One payment, split securely between {pluralize(totals.groups.length, "seller")}</span>
          <Link href="/" className="flex items-center justify-center gap-1.5 text-[14px] font-semibold text-fg-muted hover:text-fg"><ArrowLeft className="size-4" aria-hidden />Continue shopping</Link>
        </OrderSummary>
      </aside>
    </div>
  );
}
