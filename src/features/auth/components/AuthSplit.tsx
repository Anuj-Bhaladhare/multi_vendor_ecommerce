import type { ReactNode } from "react";
import type { LucideIcon } from "lucide-react";

export interface AuthSplitProps {
  eyebrow: string;
  headline: string;
  points: { icon: LucideIcon; title: string; body: string }[];
  children: ReactNode;
}

/** Storefront auth layout: benefits panel (≥1024px) beside the form card. */
export function AuthSplit({ eyebrow, headline, points, children }: AuthSplitProps) {
  return (
    <main className="mx-auto grid w-full max-w-[1080px] items-stretch gap-6 px-[var(--gutter)] py-8 lg:grid-cols-[1fr_480px] lg:py-12">
      <aside className="hidden flex-col justify-center gap-8 rounded-2xl bg-neutral-900 p-10 text-fg-inverse lg:flex">
        <div>
          <span className="text-caption font-semibold tracking-wide text-brand-300 uppercase">{eyebrow}</span>
          <h2 className="mt-2 font-display text-h1 text-balance">{headline}</h2>
        </div>
        <ul className="flex flex-col gap-5">
          {points.map((p) => (
            <li key={p.title} className="flex gap-3">
              <span className="flex size-10 shrink-0 items-center justify-center rounded-full bg-on-dark-10 text-brand-300"><p.icon className="size-[18px]" aria-hidden /></span>
              <span className="flex flex-col"><span className="font-semibold">{p.title}</span><span className="text-small text-on-dark-70">{p.body}</span></span>
            </li>
          ))}
        </ul>
      </aside>
      {children}
    </main>
  );
}
