import Link from "next/link";
import type { Category } from "@/types";

export interface CategoryNavigationProps {
  categories: Category[];
  activeSlug?: string;
}

export function CategoryNavigation({ categories, activeSlug }: CategoryNavigationProps) {
  return (
    <nav aria-label="Product categories" className="marketplace-container overflow-x-auto">
      <ul className="flex items-center gap-1 py-2 text-xs font-medium whitespace-nowrap">
        <li>
          <Link
            href="/products"
            className="inline-flex rounded-md px-2.5 py-1.5 text-foreground hover:bg-surface hover:text-primary"
          >
            All Products
          </Link>
        </li>
        {categories.map((cat) => {
          const isActive = activeSlug === cat.slug;
          return (
            <li key={cat.slug}>
              <Link
                href={`/products?category=${encodeURIComponent(cat.slug)}`}
                aria-current={isActive ? "page" : undefined}
                className={
                  isActive
                    ? "inline-flex rounded-md bg-primary px-2.5 py-1.5 text-primary-foreground"
                    : "inline-flex rounded-md px-2.5 py-1.5 text-muted-foreground hover:bg-surface hover:text-foreground"
                }
              >
                {cat.name}
              </Link>
            </li>
          );
        })}
        <li>
          <Link
            href="/shops"
            className="inline-flex rounded-md px-2.5 py-1.5 text-muted-foreground hover:bg-surface hover:text-foreground"
          >
            Verified Sellers
          </Link>
        </li>
      </ul>
    </nav>
  );
}
