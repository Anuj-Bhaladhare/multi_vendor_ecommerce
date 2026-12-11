"use client";

import { useState, useTransition } from "react";
import { Printer } from "lucide-react";
import { Button } from "@/components/ui/Button";
import { AlertDialog } from "@/components/ui/Dialog";
import { Select } from "@/components/ui/Field";
import { toast } from "@/components/ui/Toaster";
import { updateVendorOrderStatusAction } from "../seller-actions";
import type { SubOrderStatus } from "../types";

const DESTRUCTIVE: SubOrderStatus[] = ["Canceled", "Failed to deliver", "Returned"];

export function OrderStatusControl({ number, status, next }: { number: number; status: SubOrderStatus; next: SubOrderStatus[] }) {
  const [value, setValue] = useState<SubOrderStatus | "">("");
  const [confirm, setConfirm] = useState(false);
  const [pending, start] = useTransition();
  const save = () =>
    value &&
    start(async () => {
      const r = await updateVendorOrderStatusAction(number, value);
      toast(r.message, { tone: r.ok ? "success" : "error" });
      setConfirm(false);
      if (r.ok) setValue("");
    });
  if (!next.length) return <p className="text-small text-fg-muted">This order is {status.toLowerCase()}. Its status can’t change any more.</p>;
  return (
    <div className="flex flex-col gap-2">
      <label htmlFor="ord-status" className="text-[14px] font-semibold">Change order status</label>
      <div className="flex gap-2">
        <Select id="ord-status" value={value} onChange={(e) => setValue(e.target.value as SubOrderStatus)} wrapperClassName="flex-1">
          <option value="">{status} (current)</option>
          {next.map((s) => <option key={s} value={s}>{s}</option>)}
        </Select>
        <Button disabled={!value || pending} onClick={() => (value && DESTRUCTIVE.includes(value) ? setConfirm(true) : save())}>{pending ? "Saving…" : "Update"}</Button>
      </div>
      <AlertDialog
        open={confirm}
        onClose={() => setConfirm(false)}
        title={`Mark order #${number} as ${value.toLowerCase()}?`}
        description="The customer is notified and this can’t be undone. Any refund is handled through Stripe."
        confirmLabel={`Mark ${value.toLowerCase()}`}
        onConfirm={save}
        pending={pending}
      />
    </div>
  );
}

export function PrintButton() {
  return <Button variant="secondary" size="sm" onClick={() => window.print()}><Printer className="size-4" aria-hidden />Print invoice</Button>;
}
