import type { Product } from "@/types";
import { ProductShelf } from "@/components/home/product-shelf";

export function RelatedProductsSection({
  products,
  categorySlug,
}: {
  products: Product[];
  categorySlug: string;
}) {
  if (products.length === 0) return null;

  return (
    <ProductShelf
      id="related-products-heading"
      title="Related Products"
      subtitle="More options from the same category"
      viewAllHref={`/categories/${encodeURIComponent(categorySlug)}`}
      products={products}
    />
  );
}
