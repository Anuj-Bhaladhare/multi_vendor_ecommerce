"use client";

import Link from "next/link";
import { useEffect, useRef, useState, type ReactNode } from "react";
import { usePathname, useSearchParams } from "next/navigation";
import {
  BadgeCheck, Bell, Bot, ChevronDown, ChevronRight, KeyRound, ListChecks, LogOut, Maximize, Menu, PanelLeftClose, PanelLeftOpen,
  ShieldCheck, ShoppingBag, Store, UserCog, Search, Info,
} from "lucide-react";
import { NAV_BY_VARIANT, matchNav, type DashboardVariant, type NavSection } from "@/lib/nav";
import { Avatar } from "@/components/ui/Avatar";
import { cn } from "@/lib/utils";
import { LogoTile } from "./Logo";

export interface DashboardIdentity {
  name: string;
  subtitle: string;
  initials: string;
}

export interface DashboardUser {
  name: string;
  firstName: string;
  maskedEmail: string;
  roleLabel: string;
}

export interface DashboardShellProps {
  variant: DashboardVariant;
  identity: DashboardIdentity;
  user: DashboardUser;
  counts?: Record<string, string>;
  setupProgress?: { done: number; total: number };
  badges?: { notifications: number; orders: number };
  isPreview?: boolean;
  /** Public storefront link in the header ("View store"). */
  storeHref?: string;
  children: ReactNode;
}

const SEGMENT_LABELS: Record<string, string> = { new: "Add new", edit: "Edit", reports: "Reports" };

