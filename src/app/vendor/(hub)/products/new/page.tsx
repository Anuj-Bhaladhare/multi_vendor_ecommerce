import { Suspense } from "react";
import { PageHeader } from "@/components/data/PageHeader";
import { PageSkeleton } from "@/components/data/TableSkeleton";
import { requireApprovedVendor } from "@/features/auth/session";
import { getStore, listCategories } from "@/features/catalog/api";
import { ProductForm } from "@/features/catalog/components/ProductForm";
import { saveVendorProductAction } from "@/features/catalog/vendor-actions";

export const metadata = { title: "Add new product · Seller hub" };

export default function VendorNewProductPage() {
  return (
    <Suspense fallback={<PageSkeleton />}>
      <NewProduct />
    </Suspense>
  );
}

async function NewProduct() {
  const viewer = await requireApprovedVendor();
  const [store, categories] = await Promise.all([getStore(viewer.storeId), listCategories()]);
  return (
    <>
      <PageHeader title="Add new product" description={`New products from ${store?.name ?? "your store"} are reviewed by Stoa before they appear in the storefront.`} />
      <ProductForm
        categories={categories.map((c) => ({ slug: c.slug, name: c.name, types: c.types }))}
        brands={store?.brands ?? []}
        skuPrefix={store?.initials.replace(/[^A-Z]/gi, "").toUpperCase() || "SKU"}
        action={saveVendorProductAction}
        submitLabel="Submit for review"
        doneHref="/vendor/products?status=pending"
        notice="Stoa reviews new products, usually within one business day."
      />
    </>
  );
}
