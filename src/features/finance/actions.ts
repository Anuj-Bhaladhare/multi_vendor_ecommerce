"use server";

import { revalidatePath } from "next/cache";

import { runAction, type ActionResult } from "@/lib/action";
import { requirePermission } from "@/lib/auth/permissions";
import { getStoreScope } from "@/lib/auth/scope";

import { requestWithdrawalForStore, type WithdrawalResult } from "./withdrawal";

/** Seller Hub: withdraw the store's available balance. `storeId` is checked against the session. */
export async function requestWithdrawal(storeId: string): Promise<ActionResult<WithdrawalResult>> {
  return runAction(async () => {
    const scope = await getStoreScope(storeId);
    await requirePermission(scope, "payouts.withdraw");
    const result = await requestWithdrawalForStore({ userId: scope.userId, storeId: scope.storeId });
    revalidatePath("/vendor");
    revalidatePath("/vendor/reports/transactions");
    return result;
  });
}
