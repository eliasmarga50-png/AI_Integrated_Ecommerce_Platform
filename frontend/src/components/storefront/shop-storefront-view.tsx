"use client";

import { useEffect, useState } from "react";
import { MapPin, Store } from "lucide-react";
import type { ShopDetail } from "@/types";
import { fetchShopDetail } from "@/lib/api/catalog";
import { getUserFriendlyErrorMessage } from "@/lib/api/errors";
import { SellerVerificationBadge } from "@/components/catalog/seller-verification-badge";
import { ResponsiveProductGrid } from "@/components/marketplace/responsive-product-grid";
import { ProductCard } from "@/components/marketplace/product-card";
import { EmptyState } from "@/components/feedback/empty-state";
import { ErrorState } from "@/components/feedback/error-state";
import { Skeleton } from "@/components/feedback/skeleton";

export function ShopStorefrontView({ slug }: { slug: string }) {
  const [shop, setShop] = useState<ShopDetail | null>(null);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);

  useEffect(() => {
    let active = true;
    fetchShopDetail(slug)
      .then((res) => {
        if (active) setShop(res);
      })
      .catch((err) => {
        if (active) setError(getUserFriendlyErrorMessage(err));
      })
      .finally(() => {
        if (active) setLoading(false);
      });
    return () => {
      active = false;
    };
  }, [slug]);

  if (loading) {
    return (
      <div className="marketplace-container py-8 space-y-6" aria-busy="true">
        <Skeleton className="h-32 w-full rounded-2xl" />
        <Skeleton className="h-64 w-full rounded-xl" />
      </div>
    );
  }

  if (error || !shop) {
    return (
      <div className="marketplace-container py-10">
        <ErrorState title="Storefront not found" message={error ?? "Unable to load shop."} />
      </div>
    );
  }

  return (
    <main className="marketplace-container py-8 space-y-8">
      <section className="rounded-2xl border border-border bg-surface p-6 space-y-3">
        <div className="flex flex-wrap items-center justify-between gap-3">
          <div className="flex items-center gap-3">
            <span className="flex h-12 w-12 items-center justify-center rounded-xl bg-primary/10 text-primary">
              <Store className="h-6 w-6" aria-hidden="true" />
            </span>
            <div>
              <h1 className="text-2xl font-bold tracking-tight">{shop.name}</h1>
              {shop.locationCity ? (
                <p className="flex items-center gap-1 text-xs text-muted-foreground">
                  <MapPin className="h-3.5 w-3.5" aria-hidden="true" />
                  <span>{shop.locationCity}</span>
                </p>
              ) : null}
            </div>
          </div>
          <SellerVerificationBadge isVerified={shop.isVerified} />
        </div>
        {shop.description ? (
          <p className="text-sm text-muted-foreground max-w-2xl">{shop.description}</p>
        ) : null}
      </section>

      <section aria-labelledby="shop-products-heading" className="space-y-4">
        <h2 id="shop-products-heading" className="text-lg font-bold">
          Storefront Catalog ({shop.products.length})
        </h2>
        {shop.products.length === 0 ? (
          <EmptyState
            title="No active products in this storefront"
            description="Check back soon for new listings from this seller."
          />
        ) : (
          <ResponsiveProductGrid>
            {shop.products.map((product) => (
              <ProductCard key={product.id} product={product} />
            ))}
          </ResponsiveProductGrid>
        )}
      </section>
    </main>
  );
}
