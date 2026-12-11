import Image from "next/image";
import type { ReactNode } from "react";
import { cn } from "@/lib/utils";

export interface ProductImageProps {
  label: string;
  src?: string;
  alt?: string;
  ratio?: "4/5" | "1/1" | "16/9" | "auto";
  className?: string;
  children?: ReactNode;
  sizes?: string;
  priority?: boolean;
}

/** Aspect-locked frame with the striped placeholder (designs have no photography yet). */
export function ProductImage({ label, src, alt = "", ratio = "4/5", className, children, sizes = "(max-width: 640px) 50vw, 240px", priority }: ProductImageProps) {
  const aspect = { "4/5": "aspect-[4/5]", "1/1": "aspect-square", "16/9": "aspect-video", auto: "" }[ratio];
  return (
    <div className={cn("ph relative overflow-hidden rounded-md", aspect, className)}>
      {src ? (
        <Image src={src} alt={alt} fill sizes={sizes} priority={priority} className="object-cover" />
      ) : (
        <span aria-hidden className="absolute right-2.5 bottom-2.5 left-2.5 font-mono text-[10.5px] text-fg-subtle lowercase">
          {label}
        </span>
      )}
      {children}
    </div>
  );
}
