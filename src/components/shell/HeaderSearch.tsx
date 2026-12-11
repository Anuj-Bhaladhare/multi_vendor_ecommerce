"use client";

import Link from "next/link";
import { useEffect, useId, useRef, useState } from "react";
import { useRouter } from "next/navigation";
import { ChevronDown, Search, SearchX, Store } from "lucide-react";
import { price } from "@/lib/format";
import { cn } from "@/lib/utils";

interface Suggestion {
  products: { id: string; name: string; seller: string; price: number; imgLabel: string }[];
  stores: { slug: string; name: string; city: string }[];
}

export interface HeaderSearchProps {
  categories: { slug: string; name: string; countLabel: string }[];
}

export function HeaderSearch({ categories }: HeaderSearchProps) {
  const [q, setQ] = useState("");
  const [scope, setScope] = useState("");
  const [focused, setFocused] = useState(false);
  const [data, setData] = useState<Suggestion | null>(null);
  const [failed, setFailed] = useState(false);
  const [active, setActive] = useState(-1);
  const router = useRouter();
  const listId = useId();
  const inputRef = useRef<HTMLInputElement>(null);

  useEffect(() => {
    const term = q.trim();
    if (!term) return;
    const ctrl = new AbortController();
    const t = window.setTimeout(() => {
      fetch(`/api/search?q=${encodeURIComponent(term)}`, { signal: ctrl.signal })
        .then((r) => (r.ok ? r.json() : Promise.reject(new Error(String(r.status)))))
        .then((d: Suggestion) => {
          setData(d);
          setFailed(false);
          setActive(-1);
        })
        .catch((e: unknown) => {
          if ((e as Error).name !== "AbortError") setFailed(true);
        });
    }, 140);
    return () => {
      ctrl.abort();
      window.clearTimeout(t);
    };
  }, [q]);

  const term = q.trim();
  const products = term ? (data?.products ?? []) : [];
  const stores = term ? (data?.stores ?? []) : [];
  const open = focused && !!term && !!data;
  const scopeName = categories.find((c) => c.slug === scope)?.name;

  function submit(e: React.FormEvent) {
    e.preventDefault();
    if (active >= 0 && products[active]) {
      router.push(`/product/${products[active].id}`);
    } else {
      const target = scope || "all";
      router.push(`/category/${target}${term ? `?q=${encodeURIComponent(term)}` : ""}`);
    }
    setFocused(false);
    inputRef.current?.blur();
  }

  return (
    <form role="search" onSubmit={submit} className="relative order-3 flex min-w-0 basis-full md:order-none md:flex-1 md:basis-[360px]">
      <div className={cn("flex h-[52px] w-full items-center rounded-full bg-surface-sunken pl-2 transition-shadow", focused && "shadow-[0_0_0_2px_var(--ring)]")}>
        <label className="relative hidden shrink-0 items-center nav:flex">
          <span className="sr-only">Search in category</span>
          <select value={scope} onChange={(e) => setScope(e.target.value)} className={cn("h-10 max-w-[180px] appearance-none truncate rounded-full bg-transparent pr-8 pl-3.5 text-[14px] outline-none hover:bg-surface", scope ? "font-semibold text-primary" : "font-medium text-fg-muted")}>
            <option value="">All categories</option>
            {categories.map((c) => (
              <option key={c.slug} value={c.slug}>{c.name}</option>
            ))}
          </select>
          <ChevronDown className="pointer-events-none absolute right-2.5 size-4 text-fg-subtle" aria-hidden />
          <span aria-hidden className="ml-1 h-6 w-px bg-border-strong" />
        </label>
        <input
          ref={inputRef}
          value={q}
          onChange={(e) => setQ(e.target.value)}
          onFocus={() => setFocused(true)}
          onBlur={() => window.setTimeout(() => setFocused(false), 150)}
          onKeyDown={(e) => {
            if (!open) return;
            if (e.key === "ArrowDown") { e.preventDefault(); setActive((a) => Math.min(products.length - 1, a + 1)); }
            if (e.key === "ArrowUp") { e.preventDefault(); setActive((a) => Math.max(-1, a - 1)); }
            if (e.key === "Escape") setFocused(false);
          }}
          role="combobox"
          aria-expanded={open}
          aria-controls={listId}
          aria-autocomplete="list"
          aria-activedescendant={active >= 0 ? `${listId}-${active}` : undefined}
          aria-label="Search products and sellers"
          placeholder={scopeName ? `Search in ${scopeName}` : "Search 2.4M products from 12,400 sellers"}
          className="h-full min-w-0 flex-1 bg-transparent px-3 text-[15px] outline-none"
        />
        <button type="submit" aria-label="Search" className="mr-1 flex size-11 shrink-0 items-center justify-center rounded-full bg-primary text-primary-fg hover:bg-primary-hover">
          <Search className="size-[18px]" aria-hidden />
        </button>
      </div>
      {open && (
        <div id={listId} role="listbox" aria-label="Search suggestions" className="absolute top-[calc(100%+8px)] right-0 left-0 z-50 animate-rise overflow-hidden rounded-lg bg-surface p-2 shadow-lg">
          {failed ? (
            <p className="p-4 text-small text-fg-muted">Search is unavailable right now. Press Enter to search the catalogue.</p>
          ) : products.length || stores.length ? (
            <>
              {products.length > 0 && <span className="block px-3 pt-2 pb-1 text-caption font-semibold tracking-[0.08em] text-fg-subtle uppercase">Products</span>}
              {products.map((p, i) => (
                <Link key={p.id} id={`${listId}-${i}`} role="option" aria-selected={i === active} href={`/product/${p.id}`} className={cn("flex items-center gap-3 rounded-sm p-2", i === active ? "bg-surface-muted" : "hover:bg-surface-muted")}>
                  <span aria-hidden className="ph size-10 shrink-0 rounded-xs" />
                  <span className="min-w-0 flex-1">
                    <span className="block truncate text-[14px] font-medium">{p.name}</span>
                    <span className="block truncate text-[12px] text-fg-muted">by {p.seller}</span>
                  </span>
                  <span className="font-display text-[15px] font-semibold tabular-nums">{price(p.price)}</span>
                </Link>
              ))}
              {stores.length > 0 && <span className="block px-3 pt-3 pb-1 text-caption font-semibold tracking-[0.08em] text-fg-subtle uppercase">Sellers</span>}
              {stores.map((s) => (
                <Link key={s.slug} href={`/stores/${s.slug}`} className="flex items-center gap-3 rounded-sm p-2 hover:bg-surface-muted">
                  <span className="flex size-10 shrink-0 items-center justify-center rounded-full bg-primary-subtle text-primary"><Store className="size-4" aria-hidden /></span>
                  <span className="min-w-0 flex-1"><span className="block truncate text-[14px] font-medium">{s.name}</span><span className="block text-[12px] text-fg-muted">{s.city}</span></span>
                </Link>
              ))}
            </>
          ) : (
            <div className="flex flex-col items-center gap-2 px-4 py-6 text-center">
              <span className="flex size-12 items-center justify-center rounded-full bg-surface-sunken text-fg-muted"><SearchX className="size-5" aria-hidden /></span>
              <span className="font-display text-[16px] font-semibold">No results for “{term}”</span>
              <span className="max-w-[320px] text-small text-pretty text-fg-muted">Check the spelling, or try a broader term like “headphones” or a seller name.</span>
            </div>
          )}
        </div>
      )}
    </form>
  );
}
