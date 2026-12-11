"use client";

import { useState } from "react";
import { ChartLine, TrendingUp } from "lucide-react";
import { LineChart } from "@/components/charts/LineChart";
import { EmptyState } from "@/components/data/EmptyState";
import { Tabs } from "@/components/data/Tabs";
import { Card, CardHeader } from "@/components/ui/Card";
import { compactMoney, money } from "@/lib/format";
import { EARNING_RANGES, type EarningRange } from "../periods";
import type { Series } from "../types";

/** Income vs commission given, by range (year/month/week). */
export function EarningsCard({ earnings }: { earnings: Record<EarningRange, Series> }) {
  const [range, setRange] = useState<EarningRange>("year");
  const s = earnings[range];
  const income = s.data.income.reduce((a, b) => a + b, 0);
  const comm = s.data.commission.reduce((a, b) => a + b, 0);
  return (
    <Card>
      <CardHeader icon={TrendingUp} title="Earning statistics" actions={<Tabs size="sm" label="Earnings range" options={EARNING_RANGES.map((r) => ({ value: r.value, label: r.label }))} value={range} onChange={setRange} />} />
      <dl className="mb-4 flex flex-wrap gap-x-8 gap-y-3">
        <div><dt className="text-[12.5px] text-fg-muted">Income</dt><dd className="font-display text-[22px] font-semibold tabular-nums">{money(income)}</dd></div>
        <div><dt className="text-[12.5px] text-fg-muted">Commission given</dt><dd className="font-display text-[22px] font-semibold tabular-nums">{money(comm)}</dd></div>
        <div><dt className="text-[12.5px] text-fg-muted">Net earnings</dt><dd className="font-display text-[22px] font-semibold text-primary tabular-nums">{money(income - comm)}</dd></div>
      </dl>
      {income === 0 ? (
        <EmptyState icon={ChartLine} title="No earnings yet" description="Income and commission will chart here after your first paid order in this range." />
      ) : (
        <LineChart
          ariaLabel="Income and commission chart"
          labels={s.labels}
          series={[{ label: "Income", data: s.data.income, fill: true }, { label: "Commission given", data: s.data.commission, dashed: true }]}
          format={money}
          axisFormat={compactMoney}
        />
      )}
    </Card>
  );
}
