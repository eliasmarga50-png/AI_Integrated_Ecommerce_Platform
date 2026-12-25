import type { Metadata } from "next";
import { buildPageMetadata } from "@/lib/seo/metadata";
import { CatalogBrowser } from "@/components/catalog/catalog-browser";

export async function generateMetadata({
  params,
}: {
  params: Promise<{ slug: string }>;
}): Promise<Metadata> {
  const { slug } = await params;
  const label = slug.replace(/-/g, " ");
  return buildPageMetadata({
    title: `${label} — Category Catalog`,
    description: `Browse verified products in ${label} on ZemaMarket.`,
    path: `/categories/${slug}`,
  });
}

export default async function CategoryLandingPage({
  params,
}: {
  params: Promise<{ slug: string }>;
}) {
  const { slug } = await params;
  return <CatalogBrowser lockedCategorySlug={slug} />;
}
