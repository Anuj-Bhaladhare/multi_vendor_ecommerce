"use client";

import { ChevronLeft, ChevronRight } from "lucide-react";
import { num } from "@/lib/format";
import { cn } from "@/lib/utils";

export function pageNumbers(cur: number, total: number): (number | "…")[] {
  const out: (number | "…")[] = [];
  for (let i = 1; i <= total; i++) {
    if (i === 1 || i === total || Math.abs(i - cur) <= 1) out.push(i);
    else if (out[out.length - 1] !== "…") out.push("…");
  }
  return out;
}

export interface PaginationProps {
  page: number;
  pageSize: number;
  total: number;
  noun: string;
  onPage: (p: number) => void;
}

export function Pagination({ page, pageSize, total, noun, onPage }: PaginationProps) {
  const pages = Math.max(1, Math.ceil(total / pageSize));
  const from = total ? (page - 1) * pageSize + 1 : 0;
  const to = Math.min(total, page * pageSize);
  return (
    <div className="flex flex-wrap items-center justify-between gap-3 pt-4">
      <p className="text-[13px] text-fg-muted tabular-nums">
        Showing <b className="font-semibold text-fg">{from}–{to}</b> of {num(total)} {noun}
      </p>
      {pages > 1 && (
        <nav aria-label="Pagination" className="flex items-center gap-1">
          <button type="button" onClick={() => onPage(page - 1)} disabled={page <= 1} aria-label="Previous page" className="flex size-9 items-center justify-center rounded-full hover:bg-surface-sunken disabled:opacity-40">
            <ChevronLeft className="size-4" aria-hidden />
          </button>
          {pageNumbers(page, pages).map((p, i) =>
            p === "…" ? (
              <span key={`gap-${i}`} className="px-1 text-fg-subtle" aria-hidden>…</span>
            ) : (
              <button key={p} type="button" onClick={() => onPage(p)} aria-current={p === page ? "page" : undefined} aria-label={`Page ${p}`} className={cn("h-9 min-w-9 rounded-full px-2 text-[13.5px] font-semibold tabular-nums", p === page ? "bg-primary text-primary-fg" : "hover:bg-surface-sunken")}>
                {p}
              </button>
            ),
          )}
          <button type="button" onClick={() => onPage(page + 1)} disabled={page >= pages} aria-label="Next page" className="flex size-9 items-center justify-center rounded-full hover:bg-surface-sunken disabled:opacity-40">
            <ChevronRight className="size-4" aria-hidden />
          </button>
        </nav>
      )}
    </div>
  );
}
