"use client";

import Link from "next/link";
import { useMemo, useState, type ReactNode } from "react";
import { ArrowDown, ArrowUp, ArrowUpDown, Download, SearchX } from "lucide-react";
import type { LucideIcon } from "lucide-react";
import { SearchInput } from "@/components/ui/Field";
import { exportCsv, type CsvRow } from "@/lib/csv";
import { useQueryState } from "@/lib/use-query-state";
import { cn } from "@/lib/utils";
import { EmptyState } from "./EmptyState";
import { Pagination } from "./Pagination";

export interface Column<T> {
  key: string;
  header: string;
  cell: (row: T) => ReactNode;
  sortValue?: (row: T) => string | number;
  align?: "left" | "right" | "center";
  /** Tailwind min-width class for the column, e.g. "min-w-[260px]". */
  className?: string;
  /** Label in the mobile card; false hides it there. */
  mobile?: string | false;
  csv?: (row: T) => string | number;
  srOnlyHeader?: boolean;
}

export interface DataTableProps<T> {
  rows: T[];
  columns: Column<T>[];
  getRowId: (row: T) => string;
  noun: string;
  title?: string;
  icon?: LucideIcon;
  searchPlaceholder?: string;
  searchText?: (row: T) => string;
  defaultSort?: { key: string; dir: "asc" | "desc" };
  pageSize?: number;
  exportName?: string;
  /** Mobile card heading. */
  mobileTitle: (row: T) => ReactNode;
  mobileSubtitle?: (row: T) => ReactNode;
  mobileBadge?: (row: T) => ReactNode;
  mobileActions?: (row: T) => ReactNode;
  rowHref?: (row: T) => string;
  toolbar?: ReactNode;
  /** Content between the toolbar and the table (e.g. an expandable filter row). */
  header?: ReactNode;
  emptyIcon?: LucideIcon;
  emptyTitle?: string;
  emptyDescription?: string;
  emptyAction?: ReactNode;
  /** Prefix for URL params when a page has several tables. */
  paramPrefix?: string;
  selectable?: boolean;
  bulkActions?: (ids: string[], clear: () => void) => ReactNode;
  className?: string;
  bare?: boolean;
}

