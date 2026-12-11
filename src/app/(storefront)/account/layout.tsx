import { Suspense } from "react";
import { Info } from "lucide-react";
import { getProfile, listAssistThreads } from "@/features/account/api";
import { AccountBreadcrumb, AccountNav } from "@/features/account/components/AccountNav";
import { requireCustomer } from "@/features/auth/session";
import { listCustomerOrders } from "@/features/orders/api";
import { Skeleton } from "@/components/ui/Skeleton";
import { initials } from "@/lib/utils";

export default function AccountLayout({ children }: LayoutProps<"/account">) {
  return (
    <main className="mx-auto flex max-w-page flex-col gap-5 px-[var(--gutter)] pt-6">
      <Suspense fallback={<Skeleton className="h-5 w-56" />}>
        <AccountBreadcrumb />
      </Suspense>
      <div className="flex flex-col gap-5 lg:flex-row lg:items-start lg:gap-6">
        <Suspense fallback={<Skeleton className="hidden h-[640px] w-[264px] shrink-0 rounded-xl lg:block" />}>
          <Nav />
        </Suspense>
        <div className="flex min-w-0 flex-1 flex-col gap-5">
          <p className="flex items-center gap-2 rounded-lg bg-info-50 px-4 py-2.5 text-[13px] text-info-800">
            <Info className="size-4 shrink-0" aria-hidden />
            Preview account — sign-in isn’t connected, so you’re seeing a sample shopper. Changes are kept in memory only.
          </p>
          {children}
        </div>
      </div>
    </main>
  );
}

async function Nav() {
  const viewer = await requireCustomer();
  const [profile, orders, threads] = await Promise.all([getProfile(viewer.id), listCustomerOrders(viewer.id), listAssistThreads(viewer.id)]);
  const active = orders.filter((o) => o.subOrders.some((s) => ["Pending", "Confirmed", "Packaging", "Out for delivery"].includes(s.status))).length;
  const name = profile ? `${profile.firstName} ${profile.lastName}` : viewer.name;
  const since = new Date(`${profile?.memberSince ?? "2023-01-01"}T00:00`).toLocaleDateString("en-US", { month: "long", year: "numeric" });
  return <AccountNav name={name} initials={initials(name)} memberSince={since} badges={{ orders: active, inbox: threads.filter((t) => t.unread).length }} />;
}
