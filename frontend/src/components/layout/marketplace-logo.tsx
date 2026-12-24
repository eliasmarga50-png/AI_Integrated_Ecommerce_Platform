import Link from "next/link";
import { Store } from "lucide-react";
import { cn } from "@/lib/utils";

export interface MarketplaceLogoProps {
  className?: string;
}

export function MarketplaceLogo({ className }: MarketplaceLogoProps) {
  return (
    <Link
      href="/"
      aria-label="ZemaMarket Home"
      className={cn(
        "inline-flex items-center gap-2 rounded-md px-1 py-1 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring",
        className
      )}
    >
      <span className="flex h-9 w-9 items-center justify-center rounded-lg bg-primary text-primary-foreground shadow-xs">
        <Store className="h-5 w-5" aria-hidden="true" />
      </span>
      <span className="flex flex-col leading-none">
        <span className="text-base font-bold tracking-tight text-foreground sm:text-lg">
          Zema<span className="text-primary">Market</span>
        </span>
        <span className="text-[10px] font-medium uppercase tracking-wider text-muted-foreground">
          Multi-Vendor AI
        </span>
      </span>
    </Link>
  );
}
