import { ProductRating } from "@/components/marketplace/product-rating";

export interface ProductRatingSummaryProps {
  averageRating: number;
  reviewCount: number;
}

export function ProductRatingSummary({
  averageRating,
  reviewCount,
}: ProductRatingSummaryProps) {
  return (
    <div className="flex items-center gap-2">
      <ProductRating rating={averageRating} reviewCount={reviewCount} />
      <span className="text-xs text-muted-foreground">
        {reviewCount === 1 ? "1 customer review" : `${reviewCount} customer reviews`}
      </span>
    </div>
  );
}
