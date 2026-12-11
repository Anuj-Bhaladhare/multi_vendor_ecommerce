import { Suspense } from "react";
import Link from "next/link";
import { BadgeCheck, Hourglass, Landmark, Package, Percent, ShoppingBag, ShoppingCart, Star, Store, Truck, Users, Wallet, type LucideIcon } from "lucide-react";
import { EmptyState } from "@/components/data/EmptyState";
import { PageHeader } from "@/components/data/PageHeader";
import { PageSkeleton } from "@/components/data/TableSkeleton";
import { StatCard } from "@/components/data/StatCard";
import { ProductImage } from "@/components/commerce/ProductImage";
import { Avatar } from "@/components/ui/Avatar";
import { Badge } from "@/components/ui/Badge";
import { ButtonLink } from "@/components/ui/Button";
import { Card, CardHeader } from "@/components/ui/Card";
import { requireAdmin } from "@/features/auth/session";
import { getAdminDashboard, type AdminDashboardData } from "@/features/reports/api";
import { RangeChartCard } from "@/features/reports/components/ReportCharts";
import { StatusTiles } from "@/features/reports/components/StatusTiles";
import { UserOverview } from "@/features/reports/components/UserOverview";
import { money, num } from "@/lib/format";
import type { Tone } from "@/lib/status";
import { cn } from "@/lib/utils";

export const metadata = { title: "Dashboard · Admin" };

export default function AdminDashboardPage() {
  return (
    <Suspense fallback={<PageSkeleton />}>
      <Dashboard />
    </Suspense>
  );
}

const WELL: Record<Tone, string> = {
  warning: "bg-warning-50 text-warning-700", accent: "bg-accent-50 text-accent-700", brand: "bg-primary-subtle text-primary", info: "bg-info-50 text-info-700",
  neutral: "bg-surface-sunken text-neutral-700", success: "bg-success-50 text-success-700", error: "bg-error-50 text-error-700",
};
const LINK = "text-[13.5px] font-semibold text-primary hover:underline";

