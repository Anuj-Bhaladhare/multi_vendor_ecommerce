"use client";

import Link from "next/link";
import { useRouter } from "next/navigation";
import { ArrowLeft, BadgeCheck, Bookmark, Check, ChevronRight, Info, Lock, Minus, Plus, ShoppingBag, Trash2, Truck } from "lucide-react";
import { ProductImage } from "@/components/commerce/ProductImage";
import { EmptyState } from "@/components/data/EmptyState";
import { Avatar } from "@/components/ui/Avatar";
import { Button } from "@/components/ui/Button";
import { Select } from "@/components/ui/Field";
import { Progress } from "@/components/ui/Progress";
import { Skeleton } from "@/components/ui/Skeleton";
import { toast } from "@/components/ui/Toaster";
import { cart, keyOf, prefsStore, useCart, useCartPrefs, useHydrated, type CartLine } from "@/features/cart/store";
import { money } from "@/lib/format";
import { cn, pluralize } from "@/lib/utils";
import { priceCart, SHIP_METHODS, shipCost, FREE_STANDARD_FROM, type ShipKey } from "../pricing";
import { OrderSummary, SummarySkeleton, type SellerMeta } from "./CheckoutChrome";

const NOTE_MAX = 300;

function Tick({ on, onClick, label }: { on: boolean; onClick: () => void; label: string }) {
  return (
    <button type="button" role="checkbox" aria-checked={on} aria-label={label} onClick={onClick} className={cn("flex size-5 shrink-0 items-center justify-center rounded-xs transition-colors", on ? "bg-primary text-primary-fg" : "bg-surface shadow-[inset_0_0_0_1.5px_var(--neutral-300)]")}>
      {on && <Check className="size-3.5" aria-hidden />}
    </button>
  );
}

