import { Star } from "lucide-react";
import { cn } from "@/lib/utils";

export interface ProductRatingProps {
  rating: number;
  reviewCount: number;
  className?: string;
}

export function ProductRating({ rating, reviewCount, className }: ProductRatingProps) {
  const clamped = Math.max(0, Math.min(5, rating));
  const fullStars = Math.round(clamped);

  return (
    <div
      className={cn("inline-flex items-center gap-1.5 text-xs", className)}
      aria-label={`Rated ${clamped.toFixed(1)} out of 5 from ${reviewCount} reviews`}
    >
      <div className="flex items-center text-accent" aria-hidden="true">
        {[1, 2, 3, 4, 5].map((star) => (
          <Star
            key={star}
            className={cn("h-3.5 w-3.5", star <= fullStars ? "fill-accent" : "text-slate-300")}
          />
        ))}
      </div>
      <span className="font-medium text-foreground">{clamped.toFixed(1)}</span>
      <span className="text-muted-foreground">({reviewCount})</span>
    </div>
  );
}
