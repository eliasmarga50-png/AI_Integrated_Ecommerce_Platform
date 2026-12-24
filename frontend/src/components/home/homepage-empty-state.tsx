import Link from "next/link";
import { EmptyState } from "@/components/feedback/empty-state";

export function HomepageEmptyState() {
  return (
    <EmptyState
      title="The marketplace catalog is warming up"
      description="No active products or verified shops are published yet. Sellers can register to list their first products."
      action={
        <Link
          href="/register"
          className="inline-flex min-h-[40px] items-center rounded-md bg-primary px-4 py-2 text-sm font-medium text-primary-foreground hover:bg-[var(--primary-hover)]"
        >
          Become a Seller
        </Link>
      }
    />
  );
}
