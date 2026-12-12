import "server-only";

import { createHash } from "node:crypto";

import { cookies } from "next/headers";
import { cache } from "react";

import type { SessionSurface, StoreStatus } from "@/generated/prisma/enums";
import { db } from "@/lib/db";

import { AuthError } from "./errors";

// Seller isolation (CLAUDE.md §12.6, doc §14): every Seller Hub query filters by the storeId resolved
// here from the session — never by a storeId sent from the client.
//
// Sessions (doc §14): the cookie holds an opaque refresh token; the DB stores only its SHA-256
// (sessions.refresh_token_hash). Each surface has its own cookie. The sign-in flow that issues these
// cookies is not built yet (features/auth/session.ts is still preview mode).

export const SESSION_COOKIES: Record<SessionSurface, string> = {
  storefront: "stoa_session",
  seller_hub: "stoa_seller_session",
  admin: "stoa_admin_session",
};

const VENDOR_ROLES = new Set(["vendor_owner", "vendor_staff"]);

export interface SessionUser {
  sessionId: string;
  userId: string;
}

export interface StoreScope {
  storeId: string;
  userId: string;
  /** Role keys that apply in this store: platform roles + roles scoped to this store (+ vendor_owner for the owner). */
  roles: string[];
  storeStatus: StoreStatus;
}

export function hashSessionToken(token: string): string {
  return createHash("sha256").update(token).digest("hex");
}

/** The signed-in user for a surface, or null. Memoised per request. */
export const getSessionUser = cache(async (surface: SessionSurface): Promise<SessionUser | null> => {
  const token = (await cookies()).get(SESSION_COOKIES[surface])?.value;
  if (!token) return null;

  const session = await db.session.findUnique({
    where: { refreshTokenHash: hashSessionToken(token) },
    select: {
      id: true,
      surface: true,
      expiresAt: true,
      revokedAt: true,
      user: { select: { id: true, status: true, deletedAt: true } },
    },
  });
  if (
    !session ||
    session.surface !== surface ||
    session.revokedAt !== null ||
    session.expiresAt <= new Date() ||
    session.user.status !== "active" ||
    session.user.deletedAt !== null
  ) {
    return null;
  }
  return { sessionId: session.id, userId: session.user.id };
});

export interface ResolveStoreScopeOptions {
  /** Pending/suspended stores are rejected unless this is set (e.g. the "application pending" page). */
  allowInactive?: boolean;
}

/**
 * Store membership check, independent of cookies (used by getStoreScope and by jobs/tests).
 * Without a storeId the user's single store is used; a user with several stores must pick one.
 */
export async function resolveStoreScope(
  userId: string,
  storeId?: string,
  { allowInactive = false }: ResolveStoreScopeOptions = {},
): Promise<StoreScope> {
  const [ownedStores, userRoles] = await Promise.all([
    db.store.findMany({
      where: { ownerUserId: userId, ...(storeId ? { id: storeId } : {}) },
      select: { id: true, status: true },
    }),
    db.userRole.findMany({
      where: { userId },
      select: { storeId: true, role: { select: { key: true } } },
    }),
  ]);

  const staffStoreIds = new Set(
    userRoles.filter((r) => r.storeId && VENDOR_ROLES.has(r.role.key)).map((r) => r.storeId as string),
  );
  const memberStoreIds = new Set([...ownedStores.map((s) => s.id), ...staffStoreIds]);

  let targetId = storeId;
  if (!targetId) {
    if (memberStoreIds.size === 0) throw new AuthError("forbidden", "This account doesn't belong to a store.");
    if (memberStoreIds.size > 1) throw new AuthError("forbidden", "This account belongs to several stores; choose one.");
    [targetId] = memberStoreIds;
  }
  if (!targetId || !memberStoreIds.has(targetId)) {
    throw new AuthError("forbidden", "You don't have access to this store.");
  }

  // Soft-deleted stores are excluded by the db extension.
  const store =
    ownedStores.find((s) => s.id === targetId) ??
    (await db.store.findUnique({ where: { id: targetId }, select: { id: true, status: true } }));
  if (!store) throw new AuthError("forbidden", "This store no longer exists.");
  if (!allowInactive && store.status !== "active") {
    throw new AuthError("forbidden", `This store is ${store.status}.`);
  }

  const roles = new Set(
    userRoles.filter((r) => r.storeId === null || r.storeId === targetId).map((r) => r.role.key),
  );
  if (ownedStores.some((s) => s.id === targetId)) roles.add("vendor_owner");

  return { storeId: targetId, userId, roles: [...roles].sort(), storeStatus: store.status };
}

/**
 * The Seller Hub scope for the current request. Throws AuthError("unauthenticated") without a valid
 * seller-hub session and AuthError("forbidden") if the user doesn't belong to the store.
 */
export async function getStoreScope(storeId?: string, options?: ResolveStoreScopeOptions): Promise<StoreScope> {
  const session = await getSessionUser("seller_hub");
  if (!session) throw new AuthError("unauthenticated", "Sign in to the Seller Hub.");
  return resolveStoreScope(session.userId, storeId, options);
}

/**
 * Merge the scope's storeId into a Prisma `where`. Throws if `where` already targets another store,
 * so a client-supplied storeId can never widen the query.
 */
export function withStore<W extends { storeId?: unknown }>(
  scope: Pick<StoreScope, "storeId">,
  where?: W,
): W & { storeId: string } {
  const base = (where ?? {}) as W;
  if (base.storeId !== undefined && base.storeId !== scope.storeId) {
    throw new AuthError("forbidden", "Query targets a different store than the signed-in seller.");
  }
  return { ...base, storeId: scope.storeId };
}
