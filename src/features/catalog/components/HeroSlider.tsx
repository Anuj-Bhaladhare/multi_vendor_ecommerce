"use client";

import Link from "next/link";
import { useEffect, useState } from "react";
import { ArrowRight, ChevronLeft, ChevronRight } from "lucide-react";
import { cn } from "@/lib/utils";

const SLIDES = [
  { eyebrow: "12,400 independent sellers", title: "Made by many. Checked out once.", body: "Shop makers, studios and specialist stores in one cart — with one delivery promise and one return policy.", cta: "Start exploring", href: "/category/all", wrap: "bg-brand-900 text-fg-inverse", pill: "bg-on-dark-10 text-brand-200", btn: "bg-neutral-0 text-brand-900 hover:bg-neutral-100", ph: "bg-[repeating-linear-gradient(135deg,var(--on-dark-10)_0_12px,var(--on-dark-6)_12px_24px)]", img: "hero · curated product collage", dot: "bg-neutral-0", dotIdle: "bg-on-dark-20" },
  { eyebrow: "Winter Audio Week", title: "Up to 35% off headphones & speakers", body: "Sony, Bose and boutique hi-fi from 60 verified audio specialists. Ends Sunday.", cta: "Shop audio", href: "/category/electronics?q=headphones", wrap: "bg-accent-100 text-accent-900", pill: "bg-accent-200 text-accent-900", btn: "bg-neutral-900 text-fg-inverse hover:bg-neutral-800", ph: "bg-[repeating-linear-gradient(135deg,var(--accent-200)_0_12px,var(--accent-50)_12px_24px)]", img: "hero · headphones on desk", dot: "bg-fg", dotIdle: "bg-neutral-300" },
  { eyebrow: "New on Stoa", title: "Ceramics from 40 independent studios", body: "Hand-thrown mugs, vases and dinnerware — each piece shipped direct from the maker.", cta: "Meet the studios", href: "/stores/kiln-and-co-ceramics", wrap: "bg-neutral-100 text-fg", pill: "bg-surface text-primary", btn: "bg-primary text-primary-fg hover:bg-primary-hover", ph: "bg-[repeating-linear-gradient(135deg,var(--neutral-200)_0_12px,var(--neutral-50)_12px_24px)]", img: "hero · ceramics still life", dot: "bg-fg", dotIdle: "bg-neutral-300" },
];

export function HeroSlider() {
  const [i, setI] = useState(0);
  const [paused, setPaused] = useState(false);
  useEffect(() => {
    if (paused) return;
    const t = window.setInterval(() => setI((x) => (x + 1) % SLIDES.length), 7000);
    return () => window.clearInterval(t);
  }, [paused]);
  const go = (n: number) => { setPaused(true); setI((n + SLIDES.length) % SLIDES.length); };
  const s = SLIDES[i];
  return (
    <section aria-roledescription="carousel" aria-label="Featured" className={cn("relative min-h-[520px] overflow-hidden rounded-xl md:min-h-[452px]", s.wrap)} onMouseEnter={() => setPaused(true)} onMouseLeave={() => setPaused(false)}>
      <div key={i} aria-live="polite" className="grid h-full min-h-[inherit] animate-rise md:grid-cols-[1.05fr_1fr]">
        <div className="flex flex-col justify-center gap-5 px-6 pt-8 pb-16 md:p-12">
          <span className={cn("self-start rounded-full px-3 py-1.5 text-[12.5px] font-semibold", s.pill)}>{s.eyebrow}</span>
          <h1 className="text-h1 text-balance">{s.title}</h1>
          <p className="max-w-[440px] text-body-lg text-pretty opacity-80">{s.body}</p>
          <Link href={s.href} className={cn("inline-flex h-12 items-center gap-2 self-start rounded-full px-6 text-[15px] font-semibold", s.btn)}>{s.cta}<ArrowRight className="size-4" aria-hidden /></Link>
        </div>
        <div className={cn("relative m-6 hidden rounded-lg md:block", s.ph)}>
          <span className="absolute bottom-3 left-3 font-mono text-[11px] opacity-60">{s.img}</span>
        </div>
      </div>
      <div className="absolute bottom-6 left-6 flex gap-1.5 md:left-12">
        {SLIDES.map((_, k) => (
          <button key={k} type="button" onClick={() => go(k)} aria-label={`Go to slide ${k + 1}`} aria-current={k === i} className={cn("h-1.5 rounded-full transition-all", k === i ? cn("w-7", s.dot) : cn("w-1.5", s.dotIdle))} />
        ))}
      </div>
      <div className="absolute right-6 bottom-5 hidden gap-2 nav:flex">
        <button type="button" onClick={() => go(i - 1)} aria-label="Previous slide" className="flex size-10 items-center justify-center rounded-full bg-surface-glass text-fg shadow-xs"><ChevronLeft className="size-5" aria-hidden /></button>
        <button type="button" onClick={() => go(i + 1)} aria-label="Next slide" className="flex size-10 items-center justify-center rounded-full bg-surface-glass text-fg shadow-xs"><ChevronRight className="size-5" aria-hidden /></button>
      </div>
    </section>
  );
}
