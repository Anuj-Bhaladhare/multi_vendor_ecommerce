import type { ComponentProps, ReactNode } from "react";
import type { LucideIcon } from "lucide-react";
import { cn } from "@/lib/utils";

export interface CardProps extends ComponentProps<"section"> {
  padded?: boolean;
}

/** Dashboard card: surface, radius-lg, shadow-sm, 24px padding (16px when narrow). */
export function Card({ className, padded = true, ...props }: CardProps) {
  return (
    <section
      className={cn("min-w-0 rounded-lg bg-surface shadow-sm", padded && "p-4 sm:p-6", className)}
      {...props}
    />
  );
}

export interface CardHeaderProps extends Omit<ComponentProps<"div">, "title"> {
  icon?: LucideIcon;
  title: ReactNode;
  description?: ReactNode;
  count?: ReactNode;
  actions?: ReactNode;
  as?: "h2" | "h3";
}

export function CardHeader({ icon: Icon, title, description, count, actions, as: H = "h2", className, ...props }: CardHeaderProps) {
  return (
    <div className={cn("mb-4 flex flex-wrap items-center gap-3", className)} {...props}>
      <div className="flex min-w-0 flex-1 items-center gap-3">
        {Icon && (
          <span className="flex size-9 shrink-0 items-center justify-center rounded-full bg-primary-subtle text-primary">
            <Icon className="size-[17px]" aria-hidden />
          </span>
        )}
        <div className="min-w-0">
          <div className="flex items-center gap-2">
            <H className="truncate text-h4">{title}</H>
            {count != null && (
              <span className="inline-flex h-6 items-center rounded-full bg-surface-sunken px-2.5 text-[12px] font-semibold tabular-nums text-neutral-700">
                {count}
              </span>
            )}
          </div>
          {description && <p className="mt-0.5 text-small text-pretty text-fg-muted">{description}</p>}
        </div>
      </div>
      {actions && <div className="flex flex-wrap items-center gap-2">{actions}</div>}
    </div>
  );
}

/** Storefront panel: radius-xl, shadow-xs. */
export function Panel({ className, ...props }: ComponentProps<"section">) {
  return <section className={cn("min-w-0 rounded-xl bg-surface p-4 shadow-xs sm:p-8", className)} {...props} />;
}

/** Muted inner group used to section long forms. */
export function FormSection({ className, ...props }: ComponentProps<"div">) {
  return <div className={cn("rounded-md bg-surface-muted p-4", className)} {...props} />;
}
