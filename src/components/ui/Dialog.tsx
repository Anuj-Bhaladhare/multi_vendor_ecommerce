"use client";

import { useEffect, useRef, type ReactNode } from "react";
import { X } from "lucide-react";
import { cn } from "@/lib/utils";

export interface DialogProps {
  open: boolean;
  onClose: () => void;
  /** Accessible name. */
  label: string;
  children: ReactNode;
  className?: string;
  /** "center" modal or a side sheet. */
  variant?: "center" | "left" | "right" | "bottom";
  showClose?: boolean;
}

/** Native <dialog> modal: focus trap, Escape and inert background come from the platform. */
export function Dialog({ open, onClose, label, children, className, variant = "center", showClose = true }: DialogProps) {
  const ref = useRef<HTMLDialogElement>(null);

  useEffect(() => {
    const d = ref.current;
    if (!d) return;
    if (open && !d.open) d.showModal();
    if (!open && d.open) d.close();
  }, [open]);

  const position = {
    center: "m-auto w-[min(calc(100vw-32px),var(--w,560px))] max-h-[calc(100dvh-32px)] rounded-lg animate-rise",
    left: "my-0 mr-auto ml-0 h-dvh max-h-dvh w-[min(88vw,360px)] rounded-none",
    right: "my-0 mr-0 ml-auto h-dvh max-h-dvh w-[min(92vw,420px)] rounded-none",
    bottom: "mx-0 mt-auto mb-0 w-full max-w-full rounded-t-xl animate-rise",
  }[variant];

  return (
    <dialog
      ref={ref}
      aria-label={label}
      onClose={onClose}
      onCancel={(e) => {
        e.preventDefault();
        onClose();
      }}
      onClick={(e) => {
        if (e.target === ref.current) onClose();
      }}
      className={cn("overflow-auto bg-surface p-0 text-fg shadow-xl backdrop:bg-scrim", position, className)}
    >
      {open && (
        <div className="relative">
          {showClose && (
            <button type="button" onClick={onClose} aria-label="Close" className="absolute top-3 right-3 z-10 flex size-10 items-center justify-center rounded-full bg-surface-muted text-fg hover:bg-surface-sunken">
              <X className="size-[18px]" aria-hidden />
            </button>
          )}
          {children}
        </div>
      )}
    </dialog>
  );
}

export interface AlertDialogProps {
  open: boolean;
  onClose: () => void;
  title: string;
  description: ReactNode;
  confirmLabel: string;
  onConfirm: () => void;
  tone?: "destructive" | "default";
  icon?: ReactNode;
  pending?: boolean;
  children?: ReactNode;
  confirmDisabled?: boolean;
}

export function AlertDialog({ open, onClose, title, description, confirmLabel, onConfirm, tone = "destructive", icon, pending, children, confirmDisabled }: AlertDialogProps) {
  return (
    <Dialog open={open} onClose={onClose} label={title} showClose={false} className="[--w:420px]">
      <div role="alertdialog" aria-modal="true" className="flex flex-col gap-4 p-6">
        {icon && (
          <span className={cn("flex size-12 items-center justify-center rounded-full", tone === "destructive" ? "bg-error-50 text-error-500" : "bg-primary-subtle text-primary")}>{icon}</span>
        )}
        <div className="flex flex-col gap-1.5">
          <h2 className="text-h4">{title}</h2>
          <div className="text-small text-pretty text-fg-muted">{description}</div>
        </div>
        {children}
        <div className="flex flex-wrap justify-end gap-2">
          <button type="button" onClick={onClose} className="h-10 rounded-full bg-surface-sunken px-4 text-[14px] font-semibold hover:bg-neutral-150">
            Cancel
          </button>
          <button
            type="button"
            onClick={onConfirm}
            disabled={pending || confirmDisabled}
            className={cn(
              "h-10 rounded-full px-4 text-[14px] font-semibold text-fg-inverse disabled:opacity-40",
              tone === "destructive" ? "bg-error-700 hover:bg-error-500" : "bg-primary hover:bg-primary-hover",
            )}
          >
            {pending ? "Working…" : confirmLabel}
          </button>
        </div>
      </div>
    </Dialog>
  );
}
