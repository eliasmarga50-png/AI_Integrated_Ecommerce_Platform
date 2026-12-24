import type { Product } from "@/types";
import { ProductShelf } from "@/components/home/product-shelf";

export function FeaturedProductsSection({
  products,
  onAddToCart,
}: {
  products: Product[];
  onAddToCart?: (product: Product) => void;
}) {
  return (
    <ProductShelf
      id="featured-products-heading"
      title="Featured Products"
      subtitle="Handpicked listings from active marketplace sellers"
      viewAllHref="/products"
      products={products}
      emptyTitle="No featured products yet"
      onAddToCart={onAddToCart}
    />
  );
}
