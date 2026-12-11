"use client";

import { CloudOff, RefreshCw } from "lucide-react";
import { cn } from "@/lib/utils";

export interface ErrorStateProps {
  title?: string;
  description?: string;
  onRetry?: () => void;
  className?: string;
  reference?: string;
}

/** Inline load failure with retry (DESIGN_SYSTEM.md §7 Error state). */
export function ErrorState({ title = "Couldn’t load this data", description = "Something went wrong on our side. Nothing changed — retry in a moment.", onRetry, className, reference }: ErrorStateProps) {
  return (
    <div role="alert" className={cn("flex flex-col items-center gap-3 px-4 py-12 text-center", className)}>
      <span className="flex size-[52px] items-center justify-center rounded-full bg-error-50 text-error-500">
        <CloudOff className="size-6" aria-hidden />
      </span>
      <h3 className="text-h4">{title}</h3>
      <p className="max-w-[380px] text-small text-pretty text-fg-muted">{description}</p>
      {onRetry && (
        <button type="button" onClick={onRetry} className="mt-1 inline-flex h-10 items-center gap-2 rounded-full bg-primary-subtle px-4 text-[14px] font-semibold text-primary hover:bg-brand-100">
          <RefreshCw className="size-4" aria-hidden />
          Try again
        </button>
      )}
      {reference && <span className="font-mono text-[11.5px] text-fg-subtle">{reference}</span>}
    </div>
  );
}
