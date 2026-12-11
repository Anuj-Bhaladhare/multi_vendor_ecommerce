"use client";

import { useActionState, useState } from "react";
import { Eye, EyeOff } from "lucide-react";
import { Button } from "@/components/ui/Button";
import { Card } from "@/components/ui/Card";
import { Field, Input } from "@/components/ui/Field";
import { changePassword, type FormState } from "@/features/auth/actions";
import { FormBanner } from "@/features/auth/components/FormBanner";
import { passwordStrength } from "@/features/auth/validation";
import { cn } from "@/lib/utils";

export function VendorPasswordForm() {
  const [state, action, pending] = useActionState(changePassword, { ok: false } as FormState<"current" | "password" | "confirm">);
  const [pw, setPw] = useState("");
  const e = state.errors ?? {};
  const strength = passwordStrength(pw);
  return (
    <Card className="flex max-w-[640px] flex-col gap-5">
      <div>
        <h2 className="text-h4">Change password</h2>
        <p className="text-small text-fg-muted">Changing it signs you out on every other device.</p>
      </div>
      <FormBanner error={state.formError} message={state.ok ? state.message : undefined} />
      <form action={action} noValidate className="flex flex-col gap-4">
        <Secret id="vp-current" name="current" label="Current password" autoComplete="current-password" error={e.current} />
        <Secret id="vp-new" name="password" label="New password" autoComplete="new-password" error={e.password} onValue={setPw} hint="At least 8 characters with a number and a letter." />
        {pw && (
          <div className="flex items-center gap-3" aria-live="polite">
            <span className="flex flex-1 gap-1">{[1, 2, 3, 4].map((i) => <span key={i} className={cn("h-1.5 flex-1 rounded-full", i <= strength.score ? (strength.score >= 3 ? "bg-success-500" : "bg-warning-500") : "bg-neutral-200")} />)}</span>
            <span className="text-[12.5px] font-semibold text-fg-muted">{strength.label}</span>
          </div>
        )}
        <Secret id="vp-confirm" name="confirm" label="Confirm password" autoComplete="new-password" error={e.confirm} />
        <div className="flex justify-end pt-2">
          <Button type="submit" disabled={pending}>{pending ? "Updating…" : "Update password"}</Button>
        </div>
      </form>
    </Card>
  );
}

function Secret({ id, name, label, autoComplete, error, hint, onValue }: { id: string; name: string; label: string; autoComplete: string; error?: string; hint?: string; onValue?: (v: string) => void }) {
  const [show, setShow] = useState(false);
  return (
    <Field label={label} htmlFor={id} required error={error} hint={hint}>
      <div className="relative">
        <Input id={id} name={name} type={show ? "text" : "password"} autoComplete={autoComplete} invalid={!!error} onChange={(e) => onValue?.(e.target.value)} className="pr-12" />
        <button type="button" onClick={() => setShow((s) => !s)} aria-label={show ? `Hide ${label.toLowerCase()}` : `Show ${label.toLowerCase()}`} className="absolute top-1/2 right-1.5 flex size-9 -translate-y-1/2 items-center justify-center rounded-full text-fg-muted hover:bg-surface-sunken">
          {show ? <EyeOff className="size-4" aria-hidden /> : <Eye className="size-4" aria-hidden />}
        </button>
      </div>
    </Field>
  );
}
