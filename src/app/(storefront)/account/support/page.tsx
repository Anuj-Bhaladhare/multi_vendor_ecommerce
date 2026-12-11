import type { Metadata } from "next";
import { listTickets } from "@/features/account/api";
import { SupportTickets } from "@/features/account/components/SupportTickets";
import { requireCustomer } from "@/features/auth/session";
import { listCustomerOrders } from "@/features/orders/api";

export const metadata: Metadata = { title: "Support tickets" };

export default async function SupportPage() {
  const viewer = await requireCustomer();
  const [tickets, orders] = await Promise.all([listTickets(viewer.id), listCustomerOrders(viewer.id)]);
  const related = orders.flatMap((o) => o.subOrders.map((s) => ({ value: `${o.number}|${s.id}`, label: `#${o.number} · ${s.seller}` })));
  return <SupportTickets tickets={tickets.map((t) => ({ ...t }))} related={related} />;
}
