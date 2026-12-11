"use client";

import { useState } from "react";
import { Ban, ChartPie, CircleCheck, CircleX, Clock, Package, PackageCheck, Truck, Undo2, type LucideIcon } from "lucide-react";
import { StatTile } from "@/components/data/StatCard";
import { Card, CardHeader } from "@/components/ui/Card";
import { Select } from "@/components/ui/Field";
import type { SubOrderStatus } from "@/features/orders/types";
import type { Tone } from "@/lib/status";
import { slugify } from "@/lib/utils";
import { DASHBOARD_PERIODS, type DashboardPeriod } from "../periods";

const TILES: [SubOrderStatus, LucideIcon, Tone][] = [
  ["Pending", Clock, "warning"], ["Confirmed", CircleCheck, "info"], ["Packaging", Package, "accent"], ["Out for delivery", Truck, "brand"],
  ["Delivered", PackageCheck, "success"], ["Canceled", Ban, "error"], ["Returned", Undo2, "neutral"], ["Failed to deliver", CircleX, "error"],
];

export interface StatusTilesProps {
  counts: Record<DashboardPeriod, Record<SubOrderStatus, number>>;
  ordersHref: string;
}

/** "Business analytics": order counts per status for the chosen period. */
export function StatusTiles({ counts, ordersHref }: StatusTilesProps) {
  const [period, setPeriod] = useState<DashboardPeriod>("overall");
  return (
    <Card>
      <CardHeader
        icon={ChartPie}
        title="Business analytics"
        actions={
          <Select compact aria-label="Statistics period" value={period} onChange={(e) => setPeriod(e.target.value as DashboardPeriod)} wrapperClassName="w-[190px]">
            {DASHBOARD_PERIODS.map((p) => <option key={p.value} value={p.value}>{p.label}</option>)}
          </Select>
        }
      />
      <div className="grid grid-cols-2 gap-3 @min-[1000px]/main:grid-cols-4">
        {TILES.map(([status, icon, tone]) => (
          <StatTile key={status} icon={icon} tone={tone} label={status} value={counts[period][status]} href={`${ordersHref}?status=${slugify(status)}`} />
        ))}
      </div>
    </Card>
  );
}
