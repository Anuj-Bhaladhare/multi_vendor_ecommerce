import Link from "next/link";
import { cn } from "@/lib/utils";

export function Logo({ className, href = "/", size = 30, inverse }: { className?: string; href?: string; size?: number; inverse?: boolean }) {
  return (
    <Link href={href} aria-label="Stoa home" className={cn("font-display leading-none font-bold tracking-[-0.05em]", inverse ? "text-fg-inverse" : "text-fg", className)} style={{ fontSize: size }}>
      stoa<span className="text-accent-500">.</span>
    </Link>
  );
}

export function LogoTile({ href, label }: { href: string; label: string }) {
  return (
    <Link href={href} aria-label={label} className="flex size-11 shrink-0 items-center justify-center rounded-sm bg-brand-700 font-display text-[22px] font-bold tracking-[-0.05em] text-fg-inverse">
      s<span className="text-accent-500">.</span>
    </Link>
  );
}
