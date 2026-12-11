import type { ReactNode } from "react";
import { Info, TriangleAlert, CircleCheck } from "lucide-react";
import { cn } from "@/lib/utils";

export interface AlertProps {
  tone?: "error" | "info" | "warning" | "success";
  title: ReactNode;
  children?: ReactNode;
  action?: ReactNode;
  className?: string;
}

const STYLES = {
  error: "bg-error-50 text-error-700",
  info: "bg-info-50 text-info-700",
  warning: "bg-warning-50 text-warning-700",
  success: "bg-success-50 text-success-700",
};
const ICONS = { error: TriangleAlert, warning: TriangleAlert, info: Info, success: CircleCheck };

export function Alert({ tone = "error", title, children, action, className }: AlertProps) {
  const Icon = ICONS[tone];
  return (
    <div role={tone === "error" ? "alert" : "status"} className={cn("flex flex-wrap items-start gap-3 rounded-md p-4", STYLES[tone], className)}>
      <Icon className="mt-0.5 size-[18px] shrink-0" aria-hidden />
      <div className="min-w-0 flex-1">
        <p className="text-[14px] font-semibold">{title}</p>
        {children && <div className="mt-0.5 text-small text-pretty">{children}</div>}
      </div>
      {action}
    </div>
  );
}
