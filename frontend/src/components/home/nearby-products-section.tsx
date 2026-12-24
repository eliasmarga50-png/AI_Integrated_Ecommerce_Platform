import type { Product } from "@/types";
import { ProductShelf } from "@/components/home/product-shelf";

export function NearbyProductsSection({
  products,
  locationLabel = "your area",
  onAddToCart,
}: {
  products: Product[];
  locationLabel?: string;
  onAddToCart?: (product: Product) => void;
}) {
  return (
    <ProductShelf
      id="nearby-products-heading"
      title={`Popular Near ${locationLabel}`}
      subtitle="Faster local fulfillment from nearby verified sellers"
      viewAllHref="/products"
      products={products}
      emptyTitle={`No local listings found for ${locationLabel}`}
      onAddToCart={onAddToCart}
    />
  );
}
