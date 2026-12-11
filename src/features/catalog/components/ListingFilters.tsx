"use client";

import { useState } from "react";
import { ArrowRight, ArrowUpDown, BadgeCheck, Check, ListFilter, SlidersHorizontal, X } from "lucide-react";
import { Dialog } from "@/components/ui/Dialog";
import { Select } from "@/components/ui/Field";
import { Avatar, type AvatarTint } from "@/components/ui/Avatar";
import { useQueryState } from "@/lib/use-query-state";
import { cn } from "@/lib/utils";
import { PRICE_MAX, QUICK, SORTS } from "../listing";

export interface FacetOption {
  value: string;
  count: number;
}
export interface SellerFacet extends FacetOption {
  initials: string;
  rating: number;
  tint: AvatarTint;
}

export interface ListingFiltersProps {
  kinds: string[];
  brands: FacetOption[];
  sellers: SellerFacet[];
  resultCount: number;
  /** "sidebar" = desktop aside (≥1100px); "sheet" = Filters button + drawer below that. */
  mode: "sidebar" | "sheet";
  hideSellers?: boolean;
}

/** Sort + quick filter controls in the page header. */
export function ListingSortControls() {
  const { get, set } = useQueryState();
  return (
    <div className="flex flex-wrap gap-2">
      <label className="flex items-center gap-2 rounded-full bg-surface pl-3.5 shadow-xs">
        <ArrowUpDown className="size-4 text-fg-subtle" aria-hidden />
        <span className="text-[13px] text-fg-muted">Sort by</span>
        <Select compact value={get("sort", "rec")} onChange={(e) => set({ sort: e.target.value === "rec" ? null : e.target.value })} className="bg-transparent pl-1" aria-label="Sort by">
          {SORTS.map(([v, l]) => <option key={v} value={v}>{l}</option>)}
        </Select>
      </label>
      <label className="flex items-center gap-2 rounded-full bg-surface pl-3.5 shadow-xs">
        <ListFilter className="size-4 text-fg-subtle" aria-hidden />
        <span className="text-[13px] text-fg-muted">Show</span>
        <Select compact value={get("quick", "all")} onChange={(e) => set({ quick: e.target.value === "all" ? null : e.target.value })} className="bg-transparent pl-1" aria-label="Show">
          {QUICK.map(([v, l]) => <option key={v} value={v}>{l}</option>)}
        </Select>
      </label>
    </div>
  );
}

