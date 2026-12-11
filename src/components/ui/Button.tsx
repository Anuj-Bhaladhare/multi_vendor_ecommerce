import Link from "next/link";
import type { ComponentProps } from "react";
import { cn } from "@/lib/utils";

export type ButtonVariant = "default" | "ink" | "secondary" | "soft" | "ghost" | "ghost-muted" | "outline" | "destructive" | "destructive-soft" | "white";
export type ButtonSize = "default" | "sm" | "xs" | "lg" | "icon" | "icon-sm";

const VARIANTS: Record<ButtonVariant, string> = {
  default: "bg-primary text-primary-fg hover:bg-primary-hover",
  ink: "bg-neutral-900 text-fg-inverse hover:bg-neutral-800",
  secondary: "bg-surface-sunken text-fg hover:bg-neutral-150",
  soft: "bg-primary-subtle text-primary hover:bg-brand-100",
  ghost: "bg-transparent text-primary hover:bg-surface-muted",
  "ghost-muted": "bg-transparent text-fg-muted hover:bg-surface-sunken hover:text-fg",
  outline: "bg-surface text-fg ring-field hover:bg-surface-muted",
  destructive: "bg-error-700 text-fg-inverse hover:bg-error-500",
  "destructive-soft": "bg-surface text-error-700 hover:bg-neutral-50",
  white: "bg-neutral-0 text-neutral-900 hover:bg-neutral-100",
};

const SIZES: Record<ButtonSize, string> = {
  default: "h-11 px-5 text-[14px] gap-2",
  lg: "h-[52px] px-6 text-[15px] gap-2",
  sm: "h-9 px-4 text-[13px] gap-1.5",
  xs: "h-8 px-3 text-[12.5px] gap-1.5",
  icon: "size-10 justify-center",
  "icon-sm": "size-9 justify-center",
};

export interface ButtonStyleProps {
  variant?: ButtonVariant;
  size?: ButtonSize;
}

export function buttonVariants({ variant = "default", size = "default" }: ButtonStyleProps = {}): string {
  return cn(
    "inline-flex shrink-0 items-center justify-center whitespace-nowrap rounded-full font-semibold transition-[background-color,color,transform,box-shadow] duration-150 ease-stoa active:scale-[0.97] disabled:pointer-events-none disabled:opacity-40 [&_svg]:size-4 [&_svg]:shrink-0",
    VARIANTS[variant],
    SIZES[size],
  );
}

export interface ButtonProps extends ComponentProps<"button">, ButtonStyleProps {}

export function Button({ variant, size, className, type = "button", ...props }: ButtonProps) {
  return <button type={type} className={cn(buttonVariants({ variant, size }), className)} {...props} />;
}

export interface ButtonLinkProps extends ComponentProps<typeof Link>, ButtonStyleProps {}

export function ButtonLink({ variant, size, className, ...props }: ButtonLinkProps) {
  return <Link className={cn(buttonVariants({ variant, size }), className)} {...props} />;
}
