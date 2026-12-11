import type { Metadata } from "next";
import Link from "next/link";
import { Suspense } from "react";
import { CircleCheck, Clock, PackageCheck, Truck } from "lucide-react";
import { requireCustomer } from "@/features/auth/session";
import { listStores } from "@/features/catalog/api";
import { listCustomerOrders } from "@/features/orders/api";
import { isActiveSub, orderLabel, subLabel } from "@/features/orders/customer";
import { TrackLookup } from "@/features/orders/components/TrackLookup";
import { EmptyState } from "@/components/data/EmptyState";
import { StatTile } from "@/components/data/StatCard";
import { TableSkeleton } from "@/components/data/TableSkeleton";
import { Avatar } from "@/components/ui/Avatar";
import { StatusBadge } from "@/components/ui/Badge";
import { ButtonLink } from "@/components/ui/Button";
import { fmtDate } from "@/lib/format";
import { MOCK_TODAY } from "@/lib/random";

export const metadata: Metadata = { title: "Track order" };

export default function TrackOverviewPage() {
  return (
    <div className="flex flex-col gap-5">
      <div><h1 className="text-h2">Track order</h1><p className="text-small text-fg-muted">Follow a package from any seller.</p></div>
      <Suspense fallback={<TableSkeleton rows={4} withStats={4} />}>
        <Overview />
      </Suspense>
    </div>
  );
}

async function Overview() {
  const viewer = await requireCustomer();
  const [orders, stores] = await Promise.all([listCustomerOrders(viewer.id), listStores({ includeInactive: true })]);
  const sorted = [...orders].sort((a, b) => b.placedAt.localeCompare(a.placedAt));
  const subs = sorted.flatMap((o) => o.subOrders.map((s) => ({ o, s })));
  const active = subs.filter(({ s }) => isActiveSub(s));
  const recentDelivered = subs.filter(({ s }) => s.status === "Delivered" && (s.timeline[5] ?? "") >= new Date(new Date(MOCK_TODAY).getTime() - 30 * 864e5).toISOString().slice(0, 10));
  const meta = new Map(stores.map((s) => [s.id, s]));
  const tiles = [
    { icon: Truck, label: "On the way", value: active.filter(({ s }) => s.status === "Out for delivery").length, tone: "info" as const },
    { icon: Clock, label: "Arriving today", value: active.filter(({ s }) => s.etaDate === MOCK_TODAY).length, tone: "brand" as const },
    { icon: PackageCheck, label: "Being prepared", value: active.filter(({ s }) => s.status !== "Out for delivery").length, tone: "warning" as const },
    { icon: CircleCheck, label: "Delivered · 30 days", value: recentDelivered.length, tone: "success" as const },
  ];
  return (
    <>
      <TrackLookup recent={sorted.slice(0, 4).map((o) => ({ number: o.number, label: orderLabel(o) }))} />
      <div className="grid grid-cols-2 gap-3 md:grid-cols-4">{tiles.map((t) => <StatTile key={t.label} icon={t.icon} label={t.label} value={<span className="tabular-nums">{t.value}</span>} tone={t.tone} />)}</div>
      <section aria-labelledby="active-h" className="overflow-hidden rounded-xl bg-surface shadow-xs">
        <h2 id="active-h" className="px-5 py-4 text-h4 divider-b">Active packages <span className="text-fg-subtle tabular-nums">({active.length})</span></h2>
        {!active.length ? (
          <EmptyState icon={Truck} title="Nothing to track yet" description="Every seller’s package shows up here with live tracking once you place an order." action={<ButtonLink href="/">Start shopping</ButtonLink>} />
        ) : (
          <ul>
            {active.map(({ o, s }) => {
              const m = meta.get(s.storeId);
              return (
                <li key={s.id} className="divider-b">
                  <Link href={`/account/orders/${o.number}/track?pkg=${s.id}`} className="grid grid-cols-[auto_1fr_auto] items-center gap-3 px-5 py-3.5 hover:bg-surface-muted sm:grid-cols-[auto_1.4fr_1fr_1fr_auto]">
                    <Avatar name={s.seller} label={m?.initials} tint={m?.tint} size={34} />
                    <span className="flex min-w-0 flex-col"><span className="truncate font-semibold">{s.seller}</span><span className="truncate text-[12.5px] text-fg-muted tabular-nums">#{s.id} · {s.items.map((it) => it.name).join(", ")}</span></span>
                    <span className="hidden text-[13px] sm:block"><span className="block text-fg-muted">Carrier</span>{s.carrier ?? "Not shipped"}</span>
                    <span className="hidden text-[13px] sm:block"><span className="block text-fg-muted">ETA</span>{s.etaDate ? fmtDate(s.etaDate) : "—"}</span>
                    <StatusBadge status={subLabel(s)} />
                  </Link>
                </li>
              );
            })}
          </ul>
        )}
      </section>
    </>
  );
}
