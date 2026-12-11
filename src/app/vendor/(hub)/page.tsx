import { Suspense } from "react";
import Link from "next/link";
import { ArrowDownToLine, Banknote, Bike, CreditCard, Hourglass, Landmark, Package, PackagePlus, Percent, ShieldCheck, ShoppingCart, Star, Store, Trophy, Truck, Wallet, type LucideIcon } from "lucide-react";
import { EmptyState } from "@/components/data/EmptyState";
import { PageHeader } from "@/components/data/PageHeader";
import { PageSkeleton } from "@/components/data/TableSkeleton";
import { ProductImage } from "@/components/commerce/ProductImage";
import { Avatar } from "@/components/ui/Avatar";
import { Badge } from "@/components/ui/Badge";
import { ButtonLink } from "@/components/ui/Button";
import { Card, CardHeader } from "@/components/ui/Card";
import { requireApprovedVendor } from "@/features/auth/session";
import { getStore } from "@/features/catalog/api";
import { getVendorDashboard } from "@/features/reports/api";
import { EarningsCard } from "@/features/reports/components/EarningsCard";
import { StatusTiles } from "@/features/reports/components/StatusTiles";
import { money, num } from "@/lib/format";
import type { Tone } from "@/lib/status";
import { cn } from "@/lib/utils";

export const metadata = { title: "Dashboard · Seller hub" };

