/** Report data boundary. Every function filters once and returns rows, totals and chart series from the same set. */
import { listAllProducts, listStoreProducts, listStores, listVendorProducts } from "@/features/catalog/api";
import type { Product } from "@/features/catalog/types";
import { listCustomersWithStats, listSubOrders } from "@/features/orders/api";
import { SHIPPING_RATES } from "@/features/orders/calc";
import { SUB_ORDER_STATUSES, type SubOrderRow, type SubOrderStatus } from "@/features/orders/types";
import { listStoreReviews } from "@/features/reviews/api";
import { stockStatus } from "@/lib/status";
import { earningsOf, isCounted, outcomeOf, paymentSlices, sum, txStatusOf, type TxStatus } from "./calc";
import { PAYOUTS } from "./mock";
import { DASHBOARD_PERIODS, EARNING_RANGES, inRange, periodRange, seriesBy, type DateRange, type ReportPeriod } from "./periods";
import type { ExpenseRow, OrderReportRow, Payout, ProductReportRow, Series, VendorWallet } from "./types";

export function toOrderReportRow(r: SubOrderRow): OrderReportRow {
  return {
    id: r.id, number: r.number, orderNumber: r.orderNumber, placedAt: r.placedAt, customerName: r.customerName, seller: r.seller, storeId: r.storeId,
    amount: r.subtotal + r.productDiscount, productDiscount: r.productDiscount, couponDiscount: r.couponShare, shipping: r.shipping, tax: r.tax,
    commission: r.commission, earnings: earningsOf(r), outcome: outcomeOf(r.status), status: r.status, paymentChannel: r.paymentChannel, txStatus: txStatusOf(r),
  };
}

// ---------------------------------------------------------------------------
// Vendor dashboard
// ---------------------------------------------------------------------------
export async function listPayouts(storeId: string): Promise<Payout[]> {
  return PAYOUTS.filter((p) => p.storeId === storeId);
}

export function walletOf(rows: SubOrderRow[], payouts: Payout[]): VendorWallet {
  const counted = rows.filter(isCounted);
  const delivered = rows.filter((r) => r.status === "Delivered" && isCounted(r));
  const withdrawn = sum(payouts.filter((p) => p.status === "Paid"), (p) => p.amount);
  const pendingWithdraw = sum(payouts.filter((p) => p.status === "Pending"), (p) => p.amount);
  return {
    withdrawable: Math.max(0, sum(delivered, earningsOf) - withdrawn - pendingWithdraw),
    pendingWithdraw,
    commission: sum(counted, (r) => r.commission),
    withdrawn,
    deliveryCharges: sum(counted, (r) => r.shipping),
    tax: sum(counted, (r) => r.tax),
    gross: sum(counted.filter((r) => r.paymentStatus === "Paid"), (r) => r.total),
  };
}

export interface RankedProduct {
  id: string;
  name: string;
  kind: string;
  rating: number;
  reviews: number;
  sold: number;
  revenue: number;
}

export interface DeliveryPartner {
  name: string;
  company: string;
  delivered: number;
}

export interface VendorDashboardData {
  statusCounts: Record<(typeof DASHBOARD_PERIODS)[number]["value"], Record<SubOrderStatus, number>>;
  wallet: VendorWallet;
  earnings: Record<(typeof EARNING_RANGES)[number]["value"], Series>;
  rated: RankedProduct[];
  selling: RankedProduct[];
  partners: DeliveryPartner[];
}

