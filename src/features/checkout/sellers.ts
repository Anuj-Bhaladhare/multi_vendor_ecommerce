import { listStores } from "@/features/catalog/api";
import type { SellerMeta } from "./components/CheckoutChrome";

export async function sellerMeta(): Promise<Record<string, SellerMeta>> {
  const stores = await listStores({ includeInactive: true });
  return Object.fromEntries(stores.map((s) => [s.id, { name: s.name, slug: s.slug, initials: s.initials, tint: s.tint, rating: s.rating, city: s.city }]));
}
