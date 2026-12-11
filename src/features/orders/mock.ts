import { STOREFRONT_PRODUCTS, PRODUCTS, STORE_BY_NAME } from "@/features/catalog/mock";
import { CUSTOMERS } from "@/features/people/mock";
import { between, isoDaysAgo, pick, seeded } from "@/lib/random";
import type { Order, OrderItem, PaymentChannel, PaymentStatus, ShippingMethod, SubOrder, SubOrderStatus } from "./types";
import { SHIPPING_RATES } from "./calc";

const MAYA_ADDRESS = { label: "Home" as const, name: "Maya Chen", phone: "+1 (718) 555-0136", line1: "214 Kent Ave, Apt 5C", city: "Brooklyn", state: "NY", zip: "11249", country: "United States" };

function item(name: string, variant: string, qty: number, price: number, compare = 0): OrderItem {
  const p = PRODUCTS.find((x) => x.name.startsWith(name));
  return { productId: p?.id ?? "", name: p?.name ?? name, variant, sku: p?.sku ?? "", qty, unitPrice: price * 100, compareAt: compare ? compare * 100 : undefined };
}

function sub(orderNumber: number, idx: number, seller: string, status: SubOrderStatus, method: ShippingMethod, shipping: number, items: OrderItem[], timeline: (string | null)[], extra: Partial<SubOrder> = {}): SubOrder {
  const store = STORE_BY_NAME.get(seller)!;
  return { id: `${orderNumber}-${idx + 1}`, number: orderNumber * 10 + idx + 1, orderNumber, storeId: store.id, seller, status, shippingMethod: method, shipping: Math.round(shipping * 100), items, timeline, ...extra };
}

const t = (d: number, h: number, m = 0) => isoDaysAgo(d, h, m);

/** Maya Chen's orders — copied from the customer account designs. */
const MAYA_ORDERS: Order[] = [
  {
    number: 100196, customerId: "cus-001", customerName: "Maya Chen", customerEmail: "maya.chen@gmail.com", customerPhone: MAYA_ADDRESS.phone,
    placedAt: t(1, 14, 14), paymentLabel: "Visa •••• 4242", paymentChannel: "Card", paymentStatus: "Authorized", couponDiscount: 0, shippingAddress: MAYA_ADDRESS,
    subOrders: [
      sub(100196, 0, "Little Sprout", "Packaging", "Standard", 0, [item("Organic Cotton Romper Set", "Size 12–18 m · Sage", 1, 28), item("Dino Print Pajama Set", "Size 4T · Navy", 2, 24)], [t(1, 14, 14), t(1, 15, 2), t(0, 9, 30), null, null, null], { etaDate: "2026-12-14" }),
      sub(100196, 1, "Pixel Harbor", "Confirmed", "Express", 12.99, [item("Garmin Venu 3 Smartwatch", "Ivory · 45 mm", 1, 399, 449)], [t(1, 14, 14), t(1, 15, 2), null, null, null, null], { etaDate: "2026-12-12" }),
      sub(100196, 2, "Verde Botanics", "Pending", "Standard", 4.99, [item("CeraVe Hydrating Facial Cleanser", "16 fl oz", 1, 17)], [t(1, 14, 14), null, null, null, null, null], { etaDate: "2026-12-15" }),
    ],
  },
  {
    number: 100142, customerId: "cus-001", customerName: "Maya Chen", customerEmail: "maya.chen@gmail.com", customerPhone: MAYA_ADDRESS.phone,
    placedAt: t(16, 9, 41), paymentLabel: "Apple Pay", paymentChannel: "Apple Pay & Google Pay", paymentStatus: "Paid", couponDiscount: 0, shippingAddress: MAYA_ADDRESS,
    subOrders: [sub(100142, 0, "Northwind Audio", "Out for delivery", "Standard", 0, [item("Sony WH-1000XM5", "Black", 1, 348, 399)], [t(16, 9, 41), t(16, 10, 15), t(16, 16, 40), t(15, 8, 5), t(0, 8, 40), null], { carrier: "UPS Ground", tracking: "1Z999AA10123456784", courier: "Dana W.", etaDate: "2026-12-11" })],
  },
  {
    number: 100118, customerId: "cus-001", customerName: "Maya Chen", customerEmail: "maya.chen@gmail.com", customerPhone: MAYA_ADDRESS.phone,
    placedAt: t(29, 18, 20), paymentLabel: "Visa •••• 4242", paymentChannel: "Card", paymentStatus: "Paid", couponDiscount: 1000, shippingAddress: MAYA_ADDRESS,
    subOrders: [
      sub(100118, 0, "Atelier Nomad", "Delivered", "Standard", 0, [item("Pavé Huggie Hoop Earrings", "14k gold vermeil", 1, 70), item("Crystal Tennis Bracelet", "7 in · Silver", 1, 120, 160)], [t(29, 18, 20), t(29, 19, 2), t(28, 10, 10), t(28, 15, 45), t(26, 9, 12), t(26, 13, 36)], { carrier: "USPS Priority", tracking: "9400 1112 0255 6789 4312", courier: "Luis M.", etaDate: "2026-11-14" }),
      sub(100118, 1, "Urban Thread", "Delivered", "Standard", 4.99, [item("Linen Short-Sleeve Camp Shirt", "M · Sand", 1, 48)], [t(29, 18, 20), t(29, 19, 2), t(28, 10, 10), t(28, 15, 45), t(25, 9, 12), t(25, 13, 36)], { carrier: "FedEx Home", tracking: "7712 0458 9903", courier: "Priya K.", etaDate: "2026-11-15" }),
    ],
  },
  {
    number: 100087, customerId: "cus-001", customerName: "Maya Chen", customerEmail: "maya.chen@gmail.com", customerPhone: MAYA_ADDRESS.phone,
    placedAt: t(41, 11, 5), paymentLabel: "Klarna", paymentChannel: "Card", paymentStatus: "Voided", couponDiscount: 0, shippingAddress: MAYA_ADDRESS,
    subOrders: [sub(100087, 0, "Maison Lune", "Canceled", "Standard", 0, [item("Linen Wrap Midi Dress", "S · Oat", 1, 89, 120)], [t(41, 11, 5), null, null, null, null, null])],
  },
  {
    number: 100051, customerId: "cus-001", customerName: "Maya Chen", customerEmail: "maya.chen@gmail.com", customerPhone: MAYA_ADDRESS.phone,
    placedAt: t(69, 16, 47), paymentLabel: "Google Pay", paymentChannel: "Apple Pay & Google Pay", paymentStatus: "Refunded", couponDiscount: 0, shippingAddress: MAYA_ADDRESS,
    subOrders: [sub(100051, 0, "Kettle & Co.", "Returned", "Standard", 0, [item("Ninja Air Fryer Max XL", "Black", 1, 119, 159)], [t(69, 16, 47), t(69, 17, 10), t(68, 9, 0), t(68, 14, 30), t(65, 11, 20), t(65, 16, 2)], { carrier: "UPS Ground", tracking: "1Z999AA10198765432", courier: "Sam R.", etaDate: "2026-10-06" })],
  },
];

