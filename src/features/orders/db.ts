import { prisma } from "@/lib/prisma";
import type { OrderStatus } from "@/generated/prisma/client";

export async function getUserOrders(userId: string) {
  return prisma.order.findMany({
    where: { userId },
    include: {
      items: {
        include: {
          product: {
            select: {
              id: true,
              name: true,
              images: true,
            },
          },
        },
      },
      vendor: {
        select: {
          id: true,
          storeName: true,
          logo: true,
        },
      },
      payment: true,
      shipment: true,
    },
    orderBy: { createdAt: "desc" },
  });
}

export async function getOrderById(orderId: string) {
  return prisma.order.findUnique({
    where: { id: orderId },
    include: {
      items: {
        include: {
          product: {
            select: {
              id: true,
              name: true,
              images: true,
              vendor: {
                select: {
                  id: true,
                  storeName: true,
                },
              },
            },
          },
        },
      },
      vendor: true,
      user: {
        select: {
          id: true,
          email: true,
          firstName: true,
          lastName: true,
        },
      },
      payment: true,
      shipment: true,
    },
  });
}

export async function getVendorOrders(vendorId: string, status?: OrderStatus) {
  return prisma.order.findMany({
    where: {
      vendorId,
      ...(status && { status }),
    },
    include: {
      items: {
        include: {
          product: {
            select: {
              name: true,
              sku: true,
            },
          },
        },
      },
      user: {
        select: {
          id: true,
          email: true,
          firstName: true,
          lastName: true,
        },
      },
      payment: true,
      shipment: true,
    },
    orderBy: { createdAt: "desc" },
  });
}

export async function getPendingOrders() {
  return prisma.order.findMany({
    where: { status: "PENDING" },
    include: {
      items: true,
      vendor: {
        select: {
          storeName: true,
        },
      },
      user: {
        select: {
          email: true,
          firstName: true,
        },
      },
    },
    orderBy: { createdAt: "asc" },
  });
}

export async function updateOrderStatus(orderId: string, status: OrderStatus) {
  return prisma.order.update({
    where: { id: orderId },
    data: { status },
    include: {
      items: true,
      payment: true,
      shipment: true,
    },
  });
}

export async function getOrderByNumber(orderNumber: string) {
  return prisma.order.findUnique({
    where: { orderNumber },
    include: {
      items: {
        include: { product: true },
      },
      vendor: true,
      payment: true,
      shipment: true,
    },
  });
}

export async function getOrdersForReporting(vendorId: string, fromDate: Date, toDate: Date) {
  return prisma.order.findMany({
    where: {
      vendorId,
      createdAt: {
        gte: fromDate,
        lte: toDate,
      },
    },
    include: {
      items: true,
      payment: true,
    },
  });
}

export async function getTotalVendorEarnings(vendorId: string) {
  const orders = await prisma.order.findMany({
    where: {
      vendorId,
      status: {
        in: ["DELIVERED", "SHIPPED"],
      },
      payment: {
        status: "COMPLETED",
      },
    },
    select: {
      total: true,
    },
  });

  return orders.reduce((sum, order) => sum + order.total, 0);
}

export async function getRecentOrders(limit = 10) {
  return prisma.order.findMany({
    include: {
      user: {
        select: {
          firstName: true,
          lastName: true,
          email: true,
        },
      },
      vendor: {
        select: {
          storeName: true,
        },
      },
      items: true,
    },
    orderBy: { createdAt: "desc" },
    take: limit,
  });
}
