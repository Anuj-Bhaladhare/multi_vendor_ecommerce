import Link from "next/link";
import type { LucideIcon } from "lucide-react";
import { cn } from "@/lib/utils";

export interface LinkTab {
  label: string;
  href: string;
  icon?: LucideIcon;
  count?: number | string;
}

/** Pill tab track whose items are real links (report tabs, status queues). */
export function LinkTabs({ tabs, active, label, className }: { tabs: LinkTab[]; active: string; label: string; className?: string }) {
  return (
    <nav aria-label={label} className={cn("max-w-full self-start overflow-x-auto scrollbar-none", className)}>
      <ul className="flex w-max gap-1 rounded-full bg-surface-sunken p-1">
        {tabs.map((t) => {
          const on = t.href === active;
          return (
            <li key={t.href}>
              <Link href={t.href} aria-current={on ? "page" : undefined} className={cn("flex h-10 items-center gap-2 rounded-full px-[18px] text-[14px] font-semibold whitespace-nowrap transition-colors", on ? "bg-surface text-fg shadow-sm" : "text-fg-muted hover:text-fg")}>
                {t.icon && <t.icon className="size-4" aria-hidden />}
                {t.label}
                {t.count != null && <span className={cn("rounded-full px-2 py-px text-[12px] tabular-nums", on ? "bg-primary-subtle text-primary" : "bg-surface text-fg-muted")}>{t.count}</span>}
              </Link>
            </li>
          );
        })}
      </ul>
    </nav>
  );
}
