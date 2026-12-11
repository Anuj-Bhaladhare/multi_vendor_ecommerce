import { Suspense } from "react";
import { Store } from "lucide-react";
import { PageHeader } from "@/components/data/PageHeader";
import { TableSkeleton } from "@/components/data/TableSkeleton";
import { requireApprovedVendor } from "@/features/auth/session";
import { getStore } from "@/features/catalog/api";
import { listStoreCoupons } from "@/features/marketing/api";
import { CouponManager } from "@/features/marketing/components/CouponManager";
import { listSubOrders } from "@/features/orders/api";

export const metadata = { title: "Coupons · Seller hub" };

export default function VendorCouponsPage() {
  return (
    <Suspense fallback={<TableSkeleton withFilters />}>
      <Coupons />
    </Suspense>
  );
}

async function Coupons() {
  const viewer = await requireApprovedVendor();
  const [store, coupons, rows] = await Promise.all([getStore(viewer.storeId), listStoreCoupons(viewer.storeId), listSubOrders({ storeId: viewer.storeId })]);
  // Sellers can target only customers who have bought from them.
  const customers = [...new Map(rows.map((r) => [r.customerId, { id: r.customerId, name: r.customerName }])).values()].sort((a, b) => a.name.localeCompare(b.name));
  return (
    <>
      <PageHeader
        title="Coupon setup"
        description={<span className="inline-flex flex-wrap items-center gap-1.5">Coupons only discount your items in a shopper’s cart — you cover the discount.<span className="inline-flex items-center gap-1 font-semibold text-fg"><Store className="size-4" aria-hidden />{store?.name}</span></span>}
      />
      <CouponManager coupons={coupons} customers={customers} storeName={store?.name ?? "Your store"} />
    </>
  );
}
