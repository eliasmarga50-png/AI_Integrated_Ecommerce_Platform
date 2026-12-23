import { cn } from "@/lib/utils";

export interface ProductPricingProps {
  price: number;
  originalPrice?: number;
  currency?: "ETB" | "USD";
  className?: string;
}

export function formatMoney(amount: number, currency: string = "ETB"): string {
  return `${currency} ${amount.toLocaleString("en-US", {
    minimumFractionDigits: 2,
    maximumFractionDigits: 2,
  })}`;
}

export function ProductPricing({
  price,
  originalPrice,
  currency = "ETB",
  className,
}: ProductPricingProps) {
  const hasDiscount = typeof originalPrice === "number" && originalPrice > price;
  const discountPercent = hasDiscount
    ? Math.round(((originalPrice - price) / originalPrice) * 100)
    : 0;

  return (
    <div className={cn("flex flex-wrap items-baseline gap-2", className)}>
      <span className="text-base font-bold text-foreground">{formatMoney(price, currency)}</span>
      {hasDiscount ? (
        <>
          <span className="text-xs text-muted-foreground line-through">
            {formatMoney(originalPrice, currency)}
          </span>
          <span className="rounded bg-amber-100 px-1.5 py-0.5 text-[11px] font-semibold text-warning">
            -{discountPercent}%
          </span>
        </>
      ) : null}
    </div>
  );
}
