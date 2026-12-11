import { Suspense } from "react";
import { notFound } from "next/navigation";
import { PageHeader } from "@/components/data/PageHeader";
import { PageSkeleton } from "@/components/data/TableSkeleton";
import { Alert } from "@/components/ui/Alert";
import { StatusBadge } from "@/components/ui/Badge";
import { ButtonLink } from "@/components/ui/Button";
import { requireApprovedVendor } from "@/features/auth/session";
import { getStore, getStoreProduct, listCategories } from "@/features/catalog/api";
import { ProductForm } from "@/features/catalog/components/ProductForm";
import { formFromProduct } from "@/features/catalog/product-form";
import { saveVendorProductAction } from "@/features/catalog/vendor-actions";
import { fmtDateTime } from "@/lib/format";

export const metadata = { title: "Edit product · Seller hub" };

export default function VendorEditProductPage({ params }: PageProps<"/vendor/products/[id]/edit">) {
  return (
    <Suspense fallback={<PageSkeleton />}>
      <EditProduct params={params} />
    </Suspense>
  );
}

async function EditProduct({ params }: { params: PageProps<"/vendor/products/[id]/edit">["params"] }) {
  const [viewer, { id }] = await Promise.all([requireApprovedVendor(), params]);
  const [store, product, categories] = await Promise.all([getStore(viewer.storeId), getStoreProduct(viewer.storeId, id), listCategories()]);
  if (!product) notFound();
  const isLive = product.approval === "Approved" || product.requestKind === "update";
  const reviewLine =
    product.approval === "Pending" ? (product.requestKind === "update" ? "Update waiting for review — shoppers still see your last approved version." : "Waiting for Stoa review — not visible to shoppers yet.")
    : product.approval === "Denied" ? (product.requestKind === "update" ? "Your last update was denied. The live listing didn’t change." : "Denied — fix the issue below and resubmit.")
    : "Approved and live.";

  return (
    <>
      <PageHeader
        title="Edit product"
        description={<span className="inline-flex flex-wrap items-center gap-2"><StatusBadge status={product.approval} />{reviewLine}<span className="text-fg-subtle">Last updated {fmtDateTime(product.updatedAt)}</span></span>}
        actions={isLive && product.isPublished ? <ButtonLink href={`/product/${product.id}`} variant="secondary">Preview in store</ButtonLink> : undefined}
      />
      {product.approval === "Denied" && product.denyReason && <Alert title="Reason from Stoa review">{product.denyReason}</Alert>}
      <ProductForm
        initial={formFromProduct(product)}
        productId={product.id}
        categories={categories.map((c) => ({ slug: c.slug, name: c.name, types: c.types }))}
        brands={store?.brands ?? []}
        skuPrefix={store?.initials.replace(/[^A-Z]/gi, "").toUpperCase() || "SKU"}
        action={saveVendorProductAction}
        submitLabel={isLive ? "Submit update" : "Save and resubmit"}
        doneHref="/vendor/products"
        notice={isLive ? "Changes to a live product go to Stoa for review before shoppers see them." : "Saving sends this product back to Stoa for review."}
      />
    </>
  );
}
