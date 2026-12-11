"use client";

import { useState, type ComponentProps } from "react";
import type { LucideIcon } from "lucide-react";
import { CircleAlert, Eye, EyeOff } from "lucide-react";
import { cn } from "@/lib/utils";

export interface IconInputProps extends Omit<ComponentProps<"input">, "id"> {
  id: string;
  label: string;
  icon: LucideIcon;
  error?: string;
  labelAside?: React.ReactNode;
  /** Adds a show/hide toggle (type must be "password"). */
  revealable?: boolean;
}

/** Labelled input with a leading icon, used by the auth forms. */
export function IconInput({ id, label, icon: Icon, error, labelAside, revealable, type, className, ...props }: IconInputProps) {
  const [shown, setShown] = useState(false);
  const errId = `${id}-error`;
  return (
    <div className={cn("flex flex-col gap-2", className)}>
      <div className="flex items-center justify-between">
        <label htmlFor={id} className="text-[14px] font-semibold">{label}</label>
        {labelAside}
      </div>
      <span className={cn("flex h-12 items-center gap-2.5 rounded-[var(--radius-sm)] bg-surface px-3.5 ring-field transition-shadow focus-within:ring-field-focus", error && "ring-field-error")}>
        <Icon className="size-[18px] shrink-0 text-fg-subtle" aria-hidden />
        <input id={id} type={revealable && shown ? "text" : type} aria-invalid={Boolean(error) || undefined} aria-describedby={error ? errId : undefined} className="h-full min-w-0 flex-1 bg-transparent text-[15px] outline-none" {...props} />
        {revealable && (
          <button type="button" onClick={() => setShown(!shown)} aria-label={shown ? "Hide password" : "Show password"} aria-pressed={shown} className="flex size-8 items-center justify-center rounded-full text-fg-subtle hover:bg-surface-sunken hover:text-fg">
            {shown ? <EyeOff className="size-4" aria-hidden /> : <Eye className="size-4" aria-hidden />}
          </button>
        )}
      </span>
      {error && <span id={errId} className="flex items-center gap-1.5 text-[12.5px] text-error-700"><CircleAlert className="size-3.5 shrink-0" aria-hidden />{error}</span>}
    </div>
  );
}