export async function getVendorDashboard(storeId: string): Promise<VendorDashboardData> {
  const [rows, products, payouts, reviews] = await Promise.all([listSubOrders({ storeId }), listStoreProducts(storeId), listPayouts(storeId), listStoreReviews(storeId)]);
  const statusCounts = Object.fromEntries(DASHBOARD_PERIODS.map(({ value }) => {
    const r = periodRange(value);
    const counts = Object.fromEntries(SUB_ORDER_STATUSES.map((s) => [s, 0])) as Record<SubOrderStatus, number>;
    rows.filter((x) => inRange(x.placedAt, r)).forEach((x) => counts[x.status]++);
    return [value, counts];
  })) as VendorDashboardData["statusCounts"];

  const counted = rows.filter(isCounted);
  const earnings = Object.fromEntries(EARNING_RANGES.map(({ value }) => [value, seriesBy(counted, periodRange(value)!, { income: (r) => r.subtotal + r.shipping, commission: (r) => r.commission })])) as VendorDashboardData["earnings"];

  const sales = salesByProduct(counted);
  const reviewCount = new Map<string, { n: number; total: number }>();
  for (const rv of reviews) {
    const c = reviewCount.get(rv.productId) ?? { n: 0, total: 0 };
    reviewCount.set(rv.productId, { n: c.n + 1, total: c.total + rv.rating });
  }
  const ranked: RankedProduct[] = products.filter((p) => p.approval === "Approved").map((p) => {
    const s = sales.get(p.id);
    return { id: p.id, name: p.name, kind: p.kind, rating: p.rating, reviews: p.reviewCount, sold: s?.qty ?? 0, revenue: s?.amount ?? 0 };
  });

  const partners = new Map<string, DeliveryPartner>();
  for (const r of rows) {
    if (r.status !== "Delivered" || !r.courier) continue;
    const key = `${r.courier}|${r.carrier}`;
    const p = partners.get(key) ?? { name: r.courier, company: r.carrier ?? "", delivered: 0 };
    p.delivered++;
    partners.set(key, p);
  }

  return {
    statusCounts,
    wallet: walletOf(rows, payouts),
    earnings,
    rated: ranked.filter((p) => p.reviews > 0).sort((a, b) => b.rating - a.rating || b.reviews - a.reviews).slice(0, 5),
    selling: ranked.filter((p) => p.sold > 0).sort((a, b) => b.sold - a.sold).slice(0, 6),
    partners: [...partners.values()].sort((a, b) => b.delivered - a.delivered).slice(0, 4),
  };
}

function salesByProduct(rows: SubOrderRow[]): Map<string, { qty: number; amount: number; orders: number; discount: number }> {
  const m = new Map<string, { qty: number; amount: number; orders: number; discount: number }>();
  for (const r of rows) for (const it of r.items) {
    const s = m.get(it.productId) ?? { qty: 0, amount: 0, orders: 0, discount: 0 };
    s.qty += it.qty;
    s.amount += it.unitPrice * it.qty;
    s.orders += 1;
    s.discount += Math.max(0, (it.compareAt ?? it.unitPrice) - it.unitPrice) * it.qty;
    m.set(it.productId, s);
  }
  return m;
}

// ---------------------------------------------------------------------------
// Reports (vendor-scoped when storeId is given; marketplace-wide otherwise)
// ---------------------------------------------------------------------------
export interface OrderReport {
  range: DateRange;
  rows: OrderReportRow[];
  totals: { orders: number; amount: number; earnings: number; commission: number; tax: number };
  chart: Series;
  payments: { label: string; value: number }[];
}

export async function getOrderReport(opts: { storeId?: string; period: ReportPeriod; status?: TxStatus | "all"; customer?: string; seller?: string }): Promise<OrderReport> {
  const range = periodRange(opts.period)!;
  const subs = (await listSubOrders({ storeId: opts.storeId })).filter((r) =>
    inRange(r.placedAt, range) && (!opts.status || opts.status === "all" || txStatusOf(r) === opts.status) && (!opts.customer || r.customerName === opts.customer) && (!opts.seller || r.storeId === opts.seller));
  const rows = subs.map(toOrderReportRow);
  const live = rows.filter((r) => r.outcome !== "Canceled");
  return {
    range,
    rows,
    totals: { orders: rows.length, amount: sum(live, (r) => r.amount - r.productDiscount - r.couponDiscount + r.shipping + r.tax), earnings: sum(live, (r) => r.earnings), commission: sum(live, (r) => r.commission), tax: sum(live, (r) => r.tax) },
    chart: seriesBy(rows, range, {
      completed: (r) => (r.outcome === "Completed" ? 1 : 0),
      ongoing: (r) => (r.outcome === "Ongoing" ? 1 : 0),
      earnings: (r) => (r.outcome === "Canceled" ? 0 : r.earnings),
      commission: (r) => (r.outcome === "Canceled" ? 0 : r.commission),
    }),
    payments: paymentSlices(subs),
  };
}

