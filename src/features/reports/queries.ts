import "server-only";

import { Prisma } from "@/generated/prisma/client";
import { SubOrderStatus } from "@/generated/prisma/enums";
import { db } from "@/lib/db";

import type {
  MonthlyEarningsRow,
  OrderStatusCounts,
  StockLevel,
  StockReportPage,
  StoreWalletSummary,
  TopCustomerRow,
} from "./types";

// Server-only report reads (doc §22). Live queries hit the source tables; dashboard charts can read
// the reporting.mv_* materialized views instead (prisma/sql/reporting.sql).
// Seller-facing callers must pass the storeId from the session scope, never from the client.

const MARKETPLACE_TZ = "America/New_York";

function money(value: Prisma.Decimal | null | undefined): string {
  return (value ?? new Prisma.Decimal(0)).toFixed(2);
}

// ---------------------------------------------------------------------------
// Vendor wallet — ledger, store account only.
// ---------------------------------------------------------------------------
interface WalletSqlRow {
  withdrawable: Prisma.Decimal | null;
  pending: Prisma.Decimal | null;
  total_commission: Prisma.Decimal | null;
  already_withdrawn: Prisma.Decimal | null;
  delivery_charges_earned: Prisma.Decimal | null;
  tax_collected: Prisma.Decimal | null;
  gross_sales: Prisma.Decimal | null;
}

export async function getVendorWallet(storeId: string): Promise<StoreWalletSummary> {
  const [row] = await db.$queryRaw<WalletSqlRow[]>`
    SELECT
      sum(amount) FILTER (WHERE status = 'available')               AS withdrawable,
      sum(amount) FILTER (WHERE status IN ('pending', 'on_hold'))   AS pending,
      -sum(amount) FILTER (WHERE entry_type = 'commission')         AS total_commission,
      -sum(amount) FILTER (WHERE entry_type = 'payout')             AS already_withdrawn,
      sum(amount) FILTER (WHERE entry_type = 'shipping_income')     AS delivery_charges_earned,
      sum(amount) FILTER (WHERE entry_type = 'tax_collected')       AS tax_collected,
      sum(amount) FILTER (WHERE entry_type = 'sale')                AS gross_sales
    FROM ledger_entries
    WHERE account = 'store' AND store_id = ${storeId}::uuid`;

  return {
    storeId,
    withdrawable: money(row?.withdrawable),
    pending: money(row?.pending),
    totalCommission: money(row?.total_commission),
    alreadyWithdrawn: money(row?.already_withdrawn),
    deliveryChargesEarned: money(row?.delivery_charges_earned),
    taxCollected: money(row?.tax_collected),
    grossSales: money(row?.gross_sales),
  };
}

// ---------------------------------------------------------------------------
// Admin earnings by month — in-house sales vs vendor sales vs commission.
// Commission is read from the store side of the ledger (debits, sign flipped) so a platform-side
// credit for the same commission can't cancel it out.
// ---------------------------------------------------------------------------
interface EarningsSqlRow {
  month: string;
  in_house_sales: Prisma.Decimal | null;
  vendor_sales: Prisma.Decimal | null;
  commission: Prisma.Decimal | null;
  platform_shipping: Prisma.Decimal | null;
}

export async function getAdminEarningsByMonth(year: number): Promise<MonthlyEarningsRow[]> {
  const rows = await db.$queryRaw<EarningsSqlRow[]>`
    WITH bounds AS (
      SELECT make_timestamptz(${year}::int, 1, 1, 0, 0, 0, ${MARKETPLACE_TZ})     AS from_ts,
             make_timestamptz(${year}::int + 1, 1, 1, 0, 0, 0, ${MARKETPLACE_TZ}) AS to_ts
    )
    SELECT
      to_char(date_trunc('month', le.created_at AT TIME ZONE ${MARKETPLACE_TZ}), 'YYYY-MM') AS month,
      sum(le.amount)  FILTER (WHERE le.account = 'store' AND le.entry_type = 'sale' AND s.is_in_house)     AS in_house_sales,
      sum(le.amount)  FILTER (WHERE le.account = 'store' AND le.entry_type = 'sale' AND NOT s.is_in_house) AS vendor_sales,
      -sum(le.amount) FILTER (WHERE le.account = 'store' AND le.entry_type = 'commission')                AS commission,
      sum(le.amount)  FILTER (WHERE le.account = 'platform' AND le.entry_type = 'shipping_income')        AS platform_shipping
    FROM ledger_entries le
    LEFT JOIN stores s ON s.id = le.store_id
    CROSS JOIN bounds b
    WHERE le.created_at >= b.from_ts AND le.created_at < b.to_ts
      AND le.entry_type IN ('sale', 'commission', 'shipping_income')
    GROUP BY 1
    ORDER BY 1`;

  return rows.map((r) => ({
    month: r.month,
    inHouseSales: money(r.in_house_sales),
    vendorSales: money(r.vendor_sales),
    commission: money(r.commission),
    platformShipping: money(r.platform_shipping),
  }));
}

