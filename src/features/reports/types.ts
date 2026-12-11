import type { SubOrderRow } from "@/features/orders/types";
import type { OrderOutcome, TxStatus } from "./calc";

export interface Payout {
  id: string;
  storeId: string;
  /** Cents. */
  amount: number;
  status: "Paid" | "Pending";
  requestedAt: string;
}

export interface VendorWallet {
  withdrawable: number;
  pendingWithdraw: number;
  commission: number;
  withdrawn: number;
  deliveryCharges: number;
  tax: number;
  gross: number;
}

export interface Series {
  labels: string[];
  data: Record<string, number[]>;
}

export interface OrderReportRow {
  id: string;
  number: number;
  orderNumber: number;
  placedAt: string;
  customerName: string;
  seller: string;
  storeId: string;
  amount: number;
  productDiscount: number;
  couponDiscount: number;
  shipping: number;
  tax: number;
  commission: number;
  earnings: number;
  outcome: OrderOutcome;
  status: SubOrderRow["status"];
  paymentChannel: SubOrderRow["paymentChannel"];
  txStatus: TxStatus;
}

export interface ExpenseRow {
  id: string;
  placedAt: string;
  orderNumber: number;
  number: number;
  type: "Coupon discount" | "Free delivery";
  orderAmount: number;
  expense: number;
  borneBy: string;
}

export interface ProductReportRow {
  id: string;
  name: string;
  seller: string;
  storeId: string;
  kind: string;
  productType: "Physical" | "Digital";
  price: number;
  amountSold: number;
  qtySold: number;
  orders: number;
  avgOrderValue: number;
  stock: number | null;
  stockValue: number;
  level: "In stock" | "Low stock" | "Out of stock" | "Digital";
  rating: number;
  discount: number;
}
