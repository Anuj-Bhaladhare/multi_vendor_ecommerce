import type { Metadata } from "next";
import Link from "next/link";
import { Suspense } from "react";
import { ArrowLeft, Bell, Bot, Image as ImageIcon, MessagesSquare, Package, Paperclip, SendHorizontal, Store } from "lucide-react";
import { listAssistThreads } from "@/features/account/api";
import { requireCustomer } from "@/features/auth/session";
import { listStores } from "@/features/catalog/api";
import { QuerySearch } from "@/features/catalog/components/StoreFilters";
import { listCustomerOrders } from "@/features/orders/api";
import { subLabel } from "@/features/orders/customer";
import { EmptyState } from "@/components/data/EmptyState";
import { TableSkeleton } from "@/components/data/TableSkeleton";
import { Avatar } from "@/components/ui/Avatar";
import { StatusBadge } from "@/components/ui/Badge";
import { fmtDate, fmtDateTime } from "@/lib/format";
import { cn } from "@/lib/utils";

export const metadata: Metadata = { title: "Inbox" };

const UPDATE_TEXT = ["placed your order", "confirmed your order", "packed your items. You’ll get tracking as soon as they ship", "handed your package to the carrier", "sent your package out for delivery", "delivered your package. You can review it from your order details"];

interface Thread {
  id: string;
  kind: "assist" | "update";
  title: string;
  seller?: string;
  initials?: string;
  ctx: string;
  orderNumber?: number;
  status?: string;
  at: string;
  unread: boolean;
  messages: { from: "me" | "assist" | "seller"; text: string; at: string }[];
}

export default function ChatPage({ searchParams }: PageProps<"/account/chat">) {
  return (
    <Suspense fallback={<TableSkeleton rows={5} />}>
      <Inbox searchParams={searchParams} />
    </Suspense>
  );
}

