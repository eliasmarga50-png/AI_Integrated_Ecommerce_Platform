import type { Product } from "@/types";
import { ProductShelf } from "@/components/home/product-shelf";

export function BestSellingProductsSection({
  products,
  onAddToCart,
}: {
  products: Product[];
  onAddToCart?: (product: Product) => void;
}) {
  return (
    <ProductShelf
      id="best-selling-heading"
      title="Best Sellers"
      subtitle="Customer favorites with verified purchase volume"
      viewAllHref="/products?sort=popular"
      products={products}
      emptyTitle="No best-selling items yet"
      onAddToCart={onAddToCart}
    />
  );
}
