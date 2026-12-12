import "server-only";

import type { Prisma } from "@/generated/prisma/client";
import type { Tx } from "@/lib/db";

export interface NotificationInput {
  userId: string;
  storeId?: string | null;
  /** Dotted event key, e.g. `product.approved`, `order.status_changed`. */
  type: string;
  title: string;
  body?: string | null;
  linkUrl?: string | null;
  data?: Prisma.InputJsonValue;
}

/** In-app notification, written in the caller's transaction. Email/push fan-out reads these later. */
export async function notify(tx: Tx, n: NotificationInput): Promise<void> {
  await tx.notification.create({
    data: {
      userId: n.userId,
      storeId: n.storeId ?? null,
      type: n.type.slice(0, 60),
      title: n.title.slice(0, 160),
      body: n.body ?? null,
      linkUrl: n.linkUrl ?? null,
      data: n.data,
    },
  });
}