// ---------------------------------------------------------------------------
// Generated marketplace orders for seller/admin views
// ---------------------------------------------------------------------------
const rand = seeded(2026);
const STATUS_WEIGHTS: [SubOrderStatus, number][] = [["Delivered", 46], ["Pending", 10], ["Confirmed", 9], ["Packaging", 6], ["Out for delivery", 8], ["Canceled", 7], ["Returned", 6], ["Failed to deliver", 4]];
const CARRIERS = ["UPS Ground", "USPS Priority", "FedEx Home", "DHL Express"];
const COURIERS = ["Marcus Reed", "Priya Nair", "Tomás Ortega", "Hana Sato"];
const CHANNELS: PaymentChannel[] = ["Card", "Card", "Card", "Apple Pay & Google Pay", "Apple Pay & Google Pay", "Bank debits (ACH)"];

function weightedStatus(): SubOrderStatus {
  const total = STATUS_WEIGHTS.reduce((a, [, w]) => a + w, 0);
  let r = rand() * total;
  for (const [s, w] of STATUS_WEIGHTS) {
    if ((r -= w) < 0) return s;
  }
  return "Delivered";
}

function timelineFor(status: SubOrderStatus, days: number): (string | null)[] {
  const steps = { Pending: 1, Confirmed: 2, Packaging: 3, "Out for delivery": 5, Delivered: 6, Returned: 6, "Failed to deliver": 5, Canceled: 1 }[status];
  return Array.from({ length: 6 }, (_, i) => (i < steps ? isoDaysAgo(Math.max(0, days - i * 0.6), 9 + i, (i * 17) % 60) : null));
}

const sellable = STOREFRONT_PRODUCTS.filter((p) => p.approval === "Approved");
const mfProducts = PRODUCTS.filter((p) => p.storeId === "marlow-and-finch" && p.approval === "Approved");
const MF_SEQ: SubOrderStatus[] = ["Pending", "Delivered", "Confirmed", "Delivered", "Out for delivery", "Pending", "Delivered", "Confirmed", "Packaging", "Delivered", "Failed to deliver", "Delivered", "Confirmed", "Returned", "Delivered", "Pending", "Out for delivery", "Delivered", "Canceled", "Delivered", "Confirmed", "Failed to deliver", "Delivered", "Delivered", "Delivered"];