export interface ExpenseReport {
  range: DateRange;
  rows: ExpenseRow[];
  chart: Series;
  total: number;
}

export async function getExpenseReport(opts: { storeId: string; period: ReportPeriod; type?: ExpenseRow["type"] | "all" }): Promise<ExpenseReport> {
  const range = periodRange(opts.period)!;
  const subs = (await listSubOrders({ storeId: opts.storeId })).filter((r) => inRange(r.placedAt, range) && isCounted(r));
  const rows: ExpenseRow[] = [];
  for (const r of subs) {
    const amount = r.subtotal + r.shipping + r.tax;
    if (r.couponShare > 0) rows.push({ id: `${r.id}-c`, placedAt: r.placedAt, orderNumber: r.orderNumber, number: r.number, type: "Coupon discount", orderAmount: amount, expense: r.couponShare, borneBy: r.seller });
    if (r.shippingMethod === "Standard" && r.shipping === 0) rows.push({ id: `${r.id}-f`, placedAt: r.placedAt, orderNumber: r.orderNumber, number: r.number, type: "Free delivery", orderAmount: amount, expense: SHIPPING_RATES.Standard, borneBy: r.seller });
  }
  const filtered = rows.filter((x) => !opts.type || opts.type === "all" || x.type === opts.type);
  return {
    range,
    rows: filtered,
    total: sum(filtered, (x) => x.expense),
    chart: seriesBy(filtered, range, { coupon: (x) => (x.type === "Coupon discount" ? x.expense : 0), delivery: (x) => (x.type === "Free delivery" ? x.expense : 0) }),
  };
}

export interface ProductReport {
  range: DateRange;
  rows: ProductReportRow[];
  totals: { products: number; unitsSold: number; discount: number; amount: number; stockValue: number };
  chart: Series;
  levels: { label: ProductReportRow["level"]; value: number }[];
}

export async function getProductReport(opts: { storeId?: string; period: ReportPeriod; level?: ProductReportRow["level"] | "all"; seller?: string; category?: string }): Promise<ProductReport> {
  const range = periodRange(opts.period)!;
  const [products, subs] = await Promise.all([opts.storeId ? listStoreProducts(opts.storeId) : listAllProducts(), listSubOrders({ storeId: opts.storeId })]);
  const inPeriod = subs.filter((r) => inRange(r.placedAt, range) && isCounted(r));
  const sales = salesByProduct(inPeriod);
  const rows = products
    .filter((p) => (!opts.seller || p.storeId === opts.seller) && (!opts.category || p.categorySlug === opts.category))
    .map((p) => toProductRow(p, sales.get(p.id)))
    .filter((r) => !opts.level || opts.level === "all" || r.level === opts.level);
  const ids = new Set(rows.map((r) => r.id));
  const levelCounts = new Map<ProductReportRow["level"], number>();
  rows.forEach((r) => levelCounts.set(r.level, (levelCounts.get(r.level) ?? 0) + 1));
  return {
    range,
    rows,
    totals: { products: rows.length, unitsSold: sum(rows, (r) => r.qtySold), discount: sum(rows, (r) => r.discount), amount: sum(rows, (r) => r.amountSold), stockValue: sum(rows, (r) => r.stockValue) },
    chart: seriesBy(inPeriod, range, {
      units: (r) => sum(r.items.filter((it) => ids.has(it.productId)), (it) => it.qty),
      orders: (r) => (r.items.some((it) => ids.has(it.productId)) ? 1 : 0),
    }),
    levels: (["In stock", "Low stock", "Out of stock", "Digital"] as const).map((label) => ({ label, value: levelCounts.get(label) ?? 0 })),
  };
}

