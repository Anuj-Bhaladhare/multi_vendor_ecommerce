import { useId, type ComponentProps, type ReactNode } from "react";
import { ChevronDown, CircleAlert, Search } from "lucide-react";
import { cn } from "@/lib/utils";

const FIELD =
  "h-[46px] w-full rounded-[var(--radius-sm)] bg-surface px-3.5 text-[14px] text-fg ring-field outline-none transition-shadow duration-150 focus:ring-field-focus aria-[invalid=true]:ring-field-error disabled:opacity-50";

export interface FieldProps {
  label: ReactNode;
  htmlFor?: string;
  required?: boolean;
  hint?: ReactNode;
  error?: string;
  counter?: ReactNode;
  className?: string;
  children: ReactNode;
  labelAside?: ReactNode;
}

export function Field({ label, htmlFor, required, hint, error, counter, className, children, labelAside }: FieldProps) {
  return (
    <div className={cn("flex min-w-0 flex-col gap-2", className)}>
      <div className="flex items-center justify-between gap-2">
        <label htmlFor={htmlFor} className="text-[14px] font-semibold text-fg">
          {label}
          {required && <span className="ml-0.5 text-error-500" aria-hidden>*</span>}
        </label>
        {labelAside}
      </div>
      {children}
      {(error || hint || counter) && (
        <div className="flex items-start justify-between gap-3">
          {error ? <FieldError id={htmlFor ? `${htmlFor}-error` : undefined}>{error}</FieldError> : hint ? <p className="text-[12.5px] text-pretty text-fg-subtle">{hint}</p> : <span />}
          {counter && <span className="shrink-0 text-[12px] tabular-nums text-fg-subtle">{counter}</span>}
        </div>
      )}
    </div>
  );
}

export function FieldError({ children, id }: { children: ReactNode; id?: string }) {
  return (
    <p id={id} role="alert" className="flex items-center gap-1.5 text-[12.5px] text-error-700">
      <CircleAlert className="size-[13px] shrink-0" aria-hidden />
      {children}
    </p>
  );
}

export interface InputProps extends ComponentProps<"input"> {
  invalid?: boolean;
}

export function Input({ className, invalid, ...props }: InputProps) {
  return <input aria-invalid={invalid || undefined} className={cn(FIELD, className)} {...props} />;
}

export interface TextareaProps extends ComponentProps<"textarea"> {
  invalid?: boolean;
}

export function Textarea({ className, invalid, ...props }: TextareaProps) {
  return <textarea aria-invalid={invalid || undefined} className={cn(FIELD, "min-h-[110px] resize-y py-3 leading-normal", className)} {...props} />;
}

export interface SelectProps extends ComponentProps<"select"> {
  invalid?: boolean;
  wrapperClassName?: string;
  size?: never;
  compact?: boolean;
}

export function Select({ className, wrapperClassName, invalid, compact, children, ...props }: SelectProps) {
  return (
    <span className={cn("relative block min-w-0", wrapperClassName)}>
      <select
        aria-invalid={invalid || undefined}
        className={cn(FIELD, "appearance-none pr-10", compact && "h-10 rounded-full bg-surface-sunken pl-4 shadow-none font-medium", className)}
        {...props}
      >
        {children}
      </select>
      <ChevronDown aria-hidden className="pointer-events-none absolute top-1/2 right-3.5 size-4 -translate-y-1/2 text-fg-subtle" />
    </span>
  );
}

export interface SearchInputProps extends ComponentProps<"input"> {
  wrapperClassName?: string;
}

/** Search pill (InputGroup): sunken, full radius, leading icon. */
export function SearchInput({ className, wrapperClassName, ...props }: SearchInputProps) {
  return (
    <span className={cn("relative flex min-w-0 items-center", wrapperClassName)}>
      <Search aria-hidden className="pointer-events-none absolute left-3.5 size-4 text-fg-subtle" />
      <input
        type="search"
        className={cn(
          "h-10 w-full rounded-full bg-surface-sunken pr-4 pl-10 text-[14px] outline-none transition-shadow focus:shadow-[0_0_0_2px_var(--ring)]",
          className,
        )}
        {...props}
      />
    </span>
  );
}

export interface CheckboxProps extends Omit<ComponentProps<"input">, "type"> {
  label: ReactNode;
  description?: ReactNode;
}

export function Checkbox({ label, description, className, id, ...props }: CheckboxProps) {
  const auto = useId();
  const cid = id ?? auto;
  return (
    <label htmlFor={cid} className={cn("flex cursor-pointer items-start gap-2.5 text-[14px]", className)}>
      <input id={cid} type="checkbox" className="mt-0.5 size-[18px] shrink-0 accent-[var(--primary)]" {...props} />
      <span className="min-w-0">
        <span className="font-medium text-fg">{label}</span>
        {description && <span className="block text-small text-fg-muted">{description}</span>}
      </span>
    </label>
  );
}

export interface SwitchProps extends Omit<ComponentProps<"input">, "type"> {
  label: string;
}

export function Switch({ label, className, ...props }: SwitchProps) {
  return (
    <label className={cn("relative inline-flex cursor-pointer items-center", className)}>
      <input type="checkbox" role="switch" aria-label={label} className="peer sr-only" {...props} />
      <span className="h-6 w-[42px] rounded-full bg-neutral-300 transition-colors duration-150 peer-checked:bg-primary peer-focus-visible:shadow-[0_0_0_2px_var(--ring)]" />
      <span className="absolute left-[3px] size-[18px] rounded-full bg-surface shadow-xs transition-transform duration-200 ease-stoa peer-checked:translate-x-[18px]" />
    </label>
  );
}
