"use client";

import Link from "next/link";
import { useEffect, useRef, useState } from "react";
import { ArrowRight, ChevronDown, ChevronRight, LayoutGrid } from "lucide-react";
import type { Category } from "@/features/catalog/types";
import { CategoryIcon } from "@/components/commerce/CategoryIcon";
import { Avatar, type AvatarTint } from "@/components/ui/Avatar";
import { cn } from "@/lib/utils";

export interface MegaSeller {
  name: string;
  slug: string;
  initials: string;
  rating: number;
  tint: AvatarTint;
}

export interface MegaMenuPanelProps {
  categories: Category[];
  sellers: MegaSeller[];
  className?: string;
  onNavigate?: () => void;
}

/** Category sidebar (41px rows) + flyout with nested groups and top sellers. */
export function MegaMenuPanel({ categories, sellers, className, onNavigate }: MegaMenuPanelProps) {
  const [hover, setHover] = useState<number | null>(null);
  const cat = hover != null ? categories[hover] : null;
  return (
    <div className={cn("relative", className)} onMouseLeave={() => setHover(null)}>
      <ul className="flex flex-col py-2" role="menu" aria-label="Categories">
        {categories.map((c, i) => (
          <li key={c.slug} role="none">
            <Link
              role="menuitem"
              href={`/category/${c.slug}`}
              onClick={onNavigate}
              onMouseEnter={() => setHover(i)}
              onFocus={() => setHover(i)}
              className={cn("mx-2 flex h-[41px] items-center gap-3 rounded-sm px-3 text-[14px] font-medium", hover === i ? "bg-primary-subtle text-primary" : "text-fg hover:bg-surface-muted")}
            >
              <CategoryIcon icon={c.icon} className="size-4 shrink-0" />
              <span className="flex-1 truncate">{c.name}</span>
              <ChevronRight className="size-4 text-fg-subtle" aria-hidden />
            </Link>
          </li>
        ))}
      </ul>
      {cat && (
        <div className="absolute top-0 left-full z-40 ml-2 hidden w-[min(760px,calc(100vw-340px))] animate-rise rounded-lg bg-surface p-6 shadow-xl nav:block">
          <div className="mb-4 flex items-center justify-between gap-4">
            <span className="flex items-center gap-2.5">
              <span className="flex size-9 items-center justify-center rounded-full bg-primary-subtle text-primary"><CategoryIcon icon={cat.icon} className="size-4" /></span>
              <span className="font-display text-h4 font-semibold">{cat.name}</span>
            </span>
            <Link href={`/category/${cat.slug}`} onClick={onNavigate} className="flex items-center gap-1 text-[13.5px] font-semibold text-primary hover:text-primary-hover">Shop all {cat.countLabel} items<ArrowRight className="size-4" aria-hidden /></Link>
          </div>
          <div className="grid grid-cols-3 gap-x-6 gap-y-5">
            {cat.groups.map((g) => (
              <div key={g.name} className="flex flex-col gap-1.5">
                <Link href={`/category/${cat.slug}?q=${encodeURIComponent(g.name)}`} onClick={onNavigate} className="text-[13.5px] font-semibold hover:text-primary">{g.name}</Link>
                {g.items.slice(0, 5).map((s) => (
                  <Link key={s} href={`/category/${cat.slug}?q=${encodeURIComponent(s)}`} onClick={onNavigate} className="text-[13px] text-fg-muted hover:text-primary">{s}</Link>
                ))}
              </div>
            ))}
          </div>
          <div className="mt-5 flex flex-wrap items-center gap-2 pt-4 divider-t">
            <span className="mr-1 text-caption font-semibold tracking-[0.08em] text-fg-subtle uppercase">Top sellers</span>
            {sellers.map((s) => (
              <Link key={s.slug} href={`/stores/${s.slug}`} onClick={onNavigate} className="flex items-center gap-2 rounded-full bg-surface-muted py-1 pr-3 pl-1 text-[13px] font-medium hover:bg-surface-sunken">
                <Avatar name={s.name} label={s.initials} tint={s.tint} size={26} />
                {s.name}
                <span className="text-fg-subtle">★ {s.rating.toFixed(1)}</span>
              </Link>
            ))}
          </div>
        </div>
      )}
    </div>
  );
}

export function MegaMenuButton(props: Omit<MegaMenuPanelProps, "className" | "onNavigate">) {
  const [open, setOpen] = useState(false);
  const ref = useRef<HTMLDivElement>(null);
  const timer = useRef<number | undefined>(undefined);

  useEffect(() => {
    if (!open) return;
    const onKey = (e: KeyboardEvent) => e.key === "Escape" && setOpen(false);
    const onDown = (e: MouseEvent) => ref.current && !ref.current.contains(e.target as Node) && setOpen(false);
    document.addEventListener("keydown", onKey);
    document.addEventListener("mousedown", onDown);
    return () => {
      document.removeEventListener("keydown", onKey);
      document.removeEventListener("mousedown", onDown);
    };
  }, [open]);

  return (
    <div
      ref={ref}
      className="relative"
      onMouseEnter={() => { window.clearTimeout(timer.current); setOpen(true); }}
      onMouseLeave={() => { timer.current = window.setTimeout(() => setOpen(false), 160); }}
    >
      <button type="button" onClick={() => setOpen((o) => !o)} aria-expanded={open} aria-haspopup="menu" className={cn("flex h-10 items-center gap-2 rounded-full px-4 text-[14px] font-semibold text-primary", open ? "bg-brand-100" : "bg-primary-subtle hover:bg-brand-100")}>
        <LayoutGrid className="size-4" aria-hidden />
        All categories
        <ChevronDown className={cn("size-4 transition-transform", open && "rotate-180")} aria-hidden />
      </button>
      {open && (
        <div className="absolute top-[calc(100%+8px)] left-0 z-50 w-[272px] animate-rise rounded-lg bg-surface shadow-xl">
          <MegaMenuPanel {...props} onNavigate={() => setOpen(false)} />
        </div>
      )}
    </div>
  );
}
