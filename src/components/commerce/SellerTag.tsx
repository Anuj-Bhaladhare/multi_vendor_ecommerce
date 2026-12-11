import Link from "next/link";
import { BadgeCheck, Store } from "lucide-react";
import { cn } from "@/lib/utils";

export interface SellerTagProps {
  name: string;
  /** Store slug — renders a link to the store page when given. */
  slug?: string;
  verified?: boolean;
  className?: string;
  size?: "sm" | "md";
}

/** Every product shows its seller: store icon + name. */
export function SellerTag({ name, slug, verified, className, size = "sm" }: SellerTagProps) {
  const content = (
    <>
      <Store className={cn("shrink-0", size === "sm" ? "size-[13px]" : "size-[15px]")} aria-hidden />
      <span className="truncate">{name}</span>
      {verified && <BadgeCheck className="size-[13px] shrink-0 text-primary" aria-label="Verified seller" />}
    </>
  );
  const cls = cn("inline-flex min-w-0 items-center gap-[5px] text-fg-muted", size === "sm" ? "text-[12px]" : "text-[13.5px] font-medium", className);
  return slug ? (
    <Link href={`/stores/${slug}`} className={cn(cls, "hover:text-primary")}>
      {content}
    </Link>
  ) : (
    <span className={cls}>{content}</span>
  );
}
