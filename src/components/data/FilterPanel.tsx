"use client";

import { useState } from "react";
import { SlidersHorizontal } from "lucide-react";
import { Input, Select } from "@/components/ui/Field";
import { useQueryState } from "@/lib/use-query-state";
import { cn } from "@/lib/utils";

export interface FilterField {
  key: string;
  label: string;
  type: "select" | "date";
  options?: { value: string; label: string }[];
  /** Value meaning "no filter". */
  allValue?: string;
}

export interface FilterPanelProps {
  fields: FilterField[];
  title?: string;
  className?: string;
}

/** "Filter data" card: edits stay as a draft until Apply; Reset clears draft and applied. */
export function FilterPanel({ fields, title = "Filter data", className }: FilterPanelProps) {
  const { get, set } = useQueryState();
  const applied = Object.fromEntries(fields.map((f) => [f.key, get(f.key, f.allValue ?? "")]));
  const [draft, setDraft] = useState<Record<string, string>>(applied);
  const [syncedFrom, setSyncedFrom] = useState(JSON.stringify(applied));
  const appliedKey = JSON.stringify(applied);
  if (appliedKey !== syncedFrom) {
    setSyncedFrom(appliedKey);
    setDraft(applied);
  }
  const dirty = fields.some((f) => (draft[f.key] ?? "") !== (applied[f.key] ?? ""));

  const apply = () => set(Object.fromEntries(fields.map((f) => [f.key, draft[f.key] === (f.allValue ?? "") ? null : draft[f.key]])));
  const reset = () => {
    setDraft(Object.fromEntries(fields.map((f) => [f.key, f.allValue ?? ""])));
    set(Object.fromEntries(fields.map((f) => [f.key, null])));
  };

  return (
    <section aria-label={title} className={cn("rounded-lg bg-surface p-4 shadow-sm sm:p-6", className)}>
      <div className="mb-4 flex flex-wrap items-center gap-3">
        <span className="flex size-9 items-center justify-center rounded-full bg-primary-subtle text-primary"><SlidersHorizontal className="size-4" aria-hidden /></span>
        <h2 className="text-h4">{title}</h2>
        {dirty && <span className="text-[12.5px] font-medium text-warning-700">· Unapplied changes</span>}
      </div>
      <form
        className={cn("grid grid-cols-1 items-end gap-4 sm:grid-cols-2", fields.length >= 3 ? "xl:grid-cols-[repeat(3,minmax(0,1fr))_200px]" : "xl:grid-cols-[repeat(2,minmax(0,1fr))_200px]")}
        onSubmit={(e) => {
          e.preventDefault();
          apply();
        }}
      >
        {fields.map((f) => (
          <label key={f.key} className="flex min-w-0 flex-col gap-2">
            <span className="text-[13px] font-semibold">{f.label}</span>
            {f.type === "select" ? (
              <Select value={draft[f.key] ?? ""} onChange={(e) => setDraft((d) => ({ ...d, [f.key]: e.target.value }))} className="h-11">
                {f.options!.map((o) => (
                  <option key={o.value} value={o.value}>{o.label}</option>
                ))}
              </Select>
            ) : (
              <Input type="date" value={draft[f.key] ?? ""} onChange={(e) => setDraft((d) => ({ ...d, [f.key]: e.target.value }))} className="h-11" />
            )}
          </label>
        ))}
        <div className="flex gap-2 sm:col-span-2 xl:col-span-1">
          <button type="button" onClick={reset} className="h-11 flex-1 rounded-full bg-surface-sunken px-4 text-[14px] font-semibold hover:bg-neutral-150">Reset</button>
          <button type="submit" className="h-11 flex-1 rounded-full bg-primary px-4 text-[14px] font-semibold text-primary-fg hover:bg-primary-hover">Apply</button>
        </div>
      </form>
    </section>
  );
}
