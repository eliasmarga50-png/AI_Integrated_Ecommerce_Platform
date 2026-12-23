import Link from "next/link";
import { ShieldCheck, ShoppingCart } from "lucide-react";
import type { Product } from "@/types";
import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import { Card, CardContent } from "@/components/ui/card";
import { ProductPricing } from "@/components/marketplace/product-pricing";
import { ProductRating } from "@/components/marketplace/product-rating";

export interface ProductCardProps {
  product: Product;
  onAddToCart?: (product: Product) => void;
}

export function ProductCard({ product, onAddToCart }: ProductCardProps) {
  const primaryImage = product.images.find((img) => img.isPrimary) ?? product.images[0];

  return (
    <Card className="group flex flex-col overflow-hidden transition-shadow hover:shadow-md">
      <Link href={`/products/${product.slug}`} className="relative block aspect-[4/3] bg-surface-muted">
        {primaryImage ? (
          <img
            src={primaryImage.url}
            alt={primaryImage.altText || product.name}
            loading="lazy"
            className="h-full w-full object-cover transition-transform duration-300 group-hover:scale-105"
          />
        ) : (
          <div className="flex h-full items-center justify-center text-xs text-muted-foreground">
            No image available
          </div>
        )}
        {!product.isAvailable || product.stock <= 0 ? (
          <Badge variant="danger" className="absolute top-2 left-2">
            Out of stock
          </Badge>
        ) : null}
      </Link>

      <CardContent className="flex flex-1 flex-col justify-between gap-3 p-4">
        <div className="space-y-1.5">
          {product.shop ? (
            <div className="flex items-center gap-1 text-xs text-muted-foreground">
              <span className="truncate">{product.shop.name}</span>
              {product.shop.isVerified ? (
                <ShieldCheck className="h-3.5 w-3.5 shrink-0 text-primary" aria-label="Verified seller" />
              ) : null}
            </div>
          ) : null}

          <Link
            href={`/products/${product.slug}`}
            className="line-clamp-2 text-sm font-semibold text-foreground hover:text-primary"
          >
            {product.name}
          </Link>
        </div>

        <div className="flex items-center justify-between gap-2 pt-1">
          <div className="space-y-1">
            <ProductPricing
              price={product.price}
              originalPrice={product.originalPrice}
              currency={product.currency}
            />
            <ProductRating rating={product.averageRating} reviewCount={product.reviewCount} />
          </div>
          {onAddToCart ? (
            <Button
              size="sm"
              disabled={!product.isAvailable || product.stock <= 0}
              onClick={() => onAddToCart(product)}
              aria-label={`Add ${product.name} to cart`}
            >
              <ShoppingCart className="h-4 w-4" aria-hidden="true" />
              <span>Add</span>
            </Button>
          ) : null}
        </div>
      </CardContent>
    </Card>
  );
}