function toProductRow(p: Product, s?: { qty: number; amount: number; orders: number; discount: number }): ProductReportRow {
  const level = p.stock === null ? "Digital" : stockStatus(p.stock);
  return {
    id: p.id, name: p.name, seller: p.seller, storeId: p.storeId, kind: p.kind, productType: p.productType, price: p.price,
    amountSold: s?.amount ?? 0, qtySold: s?.qty ?? 0, orders: s?.orders ?? 0, avgOrderValue: s?.orders ? Math.round(s.amount / s.orders) : 0,
    stock: p.stock, stockValue: (p.stock ?? 0) * p.price, level, rating: p.rating, discount: s?.discount ?? 0,
  };
}

// ---------------------------------------------------------------------------
// Admin dashboard (marketplace-wide)
// ---------------------------------------------------------------------------
export interface AdminWallet {
  inHouse: number;
  commission: number;
  deliveryCharges: number;
  tax: number;
  pending: number;
}

export interface AdminDashboardData {
  kpis: { orders: number; stores: number; pendingStores: number; products: number; pendingProducts: number; customers: number; blockedCustomers: number };
  approvals: number;
  statusCounts: VendorDashboardData["statusCounts"];
  wallet: AdminWallet;
  orderValue: Record<(typeof EARNING_RANGES)[number]["value"], Series>;
  earnings: Record<(typeof EARNING_RANGES)[number]["value"], Series>;
  users: { label: string; value: number }[];
  topCustomers: { id: string; name: string; email: string; orders: number }[];
  partners: DeliveryPartner[];
  popularStores: { slug: string; name: string; initials: string; reviews: number; rating: number }[];
  sellingStores: { slug: string; name: string; initials: string; sales: number }[];
  inHouseProducts: { rated: (RankedProduct & { seller: string })[]; selling: (RankedProduct & { seller: string })[] };
  vendorProducts: { rated: (RankedProduct & { seller: string })[]; selling: (RankedProduct & { seller: string })[] };
}

