import Link from "next/link";
import { ArrowRight } from "lucide-react";
import { cn } from "@/lib/utils";

export interface SectionHeadingProps {
  eyebrow?: string;
  title: string;
  description?: string;
  href?: string;
  linkLabel?: string;
  className?: string;
  as?: "h1" | "h2";
}

export function SectionHeading({ eyebrow, title, description, href, linkLabel = "View all", className, as: H = "h2" }: SectionHeadingProps) {
  return (
    <div className={cn("mb-5 flex flex-wrap items-end justify-between gap-3", className)}>
      <div className="flex min-w-0 flex-col gap-1">
        {eyebrow && <span className="text-caption font-semibold tracking-[0.1em] text-primary uppercase">{eyebrow}</span>}
        <H className="text-h2 text-balance">{title}</H>
        {description && <span className="text-small text-pretty text-fg-muted">{description}</span>}
      </div>
      {href && (
        <Link href={href} className="flex items-center gap-1 text-[14px] font-semibold text-primary hover:text-primary-hover">
          {linkLabel}<ArrowRight className="size-4" aria-hidden />
        </Link>
      )}
    </div>
  );
}
