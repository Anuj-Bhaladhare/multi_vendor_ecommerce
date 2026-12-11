"use client";

import Link from "next/link";
import { FolderSearch, Store } from "lucide-react";
import { DataTable, type Column } from "@/components/data/DataTable";
import { ProductImage } from "@/components/commerce/ProductImage";
import { Badge, StatusBadge } from "@/components/ui/Badge";
import { fmtDate, money, num } from "@/lib/format";
import type { Tone } from "@/lib/status";
import type { EarningBucketRow, SellerEarningRow } from "../api";
import type { ExpenseRow, OrderReportRow, ProductReportRow } from "../types";

const c2 = (n: number) => (n / 100).toFixed(2);
const minus = (n: number) => (n ? `−${money(n)}` : <span className="text-fg-subtle">$0.00</span>);
const OUTCOME_TONE: Record<string, Tone> = { Completed: "success", Ongoing: "info", Canceled: "error", "Paid out": "success", "On hold": "warning", Refunded: "neutral" };
const sellerCol = <T extends { seller: string }>(): Column<T> => ({ key: "seller", header: "Seller", sortValue: (r) => r.seller, csv: (r) => r.seller, cell: (r) => <span className="inline-flex items-center gap-1.5 whitespace-nowrap"><Store className="size-3.5 text-fg-subtle" aria-hidden />{r.seller}</span> });

interface Common {
  showSeller?: boolean;
  orderHref?: string;
  exportName: string;
}

