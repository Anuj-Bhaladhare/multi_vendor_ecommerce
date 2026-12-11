"use client";

import { useActionState, useState, useTransition } from "react";
import { ChevronDown, CircleAlert, CircleCheck, FileSearch, Headset, LifeBuoy, Paperclip, Plus, RotateCcw, Store } from "lucide-react";
import { EmptyState } from "@/components/data/EmptyState";
import { Avatar } from "@/components/ui/Avatar";
import { Badge, StatusBadge } from "@/components/ui/Badge";
import { Button } from "@/components/ui/Button";
import { Dialog } from "@/components/ui/Dialog";
import { Field, Input, Select, Textarea } from "@/components/ui/Field";
import { toast } from "@/components/ui/Toaster";
import { fmtDate, fmtDateTime } from "@/lib/format";
import type { Tone } from "@/lib/status";
import { cn, pluralize } from "@/lib/utils";
import { createTicketAction, setTicketStatusAction, type ActionState } from "../actions";
import { TICKET_TYPES, type SupportTicket, type TicketPriority } from "../types";

const PRIORITY_TONE: Record<TicketPriority, Tone> = { Urgent: "error", High: "warning", Medium: "info", Low: "neutral" };
const TABS = [["all", "All"], ["open", "Open"], ["done", "Resolved & closed"]] as const;
const isOpen = (t: SupportTicket) => t.status === "Open" || t.status === "In progress";

export interface RelatedOption {
  value: string;
  label: string;
}

function NewTicketDialog({ open, onClose, related }: { open: boolean; onClose: () => void; related: RelatedOption[] }) {
  const [state, action, pending] = useActionState(createTicketAction, { ok: false } as ActionState);
  const [desc, setDesc] = useState("");
  const [lastStamp, setLastStamp] = useState<number | undefined>(undefined);
  if (state.stamp !== lastStamp) {
    setLastStamp(state.stamp);
    if (state.ok) { toast("Ticket opened", { description: state.message }); setDesc(""); onClose(); }
  }
  const e = state.errors ?? {};
  const nErr = Object.keys(e).length;
  return (
    <Dialog open={open} onClose={onClose} label="Submit a new ticket" className="[--w:560px]">
      <div className="flex flex-col gap-5 p-6">
        <div className="flex items-start gap-3 pr-8">
          <span className="flex size-10 shrink-0 items-center justify-center rounded-full bg-primary-subtle text-primary"><LifeBuoy className="size-5" aria-hidden /></span>
          <span className="flex flex-col"><h2 className="text-h4">Submit a new ticket</h2><span className="text-[13px] text-fg-muted">Our team replies here. Email notifications aren’t connected yet.</span></span>
        </div>
        {(nErr > 0 || state.formError) && <div role="alert" className="flex items-center gap-2 rounded-lg bg-error-50 px-4 py-3 text-[13.5px] font-semibold text-error-700"><CircleAlert className="size-4" aria-hidden />{state.formError ?? `${pluralize(nErr, "field")} need${nErr === 1 ? "s" : ""} attention.`}</div>}
        <form action={action} noValidate className="flex flex-col gap-4">
          <Field label="Subject" required htmlFor="tk-subject" error={e.subject}><Input id="tk-subject" name="subject" placeholder="e.g. Refund not showing for my returned lamp" maxLength={140} invalid={!!e.subject} /></Field>
          <div className="grid gap-4 sm:grid-cols-2">
            <Field label="Type" required htmlFor="tk-type" error={e.type}><Select id="tk-type" name="type" defaultValue={TICKET_TYPES[1]}>{TICKET_TYPES.map((t) => <option key={t}>{t}</option>)}</Select></Field>
            <Field label="Priority" required htmlFor="tk-priority" error={e.priority}>
              <Select id="tk-priority" name="priority" defaultValue="" invalid={!!e.priority}>
                <option value="">Choose priority</option><option value="Low">Low — whenever you can</option><option value="Medium">Medium — within a day</option><option value="High">High — it’s blocking me</option><option value="Urgent">Urgent — money or safety at risk</option>
              </Select>
            </Field>
          </div>
          <Field label={<>Related order &amp; seller <span className="font-normal text-fg-subtle">optional</span></>} htmlFor="tk-related">
            <Select id="tk-related" name="related" defaultValue=""><option value="">Not about a specific order</option>{related.map((r) => <option key={r.value} value={r.value}>{r.label}</option>)}</Select>
          </Field>
          <Field label="Describe your issue" required htmlFor="tk-desc" error={e.description} counter={`${desc.length}/1000`}>
            <Textarea id="tk-desc" name="description" value={desc} onChange={(ev) => setDesc(ev.target.value)} rows={5} maxLength={1000} placeholder="What happened, when, and what you’ve already tried. Include item names if it’s about a product." invalid={!!e.description} />
          </Field>
          <p className="flex items-center gap-1.5 text-[12.5px] text-fg-subtle"><Paperclip className="size-3.5" aria-hidden />Image attachments need file storage, which isn’t connected yet.</p>
          <div className="flex justify-end gap-2 pt-4 divider-t">
            <Button variant="secondary" onClick={onClose}>Close</Button>
            <Button type="submit" disabled={pending}>{pending ? "Submitting…" : "Submit ticket"}</Button>
          </div>
        </form>
      </div>
    </Dialog>
  );
}