export function DataTable<T>(props: DataTableProps<T>) {
  const {
    rows, columns, getRowId, noun, title, icon: Icon, searchPlaceholder, searchText, defaultSort, pageSize = 10, exportName,
    mobileTitle, mobileSubtitle, mobileBadge, mobileActions, rowHref, toolbar, header, emptyIcon = SearchX, emptyTitle, emptyDescription, emptyAction,
    paramPrefix = "", selectable, bulkActions, className, bare,
  } = props;
  const { get, set } = useQueryState();
  const p = (k: string) => `${paramPrefix}${k}`;
  const q = get(p("q"));
  const [sortKey, sortDir] = (get(p("sort")) || (defaultSort ? `${defaultSort.key}:${defaultSort.dir}` : "")).split(":") as [string, "asc" | "desc" | undefined];
  const page = Math.max(1, Number(get(p("page"), "1")) || 1);
  const [selected, setSelected] = useState<string[]>([]);

  const filtered = useMemo(() => {
    const t = q.trim().toLowerCase();
    let list = t && searchText ? rows.filter((r) => searchText(r).toLowerCase().includes(t)) : rows;
    const col = columns.find((c) => c.key === sortKey);
    if (col?.sortValue) {
      const sv = col.sortValue;
      list = [...list].sort((a, b) => {
        const x = sv(a), y = sv(b);
        const r = typeof x === "number" && typeof y === "number" ? x - y : String(x).localeCompare(String(y));
        return sortDir === "desc" ? -r : r;
      });
    }
    return list;
  }, [rows, q, searchText, columns, sortKey, sortDir]);

  const pages = Math.max(1, Math.ceil(filtered.length / pageSize));
  const cur = Math.min(page, pages);
  const visible = filtered.slice((cur - 1) * pageSize, cur * pageSize);
  const allVisibleSelected = visible.length > 0 && visible.every((r) => selected.includes(getRowId(r)));

  const toggleSort = (key: string) => {
    const next = sortKey !== key ? "asc" : sortDir === "asc" ? "desc" : "asc";
    set({ [p("sort")]: `${key}:${next}` });
  };

  const doExport = () => {
    const data: CsvRow[] = filtered.map((r) => Object.fromEntries(columns.filter((c) => c.csv).map((c) => [c.header, c.csv!(r)])));
    exportCsv(exportName ?? noun, data);
  };

  const hasToolbar = title || searchText || exportName || toolbar;

  const body = (
    <div className="@container min-w-0">
      {hasToolbar && (
        <div className="mb-4 flex flex-wrap items-center gap-3">
          {title && (
            <div className="flex min-w-0 flex-1 items-center gap-3">
              {Icon && <span className="flex size-9 shrink-0 items-center justify-center rounded-full bg-primary-subtle text-primary"><Icon className="size-[17px]" aria-hidden /></span>}
              <h2 className="truncate text-h4">{title}</h2>
              <span className="inline-flex h-6 items-center rounded-full bg-surface-sunken px-2.5 text-[12px] font-semibold tabular-nums text-neutral-700">{filtered.length}</span>
            </div>
          )}
          <div className={cn("flex flex-wrap items-center gap-2", !title && "flex-1")}>
            {searchText && (
              <SearchInput
                aria-label={`Search ${noun}`}
                placeholder={searchPlaceholder ?? `Search ${noun}`}
                defaultValue={q}
                key={q}
                onKeyDown={(e) => {
                  if (e.key === "Enter") set({ [p("q")]: (e.target as HTMLInputElement).value });
                }}
                onBlur={(e) => e.target.value !== q && set({ [p("q")]: e.target.value })}
                onChange={(e) => {
                  if (e.target.value === "") set({ [p("q")]: null });
                }}
                wrapperClassName="w-full sm:w-[260px]"
              />
            )}
            {toolbar}
            {exportName && (
              <button type="button" onClick={doExport} disabled={!filtered.length} className="inline-flex h-10 items-center gap-2 rounded-full bg-surface-sunken px-4 text-[14px] font-semibold hover:bg-neutral-150 disabled:opacity-40">
                <Download className="size-4" aria-hidden />Export
              </button>
            )}
          </div>
        </div>
      )}

      {header}

      {selectable && selected.length > 0 && bulkActions && (
        <div className="mb-3 flex flex-wrap items-center gap-3 rounded-md bg-primary-subtle px-4 py-2.5 text-[14px]">
          <span className="font-semibold text-primary">{selected.length} selected</span>
          {bulkActions(selected, () => setSelected([]))}
          <button type="button" onClick={() => setSelected([])} className="ml-auto text-[13px] font-semibold text-fg-muted hover:text-fg">Clear</button>
        </div>
      )}

      {filtered.length === 0 ? (
        <EmptyState
          icon={emptyIcon}
          title={q ? `No ${noun} match “${q}”` : (emptyTitle ?? `No ${noun} yet`)}
          description={q ? "Try a different search term or clear the search." : emptyDescription}
          action={q ? <button type="button" onClick={() => set({ [p("q")]: null })} className="h-10 rounded-full bg-primary-subtle px-4 text-[14px] font-semibold text-primary hover:bg-brand-100">Clear search</button> : emptyAction}
        />
      ) : (
        <>
          {/* Table ≥ 640px */}
          <div className="-mx-4 hidden overflow-x-auto sm:-mx-6 @min-[600px]:block">
            <table className="w-full min-w-[720px] border-separate border-spacing-0 text-[14px]">
              <thead>
                <tr className="bg-surface-muted">
                  {selectable && (
                    <th scope="col" className="w-11 py-3 pl-4 shadow-[inset_0_1px_0_var(--border),inset_0_-1px_0_var(--border)] sm:pl-6">
                      <input type="checkbox" aria-label="Select all on this page" checked={allVisibleSelected} onChange={(e) => setSelected(e.target.checked ? [...new Set([...selected, ...visible.map(getRowId)])] : selected.filter((id) => !visible.some((r) => getRowId(r) === id)))} className="size-4 accent-[var(--primary)]" />
                    </th>
                  )}
                  {columns.map((c, i) => {
                    const sorted = sortKey === c.key;
                    return (
                      <th
                        key={c.key}
                        scope="col"
                        aria-sort={sorted ? (sortDir === "desc" ? "descending" : "ascending") : undefined}
                        className={cn(
                          "h-11 px-3 text-caption font-semibold tracking-[0.08em] whitespace-nowrap text-fg-subtle uppercase shadow-[inset_0_1px_0_var(--border),inset_0_-1px_0_var(--border)]",
                          i === 0 && !selectable && "pl-4 sm:pl-6",
                          i === columns.length - 1 && "pr-4 sm:pr-6",
                          c.align === "right" ? "text-right" : c.align === "center" ? "text-center" : "text-left",
                          c.className,
                        )}
                      >
                        {c.sortValue ? (
                          <button type="button" onClick={() => toggleSort(c.key)} className={cn("inline-flex items-center gap-1 uppercase hover:text-fg", sorted && "text-fg")}>
                            {c.header}
                            {sorted ? sortDir === "desc" ? <ArrowDown className="size-3" aria-hidden /> : <ArrowUp className="size-3" aria-hidden /> : <ArrowUpDown className="size-3 opacity-50" aria-hidden />}
                          </button>
                        ) : c.srOnlyHeader ? <span className="sr-only">{c.header}</span> : c.header}
                      </th>
                    );
                  })}
                </tr>
              </thead>
              <tbody>
                {visible.map((r) => {
                  const id = getRowId(r);
                  return (
                    <tr key={id} className="group hover:bg-surface-muted">
                      {selectable && (
                        <td className="py-3 pl-4 shadow-[inset_0_-1px_0_var(--border)] sm:pl-6">
                          <input type="checkbox" aria-label="Select row" checked={selected.includes(id)} onChange={(e) => setSelected(e.target.checked ? [...selected, id] : selected.filter((x) => x !== id))} className="size-4 accent-[var(--primary)]" />
                        </td>
                      )}
                      {columns.map((c, i) => (
                        <td
                          key={c.key}
                          className={cn(
                            "max-w-[360px] px-3 py-3 align-middle shadow-[inset_0_-1px_0_var(--border)]",
                            i === 0 && !selectable && "pl-4 sm:pl-6",
                            i === columns.length - 1 && "pr-4 sm:pr-6",
                            c.align === "right" ? "text-right tabular-nums" : c.align === "center" ? "text-center" : "text-left",
                          )}
                        >
                          {i === 0 && rowHref ? <Link href={rowHref(r)} className="block min-w-0 hover:text-primary">{c.cell(r)}</Link> : c.cell(r)}
                        </td>
                      ))}
                    </tr>
                  );
                })}
              </tbody>
            </table>
          </div>

          {/* Cards < 640px */}
          <ul className="flex flex-col gap-3 @min-[600px]:hidden">
            {visible.map((r) => {
              const id = getRowId(r);
              const title = mobileTitle(r);
              return (
                <li key={id} className="rounded-md p-4 ring-inset-border">
                  <div className="flex items-start justify-between gap-3">
                    <div className="min-w-0 flex-1">
                      <p className="truncate text-[14.5px] font-semibold">{rowHref ? <Link href={rowHref(r)} className="hover:text-primary">{title}</Link> : title}</p>
                      {mobileSubtitle && <div className="mt-0.5 text-[12.5px] text-fg-muted">{mobileSubtitle(r)}</div>}
                    </div>
                    {mobileBadge?.(r)}
                  </div>
                  <dl className="mt-3 grid grid-cols-2 gap-x-4 gap-y-2.5">
                    {columns.filter((c) => c.mobile !== false).map((c) => (
                      <div key={c.key} className="min-w-0">
                        <dt className="text-[11.5px] text-fg-subtle">{c.mobile ?? c.header}</dt>
                        <dd className="truncate text-[13.5px] font-semibold tabular-nums">{c.cell(r)}</dd>
                      </div>
                    ))}
                  </dl>
                  {mobileActions && <div className="mt-3 flex flex-wrap gap-2 pt-3 divider-t">{mobileActions(r)}</div>}
                </li>
              );
            })}
          </ul>

          <Pagination page={cur} pageSize={pageSize} total={filtered.length} noun={noun} onPage={(n) => set({ [p("page")]: n === 1 ? null : n }, { resetPage: false })} />
        </>
      )}
    </div>
  );

  return bare ? body : <section className={cn("min-w-0 rounded-lg bg-surface p-4 shadow-sm sm:p-6", className)}>{body}</section>;
}
