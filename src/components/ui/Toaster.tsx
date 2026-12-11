"use client";

import { useEffect, useState } from "react";
import Link from "next/link";
import { CircleCheck, CircleAlert } from "lucide-react";

export interface ToastOptions {
  description?: string;
  action?: { label: string; href: string } | { label: string; onClick: () => void };
  tone?: "success" | "error";
}
interface ToastItem extends ToastOptions {
  id: number;
  title: string;
}

const ACTION = "ml-1 shrink-0 rounded-full bg-on-dark-10 px-3 py-1.5 text-[13px] font-semibold hover:bg-on-dark-20";
type Listener = (t: ToastItem) => void;
const listeners = new Set<Listener>();
let seq = 0;

/** Fire a toast from any client component. */
export function toast(title: string, opts: ToastOptions = {}): void {
  const item = { id: ++seq, title, ...opts };
  listeners.forEach((l) => l(item));
}

export function Toaster() {
  const [items, setItems] = useState<ToastItem[]>([]);
  useEffect(() => {
    const add: Listener = (t) => {
      setItems((cur) => [...cur.slice(-2), t]);
      window.setTimeout(() => setItems((cur) => cur.filter((x) => x.id !== t.id)), 2600);
    };
    listeners.add(add);
    return () => {
      listeners.delete(add);
    };
  }, []);

  return (
    <div aria-live="polite" className="pointer-events-none fixed inset-x-0 bottom-24 z-[70] flex flex-col items-center gap-2 px-4 sm:bottom-6">
      {items.map((t) => {
        const Icon = t.tone === "error" ? CircleAlert : CircleCheck;
        return (
          <div key={t.id} role="status" className="pointer-events-auto flex max-w-[min(92vw,460px)] animate-rise items-center gap-3 rounded-full bg-neutral-900 py-2.5 pr-3 pl-4 text-[14px] font-medium text-fg-inverse shadow-xl">
            <Icon className={t.tone === "error" ? "size-[17px] shrink-0 text-error-500" : "size-[17px] shrink-0 text-brand-300"} aria-hidden />
            <span className="min-w-0">
              <span className="block truncate">{t.title}</span>
              {t.description && <span className="block truncate text-[12.5px] font-normal text-on-dark-70">{t.description}</span>}
            </span>
            {t.action && "href" in t.action && (
              <Link href={t.action.href} className={ACTION}>
                {t.action.label}
              </Link>
            )}
            {t.action && "onClick" in t.action && (
              <button type="button" onClick={() => { (t.action as { onClick: () => void }).onClick(); setItems((cur) => cur.filter((x) => x.id !== t.id)); }} className={ACTION}>
                {t.action.label}
              </button>
            )}
          </div>
        );
      })}
    </div>
  );
}
