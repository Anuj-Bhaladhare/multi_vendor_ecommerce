/**
 * Catalogue data boundary. Backed by in-memory mock data until a backend is configured;
 * a real implementation must keep these signatures and enforce ownership server-side.
 */
import { CATEGORIES, MERCH, PRODUCTS, STOREFRONT_PRODUCTS, STORES } from "./mock";
import type { ProductInput, ApprovalStatus, Category, Product, ProductQuery, Store } from "./types";

export async function listCategories(): Promise<Category[]> {
  return CATEGORIES;
}

export async function getCategory(slug: string): Promise<Category | null> {
  return CATEGORIES.find((c) => c.slug === slug) ?? null;
}

export async function listStores(opts: { includeInactive?: boolean } = {}): Promise<Store[]> {
  return opts.includeInactive ? STORES : STORES.filter((s) => s.status === "Active" && !s.isInHouse);
}

export async function setStoreStatus(storeId: string, status: Store["status"]): Promise<Store | null> {
  const s = STORES.find((x) => x.id === storeId);
  if (!s || s.isInHouse) return null;
  s.status = status;
  return s;
}

/** Owner contact details (vendor profile). In-memory in preview mode. */
export async function updateStoreOwner(storeId: string, owner: { name: string; phone: string }): Promise<Store | null> {
  const s = STORES.find((x) => x.id === storeId);
  if (!s) return null;
  s.owner = { ...s.owner, ...owner };
  return s;
}

export async function getStore(slugOrId: string): Promise<Store | null> {
  return STORES.find((s) => s.slug === slugOrId || s.id === slugOrId) ?? null;
}


/** Shoppers only see approved, published products from active (approved, not suspended) stores. */
/** Update requests (pending or denied) keep their last approved version live. */
export function isPublic(p: Product): boolean {
  return (p.approval === "Approved" || p.requestKind === "update") && p.isPublished && STORES.some((s) => s.id === p.storeId && s.status === "Active");
}

export async function getProduct(id: string): Promise<Product | null> {
  return PRODUCTS.find((p) => p.id === id) ?? null;
}

export function filterProducts(all: Product[], q: ProductQuery): Product[] {
  const text = q.q?.trim().toLowerCase();
  let list = all.filter((p) => {
    if (q.publicOnly && !isPublic(p)) return false;
    if (q.category && p.categorySlug !== q.category) return false;
    if (q.storeId && p.storeId !== q.storeId) return false;
    if (q.kind && q.kind !== "all" && p.kind !== q.kind) return false;
    if (q.brands?.length && !q.brands.includes(p.brand)) return false;
    if (q.sellers?.length && !q.sellers.includes(p.seller)) return false;
    if (q.min != null && p.price < q.min * 100) return false;
    if (q.max != null && p.price > q.max * 100) return false;
    if (q.quick === "sale" && !p.compareAt) return false;
    if (q.quick === "top" && p.rating < 4.7) return false;
    if (q.quick === "under" && p.price >= 10000) return false;
    if (text && !`${p.name} ${p.seller} ${p.brand}`.toLowerCase().includes(text)) return false;
    return true;
  });
  const sort = q.sort ?? "rec";
  const cmp: Record<string, (a: Product, b: Product) => number> = {
    rec: (a, b) => a.rank - b.rank,
    new: (a, b) => b.createdAt.localeCompare(a.createdAt),
    low: (a, b) => a.price - b.price,
    high: (a, b) => b.price - a.price,
    rating: (a, b) => b.rating - a.rating || b.reviewCount - a.reviewCount,
    reviews: (a, b) => b.reviewCount - a.reviewCount,
  };
  list = [...list].sort(cmp[sort] ?? cmp.rec);
  return list;
}

export async function listProducts(q: ProductQuery = {}): Promise<Product[]> {
  return filterProducts(PRODUCTS, { publicOnly: true, ...q });
}

export async function searchCatalog(text: string, limit = 5): Promise<{ products: Product[]; stores: Store[] }> {
  const t = text.trim().toLowerCase();
  if (!t) return { products: [], stores: [] };
  const products = PRODUCTS.filter((p) => isPublic(p) && `${p.name} ${p.seller}`.toLowerCase().includes(t)).slice(0, limit);
  const stores = STORES.filter((s) => s.status === "Active" && s.name.toLowerCase().includes(t)).slice(0, 3);
  return { products, stores };
}

export interface HomeData {
  flash: { product: Product; claimed: number }[];
  featured: Product[];
  featuredDeals: Product[];
  latest: Product[];
  arrivals: Product[];
  best: Product[];
  top: Product[];
  dealOfDay: Product;
  rails: { title: string; sub: string; slug: string; items: Product[] }[];
  brands: string[];
  topSellers: Store[];
}

