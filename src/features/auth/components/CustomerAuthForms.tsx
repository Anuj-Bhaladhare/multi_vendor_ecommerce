"use client";

import Link from "next/link";
import { useActionState, useState } from "react";
import { ArrowLeft, Lock, Mail, UserRound } from "lucide-react";
import { IconInput } from "@/components/forms/IconInput";
import { Button } from "@/components/ui/Button";
import { cn } from "@/lib/utils";
import { registerCustomer, requestPasswordReset, signIn, type FormState } from "../actions";
import { passwordStrength } from "../validation";
import { FormBanner } from "./FormBanner";

const INITIAL: FormState = { ok: false };

function Card({ title, sub, children, footer }: { title: string; sub: string; children: React.ReactNode; footer: React.ReactNode }) {
  return (
    <section aria-labelledby="auth-title" className="flex flex-col gap-6 rounded-2xl bg-surface p-6 shadow-md sm:p-10">
      <div>
        <h1 id="auth-title" className="text-h1">{title}</h1>
        <p className="mt-1.5 text-fg-muted text-pretty">{sub}</p>
      </div>
      {children}
      <div className="text-center text-[14px] text-fg-muted">{footer}</div>
    </section>
  );
}

export function LoginForm({ registerHref = "/register", audience = "customer" }: { registerHref?: string; audience?: "customer" | "vendor" }) {
  const [mode, setMode] = useState<"login" | "reset">("login");
  const [state, action, pending] = useActionState(signIn, INITIAL);
  const [resetState, resetAction, resetPending] = useActionState(requestPasswordReset, INITIAL);

  if (mode === "reset")
    return (
      <Card title="Reset your password" sub="Enter the email you use for Stoa and we’ll send a reset link." footer={<button type="button" onClick={() => setMode("login")} className="inline-flex items-center gap-1 font-semibold text-primary"><ArrowLeft className="size-4" aria-hidden />Back to log in</button>}>
        <FormBanner error={resetState.formError} message={resetState.message} />
        <form action={resetAction} noValidate className="flex flex-col gap-5">
          <IconInput id="reset-email" name="email" type="email" label="Email" icon={Mail} placeholder="you@example.com" autoComplete="email" error={resetState.errors?.email} required />
          <Button type="submit" size="lg" disabled={resetPending} aria-busy={resetPending}>{resetPending ? "Sending…" : "Send reset link"}</Button>
        </form>
      </Card>
    );

  return (
    <Card
      title={audience === "vendor" ? "Seller log in" : "Welcome back"}
      sub={audience === "vendor" ? "Manage products, orders and payouts in your Seller hub." : "Log in to track orders, manage addresses and check out faster."}
      footer={<>{audience === "vendor" ? "New to selling on Stoa?" : "New to Stoa?"} <Link href={registerHref} className="font-semibold text-primary hover:text-primary-hover">{audience === "vendor" ? "Open your store" : "Create an account"}</Link></>}
    >
      <FormBanner error={state.formError} message={state.message} />
      <form action={action} noValidate className="flex flex-col gap-5">
        <input type="hidden" name="audience" value={audience} />
        <IconInput id="login-email" name="email" type="email" label="Email" icon={Mail} placeholder="you@example.com" autoComplete="email" error={state.errors?.email} required />
        <IconInput id="login-password" name="password" type="password" label="Password" icon={Lock} placeholder="Your password" autoComplete="current-password" error={state.errors?.password} revealable required
          labelAside={<button type="button" onClick={() => setMode("reset")} className="text-[13px] font-semibold text-primary hover:text-primary-hover">Forgot password?</button>} />
        <Button type="submit" size="lg" disabled={pending} aria-busy={pending}>{pending ? "Logging in…" : "Log in"}</Button>
      </form>
    </Card>
  );
}

export function RegisterForm() {
  const [state, action, pending] = useActionState(registerCustomer, INITIAL);
  const [pw, setPw] = useState("");
  const strength = passwordStrength(pw);
  return (
    <Card title="Create your Stoa account" sub="One account to shop every independent seller on Stoa." footer={<>Already have an account? <Link href="/login" className="font-semibold text-primary hover:text-primary-hover">Log in</Link></>}>
      <FormBanner error={state.formError} message={state.message} />
      <form action={action} noValidate className="flex flex-col gap-5">
        <IconInput id="reg-name" name="name" label="Full name" icon={UserRound} placeholder="e.g. Jordan Ellis" autoComplete="name" error={state.errors?.name} required />
        <IconInput id="reg-email" name="email" type="email" label="Email" icon={Mail} placeholder="you@example.com" autoComplete="email" error={state.errors?.email} required />
        <div className="flex flex-col gap-2">
          <IconInput id="reg-password" name="password" type="password" label="Password" icon={Lock} placeholder="At least 8 characters" autoComplete="new-password" error={state.errors?.password} revealable required value={pw} onChange={(e) => setPw(e.target.value)} />
          {pw && (
            <div className="flex items-center gap-3" aria-live="polite">
              <div className="grid flex-1 grid-cols-4 gap-1" aria-hidden>
                {[1, 2, 3, 4].map((i) => <span key={i} className={cn("h-1 rounded-full", i <= strength.score ? (strength.score <= 1 ? "bg-error-500" : strength.score === 2 ? "bg-warning-500" : "bg-success-500") : "bg-surface-sunken")} />)}
              </div>
              <span className="text-[12px] font-semibold text-fg-muted">Strength: {strength.label}</span>
            </div>
          )}
        </div>
        <p className="text-[12.5px] text-fg-subtle">By creating an account you agree to Stoa’s Terms and Privacy Policy.</p>
        <Button type="submit" size="lg" disabled={pending} aria-busy={pending}>{pending ? "Creating account…" : "Create account"}</Button>
      </form>
    </Card>
  );
}
