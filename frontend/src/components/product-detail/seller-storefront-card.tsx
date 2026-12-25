import Link from "next/link";
import { MapPin, ShieldCheck, Store } from "lucide-react";
import type { ShopSummary } from "@/types";

export function SellerStorefrontCard({ shop }: { shop?: ShopSummary }) {
  if (!shop) return null;

  return (
    <div className="flex items-center justify-between gap-3 rounded-xl border border-border bg-surface p-4">
      <div className="flex items-center gap-3 min-w-0">
        <span className="flex h-10 w-10 shrink-0 items-center justify-center rounded-lg bg-primary/10 text-primary">
          <Store className="h-5 w-5" aria-hidden="true" />
        </span>
        <div className="min-w-0">
          <div className="flex items-center gap-1.5">
            <p className="truncate text-sm font-semibold text-foreground">{shop.name}</p>
            {shop.isVerified ? (
              <ShieldCheck className="h-4 w-4 shrink-0 text-primary" aria-label="Verified seller" />
            ) : null}
          </div>
          {shop.locationCity ? (
            <p className="flex items-center gap-1 text-xs text-muted-foreground">
              <MapPin className="h-3 w-3" aria-hidden="true" />
              <span>{shop.locationCity}</span>
            </p>
          ) : null}
        </div>
      </div>
      <Link
        href={`/shops/${shop.slug}`}
        className="shrink-0 rounded-md border border-border px-3 py-1.5 text-xs font-semibold text-primary hover:bg-surface-muted"
      >
        Visit Storefront
      </Link>
    </div>
  );
}
