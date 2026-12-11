"use client";

import Link from "next/link";
import { useEffect, useRef, useState } from "react";
import { ChevronRight, Lock, Minus, Plus, ShoppingBag, Store, Trash2, Truck, X } from "lucide-react";
import { cart, useCart } from "@/features/cart/store";
import { Progress } from "@/components/ui/Progress";
import { money } from "@/lib/format";
import { FREE_SHIPPING_THRESHOLD } from "@/features/orders/calc";
import { cn } from "@/lib/utils";

export function CartButton() {
  const { active, count, subtotal, sellers } = useCart();
  const [open, setOpen] = useState(false);
  const [bump, setBump] = useState(false);
  const prev = useRef(count);
  const closeTimer = useRef<number | undefined>(undefined);
  const wrap = useRef<HTMLDivElement>(null);

  useEffect(() => {
    if (count > prev.current) {
      setBump(true);
      const t = window.setTimeout(() => setBump(false), 250);
      prev.current = count;
      return () => window.clearTimeout(t);
    }
    prev.current = count;
  }, [count]);

  useEffect(() => {
    if (!open) return;
    const onKey = (e: KeyboardEvent) => e.key === "Escape" && setOpen(false);
    const onDown = (e: MouseEvent) => wrap.current && !wrap.current.contains(e.target as Node) && setOpen(false);
    document.addEventListener("keydown", onKey);
    document.addEventListener("mousedown", onDown);
    return () => {
      document.removeEventListener("keydown", onKey);
      document.removeEventListener("mousedown", onDown);
    };
  }, [open]);


  const remaining = Math.max(0, FREE_SHIPPING_THRESHOLD - subtotal);
  const hoverable = () => typeof window !== "undefined" && window.matchMedia("(hover: hover) and (min-width: 768px)").matches;

  return (
    <div
      ref={wrap}
      className="relative"
      onClickCapture={(e) => { if ((e.target as HTMLElement).closest("a")) setOpen(false); }}
      onMouseEnter={() => { if (!hoverable()) return; window.clearTimeout(closeTimer.current); setOpen(true); }}
      onMouseLeave={() => { if (!hoverable()) return; closeTimer.current = window.setTimeout(() => setOpen(false), 180); }}
    >
      <button type="button" onClick={() => setOpen((o) => !o)} aria-haspopup="dialog" aria-expanded={open} className="flex h-11 items-center gap-2.5 rounded-full bg-neutral-900 pr-4 pl-3 text-fg-inverse hover:bg-neutral-800">
        <span className="relative">
          <ShoppingBag className="size-[19px]" aria-hidden />
          <span className={cn("absolute -top-2 -right-2.5 flex h-[18px] min-w-[18px] items-center justify-center rounded-full bg-accent-500 px-1 text-[11px] font-bold text-accent-900 tabular-nums transition-transform duration-200", bump && "scale-[1.3]")}>{count}</span>
        </span>
        <span className="hidden flex-col items-start leading-tight sm:flex">
          <span className="text-[11px] text-on-dark-70">Cart</span>
          <span className="text-[13.5px] font-semibold tabular-nums">{money(subtotal)}</span>
        </span>
        <span className="sr-only">{count} items, {money(subtotal)}</span>
      </button>
      {open && (
        <div role="dialog" aria-label="Shopping cart" className="fixed inset-x-3 top-[72px] z-50 animate-rise rounded-lg bg-surface shadow-xl md:absolute md:inset-x-auto md:top-[calc(100%+10px)] md:right-0 md:w-[380px]">
          <div className="flex items-center gap-3 p-4 divider-b">
            <span className="flex size-9 items-center justify-center rounded-full bg-primary-subtle text-primary"><ShoppingBag className="size-4" aria-hidden /></span>
            <span className="min-w-0 flex-1">
              <span className="block font-display text-[16px] font-semibold">Your cart</span>
              <span className="block text-[12.5px] text-fg-muted">{count} item{count === 1 ? "" : "s"} from {sellers} seller{sellers === 1 ? "" : "s"}</span>
            </span>
            <button type="button" onClick={() => setOpen(false)} aria-label="Close cart" className="flex size-9 items-center justify-center rounded-full hover:bg-surface-sunken"><X className="size-4" aria-hidden /></button>
          </div>
          {active.length ? (
            <>
              <ul className="flex max-h-[320px] flex-col overflow-auto p-2">
                {active.map((l) => (
                  <li key={`${l.productId}-${l.variant}`} className="flex items-center gap-3 rounded-md p-2">
                    <span aria-hidden className="ph size-14 shrink-0 rounded-sm" />
                    <span className="min-w-0 flex-1">
                      <span className="flex items-center gap-1 text-[11.5px] text-fg-muted"><Store className="size-3" aria-hidden />{l.seller}</span>
                      <span className="block truncate text-[13.5px] font-medium">{l.name}</span>
                      <span className="text-[13px] font-semibold tabular-nums">{money(l.price * l.qty)}{l.qty > 1 && <span className="ml-1.5 font-normal text-fg-subtle">{money(l.price)} each</span>}</span>
                    </span>
                    <span className="flex items-center gap-1 rounded-full bg-surface-sunken p-0.5">
                      <button type="button" onClick={() => cart.setQty(l.productId, l.variant, l.qty - 1)} aria-label={l.qty > 1 ? "Decrease quantity" : "Remove item"} className="flex size-7 items-center justify-center rounded-full hover:bg-surface">
                        {l.qty > 1 ? <Minus className="size-3.5" aria-hidden /> : <Trash2 className="size-3.5 text-error-500" aria-hidden />}
                      </button>
                      <span className="w-5 text-center text-[13px] font-semibold tabular-nums">{l.qty}</span>
                      <button type="button" onClick={() => cart.setQty(l.productId, l.variant, l.qty + 1)} disabled={l.maxQty != null && l.qty >= l.maxQty} aria-label="Increase quantity" className="flex size-7 items-center justify-center rounded-full hover:bg-surface disabled:opacity-40"><Plus className="size-3.5" aria-hidden /></button>
                    </span>
                  </li>
                ))}
              </ul>
              <div className="flex flex-col gap-2 px-4 py-3 divider-t">
                <span className="flex items-center gap-2 text-[12.5px] text-fg-muted"><Truck className="size-4 text-primary" aria-hidden /><span><b className="text-fg">{remaining > 0 ? money(remaining) : "Free delivery"}</b>{remaining > 0 ? " away from free delivery" : " unlocked on this order"}</span></span>
                <Progress value={Math.min(subtotal, FREE_SHIPPING_THRESHOLD)} max={FREE_SHIPPING_THRESHOLD} label="Progress to free delivery" className="h-1" />
              </div>
              <div className="flex flex-col gap-3 p-4 divider-t">
                <div className="flex items-center justify-between">
                  <span className="flex flex-col"><span className="text-[12px] text-fg-subtle">Subtotal</span><span className="font-display text-[20px] font-semibold tabular-nums">{money(subtotal)}</span></span>
                  <Link href="/cart" className="flex items-center gap-1 text-[13.5px] font-semibold text-primary hover:text-primary-hover">Expand cart<ChevronRight className="size-4" aria-hidden /></Link>
                </div>
                <Link href="/checkout" className="flex h-11 items-center justify-center gap-2 rounded-full bg-primary text-[14px] font-semibold text-primary-fg hover:bg-primary-hover"><Lock className="size-4" aria-hidden />Proceed to checkout</Link>
                <span className="text-center text-[12px] text-fg-subtle">One checkout for every seller · taxes calculated at checkout</span>
              </div>
            </>
          ) : (
            <div className="flex flex-col items-center gap-2 px-6 py-10 text-center">
              <span className="flex size-14 items-center justify-center rounded-full bg-surface-sunken text-fg-muted"><ShoppingBag className="size-6" aria-hidden /></span>
              <span className="font-display text-h4 font-semibold">Your cart is empty</span>
              <span className="max-w-[260px] text-small text-pretty text-fg-muted">Items from any seller land here — you’ll check out once.</span>
              <button type="button" onClick={() => setOpen(false)} className="mt-2 h-10 rounded-full bg-primary-subtle px-4 text-[14px] font-semibold text-primary hover:bg-brand-100">Continue shopping</button>
            </div>
          )}
        </div>
      )}
    </div>
  );
}
