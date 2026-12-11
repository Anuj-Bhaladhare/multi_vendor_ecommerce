"use client";

import { useEffect } from "react";
import { RefreshCw, TriangleAlert } from "lucide-react";

export interface RouteErrorProps {
  error: unknown;
  retry: () => void;
  title?: string;
}

/** Shared body for error.tsx boundaries: destructive alert + Retry. */
export function RouteError({ error, retry, title = "Something went wrong loading this page" }: RouteErrorProps) {
  useEffect(() => {
    console.error(error);
  }, [error]);
  return (
    <div role="alert" className="flex flex-wrap items-start gap-3 rounded-md bg-error-50 p-4 text-error-700">
      <TriangleAlert className="mt-0.5 size-[18px] shrink-0" aria-hidden />
      <div className="min-w-0 flex-1">
        <p className="text-[14px] font-semibold">{title}</p>
        <p className="mt-0.5 text-small text-pretty">The data service didn’t respond. Nothing changed — retry in a moment.</p>
      </div>
      <button type="button" onClick={retry} className="inline-flex h-9 items-center gap-2 rounded-full bg-surface px-4 text-[13.5px] font-semibold text-error-700 hover:bg-neutral-50">
        <RefreshCw className="size-4" aria-hidden />Retry
      </button>
    </div>
  );
}
