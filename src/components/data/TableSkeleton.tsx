import { Skeleton } from "@/components/ui/Skeleton";

export function TableSkeleton({ rows = 8, withFilters = false, withStats = 0 }: { rows?: number; withFilters?: boolean; withStats?: number }) {
  return (
    <div aria-busy="true" aria-label="Loading" className="flex flex-col gap-6">
      {withStats > 0 && (
        <div className="grid grid-cols-2 gap-3 lg:grid-cols-4">
          {Array.from({ length: withStats }, (_, i) => <Skeleton key={i} className="h-[92px] rounded-lg" />)}
        </div>
      )}
      {withFilters && <Skeleton className="h-[140px] rounded-lg" />}
      <div className="rounded-lg bg-surface p-4 shadow-sm sm:p-6">
        <div className="mb-5 flex items-center justify-between gap-4">
          <Skeleton className="h-6 w-48 rounded-full" />
          <Skeleton className="h-10 w-64 rounded-full" />
        </div>
        <div className="flex flex-col gap-3">
          {Array.from({ length: rows }, (_, i) => (
            <div key={i} className="flex items-center gap-4">
              <Skeleton className="size-10 shrink-0 rounded-sm" />
              <Skeleton className="h-3.5 flex-1 rounded-full" />
              <Skeleton className="hidden h-3.5 w-24 rounded-full sm:block" />
              <Skeleton className="h-6 w-20 rounded-full" />
            </div>
          ))}
        </div>
      </div>
    </div>
  );
}

export function PageSkeleton() {
  return (
    <div aria-busy="true" aria-label="Loading" className="flex flex-col gap-6">
      <div className="flex flex-col gap-2">
        <Skeleton className="h-8 w-72 rounded-full" />
        <Skeleton className="h-4 w-96 max-w-full rounded-full" />
      </div>
      <TableSkeleton withStats={4} />
    </div>
  );
}
