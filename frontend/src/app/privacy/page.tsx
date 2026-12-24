import { buildPageMetadata } from "@/lib/seo/metadata";

export const metadata = buildPageMetadata({
  title: "Privacy Policy",
  description: "How ZemaMarket protects customer, seller, and AI conversation data.",
  path: "/privacy",
});

export default function PrivacyPage() {
  return (
    <main className="marketplace-container max-w-3xl py-10 space-y-4">
      <h1 className="text-2xl font-bold">Privacy Policy</h1>
      <p className="text-sm text-muted-foreground">
        ZemaMarket collects only the account, shipping, and order data required to fulfill
        multi-vendor purchases, verify sellers, and process payments securely.
      </p>
      <p className="text-sm text-muted-foreground">
        Customer orders and seller business records are strictly isolated by role-based access
        controls.
      </p>
    </main>
  );
}
