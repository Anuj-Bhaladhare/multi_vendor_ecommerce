"use client";

import Link from "next/link";
import { useRouter } from "next/navigation";
import { useState } from "react";
import { ArrowLeft, ArrowRight, Check, CircleAlert, ReceiptText, ShoppingBag, UserPlus } from "lucide-react";
import { EmptyState } from "@/components/data/EmptyState";
import { Button } from "@/components/ui/Button";
import { Skeleton } from "@/components/ui/Skeleton";
import { useHydrated } from "@/features/cart/store";
import { pluralize } from "@/lib/utils";
import { addressLine, validateAddress, type AddressErrors, type CheckoutAddress } from "../address";
import { checkoutDraft, useCheckoutDraft } from "../store";
import { useCheckoutCart } from "../use-checkout-cart";
import { AddressFields } from "./AddressFields";
import { OrderSummary, SummarySkeleton, type SellerMeta } from "./CheckoutChrome";

export function CheckoutForm({ sellers }: { sellers: Record<string, SellerMeta> }) {
  const hydrated = useHydrated();
  const router = useRouter();
  const draft = useCheckoutDraft();
  const { selected, totals } = useCheckoutCart();
  const [tried, setTried] = useState(false);

  const shipErr: AddressErrors = tried ? validateAddress(draft.shipping) : {};
  const billErr: AddressErrors = tried && !draft.billingSame ? validateAddress(draft.billing) : {};
  const nErr = Object.keys(shipErr).length + Object.keys(billErr).length;
  const setShip = (p: Partial<CheckoutAddress>) => checkoutDraft.set({ shipping: { ...draft.shipping, ...p }, ready: false });
  const setBill = (p: Partial<CheckoutAddress>) => checkoutDraft.set({ billing: { ...draft.billing, ...p }, ready: false });

  const go = () => {
    setTried(true);
    const errs = Object.keys(validateAddress(draft.shipping)).length + (draft.billingSame ? 0 : Object.keys(validateAddress(draft.billing)).length);
    if (errs) {
      requestAnimationFrame(() => document.querySelector<HTMLElement>("[aria-invalid=true]")?.focus());
      return;
    }
    checkoutDraft.set({ ready: true });
    router.push("/checkout/payment");
  };

  if (!hydrated)
    return (
      <div aria-busy="true" aria-label="Loading checkout" className="grid gap-6 lg:grid-cols-[1fr_380px]">
        <Skeleton className="h-[640px] rounded-xl" />
        <SummarySkeleton />
      </div>
    );

  if (!selected.length)
    return (
      <div className="rounded-xl bg-surface shadow-xs">
        <EmptyState icon={ShoppingBag} title="Nothing to check out yet" description="Select at least one item in your cart to continue to shipping and billing." action={<><Link href="/cart" className="flex h-10 items-center rounded-full bg-primary px-4 text-[14px] font-semibold text-primary-fg">Back to cart</Link><Link href="/" className="flex h-10 items-center rounded-full bg-surface-sunken px-4 text-[14px] font-semibold">Continue shopping</Link></>} />
      </div>
    );

  return (
    <div className="grid items-start gap-6 lg:grid-cols-[1fr_380px]">
      <form noValidate onSubmit={(e) => { e.preventDefault(); go(); }} className="flex min-w-0 flex-col gap-4">
        {tried && nErr > 0 && (
          <div role="alert" className="flex items-center gap-2 rounded-lg bg-error-50 px-4 py-3 text-[14px] font-semibold text-error-700">
            <CircleAlert className="size-4 shrink-0" aria-hidden />{pluralize(nErr, "field")} need{nErr === 1 ? "s" : ""} attention before you can continue.
          </div>
        )}
        <section aria-labelledby="ship-h" className="flex flex-col gap-5 rounded-xl bg-surface p-5 shadow-xs sm:p-6">
          <div><h2 id="ship-h" className="text-h3">Shipping address</h2><p className="text-small text-fg-muted">One address — each seller ships their own package</p></div>
          <AddressFields idPrefix="ship" value={draft.shipping} errors={shipErr} onChange={setShip} />
        </section>
        <section className="flex items-start gap-3 rounded-xl bg-surface p-5 shadow-xs sm:p-6">
          <span className="flex size-9 shrink-0 items-center justify-center rounded-full bg-primary-subtle text-primary"><UserPlus className="size-4" aria-hidden /></span>
          <span className="flex flex-1 flex-col gap-0.5">
            <span className="font-semibold">Create a Stoa account with this info</span>
            <span className="text-small text-fg-muted">Track every seller’s package in one place and check out faster next time.</span>
          </span>
          <Link href="/register" className="shrink-0 text-[14px] font-semibold text-primary hover:text-primary-hover">Create account</Link>
        </section>
        <section aria-labelledby="bill-h" className="flex flex-col gap-5 rounded-xl bg-surface p-5 shadow-xs sm:p-6">
          <div className="flex flex-wrap items-center justify-between gap-3">
            <h2 id="bill-h" className="text-h3">Billing address</h2>
            <label className="flex cursor-pointer items-center gap-2 text-[14px] font-semibold">
              <button type="button" role="checkbox" aria-checked={draft.billingSame} onClick={() => checkoutDraft.set({ billingSame: !draft.billingSame, ready: false })} className={draft.billingSame ? "flex size-5 items-center justify-center rounded-xs bg-primary text-primary-fg" : "size-5 rounded-xs shadow-[inset_0_0_0_1.5px_var(--neutral-300)]"}>
                {draft.billingSame && <Check className="size-3.5" aria-hidden />}
              </button>
              Same as shipping address
            </label>
          </div>
          {draft.billingSame ? (
            <div className="flex items-center gap-3 rounded-lg bg-surface-muted p-4">
              <ReceiptText className="size-5 shrink-0 text-fg-muted" aria-hidden />
              <span className="flex min-w-0 flex-col text-[14px]"><span className="font-semibold">{draft.shipping.name || "Shipping contact"}</span><span className="truncate text-fg-muted">{addressLine(draft.shipping) || "Fill in the shipping address above"}</span></span>
            </div>
          ) : (
            <AddressFields idPrefix="bill" value={draft.billing} errors={billErr} onChange={setBill} />
          )}
        </section>
        <button type="submit" className="sr-only">Continue to payment</button>
      </form>
      <aside className="lg:sticky lg:top-[150px]">
        <OrderSummary totals={totals} sellers={sellers} showGroups>
          <Button size="lg" className="w-full" onClick={go}>Continue to payment<ArrowRight className="size-4" aria-hidden /></Button>
          <Link href="/cart" className="flex items-center justify-center gap-1.5 text-[14px] font-semibold text-fg-muted hover:text-fg"><ArrowLeft className="size-4" aria-hidden />Back to cart</Link>
        </OrderSummary>
      </aside>
    </div>
  );
}
