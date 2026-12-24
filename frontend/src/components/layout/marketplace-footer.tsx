import Link from "next/link";
import { MarketplaceLogo } from "@/components/layout/marketplace-logo";

export function MarketplaceFooter() {
  return (
    <footer className="mt-16 border-t border-border bg-surface text-foreground">
      <div className="marketplace-container grid gap-8 py-10 sm:grid-cols-2 lg:grid-cols-4">
        <div className="space-y-3">
          <MarketplaceLogo />
          <p className="text-xs text-muted-foreground leading-relaxed">
            ZemaMarket connects verified local suppliers and customers with AI-assisted discovery
            and secure Chapa &amp; Telebirr payments.
          </p>
        </div>

        <div className="space-y-2">
          <h3 className="text-xs font-semibold uppercase tracking-wider text-muted-foreground">
            Marketplace
          </h3>
          <ul className="space-y-1.5 text-sm">
            <li><Link href="/products" className="hover:text-primary">All Products</Link></li>
            <li><Link href="/shops" className="hover:text-primary">Verified Sellers</Link></li>
            <li><Link href="/ai/assistant" className="hover:text-primary">AI Shopping Assistant</Link></li>
          </ul>
        </div>

        <div className="space-y-2">
          <h3 className="text-xs font-semibold uppercase tracking-wider text-muted-foreground">
            Sell on ZemaMarket
          </h3>
          <ul className="space-y-1.5 text-sm">
            <li><Link href="/register?role=seller" className="hover:text-primary">Open a Storefront</Link></li>
            <li><Link href="/dashboard/seller" className="hover:text-primary">Seller Center</Link></li>
            <li><Link href="/orders" className="hover:text-primary">Track Orders</Link></li>
          </ul>
        </div>

        <div className="space-y-2">
          <h3 className="text-xs font-semibold uppercase tracking-wider text-muted-foreground">
            Customer Care
          </h3>
          <ul className="space-y-1.5 text-sm">
            <li><Link href="/support" className="hover:text-primary">Help Center</Link></li>
            <li><Link href="/privacy" className="hover:text-primary">Privacy Policy</Link></li>
            <li><Link href="/terms" className="hover:text-primary">Terms of Service</Link></li>
          </ul>
        </div>
      </div>

      <div className="border-t border-border bg-surface-muted/60 py-4">
        <div className="marketplace-container flex flex-col items-center justify-between gap-2 text-xs text-muted-foreground sm:flex-row">
          <p>&copy; {new Date().getFullYear()} ZemaMarket. All rights reserved.</p>
          <p>ETB Marketplace &bull; Chapa &amp; Telebirr Ready</p>
        </div>
      </div>
    </footer>
  );
}
