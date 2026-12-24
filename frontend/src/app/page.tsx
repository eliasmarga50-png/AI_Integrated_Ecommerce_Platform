import type { Metadata } from "next";
import { buildPageMetadata } from "@/lib/seo/metadata";
import { MarketplaceHomepage } from "@/components/home/marketplace-homepage";

export const metadata: Metadata = buildPageMetadata({
  title: "Online Multi-Vendor Marketplace",
  description:
    "Shop verified local and regional sellers on ZemaMarket with AI-assisted product discovery, Chapa and Telebirr checkout, and real-time order tracking.",
  path: "/",
});

export default function HomePage() {
  return <MarketplaceHomepage />;
}