export function CartView({ sellers }: { sellers: Record<string, SellerMeta> }) {
  const hydrated = useHydrated();
  const router = useRouter();
  const { active, saved } = useCart();
  const prefs = useCartPrefs();
  const isSel = (l: CartLine) => !prefs.deselected.includes(keyOf(l));
  const selected = active.filter(isSel);
  const totals = priceCart(selected, prefs.shipping);
  const allGroups = priceCart(active, prefs.shipping).groups;

  const setSel = (keys: string[], on: boolean) => prefsStore.set((p) => ({ ...p, deselected: on ? p.deselected.filter((k) => !keys.includes(k)) : [...new Set([...p.deselected, ...keys])] }));
  const setMethod = (storeId: string, m: ShipKey) => prefsStore.set((p) => ({ ...p, shipping: { ...p.shipping, [storeId]: m } }));
  const remove = (l: CartLine) => {
    cart.remove(l.productId, l.variant);
    toast(`Removed ${l.name}`, { action: { label: "Undo", onClick: () => cart.add(l, l.qty) } });
  };

  const head = !hydrated ? "Loading your cart…" : `${pluralize(active.reduce((a, l) => a + l.qty, 0), "item")} from ${pluralize(allGroups.length, "seller")} · ${totals.items} selected for checkout`;

  return (
    <div className="flex flex-col gap-6">
      <div className="flex flex-wrap items-baseline justify-between gap-2">
        <h1 className="text-h1">Shopping cart</h1>
        <span className="text-small text-fg-muted tabular-nums" aria-live="polite">{head}</span>
      </div>

      {!hydrated ? (
        <div aria-busy="true" aria-label="Loading your cart" className="grid gap-6 lg:grid-cols-[1fr_380px]">
          <div className="flex flex-col gap-4">{[0, 1].map((i) => <Skeleton key={i} className="h-[220px] rounded-xl" />)}</div>
          <SummarySkeleton />
        </div>
      ) : !active.length ? (
        <div className="flex flex-col gap-6">
          <div className="rounded-xl bg-surface shadow-xs">
            <EmptyState icon={ShoppingBag} title="Your cart is empty" description="Items from any of our independent sellers land here — and you still check out once." action={<><Link href="/" className="flex h-10 items-center rounded-full bg-primary px-4 text-[14px] font-semibold text-primary-fg hover:bg-primary-hover">Start shopping</Link><Link href="/stores" className="flex h-10 items-center rounded-full bg-surface-sunken px-4 text-[14px] font-semibold">Browse stores</Link></>} />
          </div>
          <SavedForLater lines={saved} />
        </div>
      ) : (
        <div className="grid items-start gap-6 lg:grid-cols-[1fr_380px]">
          <div className="flex min-w-0 flex-col gap-4">
            <div className="hidden items-center gap-4 rounded-xl bg-surface px-5 py-3 text-[12.5px] font-semibold text-fg-muted shadow-xs md:flex">
              <Tick on={selected.length === active.length} onClick={() => setSel(active.map(keyOf), selected.length !== active.length)} label="Select all items" />
              <span className="flex-1">Product</span>
              <span className="w-24 text-right">Unit price</span>
              <span className="w-[120px] text-center">Quantity</span>
              <span className="w-24 text-right">Total</span>
              <span className="w-9" />
            </div>
            {allGroups.map((g) => {
              const meta = sellers[g.storeId];
              const selLines = g.lines.filter(isSel);
              const selSale = selLines.reduce((a, l) => a + l.price * l.qty, 0);
              const left = Math.max(0, FREE_STANDARD_FROM - selSale);
              return (
                <section key={g.storeId} aria-label={g.seller} className="overflow-hidden rounded-xl bg-surface shadow-xs">
                  <header className="flex items-center gap-3 px-4 py-3 divider-b sm:px-5">
                    <Tick on={selLines.length === g.lines.length} onClick={() => setSel(g.lines.map(keyOf), selLines.length !== g.lines.length)} label={`Select all items from ${g.seller}`} />
                    <Avatar name={g.seller} label={meta?.initials} tint={meta?.tint} size={32} />
                    <span className="flex min-w-0 flex-1 flex-col">
                      <span className="flex items-center gap-1 font-semibold"><span className="truncate">{g.seller}</span><BadgeCheck className="size-4 shrink-0 text-primary" aria-label="Verified seller" /></span>
                      {meta && <span className="text-[12px] text-fg-muted">★ {meta.rating.toFixed(1)} · ships from {meta.city}</span>}
                    </span>
                    {meta && <Link href={`/stores/${meta.slug}`} className="flex shrink-0 items-center gap-0.5 text-[13px] font-semibold text-primary">Visit store<ChevronRight className="size-3.5" aria-hidden /></Link>}
                  </header>
                  <ul>
                    {g.lines.map((l) => (
                      <li key={keyOf(l)} className="flex items-start gap-3 px-4 py-4 divider-b sm:px-5 md:items-center md:gap-4">
                        <Tick on={isSel(l)} onClick={() => setSel([keyOf(l)], !isSel(l))} label={`Select ${l.name}`} />
                        <Link href={`/product/${l.productId}`} className="w-16 shrink-0 sm:w-20"><ProductImage label={l.imgLabel} ratio="1/1" className="rounded-md" /></Link>
                        <div className="flex min-w-0 flex-1 flex-col gap-1">
                          <Link href={`/product/${l.productId}`} className="line-clamp-2 text-[14px] font-semibold hover:text-primary">{l.name}</Link>
                          {l.variant && <span className="text-[12.5px] text-fg-muted">{l.variant}</span>}
                          {l.compareAt && <span className="w-fit rounded-full bg-accent-100 px-2 py-0.5 text-[11.5px] font-semibold text-accent-800">Save {money((l.compareAt - l.price) * l.qty)}</span>}
                          <div className="mt-1 flex items-center gap-3 md:hidden">
                            <Qty line={l} onRemove={() => remove(l)} />
                            <span className="ml-auto flex flex-col items-end"><b className="tabular-nums">{money(l.price * l.qty)}</b><span className="text-[11.5px] text-fg-subtle tabular-nums">{money(l.price)} each</span></span>
                          </div>
                          <div className="flex gap-3 text-[12.5px]">
                            <button type="button" onClick={() => cart.toggleSaved(l.productId, l.variant)} className="flex items-center gap-1 font-semibold text-fg-muted hover:text-fg"><Bookmark className="size-3.5" aria-hidden />Save for later</button>
                            <button type="button" onClick={() => remove(l)} className="flex items-center gap-1 font-semibold text-fg-muted hover:text-error-700 md:hidden"><Trash2 className="size-3.5" aria-hidden />Remove</button>
                          </div>
                        </div>
                        <span className="hidden w-24 flex-col items-end md:flex"><span className="font-semibold tabular-nums">{money(l.price)}</span>{l.compareAt && <s className="text-[12px] text-fg-subtle tabular-nums">{money(l.compareAt)}</s>}</span>
                        <span className="hidden w-[120px] justify-center md:flex"><Qty line={l} /></span>
                        <span className="hidden w-24 text-right font-semibold tabular-nums md:block">{money(l.price * l.qty)}</span>
                        <button type="button" onClick={() => remove(l)} aria-label={`Remove ${l.name}`} title="Remove" className="hidden size-9 items-center justify-center rounded-full text-fg-muted hover:bg-error-50 hover:text-error-700 md:flex"><Trash2 className="size-4" aria-hidden /></button>
                      </li>
                    ))}
                  </ul>
                  <footer className="flex flex-col gap-3 bg-surface-muted px-4 py-3 sm:flex-row sm:items-center sm:px-5">
                    <div className="flex min-w-0 flex-1 flex-col gap-1.5">
                      <span className="flex items-center gap-1.5 text-[13px] text-fg-muted">
                        <Truck className="size-4 shrink-0 text-primary" aria-hidden />
                        {!selLines.length ? <span>No items selected from this seller</span> : left ? <span><b className="text-fg tabular-nums">{money(left)}</b> more from {g.seller} for free standard delivery</span> : <span><b className="text-fg">Free standard delivery</b> unlocked from {g.seller}</span>}
                      </span>
                      <Progress value={Math.min(selSale, FREE_STANDARD_FROM)} max={FREE_STANDARD_FROM} label={`Progress to free delivery from ${g.seller}`} />
                    </div>
                    <label className="flex items-center gap-2 text-[13px]">
                      <span className="font-semibold">Delivery</span>
                      <Select compact value={g.method.key} onChange={(e) => setMethod(g.storeId, e.target.value as ShipKey)} aria-label={`Shipping method for ${g.seller}`} className="bg-surface">
                        {SHIP_METHODS.map((m) => { const c = shipCost(m, selSale); return <option key={m.key} value={m.key}>{m.label} · {c ? money(c) : "Free"} · {m.eta}</option>; })}
                      </Select>
                    </label>
                  </footer>
                </section>
              );
            })}
            <section className="flex flex-col gap-2 rounded-xl bg-surface p-4 shadow-xs sm:p-5">
              <label htmlFor="order-note" className="flex justify-between text-[14px] font-semibold">
                <span>Order note <span className="font-normal text-fg-subtle">(optional)</span></span>
                <span className="text-[12px] font-normal text-fg-subtle tabular-nums">{prefs.note.length}/{NOTE_MAX}</span>
              </label>
              <textarea id="order-note" value={prefs.note} maxLength={NOTE_MAX} onChange={(e) => prefsStore.set((p) => ({ ...p, note: e.target.value }))} rows={3} placeholder="Gift message, delivery instructions, or anything every seller should know" className="rounded-[var(--radius-sm)] bg-surface p-3 text-[14px] ring-field outline-none focus:ring-field-focus" />
              <span className="flex items-center gap-1.5 text-[12.5px] text-fg-subtle"><Info className="size-3.5" aria-hidden />Your note is shared with every seller in this order.</span>
            </section>
            <SavedForLater lines={saved} />
          </div>
          <aside className="lg:sticky lg:top-[150px]">
            <OrderSummary totals={totals} sellers={sellers}>
              <Button size="lg" className="w-full" aria-disabled={!selected.length} onClick={() => (selected.length ? router.push("/checkout") : toast("Select at least one item to check out", { tone: "error" }))}>
                <Lock className="size-4" aria-hidden />Proceed to checkout
              </Button>
              <Link href="/" className="flex items-center justify-center gap-1.5 text-[14px] font-semibold text-fg-muted hover:text-fg"><ArrowLeft className="size-4" aria-hidden />Continue shopping</Link>
            </OrderSummary>
          </aside>
        </div>
      )}
    </div>
  );
}

