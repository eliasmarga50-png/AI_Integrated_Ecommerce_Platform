import { formatMoney } from "@/components/marketplace/product-pricing";
import { cn } from "@/lib/utils";

export interface ProductPriceDisplayProps {
  price: number;
  currency?: "ETB" | "USD";
  size?: "sm" | "md" | "lg";
  className?: string;
}

export function ProductPriceDisplay({
  price,
  currency = "ETB",
  size = "md",
  className,
}: ProductPriceDisplayProps) {
  const sizeClass =
    size === "lg" ? "text-2xl" : size === "sm" ? "text-sm" : "text-base";

  return (
    <span className={cn("font-bold tracking-tight text-foreground", sizeClass, className)}>
      {formatMoney(price, currency)}
    </span>
  );
}
