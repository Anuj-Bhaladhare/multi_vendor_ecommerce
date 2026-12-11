"use client";

import { useSyncExternalStore } from "react";
import { EMPTY_ADDRESS, type CheckoutAddress } from "./address";

export interface CheckoutDraft {
  shipping: CheckoutAddress;
  billingSame: boolean;
  billing: CheckoutAddress;
  /** Set once shipping & billing passed validation. */
  ready: boolean;
}

const EMPTY: CheckoutDraft = { shipping: EMPTY_ADDRESS, billingSame: true, billing: EMPTY_ADDRESS, ready: false };
const KEY = "stoa-checkout-v1";
let state = EMPTY;
let loaded = false;
const listeners = new Set<() => void>();

/** Address details live in sessionStorage only — they clear when the tab closes. */
function load() {
  if (loaded || typeof window === "undefined") return;
  loaded = true;
  try {
    const raw = window.sessionStorage.getItem(KEY);
    if (raw) state = { ...EMPTY, ...(JSON.parse(raw) as CheckoutDraft) };
  } catch {
    /* ignore */
  }
}

export const checkoutDraft = {
  get(): CheckoutDraft {
    load();
    return state;
  },
  set(patch: Partial<CheckoutDraft>) {
    load();
    state = { ...state, ...patch };
    try {
      window.sessionStorage.setItem(KEY, JSON.stringify(state));
    } catch {
      /* ignore */
    }
    listeners.forEach((l) => l());
  },
  clear() {
    state = EMPTY;
    try {
      window.sessionStorage.removeItem(KEY);
    } catch {
      /* ignore */
    }
    listeners.forEach((l) => l());
  },
  subscribe(l: () => void) {
    listeners.add(l);
    return () => listeners.delete(l);
  },
};

export function useCheckoutDraft() {
  return useSyncExternalStore(checkoutDraft.subscribe, checkoutDraft.get, () => EMPTY);
}
