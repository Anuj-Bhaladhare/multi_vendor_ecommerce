import { Suspense } from "react";
import { DashboardShell } from "@/components/shell/DashboardShell";
import { Skeleton } from "@/components/ui/Skeleton";
import { requireAdmin } from "@/features/auth/session";
import { listStores, listVendorProducts } from "@/features/catalog/api";
import { listSubOrders } from "@/features/orders/api";
import { maskEmail } from "@/lib/utils";

export default function AdminLayout({ children }: LayoutProps<"/admin">) {
  return (
    <Suspense fallback={<ConsoleFallback />}>
      <Console>{children}</Console>
    </Suspense>
  );
}

async function Console({ children }: { children: React.ReactNode }) {
  const viewer = await requireAdmin();
  const [rows, vendorProducts, stores] = await Promise.all([listSubOrders(), listVendorProducts(), listStores({ includeInactive: true })]);
  const byStatus = (s: string) => rows.filter((r) => r.status === s).length;
  const queue = (q: (p: (typeof vendorProducts)[number]) => boolean) => String(vendorProducts.filter(q).length);
  const counts: Record<string, string> = {
    "All orders": String(rows.length),
    Pending: String(byStatus("Pending")),
    Confirmed: String(byStatus("Confirmed")),
    Packaging: String(byStatus("Packaging")),
    "Out for delivery": String(byStatus("Out for delivery")),
    "New product requests": queue((p) => p.approval === "Pending" && p.requestKind === "new"),
    "Update requests": queue((p) => p.approval === "Pending" && p.requestKind === "update"),
    "Vendor list": String(stores.filter((s) => !s.isInHouse).length),
  };
  return (
    <DashboardShell
      variant="admin"
      identity={{ name: "Stoa", subtitle: "Admin console", initials: "S" }}
      user={{ name: viewer.name, firstName: viewer.firstName, maskedEmail: maskEmail(viewer.email), roleLabel: "Marketplace admin" }}
      counts={counts}
      badges={{ notifications: 0, orders: byStatus("Pending") }}
      isPreview={viewer.isPreview}
      storeHref="/"
    >
      {children}
    </DashboardShell>
  );
}

function ConsoleFallback() {
  return (
    <div aria-busy="true" aria-label="Loading admin console" className="flex min-h-dvh bg-bg">
      <div className="hidden w-[308px] shrink-0 bg-surface lg:flex"><div className="w-[72px] bg-neutral-950" /></div>
      <div className="flex flex-1 flex-col gap-6 p-8">
        <Skeleton className="h-10 w-72 rounded-full" />
        <Skeleton className="h-[200px] rounded-lg" />
        <Skeleton className="h-[320px] rounded-lg" />
      </div>
    </div>
  );
}
