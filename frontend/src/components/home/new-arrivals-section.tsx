import type { Product } from "@/types";
import { ProductShelf } from "@/components/home/product-shelf";

export function NewArrivalsSection({
  products,
  onAddToCart,
}: {
  products: Product[];
  onAddToCart?: (product: Product) => void;
}) {
  return (
    <ProductShelf
      id="new-arrivals-heading"
      title="New Arrivals"
      subtitle="Fresh inventory recently added by marketplace sellers"
      viewAllHref="/products?sort=newest"
      products={products}
      emptyTitle="No new arrivals yet"
      onAddToCart={onAddToCart}
    />
  );
}
