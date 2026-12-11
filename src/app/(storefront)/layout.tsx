import { Suspense } from "react";
import { listStores } from "@/features/catalog/api";
import { QuickViewHost, type StoreSummary } from "@/components/commerce/QuickViewHost";
import { MobileTabBar } from "@/components/shell/MobileTabBar";
import { SiteFooter } from "@/components/shell/SiteFooter";
import { SiteHeader } from "@/components/shell/SiteHeader";
import { UtilityBar } from "@/components/shell/UtilityBar";

export default async function StorefrontLayout({ children }: LayoutProps<"/">) {
  const stores = await listStores({ includeInactive: true });
  const summaries: Record<string, StoreSummary> = Object.fromEntries(
    stores.map((s) => [s.id, { name: s.name, slug: s.slug, initials: s.initials, rating: s.rating, productCount: s.productCount, tint: s.tint }]),
  );
  return (
    <div className="flex min-h-dvh flex-col pb-16 md:pb-0">
      <a href="#content" className="sr-only focus:not-sr-only focus:fixed focus:top-2 focus:left-2 focus:z-[80] focus:rounded-full focus:bg-surface focus:px-4 focus:py-2 focus:shadow-md">Skip to content</a>
      <UtilityBar />
      <SiteHeader />
      <div id="content" className="flex-1">{children}</div>
      <SiteFooter />
      <Suspense>
        <MobileTabBar />
      </Suspense>
      <QuickViewHost stores={summaries} />
    </div>
  );
}
