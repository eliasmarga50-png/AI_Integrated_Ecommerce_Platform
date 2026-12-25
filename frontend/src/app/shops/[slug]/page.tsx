import { Suspense } from "react";
import type { Metadata } from "next";
import { buildPageMetadata } from "@/lib/seo/metadata";
import { ShopStorefrontView } from "@/components/storefront/shop-storefront-view";
import { HomepageLoadingState } from "@/components/home/homepage-loading-state";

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

async function ShopContent({ params }: { params: Promise<{ slug: string }> }) {
  const { slug } = await params;
  return <ShopStorefrontView slug={slug} />;
}

export default function ShopStorefrontPage({
  params,
}: {
  params: Promise<{ slug: string }>;
}) {
  return (
    <Suspense fallback={<HomepageLoadingState />}>
      <ShopContent params={params} />
    </Suspense>
  );
}
