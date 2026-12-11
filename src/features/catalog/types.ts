import type { AvatarTint } from "@/components/ui/Avatar";

export type StoreStatus = "Active" | "Pending" | "Suspended";

export interface Store {
  id: string;
  slug: string;
  name: string;
  initials: string;
  tagline: string;
  city: string;
  categorySlugs: string[];
  rating: number;
  reviews: number;
  productCount: number;
  isOpen: boolean;
  brands: string[];
  since: number;
  tint: AvatarTint;
  status: StoreStatus;
  isInHouse: boolean;
  owner: { name: string; email: string; phone: string };
  joinedAt: string;
  ordersCount: number;
  /** Lifetime earnings in cents. */
  earnings: number;
}

export interface CategoryGroup {
  name: string;
  items: string[];
}

export interface Category {
  slug: string;
  name: string;
  /** lucide icon key, resolved by CategoryIcon. */
  icon: CategoryIconKey;
  countLabel: string;
  types: string[];
  groups: CategoryGroup[];
}

export type CategoryIconKey = "shirt" | "baby" | "sparkles" | "smartphone" | "laptop" | "sofa" | "book-open" | "dumbbell" | "puzzle" | "gem";

export type ProductType = "Physical" | "Digital";
export type ApprovalStatus = "Approved" | "Pending" | "Denied";
export type RequestKind = "new" | "update";

export interface ProductVariantOption {
  name: string;
  values: string[];
}

export interface Product {
  id: string;
  name: string;
  storeId: string;
  seller: string;
  categorySlug: string;
  /** Product type / subcategory shown in the listing filter. */
  kind: string;
  brand: string;
  /** Cents. */
  price: number;
  /** Cents; undefined when not discounted. */
  compareAt?: number;
  rating: number;
  reviewCount: number;
  imgLabel: string;
  /** null for digital products. */
  stock: number | null;
  sku: string;
  productType: ProductType;
  approval: ApprovalStatus;
  requestKind: RequestKind;
  denyReason?: string;
  isPublished: boolean;
  isFeatured: boolean;
  createdAt: string;
  updatedAt: string;
  sold: number;
  wishlisted: number;
  description: string;
  variants: ProductVariantOption[];
  /** Listing order for "Recommended". */
  rank: number;
  unit?: string;
  minQty?: number;
  tags?: string[];
  /** Cents per order (or per item when multiplyShipping). */
  shippingCost?: number;
  multiplyShipping?: boolean;
  /** Digital products: instant download or sent after sale. */
  deliveryType?: "Ready product" | "After sale";
  videoUrl?: string;
  metaTitle?: string;
  metaDescription?: string;
  /** Proposed changes to a live product, waiting for admin review (update request). */
  pendingUpdate?: ProductInput;
}

export interface ProductInput {
  name: string;
  description: string;
  categorySlug: string;
  kind: string;
  brand: string;
  productType: ProductType;
  /** Selling price, cents. */
  price: number;
  compareAt?: number;
  stock: number | null;
  sku: string;
  unit: string;
  minQty: number;
  tags: string[];
  shippingCost: number;
  multiplyShipping: boolean;
  deliveryType?: "Ready product" | "After sale";
  variants: ProductVariantOption[];
  videoUrl?: string;
  metaTitle?: string;
  metaDescription?: string;
}

export type ProductSort = "rec" | "new" | "low" | "high" | "rating" | "reviews";

export interface ProductQuery {
  category?: string;
  storeId?: string;
  q?: string;
  kind?: string;
  brands?: string[];
  sellers?: string[];
  min?: number;
  max?: number;
  quick?: "all" | "sale" | "top" | "under";
  sort?: ProductSort;
  /** Storefront only shows approved, published products. */
  publicOnly?: boolean;
}