function FilterBody({ kinds, brands, sellers, hideSellers }: Omit<ListingFiltersProps, "resultCount" | "mode">) {
  const { get, set } = useQueryState();
  const selBrands = get("brand").split(",").filter(Boolean);
  const selSellers = get("seller").split(",").filter(Boolean);
  const [min, setMin] = useState(get("min", "0"));
  const [max, setMax] = useState(get("max", String(PRICE_MAX)));
  const [brandQ, setBrandQ] = useState("");
  const [sellerQ, setSellerQ] = useState("");
  const toggle = (key: "brand" | "seller", cur: string[], v: string) => {
    const next = cur.includes(v) ? cur.filter((x) => x !== v) : [...cur, v];
    set({ [key]: next.join(",") || null });
  };
  const applyPrice = () => {
    const lo = Math.max(0, Number(min) || 0);
    const hi = Math.max(lo, Number(max) || PRICE_MAX);
    set({ min: lo > 0 ? lo : null, max: hi < PRICE_MAX ? hi : null });
  };
  const b = brands.filter((x) => x.value.toLowerCase().includes(brandQ.toLowerCase()));
  const s = sellers.filter((x) => x.value.toLowerCase().includes(sellerQ.toLowerCase()));

  return (
    <div className="flex flex-col gap-6">
      <label className="flex flex-col gap-2">
        <span className="text-[14px] font-semibold">Product type</span>
        <Select value={get("kind")} onChange={(e) => set({ kind: e.target.value || null })} className="h-11">
          <option value="">All types</option>
          {kinds.map((k) => <option key={k} value={k}>{k}</option>)}
        </Select>
      </label>
      <fieldset className="flex flex-col gap-2">
        <legend className="mb-2 flex w-full justify-between text-[14px] font-semibold">Price<span className="font-normal text-fg-muted tabular-nums">${get("min", "0")} – ${get("max", String(PRICE_MAX))}{get("max") ? "" : "+"}</span></legend>
        <div className="flex items-end gap-2">
          {[["Min", min, setMin], ["Max", max, setMax]].map(([l, v, setter]) => (
            <label key={l as string} className="flex min-w-0 flex-1 flex-col gap-1 text-[12px] text-fg-subtle">
              {l as string}
              <span className="flex h-10 items-center rounded-[var(--radius-sm)] bg-surface px-3 ring-field focus-within:ring-field-focus">
                <span className="text-fg-subtle">$</span>
                <input inputMode="numeric" value={v as string} onChange={(e) => (setter as (x: string) => void)(e.target.value.replace(/\D/g, ""))} onKeyDown={(e) => e.key === "Enter" && applyPrice()} className="w-full min-w-0 bg-transparent pl-1 text-[14px] text-fg outline-none tabular-nums" />
              </span>
            </label>
          ))}
          <button type="button" onClick={applyPrice} aria-label="Apply price" className="flex size-10 shrink-0 items-center justify-center rounded-full bg-primary text-primary-fg hover:bg-primary-hover"><ArrowRight className="size-4" aria-hidden /></button>
        </div>
      </fieldset>
      <fieldset className="flex flex-col gap-2">
        <legend className="mb-2 text-[14px] font-semibold">Brands</legend>
        <input type="search" value={brandQ} onChange={(e) => setBrandQ(e.target.value)} placeholder="Search brands" aria-label="Search brands" className="h-9 rounded-full bg-surface-sunken px-3.5 text-[13px] outline-none focus:shadow-[0_0_0_2px_var(--ring)]" />
        <div className="flex max-h-[220px] flex-col overflow-auto">
          {b.map((x) => <CheckRow key={x.value} label={x.value} count={x.count} on={selBrands.includes(x.value)} onClick={() => toggle("brand", selBrands, x.value)} />)}
          {!b.length && <span className="py-2 text-[13px] text-fg-muted">No brands match “{brandQ}”.</span>}
        </div>
      </fieldset>
      {!hideSellers && <fieldset className="flex flex-col gap-2">
        <legend className="mb-2 flex w-full justify-between text-[14px] font-semibold">Sellers<span className="font-normal text-fg-subtle">Independent stores</span></legend>
        <input type="search" value={sellerQ} onChange={(e) => setSellerQ(e.target.value)} placeholder="Search sellers" aria-label="Search sellers" className="h-9 rounded-full bg-surface-sunken px-3.5 text-[13px] outline-none focus:shadow-[0_0_0_2px_var(--ring)]" />
        <div className="flex max-h-[260px] flex-col overflow-auto">
          {s.map((x) => (
            <CheckRow key={x.value} label={x.value} count={x.count} on={selSellers.includes(x.value)} onClick={() => toggle("seller", selSellers, x.value)}>
              <Avatar name={x.value} label={x.initials} tint={x.tint} size={26} />
              <span className="min-w-0 flex-1"><span className="flex items-center gap-1 truncate">{x.value}<BadgeCheck className="size-3.5 shrink-0 text-primary" aria-hidden /></span><span className="block text-[11.5px] font-normal text-fg-subtle">★ {x.rating.toFixed(1)} seller rating</span></span>
            </CheckRow>
          ))}
          {!s.length && <span className="py-2 text-[13px] text-fg-muted">No sellers match “{sellerQ}”.</span>}
        </div>
      </fieldset>}
    </div>
  );
}

function CheckRow({ label, count, on, onClick, children }: { label: string; count: number; on: boolean; onClick: () => void; children?: React.ReactNode }) {
  return (
    <button type="button" role="checkbox" aria-checked={on} onClick={onClick} className="flex min-h-10 items-center gap-2.5 rounded-sm px-1.5 py-1 text-left text-[13.5px] hover:bg-surface-muted">
      <span className={cn("flex size-[18px] shrink-0 items-center justify-center rounded-xs", on ? "bg-primary text-primary-fg" : "bg-surface shadow-[inset_0_0_0_1.5px_var(--neutral-300)]")}>{on && <Check className="size-3" aria-hidden />}</span>
      {children ?? <span className={cn("flex-1 truncate", on && "font-semibold")}>{label}</span>}
      <span className="text-[12px] text-fg-subtle tabular-nums">{count}</span>
    </button>
  );
}