export async function getAdminDashboard(): Promise<AdminDashboardData> {
  const [rows, stores, products, vendorProducts, customers] = await Promise.all([listSubOrders(), listStores({ includeInactive: true }), listAllProducts(), listVendorProducts(), listCustomersWithStats()]);
  const inHouseIds = new Set(stores.filter((s) => s.isInHouse).map((s) => s.id));
  const counted = rows.filter(isCounted);
  const isIn = (r: SubOrderRow) => inHouseIds.has(r.storeId);

  const statusCounts = Object.fromEntries(DASHBOARD_PERIODS.map(({ value }) => {
    const r = periodRange(value);
    const c = Object.fromEntries(SUB_ORDER_STATUSES.map((s) => [s, 0])) as Record<SubOrderStatus, number>;
    rows.filter((x) => inRange(x.placedAt, r)).forEach((x) => c[x.status]++);
    return [value, c];
  })) as AdminDashboardData["statusCounts"];

  const byRange = <T extends Record<string, (r: SubOrderRow) => number>>(m: T) => Object.fromEntries(EARNING_RANGES.map(({ value }) => [value, seriesBy(counted, periodRange(value)!, m)])) as Record<(typeof EARNING_RANGES)[number]["value"], Series>;

  const sales = salesByProduct(counted);
  const rank = (list: Product[]) => {
    const ranked = list.filter((p) => p.approval === "Approved").map((p) => ({ id: p.id, name: p.name, kind: p.kind, seller: p.seller, rating: p.rating, reviews: p.reviewCount, sold: sales.get(p.id)?.qty ?? 0, revenue: sales.get(p.id)?.amount ?? 0 }));
    return {
      rated: ranked.filter((p) => p.reviews > 0).sort((a, b) => b.rating - a.rating || b.reviews - a.reviews).slice(0, 4),
      selling: ranked.filter((p) => p.sold > 0).sort((a, b) => b.sold - a.sold).slice(0, 4),
    };
  };

  const partners = new Map<string, DeliveryPartner>();
  for (const r of rows) if (r.status === "Delivered" && r.courier) {
    const k = `${r.courier}|${r.carrier}`;
    const p = partners.get(k) ?? { name: r.courier, company: r.carrier ?? "", delivered: 0 };
    p.delivered++;
    partners.set(k, p);
  }
  const storeSales = new Map<string, number>();
  counted.forEach((r) => storeSales.set(r.storeId, (storeSales.get(r.storeId) ?? 0) + r.subtotal));
  const active = stores.filter((s) => s.status === "Active");
  const pendingProducts = vendorProducts.filter((p) => p.approval === "Pending").length;
  const pendingStores = stores.filter((s) => s.status === "Pending").length;

  return {
    kpis: {
      orders: new Set(rows.map((r) => r.orderNumber)).size, stores: active.length, pendingStores, products: products.filter((p) => p.approval === "Approved").length, pendingProducts,
      customers: customers.length, blockedCustomers: customers.filter((c) => c.status === "Blocked").length,
    },
    approvals: pendingProducts + pendingStores,
    statusCounts,
    wallet: {
      inHouse: sum(counted.filter((r) => isIn(r) && r.status === "Delivered"), (r) => r.subtotal + r.shipping),
      commission: sum(counted.filter((r) => !isIn(r) && r.status === "Delivered"), (r) => r.commission),
      deliveryCharges: sum(counted.filter(isIn), (r) => r.shipping),
      tax: sum(counted, (r) => r.tax),
      pending: sum(counted.filter((r) => !isIn(r) && r.status !== "Delivered"), (r) => r.commission),
    },
    orderValue: byRange({ inHouse: (r) => (isIn(r) ? r.total : 0), vendor: (r) => (isIn(r) ? 0 : r.total) }),
    earnings: byRange({ inHouse: (r) => (isIn(r) ? r.subtotal + r.shipping : 0), vendor: (r) => (isIn(r) ? 0 : earningsOf(r)), commission: (r) => (isIn(r) ? 0 : r.commission) }),
    users: [
      { label: "Customers", value: customers.length },
      { label: "Vendors", value: stores.filter((s) => !s.isInHouse).length },
      { label: "Delivery partners", value: new Set(rows.filter((r) => r.courier).map((r) => r.courier)).size },
    ],
    topCustomers: [...customers].sort((a, b) => b.ordersCount - a.ordersCount).slice(0, 5).map((c) => ({ id: c.id, name: c.name, email: c.email, orders: c.ordersCount })),
    partners: [...partners.values()].sort((a, b) => b.delivered - a.delivered).slice(0, 4),
    popularStores: [...active].sort((a, b) => b.reviews - a.reviews).slice(0, 5).map((s) => ({ slug: s.slug, name: s.name, initials: s.initials, reviews: s.reviews, rating: s.rating })),
    sellingStores: [...active].map((s) => ({ slug: s.slug, name: s.name, initials: s.initials, sales: storeSales.get(s.id) ?? 0 })).filter((s) => s.sales > 0).sort((a, b) => b.sales - a.sales).slice(0, 5),
    inHouseProducts: rank(products.filter((p) => inHouseIds.has(p.storeId))),
    vendorProducts: rank(vendorProducts),
  };
}

// ---------------------------------------------------------------------------
// Admin reports
// ---------------------------------------------------------------------------
export interface EarningBucketRow {
  id: string;
  period: string;
  inHouse: number;
  commission: number;
  shipping: number;
  total: number;
}

