import type { Metadata } from "next";
import { buildPageMetadata } from "@/lib/seo/metadata";
import { ShopStorefrontView } from "@/components/storefront/shop-storefront-view";

export async function generateMetadata({
  params,
}: {
  params: Promise<{ slug: string }>;
}): Promise<Metadata> {
  const { slug } = await params;
  const label = slug.replace(/-/g, " ");
  return buildPageMetadata({
    title: `${label} — Seller Storefront`,
    description: `Browse verified products from ${label} on ZemaMarket.`,
    path: `/shops/${slug}`,
  });
}

export default async function ShopStorefrontPage({
  params,
}: {
  params: Promise<{ slug: string }>;
}) {
  const { slug } = await params;
  return <ShopStorefrontView slug={slug} />;
}
