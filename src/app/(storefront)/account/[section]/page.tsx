import type { Metadata } from "next";
import { notFound } from "next/navigation";
import { Award, BellRing, Gift, TicketPercent, Wallet, type LucideIcon } from "lucide-react";
import { EmptyState } from "@/components/data/EmptyState";
import { ButtonLink } from "@/components/ui/Button";

/** Account sections the PRD lists as empty-state pages for now. */
const SECTIONS: Record<string, { title: string; icon: LucideIcon; heading: string; body: string; cta: string; href: string }> = {
  restock: { title: "Restock requests", icon: BellRing, heading: "No restock requests", body: "Tap “Notify me” on any sold-out product and we’ll email you the moment the seller restocks it.", cta: "Browse products", href: "/category/all" },
  wallet: { title: "My wallet", icon: Wallet, heading: "Wallet balance: $0.00", body: "Refunds and store credit land here and are applied automatically at checkout, across every seller.", cta: "View order history", href: "/account/orders" },
  loyalty: { title: "Loyalty points", icon: Award, heading: "No points yet", body: "Earn 1 point for every $1 you spend with any seller. 1,000 points = $10 off your next order.", cta: "Start shopping", href: "/" },
  refer: { title: "Refer & earn", icon: Gift, heading: "Give $10, get $10", body: "When a friend places their first order with any seller, you both get $10 in Stoa credit. Invite links arrive once referrals launch.", cta: "Start shopping", href: "/" },
  coupons: { title: "Coupons", icon: TicketPercent, heading: "No coupons right now", body: "Seller and Stoa-wide coupons you collect appear here and apply automatically at checkout.", cta: "See today’s deals", href: "/" },
};

export function generateStaticParams() {
  return Object.keys(SECTIONS).map((section) => ({ section }));
}

export async function generateMetadata({ params }: PageProps<"/account/[section]">): Promise<Metadata> {
  return { title: SECTIONS[(await params).section]?.title ?? "My account" };
}

export default async function AccountSectionPage({ params }: PageProps<"/account/[section]">) {
  const s = SECTIONS[(await params).section];
  if (!s) notFound();
  return (
    <section className="flex flex-col gap-4">
      <h1 className="text-h2">{s.title}</h1>
      <div className="rounded-xl bg-surface shadow-xs">
        <EmptyState icon={s.icon} title={s.heading} description={s.body} action={<ButtonLink href={s.href}>{s.cta}</ButtonLink>} />
      </div>
    </section>
  );
}