async function Inbox({ searchParams }: { searchParams: Promise<Record<string, string | string[] | undefined>> }) {
  const viewer = await requireCustomer();
  const [sp, assist, orders, stores] = await Promise.all([searchParams, listAssistThreads(viewer.id), listCustomerOrders(viewer.id), listStores({ includeInactive: true })]);
  const meta = new Map(stores.map((s) => [s.name, s]));
  const assistThreads: Thread[] = assist.map((t) => ({ id: t.id, kind: "assist", title: t.title, seller: t.seller, initials: meta.get(t.seller ?? "")?.initials, ctx: `${t.seller ?? "Stoa"} · ${t.subOrderId ? `#${t.subOrderId}` : "Pre-purchase"}`, orderNumber: t.orderNumber, at: t.updatedAt, unread: t.unread, messages: t.messages }));
  const updates: Thread[] = orders.flatMap((o) => o.subOrders.map((s) => {
    const last = s.timeline.reduce((acc, ts, i) => (ts ? i : acc), -1);
    if (last < 0 || s.status === "Canceled") return null;
    return { id: `u-${s.id}`, kind: "update" as const, title: ["Order placed", "Order confirmed", "Packing your order", "Your package is on the way", "Out for delivery", "Delivered — leave a review?"][last], seller: s.seller, initials: meta.get(s.seller)?.initials, ctx: `${s.seller} · #${s.id}`, orderNumber: o.number, status: subLabel(s), at: s.timeline[last]!, unread: last >= 3 && last < 5, messages: [{ from: "seller" as const, text: `${s.seller} ${UPDATE_TEXT[last]}.`, at: s.timeline[last]! }] };
  })).filter((t): t is NonNullable<typeof t> => t !== null).sort((a, b) => b.at.localeCompare(a.at)).slice(0, 12);

  const tab = sp.tab === "update" ? "update" : "assist";
  const q = typeof sp.q === "string" ? sp.q.trim().toLowerCase() : "";
  const pool = tab === "assist" ? assistThreads : updates;
  const list = pool.filter((t) => !q || `${t.title} ${t.ctx}`.toLowerCase().includes(q));
  const current = [...assistThreads, ...updates].find((t) => t.id === sp.thread) ?? null;
  const href = (p: Record<string, string | undefined>) => `/account/chat?${new URLSearchParams(Object.entries({ tab, q: q || undefined, ...p }).filter(([, v]) => v) as [string, string][]).toString()}`;

  if (!assistThreads.length && !updates.length)
    return <div className="rounded-xl bg-surface shadow-xs"><EmptyState icon={MessagesSquare} title="No conversations yet" description="Order updates from your sellers and Stoa Assist conversations will show up here." /></div>;

  return (
    <section aria-label="Inbox" className="grid min-h-[620px] overflow-hidden rounded-xl bg-surface shadow-xs md:grid-cols-[320px_1fr]">
      <div className={cn("flex flex-col md:shadow-[inset_-1px_0_0_var(--border)]", current && "max-md:hidden")}>
        <div className="flex flex-col gap-3 p-4 divider-b">
          <h1 className="text-h3">Inbox</h1>
          <nav aria-label="Inbox sections" className="flex gap-1 rounded-full bg-surface-sunken p-1">
            {([["assist", "Stoa Assist", Bot, assistThreads.filter((t) => t.unread).length], ["update", "Order updates", Bell, updates.filter((t) => t.unread).length]] as const).map(([k, l, I, n]) => (
              <Link key={k} href={`/account/chat?tab=${k}`} aria-current={tab === k ? "page" : undefined} className={cn("flex h-9 flex-1 items-center justify-center gap-1.5 rounded-full text-[13px] font-semibold", tab === k ? "bg-surface shadow-sm" : "text-fg-muted")}>
                <I className="size-4" aria-hidden />{l}{n > 0 && <span className="rounded-full bg-primary px-1.5 text-[11px] text-primary-fg tabular-nums">{n}</span>}
              </Link>
            ))}
          </nav>
          <QuerySearch placeholder="Search by seller, order or product" label="Search conversations" className="h-10 bg-surface-sunken shadow-none" />
        </div>
        <ul className="flex-1 overflow-auto">
          {list.map((t) => (
            <li key={t.id}>
              <Link href={href({ thread: t.id })} aria-current={current?.id === t.id ? "true" : undefined} className={cn("flex gap-3 px-4 py-3.5 divider-b hover:bg-surface-muted", current?.id === t.id && "bg-primary-subtle")}>
                {t.kind === "assist" ? <span className="flex size-10 shrink-0 items-center justify-center rounded-full bg-neutral-900 text-brand-300"><Bot className="size-5" aria-hidden /></span> : <Avatar name={t.seller ?? ""} label={t.initials} size={40} />}
                <span className="flex min-w-0 flex-1 flex-col">
                  <span className="flex items-baseline gap-2"><span className={cn("flex-1 truncate text-[14px]", t.unread ? "font-bold" : "font-semibold")}>{t.title}</span><span className="shrink-0 text-[11.5px] text-fg-subtle">{fmtDate(t.at)}</span></span>
                  <span className="truncate text-[12.5px] text-fg-muted">{t.messages[t.messages.length - 1]?.text}</span>
                  <span className="flex items-center gap-1 text-[11.5px] text-fg-subtle"><Store className="size-3" aria-hidden />{t.ctx}</span>
                </span>
              </Link>
            </li>
          ))}
          {!list.length && <li className="p-6 text-center text-small text-fg-muted">{q ? `No conversations match “${q}”.` : "Nothing here yet."}</li>}
        </ul>
      </div>
      <div className={cn("flex min-w-0 flex-col", !current && "max-md:hidden")}>
        {!current ? (
          <div className="flex flex-1 items-center justify-center p-8"><EmptyState icon={MessagesSquare} title="Select a conversation" description="Order updates are read-only. Stoa Assist history is kept here for reference." /></div>
        ) : (
          <>
            <header className="flex items-center gap-3 p-4 divider-b">
              <Link href={href({})} aria-label="Back to conversations" className="flex size-9 items-center justify-center rounded-full hover:bg-surface-sunken md:hidden"><ArrowLeft className="size-4" aria-hidden /></Link>
              {current.kind === "assist" ? <span className="flex size-10 items-center justify-center rounded-full bg-neutral-900 text-brand-300"><Bot className="size-5" aria-hidden /></span> : <Avatar name={current.seller ?? ""} label={current.initials} size={40} />}
              <span className="flex min-w-0 flex-1 flex-col"><span className="truncate font-semibold">{current.title}</span><span className="text-[12.5px] text-fg-muted">{current.kind === "assist" ? "Stoa Assist" : current.seller}</span></span>
              {current.orderNumber && <Link href={`/account/orders/${current.orderNumber}`} className="hidden items-center gap-1.5 rounded-full bg-surface-sunken px-3 py-1.5 text-[12.5px] font-semibold sm:flex"><Package className="size-3.5" aria-hidden />{current.ctx.split(" · ")[1]}</Link>}
              {current.status && <StatusBadge status={current.status} />}
            </header>
            <ol className="flex flex-1 flex-col gap-3 overflow-auto bg-surface-muted p-4" aria-label="Messages">
              {current.messages.map((m, i) => (
                <li key={i} className={cn("flex max-w-[80%] flex-col gap-1", m.from === "me" ? "self-end items-end" : "self-start")}>
                  <span className={cn("rounded-2xl px-4 py-2.5 text-[14px] text-pretty", m.from === "me" ? "rounded-br-sm bg-primary text-primary-fg" : "rounded-bl-sm bg-surface shadow-xs")}>{m.text}</span>
                  <span className="text-[11.5px] text-fg-subtle">{m.from === "me" ? "You" : m.from === "assist" ? "Stoa Assist" : current.seller} · {fmtDateTime(m.at)}</span>
                </li>
              ))}
            </ol>
            {current.kind === "assist" ? (
              <div className="flex flex-col gap-2 p-4 divider-t">
                <div className="flex items-center gap-2 rounded-2xl bg-surface-sunken p-2 opacity-60">
                  <button type="button" disabled aria-label="Attach photo" className="flex size-9 items-center justify-center rounded-full"><ImageIcon className="size-4" aria-hidden /></button>
                  <button type="button" disabled aria-label="Attach file" className="flex size-9 items-center justify-center rounded-full"><Paperclip className="size-4" aria-hidden /></button>
                  <label htmlFor="assist-draft" className="sr-only">Message Stoa Assist</label>
                  <input id="assist-draft" disabled placeholder="Stoa Assist isn’t connected yet" className="min-w-0 flex-1 bg-transparent text-[14px] outline-none" />
                  <button type="button" disabled aria-label="Send message" className="flex size-9 items-center justify-center rounded-full bg-primary text-primary-fg"><SendHorizontal className="size-4" aria-hidden /></button>
                </div>
                <p className="text-[12px] text-fg-subtle">Stoa Assist isn’t connected in this environment, so new messages can’t be sent. Past conversations are shown read-only. For help now, <Link href="/account/support" className="font-semibold text-primary">open a support ticket</Link>.</p>
              </div>
            ) : (
              <p className="flex items-center gap-1.5 p-4 text-[12.5px] text-fg-muted divider-t"><Bell className="size-3.5" aria-hidden />Order updates are read-only.</p>
            )}
          </>
        )}
      </div>
    </section>
  );
}