export function ListingFilters({ mode, resultCount, ...body }: ListingFiltersProps) {
  const [open, setOpen] = useState(false);
  const { get, set } = useQueryState();
  const keys = ["kind", "brand", "seller", "min", "max", "quick", "q"];
  const active = keys.filter((k) => get(k)).length;
  const reset = () => set(Object.fromEntries(keys.map((k) => [k, null])));
  if (mode === "sidebar")
    return (
      <aside aria-label="Filters" className="hidden w-[280px] shrink-0 self-start rounded-xl bg-surface p-5 shadow-xs nav:sticky nav:top-[150px] nav:block">
        <div className="mb-5 flex items-center justify-between">
          <span className="font-display text-h4 font-semibold">Filter by</span>
          {active > 0 && <button type="button" onClick={reset} className="text-[13px] font-semibold text-primary">Reset</button>}
        </div>
        <FilterBody {...body} />
      </aside>
    );
  return (
    <>
      <button type="button" onClick={() => setOpen(true)} className="flex h-10 items-center gap-2 rounded-full bg-surface px-4 text-[14px] font-semibold shadow-xs nav:hidden">
        <SlidersHorizontal className="size-4" aria-hidden />Filters
        {active > 0 && <span className="rounded-full bg-primary px-1.5 text-[11px] text-primary-fg tabular-nums">{active}</span>}
      </button>
      <Dialog open={open} onClose={() => setOpen(false)} label="Filters" variant="left" showClose={false}>
        <div className="flex min-h-dvh flex-col">
          <div className="flex items-center justify-between p-5 divider-b">
            <span className="font-display text-h4 font-semibold">Filter by</span>
            <button type="button" onClick={() => setOpen(false)} aria-label="Close filters" className="flex size-10 items-center justify-center rounded-full hover:bg-surface-sunken"><X className="size-5" aria-hidden /></button>
          </div>
          <div className="flex-1 overflow-auto p-5"><FilterBody {...body} /></div>
          <div className="flex gap-2 p-4 divider-t">
            <button type="button" onClick={reset} className="h-11 flex-1 rounded-full bg-surface-sunken text-[14px] font-semibold">Reset</button>
            <button type="button" onClick={() => setOpen(false)} className="h-11 flex-1 rounded-full bg-primary text-[14px] font-semibold text-primary-fg tabular-nums">Show {resultCount} results</button>
          </div>
        </div>
      </Dialog>
    </>
  );
}

export function ActiveFilterChips() {
  const { get, set } = useQueryState();
  const chips: { label: string; clear: () => void }[] = [];
  if (get("q")) chips.push({ label: `“${get("q")}”`, clear: () => set({ q: null }) });
  if (get("kind")) chips.push({ label: get("kind"), clear: () => set({ kind: null }) });
  if (get("min") || get("max")) chips.push({ label: `$${get("min", "0")}–$${get("max", String(PRICE_MAX))}`, clear: () => set({ min: null, max: null }) });
  if (get("quick")) chips.push({ label: QUICK.find(([k]) => k === get("quick"))?.[1] ?? get("quick"), clear: () => set({ quick: null }) });
  for (const k of ["brand", "seller"] as const) {
    const cur = get(k).split(",").filter(Boolean);
    for (const v of cur) chips.push({ label: v, clear: () => set({ [k]: cur.filter((x) => x !== v).join(",") || null }) });
  }
  if (!chips.length) return null;
  return (
    <div className="flex flex-wrap items-center gap-2">
      <span className="text-[13px] text-fg-muted">Active filters</span>
      {chips.map((c) => (
        <button key={c.label} type="button" onClick={c.clear} aria-label={`Remove filter ${c.label}`} className="flex h-8 items-center gap-1.5 rounded-full bg-primary-subtle px-3 text-[13px] font-semibold text-primary hover:bg-brand-100">{c.label}<X className="size-3.5" aria-hidden /></button>
      ))}
      <button type="button" onClick={() => set({ q: null, kind: null, brand: null, seller: null, min: null, max: null, quick: null })} className="text-[13px] font-semibold text-fg-muted hover:text-fg">Clear all</button>
    </div>
  );
}

export function ListingPagination({ page, pages }: { page: number; pages: number }) {
  const { set } = useQueryState();
  if (pages <= 1) return null;
  return (
    <nav aria-label="Pagination" className="flex justify-center gap-1 pt-4">
      {Array.from({ length: pages }, (_, i) => i + 1).map((n) => (
        <button key={n} type="button" onClick={() => { set({ page: n === 1 ? null : n }, { resetPage: false }); window.scrollTo({ top: 0, behavior: "smooth" }); }} aria-current={n === page ? "page" : undefined} className={cn("h-10 min-w-10 rounded-full px-3 text-[14px] font-semibold tabular-nums", n === page ? "bg-primary text-primary-fg" : "bg-surface shadow-xs hover:bg-surface-muted")}>{n}</button>
      ))}
    </nav>
  );
}

export function ResetFiltersButton() {
  const { set } = useQueryState();
  return <button type="button" onClick={() => set({ q: null, kind: null, brand: null, seller: null, min: null, max: null, quick: null })} className="h-10 rounded-full bg-primary px-4 text-[14px] font-semibold text-primary-fg hover:bg-primary-hover">Clear all filters</button>;
}
