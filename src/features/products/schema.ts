import { z } from "zod";

import { dec, moneyString, positiveMoneyString } from "@/lib/money";

const variantSchema = z.object({
  sku: z.string().trim().regex(/^[A-Za-z0-9._-]{2,64}$/, "Use 2–64 letters, numbers, dots, dashes or underscores."),
  label: z.string().trim().min(1).max(120),
  options: z.record(z.string().trim().min(1).max(40), z.string().trim().min(1).max(60)).refine((o) => Object.keys(o).length > 0, "Add at least one option."),
  price: positiveMoneyString,
  stockQty: z.int().min(0).max(1_000_000),
  imageFileId: z.uuid().optional(),
  isActive: z.boolean().default(true),
});

const seoSchema = z.object({
  metaTitle: z.string().trim().max(60).optional(),
  metaDescription: z.string().trim().max(160).optional(),
  metaImageFileId: z.uuid().optional(),
  robotsIndex: z.boolean().default(true),
  robotsFollow: z.boolean().default(true),
  noArchive: z.boolean().default(false),
  noImageIndex: z.boolean().default(false),
  noSnippet: z.boolean().default(false),
  maxSnippet: z.int().min(-1).optional(),
  maxVideoPreview: z.int().min(-1).optional(),
  maxImagePreview: z.enum(["large", "standard", "none"]).default("large"),
});

export const productInputSchema = z
  .object({
    name: z.string().trim().min(3, "Use at least 3 characters.").max(200),
    description: z.string().trim().min(20, "Describe the product in at least 20 characters.").max(20_000),
    categoryId: z.uuid("Choose a category."),
    brandId: z.uuid().optional(),
    productType: z.enum(["physical", "digital"]),
    unit: z.enum(["pc", "set", "pair", "kg", "g", "m"]).default("pc"),
    sku: z.string().trim().regex(/^[A-Za-z0-9._-]{2,64}$/, "Use 2–64 letters, numbers, dots, dashes or underscores."),
    unitPrice: positiveMoneyString,
    discountType: z.enum(["flat", "percent"]).nullable().default(null),
    discountValue: moneyString.default("0"),
    minOrderQty: z.int().min(1).max(10_000).default(1),
    stockQty: z.int().min(0).max(1_000_000),
    lowStockThreshold: z.int().min(0).max(1_000_000).default(20),
    shippingCost: moneyString.optional(),
    shippingPerItem: z.boolean().default(false),
    deliveryType: z.enum(["ready", "after_sale"]).optional(),
    thumbnailFileId: z.uuid("Add a thumbnail image."),
    imageFileIds: z.array(z.uuid()).max(8, "Up to 8 images.").default([]),
    // Doc §8.5: YouTube links only (same pattern as CHECK ck_products__video_url).
    videoUrl: z
      .string()
      .trim()
      .max(500)
      .regex(/^https:\/\/(www\.|m\.)?(youtube\.com\/(watch\?v=|embed\/|shorts\/)|youtu\.be\/)[A-Za-z0-9_-]{11}([?&#].*)?$/, "Use a YouTube link.")
      .optional(),
    isActive: z.boolean().default(true),
    variants: z.array(variantSchema).max(100).default([]),
    specifications: z
      .array(z.object({ key: z.string().trim().min(1).max(80), value: z.string().trim().min(1).max(500), group: z.string().trim().max(40).optional() }))
      .max(50)
      .default([]),
    tags: z.array(z.string().trim().toLowerCase().min(1).max(40)).max(20).default([]),
    seo: seoSchema.optional(),
    translations: z
      .array(z.object({ locale: z.enum(["en", "ar", "bn", "hi"]), name: z.string().trim().min(3).max(200), description: z.string().trim().min(1).max(20_000) }))
      .max(4)
      .default([]),
    deliverableFileId: z.uuid().optional(),
    previewFileId: z.uuid().optional(),
  })
  .superRefine((v, ctx) => {
    const value = dec(v.discountValue);
    if (v.discountType === null && !value.isZero()) ctx.addIssue({ code: "custom", path: ["discountType"], message: "Choose a discount type." });
    if (v.discountType === "percent" && value.greaterThan(100)) ctx.addIssue({ code: "custom", path: ["discountValue"], message: "A percentage discount can't exceed 100." });
    if (v.discountType === "flat" && value.greaterThanOrEqualTo(dec(v.unitPrice))) ctx.addIssue({ code: "custom", path: ["discountValue"], message: "A flat discount must be less than the price." });
    if (v.productType === "physical" && v.shippingCost === undefined) ctx.addIssue({ code: "custom", path: ["shippingCost"], message: "Enter a shipping cost (0 for free)." });
    if (v.productType === "digital" && !v.deliveryType) ctx.addIssue({ code: "custom", path: ["deliveryType"], message: "Choose how the file is delivered." });
    if (v.productType === "physical" && (v.deliverableFileId || v.previewFileId)) ctx.addIssue({ code: "custom", path: ["deliverableFileId"], message: "Only digital products have files." });
    const skus = new Set<string>();
    const options = new Set<string>();
    v.variants.forEach((variant, i) => {
      const sku = variant.sku.toUpperCase();
      const opts = JSON.stringify(Object.entries(variant.options).sort(([a], [b]) => a.localeCompare(b)));
      if (skus.has(sku)) ctx.addIssue({ code: "custom", path: ["variants", i, "sku"], message: "Each variant needs its own SKU." });
      if (options.has(opts)) ctx.addIssue({ code: "custom", path: ["variants", i, "options"], message: "Two variants have the same options." });
      skus.add(sku);
      options.add(opts);
    });
    if (new Set(v.translations.map((t) => t.locale)).size !== v.translations.length) ctx.addIssue({ code: "custom", path: ["translations"], message: "One translation per language." });
  });
export type ProductInput = z.input<typeof productInputSchema>;
export type ProductParsed = z.output<typeof productInputSchema>;

export const denyRequestInputSchema = z
  .object({
    reason: z.enum(["policy", "images", "description", "pricing", "category", "other"]),
    note: z.string().trim().max(1000).optional(),
  })
  .refine((v) => v.reason !== "other" || (v.note?.length ?? 0) >= 10, { path: ["note"], message: "Tell the seller what to change." });
export type DenyRequestInput = z.input<typeof denyRequestInputSchema>;
