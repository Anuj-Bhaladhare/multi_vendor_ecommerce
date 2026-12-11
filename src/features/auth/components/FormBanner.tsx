import { CircleAlert, CircleCheck } from "lucide-react";

export function FormBanner({ error, message }: { error?: string; message?: string }) {
  if (error)
    return <div role="alert" className="flex items-start gap-2.5 rounded-lg bg-error-50 p-3.5 text-[13.5px] text-error-800"><CircleAlert className="mt-0.5 size-4 shrink-0" aria-hidden /><span>{error}</span></div>;
  if (message)
    return <div role="status" className="flex items-start gap-2.5 rounded-lg bg-success-50 p-3.5 text-[13.5px] text-success-800"><CircleCheck className="mt-0.5 size-4 shrink-0" aria-hidden /><span>{message}</span></div>;
  return null;
}
