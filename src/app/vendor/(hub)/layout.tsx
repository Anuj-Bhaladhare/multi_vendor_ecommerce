import { Suspense } from "react";
import { DashboardShell } from "@/components/shell/DashboardShell";
import { Skeleton } from "@/components/ui/Skeleton";
import { requireApprovedVendor } from "@/features/auth/session";
import { getStore, listStoreProducts } from "@/features/catalog/api";
import { listSubOrders } from "@/features/orders/api";
import { listStoreReviews } from "@/features/reviews/api";
import { initials, maskEmail } from "@/lib/utils";

export default function SellerHubLayout({ children }: LayoutProps<"/vendor">) {
  return (
    <Suspense fallback={<HubFallback />}>
      <Hub>{children}</Hub>
    </Suspense>
  );
}

async function Hub({ children }: { children: React.ReactNode }) {
  const viewer = await requireApprovedVendor();
  const [store, rows, products, reviews] = await Promise.all([getStore(viewer.storeId), listSubOrders({ storeId: viewer.storeId }), listStoreProducts(viewer.storeId), listStoreReviews(viewer.storeId)]);
  const byStatus = (s: string) => rows.filter((r) => r.status === s).length;
  const counts: Record<string, string> = {
    "All orders": String(rows.length),
    Pending: String(byStatus("Pending")),
    Confirmed: String(byStatus("Confirmed")),
    Packaging: String(byStatus("Packaging")),
    "Out for delivery": String(byStatus("Out for delivery")),
    "All products": String(products.length),
    "Product reviews": String(reviews.length),
  };
  const steps = [Boolean(store?.tagline), products.length > 0, products.some((p) => p.approval === "Approved"), false /* Stripe Connect payouts aren't configured */];
  return (
    <DashboardShell
      variant="vendor"
      identity={{ name: store?.name ?? viewer.storeName ?? "Your store", subtitle: "Seller hub", initials: store?.initials ?? initials(viewer.storeName ?? viewer.name) }}
      user={{ name: viewer.name, firstName: viewer.firstName, maskedEmail: maskEmail(viewer.email), roleLabel: "Store owner" }}
      counts={counts}
      setupProgress={{ done: steps.filter(Boolean).length, total: steps.length }}
      badges={{ notifications: 0, orders: byStatus("Pending") }}
      isPreview={viewer.isPreview}
      storeHref={store ? `/stores/${store.slug}` : "/"}
    >
      {children}
    </DashboardShell>
  );
}

function HubFallback() {
  return (
    <div aria-busy="true" aria-label="Loading seller hub" className="flex min-h-dvh bg-bg">
      <div className="hidden w-[308px] shrink-0 bg-surface lg:flex">
        <div className="w-[72px] bg-neutral-950" />
      </div>
      <div className="flex flex-1 flex-col gap-6 p-8">
        <Skeleton className="h-10 w-72 rounded-full" />
        <Skeleton className="h-[200px] rounded-lg" />
        <Skeleton className="h-[320px] rounded-lg" />
      </div>
    </div>
  );
}
