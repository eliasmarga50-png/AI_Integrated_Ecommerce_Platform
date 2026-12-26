import Link from "next/link";
import type { CustomerReviewItem } from "@/lib/api/dashboards";
import { EmptyState } from "@/components/feedback/empty-state";

export function CustomerReviewManager({ reviews }: { reviews: CustomerReviewItem[] }) {
  return (
    <section aria-labelledby="cust-reviews-heading" className="rounded-xl border border-border bg-surface p-5 space-y-3">
      <h2 id="cust-reviews-heading" className="text-base font-semibold">
        My Product Reviews ({reviews.length})
      </h2>
      {reviews.length === 0 ? (
        <EmptyState
          title="No reviews submitted yet"
          description="Your product reviews will appear here after you rate purchased items."
        />
      ) : (
        <div className="divide-y divide-border">
          {reviews.map((rev) => (
            <article key={rev.id} className="py-3 space-y-1">
              <div className="flex items-center justify-between gap-2">
                <Link
                  href={`/products/${encodeURIComponent(rev.productSlug)}`}
                  className="text-sm font-semibold text-primary hover:underline"
                >
                  {rev.productName}
                </Link>
                <span className="text-xs font-semibold text-accent">★ {rev.rating}/5</span>
              </div>
              <p className="text-xs font-medium text-foreground">{rev.title}</p>
              <p className="text-xs text-muted-foreground">{rev.comment}</p>
            </article>
          ))}
        </div>
      )}
    </section>
  );
}
