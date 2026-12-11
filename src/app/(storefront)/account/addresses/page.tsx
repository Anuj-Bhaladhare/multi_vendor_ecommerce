import type { Metadata } from "next";
import { listAddresses } from "@/features/account/api";
import { AddressBook } from "@/features/account/components/AddressBook";
import { requireCustomer } from "@/features/auth/session";

export const metadata: Metadata = { title: "My addresses" };

export default async function AddressesPage() {
  const viewer = await requireCustomer();
  const addresses = await listAddresses(viewer.id);
  return <AddressBook addresses={addresses.map((a) => ({ ...a }))} />;
}
