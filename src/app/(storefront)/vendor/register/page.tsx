import type { Metadata } from "next";
import { Suspense } from "react";
import { Bot, Clock, Megaphone, Rocket, Search, Store } from "lucide-react";
import { VendorRegisterForm } from "@/features/auth/components/VendorRegisterForm";
import { ButtonLink } from "@/components/ui/Button";
import { Skeleton } from "@/components/ui/Skeleton";

export const metadata: Metadata = { title: "Sell on Stoa" };

const WHY = [
  { icon: Rocket, t: "Easy onboarding", b: "Open your store in minutes — guided setup gets your first products live fast." },
  { icon: Bot, t: "Shopper support", b: "Stoa helps shoppers with questions about orders and shipping, so you can focus on making." },
  { icon: Search, t: "SEO friendly", b: "Every listing gets clean URLs, rich previews and search-ready metadata." },
  { icon: Megaphone, t: "Free marketing", b: "Get featured in Stoa newsletters, collections and seasonal campaigns at no cost." },
];

export default function VendorRegisterPage({ searchParams }: PageProps<"/vendor/register">) {
  return (
    <main className="mx-auto flex max-w-page flex-col gap-10 px-[var(--gutter)] py-8">
      <section aria-labelledby="vr-title" className="grid gap-8 rounded-2xl bg-surface p-6 shadow-sm md:p-10 lg:grid-cols-[1fr_520px]">
        <div className="flex flex-col gap-4">
          <span className="flex w-fit items-center gap-1.5 rounded-full bg-primary-subtle px-3 py-1 text-[12.5px] font-semibold text-primary"><Store className="size-3.5" aria-hidden />Sell on Stoa</span>
          <h1 id="vr-title" className="text-display">Vendor registration</h1>
          <p className="text-body-lg text-fg-muted">Create your own store in minutes. New stores are reviewed by the Stoa team before they go live.</p>
          <div className="ph hidden flex-1 rounded-xl lg:block" aria-hidden />
        </div>
        <Suspense fallback={<Skeleton className="h-[480px] rounded-xl" />}>
          <RegisterOrStatus searchParams={searchParams} />
        </Suspense>
      </section>
      <section aria-labelledby="why-title" className="flex flex-col gap-5">
        <div><h2 id="why-title" className="text-h2">Why sell with us</h2><p className="text-fg-muted">Reach shoppers who come to Stoa for independent makers — with one checkout and payouts handled by Stripe.</p></div>
        <ul className="grid gap-4 sm:grid-cols-2 lg:grid-cols-4">
          {WHY.map((w) => (
            <li key={w.t} className="flex flex-col gap-2 rounded-xl bg-surface p-5 shadow-xs">
              <span className="flex size-10 items-center justify-center rounded-full bg-primary-subtle text-primary"><w.icon className="size-5" aria-hidden /></span>
              <span className="font-semibold">{w.t}</span>
              <span className="text-small text-pretty text-fg-muted">{w.b}</span>
            </li>
          ))}
        </ul>
      </section>
    </main>
  );
}

async function RegisterOrStatus({ searchParams }: { searchParams: Promise<Record<string, string | string[] | undefined>> }) {
  const sp = await searchParams;
  if (sp.status === "pending")
    return (
      <div role="status" className="flex flex-col items-start gap-3 rounded-xl bg-warning-50 p-6">
        <span className="flex size-12 items-center justify-center rounded-full bg-surface text-warning-700"><Clock className="size-6" aria-hidden /></span>
        <h2 className="text-h3">Your store is pending approval</h2>
        <p className="text-fg-muted">The Stoa team reviews new stores within 1–2 business days. Seller Hub tools unlock once your store is approved.</p>
        <ButtonLink href="/" variant="secondary">Back to Stoa</ButtonLink>
      </div>
    );
  return <VendorRegisterForm />;
}
