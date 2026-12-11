import { Suspense } from "react";
import { PageHeader } from "@/components/data/PageHeader";
import { PageSkeleton } from "@/components/data/TableSkeleton";
import { ButtonLink } from "@/components/ui/Button";
import { requireApprovedVendor } from "@/features/auth/session";
import { getStore } from "@/features/catalog/api";
import { VendorAccountTabs } from "@/features/vendors/components/AccountTabs";
import { VendorProfileForm } from "@/features/vendors/components/VendorProfileForm";

export const metadata = { title: "Profile information · Seller hub" };

export default function VendorProfilePage() {
  return (
    <Suspense fallback={<PageSkeleton />}>
      <Profile />
    </Suspense>
  );
}

async function Profile() {
  const viewer = await requireApprovedVendor();
  const store = await getStore(viewer.storeId);
  const [firstName, ...rest] = (store?.owner.name ?? viewer.name).split(" ");
  const m = (store?.owner.phone ?? "").match(/^(\+\d+)\s*(.*)$/);
  return (
    <>
      <PageHeader title="Profile information" description={`Your personal details for the ${store?.name ?? "your store"} Seller Hub. Only you can see this.`} actions={<ButtonLink href="/vendor">Dashboard</ButtonLink>} />
      <VendorAccountTabs active="/vendor/profile" />
      <VendorProfileForm firstName={firstName} lastName={rest.join(" ")} phoneCode={m?.[1] ?? "+1"} phone={m?.[2] ?? store?.owner.phone ?? ""} email={viewer.email} storeLine={`${store?.name ?? ""} · Seller since ${store?.since ?? ""}`} />
    </>
  );
}
