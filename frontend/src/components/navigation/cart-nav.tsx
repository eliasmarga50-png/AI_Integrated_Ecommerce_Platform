import Link from "next/link";
import { ShoppingCart } from "lucide-react";

export interface CartNavigationProps {
  itemCount?: number;
}

export function CartNavigation({ itemCount = 0 }: CartNavigationProps) {
  return (
    <Link
      href="/cart"
      aria-label={`Shopping cart with ${itemCount} items`}
      className="relative inline-flex min-h-[40px] items-center gap-1.5 rounded-md bg-primary/10 px-3 py-1.5 text-xs font-semibold text-primary hover:bg-primary/15 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring"
    >
      <ShoppingCart className="h-4 w-4" aria-hidden="true" />
      <span className="hidden sm:inline">Cart</span>
      <span
        data-testid="cart-badge"
        className="inline-flex min-w-[20px] items-center justify-center rounded-full bg-primary px-1.5 py-0.5 text-[11px] font-bold text-primary-foreground"
      >
        {itemCount}
      </span>
    </Link>
  );
}
