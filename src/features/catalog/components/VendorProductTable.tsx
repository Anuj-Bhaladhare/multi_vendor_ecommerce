"use client";

import { useState, useTransition } from "react";
import Link from "next/link";
import { Eye, Package, Pencil, Plus, SlidersHorizontal, Trash2 } from "lucide-react";
import { DataTable, type Column } from "@/components/data/DataTable";
import { ProductImage } from "@/components/commerce/ProductImage";
import { ButtonLink } from "@/components/ui/Button";
import { AlertDialog } from "@/components/ui/Dialog";
import { Switch } from "@/components/ui/Field";
import { StatusBadge } from "@/components/ui/Badge";
import { toast } from "@/components/ui/Toaster";
import { money, num } from "@/lib/format";
import { useQueryState } from "@/lib/use-query-state";
import { cn } from "@/lib/utils";
import type { Product } from "../types";
import { deleteProductAction, setPublishedAction } from "../vendor-actions";

export const PRODUCT_TYPE_FILTERS = [["all", "All"], ["physical", "Physical"], ["digital", "Digital"]] as const;
export const REVIEW_FILTERS = [["all", "All"], ["approved", "Approved"], ["pending", "Pending"], ["denied", "Denied"]] as const;

const ICON_BTN = "flex size-9 items-center justify-center rounded-full text-fg-muted hover:bg-surface-sunken hover:text-fg";