export default function VendorDashboardPage() {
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

async function Dashboard() {
  const viewer = await requireApprovedVendor();
  const [store, data] = await Promise.all([getStore(viewer.storeId), getVendorDashboard(viewer.storeId)]);
  const storeName = store?.name ?? "your store";
  const w = data.wallet;
  const walletStats: [number, string, LucideIcon, Tone][] = [
    [w.pendingWithdraw, "Pending withdraw", Hourglass, "warning"], [w.commission, "Total commission", Percent, "accent"],
    [w.withdrawn, "Already withdrawn", ArrowDownToLine, "brand"], [w.deliveryCharges, "Delivery charges earned", Truck, "info"],
    [w.tax, "Total tax collected", Landmark, "neutral"], [w.gross, "Gross sales via Stripe", CreditCard, "success"],
  ];
  const hasProducts = data.selling.length > 0 || data.rated.length > 0;

  return (
    <>
      <PageHeader
        title={`Welcome back, ${viewer.firstName}`}
        description={`Monitor ${storeName}’s orders, payouts and best sellers. Only your store’s data appears here.`}
        actions={<ButtonLink href="/vendor/products" variant="secondary"><Package className="size-4" aria-hidden />Products</ButtonLink>}
      />

      <StatusTiles counts={data.statusCounts} ordersHref="/vendor/orders" />

      <Card>
        <CardHeader icon={Wallet} title="Vendor wallet" actions={<span className="inline-flex items-center gap-1.5 text-[13px] font-medium text-fg-muted"><ShieldCheck className="size-4 text-primary" aria-hidden />Payouts via Stripe Connect</span>} />
        <div className="grid grid-cols-1 gap-3 @min-[640px]/main:grid-cols-2 @min-[1000px]/main:grid-cols-[minmax(0,1.15fr)_minmax(0,1fr)_minmax(0,1fr)]">
          <div className="flex flex-col gap-4 rounded-md bg-neutral-900 p-5 text-fg-inverse @min-[1000px]/main:row-span-2">
            <div className="flex items-center justify-between">
              <span className="flex size-10 items-center justify-center rounded-full bg-on-dark-10"><Banknote className="size-5" aria-hidden /></span>
              <Badge tone={w.withdrawable > 0 ? "success" : "neutral"}>{w.withdrawable > 0 ? "Ready to withdraw" : "Nothing to withdraw"}</Badge>
            </div>
            <div className="flex flex-col gap-1">
              <span className="text-[13px] text-on-dark-70">Withdrawable balance</span>
              <span className="font-display text-[32px] leading-none font-semibold tabular-nums">{money(w.withdrawable)}</span>
              <span className="text-[12.5px] text-on-dark-70">Earnings from delivered orders, minus payouts made or requested.</span>
            </div>
            <div className="mt-auto flex flex-col gap-1.5">
              <button type="button" disabled className="inline-flex h-10 w-max items-center gap-2 rounded-full bg-primary px-4 text-[14px] font-semibold text-primary-fg disabled:opacity-50">
                <ArrowDownToLine className="size-4" aria-hidden />Withdraw
              </button>
              <span className="text-[12px] text-on-dark-70">Withdrawals need Stripe Connect, which isn’t set up for this marketplace yet.</span>
            </div>
          </div>
          {walletStats.map(([value, label, Icon, tone]) => (
            <div key={label} className="flex items-center justify-between gap-3 rounded-md bg-surface-muted p-4">
              <span className="flex min-w-0 flex-col gap-0.5">
                <span className="font-display text-[20px] font-semibold tabular-nums">{money(value)}</span>
                <span className="truncate text-[13px] text-fg-muted">{label}</span>
              </span>
              <span className={cn("flex size-10 shrink-0 items-center justify-center rounded-full", WELL[tone])}><Icon className="size-[18px]" aria-hidden /></span>
            </div>
          ))}
        </div>
      </Card>

      <EarningsCard earnings={data.earnings} />

      <div className="grid grid-cols-1 gap-6 @min-[1000px]/main:grid-cols-2">
        <Card>
          <CardHeader icon={Star} title="Most rated products" actions={<Link href="/vendor/reviews" className="text-[13.5px] font-semibold text-primary hover:underline">View all</Link>} />
          {data.rated.length ? (
            <ol className="flex flex-col">
              {data.rated.map((p, i) => (
                <li key={p.id}>
                  <Link href={`/product/${p.id}`} className="flex items-center gap-3 rounded-md px-2 py-2.5 hover:bg-surface-muted">
                    <span className="w-5 text-center font-display text-[15px] font-semibold text-fg-subtle tabular-nums">{i + 1}</span>
                    <ProductImage label="product shot" ratio="1/1" className="size-11 shrink-0 rounded-sm" />
                    <span className="flex min-w-0 flex-1 flex-col">
                      <span className="truncate text-[14px] font-semibold">{p.name}</span>
                      <span className="flex items-center gap-1 truncate text-[12.5px] text-fg-muted"><Store className="size-3.5 shrink-0" aria-hidden />{storeName} · {p.kind}</span>
                    </span>
                    <span className="flex shrink-0 flex-col items-end">
                      <span className="inline-flex items-center gap-1 text-[14px] font-semibold tabular-nums"><Star className="size-3.5 fill-current text-accent-500" aria-hidden />{p.rating.toFixed(1)}</span>
                      <span className="text-[12px] text-fg-subtle tabular-nums">{num(p.reviews)} reviews</span>
                    </span>
                  </Link>
                </li>
              ))}
            </ol>
          ) : (
            <EmptyState icon={Star} title="No reviews yet" description="Buyers can review products after delivery. Your top-rated items show up here." />
          )}
        </Card>
        <Card>
          <CardHeader icon={Trophy} title="Top selling products" actions={<Link href="/vendor/reports/products" className="text-[13.5px] font-semibold text-primary hover:underline">View all</Link>} />
          {data.selling.length ? (
            <ol className="grid grid-cols-1 gap-3 @min-[640px]/main:grid-cols-2">
              {data.selling.map((p, i) => (
                <li key={p.id}>
                  <Link href={`/product/${p.id}`} className="flex items-center gap-3 rounded-md bg-surface-muted p-3 hover:shadow-md">
                    <span className="relative shrink-0">
                      <ProductImage label="product shot" ratio="1/1" className="size-14 rounded-sm" />
                      <span className="absolute -top-1.5 -left-1.5 rounded-full bg-neutral-900 px-1.5 text-[11px] font-semibold text-fg-inverse tabular-nums">#{i + 1}</span>
                    </span>
                    <span className="flex min-w-0 flex-1 flex-col gap-1">
                      <span className="truncate text-[14px] font-semibold">{p.name}</span>
                      <span className="flex items-center gap-1 text-[12.5px] text-fg-muted"><Store className="size-3.5" aria-hidden />{storeName}</span>
                      <span className="flex items-center justify-between gap-2">
                        <span className="text-[12.5px] text-fg-muted">Total sold <b className="text-fg tabular-nums">{money(p.revenue)}</b></span>
                        <Badge tone="brand"><ShoppingCart aria-hidden />{num(p.sold)}</Badge>
                      </span>
                    </span>
                  </Link>
                </li>
              ))}
            </ol>
          ) : (
            <EmptyState icon={PackagePlus} title="No sales yet" description="List your first product — best sellers rank here once orders come in." action={<ButtonLink href="/vendor/products/new" size="sm">Add product</ButtonLink>} />
          )}
        </Card>
      </div>

      <Card>
        <CardHeader icon={Truck} title="Top delivery partners" />
        {hasProducts && data.partners.length ? (
          <ul className="grid grid-cols-1 gap-3 @min-[640px]/main:grid-cols-2 @min-[1000px]/main:grid-cols-4">
            {data.partners.map((d) => (
              <li key={d.name + d.company} className="flex items-center gap-3 rounded-md bg-surface-muted p-4">
                <Avatar name={d.name} size={44} />
                <span className="flex min-w-0 flex-col">
                  <span className="truncate text-[14px] font-semibold">{d.name}</span>
                  <span className="truncate text-[12.5px] text-fg-muted">{d.company}</span>
                  <span className="text-[12.5px] text-fg-muted tabular-nums">{d.delivered} delivered</span>
                </span>
              </li>
            ))}
          </ul>
        ) : (
          <p className="flex items-center gap-2 rounded-md bg-surface-muted p-4 text-small text-fg-muted"><Bike className="size-4" aria-hidden />Delivery partners appear here once they complete orders for your store.</p>
        )}
      </Card>
    </>
  );
}
