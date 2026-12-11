import type { Metadata } from "next";
import Link from "next/link";
import { ChevronRight } from "lucide-react";
import { CartView } from "@/features/checkout/components/CartView";
import { sellerMeta } from "@/features/checkout/sellers";

export const metadata: Metadata = { title: "Shopping cart" };

export default async function CartPage() {
  const sellers = await sellerMeta();
  return (
    <main className="mx-auto flex max-w-page flex-col gap-5 px-[var(--gutter)] pt-6">
      <nav aria-label="Breadcrumb">
        <ol className="flex items-center gap-1.5 text-small text-fg-muted">
          <li><Link href="/" className="hover:text-fg">Home</Link></li>
          <li className="flex items-center gap-1.5"><ChevronRight className="size-3.5" aria-hidden /><span aria-current="page" className="font-semibold text-fg">Shopping cart</span></li>
        </ol>
      </nav>
      <CartView sellers={sellers} />
    </main>
  );
}
