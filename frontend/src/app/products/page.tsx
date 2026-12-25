import { Suspense } from "react";
import type { Metadata } from "next";
import { buildPageMetadata } from "@/lib/seo/metadata";
import { CatalogBrowser } from "@/components/catalog/catalog-browser";
import { HomepageLoadingState } from "@/components/home/homepage-loading-state";

export const metadata: Metadata = buildPageMetadata({
  title: "Product Catalog",
  description: "Search, filter, and compare products from verified ZemaMarket sellers.",
  path: "/products",
});

export default function ProductsCatalogPage() {
  return (
    <Suspense fallback={<HomepageLoadingState />}>
      <CatalogBrowser />
    </Suspense>
  );
}
