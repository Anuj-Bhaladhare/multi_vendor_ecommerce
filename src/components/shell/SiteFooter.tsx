import Link from "next/link";
import { Mail, MapPin, Play, Smartphone } from "lucide-react";
import { Logo } from "./Logo";
import { NewsletterForm } from "./NewsletterForm";

const SHOP = [["Flash deals", "/category/all?quick=sale"], ["Featured products", "/category/all"], ["Latest products", "/category/all?sort=new"], ["Best selling", "/category/all?sort=reviews"], ["Top rated", "/category/all?sort=rating"], ["Track an order", "/account/track"]];
const POLICY = [["About Stoa", "/"], ["Sell on Stoa", "/vendor/register"], ["Terms & conditions", "/"], ["Privacy policy", "/"], ["Refund policy", "/"], ["Shipping policy", "/"]];
const SOCIALS = ["Instagram", "Facebook", "YouTube", "X", "LinkedIn"];

export function SiteFooter() {
  return (
    <footer className="mt-[var(--section-gap)] bg-neutral-950 text-neutral-300">
      <div className="mx-auto grid max-w-page gap-10 px-[var(--gutter)] py-14 sm:grid-cols-2 nav:grid-cols-[1.3fr_0.8fr_0.9fr_1.4fr]">
        <div className="flex flex-col gap-4">
          <Logo inverse size={34} />
          <p className="max-w-[320px] text-small text-pretty">One storefront for 12,400 independent sellers. One cart, one checkout, one delivery promise.</p>
          <span className="text-caption font-semibold tracking-[0.08em] text-neutral-400 uppercase">Get the app</span>
          <div className="flex flex-wrap gap-2">
            <span className="flex h-10 items-center gap-2 rounded-full bg-on-dark-10 px-4 text-[13px] font-semibold text-fg-inverse"><Smartphone className="size-4" aria-hidden />App Store</span>
            <span className="flex h-10 items-center gap-2 rounded-full bg-on-dark-10 px-4 text-[13px] font-semibold text-fg-inverse"><Play className="size-4" aria-hidden />Google Play</span>
          </div>
        </div>
        <FooterCol title="Shop" links={SHOP} />
        <FooterCol title="Company & policies" links={POLICY} />
        <div className="flex flex-col gap-3">
          <span className="text-caption font-semibold tracking-[0.08em] text-neutral-400 uppercase">Newsletter</span>
          <span className="text-small">The weekly drop — new sellers, early deals.</span>
          <NewsletterForm />
          <div className="mt-2 flex flex-col gap-2 text-small">
            <span className="flex items-center gap-2"><Mail className="size-4" aria-hidden />support@stoa.market</span>
            <span className="flex items-center gap-2"><MapPin className="size-4" aria-hidden />88 Wythe Ave, Brooklyn, NY 11249</span>
          </div>
          <ul className="mt-1 flex flex-wrap gap-2" aria-label="Social media">
            {SOCIALS.map((s) => (
              <li key={s} className="rounded-full bg-on-dark-6 px-3 py-1.5 text-[12px] font-medium">{s}</li>
            ))}
          </ul>
        </div>
      </div>
      <div className="mx-auto flex max-w-page flex-wrap items-center justify-between gap-3 px-[var(--gutter)] py-5 text-[12.5px] text-neutral-400 shadow-[inset_0_1px_0_var(--on-dark-10)]">
        <span>© 2026 Stoa Marketplace, Inc. All sellers are independently owned.</span>
        <span>Payments · Stripe — Card · Apple Pay · Google Pay · ACH</span>
      </div>
    </footer>
  );
}

function FooterCol({ title, links }: { title: string; links: string[][] }) {
  return (
    <nav aria-label={title} className="flex flex-col gap-2.5">
      <span className="text-caption font-semibold tracking-[0.08em] text-neutral-400 uppercase">{title}</span>
      {links.map(([l, href]) => (
        <Link key={l} href={href} className="text-small hover:text-fg-inverse">{l}</Link>
      ))}
    </nav>
  );
}