export async function getHomeData(): Promise<HomeData> {
  const at = (i: number) => STOREFRONT_PRODUCTS[i];
  return {
    flash: MERCH.flash.map(([i, claimed]) => ({ product: at(i), claimed })).filter((f) => isPublic(f.product)),
    featured: MERCH.featured.map(at).filter(isPublic),
    featuredDeals: MERCH.featuredDeals.map(at).filter(isPublic),
    latest: MERCH.latest.map(at).filter(isPublic),
    arrivals: MERCH.arrivals.map(at).filter(isPublic),
    best: MERCH.best.map(at).filter(isPublic),
    top: MERCH.top.map(at).filter(isPublic),
    dealOfDay: at(MERCH.dealOfDay),
    rails: MERCH.rails.map(([title, sub, start]) => ({
      title,
      sub,
      slug: CATEGORIES.find((c) => c.name === title)!.slug,
      items: [0, 1, 2, 3, 4, 5].map((k) => at(start + k)).filter(isPublic),
    })),
    brands: MERCH.brands,
    topSellers: ["northwind-audio", "maison-lune", "kettle-and-co", "little-sprout"].map((s) => STORES.find((x) => x.slug === s)!),
  };
}

export async function getSimilarProducts(p: Product, limit = 6): Promise<Product[]> {
  return PRODUCTS.filter((x) => isPublic(x) && x.id !== p.id && x.categorySlug === p.categorySlug).slice(0, limit);
}

// ---------------------------------------------------------------------------
// Seller hub (always scoped to the signed-in vendor's store)
// ---------------------------------------------------------------------------
export async function listStoreProducts(storeId: string): Promise<Product[]> {
  return PRODUCTS.filter((p) => p.storeId === storeId).sort((a, b) => b.sku.localeCompare(a.sku));
}

export async function getStoreProduct(storeId: string, id: string): Promise<Product | null> {
  const p = PRODUCTS.find((x) => x.id === id);
  return p && p.storeId === storeId ? p : null;
}

// ---------------------------------------------------------------------------
// Admin
// ---------------------------------------------------------------------------
export async function listAllProducts(): Promise<Product[]> {
  return PRODUCTS;
}

export type RequestQueue = "new" | "update" | "approved" | "denied";

export function queueOf(p: Product): RequestQueue {
  if (p.approval === "Approved") return "approved";
  if (p.approval === "Denied") return "denied";
  return p.requestKind;
}

export async function listVendorProducts(): Promise<Product[]> {
  return PRODUCTS.filter((p) => !STORES.find((s) => s.id === p.storeId)?.isInHouse);
}

/** In-memory moderation for preview mode. */
export async function setApproval(id: string, approval: ApprovalStatus, reason?: string): Promise<Product | null> {
  const p = PRODUCTS.find((x) => x.id === id);
  if (!p) return null;
  if (approval === "Approved" && p.pendingUpdate) Object.assign(p, p.pendingUpdate);
  p.pendingUpdate = undefined;
  p.approval = approval;
  p.denyReason = approval === "Denied" ? reason : undefined;
  if (approval === "Approved") p.isPublished = true;
  p.updatedAt = new Date().toISOString().slice(0, 16);
  return p;
}

export async function setPublished(storeId: string | null, id: string, published: boolean): Promise<Product | null> {
  const p = PRODUCTS.find((x) => x.id === id);
  if (!p || (storeId && p.storeId !== storeId)) return null;
  p.isPublished = published;
  return p;
}

export async function setFeatured(id: string, featured: boolean): Promise<Product | null> {
  const p = PRODUCTS.find((x) => x.id === id);
  if (!p) return null;
  p.isFeatured = featured;
  return p;
}

export async function deleteProduct(storeId: string | null, id: string): Promise<boolean> {
  const idx = PRODUCTS.findIndex((x) => x.id === id && (!storeId || x.storeId === storeId));
  if (idx < 0) return false;
  PRODUCTS.splice(idx, 1);
  return true;
}


/**
 * Vendor saves go to admin review. Editing a live product (approved, or already an update request) files an
 * update request: changes wait in `pendingUpdate` and the live listing is unchanged until approved.
 * Admin saves (autoApprove) apply immediately.
 */
export async function saveProduct(storeId: string, input: ProductInput, opts: { id?: string; publish: boolean; autoApprove: boolean }): Promise<Product | null> {
  const store = STORES.find((s) => s.id === storeId);
  if (!store) return null;
  const now = new Date().toISOString().slice(0, 16);
  if (opts.id) {
    const existing = PRODUCTS.find((p) => p.id === opts.id && p.storeId === storeId);
    if (!existing) return null;
    const isLive = existing.approval === "Approved" || existing.requestKind === "update";
    if (opts.autoApprove) Object.assign(existing, input, { approval: "Approved", pendingUpdate: undefined, denyReason: undefined });
    else if (isLive) Object.assign(existing, { pendingUpdate: input, approval: "Pending", requestKind: "update", denyReason: undefined });
    else Object.assign(existing, input, { approval: "Pending", requestKind: "new", denyReason: undefined });
    existing.isPublished = opts.publish;
    existing.updatedAt = now;
    return existing;
  }
  const product: Product = {
    ...input,
    id: `${store.initials.toLowerCase().replace(/[^a-z]/g, "")}-${Date.now().toString(36)}`,
    storeId,
    seller: store.name,
    rating: 0,
    reviewCount: 0,
    imgLabel: `product shot · ${input.name.toLowerCase()}`,
    approval: opts.autoApprove ? "Approved" : "Pending",
    requestKind: "new",
    isPublished: opts.publish,
    isFeatured: false,
    createdAt: now,
    updatedAt: now,
    sold: 0,
    wishlisted: 0,
    rank: 999,
  };
  PRODUCTS.unshift(product);
  return product;
}
