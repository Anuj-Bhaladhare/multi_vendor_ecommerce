import type { Product, ProductInput, ProductType } from "./types";

/** Raw form state (strings, as typed). Validated on the client for feedback and again on the server. */
export interface ProductFormValues {
  name: string;
  description: string;
  productType: ProductType;
  categorySlug: string;
  kind: string;
  brand: string;
  sku: string;
  unit: string;
  deliveryType: "Ready product" | "After sale";
  tags: string[];
  unitPrice: string;
  minQty: string;
  stock: string;
  discount: string;
  discountType: "Flat" | "Percent";
  shippingCost: string;
  multiplyShipping: boolean;
  variationsOn: boolean;
  variants: { name: string; values: string }[];
  videoUrl: string;
  metaTitle: string;
  metaDescription: string;
  publish: boolean;
}

export type ProductFormErrors = Partial<Record<keyof ProductFormValues, string>>;

export const DENY_REASONS = ["Missing or unclear photos", "Incomplete description", "Prohibited or restricted item", "Pricing looks incorrect", "Duplicate listing", "Other"] as const;

export const UNITS = ["pc", "set", "pair", "kg", "g", "m"] as const;
export const VARIANT_NAMES = ["Color", "Size", "Material", "Style"] as const;

export const EMPTY_PRODUCT_FORM: ProductFormValues = {
  name: "", description: "", productType: "Physical", categorySlug: "", kind: "", brand: "", sku: "", unit: "pc", deliveryType: "Ready product",
  tags: [], unitPrice: "", minQty: "1", stock: "", discount: "0", discountType: "Flat", shippingCost: "0", multiplyShipping: false,
  variationsOn: false, variants: [], videoUrl: "", metaTitle: "", metaDescription: "", publish: true,
};

const dollars = (c: number) => (c / 100).toFixed(2);

export function formFromProduct(p: Product): ProductFormValues {
  const src: Product | (Product & ProductInput) = p.pendingUpdate ? { ...p, ...p.pendingUpdate } : p;
  return {
    name: src.name, description: src.description, productType: src.productType, categorySlug: src.categorySlug, kind: src.kind, brand: src.brand, sku: src.sku,
    unit: src.unit ?? "pc", deliveryType: src.deliveryType ?? "Ready product", tags: src.tags ?? [],
    unitPrice: dollars(src.compareAt ?? src.price), minQty: String(src.minQty ?? 1), stock: src.stock === null ? "" : String(src.stock),
    discount: src.compareAt ? dollars(src.compareAt - src.price) : "0", discountType: "Flat",
    shippingCost: dollars(src.shippingCost ?? 0), multiplyShipping: src.multiplyShipping ?? false,
    variationsOn: src.variants.length > 0, variants: src.variants.map((v) => ({ name: v.name, values: v.values.join(", ") })),
    videoUrl: src.videoUrl ?? "", metaTitle: src.metaTitle ?? "", metaDescription: src.metaDescription ?? "", publish: p.isPublished,
  };
}

const toCents = (s: string) => Math.round(Number(s) * 100);
const isNum = (s: string) => s.trim() !== "" && Number.isFinite(Number(s));

export function validateProductForm(v: ProductFormValues, categories: { slug: string; types: string[] }[]): { errors: ProductFormErrors; input?: ProductInput } {
  const e: ProductFormErrors = {};
  const name = String(v.name ?? "").trim();
  const description = String(v.description ?? "").trim();
  if (!name) e.name = "Add a product name.";
  else if (name.length > 120) e.name = "Keep the name under 120 characters.";
  if (!description) e.description = "Add a description.";
  else if (description.length > 5000) e.description = "Keep the description under 5,000 characters.";
  const cat = categories.find((c) => c.slug === v.categorySlug);
  if (!cat) e.categorySlug = "Choose a category.";
  else if (v.kind && !cat.types.includes(v.kind)) e.kind = "Choose a sub category from this category.";
  if (v.productType !== "Physical" && v.productType !== "Digital") e.productType = "Choose a product type.";
  const sku = String(v.sku ?? "").trim();
  if (!sku) e.sku = "Add a SKU or generate one.";
  else if (!/^[A-Za-z0-9-]{3,32}$/.test(sku)) e.sku = "Use 3–32 letters, numbers or dashes.";
  if (!isNum(v.unitPrice) || Number(v.unitPrice) <= 0) e.unitPrice = "Set a price above $0.";
  else if (Number(v.unitPrice) > 100000) e.unitPrice = "Prices above $100,000 aren’t supported.";
  if (!isNum(v.minQty) || !Number.isInteger(Number(v.minQty)) || Number(v.minQty) < 1) e.minQty = "Use a whole number of 1 or more.";
  const physical = v.productType === "Physical";
  if (physical && (!isNum(v.stock) || !Number.isInteger(Number(v.stock)) || Number(v.stock) < 0)) e.stock = "Enter how many you have.";
  if (physical && (!isNum(v.shippingCost) || Number(v.shippingCost) < 0)) e.shippingCost = "Enter a shipping cost (0 for free).";
  const unit = toCents(v.unitPrice || "0");
  let discountCents = 0;
  if (v.discount.trim()) {
    if (!isNum(v.discount) || Number(v.discount) < 0) e.discount = "Use 0 or a positive amount.";
    else discountCents = v.discountType === "Percent" ? Math.round((unit * Number(v.discount)) / 100) : toCents(v.discount);
    if (!e.discount && discountCents >= unit && unit > 0) e.discount = "The discount must be less than the unit price.";
  }
  if (v.videoUrl.trim() && !/^https:\/\/(www\.)?youtube(-nocookie)?\.com\/embed\/[\w-]+/.test(v.videoUrl.trim())) e.videoUrl = "Use a YouTube embed link (https://www.youtube.com/embed/…).";
  if (v.metaTitle.length > 60) e.metaTitle = "Keep it to 60 characters.";
  if (v.metaDescription.length > 160) e.metaDescription = "Keep it to 160 characters.";
  const variants = v.variationsOn
    ? v.variants.map((x) => ({ name: x.name.trim(), values: [...new Set(x.values.split(",").map((s) => s.trim()).filter(Boolean))].slice(0, 20) })).filter((x) => x.name && x.values.length)
    : [];
  if (v.variationsOn && !variants.length) e.variants = "Add at least one option with values, or turn variations off.";
  if (Object.keys(e).length) return { errors: e };

  return {
    errors: {},
    input: {
      name, description, categorySlug: v.categorySlug, kind: v.kind || cat!.types[0], brand: String(v.brand ?? "").trim() || "Unbranded",
      productType: v.productType, price: unit - discountCents, compareAt: discountCents > 0 ? unit : undefined,
      stock: physical ? Number(v.stock) : null, sku: sku.toUpperCase(), unit: UNITS.includes(v.unit as (typeof UNITS)[number]) ? v.unit : "pc",
      minQty: Number(v.minQty), tags: [...new Set(v.tags.map((t) => String(t).trim().toLowerCase()).filter(Boolean))].slice(0, 20),
      shippingCost: physical ? toCents(v.shippingCost) : 0, multiplyShipping: physical && Boolean(v.multiplyShipping),
      deliveryType: physical ? undefined : v.deliveryType === "After sale" ? "After sale" : "Ready product", variants,
      videoUrl: v.videoUrl.trim() || undefined, metaTitle: v.metaTitle.trim() || undefined, metaDescription: v.metaDescription.trim() || undefined,
    },
  };
}
