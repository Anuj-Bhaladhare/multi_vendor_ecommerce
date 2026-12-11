"use client";

import { useState } from "react";
import { Info } from "lucide-react";
import { EMAIL_RE } from "@/features/auth/validation";

export function NewsletterForm() {
  const [email, setEmail] = useState("");
  const [error, setError] = useState(false);
  const [notice, setNotice] = useState(false);
  return (
    <form
      noValidate
      onSubmit={(e) => {
        e.preventDefault();
        if (!EMAIL_RE.test(email.trim())) return setError(true);
        setNotice(true);
      }}
      className="flex flex-col gap-2"
    >
      <div className="flex h-12 items-center rounded-full bg-on-dark-10 p-1 pl-4 focus-within:shadow-[0_0_0_2px_var(--ring)]">
        <label htmlFor="newsletter-email" className="sr-only">Email address</label>
        <input id="newsletter-email" type="email" value={email} onChange={(e) => { setEmail(e.target.value); setError(false); setNotice(false); }} placeholder="you@email.com" aria-invalid={error || undefined} aria-describedby={error ? "newsletter-error" : undefined} className="min-w-0 flex-1 bg-transparent text-[14px] text-fg-inverse outline-none placeholder:text-neutral-400" />
        <button type="submit" className="h-10 shrink-0 rounded-full bg-neutral-0 px-4 text-[13.5px] font-semibold text-neutral-900 hover:bg-neutral-100">Subscribe</button>
      </div>
      {error && <span id="newsletter-error" role="alert" className="text-[12.5px] text-error-500">Enter a valid email address.</span>}
      {notice && <span role="status" className="flex items-start gap-1.5 text-[12.5px] text-neutral-300"><Info className="mt-px size-3.5 shrink-0" aria-hidden />Newsletter sign-up isn’t connected yet — no email service is configured, so you weren’t subscribed.</span>}
    </form>
  );
}
