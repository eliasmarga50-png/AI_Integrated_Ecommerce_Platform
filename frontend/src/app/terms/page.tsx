import { buildPageMetadata } from "@/lib/seo/metadata";

export const metadata = buildPageMetadata({
  title: "Terms of Service",
  description: "Marketplace terms and conditions for buyers and sellers on ZemaMarket.",
  path: "/terms",
});

export default function TermsPage() {
  return (
    <main className="marketplace-container max-w-3xl py-10 space-y-4">
      <h1 className="text-2xl font-bold">Terms of Service</h1>
      <p className="text-sm text-muted-foreground">
        All product prices, stock levels, and payment totals are verified server-side. Sellers are
        responsible for accurate product descriptions and timely order fulfillment.
      </p>
    </main>
  );
}
