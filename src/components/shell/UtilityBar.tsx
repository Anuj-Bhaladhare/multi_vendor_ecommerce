import Link from "next/link";
import { Phone, Truck } from "lucide-react";

export function UtilityBar() {
  return (
    <div className="bg-neutral-950 text-small text-neutral-300">
      <div className="mx-auto flex h-[38px] max-w-page items-center justify-between gap-4 px-[var(--gutter)]">
        <span className="flex min-w-0 items-center gap-2 truncate">
          <Truck className="size-[15px] shrink-0 text-accent-500" aria-hidden />
          Free delivery over $50 from participating sellers
        </span>
        <nav aria-label="Utility" className="hidden items-center gap-5 nav:flex">
          <Link href="/vendor/register" className="hover:text-fg-inverse">Sell on Stoa</Link>
          <Link href="/account/track" className="hover:text-fg-inverse">Track an order</Link>
          <Link href="/account/support" className="hover:text-fg-inverse">Help center</Link>
          <span className="flex items-center gap-1.5"><Phone className="size-3.5" aria-hidden />+1 (800) 555‑0142</span>
        </nav>
      </div>
    </div>
  );
}
