import type { Product } from "@/types";
import { ProductShelf } from "@/components/home/product-shelf";

export function PersonalizedRecommendationsSection({
  products,
  onAddToCart,
}: {
  products: Product[];
  onAddToCart?: (product: Product) => void;
}) {
  return (
    <ProductShelf
      id="personalized-recommendations-heading"
      title="Recommended for You"
      subtitle="Grounded marketplace picks tailored to your shopping activity"
      viewAllHref="/products"
      products={products}
      emptyTitle="Recommendations will personalize as you browse"
      emptyDescription="Explore categories or ask our AI assistant to discover products."
      onAddToCart={onAddToCart}
    />
  );
}
