import type { NextRequest } from "next/server";
import { searchCatalog } from "@/features/catalog/api";

/** Live header search suggestions: products and sellers. */
export async function GET(req: NextRequest) {
  const q = (req.nextUrl.searchParams.get("q") ?? "").slice(0, 80);
  const { products, stores } = await searchCatalog(q, 5);
  return Response.json({
    products: products.map((p) => ({ id: p.id, name: p.name, seller: p.seller, price: p.price, imgLabel: p.imgLabel })),
    stores: stores.map((s) => ({ slug: s.slug, name: s.name, city: s.city })),
  });
}