function Qty({ line, onRemove }: { line: CartLine; onRemove?: () => void }) {
  const atMax = line.maxQty !== null && line.qty >= line.maxQty;
  const dec = () => (line.qty <= 1 ? onRemove?.() ?? cart.setQty(line.productId, line.variant, 0) : cart.setQty(line.productId, line.variant, line.qty - 1));
  return (
    <span className="flex h-9 items-center rounded-full bg-surface-sunken">
      <button type="button" onClick={dec} aria-label={line.qty <= 1 ? `Remove ${line.name}` : "Decrease quantity"} className="flex size-9 items-center justify-center rounded-full hover:bg-surface-muted">{line.qty <= 1 ? <Trash2 className="size-3.5" aria-hidden /> : <Minus className="size-3.5" aria-hidden />}</button>
      <span className="w-7 text-center text-[14px] font-semibold tabular-nums" aria-live="polite" aria-label={`Quantity ${line.qty}`}>{line.qty}</span>
      <button type="button" onClick={() => cart.setQty(line.productId, line.variant, line.qty + 1)} disabled={atMax} aria-label="Increase quantity" title={atMax ? "No more in stock" : undefined} className="flex size-9 items-center justify-center rounded-full hover:bg-surface-muted disabled:opacity-40"><Plus className="size-3.5" aria-hidden /></button>
    </span>
  );
}

function SavedForLater({ lines }: { lines: CartLine[] }) {
  if (!lines.length) return null;
  return (
    <section aria-label="Saved for later" className="rounded-xl bg-surface p-4 shadow-xs sm:p-5">
      <h2 className="text-h4">Saved for later <span className="text-fg-subtle tabular-nums">({lines.length})</span></h2>
      <ul className="mt-3 flex flex-col">
        {lines.map((l) => (
          <li key={keyOf(l)} className="flex items-center gap-3 py-3 divider-b last:shadow-none">
            <ProductImage label={l.imgLabel} ratio="1/1" className="w-14 shrink-0 rounded-md" />
            <span className="flex min-w-0 flex-1 flex-col"><span className="truncate text-[14px] font-semibold">{l.name}</span><span className="text-[12px] text-fg-muted">{l.seller} · {money(l.price)}</span></span>
            <Button size="sm" variant="soft" onClick={() => cart.toggleSaved(l.productId, l.variant)}>Move to cart</Button>
            <button type="button" onClick={() => cart.remove(l.productId, l.variant)} aria-label={`Remove ${l.name}`} className="flex size-9 items-center justify-center rounded-full text-fg-muted hover:bg-surface-sunken"><Trash2 className="size-4" aria-hidden /></button>
          </li>
        ))}
      </ul>
    </section>
  );
}
