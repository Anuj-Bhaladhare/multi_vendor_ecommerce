import Link from "next/link";
import { Store, User } from "lucide-react";
import { listCategories, listStores } from "@/features/catalog/api";
import { CartButton } from "./CartButton";
import { HeaderSearch } from "./HeaderSearch";
import { Logo } from "./Logo";
import { MegaMenuButton } from "./MegaMenu";
import { MobileMenu } from "./MobileMenu";
import { STORE_NAV } from "./store-nav";
import { WishlistButton } from "./WishlistButton";

export async function SiteHeader() {
  const [categories, stores] = await Promise.all([listCategories(), listStores()]);
  const sellers = stores.slice(0, 3).map((s) => ({ name: s.name, slug: s.slug, initials: s.initials, rating: s.rating, tint: s.tint }));
  return (
    <header className="sticky top-0 z-40 bg-surface-glass shadow-xs backdrop-blur-[18px]">
      <div className="mx-auto flex max-w-page flex-wrap items-center gap-x-3 gap-y-3 px-[var(--gutter)] py-3 md:flex-nowrap md:gap-x-5">
        <MobileMenu categories={categories} />
        <Logo className="mr-auto md:mr-0" />
        <HeaderSearch categories={categories.map(({ slug, name, countLabel }) => ({ slug, name, countLabel }))} />
        <div className="flex items-center gap-1.5 sm:gap-2">
          <WishlistButton />
          <Link href="/account" className="hidden h-11 items-center gap-2.5 rounded-full pr-3 pl-1.5 hover:bg-surface-sunken nav:flex">
            <span className="flex size-8 items-center justify-center rounded-full bg-surface-sunken"><User className="size-4" aria-hidden /></span>
            <span className="flex flex-col leading-tight"><span className="text-[11px] text-fg-subtle">Hello, sign in</span><span className="text-[13.5px] font-semibold">Account</span></span>
          </Link>
          <CartButton />
        </div>
      </div>
      <div className="mx-auto hidden max-w-page items-center gap-6 px-[var(--gutter)] pb-3 nav:flex">
        <MegaMenuButton categories={categories} sellers={sellers} />
        <nav aria-label="Main" className="flex items-center gap-6 text-[14px] font-medium">
          {STORE_NAV.map((l) => (
            <Link key={l.label} href={l.href} className="flex items-center gap-1.5 hover:text-primary">
              {l.label}
              {l.badge && <span className="rounded-full bg-accent-200 px-1.5 py-px text-[11px] font-semibold text-accent-900">{l.badge}</span>}
            </Link>
          ))}
        </nav>
        <Link href="/vendor/register" className="ml-auto flex items-center gap-1.5 text-[14px] font-semibold text-primary hover:text-primary-hover"><Store className="size-4" aria-hidden />Become a seller</Link>
      </div>
    </header>
  );
}