const generated: Order[] = [];
let num = 100195;
for (let i = 0; i < 150; i++) {
  num -= i % 3 === 0 ? 2 : 1;
  if (MAYA_ORDERS.some((o) => o.number === num)) num -= 1;
  const days = Math.floor(i * 2.3 + rand() * 2);
  const customer = CUSTOMERS[1 + Math.floor(rand() * (CUSTOMERS.length - 1))];
  const nSubs = rand() < 0.62 ? 1 : rand() < 0.75 ? 2 : 3;
  const channel = pick(rand, CHANNELS);
  const subs: SubOrder[] = [];
  const usedStores = new Set<string>();
  for (let s = 0; s < nSubs; s++) {
    const includeMf = i < MF_SEQ.length && s === 0;
    const pool = includeMf ? mfProducts : sellable;
    let p = pick(rand, pool);
    let guard = 0;
    while (usedStores.has(p.storeId) && guard++ < 10) p = pick(rand, pool);
    if (usedStores.has(p.storeId)) continue;
    usedStores.add(p.storeId);
    const qty = rand() < 0.75 ? 1 : 2;
    const extra = rand() < 0.3 ? pool.filter((x) => x.storeId === p.storeId && x.id !== p.id)[0] : undefined;
    const items: OrderItem[] = [{ productId: p.id, name: p.name, variant: p.variants[0]?.values[0] ?? "Standard", sku: p.sku, qty, unitPrice: p.price, compareAt: p.compareAt }];
    if (extra) items.push({ productId: extra.id, name: extra.name, variant: extra.variants[0]?.values[0] ?? "Standard", sku: extra.sku, qty: 1, unitPrice: extra.price, compareAt: extra.compareAt });
    const status = includeMf ? MF_SEQ[i] : days < 3 ? (rand() < 0.5 ? "Pending" : "Confirmed") : days < 7 ? pick(rand, ["Packaging", "Out for delivery", "Delivered"] as const) : weightedStatus();
    const method: ShippingMethod = rand() < 0.7 ? "Standard" : rand() < 0.8 ? "Express" : "Pickup point";
    const subtotal = items.reduce((a, it) => a + it.unitPrice * it.qty, 0);
    const shipped = ["Out for delivery", "Delivered", "Returned", "Failed to deliver"].includes(status);
    subs.push({
      id: `${num}-${s + 1}`,
      number: includeMf ? 100193 - i * 3 : num * 10 + s + 1,
      orderNumber: num,
      storeId: p.storeId,
      seller: p.seller,
      status,
      shippingMethod: method,
      shipping: method === "Pickup point" || subtotal >= 5000 ? 0 : SHIPPING_RATES[method],
      items,
      carrier: shipped ? pick(rand, CARRIERS) : undefined,
      tracking: shipped ? `1Z${between(rand, 100000, 999999)}${between(rand, 1000000, 9999999)}` : undefined,
      courier: shipped ? pick(rand, COURIERS) : undefined,
      etaDate: isoDaysAgo(days - 4).slice(0, 10),
      timeline: timelineFor(status, days),
    });
  }
  const allRefunded = subs.every((s) => s.status === "Canceled" || s.status === "Returned" || s.status === "Failed to deliver");
  const paymentStatus: PaymentStatus = allRefunded ? "Refunded" : subs.some((s) => s.status === "Pending") && i % 2 === 0 ? "Awaiting payment" : "Paid";
  generated.push({
    number: num,
    customerId: customer.id,
    customerName: customer.name,
    customerEmail: customer.email,
    customerPhone: customer.phone,
    placedAt: isoDaysAgo(days, (7 + i * 5) % 24, (i * 17) % 60),
    paymentLabel: channel === "Card" ? `Visa •••• ${String(1000 + ((i * 397) % 9000))}` : channel === "Bank debits (ACH)" ? "ACH •••• 6789" : i % 2 ? "Apple Pay" : "Google Pay",
    paymentChannel: channel,
    paymentStatus,
    couponDiscount: rand() < 0.1 ? 500 : 0,
    shippingAddress: { label: "Home", name: customer.name, phone: customer.phone, line1: `${between(rand, 10, 999)} ${pick(rand, ["Oak St", "Maple Ave", "Couch St", "Pine Rd", "Elm St"])}`, city: customer.city.split(",")[0], state: customer.city.split(", ")[1], zip: String(between(rand, 10000, 99999)), country: "United States" },
    subOrders: subs,
  });
}

export const ORDERS: Order[] = [...MAYA_ORDERS, ...generated].sort((a, b) => b.placedAt.localeCompare(a.placedAt));
