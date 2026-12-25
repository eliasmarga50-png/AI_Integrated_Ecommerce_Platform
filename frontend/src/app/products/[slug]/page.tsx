import type { Metadata } from "next";
import { buildPageMetadata } from "@/lib/seo/metadata";
import { ProductDetailView } from "@/components/product-detail/product-detail-view";

export async function generateMetadata({
  params,
}: {
  params: Promise<{ slug: string }>;
}): Promise<Metadata> {
  const { slug } = await params;
  const label = slug.replace(/-/g, " ");
  return buildPageMetadata({
    title: `${label} — Product Details`,
    description: `Inspect pricing, stock availability, seller verification, and reviews for ${label}.`,
    path: `/products/${slug}`,
  });
}

export default async function ProductDetailPage({
  params,
}: {
  params: Promise<{ slug: string }>;
}) {
  const { slug } = await params;
  return <ProductDetailView slug={slug} />;
}