export function DashboardShell({ variant, identity, user, counts = {}, setupProgress, badges = { notifications: 0, orders: 0 }, isPreview, storeHref = "/", children }: DashboardShellProps) {
  const sections = NAV_BY_VARIANT[variant];
  const pathname = usePathname();
  const search = useSearchParams();
  const match = matchNav(sections, pathname, search.toString());
  const [railKey, setRailKey] = useState<string>(match?.section.key ?? sections[0].key);
  const [syncedPath, setSyncedPath] = useState(pathname);
  const [drawer, setDrawer] = useState(false);
  const [collapsed, setCollapsed] = useState(false);

  if (syncedPath !== pathname) {
    setSyncedPath(pathname);
    setDrawer(false);
    if (match) setRailKey(match.section.key);
  }

  const section = sections.find((s) => s.key === railKey) ?? sections[0];
  const base = variant === "vendor" ? "/vendor" : "/admin";
  const crumbs = buildCrumbs(pathname, base, match?.section, match?.item.label);

  return (
    <div className="flex min-h-dvh bg-bg">
      {drawer && <div aria-hidden onClick={() => setDrawer(false)} className="fixed inset-0 z-40 bg-scrim lg:hidden" />}
      <aside
        aria-label={variant === "vendor" ? "Seller hub navigation" : "Admin navigation"}
        className={cn(
          "fixed inset-y-0 left-0 z-50 flex transition-transform duration-200 ease-stoa lg:sticky lg:top-0 lg:h-dvh lg:translate-x-0",
          drawer ? "translate-x-0 shadow-xl" : "-translate-x-[105%]",
          collapsed && "lg:hidden",
        )}
      >
        <nav aria-label={variant === "vendor" ? "Seller sections" : "Admin sections"} className="flex w-[72px] flex-col items-center gap-2 bg-neutral-950 py-4">
          <LogoTile href={base} label={variant === "vendor" ? "Stoa Seller Hub" : "Stoa Admin"} />
          <span className="h-2" />
          {sections.map((s) => {
            const on = s.key === section.key;
            return (
              <button
                key={s.key}
                type="button"
                onClick={() => setRailKey(s.key)}
                aria-label={s.label}
                aria-pressed={on}
                title={s.label}
                className={cn("flex size-11 items-center justify-center rounded-sm transition-colors", on ? "bg-brand-700 text-neutral-0" : "text-neutral-400 hover:bg-on-dark-10 hover:text-neutral-0")}
              >
                <s.icon className="size-5" aria-hidden />
              </button>
            );
          })}
          <span className="flex-1" />
          <button type="button" aria-label="Ask Stoa AI support" title="Ask Stoa AI support (not connected yet)" className="flex size-11 items-center justify-center rounded-sm bg-on-dark-6 text-brand-300 hover:bg-on-dark-10">
            <Bot className="size-5" aria-hidden />
          </button>
        </nav>
        <div className="flex w-[236px] flex-col overflow-y-auto bg-surface px-3 py-4 shadow-[inset_-1px_0_0_var(--border)]">
          <div className="flex items-center gap-2.5 px-1.5">
            {variant === "admin" ? (
              <span className="flex size-9 items-center justify-center rounded-full bg-neutral-900 text-fg-inverse"><ShieldCheck className="size-[17px]" aria-hidden /></span>
            ) : (
              <Avatar name={identity.name} label={identity.initials} tint="subtle" size={36} />
            )}
            <span className="min-w-0">
              <span className="block truncate text-[14px] font-semibold">{identity.name}</span>
              <span className="flex items-center gap-1 text-[12px] text-fg-muted">
                {variant === "vendor" && <BadgeCheck className="size-3 text-primary" aria-hidden />}
                {identity.subtitle}
              </span>
            </span>
          </div>
          <span className="my-4 h-px bg-border" />
          <span className="px-1.5 font-display text-h3 font-semibold">{section.label}</span>
          <div className="mt-3 flex flex-col gap-4">
            {section.groups.map((g) => (
              <div key={g.heading} className="flex flex-col gap-0.5">
                <span className="px-2.5 pb-1 text-caption font-semibold tracking-[0.08em] text-fg-subtle uppercase">{g.heading}</span>
                {g.items.map((it) => {
                  const on = match?.item === it;
                  const count = counts[it.label] ?? it.count;
                  const cls = cn("flex h-10 items-center gap-2.5 rounded-sm px-2.5 text-[14px]", on ? "bg-primary-subtle font-semibold text-primary" : "font-medium text-fg-muted");
                  return it.href ? (
                    <Link key={it.label} href={it.href} aria-current={on ? "page" : undefined} className={cn(cls, !on && "hover:bg-surface-muted hover:text-fg")}>
                      <it.icon className="size-4 shrink-0" aria-hidden />
                      <span className="flex-1 truncate">{it.label}</span>
                      {count && <span className={cn("flex h-[22px] min-w-[22px] items-center justify-center rounded-full px-1.5 text-[11.5px] font-semibold tabular-nums", on ? "bg-surface text-primary" : "bg-surface-sunken text-fg-muted")}>{count}</span>}
                    </Link>
                  ) : (
                    <span key={it.label} aria-disabled="true" title="Not designed yet" className={cn(cls, "cursor-not-allowed opacity-60")}>
                      <it.icon className="size-4 shrink-0" aria-hidden />
                      <span className="flex-1 truncate">{it.label}</span>
                      <span className="rounded-full bg-surface-sunken px-1.5 text-[10.5px] font-semibold tracking-wide text-fg-subtle uppercase">Soon</span>
                    </span>
                  );
                })}
              </div>
            ))}
          </div>
          <span className="min-h-6 flex-1" />
          {setupProgress && (
            <div className="flex flex-col gap-3 rounded-md bg-brand-900 p-3.5 text-fg-inverse">
              <span className="flex items-center gap-2.5">
                <span className="flex size-8 items-center justify-center rounded-full bg-on-dark-10 text-brand-200"><ListChecks className="size-4" aria-hidden /></span>
                <span className="min-w-0 flex-1">
                  <span className="block text-[13.5px] font-semibold">Setup guide</span>
                  <span className="block text-[12px] text-on-dark-70">{setupProgress.done} of {setupProgress.total} steps complete</span>
                </span>
                <ChevronRight className="size-4 text-on-dark-70" aria-hidden />
              </span>
              <span role="progressbar" aria-label="Setup progress" aria-valuenow={setupProgress.done} aria-valuemin={0} aria-valuemax={setupProgress.total} className="h-1.5 overflow-hidden rounded-full bg-on-dark-20">
                <span className="block h-full rounded-full bg-accent-500" style={{ width: `${(setupProgress.done / setupProgress.total) * 100}%` }} />
              </span>
            </div>
          )}
        </div>
      </aside>

      <div className="@container/main flex min-w-0 flex-1 flex-col">
        <header className="sticky top-0 z-30 flex h-16 items-center gap-3 bg-surface-glass px-4 shadow-[inset_0_-1px_0_var(--border)] backdrop-blur-[18px] sm:px-8">
          <button
            type="button"
            onClick={() => (window.matchMedia("(min-width: 1024px)").matches ? setCollapsed((c) => !c) : setDrawer((d) => !d))}
            aria-label="Toggle sidebar"
            aria-expanded={drawer || !collapsed}
            className="flex size-10 shrink-0 items-center justify-center rounded-full text-fg-muted hover:bg-surface-sunken hover:text-fg"
          >
            <Menu className="size-5 lg:hidden" aria-hidden />
            {collapsed ? <PanelLeftOpen className="hidden size-5 lg:block" aria-hidden /> : <PanelLeftClose className="hidden size-5 lg:block" aria-hidden />}
          </button>
          <nav aria-label="Breadcrumb" className="min-w-0 flex-1">
            <ol className="flex items-center gap-1.5 text-small text-fg-muted">
              {crumbs.map((c, i) => (
                <li key={`${c.label}-${i}`} className={cn("flex min-w-0 items-center gap-1.5", i < crumbs.length - 1 && "hidden @min-[640px]/main:flex")}>
                  {i > 0 && <ChevronRight className="size-3.5 shrink-0" aria-hidden />}
                  {c.href && i < crumbs.length - 1 ? <Link href={c.href} className="truncate hover:text-fg">{c.label}</Link> : <span aria-current={i === crumbs.length - 1 ? "page" : undefined} className={cn("truncate", i === crumbs.length - 1 && "font-semibold text-fg")}>{c.label}</span>}
                </li>
              ))}
            </ol>
          </nav>
          <div className="flex items-center gap-1.5">
            {isPreview && (
              <span title="Sample data. Authentication and a database aren’t configured; changes are kept in memory and reset when the server restarts." className="hidden h-8 items-center gap-1.5 rounded-full bg-info-50 px-3 text-[12px] font-semibold text-info-700 @min-[640px]/main:flex">
                <Info className="size-3.5" aria-hidden />Preview data
              </span>
            )}
            <label className="relative hidden items-center @min-[1000px]/main:flex">
              <Search className="pointer-events-none absolute left-3.5 size-4 text-fg-subtle" aria-hidden />
              <input type="search" placeholder="Search…" aria-label="Search the dashboard" className="h-10 w-[220px] rounded-full bg-surface-sunken pr-12 pl-10 text-[14px] outline-none focus:shadow-[0_0_0_2px_var(--ring)]" />
              <kbd className="absolute right-3 rounded-xs bg-surface px-1.5 py-0.5 font-mono text-[11px] text-fg-subtle shadow-xs">⌘K</kbd>
            </label>
            <Link href={storeHref} className="hidden h-10 items-center gap-2 rounded-full bg-surface-sunken px-4 text-[13.5px] font-semibold hover:bg-neutral-150 @min-[1000px]/main:flex">
              <Store className="size-4" aria-hidden />{variant === "vendor" ? "View store" : "View marketplace"}
            </Link>
            <HeaderIcon label={`Notifications, ${badges.notifications} unread`} count={badges.notifications} tone="error"><Bell className="size-[18px]" aria-hidden /></HeaderIcon>
            <HeaderIcon label={`New orders, ${badges.orders}`} count={badges.orders} tone="ink" href={`${base}/orders?status=pending`}><ShoppingBag className="size-[18px]" aria-hidden /></HeaderIcon>
            <button type="button" onClick={() => (document.fullscreenElement ? document.exitFullscreen() : document.documentElement.requestFullscreen?.().catch(() => undefined))} aria-label="Full screen" className="hidden size-10 items-center justify-center rounded-full text-fg-muted hover:bg-surface-sunken hover:text-fg @min-[1000px]/main:flex">
              <Maximize className="size-[18px]" aria-hidden />
            </button>
            <UserMenu variant={variant} user={user} />
          </div>
        </header>
        <main id="main" className="flex flex-1 flex-col gap-6 px-4 py-6 @min-[640px]/main:px-8 @min-[640px]/main:py-8">
          {children}
          <footer className="mt-auto flex flex-wrap items-center justify-between gap-3 pt-6 text-[12.5px] text-fg-subtle">
            <span>© 2026 Stoa Marketplace · {variant === "vendor" ? "Seller Hub" : "Admin console"} · Payments by Stripe</span>
            <span className="flex gap-4">
              {(variant === "vendor" ? ["Seller policies", "Fees", "Help center"] : ["Privacy", "Terms", "Help center"]).map((l) => <span key={l}>{l}</span>)}
            </span>
          </footer>
        </main>
      </div>
    </div>
  );
}

