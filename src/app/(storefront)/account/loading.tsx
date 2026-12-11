import { Skeleton } from "@/components/ui/Skeleton";

export default function AccountLoading() {
  return (
    <div aria-busy="true" aria-label="Loading" className="flex flex-col gap-4">
      <Skeleton className="h-10 w-64 rounded-full" />
      <Skeleton className="h-[220px] rounded-xl" />
      <Skeleton className="h-[220px] rounded-xl" />
    </div>
  );
}
