"use client";

import { useState, useTransition } from "react";
import { Trash2, Users } from "lucide-react";
import { DataTable, type Column } from "@/components/data/DataTable";
import { Avatar } from "@/components/ui/Avatar";
import { Badge } from "@/components/ui/Badge";
import { AlertDialog } from "@/components/ui/Dialog";
import { Switch } from "@/components/ui/Field";
import { toast } from "@/components/ui/Toaster";
import { fmtDate, money } from "@/lib/format";
import { cn } from "@/lib/utils";
import { deleteCustomerAction, setCustomerBlockedAction } from "../actions";
import type { Customer } from "../types";

export function CustomerTable({ rows, total }: { rows: Customer[]; total: number }) {
  const [confirm, setConfirm] = useState<Customer | null>(null);
  const [pending, start] = useTransition();
  const run = (fn: () => Promise<{ ok: boolean; message: string }>, after?: () => void) => start(async () => { const r = await fn(); toast(r.message, { tone: r.ok ? "success" : "error" }); after?.(); });
  const account = (c: Customer) => (
    <span className="inline-flex items-center gap-2">
      <Switch label={`Allow ${c.name}’s account`} checked={c.status === "Active"} disabled={pending} onChange={(e) => run(() => setCustomerBlockedAction(c.id, !e.target.checked))} />
      <span className={cn("text-[13px] font-medium", c.status === "Blocked" ? "text-error-700" : "text-fg-muted")}>{c.status}</span>
    </span>
  );
  const actions = (c: Customer) => (
    <button type="button" onClick={() => setConfirm(c)} className="flex size-9 items-center justify-center rounded-full text-fg-muted hover:bg-error-50 hover:text-error-700" aria-label={`Delete ${c.name}`} title="Delete customer"><Trash2 className="size-4" aria-hidden /></button>
  );
  const columns: Column<Customer>[] = [
    { key: "name", header: "Customer", className: "min-w-[220px]", sortValue: (c) => c.name, csv: (c) => c.name, mobile: false, cell: (c) => <span className="flex items-center gap-2.5"><Avatar name={c.name} size={34} /><span className="flex flex-col"><span className="font-semibold">{c.name}</span><span className="text-[12px] text-fg-subtle">Joined {fmtDate(c.joinedAt)}</span></span></span> },
    { key: "contact", header: "Contact info", csv: (c) => `${c.email} ${c.phone}`, cell: (c) => <span className="flex flex-col text-[13px]"><span>{c.email}</span><span className="text-fg-subtle tabular-nums">{c.phone}</span></span> },
    { key: "orders", header: "Orders", align: "right", sortValue: (c) => c.ordersCount, csv: (c) => c.ordersCount, cell: (c) => <Badge tone="brand">{c.ordersCount}</Badge> },
    { key: "spent", header: "Total spent", align: "right", sortValue: (c) => c.totalSpent, csv: (c) => (c.totalSpent / 100).toFixed(2), cell: (c) => money(c.totalSpent) },
    { key: "account", header: "Account", csv: (c) => c.status, cell: account },
    { key: "actions", header: "Action", srOnlyHeader: true, mobile: false, align: "right", cell: actions },
  ];
  return (
    <>
      <DataTable rows={rows} columns={columns} getRowId={(c) => c.id} noun="customers" title="Customers" icon={Users} searchPlaceholder="Search by name, email or phone" searchText={(c) => `${c.name} ${c.email} ${c.phone}`}
        exportName="customers" mobileTitle={(c) => c.name} mobileSubtitle={(c) => c.email} mobileActions={actions} emptyIcon={Users}
        emptyTitle={total ? "No customers match these filters" : "No customers yet"} emptyDescription={total ? "Try an earlier date or a different status." : "Shoppers appear here after they create an account."} />
      <AlertDialog
        open={!!confirm}
        onClose={() => setConfirm(null)}
        title={`Delete ${confirm?.name ?? ""}?`}
        description="Their account, addresses and wishlist are removed. Past orders stay on record for sellers and Stripe refunds. This can’t be undone."
        confirmLabel="Delete customer"
        pending={pending}
        icon={<Trash2 className="size-5" aria-hidden />}
        onConfirm={() => confirm && run(() => deleteCustomerAction(confirm.id), () => setConfirm(null))}
      />
    </>
  );
}
