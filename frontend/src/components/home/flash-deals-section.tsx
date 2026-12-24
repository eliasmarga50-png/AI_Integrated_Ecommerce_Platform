import Link from "next/link";
import { Flame } from "lucide-react";
import type { Product } from "@/types";
import { ProductCard } from "@/components/marketplace/product-card";

export interface FlashDealSectionProps {
  products: Product[];
  onAddToCart?: (product: Product) => void;
}

export function FlashDealSection({ products, onAddToCart }: FlashDealSectionProps) {
  const discounted = products.filter(
    (item) => typeof item.originalPrice === "number" && item.originalPrice > item.price
  );
  const displayItems = discounted.length > 0 ? discounted : products.slice(0, 4);
  if (displayItems.length === 0) return null;

  return (
    <section
      aria-labelledby="flash-deals-heading"
      className="rounded-2xl border border-amber-200 bg-amber-50/50 p-5 sm:p-6 space-y-4"
    >
      <div className="flex flex-wrap items-center justify-between gap-2">
        <div className="flex items-center gap-2">
          <span className="flex h-8 w-8 items-center justify-center rounded-lg bg-accent text-white">
            <Flame className="h-4 w-4" aria-hidden="true" />
          </span>
          <div>
            <h2 id="flash-deals-heading" className="text-lg font-bold text-foreground">
              Flash Deals
            </h2>
            <p className="text-xs text-muted-foreground">Limited-stock offers from active sellers</p>
          </div>
        </div>
        <Link href="/products?sort=popular" className="text-xs font-semibold text-warning hover:underline">
          See all deals →
        </Link>
      </div>

      <div className="grid grid-cols-1 gap-4 sm:grid-cols-2 lg:grid-cols-4">
        {displayItems.slice(0, 4).map((product) => (
          <ProductCard key={product.id} product={product} onAddToCart={onAddToCart} />
        ))}
      </div>
    </section>
  );
}
