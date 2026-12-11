"use client";

import { Users } from "lucide-react";
import { DonutChart } from "@/components/charts/DonutChart";
import { Card, CardHeader } from "@/components/ui/Card";
import { num } from "@/lib/format";

export function UserOverview({ users }: { users: { label: string; value: number }[] }) {
  return (
    <Card>
      <CardHeader icon={Users} title="User overview" />
      <DonutChart slices={users} format={num} centerLabel="Total users" ariaLabel="Users by type" className="sm:flex-col" />
    </Card>
  );
}
