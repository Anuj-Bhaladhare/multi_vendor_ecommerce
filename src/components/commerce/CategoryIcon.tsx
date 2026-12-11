import { Baby, BookOpen, Dumbbell, Gem, Laptop, Puzzle, Shirt, Smartphone, Sofa, Sparkles, type LucideProps } from "lucide-react";
import type { CategoryIconKey } from "@/features/catalog/types";

const MAP = { shirt: Shirt, baby: Baby, sparkles: Sparkles, smartphone: Smartphone, laptop: Laptop, sofa: Sofa, "book-open": BookOpen, dumbbell: Dumbbell, puzzle: Puzzle, gem: Gem } as const;

export interface CategoryIconProps extends LucideProps {
  icon: CategoryIconKey;
}

export function CategoryIcon({ icon, ...props }: CategoryIconProps) {
  const Icon = MAP[icon];
  return <Icon aria-hidden {...props} />;
}

export const CATEGORY_TINTS = [
  "bg-accent-100 text-accent-700",
  "bg-brand-50 text-brand-700",
  "bg-info-50 text-info-700",
  "bg-error-50 text-error-700",
  "bg-neutral-100 text-neutral-700",
];
