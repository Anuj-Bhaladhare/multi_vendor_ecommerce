"use client";

import { useEffect, useState } from "react";
import { cn } from "@/lib/utils";

function msToMidnight(now: number) {
  const d = new Date(now);
  d.setHours(24, 0, 0, 0);
  return d.getTime() - now;
}

/** Live countdown to local midnight ("Prices return at midnight"). */
export function Countdown({ tone = "light", label }: { tone?: "light" | "dark"; label: string }) {
  const [left, setLeft] = useState<number | null>(null);
  useEffect(() => {
    const tick = () => setLeft(msToMidnight(Date.now()));
    tick();
    const t = window.setInterval(tick, 1000);
    return () => window.clearInterval(t);
  }, []);
  const s = left == null ? null : Math.max(0, Math.floor(left / 1000));
  const parts: [string, number | null][] = [["Hrs", s == null ? null : Math.floor(s / 3600)], ["Min", s == null ? null : Math.floor((s % 3600) / 60)], ["Sec", s == null ? null : s % 60]];
  return (
    <div role="timer" aria-label={label} className="grid grid-cols-3 gap-2">
      {parts.map(([l, v]) => (
        <div key={l} className={cn("flex flex-col items-center gap-1 rounded-sm pt-3 pb-2.5", tone === "dark" ? "bg-on-dark-10" : "bg-surface-sunken")}>
          <span className={cn("font-display leading-none font-semibold tracking-[-0.02em] tabular-nums", tone === "dark" ? "text-[30px]" : "text-[24px]")}>{v == null ? "--" : String(v).padStart(2, "0")}</span>
          <span className="text-[10.5px] font-semibold tracking-[0.1em] uppercase opacity-65">{l}</span>
        </div>
      ))}
    </div>
  );
}
