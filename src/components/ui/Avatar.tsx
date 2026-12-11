import { cn, initials as toInitials } from "@/lib/utils";

const TINTS = {
  ink: "bg-neutral-900 text-fg-inverse",
  brand: "bg-brand-100 text-brand-800",
  accent: "bg-accent-100 text-accent-900",
  neutral: "bg-neutral-150 text-neutral-800",
  info: "bg-info-50 text-info-700",
  success: "bg-success-50 text-success-700",
  subtle: "bg-primary-subtle text-primary",
} as const;

export type AvatarTint = keyof typeof TINTS;
const ROTATION: AvatarTint[] = ["brand", "accent", "neutral", "info"];

export interface AvatarProps {
  name: string;
  /** Override the initials (e.g. "K&"). */
  label?: string;
  tint?: AvatarTint;
  size?: number;
  online?: boolean;
  className?: string;
}

export function tintFor(name: string): AvatarTint {
  const h = [...name].reduce((a, c) => a + c.charCodeAt(0), 0);
  return ROTATION[h % ROTATION.length];
}

export function Avatar({ name, label, tint, size = 36, online, className }: AvatarProps) {
  return (
    <span
      className={cn(
        "relative inline-flex shrink-0 items-center justify-center rounded-full font-display font-bold",
        TINTS[tint ?? tintFor(name)],
        className,
      )}
      style={{ width: size, height: size, fontSize: Math.round(size * 0.36) }}
      aria-hidden
    >
      {label ?? toInitials(name)}
      {online && (
        <span className="absolute -right-0.5 -bottom-0.5 size-2.5 rounded-full bg-success-500 shadow-[0_0_0_2px_var(--surface)]" />
      )}
    </span>
  );
}
