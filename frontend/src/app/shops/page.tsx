import type { Metadata } from "next";
import { buildPageMetadata } from "@/lib/seo/metadata";
import { ShopsDirectory } from "@/components/storefront/shops-directory";

export const metadata: Metadata = buildPageMetadata({
  title: "Seller Storefronts",
  description: "Explore verified sellers and local storefronts on ZemaMarket.",
  path: "/shops",
});

export default function ShopsDirectoryPage() {
  return <ShopsDirectory />;
}
