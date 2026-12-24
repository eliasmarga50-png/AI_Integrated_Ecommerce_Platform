import Link from "next/link";
import { Heart } from "lucide-react";

export interface WishlistNavigationProps {
  count?: number;
}

export function WishlistNavigation({ count = 0 }: WishlistNavigationProps) {
  return (
    <Link
      href="/wishlist"
      aria-label={`Wishlist (${count} saved items)`}
      className="relative inline-flex min-h-[40px] items-center gap-1.5 rounded-md px-2.5 py-1.5 text-xs font-medium text-foreground hover:bg-surface-muted focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring"
    >
      <Heart className="h-4 w-4 text-primary" aria-hidden="true" />
      <span className="hidden lg:inline">Wishlist</span>
      {count > 0 ? (
        <span className="rounded-full bg-surface-muted px-1.5 py-0.5 text-[10px] font-bold text-foreground">
          {count}
        </span>
      ) : null}
    </Link>
  );
}