export interface SellerEarningRow {
  id: string;
  seller: string;
  orders: number;
  sales: number;
  commission: number;
  earnings: number;
  refunded: number;
}

export async function getAdminEarningReport(opts: { period: ReportPeriod; seller?: string }) {
  const range = periodRange(opts.period)!;
  const stores = await listStores({ includeInactive: true });
  const inHouse = new Set(stores.filter((s) => s.isInHouse).map((s) => s.id));
  const all = (await listSubOrders()).filter((r) => inRange(r.placedAt, range));
  const counted = all.filter(isCounted);
  const admin = seriesBy(counted, range, {
    inHouse: (r) => (inHouse.has(r.storeId) ? r.subtotal : 0),
    commission: (r) => (inHouse.has(r.storeId) ? 0 : r.commission),
    shipping: (r) => (inHouse.has(r.storeId) ? r.shipping : 0),
  });
  const adminRows: EarningBucketRow[] = admin.labels.map((label, i) => ({ id: `${i}`, period: label, inHouse: admin.data.inHouse[i], commission: admin.data.commission[i], shipping: admin.data.shipping[i], total: admin.data.inHouse[i] + admin.data.commission[i] + admin.data.shipping[i] }));

  const vendorAll = all.filter((r) => !inHouse.has(r.storeId) && (!opts.seller || r.storeId === opts.seller));
  const vendorCounted = vendorAll.filter(isCounted);
  const by = new Map<string, SellerEarningRow>();
  for (const r of vendorAll) {
    const row = by.get(r.storeId) ?? { id: r.storeId, seller: r.seller, orders: 0, sales: 0, commission: 0, earnings: 0, refunded: 0 };
    row.orders++;
    if (isCounted(r)) { row.sales += r.subtotal; row.commission += r.commission; row.earnings += earningsOf(r); }
    else row.refunded += r.total;
    by.set(r.storeId, row);
  }
  const vendor = seriesBy(vendorCounted, range, { sales: (r) => r.subtotal, commission: (r) => r.commission, earnings: earningsOf });
  return {
    range,
    admin: { chart: admin, rows: adminRows, totals: { inHouse: sum(adminRows, (r) => r.inHouse), commission: sum(adminRows, (r) => r.commission), shipping: sum(adminRows, (r) => r.shipping) } },
    vendor: {
      chart: vendor,
      rows: [...by.values()].sort((a, b) => b.sales - a.sales),
      totals: { sales: sum(vendorCounted, (r) => r.subtotal), commission: sum(vendorCounted, (r) => r.commission), earnings: sum(vendorCounted, earningsOf), refunded: sum(vendorAll.filter((r) => !isCounted(r)), (r) => r.total) },
    },
  };
}

/** Admin order report: same rows as the seller report, marketplace-wide, plus settlement split. */
export async function getAdminOrderReport(opts: { period: ReportPeriod; seller?: string }) {
  const base = await getOrderReport({ period: opts.period, seller: opts.seller });
  const settle = seriesBy(base.rows, base.range, {
    settled: (r) => (r.outcome === "Completed" ? r.earnings : 0),
    due: (r) => (r.outcome === "Ongoing" ? r.earnings : 0),
  });
  const statusSlices = (["Completed", "Ongoing", "Canceled"] as const).map((o) => ({ label: o === "Canceled" ? "Canceled or returned" : o, value: sum(base.rows.filter((r) => r.outcome === o), (r) => r.amount - r.productDiscount + r.shipping + r.tax) }));
  return { ...base, settle, statusSlices };
}

export async function getProductsListed(opts: { period: ReportPeriod; seller?: string }): Promise<Series> {
  const range = periodRange(opts.period)!;
  const products = (await listAllProducts()).filter((p) => !opts.seller || p.storeId === opts.seller).map((p) => ({ placedAt: p.createdAt }));
  return seriesBy(products, range, { listed: () => 1 });
}
