import { ProductCardSkeleton } from "@/components/commerce/ProductCard";
import { Skeleton } from "@/components/ui/Skeleton";

export default function StorefrontLoading() {
  return (
    <div aria-busy="true" aria-label="Loading" className="mx-auto flex max-w-page flex-col gap-6 px-[var(--gutter)] py-6">
      <Skeleton className="h-10 w-72 rounded-full" />
      <div className="grid grid-cols-2 gap-4 md:grid-cols-3 nav:grid-cols-4">
        {Array.from({ length: 8 }, (_, i) => <ProductCardSkeleton key={i} />)}
      </div>
    </div>
  );
}
