"use client";

import { useState, useTransition } from "react";
import { useRouter } from "next/navigation";
import { Check, Trash2, X } from "lucide-react";
import { Button } from "@/components/ui/Button";
import { AlertDialog, Dialog } from "@/components/ui/Dialog";
import { Field, Select, Switch, Textarea } from "@/components/ui/Field";
import { toast } from "@/components/ui/Toaster";
import { adminDeleteProductAction, adminSetPublishedAction, approveProductAction, denyProductAction, setFeaturedAction } from "../admin-actions";
import { DENY_REASONS } from "../product-form";

export interface ModerationActionsProps {
  id: string;
  name: string;
  seller: string;
  isPending: boolean;
  isApproved: boolean;
  isPublished: boolean;
  isFeatured: boolean;
  backHref: string;
}

export function ModerationActions({ id, name, seller, isPending, isApproved, isPublished, isFeatured, backHref }: ModerationActionsProps) {
  const router = useRouter();
  const [deny, setDeny] = useState(false);
  const [del, setDel] = useState(false);
  const [reason, setReason] = useState<string>(DENY_REASONS[0]);
  const [note, setNote] = useState("");
  const [error, setError] = useState("");
  const [pending, start] = useTransition();
  const run = (fn: () => Promise<{ ok: boolean; message: string }>, onOk?: () => void) =>
    start(async () => {
      const r = await fn();
      toast(r.message, { tone: r.ok ? "success" : "error" });
      if (r.ok) onOk?.();
      else setError(r.message);
    });

  return (
    <div className="flex flex-wrap items-center gap-2">
      {isPending && (
        <>
          <Button variant="destructive-soft" disabled={pending} onClick={() => { setError(""); setDeny(true); }}><X className="size-4" aria-hidden />Deny</Button>
          <Button disabled={pending} onClick={() => run(() => approveProductAction(id))}><Check className="size-4" aria-hidden />Approve</Button>
        </>
      )}
      {(isApproved || !isPending) && (
        <>
          <label className="flex h-10 items-center gap-2 rounded-full bg-surface px-3.5 text-[13.5px] font-medium shadow-xs">
            <Switch label="Product live" checked={isPublished} disabled={pending} onChange={(e) => run(() => adminSetPublishedAction(id, e.target.checked))} />Live
          </label>
          <label className="flex h-10 items-center gap-2 rounded-full bg-surface px-3.5 text-[13.5px] font-medium shadow-xs">
            <input type="checkbox" checked={isFeatured} disabled={pending || !isApproved} onChange={(e) => run(() => setFeaturedAction(id, e.target.checked))} className="size-4 accent-[var(--primary)]" />Featured
          </label>
        </>
      )}
      <Button variant="ghost-muted" size="icon" aria-label="Delete product" title="Delete product" onClick={() => setDel(true)}><Trash2 className="size-4" aria-hidden /></Button>

      <Dialog open={deny} onClose={() => setDeny(false)} label="Deny product" className="[--w:480px]">
        <div className="flex flex-col gap-4 p-6">
          <div>
            <h2 className="text-h4">Deny this product?</h2>
            <p className="text-small text-fg-muted">{seller} will see your reason and can fix and resubmit.</p>
          </div>
          <Field label="Reason" htmlFor="deny-reason" required>
            <Select id="deny-reason" value={reason} onChange={(e) => setReason(e.target.value)}>{DENY_REASONS.map((r) => <option key={r}>{r}</option>)}</Select>
          </Field>
          <Field label="Note to seller" htmlFor="deny-note" required={reason === "Other"} error={error || undefined} counter={`${note.length}/500`}>
            <Textarea id="deny-note" rows={3} maxLength={500} value={note} onChange={(e) => setNote(e.target.value)} placeholder="e.g. Please add a size chart image and remove the watermark from photo 2." />
          </Field>
          <div className="flex justify-end gap-2">
            <Button variant="secondary" onClick={() => setDeny(false)}>Cancel</Button>
            <Button variant="destructive" disabled={pending} onClick={() => run(() => denyProductAction(id, reason, note), () => setDeny(false))}>{pending ? "Denying…" : "Deny product"}</Button>
          </div>
        </div>
      </Dialog>
      <AlertDialog
        open={del}
        onClose={() => setDel(false)}
        title={`Delete “${name}”?`}
        description="It’s removed from the storefront, the seller’s catalogue, and shoppers’ carts and wishlists. Orders already placed aren’t affected. This can’t be undone."
        confirmLabel="Delete product"
        pending={pending}
        icon={<Trash2 className="size-5" aria-hidden />}
        onConfirm={() => run(() => adminDeleteProductAction(id), () => { setDel(false); router.push(backHref); })}
      />
    </div>
  );
}
