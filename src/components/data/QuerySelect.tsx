"use client";

import type { ReactNode } from "react";
import { Select } from "@/components/ui/Field";
import { useQueryState } from "@/lib/use-query-state";

export interface QuerySelectProps {
  param: string;
  label: string;
  options: readonly (readonly [string, string])[];
  /** Rendered icon element, e.g. `<ListFilter />` (sized and hidden from AT here). */
  icon?: ReactNode;
  /** Value that removes the param from the URL. */
  defaultValue?: string;
}

/** Pill select bound to a URL search param (list state lives in the URL). */
export function QuerySelect({ param, label, options, icon, defaultValue = options[0]?.[0] ?? "" }: QuerySelectProps) {
  const { get, set } = useQueryState();
  return (
    <label className="flex items-center gap-2 rounded-full bg-surface pl-3.5 shadow-xs">
      {icon && <span className="text-fg-subtle [&>svg]:size-4" aria-hidden>{icon}</span>}
      <span className="text-[13px] text-fg-muted">{label}</span>
      <Select compact value={get(param, defaultValue)} onChange={(e) => set({ [param]: e.target.value === defaultValue ? null : e.target.value })} className="bg-transparent pl-1" aria-label={label}>
        {options.map(([v, l]) => <option key={v} value={v}>{l}</option>)}
      </Select>
    </label>
  );
}
