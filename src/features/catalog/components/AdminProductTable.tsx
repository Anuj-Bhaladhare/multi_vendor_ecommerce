"use client";

import { useState, useTransition } from "react";
import Link from "next/link";
import { Eye, Package, Plus, SlidersHorizontal, Store, Trash2 } from "lucide-react";
import { DataTable, type Column } from "@/components/data/DataTable";
import { QuerySelect } from "@/components/data/QuerySelect";
import { ProductImage } from "@/components/commerce/ProductImage";
import { StatusBadge } from "@/components/ui/Badge";
import { ButtonLink } from "@/components/ui/Button";
import { AlertDialog } from "@/components/ui/Dialog";
import { Switch } from "@/components/ui/Field";
import { toast } from "@/components/ui/Toaster";
import { money, num } from "@/lib/format";
import { useQueryState } from "@/lib/use-query-state";
import { cn } from "@/lib/utils";
import { adminDeleteProductAction, adminSetPublishedAction, setFeaturedAction } from "../admin-actions";
import type { Product } from "../types";

const ICON_BTN = "flex size-9 items-center justify-center rounded-full text-fg-muted hover:bg-surface-sunken hover:text-fg";

export interface AdminProductTableProps {
  rows: Product[];
  total: number;
  mode: "inhouse" | "vendor";
  /** Primary filter: categories (in-house) or sellers (vendor). */
  primary: { param: string; label: string; options: [string, string][] };
}

