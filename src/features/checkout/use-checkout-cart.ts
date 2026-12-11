"use client";

import { keyOf, useCart, useCartPrefs } from "@/features/cart/store";
import { priceCart } from "./pricing";

/** Active cart lines minus deselected ones, priced with each seller's delivery choice. */
export function useCheckoutCart() {
  const { active } = useCart();
  const prefs = useCartPrefs();
  const selected = active.filter((l) => !prefs.deselected.includes(keyOf(l)));
  return { selected, prefs, totals: priceCart(selected, prefs.shipping) };
}