export function VendorProductTable({ rows, total }: { rows: Product[]; total: number }) {
  const { get, set } = useQueryState();
  const type = get("type", "all");
  const status = get("status", "all");
  const filterCount = Number(type !== "all") + Number(status !== "all");
  const [filtersOpen, setFiltersOpen] = useState(filterCount > 0);
  const [confirm, setConfirm] = useState<Product | null>(null);
  const [pending, start] = useTransition();

  const toggle = (p: Product, on: boolean) =>
    start(async () => {
      const r = await setPublishedAction(p.id, on);
      toast(r.message, { tone: r.ok ? "success" : "error" });
    });
  const remove = () =>
    confirm &&
    start(async () => {
      const r = await deleteProductAction(confirm.id);
      toast(r.message, { tone: r.ok ? "success" : "error" });
      setConfirm(null);
    });

  const actions = (p: Product) => (
    <div className="flex items-center justify-end gap-0.5">
      {p.approval === "Approved" && p.isPublished && <Link href={`/product/${p.id}`} className={ICON_BTN} aria-label={`Preview ${p.name} in store`} title="Preview in store"><Eye className="size-4" aria-hidden /></Link>}
      <Link href={`/vendor/products/${p.id}/edit`} className={ICON_BTN} aria-label={`Edit ${p.name}`} title="Edit product"><Pencil className="size-4" aria-hidden /></Link>
      <button type="button" onClick={() => setConfirm(p)} className={cn(ICON_BTN, "hover:bg-error-50 hover:text-error-700")} aria-label={`Delete ${p.name}`} title="Delete product"><Trash2 className="size-4" aria-hidden /></button>
    </div>
  );

  const columns: Column<Product>[] = [
    {
      key: "name", header: "Product", className: "min-w-[300px]", mobile: false, sortValue: (p) => p.name, csv: (p) => p.name,
      cell: (p) => (
        <span className="flex items-center gap-3">
          <ProductImage label="product shot" ratio="1/1" className="size-11 shrink-0 rounded-sm" />
          <span className="flex min-w-0 flex-col gap-1">
            <Link href={`/vendor/products/${p.id}/edit`} className="truncate font-semibold hover:text-primary">{p.name}</Link>
            <span className="text-[12.5px] text-fg-subtle">#{p.sku}</span>
            {p.approval === "Denied" && p.denyReason && <span className="line-clamp-1 text-[12.5px] text-error-700">Denied: {p.denyReason}</span>}
          </span>
        </span>
      ),
    },
    { key: "type", header: "Type", csv: (p) => p.productType, sortValue: (p) => p.productType, cell: (p) => p.productType },
    { key: "price", header: "Unit price", align: "right", sortValue: (p) => p.price, csv: (p) => (p.price / 100).toFixed(2), cell: (p) => money(p.price) },
    {
      key: "stock", header: "Stock", align: "right", sortValue: (p) => p.stock ?? Infinity, csv: (p) => p.stock ?? "Digital",
      cell: (p) => (p.stock === null ? <span className="text-fg-subtle">Digital</span> : <span className={cn(p.stock === 0 ? "text-error-700" : p.stock <= 10 && "text-warning-700")}>{num(p.stock)}</span>),
    },
    { key: "review", header: "Review status", mobile: false, csv: (p) => p.approval + (p.denyReason ? ` — ${p.denyReason}` : ""), cell: (p) => <StatusBadge status={p.approval} /> },
    { key: "active", header: "Active", align: "center", csv: (p) => (p.isPublished ? "Yes" : "No"), cell: (p) => <Switch label={`Show ${p.name} in store`} checked={p.isPublished} disabled={pending} onChange={(e) => toggle(p, e.target.checked)} /> },
    { key: "actions", header: "Actions", align: "right", srOnlyHeader: true, mobile: false, cell: actions },
  ];

  return (
    <>
      <DataTable
        rows={rows}
        columns={columns}
        getRowId={(p) => p.id}
        noun="products"
        searchPlaceholder="Search by product name or ID"
        searchText={(p) => `${p.name} ${p.sku} ${p.id}`}
        exportName="products"
        mobileTitle={(p) => p.name}
        mobileSubtitle={(p) => `#${p.sku}`}
        mobileBadge={(p) => <StatusBadge status={p.approval} />}
        mobileActions={actions}
        emptyIcon={Package}
        emptyTitle={total ? "No products match these filters" : "No products yet"}
        emptyDescription={total ? "Try another type or review status." : "Add your first product. New products are reviewed by Stoa before they go live."}
        emptyAction={total ? <button type="button" onClick={() => set({ type: null, status: null })} className="h-10 rounded-full bg-primary-subtle px-4 text-[14px] font-semibold text-primary hover:bg-brand-100">Clear filters</button> : <ButtonLink href="/vendor/products/new" size="sm"><Plus className="size-4" aria-hidden />Add new product</ButtonLink>}
        toolbar={
          <>
            <button type="button" onClick={() => setFiltersOpen((o) => !o)} aria-expanded={filtersOpen} className="inline-flex h-10 items-center gap-2 rounded-full bg-surface-sunken px-4 text-[14px] font-semibold hover:bg-neutral-150">
              <SlidersHorizontal className="size-4" aria-hidden />Filter
              {filterCount > 0 && <span className="rounded-full bg-primary px-1.5 text-[12px] text-primary-fg tabular-nums">{filterCount}</span>}
            </button>
            <ButtonLink href="/vendor/products/new" size="sm" className="h-10"><Plus className="size-4" aria-hidden />Add new product</ButtonLink>
          </>
        }
        header={filtersOpen ? (
          <div className="mb-4 flex flex-wrap gap-x-8 gap-y-3 rounded-md bg-surface-muted p-4">
            <ToggleGroup label="Type" options={PRODUCT_TYPE_FILTERS} value={type} onChange={(v) => set({ type: v === "all" ? null : v })} />
            <ToggleGroup label="Review status" options={REVIEW_FILTERS} value={status} onChange={(v) => set({ status: v === "all" ? null : v })} />
          </div>
        ) : null}
      />
      <AlertDialog
        open={!!confirm}
        onClose={() => setConfirm(null)}
        title={`Delete “${confirm?.name ?? ""}”?`}
        description="It’s removed from your storefront and from shoppers’ carts and wishlists. Orders already placed aren’t affected."
        confirmLabel="Delete product"
        onConfirm={remove}
        pending={pending}
        icon={<Trash2 className="size-5" aria-hidden />}
      />
    </>
  );
}

function ToggleGroup({ label, options, value, onChange }: { label: string; options: readonly (readonly [string, string])[]; value: string; onChange: (v: string) => void }) {
  return (
    <div className="flex flex-col gap-2">
      <span className="text-[13px] font-semibold">{label}</span>
      <div role="group" aria-label={label} className="flex flex-wrap gap-1 rounded-full bg-surface p-1 shadow-xs">
        {options.map(([v, l]) => (
          <button key={v} type="button" aria-pressed={value === v} onClick={() => onChange(v)} className={cn("h-8 rounded-full px-3.5 text-[13px] font-semibold", value === v ? "bg-primary text-primary-fg" : "text-fg-muted hover:text-fg")}>{l}</button>
        ))}
      </div>
    </div>
  );
}
