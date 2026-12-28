import Link from "next/link";
import { buildPageMetadata } from "@/lib/seo/metadata";
import { SupportTicketsPanel } from "@/components/engagement/support-tickets-panel";

export const metadata = buildPageMetadata({
  title: "Help & Support",
  description: "Customer and seller support information for ZemaMarket.",
  path: "/support",
});

export default function SupportPage() {
  return (
    <main className="marketplace-container max-w-3xl py-10 space-y-6">
      <h1 className="text-2xl font-bold">ZemaMarket Help Center</h1>
      <p className="text-sm text-muted-foreground">
        Need help with an order, Chapa or Telebirr payment, or seller verification? Use the
        resources below or return to the marketplace.
      </p>
      <div className="grid gap-4 sm:grid-cols-2">
        <div className="rounded-xl border border-border bg-surface p-5 space-y-2">
          <h2 className="text-base font-semibold">Order &amp; Delivery Support</h2>
          <p className="text-xs text-muted-foreground">
            Track multi-vendor shipments and request returns directly from your order history.
          </p>
          <Link href="/orders" className="inline-block text-xs font-semibold text-primary hover:underline">
            Go to Orders →
          </Link>
        </div>
        <div className="rounded-xl border border-border bg-surface p-5 space-y-2">
          <h2 className="text-base font-semibold">AI Shopping Assistant</h2>
          <p className="text-xs text-muted-foreground">
            Ask questions about live catalog availability, pricing, and product comparisons.
          </p>
          <Link href="/ai/assistant" className="inline-block text-xs font-semibold text-primary hover:underline">
            Open AI Assistant →
          </Link>
        </div>
      </div>
      <SupportTicketsPanel />
    </main>
  );
}