export function AdminProductTable({ rows, total, mode, primary }: AdminProductTableProps) {
  const { get, set } = useQueryState();
  const filterCount = Number(!!get(primary.param)) + Number(!!get("type"));
  const [open, setOpen] = useState(filterCount > 0);
  const [confirm, setConfirm] = useState<Product | null>(null);
  const [pending, start] = useTransition();
  const run = (fn: () => Promise<{ ok: boolean; message: string }>, after?: () => void) => start(async () => { const r = await fn(); toast(r.message, { tone: r.ok ? "success" : "error" }); after?.(); });

  const actions = (p: Product) => (
    <div className="flex items-center justify-end gap-0.5">
      <Link href={`/admin/products/${p.id}`} className={ICON_BTN} aria-label={`View ${p.name}`} title="View product"><Eye className="size-4" aria-hidden /></Link>
      <button type="button" onClick={() => setConfirm(p)} className={cn(ICON_BTN, "hover:bg-error-50 hover:text-error-700")} aria-label={`Delete ${p.name}`} title="Delete product"><Trash2 className="size-4" aria-hidden /></button>
    </div>
  );
  const status = (p: Product) => (p.approval === "Pending" && p.requestKind === "update" ? "Update pending" : p.approval);

  const columns: Column<Product>[] = [
    {
      key: "name", header: "Product", className: "min-w-[280px]", sortValue: (p) => p.name, csv: (p) => p.name, mobile: false,
      cell: (p) => (
        <span className="flex items-center gap-3">
          <ProductImage label="product shot" ratio="1/1" className="size-11 shrink-0 rounded-sm" />
          <span className="flex min-w-0 flex-col gap-0.5">
            <Link href={`/admin/products/${p.id}`} className="line-clamp-2 font-semibold hover:text-primary">{p.name}</Link>
            <span className="text-[12.5px] text-fg-subtle">#{p.sku} · {p.kind}</span>
          </span>
        </span>
      ),
    },
    ...(mode === "vendor" ? [{ key: "seller", header: "Seller", sortValue: (p: Product) => p.seller, csv: (p: Product) => p.seller, cell: (p: Product) => <span className="inline-flex items-center gap-1.5 whitespace-nowrap"><Store className="size-3.5 text-fg-subtle" aria-hidden />{p.seller}</span> }] : []),
    { key: "type", header: "Type", sortValue: (p) => p.productType, csv: (p) => p.productType, cell: (p) => p.productType },
    { key: "price", header: "Unit price", align: "right", sortValue: (p) => p.price, csv: (p) => (p.price / 100).toFixed(2), cell: (p) => money(p.price) },
    { key: "stock", header: "Stock", align: "right", sortValue: (p) => p.stock ?? Infinity, csv: (p) => p.stock ?? "Digital", cell: (p) => (p.stock === null ? <span className="text-fg-subtle">Digital</span> : <span className={cn(p.stock === 0 ? "text-error-700" : p.stock <= 10 && "text-warning-700")}>{num(p.stock)}</span>) },
    {
      key: "featured", header: "Featured", align: "center", csv: (p) => (p.isFeatured ? "Yes" : "No"),
      cell: (p) => <input type="checkbox" checked={p.isFeatured} disabled={pending || p.approval !== "Approved"} onChange={(e) => run(() => setFeaturedAction(p.id, e.target.checked))} aria-label={`Feature ${p.name} on the homepage`} title={p.approval !== "Approved" ? "Approve the product first" : "Show as featured on homepage"} className="size-4 accent-[var(--primary)]" />,
    },
    mode === "inhouse"
      ? { key: "active", header: "Active", align: "center", csv: (p) => (p.isPublished ? "Yes" : "No"), cell: (p) => <Switch label={`${p.name} live`} checked={p.isPublished} disabled={pending} onChange={(e) => run(() => adminSetPublishedAction(p.id, e.target.checked))} /> }
      : { key: "status", header: "Status", sortValue: (p) => p.approval, csv: (p) => status(p), cell: (p) => <StatusBadge status={status(p)} tone={p.approval === "Approved" ? "success" : p.approval === "Denied" ? "error" : "warning"} /> },
    { key: "actions", header: "Action", srOnlyHeader: true, mobile: false, align: "right", cell: actions },
  ];

  return (
    <>
      <DataTable
        rows={rows}
        columns={columns}
        getRowId={(p) => p.id}
        noun="products"
        searchPlaceholder="Search by product name or ID"
        searchText={(p) => `${p.name} ${p.sku} ${p.id}${mode === "vendor" ? ` ${p.seller}` : ""}`}
        defaultSort={{ key: "name", dir: "asc" }}
        exportName={mode === "inhouse" ? "in-house-products" : "vendor-products"}
        rowHref={(p) => `/admin/products/${p.id}`}
        mobileTitle={(p) => p.name}
        mobileSubtitle={(p) => (mode === "vendor" ? p.seller : `#${p.sku}`)}
        mobileBadge={mode === "vendor" ? (p) => <StatusBadge status={status(p)} /> : undefined}
        mobileActions={actions}
        emptyIcon={Package}
        emptyTitle={total ? "No products match" : mode === "inhouse" ? "No in-house products yet" : "Nothing in this queue"}
        emptyDescription={total ? "Try another filter or search." : mode === "inhouse" ? "Add a product sold by Stoa Essentials." : "Seller submissions appear here for review."}
        emptyAction={total && filterCount ? <button type="button" onClick={() => set({ [primary.param]: null, type: null })} className="h-10 rounded-full bg-primary-subtle px-4 text-[14px] font-semibold text-primary hover:bg-brand-100">Clear filters</button> : mode === "inhouse" ? <ButtonLink href="/admin/products/new" size="sm"><Plus className="size-4" aria-hidden />Add new product</ButtonLink> : undefined}
        toolbar={
          <>
            <button type="button" onClick={() => setOpen((o) => !o)} aria-expanded={open} className="inline-flex h-10 items-center gap-2 rounded-full bg-surface-sunken px-4 text-[14px] font-semibold hover:bg-neutral-150">
              <SlidersHorizontal className="size-4" aria-hidden />Filter{filterCount > 0 && <span className="rounded-full bg-primary px-1.5 text-[12px] text-primary-fg tabular-nums">{filterCount}</span>}
            </button>
            {mode === "inhouse" && <ButtonLink href="/admin/products/new" size="sm" className="h-10"><Plus className="size-4" aria-hidden />Add new product</ButtonLink>}
          </>
        }
        header={open ? (
          <div className="mb-4 flex flex-wrap gap-3 rounded-md bg-surface-muted p-4">
            <QuerySelect param={primary.param} label={primary.label} options={[["", "All"], ...primary.options]} defaultValue="" />
            <QuerySelect param="type" label="Product type" options={[["", "All"], ["physical", "Physical"], ["digital", "Digital"]]} defaultValue="" />
          </div>
        ) : null}
      />
      <AlertDialog
        open={!!confirm}
        onClose={() => setConfirm(null)}
        title={`Delete “${confirm?.name ?? ""}”?`}
        description={mode === "vendor" ? `This removes the listing from ${confirm?.seller ?? "the seller"}’s store and the storefront. Orders already placed aren’t affected.` : "It’s removed from the storefront and from shoppers’ carts and wishlists. Orders already placed aren’t affected."}
        confirmLabel="Delete product"
        pending={pending}
        icon={<Trash2 className="size-5" aria-hidden />}
        onConfirm={() => confirm && run(() => adminDeleteProductAction(confirm.id), () => setConfirm(null))}
      />
    </>
  );
}
