"use server";

import { revalidatePath } from "next/cache";
import { requireAdmin } from "@/features/auth/session";
import { deleteProduct, getProduct, listAllProducts, listCategories, listStores, saveProduct, setApproval, setFeatured, setPublished } from "./api";
import { DENY_REASONS, validateProductForm, type ProductFormValues } from "./product-form";
import type { SaveProductResult } from "./vendor-actions";

export interface AdminActionResult {
  ok: boolean;
  message: string;
}

function refresh(id: string, storeId?: string) {
  for (const p of ["/admin/products", "/admin/vendor-products", `/admin/products/${id}`, "/admin", `/product/${id}`, "/vendor/products", "/"]) revalidatePath(p);
  if (storeId) revalidatePath(`/vendor/products/${id}/edit`);
}

export async function setFeaturedAction(id: string, featured: boolean): Promise<AdminActionResult> {
  await requireAdmin();
  const p = await setFeatured(String(id), Boolean(featured));
  if (!p) return { ok: false, message: "That product no longer exists." };
  refresh(p.id);
  return { ok: true, message: featured ? "Featured on the homepage" : "Removed from featured" };
}

export async function adminSetPublishedAction(id: string, published: boolean): Promise<AdminActionResult> {
  await requireAdmin();
  const p = await setPublished(null, String(id), Boolean(published));
  if (!p) return { ok: false, message: "That product no longer exists." };
  refresh(p.id);
  return { ok: true, message: published ? "Product is live" : "Product deactivated" };
}

export async function adminDeleteProductAction(id: string): Promise<AdminActionResult> {
  await requireAdmin();
  const p = await getProduct(String(id));
  if (!p || !(await deleteProduct(null, p.id))) return { ok: false, message: "That product no longer exists." };
  refresh(p.id, p.storeId);
  return { ok: true, message: "Product deleted" };
}

export async function approveProductAction(id: string): Promise<AdminActionResult> {
  await requireAdmin();
  const before = await getProduct(String(id));
  if (!before) return { ok: false, message: "That product no longer exists." };
  if (before.approval !== "Pending") return { ok: false, message: `This product is already ${before.approval.toLowerCase()}.` };
  const wasUpdate = before.requestKind === "update";
  const p = await setApproval(before.id, "Approved");
  refresh(before.id, p?.storeId);
  return { ok: true, message: wasUpdate ? "Update approved — changes are live" : "Product approved and live" };
}

export async function denyProductAction(id: string, reason: string, note: string): Promise<AdminActionResult> {
  await requireAdmin();
  if (!DENY_REASONS.includes(reason as (typeof DENY_REASONS)[number])) return { ok: false, message: "Choose a reason." };
  const text = String(note ?? "").trim().slice(0, 500);
  if (reason === "Other" && text.length < 5) return { ok: false, message: "Add a note so the seller knows what to fix." };
  const before = await getProduct(String(id));
  if (!before) return { ok: false, message: "That product no longer exists." };
  if (before.approval !== "Pending") return { ok: false, message: `This product is already ${before.approval.toLowerCase()}.` };
  await setApproval(before.id, "Denied", text ? `${reason}: ${text}` : reason);
  refresh(before.id, before.storeId);
  return { ok: true, message: "Denied — the seller will see your reason" };
}

/** In-house products: saved straight to the in-house store and approved immediately. */
export async function saveAdminProductAction(values: ProductFormValues, id?: string): Promise<SaveProductResult> {
  await requireAdmin();
  const inHouse = (await listStores({ includeInactive: true })).find((s) => s.isInHouse);
  if (!inHouse) return { ok: false, message: "No in-house store is set up." };
  const { errors, input } = validateProductForm(values, await listCategories());
  if (!input) return { ok: false, message: "Fix the highlighted fields.", errors };
  if ((await listAllProducts()).some((p) => p.storeId === inHouse.id && p.sku.toUpperCase() === input.sku && p.id !== id)) return { ok: false, message: "Fix the highlighted fields.", errors: { sku: "Another in-house product already uses this SKU." } };
  const saved = await saveProduct(inHouse.id, input, { id, publish: Boolean(values.publish), autoApprove: true });
  if (!saved) return { ok: false, message: "That product isn’t in-house." };
  refresh(saved.id);
  return { ok: true, message: id ? "Product updated" : "Product added — it’s live now", id: saved.id };
}