async function Dashboard() {
  const viewer = await requireAdmin();
  const d = await getAdminDashboard();
  const w = d.wallet;
  const walletStats: [number, string, LucideIcon, Tone][] = [[w.commission, "Commission earned", Percent, "accent"], [w.deliveryCharges, "Delivery charge earned", Truck, "info"], [w.tax, "Total tax collected", Landmark, "neutral"], [w.pending, "Pending amount", Hourglass, "warning"]];
  return (
    <>
      <PageHeader
        title={`Welcome, ${viewer.firstName}`}
        description="Monitor marketplace analytics across every seller, customer and delivery partner."
        actions={<ButtonLink href="/admin/vendor-products?status=new"><BadgeCheck className="size-4" aria-hidden />Seller approvals{d.approvals > 0 && <span className="rounded-full bg-on-dark-20 px-2 text-[12px] tabular-nums">{d.approvals}</span>}</ButtonLink>}
      />
      <div className="grid grid-cols-1 gap-4 @min-[640px]/main:grid-cols-2 @min-[1000px]/main:grid-cols-4">
        <StatCard icon={ShoppingBag} label="Total orders" value={num(d.kpis.orders)} hint="Checkouts, each split per seller" />
        <StatCard icon={Store} label="Total stores" value={num(d.kpis.stores)} tone="info" hint={`${d.kpis.pendingStores} awaiting approval`} />
        <StatCard icon={Package} label="Total products" value={num(d.kpis.products)} tone="accent" hint={`${d.kpis.pendingProducts} vendor requests pending`} />
        <StatCard icon={Users} label="Total customers" value={num(d.kpis.customers)} tone="success" hint={`${d.kpis.blockedCustomers} blocked`} />
      </div>
      <StatusTiles counts={d.statusCounts} ordersHref="/admin/orders" />

      <Card>
        <CardHeader icon={Wallet} title="Admin wallet" actions={<span className="text-[13px] font-medium text-fg-muted">Settled via Stripe Connect</span>} />
        <div className="grid grid-cols-1 gap-3 @min-[640px]/main:grid-cols-2 @min-[1000px]/main:grid-cols-[minmax(0,1.2fr)_repeat(2,minmax(0,1fr))]">
          <div className="flex flex-col gap-2 rounded-md bg-neutral-900 p-5 text-fg-inverse @min-[1000px]/main:row-span-2">
            <span className="text-[12.5px] text-on-dark-70">Stoa Essentials · in-house</span>
            <span className="text-[13px] text-on-dark-70">In-house total earning</span>
            <span className="font-display text-[32px] leading-none font-semibold tabular-nums">{money(w.inHouse)}</span>
            <span className="text-[12.5px] text-on-dark-70">Item sales and delivery from delivered in-house orders.</span>
            <Link href="/admin/reports/earnings" className="mt-auto inline-flex h-9 w-max items-center rounded-full bg-on-dark-10 px-4 text-[13px] font-semibold hover:bg-on-dark-20">View earnings</Link>
          </div>
          {walletStats.map(([value, label, Icon, tone]) => (
            <div key={label} className="flex items-center justify-between gap-3 rounded-md bg-surface-muted p-4">
              <span className="flex min-w-0 flex-col gap-0.5"><span className="font-display text-[20px] font-semibold tabular-nums">{money(value)}</span><span className="truncate text-[13px] text-fg-muted">{label}</span></span>
              <span className={cn("flex size-10 shrink-0 items-center justify-center rounded-full", WELL[tone])}><Icon className="size-[18px]" aria-hidden /></span>
            </div>
          ))}
        </div>
      </Card>

      <div className="grid grid-cols-1 gap-6 @min-[1000px]/main:grid-cols-[minmax(0,2fr)_minmax(0,1fr)]">
        <RangeChartCard title="Order statistics" value="money" data={d.orderValue} series={[{ key: "inHouse", label: "In-house", fill: true }, { key: "vendor", label: "Vendors", color: "var(--info-500)" }]} emptyTitle="No orders yet" emptyText="Order value appears here once customers start checking out." />
        <UserOverview users={d.users} />
      </div>
      <RangeChartCard title="Earning statistics" value="money" data={d.earnings} series={[{ key: "inHouse", label: "In-house" }, { key: "vendor", label: "Vendors", color: "var(--info-500)" }, { key: "commission", label: "Commission", color: "var(--accent-700)", dashed: true }]} emptyTitle="No earnings yet" emptyText="Earnings and commission chart here after the first delivered order." />

      <div className="grid grid-cols-1 gap-6 @min-[1000px]/main:grid-cols-2">
        <Card>
          <CardHeader icon={Users} title="Top customers" actions={<Link href="/admin/customers" className={LINK}>View all</Link>} />
          {d.topCustomers.length ? (
            <ul className="flex flex-col gap-2">{d.topCustomers.map((c) => (
              <li key={c.id} className="flex items-center gap-3 rounded-md bg-surface-muted p-3">
                <Avatar name={c.name} size={38} />
                <span className="flex min-w-0 flex-1 flex-col"><span className="truncate text-[14px] font-semibold">{c.name}</span><span className="truncate text-[12.5px] text-fg-muted">{c.email}</span></span>
                <Badge tone="brand">{c.orders} orders</Badge>
              </li>
            ))}</ul>
          ) : <EmptyState icon={Users} title="No customers have ordered yet." />}
        </Card>
        <Card>
          <CardHeader icon={Truck} title="Top delivery partners" />
          {d.partners.length ? (
            <ul className="flex flex-col gap-2">{d.partners.map((p) => (
              <li key={p.name + p.company} className="flex items-center gap-3 rounded-md bg-surface-muted p-3">
                <Avatar name={p.name} size={38} />
                <span className="flex min-w-0 flex-1 flex-col"><span className="truncate text-[14px] font-semibold">{p.name}</span><span className="truncate text-[12.5px] text-fg-muted">{p.company}</span></span>
                <span className="text-[13px] text-fg-muted tabular-nums">{p.delivered} delivered</span>
              </li>
            ))}</ul>
          ) : <EmptyState icon={Truck} title="Delivery partners appear after their first completed drop-off." />}
        </Card>
        <StoreList title="Most popular stores" stores={d.popularStores.map((s) => ({ ...s, meta: `${s.rating.toFixed(1)}★ · ${num(s.reviews)} reviews` }))} empty="No store reviews yet." />
        <StoreList title="Top selling stores" stores={d.sellingStores.map((s) => ({ ...s, meta: money(s.sales) }))} empty="Store rankings appear after the first sales." />
      </div>
      <ProductGroup title="In-house products" note="Sold by Stoa Essentials, our own store" group={d.inHouseProducts} />
      <ProductGroup title="Vendor products" note="Across all marketplace sellers" group={d.vendorProducts} />
    </>
  );
}

