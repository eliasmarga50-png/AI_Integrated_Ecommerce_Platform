import Link from "next/link";
import { ShoppingCart } from "lucide-react";
import type { Product } from "@/types";
import { Button } from "@/components/ui/button";
import { ProductImageFallback } from "@/components/marketplace/product-image-fallback";
import { ProductPricing } from "@/components/marketplace/product-pricing";
import { ProductRating } from "@/components/marketplace/product-rating";

export interface ProductListItemProps {
  product: Product;
  onAddToCart?: (product: Product) => void;
}

export function ProductListItem({ product, onAddToCart }: ProductListItemProps) {
  const primaryImage = product.images.find((img) => img.isPrimary) ?? product.images[0];

  return (
    <article className="flex flex-col gap-4 rounded-xl border border-border bg-surface p-4 transition-shadow hover:shadow-sm sm:flex-row">
      <Link
        href={`/products/${product.slug}`}
        className="relative block h-44 w-full shrink-0 overflow-hidden rounded-lg bg-surface-muted sm:h-36 sm:w-44"
      >
        <ProductImageFallback src={primaryImage?.url} alt={primaryImage?.altText || product.name} />
      </Link>

      <div className="flex flex-1 flex-col justify-between gap-3">
        <div className="space-y-1.5">
          <Link
            href={`/products/${product.slug}`}
            className="text-base font-semibold text-foreground hover:text-primary"
          >
            {product.name}
          </Link>
          <p className="line-clamp-2 text-xs text-muted-foreground sm:text-sm">
            {product.description}
          </p>
          <ProductRating rating={product.averageRating} reviewCount={product.reviewCount} />
        </div>

        <div className="flex flex-wrap items-center justify-between gap-3">
          <ProductPricing
            price={product.price}
            originalPrice={product.originalPrice}
            currency={product.currency}
          />
          {onAddToCart ? (
            <Button
              size="sm"
              disabled={!product.isAvailable || product.stock <= 0}
              onClick={() => onAddToCart(product)}
            >
              <ShoppingCart className="h-4 w-4" aria-hidden="true" />
              <span>Add to cart</span>
            </Button>
          ) : null}
        </div>
      </div>
    </article>
  );
}
