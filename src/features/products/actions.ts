"use server";

import { revalidatePath } from "next/cache";

import { runAction, type ActionResult } from "@/lib/action";
import { getAdminScope, requirePermission } from "@/lib/auth/permissions";
import { getStoreScope } from "@/lib/auth/scope";

import {
  approveProductRequest,
  createProductForStore,
  denyProductRequest,
  updateProductForStore,
  type DecisionResult,
  type ProductWriteResult,
} from "./mutations";
import type { DenyRequestInput, ProductInput } from "./schema";

/** Seller Hub: create a product in the signed-in seller's store (pending approval unless in-house). */
export async function createProduct(input: ProductInput): Promise<ActionResult<ProductWriteResult>> {
  return runAction(async () => {
    const scope = await getStoreScope();
    await requirePermission(scope, "products.create");
    const result = await createProductForStore({ userId: scope.userId, storeId: scope.storeId }, input);
    revalidatePath("/vendor/products");
    revalidatePath("/admin/vendor-products");
    return result;
  });
}

/** Seller Hub: edit a product. Live seller products get an update request instead of changing immediately. */
export async function updateProduct(productId: string, input: ProductInput): Promise<ActionResult<ProductWriteResult>> {
  return runAction(async () => {
    const scope = await getStoreScope();
    await requirePermission(scope, "products.update");
    const result = await updateProductForStore({ userId: scope.userId, storeId: scope.storeId }, productId, input);
    revalidatePath("/vendor/products");
    revalidatePath("/admin/vendor-products");
    return result;
  });
}

export async function approveRequest(requestId: string): Promise<ActionResult<DecisionResult>> {
  return runAction(async () => {
    const admin = await getAdminScope("products.approve");
    const result = await approveProductRequest(admin.userId, requestId);
    revalidatePath("/admin/vendor-products");
    revalidatePath(`/product/${result.productId}`);
    return result;
  });
}

export async function denyRequest(requestId: string, input: DenyRequestInput): Promise<ActionResult<DecisionResult>> {
  return runAction(async () => {
    const admin = await getAdminScope("products.approve");
    const result = await denyProductRequest(admin.userId, requestId, input);
    revalidatePath("/admin/vendor-products");
    return result;
  });
}
