"use client";

import { useState, type FormEvent } from "react";
import { useRouter } from "next/navigation";
import { Search } from "lucide-react";
import { Button } from "@/components/ui/button";
import { cn } from "@/lib/utils";

export interface GlobalSearchBarProps {
  initialQuery?: string;
  onSearch?: (query: string) => void;
  className?: string;
}

export function GlobalSearchBar({
  initialQuery = "",
  onSearch,
  className,
}: GlobalSearchBarProps) {
  const [query, setQuery] = useState(initialQuery);
  const router = useRouter();

  const handleSubmit = (event: FormEvent<HTMLFormElement>) => {
    event.preventDefault();
    const trimmed = query.trim();
    if (!trimmed) return;
    if (onSearch) {
      onSearch(trimmed);
      return;
    }
    router.push(`/products?q=${encodeURIComponent(trimmed)}`);
  };

  return (
    <form
      role="search"
      aria-label="Search marketplace products"
      onSubmit={handleSubmit}
      className={cn(
        "flex w-full items-center overflow-hidden rounded-lg border border-border bg-surface focus-within:ring-2 focus-within:ring-ring",
        className
      )}
    >
      <label htmlFor="global-product-search" className="sr-only">
        Search products, brands, and shops
      </label>
      <input
        id="global-product-search"
        type="search"
        value={query}
        onChange={(e) => setQuery(e.target.value)}
        placeholder="Search products, verified sellers, or categories..."
        className="h-10 w-full bg-transparent px-3 text-sm text-foreground placeholder:text-muted-foreground focus:outline-none"
      />
      <Button
        type="submit"
        size="md"
        aria-label="Submit search"
        className="rounded-none rounded-r-lg px-4"
      >
        <Search className="h-4 w-4" aria-hidden="true" />
        <span className="hidden sm:inline">Search</span>
      </Button>
    </form>
  );
}
