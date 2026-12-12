import "server-only";

import { z } from "zod";

import type { Prisma } from "@/generated/prisma/client";
import { ActionError } from "@/lib/action";
import { audit } from "@/lib/audit";
import { db, type Tx } from "@/lib/db";
import { dec } from "@/lib/money";
import { notify } from "@/lib/notifications";

import { denyRequestInputSchema, productInputSchema, type ProductParsed } from "./schema";

// Product writes (CLAUDE.md §12.6): product + children + approval request in one transaction.
// Seller products need admin approval (new and update requests); in-house products go live immediately.
// Update requests store the full proposed input in `changes`; the live product is untouched until approved.

export interface ProductActor {
  userId: string;
  storeId: string;
}

export interface ProductWriteResult {
  productId: string;
  /** True when the input was written to the product; false when it waits in an update request. */
  applied: boolean;
  approvalStatus: "draft" | "pending" | "approved" | "denied";
  requestId: string | null;
}

function slugify(name: string): string {
  const base = name
    .normalize("NFKD")
    .replace(/[̀-ͯ]/g, "")
    .toLowerCase()
    .replace(/[^a-z0-9]+/g, "-")
    .replace(/^-+|-+$/g, "")
    .slice(0, 80);
  return base.length >= 3 ? base : `product-${base}`.replace(/-+$/, "");
}

async function uniqueSlug(tx: Tx, storeId: string, name: string): Promise<string> {
  const base = slugify(name);
  // Soft-deleted products still hold their slug (unique per store), so look at every row.
  const taken = await tx.product.findMany({
    where: { storeId, slug: { startsWith: base }, deletedAt: undefined },
    select: { slug: true },
  });
  const used = new Set(taken.map((t) => t.slug.toLowerCase()));
  if (!used.has(base)) return base;
  for (let n = 2; ; n++) if (!used.has(`${base}-${n}`)) return `${base}-${n}`;
}

/** Every referenced file must belong to the store; a deliverable must have passed the virus scan. */
async function checkReferences(tx: Tx, storeId: string, input: ProductParsed) {
  const category = await tx.category.findFirst({ where: { id: input.categoryId, isActive: true }, select: { id: true } });
  if (!category) throw new ActionError("invalid_category", "Choose an active category.");
  if (input.brandId && !(await tx.brand.findFirst({ where: { id: input.brandId }, select: { id: true } }))) {
    throw new ActionError("invalid_brand", "That brand doesn't exist.");
  }
  const fileIds = [
    input.thumbnailFileId, ...input.imageFileIds, input.seo?.metaImageFileId, input.deliverableFileId, input.previewFileId,
    ...input.variants.map((v) => v.imageFileId),
  ].filter((id): id is string => Boolean(id));
  const unique = [...new Set(fileIds)];
  const files = await tx.file.findMany({ where: { id: { in: unique }, storeId }, select: { id: true, scanStatus: true } });
  if (files.length !== unique.length) throw new ActionError("invalid_file", "One of the images or files isn't from your store's uploads.");
  if (files.some((f) => f.scanStatus === "infected")) throw new ActionError("infected_file", "One of the files failed the virus scan. Upload it again.");
  const deliverable = input.deliverableFileId ? files.find((f) => f.id === input.deliverableFileId) : undefined;
  return { deliverableClean: deliverable?.scanStatus === "clean" };
}

function productFields(input: ProductParsed) {
  return {
    name: input.name,
    description: input.description,
    categoryId: input.categoryId,
    brandId: input.brandId ?? null,
    productType: input.productType,
    unit: input.unit,
    sku: input.sku,
    unitPrice: dec(input.unitPrice),
    discountType: input.discountType,
    discountValue: dec(input.discountValue),
    minOrderQty: input.minOrderQty,
    lowStockThreshold: input.lowStockThreshold,
    shippingCost: input.shippingCost !== undefined ? dec(input.shippingCost) : null,
    shippingPerItem: input.shippingPerItem,
    deliveryType: input.deliveryType ?? null,
    thumbnailFileId: input.thumbnailFileId,
    videoUrl: input.videoUrl ?? null,
  };
}