export function OrderReportTable({ rows, showSeller, orderHref, exportName, mode }: Common & { rows: OrderReportRow[]; mode: "orders" | "transactions" }) {
  const columns: Column<OrderReportRow>[] = [
    { key: "id", header: "Order ID", sortValue: (r) => r.number, csv: (r) => r.number, mobile: false, cell: (r) => (orderHref ? <Link href={`${orderHref}/${r.number}`} className="font-semibold hover:text-primary">#{r.number}</Link> : <span className="font-semibold">#{r.number}</span>) },
    mode === "orders"
      ? { key: "date", header: "Date", sortValue: (r) => r.placedAt, csv: (r) => r.placedAt.slice(0, 10), cell: (r) => <span className="whitespace-nowrap">{fmtDate(r.placedAt)}</span> }
      : { key: "customer", header: "Customer", sortValue: (r) => r.customerName, csv: (r) => r.customerName, cell: (r) => <span className="whitespace-nowrap">{r.customerName}</span> },
    ...(showSeller ? [sellerCol<OrderReportRow>()] : []),
    { key: "amount", header: mode === "orders" ? "Order amount" : "Product amount", align: "right", sortValue: (r) => r.amount, csv: (r) => c2(r.amount), cell: (r) => money(r.amount) },
    { key: "pd", header: "Product discount", align: "right", sortValue: (r) => r.productDiscount, csv: (r) => c2(r.productDiscount), cell: (r) => minus(r.productDiscount) },
    { key: "cp", header: "Coupon discount", align: "right", sortValue: (r) => r.couponDiscount, csv: (r) => c2(r.couponDiscount), cell: (r) => minus(r.couponDiscount) },
    { key: "ship", header: "Shipping", align: "right", sortValue: (r) => r.shipping, csv: (r) => c2(r.shipping), cell: (r) => money(r.shipping) },
    { key: "tax", header: "Tax", align: "right", sortValue: (r) => r.tax, csv: (r) => c2(r.tax), cell: (r) => money(r.tax) },
    { key: "comm", header: "Stoa commission", align: "right", sortValue: (r) => r.commission, csv: (r) => c2(r.commission), cell: (r) => money(r.commission) },
    { key: "earn", header: showSeller ? "Seller earnings" : "Your earnings", align: "right", sortValue: (r) => r.earnings, csv: (r) => c2(r.earnings), cell: (r) => <b className="text-primary">{money(r.earnings)}</b> },
    ...(mode === "transactions" ? [{ key: "pay", header: "Payment", csv: (r: OrderReportRow) => r.paymentChannel, cell: (r: OrderReportRow) => <span className="whitespace-nowrap">{r.paymentChannel} · Stripe</span> }] : []),
    { key: "status", header: "Status", sortValue: (r) => (mode === "orders" ? r.outcome : r.txStatus), csv: (r) => (mode === "orders" ? r.outcome : r.txStatus), mobile: false, cell: (r) => { const s = mode === "orders" ? r.outcome : r.txStatus; return <StatusBadge status={s} tone={OUTCOME_TONE[s]} />; } },
  ];
  return (
    <DataTable
      rows={rows}
      columns={columns}
      getRowId={(r) => r.id}
      noun={mode === "orders" ? "orders" : "transactions"}
      title={mode === "orders" ? "Total orders" : "Total transactions"}
      searchPlaceholder={mode === "orders" ? "Search by order ID" : "Search by order ID or customer"}
      searchText={(r) => `${r.number} ${r.orderNumber} ${r.customerName}${showSeller ? ` ${r.seller}` : ""}`}
      defaultSort={{ key: "id", dir: "desc" }}
      exportName={exportName}
      mobileTitle={(r) => `#${r.number}`}
      mobileSubtitle={(r) => `${fmtDate(r.placedAt)} · ${r.customerName}`}
      mobileBadge={(r) => { const s = mode === "orders" ? r.outcome : r.txStatus; return <StatusBadge status={s} tone={OUTCOME_TONE[s]} />; }}
      emptyIcon={FolderSearch}
      emptyTitle="No data found"
      emptyDescription="Nothing matches these filters. Try a longer period or “All” status."
    />
  );
}

export function ExpenseTable({ rows, exportName }: { rows: ExpenseRow[]; exportName: string }) {
  const columns: Column<ExpenseRow>[] = [
    { key: "date", header: "Date", sortValue: (r) => r.placedAt, csv: (r) => r.placedAt.slice(0, 10), cell: (r) => <span className="whitespace-nowrap">{fmtDate(r.placedAt)}</span> },
    { key: "id", header: "Order ID", sortValue: (r) => r.number, csv: (r) => r.number, mobile: false, cell: (r) => <span className="font-semibold">#{r.number}</span> },
    { key: "type", header: "Expense type", sortValue: (r) => r.type, csv: (r) => r.type, cell: (r) => <Badge tone={r.type === "Coupon discount" ? "accent" : "info"}>{r.type}</Badge> },
    { key: "amount", header: "Order amount", align: "right", sortValue: (r) => r.orderAmount, csv: (r) => c2(r.orderAmount), cell: (r) => money(r.orderAmount) },
    { key: "exp", header: "Expense", align: "right", sortValue: (r) => r.expense, csv: (r) => c2(r.expense), cell: (r) => <b>{money(r.expense)}</b> },
    { key: "bearer", header: "Borne by", csv: (r) => r.borneBy, cell: (r) => r.borneBy },
  ];
  return (
    <DataTable rows={rows} columns={columns} getRowId={(r) => r.id} noun="expenses" title="Total expenses" searchPlaceholder="Search by order ID" searchText={(r) => `${r.number} ${r.type}`} defaultSort={{ key: "date", dir: "desc" }} exportName={exportName}
      mobileTitle={(r) => `#${r.number}`} mobileSubtitle={(r) => r.type} emptyIcon={FolderSearch} emptyTitle="No data found" emptyDescription="No coupon or free-delivery costs in this period." />
  );
}

const LEVEL_TONE: Record<ProductReportRow["level"], Tone> = { "In stock": "success", "Low stock": "warning", "Out of stock": "error", Digital: "info" };

export function ProductReportTable({ rows, mode, showSeller, productHref, exportName }: Common & { rows: ProductReportRow[]; mode: "sales" | "stock"; /** URL template with `:id`, e.g. "/vendor/products/:id/edit". */
  productHref?: string }) {
  const name: Column<ProductReportRow> = {
    key: "name", header: "Product", className: "min-w-[240px]", sortValue: (r) => r.name, csv: (r) => r.name, mobile: false,
    cell: (r) => <span className="flex items-center gap-3"><ProductImage label="product shot" ratio="1/1" className="size-10 shrink-0 rounded-sm" /><span className="line-clamp-2 font-medium">{productHref ? <Link href={productHref.replace(":id", r.id)} className="hover:text-primary">{r.name}</Link> : r.name}</span></span>,
  };
  const columns: Column<ProductReportRow>[] = mode === "sales"
    ? [
      name, ...(showSeller ? [sellerCol<ProductReportRow>()] : []),
      { key: "price", header: "Unit price", align: "right", sortValue: (r) => r.price, csv: (r) => c2(r.price), cell: (r) => money(r.price) },
      { key: "amount", header: "Amount sold", align: "right", sortValue: (r) => r.amountSold, csv: (r) => c2(r.amountSold), cell: (r) => money(r.amountSold) },
      { key: "qty", header: "Qty sold", align: "right", sortValue: (r) => r.qtySold, csv: (r) => r.qtySold, cell: (r) => num(r.qtySold) },
      { key: "aov", header: "Avg. order value", align: "right", sortValue: (r) => r.avgOrderValue, csv: (r) => c2(r.avgOrderValue), cell: (r) => money(r.avgOrderValue) },
      { key: "stock", header: "Current stock", align: "right", sortValue: (r) => r.stock ?? -1, csv: (r) => r.stock ?? "Digital", cell: (r) => (r.stock === null ? <span className="text-fg-subtle">Digital</span> : num(r.stock)) },
      { key: "rating", header: "Avg. rating", align: "right", sortValue: (r) => r.rating, csv: (r) => r.rating, cell: (r) => (r.rating ? r.rating.toFixed(1) : "—") },
    ]
    : [
      name, ...(showSeller ? [sellerCol<ProductReportRow>()] : []),
      { key: "type", header: "Type", sortValue: (r) => r.productType, csv: (r) => r.productType, cell: (r) => r.productType },
      { key: "price", header: "Unit price", align: "right", sortValue: (r) => r.price, csv: (r) => c2(r.price), cell: (r) => money(r.price) },
      { key: "stock", header: "Current stock", align: "right", sortValue: (r) => r.stock ?? -1, csv: (r) => r.stock ?? "Digital", cell: (r) => (r.stock === null ? <span className="text-fg-subtle">—</span> : num(r.stock)) },
      { key: "value", header: "Stock value", align: "right", sortValue: (r) => r.stockValue, csv: (r) => c2(r.stockValue), cell: (r) => money(r.stockValue) },
      { key: "level", header: "Level", sortValue: (r) => r.level, csv: (r) => r.level, mobile: false, cell: (r) => <StatusBadge status={r.level} tone={LEVEL_TONE[r.level]} /> },
    ];
  return (
    <DataTable rows={rows} columns={columns} getRowId={(r) => r.id} noun="products" title={mode === "sales" ? "Product sales" : "Product stock"} searchPlaceholder="Search product name" searchText={(r) => `${r.name}${showSeller ? ` ${r.seller}` : ""}`}
      defaultSort={mode === "sales" ? { key: "amount", dir: "desc" } : { key: "stock", dir: "asc" }} exportName={exportName}
      mobileTitle={(r) => r.name} mobileSubtitle={(r) => (showSeller ? r.seller : r.kind)} mobileBadge={mode === "stock" ? (r) => <StatusBadge status={r.level} tone={LEVEL_TONE[r.level]} /> : undefined}
      emptyIcon={FolderSearch} emptyTitle="No products found" emptyDescription={mode === "stock" ? "No products at this stock level." : "Add products to your catalog and their sales will show up here."} />
  );
}

export function EarningBucketTable({ rows }: { rows: EarningBucketRow[] }) {
  const columns: Column<EarningBucketRow>[] = [
    { key: "period", header: "Period", csv: (r) => r.period, mobile: false, cell: (r) => <span className="font-semibold">{r.period}</span> },
    { key: "inHouse", header: "In-house sales", align: "right", sortValue: (r) => r.inHouse, csv: (r) => c2(r.inHouse), cell: (r) => money(r.inHouse) },
    { key: "commission", header: "Commission", align: "right", sortValue: (r) => r.commission, csv: (r) => c2(r.commission), cell: (r) => money(r.commission) },
    { key: "shipping", header: "Shipping", align: "right", sortValue: (r) => r.shipping, csv: (r) => c2(r.shipping), cell: (r) => money(r.shipping) },
    { key: "total", header: "Total earning", align: "right", sortValue: (r) => r.total, csv: (r) => c2(r.total), cell: (r) => <b className="text-primary">{money(r.total)}</b> },
  ];
  return <DataTable rows={rows} columns={columns} getRowId={(r) => r.id} noun="periods" title="Admin earning" exportName="admin-earning" mobileTitle={(r) => r.period} emptyIcon={FolderSearch} emptyTitle="No data found" />;
}

export function SellerEarningTable({ rows }: { rows: SellerEarningRow[] }) {
  const columns: Column<SellerEarningRow>[] = [
    sellerCol<SellerEarningRow>(),
    { key: "orders", header: "Orders", align: "right", sortValue: (r) => r.orders, csv: (r) => r.orders, cell: (r) => num(r.orders) },
    { key: "sales", header: "Seller sales", align: "right", sortValue: (r) => r.sales, csv: (r) => c2(r.sales), cell: (r) => money(r.sales) },
    { key: "commission", header: "Commission", align: "right", sortValue: (r) => r.commission, csv: (r) => c2(r.commission), cell: (r) => money(r.commission) },
    { key: "earnings", header: "Seller earnings", align: "right", sortValue: (r) => r.earnings, csv: (r) => c2(r.earnings), cell: (r) => <b className="text-primary">{money(r.earnings)}</b> },
    { key: "refunded", header: "Refunded", align: "right", sortValue: (r) => r.refunded, csv: (r) => c2(r.refunded), cell: (r) => minus(r.refunded) },
  ];
  return <DataTable rows={rows} columns={columns} getRowId={(r) => r.id} noun="sellers" title="Vendor earning" searchPlaceholder="Search seller" searchText={(r) => r.seller} defaultSort={{ key: "sales", dir: "desc" }} exportName="vendor-earning" mobileTitle={(r) => r.seller} emptyIcon={FolderSearch} emptyTitle="No data found" emptyDescription="No seller sales in this period." />;
}

export function WishlistTable({ rows }: { rows: { id: string; name: string; seller: string; price: number; wishlisted: number; stock: number | null }[] }) {
  type R = (typeof rows)[number];
  const columns: Column<R>[] = [
    { key: "name", header: "Product", className: "min-w-[240px]", sortValue: (r) => r.name, csv: (r) => r.name, mobile: false, cell: (r) => <Link href={`/admin/products/${r.id}`} className="font-medium hover:text-primary">{r.name}</Link> },
    sellerCol<R>(),
    { key: "price", header: "Unit price", align: "right", sortValue: (r) => r.price, csv: (r) => c2(r.price), cell: (r) => money(r.price) },
    { key: "stock", header: "Current stock", align: "right", sortValue: (r) => r.stock ?? -1, csv: (r) => r.stock ?? "Digital", cell: (r) => (r.stock === null ? "Digital" : num(r.stock)) },
    { key: "wish", header: "Wishlisted", align: "right", sortValue: (r) => r.wishlisted, csv: (r) => r.wishlisted, cell: (r) => <b>{num(r.wishlisted)}</b> },
  ];
  return <DataTable rows={rows} columns={columns} getRowId={(r) => r.id} noun="products" title="Wishlisted products" searchPlaceholder="Search product name" searchText={(r) => `${r.name} ${r.seller}`} defaultSort={{ key: "wish", dir: "desc" }} exportName="wishlisted-products" mobileTitle={(r) => r.name} mobileSubtitle={(r) => r.seller} emptyIcon={FolderSearch} emptyTitle="No products found" />;
}
