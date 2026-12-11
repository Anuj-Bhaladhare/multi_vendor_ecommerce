import type { Metadata } from "next";
import Link from "next/link";
import { ShieldCheck, Store } from "lucide-react";
import { LoginForm } from "@/features/auth/components/CustomerAuthForms";
import { Logo } from "@/components/shell/Logo";

export const metadata: Metadata = { title: "Seller sign in" };

export default function VendorLoginPage() {
  return (
    <div className="grid min-h-dvh lg:grid-cols-[1fr_minmax(480px,560px)]">
      <aside className="relative hidden flex-col justify-between gap-10 overflow-hidden bg-neutral-900 p-12 text-fg-inverse lg:flex">
        <span className="flex items-center gap-2"><Logo inverse /><span className="text-[13px] text-on-dark-70">Seller Hub</span></span>
        <div className="flex flex-col gap-4">
          <h2 className="max-w-[460px] font-display text-display text-balance">Make your business profitable.</h2>
          <p className="max-w-[420px] text-body-lg text-on-dark-70">Manage orders, products, coupons and Stripe payouts for your store — all in one place.</p>
        </div>
        <div className="ph h-[220px] rounded-2xl opacity-60" aria-hidden />
        <div className="flex gap-6 text-[13px] text-on-dark-70">
          <span className="flex items-center gap-2"><Store className="size-4 text-brand-300" aria-hidden />Independent sellers</span>
          <span className="flex items-center gap-2"><ShieldCheck className="size-4 text-brand-300" aria-hidden />Payouts by Stripe</span>
        </div>
      </aside>
      <main className="flex flex-col justify-center gap-6 bg-bg px-[var(--gutter)] py-10 sm:px-10">
        <span className="flex items-center gap-2 lg:hidden"><Logo /><span className="text-[13px] text-fg-muted">Seller Hub</span></span>
        <LoginForm audience="vendor" registerHref="/vendor/register" />
        <p className="flex items-center justify-center gap-1.5 text-[12.5px] text-fg-subtle"><ShieldCheck className="size-3.5" aria-hidden />Seller policies · <Link href="/login" className="font-semibold text-fg-muted hover:text-fg">Shopper sign in</Link></p>
      </main>
    </div>
  );
}
