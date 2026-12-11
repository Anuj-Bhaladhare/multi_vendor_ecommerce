import { CircleCheck, MessageSquareText, Store, ThumbsUp } from "lucide-react";
import type { Review } from "@/features/reviews/types";
import { Stars } from "@/components/commerce/Rating";
import { Avatar } from "@/components/ui/Avatar";
import { EmptyState } from "@/components/data/EmptyState";
import { fmtDate, num } from "@/lib/format";

export function ReviewSummary({ rating, total, breakdown }: { rating: number; total: number; breakdown: { stars: number; count: number }[] }) {
  return (
    <div className="flex flex-col gap-4 sm:flex-row sm:items-center sm:gap-8">
      <div className="flex items-center gap-3">
        <span className="font-display text-[48px] leading-none font-semibold tabular-nums">{rating.toFixed(1)}</span>
        <span className="flex flex-col gap-1"><Stars value={rating} /><span className="text-small text-fg-muted">{num(total)} verified reviews</span></span>
      </div>
      <ul className="flex flex-1 flex-col gap-1.5" aria-label="Rating breakdown">
        {breakdown.map((b) => (
          <li key={b.stars} className="flex items-center gap-3 text-[13px]">
            <span className="w-3 tabular-nums">{b.stars}</span>
            <span className="h-1.5 flex-1 overflow-hidden rounded-full bg-surface-sunken"><span className="block h-full rounded-full bg-accent-500" style={{ width: `${total ? (b.count / total) * 100 : 0}%` }} /></span>
            <span className="w-12 text-right text-fg-muted tabular-nums">{num(b.count)}</span>
          </li>
        ))}
      </ul>
    </div>
  );
}

export function ReviewList({ reviews, seller }: { reviews: Review[]; seller: string }) {
  if (!reviews.length)
    return <EmptyState icon={MessageSquareText} title="No reviews yet" description={`Reviews come only from verified buyers. Bought this from ${seller}? You can review it from your orders.`} />;
  return (
    <ul className="flex flex-col">
      {reviews.map((r) => (
        <li key={r.id} className="flex flex-col gap-2.5 py-5 divider-b last:shadow-none">
          <div className="flex items-center gap-3">
            <Avatar name={r.customerName} size={36} />
            <span className="min-w-0 flex-1">
              <span className="block text-[14px] font-semibold">{r.customerName}</span>
              <span className="flex items-center gap-1 text-[12.5px] text-fg-muted"><CircleCheck className="size-3.5 text-success-700" aria-hidden />Verified purchase · {r.variant}</span>
            </span>
            <span className="text-[12.5px] text-fg-subtle">{fmtDate(r.date)}</span>
          </div>
          <Stars value={r.rating} />
          <p className="text-[15px] font-semibold">{r.title}</p>
          <p className="text-[14.5px] text-pretty text-fg-muted">{r.body}</p>
          {r.reply && (
            <div className="rounded-md bg-surface-muted p-3 text-[13.5px]">
              <span className="flex items-center gap-1.5 font-semibold"><Store className="size-3.5" aria-hidden />{seller} replied</span>
              <span className="mt-1 block text-fg-muted">{r.reply}</span>
            </div>
          )}
          <span className="flex items-center gap-1.5 text-[13px] text-fg-muted"><ThumbsUp className="size-3.5" aria-hidden />Helpful · {r.helpful}</span>
        </li>
      ))}
    </ul>
  );
}
