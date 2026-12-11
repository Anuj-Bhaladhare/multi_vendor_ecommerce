"use client";

import { useState } from "react";
import { ArrowUpDown, Check, ListFilter, Search, SlidersHorizontal, X } from "lucide-react";
import { Dialog } from "@/components/ui/Dialog";
import { Select } from "@/components/ui/Field";
import { useQueryState } from "@/lib/use-query-state";
import { cn } from "@/lib/utils";

export const STORE_SORTS = [["rec", "Recommended"], ["rating", "Top rated"], ["products", "Most products"], ["new", "Newest stores"], ["az", "Name A–Z"]] as const;
export const STORE_SHOW = [["all", "All stores"], ["open", "Open now"], ["top", "Top rated 4.8★+"], ["new", "New on Stoa"]] as const;

export interface StoreFiltersProps {
  categories: { slug: string; name: string; count: number }[];
  brands: { value: string; count: number }[];
  resultCount: number;
  mode: "sidebar" | "sheet";
}

const KEYS = ["q", "sort", "show", "cat", "brand"];

function Body({ categories, brands }: Pick<StoreFiltersProps, "categories" | "brands">) {
  const { get, set } = useQueryState();
  const [brandQ, setBrandQ] = useState("");
  const selBrands = get("brand").split(",").filter(Boolean);
  const b = brands.filter((x) => x.value.toLowerCase().includes(brandQ.toLowerCase()));
  return (
    <div className="flex flex-col gap-6">
      <label className="flex flex-col gap-2">
        <span className="text-[14px] font-semibold">Sort stores</span>
        <span className="flex items-center gap-2 rounded-[var(--radius-sm)] bg-surface pl-3 ring-field">
          <ArrowUpDown className="size-4 text-fg-subtle" aria-hidden />
          <Select compact value={get("sort", "rec")} onChange={(e) => set({ sort: e.target.value === "rec" ? null : e.target.value })} wrapperClassName="flex-1" className="h-10 w-full bg-transparent">
            {STORE_SORTS.map(([v, l]) => <option key={v} value={v}>{l}</option>)}
          </Select>
        </span>
      </label>
      <label className="flex flex-col gap-2">
        <span className="text-[14px] font-semibold">Store type</span>
        <span className="flex items-center gap-2 rounded-[var(--radius-sm)] bg-surface pl-3 ring-field">
          <ListFilter className="size-4 text-fg-subtle" aria-hidden />
          <Select compact value={get("show", "all")} onChange={(e) => set({ show: e.target.value === "all" ? null : e.target.value })} wrapperClassName="flex-1" className="h-10 w-full bg-transparent">
            {STORE_SHOW.map(([v, l]) => <option key={v} value={v}>{l}</option>)}
          </Select>
        </span>
      </label>
      <fieldset className="flex flex-col">
        <legend className="mb-2 text-[14px] font-semibold">Categories</legend>
        {categories.map((c) => {
          const on = get("cat") === c.slug;
          return (
            <button key={c.slug} type="button" aria-pressed={on} onClick={() => set({ cat: on ? null : c.slug })} className="flex min-h-10 items-center gap-2.5 rounded-sm px-1.5 text-left text-[13.5px] hover:bg-surface-muted">
              <span className={cn("flex size-[18px] items-center justify-center rounded-full", on ? "bg-primary" : "shadow-[inset_0_0_0_1.5px_var(--neutral-300)]")}>{on && <span className="size-1.5 rounded-full bg-primary-fg" />}</span>
              <span className={cn("flex-1", on && "font-semibold")}>{c.name}</span>
              <span className="text-[12px] text-fg-subtle tabular-nums">{c.count}</span>
            </button>
          );
        })}
      </fieldset>
      <fieldset className="flex flex-col gap-2">
        <legend className="mb-2 text-[14px] font-semibold">Brands</legend>
        <input type="search" value={brandQ} onChange={(e) => setBrandQ(e.target.value)} placeholder="Search brands" aria-label="Search brands" className="h-9 rounded-full bg-surface-sunken px-3.5 text-[13px] outline-none focus:shadow-[0_0_0_2px_var(--ring)]" />
        <div className="flex max-h-[240px] flex-col overflow-auto">
          {b.map((x) => {
            const on = selBrands.includes(x.value);
            return (
              <button key={x.value} type="button" role="checkbox" aria-checked={on} onClick={() => set({ brand: (on ? selBrands.filter((v) => v !== x.value) : [...selBrands, x.value]).join(",") || null })} className="flex min-h-10 items-center gap-2.5 rounded-sm px-1.5 text-left text-[13.5px] hover:bg-surface-muted">
                <span className={cn("flex size-[18px] items-center justify-center rounded-xs", on ? "bg-primary text-primary-fg" : "shadow-[inset_0_0_0_1.5px_var(--neutral-300)]")}>{on && <Check className="size-3" aria-hidden />}</span>
                <span className={cn("flex-1 truncate", on && "font-semibold")}>{x.value}</span>
                <span className="text-[12px] text-fg-subtle tabular-nums">{x.count}</span>
              </button>
            );
          })}
          {!b.length && <span className="py-2 text-[13px] text-fg-muted">No brands match “{brandQ}”.</span>}
        </div>
      </fieldset>
    </div>
  );
}

