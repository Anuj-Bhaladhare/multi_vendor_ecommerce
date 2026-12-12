import "server-only";

import type { Prisma } from "@/generated/prisma/client";
import type { Tx } from "@/lib/db";
import { walkPlain } from "@/lib/plain";

// Every admin/seller write inserts an audit row in the same transaction (CLAUDE.md §12.6, doc §17).
// audit_logs is append-only (UPDATE/DELETE blocked by trigger) and partitioned monthly.

export const REDACTED = "[REDACTED]";

/** Normalised (lower-case, no underscores) key names that are never written to the audit log. */
const SECRET_KEYS = new Set(["password", "passwordhash", "tinencrypted", "tin", "tokenhash", "refreshtokenhash"]);

export function isSecretKey(key: string): boolean {
  const k = key.toLowerCase().replace(/_/g, "");
  return SECRET_KEYS.has(k) || k.endsWith("tokenhash") || k.endsWith("secret");
}

/** Redact secrets at any depth and make the value JSON-safe (Decimal/bigint/Date → string). */
export function redactForAudit(value: unknown): Prisma.InputJsonValue | undefined {
  if (value === undefined || value === null) return undefined;
  return walkPlain(value, {
    replaceKey: (key) => (isSecretKey(key) ? { replace: true, value: REDACTED } : undefined),
    onBinary: () => "[binary]",
  }) as Prisma.InputJsonValue;
}

export interface AuditEntry {
  actorUserId: string | null;
  /** e.g. `product.approve`, `customer.block`, `order.status_change`, `coupon.delete` */
  action: string;
  entityType: string;
  entityId: string;
  storeId?: string | null;
  actorRole?: string | null;
  before?: unknown;
  after?: unknown;
  ipAddress?: string | null;
  userAgent?: string | null;
}

/** Write one audit row with the caller's transaction client. Returns the audit id. */
export async function audit(tx: Tx, entry: AuditEntry): Promise<string> {
  const row = await tx.auditLog.create({
    data: {
      actorUserId: entry.actorUserId,
      actorRole: entry.actorRole ?? null,
      storeId: entry.storeId ?? null,
      action: entry.action,
      entityType: entry.entityType,
      entityId: entry.entityId,
      before: redactForAudit(entry.before),
      after: redactForAudit(entry.after),
      ipAddress: entry.ipAddress ?? null,
      userAgent: entry.userAgent ?? null,
    },
    select: { id: true },
  });
  return row.id.toString();
}
