/** Pure cart pricing shared by the client UI and the server checkout action. Cents throughout. */
import { TAX_RATE } from "@/features/orders/calc";

export type ShipKey = "standard" | "express" | "pickup";
export interface ShipMethod {
  key: ShipKey;
  label: string;
  price: number;
  eta: string;
  etaDays: number;
}
export const SHIP_METHODS: ShipMethod[] = [
  { key: "standard", label: "Standard", price: 499, eta: "3–5 business days", etaDays: 4 },
  { key: "express", label: "Express", price: 1299, eta: "1–2 business days", etaDays: 2 },
  { key: "pickup", label: "Pickup point", price: 0, eta: "ready in 24 h", etaDays: 1 },
];
/** Standard delivery is free per seller from this subtotal. */
export const FREE_STANDARD_FROM = 5000;

export interface PricedLine {
  productId: string;
  storeId: string;
  seller: string;
  name: string;
  variant: string;
  qty: number;
  price: number;
  compareAt?: number;
}

export interface SellerGroup<L extends PricedLine = PricedLine> {
  storeId: string;
  seller: string;
  lines: L[];
  count: number;
  sale: number;
  list: number;
  method: ShipMethod;
  shipCost: number;
  freeLeft: number;
}

export interface CartTotals<L extends PricedLine = PricedLine> {
  groups: SellerGroup<L>[];
  items: number;
  list: number;
  sale: number;
  discount: number;
  shipping: number;
  tax: number;
  total: number;
}

export function shipCost(method: ShipMethod, sale: number): number {
  return method.key === "standard" && sale >= FREE_STANDARD_FROM ? 0 : method.price;
}

export function priceCart<L extends PricedLine>(lines: L[], shipping: Record<string, ShipKey>): CartTotals<L> {
  const byStore = new Map<string, L[]>();
  for (const l of lines) byStore.set(l.storeId, [...(byStore.get(l.storeId) ?? []), l]);
  const groups = [...byStore.entries()].map(([storeId, ls]) => {
    const sale = ls.reduce((a, l) => a + l.price * l.qty, 0);
    const list = ls.reduce((a, l) => a + (l.compareAt ?? l.price) * l.qty, 0);
    const method = SHIP_METHODS.find((m) => m.key === shipping[storeId]) ?? SHIP_METHODS[0];
    return { storeId, seller: ls[0].seller, lines: ls, count: ls.reduce((a, l) => a + l.qty, 0), sale, list, method, shipCost: shipCost(method, sale), freeLeft: Math.max(0, FREE_STANDARD_FROM - sale) };
  });
  const sale = groups.reduce((a, g) => a + g.sale, 0);
  const list = groups.reduce((a, g) => a + g.list, 0);
  const ship = groups.reduce((a, g) => a + g.shipCost, 0);
  const tax = Math.round(sale * TAX_RATE);
  return { groups, items: groups.reduce((a, g) => a + g.count, 0), list, sale, discount: list - sale, shipping: ship, tax, total: sale + ship + tax };
}
