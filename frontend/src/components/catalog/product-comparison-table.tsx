"use client";

import Link from "next/link";
import type { Product } from "@/types";
import { formatMoney } from "@/components/marketplace/product-pricing";
import { EmptyState } from "@/components/feedback/empty-state";
import { Button } from "@/components/ui/button";

export interface ProductComparisonTableProps {
  products: Product[];
  onRemove?: (id: string) => void;
}

export function ProductComparisonTable({ products, onRemove }: ProductComparisonTableProps) {
  if (products.length === 0) {
    return (
      <EmptyState
        title="No products selected for comparison"
        description="Browse the catalog and select up to 4 products to compare side-by-side."
        action={
          <Link
            href="/products"
            className="inline-flex min-h-[40px] items-center rounded-md bg-primary px-4 py-2 text-sm font-medium text-primary-foreground"
          >
            Browse Products
          </Link>
        }
      />
    );
  }

  return (
    <div className="w-full overflow-x-auto rounded-xl border border-border bg-surface">
      <table className="w-full border-collapse text-sm">
        <caption className="sr-only">Side-by-side product comparison</caption>
        <thead className="border-b border-border bg-surface-muted">
          <tr>
            <th scope="col" className="px-4 py-3 text-left text-xs font-semibold uppercase text-muted-foreground">
              Attribute
            </th>
            {products.map((p) => (
              <th key={p.id} scope="col" className="min-w-[180px] px-4 py-3 text-left">
                <div className="flex items-start justify-between gap-2">
                  <Link href={`/products/${p.slug}`} className="font-semibold text-foreground hover:text-primary">
                    {p.name}
                  </Link>
                  {onRemove ? (
                    <Button variant="ghost" size="sm" onClick={() => onRemove(p.id)}>
                      Remove
                    </Button>
                  ) : null}
                </div>
              </th>
            ))}
          </tr>
        </thead>
        <tbody className="divide-y divide-border">
          <tr>
            <th scope="row" className="px-4 py-3 text-left text-xs font-medium text-muted-foreground">Price</th>
            {products.map((p) => (
              <td key={p.id} className="px-4 py-3 font-bold">{formatMoney(p.price, p.currency)}</td>
            ))}
          </tr>
          <tr>
            <th scope="row" className="px-4 py-3 text-left text-xs font-medium text-muted-foreground">Rating</th>
            {products.map((p) => (
              <td key={p.id} className="px-4 py-3">★ {p.averageRating.toFixed(1)} ({p.reviewCount})</td>
            ))}
          </tr>
          <tr>
            <th scope="row" className="px-4 py-3 text-left text-xs font-medium text-muted-foreground">Availability</th>
            {products.map((p) => (
              <td key={p.id} className="px-4 py-3">
                {p.isAvailable && p.stock > 0 ? `In stock (${p.stock})` : "Out of stock"}
              </td>
            ))}
          </tr>
          <tr>
            <th scope="row" className="px-4 py-3 text-left text-xs font-medium text-muted-foreground">Seller</th>
            {products.map((p) => (
              <td key={p.id} className="px-4 py-3">{p.shop?.name ?? "Marketplace Seller"}</td>
            ))}
          </tr>
          <tr>
            <th scope="row" className="px-4 py-3 text-left text-xs font-medium text-muted-foreground">Category</th>
            {products.map((p) => (
              <td key={p.id} className="px-4 py-3">{p.category.name}</td>
            ))}
          </tr>
        </tbody>
      </table>
    </div>
  );
}
