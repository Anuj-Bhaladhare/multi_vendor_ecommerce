import "server-only";

import { db } from "@/lib/db";

import { AuthError } from "./errors";
import { getSessionUser } from "./scope";

// RBAC (doc §14): user_roles → role_permissions → permissions.

const ADMIN_ROLES = ["admin", "master_admin"];

export async function permissionsForRoles(roleKeys: readonly string[]): Promise<Set<string>> {
  if (roleKeys.length === 0) return new Set();
  const rows = await db.rolePermission.findMany({
    where: { role: { key: { in: [...roleKeys] } } },
    select: { permission: { select: { key: true } } },
  });
  return new Set(rows.map((r) => r.permission.key));
}

export async function requirePermission(scope: { roles: readonly string[] }, permission: string): Promise<void> {
  const granted = await permissionsForRoles(scope.roles);
  if (!granted.has(permission)) throw new AuthError("forbidden", "You don't have permission to do that.");
}

export interface AdminScope {
  userId: string;
  roles: string[];
}

/** Platform roles of a user (roles with no store). */
export async function resolveAdminScope(userId: string): Promise<AdminScope> {
  const rows = await db.userRole.findMany({
    where: { userId, storeId: null, role: { key: { in: ADMIN_ROLES } } },
    select: { role: { select: { key: true } } },
  });
  if (rows.length === 0) throw new AuthError("forbidden", "This account isn't a marketplace admin.");
  return { userId, roles: rows.map((r) => r.role.key).sort() };
}

/** Admin console scope for the current request, checked against a permission. */
export async function getAdminScope(permission: string): Promise<AdminScope> {
  const session = await getSessionUser("admin");
  if (!session) throw new AuthError("unauthenticated", "Sign in to the admin console.");
  const scope = await resolveAdminScope(session.userId);
  await requirePermission(scope, permission);
  return scope;
}

/** Signed-in storefront customer. */
export async function getCustomerUserId(): Promise<string> {
  const session = await getSessionUser("storefront");
  if (!session) throw new AuthError("unauthenticated", "Sign in to continue.");
  return session.userId;
}
