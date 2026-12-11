"use client";

import Link from "next/link";
import { useRouter } from "next/navigation";
import { useState } from "react";
import { CircleAlert, PackageSearch } from "lucide-react";
import { Button } from "@/components/ui/Button";

export interface TrackLookupProps {
  recent: { number: number; label: string }[];
  initial?: string;
}

/** Order / sub-order ID lookup → /account/orders/[id]/track?pkg=… (ownership is checked on the server). */
export function TrackLookup({ recent, initial = "" }: TrackLookupProps) {
  const router = useRouter();
  const [q, setQ] = useState(initial);
  const [err, setErr] = useState("");
  const go = () => {
    const m = q.trim().replace(/^#/, "").match(/^(\d{5,7})(?:-(\d{1,2}))?$/);
    if (!m) { setErr("Enter an order ID like #100142, or a sub-order like #100196-2."); return; }
    setErr("");
    router.push(`/account/orders/${m[1]}/track${m[2] ? `?pkg=${m[1]}-${m[2]}` : ""}`);
  };
  return (
    <section aria-label="Find an order" className="flex flex-col gap-3 rounded-xl bg-surface p-5 shadow-xs sm:p-6">
      <form onSubmit={(e) => { e.preventDefault(); go(); }} className="flex flex-col gap-2">
        <label htmlFor="track-q" className="text-[14px] font-semibold">Order or sub-order ID</label>
        <div className="flex gap-2">
          <span className="flex h-12 flex-1 items-center gap-2.5 rounded-[var(--radius-sm)] bg-surface px-3.5 ring-field focus-within:ring-field-focus">
            <PackageSearch className="size-[18px] text-fg-subtle" aria-hidden />
            <input id="track-q" value={q} onChange={(e) => setQ(e.target.value)} placeholder="e.g. #100142 or #100196-2" aria-invalid={Boolean(err) || undefined} aria-describedby={err ? "track-q-error" : "track-q-hint"} className="h-full min-w-0 flex-1 bg-transparent text-[15px] outline-none" />
          </span>
          <Button type="submit" size="lg">Track</Button>
        </div>
        {err ? <span id="track-q-error" role="alert" className="flex items-center gap-1.5 text-[12.5px] text-error-700"><CircleAlert className="size-3.5" aria-hidden />{err}</span> : <span id="track-q-hint" className="text-[12.5px] text-fg-subtle">Each seller ships separately, so a sub-order (e.g. #100196-2) tracks one package.</span>}
      </form>
      {recent.length > 0 && (
        <div className="flex flex-wrap items-center gap-2">
          <span className="text-[12.5px] font-semibold text-fg-muted">Recent orders</span>
          {recent.map((r) => (
            <Link key={r.number} href={`/account/orders/${r.number}/track`} className="flex h-8 items-center gap-1.5 rounded-full bg-surface-sunken px-3 text-[13px] font-semibold tabular-nums hover:bg-surface-muted">#{r.number}<span className="font-normal text-fg-muted">{r.label}</span></Link>
          ))}
        </div>
      )}
    </section>
  );
}
