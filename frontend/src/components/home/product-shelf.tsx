import Link from "next/link";
import type { Product } from "@/types";
import { ProductCard } from "@/components/marketplace/product-card";
import { ResponsiveProductGrid } from "@/components/marketplace/responsive-product-grid";
import { EmptyState } from "@/components/feedback/empty-state";

export interface ProductShelfProps {
  id: string;
  title: string;
  subtitle?: string;
  viewAllHref?: string;
  viewAllLabel?: string;
  products: Product[];
  emptyTitle?: string;
  emptyDescription?: string;
  onAddToCart?: (product: Product) => void;
}

export function ProductShelf({
  id,
  title,
  subtitle,
  viewAllHref = "/products",
  viewAllLabel = "View all →",
  products,
  emptyTitle = "No products available",
  emptyDescription = "Check back soon for new marketplace listings.",
  onAddToCart,
}: ProductShelfProps) {
  return (
    <section aria-labelledby={id} className="space-y-4">
      <div className="flex flex-wrap items-end justify-between gap-2">
        <div>
          <h2 id={id} className="text-lg font-bold tracking-tight sm:text-xl">
            {title}
          </h2>
          {subtitle ? <p className="text-xs text-muted-foreground sm:text-sm">{subtitle}</p> : null}
        </div>
        <Link href={viewAllHref} className="text-xs font-semibold text-primary hover:underline">
          {viewAllLabel}
        </Link>
      </div>

      {products.length === 0 ? (
        <EmptyState title={emptyTitle} description={emptyDescription} />
      ) : (
        <ResponsiveProductGrid>
          {products.map((product) => (
            <ProductCard key={product.id} product={product} onAddToCart={onAddToCart} />
          ))}
        </ResponsiveProductGrid>
      )}
    </section>
  );
}
