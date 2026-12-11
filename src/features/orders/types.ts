import type { Address } from "@/features/people/types";

/** Seller/admin lifecycle (PRD §5.2). */
export const SUB_ORDER_STATUSES = ["Pending", "Confirmed", "Packaging", "Out for delivery", "Delivered", "Returned", "Failed to deliver", "Canceled"] as const;
export type SubOrderStatus = (typeof SUB_ORDER_STATUSES)[number];

export type PaymentStatus = "Paid" | "Authorized" | "Awaiting payment" | "Refunded" | "Voided";
export type PaymentChannel = "Card" | "Apple Pay & Google Pay" | "Bank debits (ACH)";
export type ShippingMethod = "Standard" | "Express" | "Pickup point";

export interface OrderItem {
  productId: string;
  name: string;
  variant: string;
  sku: string;
  qty: number;
  /** Cents. */
  unitPrice: number;
  /** Cents; list price before discount. */
  compareAt?: number;
}

export interface SubOrder {
  id: string;
  /** Seller-facing order number. */
  number: number;
  orderNumber: number;
  storeId: string;
  seller: string;
  status: SubOrderStatus;
  shippingMethod: ShippingMethod;
  /** Cents. */
  shipping: number;
  items: OrderItem[];
  carrier?: string;
  tracking?: string;
  courier?: string;
  etaDate?: string;
  /** ISO timestamps for: placed, confirmed, packed, shipped, out for delivery, delivered. */
  timeline: (string | null)[];
}

export interface Order {
  number: number;
  customerId: string;
  customerName: string;
  customerEmail: string;
  customerPhone: string;
  placedAt: string;
  paymentLabel: string;
  paymentChannel: PaymentChannel;
  paymentStatus: PaymentStatus;
  /** Cents. */
  couponDiscount: number;
  shippingAddress: Omit<Address, "id" | "isDefaultBilling" | "isDefaultShipping">;
  subOrders: SubOrder[];
}

export interface OrderTotals {
  itemsCount: number;
  listTotal: number;
  subtotal: number;
  discount: number;
  shipping: number;
  coupon: number;
  tax: number;
  total: number;
}

/** Flattened sub-order with its parent order context — the row shape for seller/admin tables. */
export interface SubOrderRow extends SubOrder {
  placedAt: string;
  customerId: string;
  customerName: string;
  customerPhone: string;
  paymentStatus: PaymentStatus;
  paymentChannel: PaymentChannel;
  subtotal: number;
  /** Cents saved against list price on this package. */
  productDiscount: number;
  /** This package's share of the order coupon, in cents. */
  couponShare: number;
  tax: number;
  total: number;
  commission: number;
  net: number;
  itemsCount: number;
}
