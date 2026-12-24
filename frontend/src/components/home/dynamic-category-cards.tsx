import Link from "next/link";
import { Grid2X2 } from "lucide-react";
import type { Category } from "@/types";
import { EmptyState } from "@/components/feedback/empty-state";

export interface DynamicCategoryCardsProps {
  categories: Category[];
}

export function DynamicCategoryCards({ categories }: DynamicCategoryCardsProps) {
  return (
    <section aria-labelledby="categories-heading" className="space-y-4">
      <div className="flex items-center justify-between">
        <h2 id="categories-heading" className="text-lg font-bold tracking-tight sm:text-xl">
          Shop by Category
        </h2>
        <Link href="/products" className="text-xs font-semibold text-primary hover:underline">
          View all categories →
        </Link>
      </div>

      {categories.length === 0 ? (
        <EmptyState
          title="No categories available yet"
          description="Categories will appear here as sellers publish marketplace listings."
        />
      ) : (
        <div className="grid grid-cols-2 gap-3 sm:grid-cols-3 md:grid-cols-4 lg:grid-cols-6">
          {categories.map((cat) => (
            <Link
              key={cat.slug}
              href={`/products?category=${encodeURIComponent(cat.slug)}`}
              className="group flex flex-col justify-between rounded-xl border border-border bg-surface p-4 transition-all hover:border-primary/40 hover:shadow-sm"
            >
              <span className="flex h-9 w-9 items-center justify-center rounded-lg bg-surface-muted text-primary group-hover:bg-primary group-hover:text-white">
                <Grid2X2 className="h-4 w-4" aria-hidden="true" />
              </span>
              <div className="mt-3">
                <p className="text-sm font-semibold text-foreground line-clamp-1">{cat.name}</p>
                {cat.description ? (
                  <p className="mt-0.5 text-xs text-muted-foreground line-clamp-1">
                    {cat.description}
                  </p>
                ) : null}
              </div>
            </Link>
          ))}
        </div>
      )}
    </section>
  );
}