export function StoreFilters({ mode, resultCount, ...body }: StoreFiltersProps) {
  const [open, setOpen] = useState(false);
  const { get, set } = useQueryState();
  const active = ["cat", "brand", "show"].filter((k) => get(k)).length;
  const reset = () => set(Object.fromEntries(KEYS.map((k) => [k, null])));
  if (mode === "sidebar")
    return (
      <aside aria-label="Filters" className="hidden w-[280px] shrink-0 self-start rounded-xl bg-surface p-5 shadow-xs nav:sticky nav:top-[150px] nav:block">
        <div className="mb-5 flex items-center justify-between">
          <span className="font-display text-h4 font-semibold">Filter by</span>
          {active > 0 && <button type="button" onClick={reset} className="text-[13px] font-semibold text-primary">Reset</button>}
        </div>
        <Body {...body} />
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
          <div className="flex-1 overflow-auto p-5"><Body {...body} /></div>
          <div className="flex gap-2 p-4 divider-t">
            <button type="button" onClick={reset} className="h-11 flex-1 rounded-full bg-surface-sunken text-[14px] font-semibold">Reset</button>
            <button type="button" onClick={() => setOpen(false)} className="h-11 flex-1 rounded-full bg-primary text-[14px] font-semibold text-primary-fg tabular-nums">Show {resultCount} stores</button>
          </div>
        </div>
      </Dialog>
    </>
  );
}

export function StoreChips({ categoryNames }: { categoryNames: Record<string, string> }) {
  const { get, set } = useQueryState();
  const chips: { label: string; clear: () => void }[] = [];
  if (get("q")) chips.push({ label: `“${get("q")}”`, clear: () => set({ q: null }) });
  if (get("cat")) chips.push({ label: categoryNames[get("cat")] ?? get("cat"), clear: () => set({ cat: null }) });
  if (get("show")) chips.push({ label: STORE_SHOW.find(([v]) => v === get("show"))?.[1] ?? get("show"), clear: () => set({ show: null }) });
  const brands = get("brand").split(",").filter(Boolean);
  for (const v of brands) chips.push({ label: v, clear: () => set({ brand: brands.filter((x) => x !== v).join(",") || null }) });
  if (!chips.length) return null;
  return (
    <div className="flex flex-wrap items-center gap-2">
      {chips.map((c) => (
        <button key={c.label} type="button" onClick={c.clear} aria-label={`Remove filter ${c.label}`} className="flex h-8 items-center gap-1.5 rounded-full bg-primary-subtle px-3 text-[13px] font-semibold text-primary">{c.label}<X className="size-3.5" aria-hidden /></button>
      ))}
      <ClearStoreFilters className="text-[13px] font-semibold text-fg-muted hover:text-fg">Clear all</ClearStoreFilters>
    </div>
  );
}

export function ClearStoreFilters({ className, children }: { className?: string; children: React.ReactNode }) {
  const { set } = useQueryState();
  return <button type="button" onClick={() => set(Object.fromEntries(KEYS.map((k) => [k, null])))} className={className}>{children}</button>;
}

/** Text search writing `?q=` (debounced by submit / Enter). */
export function QuerySearch({ placeholder, label, className }: { placeholder: string; label: string; className?: string }) {
  const { get, set } = useQueryState();
  const [v, setV] = useState(get("q"));
  return (
    <form role="search" onSubmit={(e) => { e.preventDefault(); set({ q: v.trim() || null }); }} className={cn("flex h-12 items-center gap-2 rounded-full bg-surface pr-1.5 pl-4 shadow-xs focus-within:shadow-[0_0_0_2px_var(--ring)]", className)}>
      <input type="search" value={v} onChange={(e) => { setV(e.target.value); if (!e.target.value) set({ q: null }); }} placeholder={placeholder} aria-label={label} className="min-w-0 flex-1 bg-transparent text-[14px] outline-none" />
      <button type="submit" aria-label={label} className="flex size-9 items-center justify-center rounded-full bg-primary text-primary-fg hover:bg-primary-hover"><Search className="size-4" aria-hidden /></button>
    </form>
  );
}

