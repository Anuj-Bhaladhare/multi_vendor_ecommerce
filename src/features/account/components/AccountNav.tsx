"use client";

import Link from "next/link";
import { usePathname } from "next/navigation";
import { Bot, ChevronRight, LogOut } from "lucide-react";
import { Avatar } from "@/components/ui/Avatar";
import { ACCOUNT_NAV } from "@/lib/nav";
import { cn } from "@/lib/utils";

export interface AccountNavProps {
  name: string;
  initials: string;
  memberSince: string;
  badges: Partial<Record<string, number>>;
}

function activeKey(pathname: string): string {
  const hit = [...ACCOUNT_NAV].sort((a, b) => b.href.length - a.href.length).find((n) => (n.href === "/account" ? pathname === "/account" : pathname.startsWith(n.href)));
  if (pathname.startsWith("/account/orders") && pathname.endsWith("/track")) return "track";
  return hit?.key ?? "profile";
}

export function AccountBreadcrumb() {
  const pathname = usePathname();
  const item = ACCOUNT_NAV.find((n) => n.key === activeKey(pathname));
  return (
    <nav aria-label="Breadcrumb">
      <ol className="flex items-center gap-1.5 text-small text-fg-muted">
        <li><Link href="/" className="hover:text-fg">Home</Link></li>
        <li className="flex items-center gap-1.5"><ChevronRight className="size-3.5" aria-hidden /><Link href="/account" className="hover:text-fg">My account</Link></li>
        <li className="flex items-center gap-1.5"><ChevronRight className="size-3.5" aria-hidden /><span aria-current="page" className="font-semibold text-fg">{item?.label ?? "Profile info"}</span></li>
      </ol>
    </nav>
  );
}

export function AccountNav({ name, initials, memberSince, badges }: AccountNavProps) {
  const pathname = usePathname();
  const current = activeKey(pathname);
  return (
    <>
      <nav aria-label="Account navigation" className="-mx-[var(--gutter)] flex gap-2 overflow-x-auto px-[var(--gutter)] pb-1 scrollbar-none lg:hidden">
        {ACCOUNT_NAV.map((n) => (
          <Link key={n.key} href={n.href} aria-current={n.key === current ? "page" : undefined} className={cn("flex h-10 shrink-0 items-center gap-2 rounded-full px-4 text-[13.5px] font-semibold", n.key === current ? "bg-primary text-primary-fg" : "bg-surface text-fg-muted shadow-xs")}>
            <n.icon className="size-4" aria-hidden />{n.label}
            {badges[n.key] ? <span className={cn("rounded-full px-1.5 text-[11px] tabular-nums", n.key === current ? "bg-on-dark-20" : "bg-primary-subtle text-primary")}>{badges[n.key]}</span> : null}
          </Link>
        ))}
      </nav>
      <aside aria-label="Account navigation" className="hidden w-[264px] shrink-0 flex-col gap-4 self-start rounded-xl bg-surface p-4 shadow-xs lg:sticky lg:top-[150px] lg:flex">
        <div className="flex items-center gap-3 px-2 pt-1">
          <Avatar name={name} label={initials} tint="brand" size={44} />
          <span className="flex min-w-0 flex-col"><span className="truncate font-semibold">{name}</span><span className="text-[12px] text-fg-muted">Member since {memberSince}</span></span>
        </div>
        <ul className="flex flex-col gap-0.5">
          {ACCOUNT_NAV.map((n) => {
            const on = n.key === current;
            return (
              <li key={n.key}>
                <Link href={n.href} aria-current={on ? "page" : undefined} className={cn("flex h-10 items-center gap-3 rounded-md px-3 text-[14px] transition-colors", on ? "bg-primary-subtle font-semibold text-primary" : "text-fg-muted hover:bg-surface-muted hover:text-fg")}>
                  <n.icon className="size-[18px] shrink-0" aria-hidden />
                  <span className="flex-1">{n.label}</span>
                  {badges[n.key] ? <span className="rounded-full bg-primary px-1.5 text-[11px] font-semibold text-primary-fg tabular-nums">{badges[n.key]}</span> : null}
                </Link>
              </li>
            );
          })}
        </ul>
        <div className="flex flex-col gap-1 pt-3 divider-t">
          <button type="button" disabled title="Stoa Assist isn’t available yet" className="flex h-10 items-center gap-3 rounded-md px-3 text-[14px] font-semibold text-fg-muted disabled:opacity-60"><Bot className="size-[18px]" aria-hidden />Ask Stoa Assist</button>
          <button type="button" disabled title="Sign-in isn’t connected in preview mode" className="flex h-10 items-center gap-3 rounded-md px-3 text-[14px] font-semibold text-fg-muted disabled:opacity-60"><LogOut className="size-[18px]" aria-hidden />Sign out</button>
        </div>
      </aside>
    </>
  );
}
