"use client";

import type { Product } from "@/features/catalog/types";

type Listener = (p: Product) => void;
const listeners = new Set<Listener>();

export function openQuickView(p: Product): void {
  listeners.forEach((l) => l(p));
}

export function onQuickView(l: Listener): () => void {
  listeners.add(l);
  return () => {
    listeners.delete(l);
  };
}
