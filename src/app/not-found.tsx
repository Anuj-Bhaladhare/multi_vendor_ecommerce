import Link from "next/link";
import { SearchX } from "lucide-react";
import { EmptyState } from "@/components/data/EmptyState";

export default function NotFound() {
  return (
    <main className="flex min-h-dvh items-center justify-center p-6">
      <EmptyState icon={SearchX} title="We couldn’t find that page" description="The link may be broken, or the item was removed by its seller." action={<Link href="/" className="h-10 rounded-full bg-primary px-5 pt-2.5 text-[14px] font-semibold text-primary-fg">Back to home</Link>} />
    </main>
  );
}
