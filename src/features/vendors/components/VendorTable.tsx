"use client";

import { useState, useTransition } from "react";
import Link from "next/link";
import { BadgeCheck, Ban, Eye, Plus, RotateCcw, Store } from "lucide-react";
import { DataTable, type Column } from "@/components/data/DataTable";
import { QuerySelect } from "@/components/data/QuerySelect";
import { Avatar } from "@/components/ui/Avatar";
import { StatusBadge } from "@/components/ui/Badge";
import { ButtonLink } from "@/components/ui/Button";
import { AlertDialog } from "@/components/ui/Dialog";
import { toast } from "@/components/ui/Toaster";
import { fmtDate, num } from "@/lib/format";
import { setVendorStatusAction } from "../admin-actions";

export interface VendorRow {
  id: string;
  slug: string;
  name: string;
  initials: string;
  owner: string;
  email: string;
  phone: string;
  joinedAt: string;
  status: "Active" | "Pending" | "Suspended";
  products: number;
  orders: number;
}

export const VENDOR_SORTS = [["newest", "Newest joined"], ["oldest", "Oldest joined"], ["az", "Shop name A–Z"], ["products", "Most products"], ["orders", "Most orders"]] as const;
const ICON_BTN = "flex size-9 items-center justify-center rounded-full text-fg-muted hover:bg-surface-sunken hover:text-fg";

export function VendorTable({ rows }: { rows: VendorRow[] }) {
  const [suspend, setSuspend] = useState<VendorRow | null>(null);
  const [pending, start] = useTransition();
  const run = (v: VendorRow, action: "approve" | "suspend" | "reactivate") => start(async () => { const r = await setVendorStatusAction(v.id, action); toast(r.message, { tone: r.ok ? "success" : "error" }); setSuspend(null); });
  const actions = (v: VendorRow) => (
    <div className="flex items-center justify-end gap-0.5">
      {v.status === "Active" && <Link href={`/stores/${v.slug}`} className={ICON_BTN} aria-label={`View ${v.name}`} title="View store"><Eye className="size-4" aria-hidden /></Link>}
      {v.status === "Pending" && <button type="button" disabled={pending} onClick={() => run(v, "approve")} className="inline-flex h-8 items-center gap-1.5 rounded-full bg-primary px-3 text-[13px] font-semibold text-primary-fg hover:bg-primary-hover"><BadgeCheck className="size-4" aria-hidden />Approve</button>}
      {v.status === "Active" && <button type="button" disabled={pending} onClick={() => setSuspend(v)} className={ICON_BTN} aria-label={`Suspend ${v.name}`} title="Suspend vendor"><Ban className="size-4" aria-hidden /></button>}
      {v.status === "Suspended" && <button type="button" disabled={pending} onClick={() => run(v, "reactivate")} className={ICON_BTN} aria-label={`Reactivate ${v.name}`} title="Reactivate vendor"><RotateCcw className="size-4" aria-hidden /></button>}
    </div>
  );
  const columns: Column<VendorRow>[] = [
    { key: "shop", header: "Shop", className: "min-w-[200px]", sortValue: (v) => v.name, csv: (v) => v.name, mobile: false, cell: (v) => <span className="flex items-center gap-2.5"><Avatar name={v.name} label={v.initials} size={36} /><span className="font-semibold">{v.name}</span></span> },
    { key: "vendor", header: "Vendor", sortValue: (v) => v.owner, csv: (v) => v.owner, cell: (v) => <span className="flex flex-col"><span>{v.owner}</span><span className="text-[12px] text-fg-subtle">Joined {fmtDate(v.joinedAt)}</span></span> },
    { key: "contact", header: "Contact info", csv: (v) => `${v.email} ${v.phone}`, cell: (v) => <span className="flex flex-col text-[13px]"><span>{v.email}</span><span className="text-fg-subtle tabular-nums">{v.phone}</span></span> },
    { key: "status", header: "Status", sortValue: (v) => v.status, csv: (v) => v.status, cell: (v) => <StatusBadge status={v.status} /> },
    { key: "products", header: "Products", align: "right", sortValue: (v) => v.products, csv: (v) => v.products, cell: (v) => num(v.products) },
    { key: "orders", header: "Orders", align: "right", sortValue: (v) => v.orders, csv: (v) => v.orders, cell: (v) => num(v.orders) },
    { key: "actions", header: "Action", srOnlyHeader: true, mobile: false, align: "right", cell: actions },
  ];
  return (
    <>
      <DataTable rows={rows} columns={columns} getRowId={(v) => v.id} noun="vendors" searchPlaceholder="Search by shop or vendor name" searchText={(v) => `${v.name} ${v.owner} ${v.email}`} exportName="vendors"
        mobileTitle={(v) => v.name} mobileSubtitle={(v) => v.owner} mobileBadge={(v) => <StatusBadge status={v.status} />} mobileActions={actions}
        emptyIcon={Store} emptyTitle="No vendors yet" emptyDescription="Add your first seller or approve an application — they’ll be listed here with their catalog and orders."
        toolbar={<><QuerySelect param="order" label="Sort" options={VENDOR_SORTS} defaultValue="newest" /><ButtonLink href="/admin/vendors/new" size="sm" className="h-10"><Plus className="size-4" aria-hidden />Add new vendor</ButtonLink></>} />
      <AlertDialog open={!!suspend} onClose={() => setSuspend(null)} title={`Suspend ${suspend?.name ?? ""}?`} description="Their store and products are hidden from shoppers and they lose access to seller tools. Open orders stay visible so they can be fulfilled or refunded. You can reactivate them later." confirmLabel="Suspend vendor" pending={pending} icon={<Ban className="size-5" aria-hidden />} onConfirm={() => suspend && run(suspend, "suspend")} />
    </>
  );
}
