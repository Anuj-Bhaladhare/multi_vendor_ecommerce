"use server";

import { revalidatePath } from "next/cache";
import { requireApprovedVendor } from "@/features/auth/session";
import { deleteProduct, listCategories, listStoreProducts, saveProduct, setPublished } from "./api";
import { validateProductForm, type ProductFormErrors, type ProductFormValues } from "./product-form";

export interface ActionResult {
  ok: boolean;
  message: string;
}

function refresh(id?: string) {
  revalidatePath("/vendor/products");
  revalidatePath("/vendor");
  if (id) revalidatePath(`/product/${id}`);
}

export async function setPublishedAction(id: string, published: boolean): Promise<ActionResult> {
  const v = await requireApprovedVendor();
  const p = await setPublished(v.storeId, String(id), Boolean(published));
  if (!p) return { ok: false, message: "That product isn’t in your store." };
  refresh(p.id);
  if (published && p.approval !== "Approved") return { ok: true, message: "Will show in your store once Stoa approves it" };
  return { ok: true, message: published ? "Now showing in your store" : "Hidden from your store" };
}

export async function deleteProductAction(id: string): Promise<ActionResult> {
  const v = await requireApprovedVendor();
  if (!(await deleteProduct(v.storeId, String(id)))) return { ok: false, message: "That product isn’t in your store." };
  refresh(id);
  return { ok: true, message: "Product deleted" };
}

export interface SaveProductResult extends ActionResult {
  errors?: ProductFormErrors;
  id?: string;
}

/** Vendor create/update: validated server-side, scoped to the vendor's store, always routed through admin review. */
export async function saveVendorProductAction(values: ProductFormValues, id?: string): Promise<SaveProductResult> {
  const v = await requireApprovedVendor();
  const { errors, input } = validateProductForm(values, await listCategories());
  if (!input) return { ok: false, message: "Fix the highlighted fields.", errors };
  const all = await listStoreProducts(v.storeId);
  if (all.some((p) => p.sku.toUpperCase() === input.sku && p.id !== id)) return { ok: false, message: "Fix the highlighted fields.", errors: { sku: "Another product in your store already uses this SKU." } };
  const saved = await saveProduct(v.storeId, input, { id, publish: Boolean(values.publish), autoApprove: false });
  if (!saved) return { ok: false, message: "That product isn’t in your store." };
  refresh(saved.id);
  revalidatePath(`/vendor/products/${saved.id}/edit`);
  revalidatePath("/admin/vendor-products");
  const message = !id ? "Submitted for review" : saved.pendingUpdate ? "Update sent for review — your live listing stays as it is until it’s approved" : "Changes saved and resubmitted for review";
  return { ok: true, message, id: saved.id };
}