function StoreList({ title, stores, empty }: { title: string; stores: { slug: string; name: string; initials: string; meta: string }[]; empty: string }) {
  return (
    <Card>
      <CardHeader icon={Store} title={title} actions={<Link href="/stores" className={LINK}>View all</Link>} />
      {stores.length ? (
        <ul className="flex flex-col gap-2">{stores.map((s) => (
          <li key={s.slug}><Link href={`/stores/${s.slug}`} className="flex items-center gap-3 rounded-md bg-surface-muted p-3 hover:shadow-md">
            <Avatar name={s.name} label={s.initials} size={38} />
            <span className="flex-1 truncate text-[14px] font-semibold">{s.name}</span>
            <span className="text-[13px] text-fg-muted tabular-nums">{s.meta}</span>
          </Link></li>
        ))}</ul>
      ) : <EmptyState icon={Store} title={empty} />}
    </Card>
  );
}

function ProductGroup({ title, note, group }: { title: string; note: string; group: AdminDashboardData["vendorProducts"] }) {
  return (
    <Card>
      <CardHeader icon={Package} title={title} description={note} />
      <div className="grid grid-cols-1 gap-6 @min-[1000px]/main:grid-cols-2">
        <div className="flex flex-col gap-2">
          <h3 className="text-[14px] font-semibold">Most rated products</h3>
          {group.rated.length ? group.rated.map((p) => (
            <Link key={p.id} href={`/admin/products/${p.id}`} className="flex items-center gap-3 rounded-md bg-surface-muted p-3 hover:shadow-md">
              <ProductImage label="product shot" ratio="1/1" className="size-11 shrink-0 rounded-sm" />
              <span className="flex min-w-0 flex-1 flex-col"><span className="truncate text-[14px] font-semibold">{p.name}</span><span className="inline-flex items-center gap-1 truncate text-[12.5px] text-fg-muted"><Store className="size-3.5" aria-hidden />{p.seller}</span></span>
              <span className="flex flex-col items-end"><span className="inline-flex items-center gap-1 text-[14px] font-semibold tabular-nums"><Star className="size-3.5 fill-current text-accent-500" aria-hidden />{p.rating.toFixed(1)}</span><span className="text-[12px] text-fg-subtle tabular-nums">{num(p.reviews)} reviews</span></span>
            </Link>
          )) : <p className="text-small text-fg-muted">No reviews yet.</p>}
        </div>
        <div className="flex flex-col gap-2">
          <h3 className="text-[14px] font-semibold">Top selling products</h3>
          {group.selling.length ? group.selling.map((p, i) => (
            <Link key={p.id} href={`/admin/products/${p.id}`} className="flex items-center gap-3 rounded-md bg-surface-muted p-3 hover:shadow-md">
              <span className="w-6 text-center font-display font-semibold text-fg-subtle tabular-nums">#{i + 1}</span>
              <span className="flex min-w-0 flex-1 flex-col"><span className="truncate text-[14px] font-semibold">{p.name}</span><span className="inline-flex items-center gap-1 truncate text-[12.5px] text-fg-muted"><Store className="size-3.5" aria-hidden />{p.seller}</span></span>
              <span className="flex flex-col items-end gap-1"><span className="text-[13px] font-semibold tabular-nums">{money(p.revenue)}</span><Badge tone="brand"><ShoppingCart aria-hidden />{num(p.sold)}</Badge></span>
            </Link>
          )) : <p className="text-small text-fg-muted">No sales yet.</p>}
        </div>
      </div>
    </Card>
  );
}