function HeaderIcon({ label, count, tone, href, children }: { label: string; count: number; tone: "error" | "ink"; href?: string; children: ReactNode }) {
  const cls = "relative flex size-10 items-center justify-center rounded-full text-fg-muted hover:bg-surface-sunken hover:text-fg";
  const badge = count > 0 && <span className={cn("absolute top-1 right-1 flex h-4 min-w-4 items-center justify-center rounded-full px-1 text-[10px] font-bold text-fg-inverse tabular-nums", tone === "error" ? "bg-error-500" : "bg-neutral-900")}>{count}</span>;
  return href ? (
    <Link href={href} aria-label={label} className={cls}>{children}{badge}</Link>
  ) : (
    <button type="button" aria-label={label} className={cls}>{children}{badge}</button>
  );
}

function UserMenu({ variant, user }: { variant: DashboardVariant; user: DashboardUser }) {
  const [open, setOpen] = useState(false);
  const ref = useRef<HTMLDivElement>(null);
  const timer = useRef<number | undefined>(undefined);

  useEffect(() => {
    if (!open) return;
    const onDown = (e: MouseEvent) => ref.current && !ref.current.contains(e.target as Node) && setOpen(false);
    const onKey = (e: KeyboardEvent) => e.key === "Escape" && setOpen(false);
    document.addEventListener("mousedown", onDown);
    document.addEventListener("keydown", onKey);
    return () => {
      document.removeEventListener("mousedown", onDown);
      document.removeEventListener("keydown", onKey);
    };
  }, [open]);

  const items =
    variant === "vendor"
      ? [{ label: "Profile settings", href: "/vendor/profile", icon: UserCog }, { label: "Change password", href: "/vendor/password", icon: KeyRound }]
      : [{ label: "Dashboard", href: "/admin", icon: UserCog }];

  return (
    <div
      ref={ref}
      className="relative"
      onMouseEnter={() => { window.clearTimeout(timer.current); if (window.matchMedia("(hover: hover)").matches) setOpen(true); }}
      onMouseLeave={() => { timer.current = window.setTimeout(() => setOpen(false), 180); }}
    >
      <button type="button" onClick={() => setOpen((o) => !o)} aria-haspopup="menu" aria-expanded={open} className={cn("flex h-11 items-center gap-2.5 rounded-full p-1 @min-[1000px]/main:pr-3", open ? "bg-surface-sunken" : "hover:bg-surface-sunken")}>
        <Avatar name={user.name} tint="ink" size={38} online />
        <span className="hidden flex-col items-start leading-tight @min-[1000px]/main:flex">
          <span className="text-[13.5px] font-semibold">{user.firstName}</span>
          <span className="text-[11.5px] text-fg-subtle">{user.roleLabel}</span>
        </span>
        <ChevronDown className={cn("hidden size-4 text-fg-subtle transition-transform @min-[1000px]/main:block", open && "rotate-180")} aria-hidden />
      </button>
      {open && (
        <div role="menu" aria-label="Account" className="absolute top-[calc(100%+8px)] right-0 z-50 w-60 animate-rise rounded-lg bg-surface p-1.5 shadow-xl">
          <div className="px-3 py-2.5">
            <p className="text-[14px] font-semibold">{user.name}</p>
            <p className="text-[12.5px] text-fg-muted">{user.maskedEmail}</p>
          </div>
          <span className="my-1 block h-px bg-border" />
          {items.map((it) => (
            <Link key={it.label} role="menuitem" href={it.href} onClick={() => setOpen(false)} className="flex h-10 items-center gap-2.5 rounded-sm px-3 text-[14px] font-medium hover:bg-surface-muted">
              <it.icon className="size-4 text-fg-muted" aria-hidden />{it.label}
            </Link>
          ))}
          <span className="my-1 block h-px bg-border" />
          <Link role="menuitem" href={variant === "vendor" ? "/vendor/login" : "/login"} className="flex h-10 items-center gap-2.5 rounded-sm px-3 text-[14px] font-medium text-error-700 hover:bg-error-50">
            <LogOut className="size-4" aria-hidden />Logout
          </Link>
        </div>
      )}
    </div>
  );
}

function buildCrumbs(pathname: string, base: string, section: NavSection | undefined, itemLabel: string | undefined) {
  const crumbs: { label: string; href?: string }[] = [{ label: "Home", href: base }];
  if (pathname === base) {
    crumbs.push({ label: "Dashboard" });
    return crumbs;
  }
  if (section && section.key !== "home") crumbs.push({ label: section.label });
  if (itemLabel) crumbs.push({ label: itemLabel });
  const segs = pathname.slice(base.length).split("/").filter(Boolean);
  const last = segs[segs.length - 1];
  if (last && segs.length > 1 && !(itemLabel && /new$/.test(pathname) && itemLabel.toLowerCase().includes("add"))) {
    const label = SEGMENT_LABELS[last] ?? (/^[\w-]+$/.test(last) && segs.length >= 2 ? "Details" : last);
    if (label !== itemLabel && !(segs.length === 2 && segs[0] === "reports")) crumbs.push({ label });
  }
  return crumbs;
}
