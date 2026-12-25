"use client";

import { useEffect, useState, type FormEvent } from "react";
import { useRouter } from "next/navigation";
import Link from "next/link";
import { Search } from "lucide-react";
import { fetchSearchSuggestions, type SearchSuggestion } from "@/lib/api/catalog";
import { getRecentSearches, saveRecentSearch } from "@/lib/search/recent-searches";
import { HighlightedText } from "@/components/catalog/highlighted-text";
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
  const [suggestions, setSuggestions] = useState<SearchSuggestion[]>([]);
  const [recentSearches, setRecentSearches] = useState<string[]>([]);
  const [open, setOpen] = useState(false);
  const router = useRouter();

  useEffect(() => {
    const trimmed = query.trim();
    if (trimmed.length < 2) {
      return;
    }
    const timer = setTimeout(() => {
      fetchSearchSuggestions(trimmed)
        .then((items) => {
          setSuggestions(items);
          setOpen(items.length > 0);
        })
        .catch(() => setSuggestions([]));
    }, 200);
    return () => clearTimeout(timer);
  }, [query]);

  const handleSubmit = (event: FormEvent<HTMLFormElement>) => {
    event.preventDefault();
    const trimmed = query.trim();
    if (!trimmed) return;
    setRecentSearches(saveRecentSearch(trimmed));
    setOpen(false);
    if (onSearch) {
      onSearch(trimmed);
      return;
    }
    router.push(`/products?q=${encodeURIComponent(trimmed)}`);
  };

  return (
    <div className={cn("relative w-full", className)}>
      <form
        role="search"
        aria-label="Search marketplace products"
        onSubmit={handleSubmit}
        className="flex w-full items-center overflow-hidden rounded-lg border border-border bg-surface focus-within:ring-2 focus-within:ring-ring"
      >
        <label htmlFor="global-product-search" className="sr-only">
          Search products, brands, and shops
        </label>
        <input
          id="global-product-search"
          type="search"
          value={query}
          onFocus={() => {
            const recent = getRecentSearches();
            setRecentSearches(recent);
            if (recent.length > 0 || suggestions.length > 0) setOpen(true);
          }}
          onChange={(e) => {
            const val = e.target.value;
            setQuery(val);
            if (val.trim().length < 2) {
              setSuggestions([]);
              setOpen(false);
            }
          }}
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

      {open && (suggestions.length > 0 || recentSearches.length > 0) ? (
        <ul
          role="listbox"
          aria-label="Search suggestions"
          className="absolute right-0 left-0 z-50 mt-1 rounded-lg border border-border bg-surface py-1 shadow-lg"
        >
          {suggestions.length === 0 && recentSearches.length > 0 ? (
            <li className="px-3 py-1 text-[11px] font-semibold uppercase tracking-wider text-muted-foreground">
              Recent Searches
            </li>
          ) : null}
          {suggestions.length === 0
            ? recentSearches.map((term) => (
                <li key={term}>
                  <button
                    type="button"
                    onClick={() => {
                      setQuery(term);
                      setOpen(false);
                      router.push(`/products?q=${encodeURIComponent(term)}`);
                    }}
                    className="w-full px-3 py-2 text-left text-sm text-foreground hover:bg-surface-muted"
                  >
                    {term}
                  </button>
                </li>
              ))
            : suggestions.map((item) => (
                <li key={item.slug}>
                  <Link
                    href={item.href}
                    onClick={() => setOpen(false)}
                    className="block px-3 py-2 text-sm text-foreground hover:bg-surface-muted"
                  >
                    <HighlightedText text={item.label} query={query} />
                  </Link>
                </li>
              ))}
        </ul>
      ) : null}
    </div>
  );
}
