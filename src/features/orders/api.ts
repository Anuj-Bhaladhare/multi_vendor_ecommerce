/** Orders data boundary (mock-backed). Seller access is always scoped by storeId on the server. */
import { CUSTOMERS } from "@/features/people/mock";
import type { Customer } from "@/features/people/types";
import { ORDERS } from "./mock";
import { COMMISSION_RATE, TAX_RATE, nextStatuses, orderTotals, subOrderSubtotal } from "./calc";
import type { Order, SubOrder, SubOrderRow, SubOrderStatus } from "./types";

function toRow(o: Order, s: SubOrder): SubOrderRow {
  const subtotal = subOrderSubtotal(s);
  const tax = Math.round(subtotal * TAX_RATE);
  const commission = Math.round(subtotal * COMMISSION_RATE);
  const orderSubtotal = o.subOrders.reduce((a, x) => a + subOrderSubtotal(x), 0);
  return {
    ...s,
    placedAt: o.placedAt,
    customerId: o.customerId,
    customerName: o.customerName,
    customerPhone: o.customerPhone,
    paymentStatus: s.status === "Canceled" || s.status === "Returned" || s.status === "Failed to deliver" ? "Refunded" : o.paymentStatus,
    paymentChannel: o.paymentChannel,
    subtotal,
    productDiscount: s.items.reduce((a, it) => a + Math.max(0, (it.compareAt ?? it.unitPrice) - it.unitPrice) * it.qty, 0),
    couponShare: orderSubtotal ? Math.round((o.couponDiscount * subtotal) / orderSubtotal) : 0,
    tax,
    total: subtotal + tax + s.shipping,
    commission,
    net: subtotal - commission + s.shipping,
    itemsCount: s.items.reduce((a, it) => a + it.qty, 0),
  };
}

export async function listCustomerOrders(customerId: string): Promise<Order[]> {
  return ORDERS.filter((o) => o.customerId === customerId);
}

export async function getCustomerOrder(customerId: string, number: number): Promise<Order | null> {
  const o = ORDERS.find((x) => x.number === number);
  return o && o.customerId === customerId ? o : null;
}

export async function listSubOrders(opts: { storeId?: string } = {}): Promise<SubOrderRow[]> {
  const rows: SubOrderRow[] = [];
  for (const o of ORDERS) for (const s of o.subOrders) if (!opts.storeId || s.storeId === opts.storeId) rows.push(toRow(o, s));
  return rows.sort((a, b) => b.placedAt.localeCompare(a.placedAt));
}

export async function getSubOrder(storeId: string, number: number): Promise<{ order: Order; sub: SubOrderRow } | null> {
  for (const o of ORDERS) {
    const s = o.subOrders.find((x) => x.number === number);
    if (s) return s.storeId === storeId ? { order: o, sub: toRow(o, s) } : null;
  }
  return null;
}

export async function listOrders(): Promise<Order[]> {
  return ORDERS;
}

export async function getOrder(number: number): Promise<Order | null> {
  return ORDERS.find((o) => o.number === number) ?? null;
}

/** Seller status change; returns an error string when the transition isn't allowed. */
export async function updateSubOrderStatus(storeId: string, number: number, status: SubOrderStatus): Promise<string | null> {
  for (const o of ORDERS) {
    const s = o.subOrders.find((x) => x.number === number);
    if (!s) continue;
    if (s.storeId !== storeId) return "Order not found.";
    if (!nextStatuses(s.status).includes(status)) return `An order that is ${s.status.toLowerCase()} can’t move to ${status.toLowerCase()}.`;
    s.status = status;
    const idx = { Confirmed: 1, Packaging: 2, "Out for delivery": 4, Delivered: 5 }[status as string];
    if (idx != null) {
      const now = new Date().toISOString().slice(0, 16);
      for (let i = 0; i <= idx; i++) s.timeline[i] ??= now;
    }
    return null;
  }
  return "Order not found.";
}

/** Customers with order aggregates (admin). */
export async function listCustomersWithStats(): Promise<Customer[]> {
  return CUSTOMERS.map((c) => {
    const mine = ORDERS.filter((o) => o.customerId === c.id);
    return { ...c, ordersCount: mine.length, lastOrderAt: mine.map((o) => o.placedAt).sort().at(-1), totalSpent: mine.reduce((a, o) => a + (o.paymentStatus === "Refunded" || o.paymentStatus === "Voided" ? 0 : orderTotals(o).total), 0) };
  });
}

/** Customer can cancel a package only before the seller starts packing (Pending / Confirmed). */
export async function cancelCustomerSubOrders(customerId: string, orderNumber: number, subIds: string[]): Promise<{ cancelled: string[]; refused: string[] } | null> {
  const o = ORDERS.find((x) => x.number === orderNumber);
  if (!o || o.customerId !== customerId) return null;
  const cancelled: string[] = [];
  const refused: string[] = [];
  for (const id of subIds) {
    const s = o.subOrders.find((x) => x.id === id);
    if (!s) continue;
    if (s.status === "Pending" || s.status === "Confirmed") {
      s.status = "Canceled";
      cancelled.push(id);
    } else refused.push(id);
  }
  if (o.subOrders.every((s) => s.status === "Canceled") && o.paymentStatus === "Authorized") o.paymentStatus = "Voided";
  return { cancelled, refused };
}
