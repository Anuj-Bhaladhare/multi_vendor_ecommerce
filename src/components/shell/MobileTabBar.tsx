"use client";

import Link from "next/link";
import { usePathname } from "next/navigation";
import { Heart, House, LayoutGrid, ShoppingBag, User } from "lucide-react";
import { useCart } from "@/features/cart/store";
import { cn } from "@/lib/utils";

const TABS = [
  { label: "Home", href: "/", icon: House, match: (p: string) => p === "/" },
  { label: "Categories", href: "/category/all", icon: LayoutGrid, match: (p: string) => p.startsWith("/category") },
  { label: "Wishlist", href: "/account/wishlist", icon: Heart, match: (p: string) => p === "/account/wishlist" },
  { label: "Cart", href: "/cart", icon: ShoppingBag, match: (p: string) => p.startsWith("/cart") || p.startsWith("/checkout") },
  { label: "Account", href: "/account", icon: User, match: (p: string) => p.startsWith("/account") && p !== "/account/wishlist" },
];

/** Thumb-reach tab bar below 768px. */
export function MobileTabBar() {
  const pathname = usePathname();
  const { count } = useCart();
  return (
    <nav aria-label="Primary" className="fixed inset-x-0 bottom-0 z-40 grid grid-cols-5 bg-surface-glass pb-[env(safe-area-inset-bottom)] shadow-[0_-1px_0_var(--border)] backdrop-blur-[18px] md:hidden">
      {TABS.map((t) => {
        const on = t.match(pathname);
        return (
          <Link key={t.label} href={t.href} aria-current={on ? "page" : undefined} className={cn("relative flex h-16 flex-col items-center justify-center gap-1 text-[11px] font-semibold", on ? "text-primary" : "text-fg-muted")}>
            <t.icon className="size-5" aria-hidden />
            {t.label}
            {t.label === "Cart" && count > 0 && <span className="absolute top-2 left-1/2 ml-1.5 flex h-4 min-w-4 items-center justify-center rounded-full bg-accent-500 px-1 text-[10px] font-bold text-accent-900">{count}</span>}
          </Link>
        );
      })}
    </nav>
  );
}
