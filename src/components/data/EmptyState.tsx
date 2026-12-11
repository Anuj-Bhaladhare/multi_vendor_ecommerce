import type { ReactNode } from "react";
import type { LucideIcon } from "lucide-react";
import { cn } from "@/lib/utils";

export interface EmptyStateProps {
  icon: LucideIcon;
  title: string;
  description?: ReactNode;
  action?: ReactNode;
  className?: string;
  tone?: "sunken" | "surface";
}

export function EmptyState({ icon: Icon, title, description, action, className, tone = "sunken" }: EmptyStateProps) {
  return (
    <div className={cn("flex flex-col items-center gap-3 px-4 py-12 text-center", className)}>
      <span className={cn("flex size-14 items-center justify-center rounded-full text-fg-muted", tone === "sunken" ? "bg-surface-sunken" : "bg-surface shadow-xs")}>
        <Icon className="size-6" aria-hidden />
      </span>
      <h3 className="text-h4">{title}</h3>
      {description && <p className="max-w-[380px] text-small text-pretty text-fg-muted">{description}</p>}
      {action && <div className="mt-1 flex flex-wrap justify-center gap-2">{action}</div>}
    </div>
  );
}