// ---------------------------------------------------------------------------
// Order status counts (admin tabs, or one store's tabs when storeId is given).
// Plain groupBy — fully typed, no raw SQL needed.
// ---------------------------------------------------------------------------
export async function getOrderStatusCounts(storeId?: string): Promise<OrderStatusCounts> {
  const groups = await db.subOrder.groupBy({
    by: ["status"],
    where: storeId ? { storeId } : undefined,
    _count: { _all: true },
  });

  const counts = Object.fromEntries(
    Object.values(SubOrderStatus).map((status) => [status, 0]),
  ) as Record<SubOrderStatus, number>;
  let total = 0;
  for (const g of groups) {
    counts[g.status] = g._count._all;
    total += g._count._all;
  }
  return { ...counts, total };
}

// ---------------------------------------------------------------------------
// Stock report — approved, non-deleted products, lowest stock first (Admin Product Stock).
// Offset pagination: small admin table with page numbers (CLAUDE.md §12.6).
// ---------------------------------------------------------------------------
export interface StockReportParams {
  storeId?: string;
  /** Category materialised path, e.g. `/men` — includes the whole subtree. */
  categoryPath?: string;
  page?: number;
  pageSize?: number;
}

interface StockSqlRow {
  product_id: string;
  product_number: bigint;
  name: string;
  store_name: string;
  category_name: string;
  stock_qty: number;
  low_stock_threshold: number;
  stock_level: StockLevel;
  stock_updated_at: Date | null;
  total: number;
}

export async function getStockReport({
  storeId,
  categoryPath,
  page = 1,
  pageSize = 20,
}: StockReportParams = {}): Promise<StockReportPage> {
  const limit = Math.min(Math.max(pageSize, 1), 100);
  const offset = (Math.max(page, 1) - 1) * limit;
  const storeFilter = storeId ? Prisma.sql`AND p.store_id = ${storeId}::uuid` : Prisma.empty;
  const categoryFilter = categoryPath
    ? Prisma.sql`AND (c.path = ${categoryPath} OR c.path LIKE ${`${categoryPath.replace(/\/$/, "")}/%`})`
    : Prisma.empty;

  const rows = await db.$queryRaw<StockSqlRow[]>`
    SELECT
      p.id AS product_id, p.product_number, p.name, s.name AS store_name, c.name AS category_name,
      p.stock_qty, p.low_stock_threshold, p.stock_updated_at,
      CASE WHEN p.stock_qty = 0 THEN 'out'
           WHEN p.stock_qty < p.low_stock_threshold THEN 'low'
           ELSE 'in' END AS stock_level,
      count(*) OVER ()::int AS total
    FROM products p
    JOIN stores s ON s.id = p.store_id
    JOIN categories c ON c.id = p.category_id
    WHERE p.deleted_at IS NULL AND p.approval_status = 'approved'
      ${storeFilter}
      ${categoryFilter}
    ORDER BY p.stock_qty ASC, p.name ASC
    LIMIT ${limit} OFFSET ${offset}`;

  return {
    total: rows[0]?.total ?? (offset > 0 ? await countStock(storeFilter, categoryFilter) : 0),
    rows: rows.map((r) => ({
      productId: r.product_id,
      productNumber: r.product_number.toString(),
      name: r.name,
      storeName: r.store_name,
      categoryName: r.category_name,
      stockQty: r.stock_qty,
      lowStockThreshold: r.low_stock_threshold,
      stockLevel: r.stock_level,
      stockUpdatedAt: r.stock_updated_at?.toISOString() ?? null,
    })),
  };
}

// Only needed when the requested page is past the end (window count has no row to ride on).
async function countStock(storeFilter: Prisma.Sql, categoryFilter: Prisma.Sql): Promise<number> {
  const [row] = await db.$queryRaw<{ total: number }[]>`
    SELECT count(*)::int AS total
    FROM products p
    JOIN categories c ON c.id = p.category_id
    WHERE p.deleted_at IS NULL AND p.approval_status = 'approved'
      ${storeFilter}
      ${categoryFilter}`;
  return row?.total ?? 0;
}

// ---------------------------------------------------------------------------
// Top customers by spend — paid / partially refunded orders (Admin Dashboard).
// ---------------------------------------------------------------------------
interface TopCustomerSqlRow {
  user_id: string;
  name: string;
  email: string;
  orders: number;
  total_spent: Prisma.Decimal;
}

export async function getTopCustomers(limit = 5): Promise<TopCustomerRow[]> {
  const rows = await db.$queryRaw<TopCustomerSqlRow[]>`
    SELECT
      u.id AS user_id,
      coalesce(nullif(trim(concat_ws(' ', u.first_name, u.last_name)), ''), u.display_name, u.email::text) AS name,
      u.email::text AS email,
      count(o.id)::int AS orders,
      coalesce(sum(o.grand_total), 0) AS total_spent
    FROM users u
    JOIN user_roles ur ON ur.user_id = u.id
    JOIN roles r ON r.id = ur.role_id AND r.key = 'customer'
    LEFT JOIN orders o ON o.customer_id = u.id AND o.payment_status IN ('paid', 'partially_refunded')
    WHERE u.deleted_at IS NULL
    GROUP BY u.id
    ORDER BY total_spent DESC, orders DESC, u.id
    LIMIT ${Math.min(Math.max(limit, 1), 50)}`;

  return rows.map((r) => ({
    userId: r.user_id,
    name: r.name,
    email: r.email,
    orders: r.orders,
    totalSpent: money(r.total_spent),
  }));
}