/** Write the input to the product and replace its children. */
async function applyProductInput(tx: Tx, productId: string, input: ProductParsed, actorId: string, deliverableClean: boolean) {
  const before = await tx.product.findUniqueOrThrow({ where: { id: productId }, select: { stockQty: true } });
  // Doc §23: a digital product needs a clean deliverable to be active.
  const isActive = input.isActive && (input.productType === "physical" || deliverableClean);
  await tx.product.update({
    where: { id: productId },
    data: {
      ...productFields(input),
      isActive,
      stockQty: input.stockQty,
      ...(before.stockQty !== input.stockQty ? { stockUpdatedAt: new Date() } : {}),
      updatedBy: actorId,
    },
  });
  if (before.stockQty !== input.stockQty) {
    await tx.stockMovement.create({
      data: { productId, deltaQty: input.stockQty - before.stockQty, reason: "manual_set", balanceAfter: input.stockQty, createdBy: actorId },
    });
  }

  await tx.productImage.deleteMany({ where: { productId } });
  if (input.imageFileIds.length) {
    await tx.productImage.createMany({
      data: input.imageFileIds.map((fileId, sortOrder) => ({ productId, fileId, sortOrder, altText: input.name })),
    });
  }

  await tx.productSpecification.deleteMany({ where: { productId } });
  if (input.specifications.length) {
    await tx.productSpecification.createMany({
      data: input.specifications.map((s, sortOrder) => ({ productId, specKey: s.key, specValue: s.value, groupName: s.group ?? null, sortOrder })),
    });
  }

  await tx.productTag.deleteMany({ where: { productId } });
  for (const name of [...new Set(input.tags)]) {
    const tag = await tx.tag.upsert({ where: { name }, create: { name }, update: {}, select: { id: true } });
    await tx.productTag.create({ data: { productId, tagId: tag.id } });
  }

  await tx.productTranslation.deleteMany({ where: { productId } });
  if (input.translations.length) {
    await tx.productTranslation.createMany({ data: input.translations.map((t) => ({ productId, ...t })) });
  }

  if (input.seo) {
    const seo = { ...input.seo, metaImageFileId: input.seo.metaImageFileId ?? null };
    await tx.productSeo.upsert({ where: { productId }, create: { productId, ...seo }, update: seo });
  }

  for (const kind of ["deliverable", "preview"] as const) {
    const fileId = kind === "deliverable" ? input.deliverableFileId : input.previewFileId;
    if (fileId) await tx.productFile.upsert({ where: { productId_kind: { productId, kind } }, create: { productId, kind, fileId }, update: { fileId } });
    else await tx.productFile.deleteMany({ where: { productId, kind } });
  }

  await syncVariants(tx, productId, input, actorId);
}

/** Upsert variants by SKU, revive soft-deleted ones, soft-delete the ones no longer listed. */
async function syncVariants(tx: Tx, productId: string, input: ProductParsed, actorId: string) {
  // `deletedAt: undefined` opts out of the soft-delete filter: deleted variants keep their SKU/options.
  const existing = await tx.productVariant.findMany({
    where: { productId, deletedAt: undefined },
    select: { id: true, sku: true, options: true, stockQty: true, deletedAt: true },
  });
  const optionsKey = (o: unknown) => JSON.stringify(Object.entries(o as Record<string, string>).sort(([a], [b]) => a.localeCompare(b)));
  const kept = new Set<string>();
  for (const v of input.variants) {
    const match =
      existing.find((e) => e.sku.toUpperCase() === v.sku.toUpperCase()) ??
      existing.find((e) => e.deletedAt !== null && optionsKey(e.options) === optionsKey(v.options));
    const data = { sku: v.sku, label: v.label, options: v.options, price: dec(v.price), stockQty: v.stockQty, imageFileId: v.imageFileId ?? null, isActive: v.isActive };
    let id: string;
    if (match) {
      await tx.productVariant.update({ where: { id: match.id }, data: { ...data, deletedAt: null } });
      id = match.id;
      const previous = match.deletedAt ? 0 : match.stockQty;
      if (previous !== v.stockQty) {
        await tx.stockMovement.create({ data: { productId, variantId: id, deltaQty: v.stockQty - previous, reason: "manual_set", balanceAfter: v.stockQty, createdBy: actorId } });
      }
    } else {
      id = (await tx.productVariant.create({ data: { productId, ...data }, select: { id: true } })).id;
      if (v.stockQty > 0) {
        await tx.stockMovement.create({ data: { productId, variantId: id, deltaQty: v.stockQty, reason: "manual_set", balanceAfter: v.stockQty, createdBy: actorId } });
      }
    }
    kept.add(id);
  }
  const removed = existing.filter((e) => e.deletedAt === null && !kept.has(e.id)).map((e) => e.id);
  if (removed.length) await tx.productVariant.updateMany({ where: { id: { in: removed } }, data: { deletedAt: new Date(), isActive: false } });
}

async function storeOwnerId(tx: Tx, storeId: string): Promise<string> {
  return (await tx.store.findUniqueOrThrow({ where: { id: storeId }, select: { ownerUserId: true } })).ownerUserId;
}

