import type { Metadata } from "next";
import { listProducts, listStores } from "@/features/catalog/api";
import { WishlistView, type WishSeller } from "@/features/account/components/WishlistView";

export const metadata: Metadata = { title: "Wishlist" };

export default async function WishlistPage() {
  const [products, stores] = await Promise.all([listProducts({ publicOnly: true }), listStores()]);
  const sellers: Record<string, WishSeller> = Object.fromEntries(stores.map((s) => [s.id, { slug: s.slug, initials: s.initials, tint: s.tint }]));
  return <WishlistView products={products} sellers={sellers} />;
}
