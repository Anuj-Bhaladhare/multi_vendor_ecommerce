import type { SubOrderRow } from "@/features/orders/types";
import type { SubOrderStatus as DbSubOrderStatus } from "@/generated/prisma/enums";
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

// ---------------------------------------------------------------------------
// Database-backed report rows (features/reports/queries.ts). Money is a decimal string ("1234.50"),
// counts are numbers, timestamps are ISO strings — all serialisable for client components.
// ---------------------------------------------------------------------------

export interface StoreWalletSummary {
  storeId: string;
  /** Released funds a seller can withdraw (ledger status `available`). */
  withdrawable: string;
  /** Funds not yet released (ledger status `pending` or `on_hold`). */
  pending: string;
  totalCommission: string;
  alreadyWithdrawn: string;
  deliveryChargesEarned: string;
  taxCollected: string;
  grossSales: string;
}

export interface MonthlyEarningsRow {
  /** `YYYY-MM`, America/New_York. */
  month: string;
  inHouseSales: string;
  vendorSales: string;
  commission: string;
  platformShipping: string;
}

export type OrderStatusCounts = Record<DbSubOrderStatus, number> & { total: number };

export type StockLevel = "in" | "low" | "out";

export interface StockReportRow {
  productId: string;
  productNumber: string;
  name: string;
  storeName: string;
  categoryName: string;
  stockQty: number;
  lowStockThreshold: number;
  stockLevel: StockLevel;
  stockUpdatedAt: string | null;
}

export interface StockReportPage {
  rows: StockReportRow[];
  total: number;
}

export interface TopCustomerRow {
  userId: string;
  name: string;
  email: string;
  orders: number;
  totalSpent: string;
}