export async function createProductForStore(actor: ProductActor, rawInput: unknown): Promise<ProductWriteResult> {
  const input = productInputSchema.parse(rawInput);
  return db.$transaction(async (tx) => {
    const store = await tx.store.findUnique({ where: { id: actor.storeId }, select: { isInHouse: true } });
    if (!store) throw new ActionError("store_not_found", "This store no longer exists.");
    const { deliverableClean } = await checkReferences(tx, actor.storeId, input);
    if (await tx.product.findFirst({ where: { storeId: actor.storeId, sku: input.sku, deletedAt: undefined }, select: { id: true } })) {
      throw new ActionError("duplicate_sku", `You already have a product with SKU ${input.sku}.`);
    }

    const product = await tx.product.create({
      data: {
        storeId: actor.storeId,
        slug: await uniqueSlug(tx, actor.storeId, input.name),
        ...productFields(input),
        stockQty: 0,
        approvalStatus: store.isInHouse ? "approved" : "pending",
        publishedAt: store.isInHouse ? new Date() : null,
        createdBy: actor.userId,
      },
      select: { id: true },
    });
    await applyProductInput(tx, product.id, input, actor.userId, deliverableClean);

    let requestId: string | null = null;
    if (!store.isInHouse) {
      requestId = (await tx.productApprovalRequest.create({
        data: { productId: product.id, storeId: actor.storeId, requestType: "new", submittedBy: actor.userId },
        select: { id: true },
      })).id;
    }
    await audit(tx, {
      actorUserId: actor.userId, storeId: actor.storeId, action: "product.create", entityType: "product", entityId: product.id,
      after: { ...input, approvalRequestId: requestId },
    });
    return { productId: product.id, applied: true, approvalStatus: store.isInHouse ? "approved" : "pending", requestId };
  });
}

export async function updateProductForStore(actor: ProductActor, productId: string, rawInput: unknown): Promise<ProductWriteResult> {
  const id = z.uuid().parse(productId);
  const input = productInputSchema.parse(rawInput);
  return db.$transaction(async (tx) => {
    const locked = await tx.$queryRaw<{ id: string }[]>`
      SELECT id FROM products WHERE id = ${id}::uuid AND store_id = ${actor.storeId}::uuid AND deleted_at IS NULL FOR UPDATE`;
    if (locked.length === 0) throw new ActionError("product_not_found", "That product isn't in your store.");
    const product = await tx.product.findUniqueOrThrow({
      where: { id },
      select: { id: true, sku: true, approvalStatus: true, store: { select: { isInHouse: true } } },
    });
    const { deliverableClean } = await checkReferences(tx, actor.storeId, input);
    if (input.sku.toUpperCase() !== product.sku.toUpperCase() &&
        (await tx.product.findFirst({ where: { storeId: actor.storeId, sku: input.sku, deletedAt: undefined }, select: { id: true } }))) {
      throw new ActionError("duplicate_sku", `You already have a product with SKU ${input.sku}.`);
    }
    const before = await tx.product.findUniqueOrThrow({ where: { id }, select: { ...productSnapshotSelect } });
    const pending = await tx.productApprovalRequest.findFirst({ where: { productId: id, status: "pending" }, select: { id: true, requestType: true } });

    // In-house, or not live yet (draft / new request pending / denied): write directly.
    if (product.store.isInHouse || product.approvalStatus !== "approved") {
      await applyProductInput(tx, id, input, actor.userId, deliverableClean);
      let requestId = pending?.id ?? null;
      let approvalStatus = product.approvalStatus;
      if (product.store.isInHouse) {
        approvalStatus = "approved";
        await tx.product.update({ where: { id }, data: { approvalStatus, publishedAt: new Date() } });
      } else if (!pending) {
        // Draft or denied: resubmit for review.
        requestId = (await tx.productApprovalRequest.create({
          data: { productId: id, storeId: actor.storeId, requestType: "new", submittedBy: actor.userId },
          select: { id: true },
        })).id;
        approvalStatus = "pending";
        await tx.product.update({ where: { id }, data: { approvalStatus } });
      }
      await audit(tx, { actorUserId: actor.userId, storeId: actor.storeId, action: "product.update", entityType: "product", entityId: id, before, after: input });
      return { productId: id, applied: true, approvalStatus, requestId };
    }

    // Live seller product: queue the change as an update request (replacing an earlier pending one).
    const changes = input as unknown as Prisma.InputJsonValue;
    const requestId = pending
      ? (await tx.productApprovalRequest.update({ where: { id: pending.id }, data: { changes, submittedBy: actor.userId, submittedAt: new Date() }, select: { id: true } })).id
      : (await tx.productApprovalRequest.create({ data: { productId: id, storeId: actor.storeId, requestType: "update", changes, submittedBy: actor.userId }, select: { id: true } })).id;
    await audit(tx, {
      actorUserId: actor.userId, storeId: actor.storeId, action: "product.update_requested", entityType: "product", entityId: id,
      before, after: { ...input, approvalRequestId: requestId },
    });
    return { productId: id, applied: false, approvalStatus: "approved", requestId };
  });
}

