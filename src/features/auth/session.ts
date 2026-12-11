/**
 * Session boundary.
 *
 * No authentication backend is configured (PRD §15 Q10 is open), so the app runs in
 * PREVIEW MODE: each surface renders with a fixed sample identity. Every data call is still
 * scoped by the viewer on the server, so swapping this file for real auth keeps ownership
 * checks intact. Do not ship preview mode to production.
 */
import { redirect } from "next/navigation";

export type Role = "CUSTOMER" | "VENDOR" | "ADMIN";
export type VendorStatus = "Pending" | "Active" | "Suspended";

export interface Viewer {
  id: string;
  role: Role;
  name: string;
  firstName: string;
  email: string;
  /** Vendors only. */
  storeId?: string;
  storeName?: string;
  vendorStatus?: VendorStatus;
  isPreview: boolean;
}

export const AUTH_CONFIGURED = false;

const PREVIEW: Record<Role, Viewer> = {
  CUSTOMER: { id: "cus-001", role: "CUSTOMER", name: "Maya Chen", firstName: "Maya", email: "maya.chen@gmail.com", isPreview: true },
  VENDOR: { id: "ven-mf", role: "VENDOR", name: "James Dawson", firstName: "James", email: "james@gmail.com", storeId: "marlow-and-finch", storeName: "Marlow & Finch", vendorStatus: "Active", isPreview: true },
  ADMIN: { id: "adm-1", role: "ADMIN", name: "Elena Vasquez", firstName: "Elena", email: "elena@stoa.market", isPreview: true },
};

/** Post-login destination by role. */
export const HOME_FOR_ROLE: Record<Role, string> = { CUSTOMER: "/account", VENDOR: "/vendor", ADMIN: "/admin" };

export async function getViewer(role: Role): Promise<Viewer> {
  return PREVIEW[role];
}

export async function requireCustomer(): Promise<Viewer> {
  return getViewer("CUSTOMER");
}

/** Vendors must be approved (Active) to use seller-hub capabilities. */
export async function requireApprovedVendor(): Promise<Viewer & { storeId: string }> {
  const v = await getViewer("VENDOR");
  if (v.role !== "VENDOR" || !v.storeId) redirect("/vendor/login");
  if (v.vendorStatus !== "Active") redirect("/vendor/register?status=pending");
  return v as Viewer & { storeId: string };
}

export async function requireAdmin(): Promise<Viewer> {
  const v = await getViewer("ADMIN");
  if (v.role !== "ADMIN") redirect("/login");
  return v;
}
