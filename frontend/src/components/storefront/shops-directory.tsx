"use client";

import { useEffect, useState } from "react";
import Link from "next/link";
import { MapPin, ShieldCheck, Store } from "lucide-react";
import type { ShopSummary } from "@/types";
import { fetchShops } from "@/lib/api/catalog";
import { getUserFriendlyErrorMessage } from "@/lib/api/errors";
import { Button } from "@/components/ui/button";
import { Badge } from "@/components/ui/badge";
import { EmptyState } from "@/components/feedback/empty-state";
import { ErrorState } from "@/components/feedback/error-state";
import { Skeleton } from "@/components/feedback/skeleton";

export function ShopsDirectory() {
  const [verifiedOnly, setVerifiedOnly] = useState(false);
  const [shops, setShops] = useState<ShopSummary[]>([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);

  useEffect(() => {
    let active = true;
    fetchShops(verifiedOnly)
      .then((res) => {
        if (active) {
          setShops(res);
          setError(null);
        }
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
  }, [verifiedOnly]);

  return (
    <main className="marketplace-container py-8 space-y-6">
      <div className="flex flex-wrap items-center justify-between gap-3">
        <div>
          <h1 className="text-2xl font-bold tracking-tight">Seller Storefronts</h1>
          <p className="text-sm text-muted-foreground">
            Browse independent local shops and verified business suppliers.
          </p>
        </div>
        <Button
          variant={verifiedOnly ? "primary" : "outline"}
          size="sm"
          onClick={() => {
            setLoading(true);
            setVerifiedOnly((v) => !v);
          }}
        >
          <ShieldCheck className="h-4 w-4" aria-hidden="true" />
          <span>{verifiedOnly ? "Showing Verified Only" : "Verified Sellers Only"}</span>
        </Button>
      </div>

      {loading ? (
        <div className="grid gap-4 sm:grid-cols-2 lg:grid-cols-3">
          {Array.from({ length: 6 }).map((_, i) => (
            <Skeleton key={i} className="h-28 rounded-xl" />
          ))}
        </div>
      ) : error ? (
        <ErrorState message={error} />
      ) : shops.length === 0 ? (
        <EmptyState
          title="No storefronts found"
          description="Try clearing the verified filter or check back soon."
        />
      ) : (
        <div className="grid gap-4 sm:grid-cols-2 lg:grid-cols-3">
          {shops.map((shop) => (
            <Link
              key={shop.id}
              href={`/shops/${shop.slug}`}
              className="flex items-start gap-3 rounded-xl border border-border bg-surface p-5 transition-shadow hover:shadow-md"
            >
              <span className="flex h-11 w-11 shrink-0 items-center justify-center rounded-lg bg-primary/10 text-primary">
                <Store className="h-5 w-5" aria-hidden="true" />
              </span>
              <div className="min-w-0 flex-1 space-y-1.5">
                <div className="flex items-center justify-between gap-2">
                  <h2 className="truncate text-base font-semibold text-foreground">{shop.name}</h2>
                  {shop.isVerified ? <Badge variant="primary">Verified</Badge> : null}
                </div>
                {shop.locationCity ? (
                  <p className="flex items-center gap-1 text-xs text-muted-foreground">
                    <MapPin className="h-3.5 w-3.5" aria-hidden="true" />
                    <span>{shop.locationCity}</span>
                  </p>
                ) : null}
                <span className="inline-block text-xs font-semibold text-primary">
                  Visit Storefront →
                </span>
              </div>
            </Link>
          ))}
        </div>
      )}
    </main>
  );
}
