"use client";

import { useSyncExternalStore } from "react";
import type { ShipKey } from "@/features/checkout/pricing";

export type { ShipKey };

/** Snapshot of a product at add time. Prices are re-validated server-side at checkout. */
export interface CartLine {
  productId: string;
  name: string;
  seller: string;
  storeId: string;
  price: number;
  compareAt?: number;
  imgLabel: string;
  variant: string;
  qty: number;
  /** Max purchasable (stock). null = unlimited (digital). */
  maxQty: number | null;
  savedForLater?: boolean;
}

type Listener = () => void;

export function createPersistedStore<T>(key: string, initial: T) {
  let state: T = initial;
  let loaded = false;
  const listeners = new Set<Listener>();

  function load() {
    if (loaded || typeof window === "undefined") return;
    loaded = true;
    try {
      const raw = window.localStorage.getItem(key);
      if (raw) state = JSON.parse(raw) as T;
    } catch {
      /* ignore corrupt storage */
    }
  }

  return {
    get(): T {
      load();
      return state;
    },
    set(next: T | ((cur: T) => T)) {
      load();
      state = typeof next === "function" ? (next as (cur: T) => T)(state) : next;
      try {
        window.localStorage.setItem(key, JSON.stringify(state));
      } catch {
        /* storage full or disabled */
      }
      listeners.forEach((l) => l());
    },
    subscribe(l: Listener) {
      listeners.add(l);
      const onStorage = (e: StorageEvent) => {
        if (e.key === key) {
          loaded = false;
          load();
          l();
        }
      };
      window.addEventListener("storage", onStorage);
      return () => {
        listeners.delete(l);
        window.removeEventListener("storage", onStorage);
      };
    },
    initial,
  };
}

const EMPTY_CART: CartLine[] = [];
const EMPTY_WISH: string[] = [];
export const cartStore = createPersistedStore<CartLine[]>("stoa-cart-v1", EMPTY_CART);
export const wishlistStore = createPersistedStore<string[]>("stoa-wishlist-v1", EMPTY_WISH);

const lineKey = (l: Pick<CartLine, "productId" | "variant">) => `${l.productId}::${l.variant}`;

export function useCart() {
  const lines = useSyncExternalStore(cartStore.subscribe, cartStore.get, () => EMPTY_CART);
  const active = lines.filter((l) => !l.savedForLater);
  const count = active.reduce((a, l) => a + l.qty, 0);
  const subtotal = active.reduce((a, l) => a + l.price * l.qty, 0);
  const sellers = new Set(active.map((l) => l.storeId)).size;
  return { lines, active, saved: lines.filter((l) => l.savedForLater), count, subtotal, sellers };
}

export const cart = {
  add(line: Omit<CartLine, "qty">, qty = 1) {
    cartStore.set((cur) => {
      const k = lineKey(line);
      const existing = cur.find((l) => lineKey(l) === k);
      const cap = (q: number) => (line.maxQty == null ? q : Math.min(q, line.maxQty));
      if (existing) return cur.map((l) => (lineKey(l) === k ? { ...l, qty: cap(l.qty + qty), savedForLater: false } : l));
      return [...cur, { ...line, qty: cap(qty) }];
    });
  },
  setQty(productId: string, variant: string, qty: number) {
    cartStore.set((cur) =>
      cur
        .map((l) => (l.productId === productId && l.variant === variant ? { ...l, qty: l.maxQty == null ? qty : Math.min(qty, l.maxQty) } : l))
        .filter((l) => l.qty > 0),
    );
  },
  remove(productId: string, variant: string) {
    cartStore.set((cur) => cur.filter((l) => !(l.productId === productId && l.variant === variant)));
  },
  toggleSaved(productId: string, variant: string) {
    cartStore.set((cur) => cur.map((l) => (l.productId === productId && l.variant === variant ? { ...l, savedForLater: !l.savedForLater } : l)));
  },
  clear() {
    cartStore.set([]);
  },
};

export function useWishlist() {
  const ids = useSyncExternalStore(wishlistStore.subscribe, wishlistStore.get, () => EMPTY_WISH);
  return { ids, has: (id: string) => ids.includes(id), count: ids.length };
}

export const wishlist = {
  toggle(id: string): boolean {
    let added = false;
    wishlistStore.set((cur) => {
      added = !cur.includes(id);
      return added ? [...cur, id] : cur.filter((x) => x !== id);
    });
    return added;
  },
  remove(id: string) {
    wishlistStore.set((cur) => cur.filter((x) => x !== id));
  },
};

const EMPTY_FOLLOW: string[] = [];
/** Followed store ids — kept on this device until accounts are connected. */
export const followStore = createPersistedStore<string[]>("stoa-follow-v1", EMPTY_FOLLOW);
export function useFollowing() {
  return useSyncExternalStore(followStore.subscribe, followStore.get, () => EMPTY_FOLLOW);
}

export interface CartPrefs {
  shipping: Record<string, ShipKey>;
  note: string;
  /** Line keys left out of this checkout. */
  deselected: string[];
}
const EMPTY_PREFS: CartPrefs = { shipping: {}, note: "", deselected: [] };
export const prefsStore = createPersistedStore<CartPrefs>("stoa-cart-prefs-v1", EMPTY_PREFS);
export function useCartPrefs() {
  return useSyncExternalStore(prefsStore.subscribe, prefsStore.get, () => EMPTY_PREFS);
}
export const keyOf = lineKey;

const noop = () => () => {};
/** False during SSR and the first client render; lets client-only views show a loading state instead of a false "empty". */
export function useHydrated() {
  return useSyncExternalStore(noop, () => true, () => false);
}
