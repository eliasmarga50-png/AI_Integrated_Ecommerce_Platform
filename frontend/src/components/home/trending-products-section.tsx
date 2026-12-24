import type { Product } from "@/types";
import { ProductShelf } from "@/components/home/product-shelf";

export function TrendingProductsSection({
  products,
  onAddToCart,
}: {
  products: Product[];
  onAddToCart?: (product: Product) => void;
}) {
  return (
    <ProductShelf
      id="trending-products-heading"
      title="Trending Now"
      subtitle="Most viewed and top-rated items across the marketplace"
      viewAllHref="/products?sort=popular"
      products={products}
      emptyTitle="No trending products yet"
      onAddToCart={onAddToCart}
    />
  );
}
