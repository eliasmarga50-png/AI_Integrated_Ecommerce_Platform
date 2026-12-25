import Link from "next/link";
import { Store } from "lucide-react";
import type { ShopSummary } from "@/types";

export interface SellerIdentityProps {
  shop?: ShopSummary;
}

export function SellerIdentity({ shop }: SellerIdentityProps) {
  if (!shop) return null;

  return (
    <Link
      href={`/shops/${shop.slug}`}
      className="inline-flex items-center gap-1.5 text-xs font-medium text-muted-foreground hover:text-primary"
    >
      <Store className="h-3.5 w-3.5 shrink-0" aria-hidden="true" />
      <span className="truncate">{shop.name}</span>
    </Link>
  );
}