const productSnapshotSelect = {
  name: true, sku: true, unitPrice: true, discountType: true, discountValue: true, stockQty: true, isActive: true,
  approvalStatus: true, categoryId: true,
} as const;

export interface DecisionResult {
  requestId: string;
  productId: string;
  status: "approved" | "denied";
}

async function lockPendingRequest(tx: Tx, requestId: string) {
  const id = z.uuid().parse(requestId);
  const rows = await tx.$queryRaw<{ id: string }[]>`SELECT id FROM product_approval_requests WHERE id = ${id}::uuid FOR UPDATE`;
  if (rows.length === 0) throw new ActionError("request_not_found", "That request doesn't exist.");
  const request = await tx.productApprovalRequest.findUniqueOrThrow({
    where: { id },
    select: { id: true, status: true, requestType: true, changes: true, productId: true, storeId: true, product: { select: { name: true, deletedAt: true } } },
  });
  if (request.status !== "pending") throw new ActionError("already_decided", `This request was already ${request.status}.`);
  if (request.product.deletedAt) throw new ActionError("product_deleted", "The seller deleted this product.");
  return request;
}

export async function approveProductRequest(adminUserId: string, requestId: string): Promise<DecisionResult> {
  return db.$transaction(async (tx) => {
    const request = await lockPendingRequest(tx, requestId);
    const before = await tx.product.findUniqueOrThrow({ where: { id: request.productId }, select: productSnapshotSelect });
    if (request.requestType === "update") {
      const parsed = productInputSchema.safeParse(request.changes);
      if (!parsed.success) throw new ActionError("invalid_changes", "This request's changes are no longer valid. Deny it and ask the seller to resubmit.");
      const { deliverableClean } = await checkReferences(tx, request.storeId, parsed.data);
      await applyProductInput(tx, request.productId, parsed.data, adminUserId, deliverableClean);
    }
    const now = new Date();
    await tx.product.update({
      where: { id: request.productId },
      data: { approvalStatus: "approved", updatedBy: adminUserId, ...(request.requestType === "new" ? { publishedAt: now } : {}) },
    });
    await tx.productApprovalRequest.update({ where: { id: request.id }, data: { status: "approved", decidedBy: adminUserId, decidedAt: now } });
    await notify(tx, {
      userId: await storeOwnerId(tx, request.storeId),
      storeId: request.storeId,
      type: "product.approved",
      title: request.requestType === "new" ? `${request.product.name} is live` : `Your changes to ${request.product.name} are live`,
      linkUrl: `/vendor/products/${request.productId}/edit`,
      data: { productId: request.productId, requestId: request.id },
    });
    await audit(tx, {
      actorUserId: adminUserId, storeId: request.storeId, action: "product.approve", entityType: "product_approval_request", entityId: request.id,
      before, after: { requestType: request.requestType, status: "approved" },
    });
    return { requestId: request.id, productId: request.productId, status: "approved" };
  });
}

const DENY_REASON_TEXT: Record<string, string> = {
  policy: "It doesn't meet the marketplace policies.",
  images: "The images need to be clearer or show the product.",
  description: "The description needs more detail.",
  pricing: "The price looks wrong.",
  category: "It's in the wrong category.",
  other: "",
};

export async function denyProductRequest(adminUserId: string, requestId: string, rawInput: unknown): Promise<DecisionResult> {
  const input = denyRequestInputSchema.parse(rawInput);
  return db.$transaction(async (tx) => {
    const request = await lockPendingRequest(tx, requestId);
    const now = new Date();
    // A denied update leaves the live product as it was; a denied new product stays unpublished.
    if (request.requestType === "new") {
      await tx.product.update({ where: { id: request.productId }, data: { approvalStatus: "denied", updatedBy: adminUserId } });
    }
    await tx.productApprovalRequest.update({
      where: { id: request.id },
      data: { status: "denied", decidedBy: adminUserId, decidedAt: now, denyReason: input.reason, noteToSeller: input.note ?? null },
    });
    await notify(tx, {
      userId: await storeOwnerId(tx, request.storeId),
      storeId: request.storeId,
      type: "product.denied",
      title: request.requestType === "new" ? `${request.product.name} wasn't approved` : `Your changes to ${request.product.name} weren't approved`,
      body: [DENY_REASON_TEXT[input.reason], input.note].filter(Boolean).join(" "),
      linkUrl: `/vendor/products/${request.productId}/edit`,
      data: { productId: request.productId, requestId: request.id, reason: input.reason },
    });
    await audit(tx, {
      actorUserId: adminUserId, storeId: request.storeId, action: "product.deny", entityType: "product_approval_request", entityId: request.id,
      after: { requestType: request.requestType, status: "denied", reason: input.reason, note: input.note ?? null },
    });
    return { requestId: request.id, productId: request.productId, status: "denied" };
  });
}