export function SupportTickets({ tickets, related }: { tickets: SupportTicket[]; related: RelatedOption[] }) {
  const [tab, setTab] = useState<(typeof TABS)[number][0]>("all");
  const [openId, setOpenId] = useState<string | null>(tickets[0]?.id ?? null);
  const [modal, setModal] = useState(false);
  const [, start] = useTransition();
  const list = tickets.filter((t) => tab === "all" || (tab === "open" ? isOpen(t) : !isOpen(t)));
  const setStatus = (id: string, status: "Resolved" | "Open") => start(async () => { const ok = await setTicketStatusAction(id, status); toast(ok ? (status === "Resolved" ? "Ticket marked as resolved" : "Ticket reopened") : "Couldn’t update the ticket", { tone: ok ? "success" : "error" }); });

  return (
    <section aria-labelledby="tk-h" className="flex flex-col gap-4">
      <div className="flex flex-wrap items-end justify-between gap-3">
        <div><h1 id="tk-h" className="text-h2">Support tickets</h1><p className="text-small text-fg-muted tabular-nums">{pluralize(tickets.length, "ticket")} · open a ticket when you need a person.</p></div>
        <Button onClick={() => setModal(true)}><Plus className="size-4" aria-hidden />Add new ticket</Button>
      </div>
      {!tickets.length ? (
        <div className="rounded-xl bg-surface shadow-xs"><EmptyState icon={FileSearch} title="No tickets found" description="Problems with an order, a seller or the website? Open a ticket and our team replies within 24 hours." action={<Button onClick={() => setModal(true)}><Plus className="size-4" aria-hidden />Add new ticket</Button>} /></div>
      ) : (
        <>
          <div role="tablist" aria-label="Filter tickets" className="flex w-fit gap-1 rounded-full bg-surface-sunken p-1">
            {TABS.map(([k, l]) => {
              const count = tickets.filter((t) => k === "all" || (k === "open" ? isOpen(t) : !isOpen(t))).length;
              return <button key={k} type="button" role="tab" aria-selected={tab === k} onClick={() => setTab(k)} className={cn("flex h-9 items-center gap-1.5 rounded-full px-4 text-[13.5px] font-semibold", tab === k ? "bg-surface shadow-sm" : "text-fg-muted")}>{l}<span className="text-[12px] text-fg-subtle tabular-nums">{count}</span></button>;
            })}
          </div>
          <ul aria-label="Your tickets" className="flex flex-col gap-3">
            {list.map((t) => {
              const open = openId === t.id;
              return (
                <li key={t.id}>
                  <article className={cn("overflow-hidden rounded-xl bg-surface shadow-xs", open && "ring-selected")}>
                    <button type="button" onClick={() => setOpenId(open ? null : t.id)} aria-expanded={open} aria-controls={`tk-${t.id}`} className="flex w-full flex-wrap items-center gap-3 p-4 text-left sm:p-5">
                      <span className="flex min-w-0 flex-1 flex-col gap-1">
                        <span className="text-[12px] text-fg-muted">{t.id} · {t.type}</span>
                        <span className="font-semibold">{t.subject}</span>
                        <span className="flex items-center gap-1.5 text-[12.5px] text-fg-muted">{t.seller ? <><Avatar name={t.seller} size={18} />{t.seller} · order #{t.orderNumber}</> : "Account / website"}</span>
                      </span>
                      <Badge tone={PRIORITY_TONE[t.priority]}>{t.priority}</Badge>
                      <StatusBadge status={t.status} />
                      <span className="hidden text-[12.5px] text-fg-muted sm:block">Updated {fmtDate(t.updatedAt)}</span>
                      <ChevronDown className={cn("size-4 text-fg-muted transition-transform", open && "rotate-180")} aria-hidden />
                    </button>
                    {open && (
                      <div id={`tk-${t.id}`} className="flex flex-col gap-4 px-4 pb-5 sm:px-5">
                        <div className="flex flex-col gap-1.5 rounded-lg bg-surface-muted p-4">
                          <span className="text-[12px] text-fg-muted">You wrote · {fmtDateTime(t.createdAt)}</span>
                          <p className="text-[14px] text-pretty">{t.description}</p>
                          {t.attachments > 0 && <span className="flex items-center gap-1.5 text-[12.5px] text-fg-muted"><Paperclip className="size-3.5" aria-hidden />{pluralize(t.attachments, "image")} attached</span>}
                          {t.seller && <span className="flex items-center gap-1.5 text-[12.5px] text-fg-muted"><Store className="size-3.5" aria-hidden />{t.seller} · order #{t.orderNumber}</span>}
                        </div>
                        {t.reply && (
                          <div className="flex gap-3">
                            <span className="flex size-9 shrink-0 items-center justify-center rounded-full bg-primary-subtle text-primary"><Headset className="size-4" aria-hidden /></span>
                            <div className="flex flex-col gap-1"><span className="text-[12.5px] text-fg-muted"><b className="text-fg">{t.reply.from}</b> · {fmtDateTime(t.reply.at)}</span><p className="text-[14px] text-pretty">{t.reply.text}</p></div>
                          </div>
                        )}
                        <div className="flex justify-end">
                          {isOpen(t) ? <Button size="sm" variant="soft" onClick={() => setStatus(t.id, "Resolved")}><CircleCheck className="size-4" aria-hidden />Mark as resolved</Button> : <Button size="sm" variant="secondary" onClick={() => setStatus(t.id, "Open")}><RotateCcw className="size-4" aria-hidden />Reopen ticket</Button>}
                        </div>
                      </div>
                    )}
                  </article>
                </li>
              );
            })}
            {!list.length && <li className="rounded-xl bg-surface p-8 text-center text-small text-fg-muted shadow-xs">No tickets in this tab.</li>}
          </ul>
        </>
      )}
      <NewTicketDialog open={modal} onClose={() => setModal(false)} related={related} />
    </section>
  );
}
