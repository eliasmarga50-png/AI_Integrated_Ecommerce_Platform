import Link from "next/link";
import { MapPin, ShieldCheck, Store } from "lucide-react";
import type { ShopSummary } from "@/types";
import { EmptyState } from "@/components/feedback/empty-state";

export interface FeaturedSellerSectionProps {
  shops: ShopSummary[];
}

export function FeaturedSellerSection({ shops }: FeaturedSellerSectionProps) {
  return (
    <section aria-labelledby="featured-sellers-heading" className="space-y-4">
      <div className="flex items-center justify-between">
        <div>
          <h2 id="featured-sellers-heading" className="text-lg font-bold tracking-tight sm:text-xl">
            Featured Sellers
          </h2>
          <p className="text-xs text-muted-foreground sm:text-sm">
            Explore independent storefronts and regional suppliers
          </p>
        </div>
        <Link href="/shops" className="text-xs font-semibold text-primary hover:underline">
          All shops →
        </Link>
      </div>

      {shops.length === 0 ? (
        <EmptyState title="No active storefronts yet" description="Verified sellers will appear here." />
      ) : (
        <div className="grid grid-cols-1 gap-4 sm:grid-cols-2 lg:grid-cols-3">
          {shops.map((shop) => (
            <Link
              key={shop.id}
              href={`/shops/${shop.slug}`}
              className="flex items-start gap-3 rounded-xl border border-border bg-surface p-4 transition-shadow hover:shadow-md"
            >
              <span className="flex h-11 w-11 shrink-0 items-center justify-center rounded-lg bg-primary/10 text-primary">
                <Store className="h-5 w-5" aria-hidden="true" />
              </span>
              <div className="min-w-0 flex-1 space-y-1">
                <div className="flex items-center gap-1.5">
                  <h3 className="truncate text-sm font-semibold text-foreground">{shop.name}</h3>
                  {shop.isVerified ? (
                    <ShieldCheck className="h-4 w-4 shrink-0 text-primary" aria-label="Verified seller" />
                  ) : null}
                </div>
                {shop.locationCity ? (
                  <p className="flex items-center gap-1 text-xs text-muted-foreground">
                    <MapPin className="h-3.5 w-3.5" aria-hidden="true" />
                    <span>{shop.locationCity}</span>
                  </p>
                ) : null}
                <span className="inline-block text-xs font-medium text-primary">Visit storefront →</span>
              </div>
            </Link>
          ))}
        </div>
      )}
    </section>
  );
}
