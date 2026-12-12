import { prisma } from "@/lib/prisma";
import type { ProductStatus } from "@/generated/prisma/client";

export async function getProductById(id: string) {
  return prisma.product.findUnique({
    where: { id },
    include: {
      vendor: true,
      category: true,
    },
  });
}

export async function getProductBySlug(vendorId: string, slug: string) {
  return prisma.product.findUnique({
    where: {
      vendorId_slug: { vendorId, slug },
    },
    include: {
      vendor: true,
      category: true,
    },
  });
}

export async function getProductsByVendor(vendorId: string, status?: ProductStatus) {
  return prisma.product.findMany({
    where: {
      vendorId,
      ...(status && { status }),
    },
    include: {
      category: true,
    },
    orderBy: { createdAt: "desc" },
  });
}

export async function getApprovedProducts(categoryId?: string) {
  return prisma.product.findMany({
    where: {
      status: "APPROVED",
      isActive: true,
      ...(categoryId && { categoryId }),
    },
    include: {
      vendor: {
        select: {
          id: true,
          storeName: true,
          logo: true,
          rating: true,
        },
      },
      category: true,
    },
    orderBy: { createdAt: "desc" },
  });
}

export async function searchProducts(query: string, limit = 20) {
  const lowerQuery = query.toLowerCase();
  return prisma.product.findMany({
    where: {
      status: "APPROVED",
      isActive: true,
      OR: [
        { name: { contains: lowerQuery, mode: "insensitive" } },
        { description: { contains: lowerQuery, mode: "insensitive" } },
        { sku: { contains: lowerQuery, mode: "insensitive" } },
      ],
    },
    include: {
      vendor: {
        select: {
          storeName: true,
          logo: true,
        },
      },
    },
    take: limit,
  });
}

export async function getProductsByCategory(categorySlug: string) {
  return prisma.product.findMany({
    where: {
      status: "APPROVED",
      isActive: true,
      category: { slug: categorySlug },
    },
    include: {
      vendor: {
        select: {
          storeName: true,
          logo: true,
          rating: true,
        },
      },
    },
    orderBy: { createdAt: "desc" },
  });
}

export async function getPendingProducts() {
  return prisma.product.findMany({
    where: { status: "PENDING" },
    include: {
      vendor: {
        select: {
          storeName: true,
        },
      },
      category: true,
    },
    orderBy: { createdAt: "asc" },
  });
}

export async function getProductPendingUpdates() {
  return prisma.product.findMany({
    where: {
      requestKind: "update",
      pendingUpdate: {
        isNot: null,
      },
    },
    include: {
      vendor: {
        select: {
          storeName: true,
        },
      },
      pendingUpdate: true,
    },
  });
}

export async function approveProduct(productId: string) {
  return prisma.product.update({
    where: { id: productId },
    data: { status: "APPROVED" },
  });
}

export async function rejectProduct(productId: string, reason: string) {
  return prisma.product.update({
    where: { id: productId },
    data: {
      status: "REJECTED",
      denyReason: reason,
    },
  });
}

export async function updateProductStock(productId: string, quantity: number) {
  return prisma.product.update({
    where: { id: productId },
    data: { quantity },
  });
}

export async function incrementProductRating(productId: string, rating: number) {
  const product = await prisma.product.findUnique({
    where: { id: productId },
    select: { rating: true, totalReviews: true },
  });

  if (!product) return null;

  const newRating =
    (product.rating * product.totalReviews + rating) / (product.totalReviews + 1);

  return prisma.product.update({
    where: { id: productId },
    data: {
      rating: newRating,
      totalReviews: product.totalReviews + 1,
    },
  });
}
