import { formatMoney } from "@/components/marketplace/product-pricing";

export interface ProductDiscountBadgeProps {
  price: number;
  originalPrice?: number;
  currency?: "ETB" | "USD";
}

export function ProductDiscountBadge({
  price,
  originalPrice,
  currency = "ETB",
}: ProductDiscountBadgeProps) {
  if (typeof originalPrice !== "number" || originalPrice <= price) {
    return null;
  }
  const savings = originalPrice - price;
  const percent = Math.round((savings / originalPrice) * 100);

  return (
    <div className="inline-flex flex-wrap items-center gap-2 text-xs">
      <span className="text-muted-foreground line-through">
        {formatMoney(originalPrice, currency)}
      </span>
      <span className="rounded bg-amber-100 px-1.5 py-0.5 font-semibold text-warning">
        Save {percent}%
      </span>
    </div>
  );
}
