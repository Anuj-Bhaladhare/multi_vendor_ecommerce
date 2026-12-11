import { Suspense } from "react";
import { PageHeader } from "@/components/data/PageHeader";
import { PageSkeleton } from "@/components/data/TableSkeleton";
import { requireAdmin } from "@/features/auth/session";
import { listCategories, listStores } from "@/features/catalog/api";
import { saveAdminProductAction } from "@/features/catalog/admin-actions";
import { ProductForm } from "@/features/catalog/components/ProductForm";

export const metadata = { title: "Add new product · Admin" };

export default function AdminNewProductPage() {
  return (
    <Suspense fallback={<PageSkeleton />}>
      <NewProduct />
    </Suspense>
  );
}

async function NewProduct() {
  await requireAdmin();
  const [categories, stores] = await Promise.all([listCategories(), listStores({ includeInactive: true })]);
  const inHouse = stores.find((s) => s.isInHouse);
  return (
    <>
      <PageHeader title="Add new product" description={`In-house products are sold by ${inHouse?.name ?? "Stoa Essentials"} and go live as soon as you save — no review queue.`} />
      <ProductForm
        categories={categories.map((c) => ({ slug: c.slug, name: c.name, types: c.types }))}
        brands={inHouse?.brands ?? []}
        skuPrefix="SE"
        action={saveAdminProductAction}
        submitLabel="Save product"
        doneHref="/admin/products"
        notice="In-house products don’t need approval."
      />
    </>
  );
}
