"use client";

import Link from "next/link";
import { useState } from "react";
import { Menu, Store, User } from "lucide-react";
import type { Category } from "@/features/catalog/types";
import { CategoryIcon } from "@/components/commerce/CategoryIcon";
import { Dialog } from "@/components/ui/Dialog";
import { Logo } from "./Logo";
import { STORE_NAV } from "./store-nav";

export function MobileMenu({ categories }: { categories: Category[] }) {
  const [open, setOpen] = useState(false);
  return (
    <>
      <button type="button" onClick={() => setOpen(true)} aria-label="Menu" aria-expanded={open} className="flex size-11 items-center justify-center rounded-full hover:bg-surface-sunken nav:hidden">
        <Menu className="size-5" aria-hidden />
      </button>
      <Dialog open={open} onClose={() => setOpen(false)} label="Menu" variant="left">
        <div onClickCapture={(e) => { if ((e.target as HTMLElement).closest("a")) setOpen(false); }} className="flex flex-col gap-5 p-5">
          <Logo />
          <Link href="/account" className="flex h-11 items-center gap-3 rounded-full bg-surface-sunken px-4 text-[14px] font-semibold"><User className="size-4" aria-hidden />Hello, sign in · Account</Link>
          <nav aria-label="Main" className="flex flex-col">
            {STORE_NAV.map((l) => (
              <Link key={l.href} href={l.href} className="flex h-11 items-center rounded-sm px-2 text-[15px] font-medium hover:bg-surface-muted">{l.label}</Link>
            ))}
          </nav>
          <div className="flex flex-col">
            <span className="px-2 pb-1 text-caption font-semibold tracking-[0.08em] text-fg-subtle uppercase">Categories</span>
            {categories.map((c) => (
              <Link key={c.slug} href={`/category/${c.slug}`} className="flex h-11 items-center gap-3 rounded-sm px-2 text-[14px] font-medium hover:bg-surface-muted">
                <CategoryIcon icon={c.icon} className="size-4 text-fg-muted" />
                {c.name}
              </Link>
            ))}
          </div>
          <Link href="/vendor/register" className="flex h-11 items-center justify-center gap-2 rounded-full bg-primary-subtle text-[14px] font-semibold text-primary"><Store className="size-4" aria-hidden />Become a seller</Link>
        </div>
      </Dialog>
    </>
  );
}
