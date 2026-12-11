import { Suspense } from "react";
import { ArrowLeftRight, Receipt, Wallet } from "lucide-react";
import { FilterPanel } from "@/components/data/FilterPanel";
import { StatCard } from "@/components/data/StatCard";
import { TableSkeleton } from "@/components/data/TableSkeleton";
import { requireApprovedVendor } from "@/features/auth/session";
import { getStore } from "@/features/catalog/api";
import { listSubOrders } from "@/features/orders/api";
import { getExpenseReport, getOrderReport } from "@/features/reports/api";
import { DonutCard, ReportChartCard } from "@/features/reports/components/ReportCharts";
import { ReportHeader } from "@/features/reports/components/ReportHeader";
import { ExpenseTable, OrderReportTable } from "@/features/reports/components/ReportTables";
import { parseTxStatus, PERIOD_FIELD, str, TX_STATUS_FIELD } from "@/features/reports/filters";
import { parsePeriod, rangeText } from "@/features/reports/periods";
import type { ExpenseRow } from "@/features/reports/types";
import { money } from "@/lib/format";

export const metadata = { title: "Transaction report · Seller hub" };

const BASE = "/vendor/reports/transactions";
const TABS = [{ label: "Order transactions", href: BASE, icon: Receipt }, { label: "Expense transactions", href: `${BASE}?tab=expense`, icon: Wallet }];
const EXPENSE_TYPES: ExpenseRow["type"][] = ["Coupon discount", "Free delivery"];

export default function VendorTransactionReportPage({ searchParams }: PageProps<"/vendor/reports/transactions">) {
  return (
    <Suspense fallback={<TableSkeleton withFilters />}>
      <Report searchParams={searchParams} />
    </Suspense>
  );
}

async function Report({ searchParams }: { searchParams: PageProps<"/vendor/reports/transactions">["searchParams"] }) {
  const [viewer, sp] = await Promise.all([requireApprovedVendor(), searchParams]);
  const period = parsePeriod(str(sp, "period"));
  const isExp = str(sp, "tab") === "expense";
  const store = await getStore(viewer.storeId);
  const header = (range: string) => <ReportHeader icon={ArrowLeftRight} title="Transaction report" description="Payments, payouts and coupon costs for your store only." storeName={store?.name} tabs={TABS} active={isExp ? TABS[1].href : BASE} range={range} />;

  if (isExp) {
    const type = EXPENSE_TYPES.find((t) => t === str(sp, "type")) ?? "all";
    const r = await getExpenseReport({ storeId: viewer.storeId, period, type });
    return (
      <>
        {header(rangeText(r.range))}
        <FilterPanel fields={[PERIOD_FIELD, { key: "type", label: "Expense type", type: "select", allValue: "all", options: [{ value: "all", label: "All types" }, ...EXPENSE_TYPES.map((t) => ({ value: t, label: t }))] }]} />
        <StatCard icon={Wallet} label="Total expenses" value={money(r.total)} tone="accent" hint="Coupon discounts and free delivery you covered" />
        <ReportChartCard title="Expense statistics" kind="bar" value="money" labels={r.chart.labels} series={[{ label: "Coupon discounts", data: r.chart.data.coupon, color: "var(--accent-700)" }, { label: "Free delivery", data: r.chart.data.delivery, color: "var(--accent-500)" }]} emptyText="No expenses in this period" />
        <ExpenseTable rows={r.rows} exportName={`expense-transactions-${period}`} />
      </>
    );
  }

  const status = parseTxStatus(str(sp, "status"));
  const customer = str(sp, "customer");
  const [r, all] = await Promise.all([getOrderReport({ storeId: viewer.storeId, period, status, customer }), listSubOrders({ storeId: viewer.storeId })]);
  const customers = [...new Set(all.map((x) => x.customerName))].sort();
  return (
    <>
      {header(rangeText(r.range))}
      <FilterPanel fields={[PERIOD_FIELD, TX_STATUS_FIELD, { key: "customer", label: "Customer", type: "select", allValue: "", options: [{ value: "", label: "All customers" }, ...customers.map((c) => ({ value: c, label: c }))] }]} />
      <div className="grid grid-cols-1 gap-4 @min-[640px]/main:grid-cols-3">
        <StatCard icon={Receipt} label="Your earnings" value={money(r.totals.earnings)} tone="success" />
        <StatCard icon={ArrowLeftRight} label="Stoa commission" value={money(r.totals.commission)} tone="accent" />
        <StatCard icon={Wallet} label="Tax collected" value={money(r.totals.tax)} tone="neutral" hint="Remitted by Stoa" />
      </div>
      <div className="grid grid-cols-1 gap-6 @min-[1000px]/main:grid-cols-[minmax(0,2fr)_minmax(0,1fr)]">
        <ReportChartCard title="Earnings statistics" kind="line" value="money" labels={r.chart.labels} series={[{ label: "Your earnings", data: r.chart.data.earnings, fill: true }, { label: "Stoa commission", data: r.chart.data.commission, dashed: true }]} />
        <DonutCard title="Payment statistics" slices={r.payments} value="money" centerLabel="Completed payments" footnote="stripe" emptyText="No payments in this period" />
      </div>
      <OrderReportTable rows={r.rows} mode="transactions" orderHref="/vendor/orders" exportName={`order-transactions-${period}`} />
    </>
  );
}
