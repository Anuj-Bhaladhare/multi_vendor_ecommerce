import type { Metadata } from "next";
import { notFound } from "next/navigation";
import { getProfile } from "@/features/account/api";
import { ProfileForm } from "@/features/account/components/ProfileForm";
import { requireCustomer } from "@/features/auth/session";
import { listCustomerOrders } from "@/features/orders/api";
import { pluralize } from "@/lib/utils";

export const metadata: Metadata = { title: "My account" };

export default async function AccountPage() {
  const viewer = await requireCustomer();
  const [profile, orders] = await Promise.all([getProfile(viewer.id), listCustomerOrders(viewer.id)]);
  if (!profile) notFound();
  const sellers = new Set(orders.flatMap((o) => o.subOrders.map((s) => s.storeId))).size;
  return <ProfileForm profile={profile} statsLine={`Verified buyer · ${pluralize(orders.length, "order")} from ${pluralize(sellers, "seller")}`} />;
}
