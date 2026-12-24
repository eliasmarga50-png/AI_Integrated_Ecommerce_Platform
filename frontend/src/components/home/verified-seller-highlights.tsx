import Link from "next/link";
import { Award, ShieldCheck } from "lucide-react";
import type { ShopSummary } from "@/types";
import { Badge } from "@/components/ui/badge";

export interface VerifiedSellerHighlightsProps {
  shops: ShopSummary[];
}

export function VerifiedSellerHighlights({ shops }: VerifiedSellerHighlightsProps) {
  const verified = shops.filter((shop) => shop.isVerified);
  if (verified.length === 0) return null;

  return (
    <section
      aria-labelledby="verified-sellers-heading"
      className="rounded-2xl border border-teal-200 bg-teal-50/60 p-5 sm:p-6 space-y-4"
    >
      <div className="flex flex-wrap items-center justify-between gap-2">
        <div className="flex items-center gap-2">
          <Award className="h-5 w-5 text-primary" aria-hidden="true" />
          <h2 id="verified-sellers-heading" className="text-base font-bold text-foreground sm:text-lg">
            Verified Business Suppliers
          </h2>
        </div>
        <Link href="/shops?verified=true" className="text-xs font-semibold text-primary hover:underline">
          Browse verified suppliers →
        </Link>
      </div>

      <div className="grid grid-cols-1 gap-3 sm:grid-cols-2 lg:grid-cols-3">
        {verified.slice(0, 6).map((shop) => (
          <Link
            key={shop.id}
            href={`/shops/${shop.slug}`}
            className="flex items-center justify-between rounded-xl border border-border bg-surface p-3.5 hover:shadow-xs"
          >
            <div className="min-w-0">
              <p className="truncate text-sm font-semibold text-foreground">{shop.name}</p>
              <p className="text-xs text-muted-foreground">{shop.locationCity || "Marketplace Verified"}</p>
            </div>
            <Badge variant="primary" className="gap-1 shrink-0">
              <ShieldCheck className="h-3 w-3" aria-hidden="true" />
              Verified
            </Badge>
          </Link>
        ))}
      </div>
    </section>
  );
}
