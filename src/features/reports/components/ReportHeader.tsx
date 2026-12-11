import type { ReactNode } from "react";
import { CalendarRange, Store, type LucideIcon } from "lucide-react";
import { LinkTabs, type LinkTab } from "@/components/data/LinkTabs";

/** Report page header: icon + title + scope line + optional route tabs + applied range. */
export function ReportHeader({ icon: Icon, title, description, storeName, tabs, active, range }: { icon: LucideIcon; title: string; description: string; storeName?: string; tabs?: LinkTab[]; active?: string; range?: ReactNode }) {
  return (
    <div className="flex flex-col gap-4">
      <div className="flex flex-wrap items-end justify-between gap-3">
        <div className="flex min-w-0 items-start gap-3">
          <span className="flex size-11 shrink-0 items-center justify-center rounded-full bg-primary-subtle text-primary"><Icon className="size-5" aria-hidden /></span>
          <div className="flex min-w-0 flex-col gap-1">
            <h1 className="text-h2">{title}</h1>
            <p className="flex flex-wrap items-center gap-1.5 text-[14.5px] text-fg-muted">{description}{storeName && <span className="inline-flex items-center gap-1 font-semibold text-fg"><Store className="size-4" aria-hidden />{storeName}</span>}</p>
          </div>
        </div>
        {range && <span className="inline-flex h-9 items-center gap-1.5 rounded-full bg-surface px-3.5 text-[13px] font-medium text-fg-muted shadow-xs"><CalendarRange className="size-4" aria-hidden />{range}</span>}
      </div>
      {tabs && active && <LinkTabs tabs={tabs} active={active} label={`${title} views`} />}
    </div>
  );
}
