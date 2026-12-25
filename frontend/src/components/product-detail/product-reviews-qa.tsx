"use client";

import { useState } from "react";
import type { ProductReview } from "@/types";
import { ProductRating } from "@/components/marketplace/product-rating";
import { EmptyState } from "@/components/feedback/empty-state";
import { Button } from "@/components/ui/button";

export interface ProductReviewsAndQAProps {
  reviews: ProductReview[];
  averageRating: number;
  reviewCount: number;
}

export function ProductReviewsAndQA({
  reviews,
  averageRating,
  reviewCount,
}: ProductReviewsAndQAProps) {
  const [tab, setTab] = useState<"reviews" | "qa">("reviews");
  const [question, setQuestion] = useState("");
  const [submittedQuestions, setSubmittedQuestions] = useState<string[]>([]);

  return (
    <section aria-labelledby="reviews-qa-heading" className="rounded-xl border border-border bg-surface p-5 space-y-4">
      <div className="flex flex-wrap items-center justify-between gap-3 border-b border-border pb-3">
        <div>
          <h2 id="reviews-qa-heading" className="text-base font-semibold">
            Customer Reviews &amp; Questions
          </h2>
          <ProductRating rating={averageRating} reviewCount={reviewCount} />
        </div>

        <div className="flex gap-2" role="tablist" aria-label="Reviews and Questions">
          <Button
            role="tab"
            aria-selected={tab === "reviews"}
            variant={tab === "reviews" ? "primary" : "outline"}
            size="sm"
            onClick={() => setTab("reviews")}
          >
            Reviews ({reviewCount})
          </Button>
          <Button
            role="tab"
            aria-selected={tab === "qa"}
            variant={tab === "qa" ? "primary" : "outline"}
            size="sm"
            onClick={() => setTab("qa")}
          >
            Questions ({submittedQuestions.length})
          </Button>
        </div>
      </div>

      {tab === "reviews" ? (
        reviews.length === 0 ? (
          <EmptyState
            title="No reviews yet"
            description="Verified buyers can submit a review after receiving this product."
          />
        ) : (
          <div className="divide-y divide-border">
            {reviews.map((rev) => (
              <article key={rev.id} className="py-3 space-y-1">
                <div className="flex items-center justify-between gap-2">
                  <p className="text-sm font-semibold text-foreground">{rev.title}</p>
                  <span className="text-xs font-medium text-accent">★ {rev.rating}/5</span>
                </div>
                <p className="text-xs text-muted-foreground">
                  By {rev.authorName} &bull; {rev.createdAt.slice(0, 10)}
                  {rev.isEdited ? " (edited)" : ""}
                </p>
                <p className="text-sm text-foreground/90">{rev.comment}</p>
              </article>
            ))}
          </div>
        )
      ) : (
        <div className="space-y-4">
          <form
            onSubmit={(e) => {
              e.preventDefault();
              const trimmed = question.trim();
              if (!trimmed) return;
              setSubmittedQuestions((prev) => [trimmed, ...prev]);
              setQuestion("");
            }}
            className="flex gap-2"
          >
            <input
              type="text"
              value={question}
              onChange={(e) => setQuestion(e.target.value)}
              placeholder="Ask the seller a question about this product..."
              aria-label="Ask a product question"
              className="h-10 flex-1 rounded-md border border-border bg-surface px-3 text-sm"
            />
            <Button type="submit" size="md">
              Ask
            </Button>
          </form>

          {submittedQuestions.length === 0 ? (
            <p className="text-xs text-muted-foreground">
              No questions asked yet. Ask about sizing, warranty, or bulk orders.
            </p>
          ) : (
            <ul className="space-y-2">
              {submittedQuestions.map((q, idx) => (
                <li key={idx} className="rounded-lg bg-surface-muted p-3 text-sm">
                  <span className="font-semibold">Q:</span> {q}
                </li>
              ))}
            </ul>
          )}
        </div>
      )}
    </section>
  );
}
