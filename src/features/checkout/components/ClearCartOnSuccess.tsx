"use client";

import { useEffect } from "react";
import { cart, prefsStore } from "@/features/cart/store";
import { checkoutDraft } from "../store";

/** Runs only after the server verified a paid Stripe session. */
export function ClearCartOnSuccess({ sessionId }: { sessionId: string }) {
  useEffect(() => {
    const key = `stoa-cleared-${sessionId}`;
    if (sessionStorage.getItem(key)) return;
    sessionStorage.setItem(key, "1");
    cart.clear();
    prefsStore.set({ shipping: {}, note: "", deselected: [] });
    checkoutDraft.clear();
  }, [sessionId]);
  return null;
}
