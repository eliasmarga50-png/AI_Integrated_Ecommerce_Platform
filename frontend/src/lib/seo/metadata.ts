import type { Metadata } from "next";

const SITE_NAME = "ZemaMarket";
const DEFAULT_SITE_URL =
  process.env.NEXT_PUBLIC_SITE_URL?.replace(/\/+$/, "") || "http://127.0.0.1:3000";

export interface PageMetadataInput {
  title: string;
  description: string;
  path?: string;
  noIndex?: boolean;
}

export function buildPageMetadata({
  title,
  description,
  path = "/",
  noIndex = false,
}: PageMetadataInput): Metadata {
  const normalizedPath = path.startsWith("/") ? path : `/${path}`;
  const canonicalUrl = `${DEFAULT_SITE_URL}${normalizedPath}`;

  return {
    title,
    description,
    alternates: { canonical: canonicalUrl },
    openGraph: {
      title: `${title} | ${SITE_NAME}`,
      description,
      url: canonicalUrl,
      siteName: SITE_NAME,
      type: "website",
    },
    robots: noIndex ? { index: false, follow: false } : { index: true, follow: true },
  };
}
