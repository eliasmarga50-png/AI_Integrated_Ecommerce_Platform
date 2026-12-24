import Link from "next/link";
import { Package } from "lucide-react";

export function OrderNavigation() {
  return (
    <Link
      href="/orders"
      aria-label="My Orders"
      className="inline-flex min-h-[40px] items-center gap-1.5 rounded-md px-2.5 py-1.5 text-xs font-medium text-foreground hover:bg-surface-muted focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring"
    >
      <Package className="h-4 w-4 text-primary" aria-hidden="true" />
      <span className="hidden lg:inline">Orders</span>
    </Link>
  );
}
