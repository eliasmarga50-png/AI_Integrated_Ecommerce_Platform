"use client";

import { useState } from "react";
import Link from "next/link";
import { Menu, X } from "lucide-react";
import type { Category } from "@/types";
import { useEscapeKey } from "@/hooks/use-keyboard-nav";

export interface MobileNavDrawerProps {
  categories: Category[];
}

export function MobileNavDrawer({ categories }: MobileNavDrawerProps) {
  const [open, setOpen] = useState(false);
  useEscapeKey(() => setOpen(false), open);

  return (
    <div className="md:hidden">
      <button
        type="button"
        onClick={() => setOpen((prev) => !prev)}
        aria-expanded={open}
        aria-controls="marketplace-mobile-drawer"
        aria-label={open ? "Close marketplace menu" : "Open marketplace menu"}
        className="inline-flex min-h-[44px] min-w-[44px] items-center justify-center rounded-md border border-border bg-surface text-foreground hover:bg-surface-muted"
      >
        {open ? <X className="h-5 w-5" /> : <Menu className="h-5 w-5" />}
      </button>

      {open ? (
        <div className="fixed inset-0 top-[65px] z-50 bg-black/40" onClick={() => setOpen(false)}>
          <nav
            id="marketplace-mobile-drawer"
            aria-label="Mobile marketplace navigation"
            onClick={(e) => e.stopPropagation()}
            className="h-full w-72 max-w-[85vw] overflow-y-auto border-r border-border bg-surface p-4 shadow-xl"
          >
            <p className="px-2 text-xs font-semibold uppercase tracking-wider text-muted-foreground">
              Marketplace
            </p>
            <ul className="mt-2 space-y-1">
              {[
                { label: "Home", href: "/" },
                { label: "All Products", href: "/products" },
                { label: "Verified Shops", href: "/shops" },
                { label: "Orders", href: "/orders" },
                { label: "Wishlist", href: "/wishlist" },
                { label: "AI Assistant", href: "/ai/assistant" },
              ].map((link) => (
                <li key={link.href}>
                  <Link
                    href={link.href}
                    onClick={() => setOpen(false)}
                    className="block rounded-md px-3 py-2 text-sm font-medium text-foreground hover:bg-surface-muted"
                  >
                    {link.label}
                  </Link>
                </li>
              ))}
            </ul>

            {categories.length > 0 ? (
              <>
                <p className="mt-5 px-2 text-xs font-semibold uppercase tracking-wider text-muted-foreground">
                  Categories
                </p>
                <ul className="mt-2 space-y-1">
                  {categories.map((cat) => (
                    <li key={cat.slug}>
                      <Link
                        href={`/products?category=${encodeURIComponent(cat.slug)}`}
                        onClick={() => setOpen(false)}
                        className="block rounded-md px-3 py-2 text-sm text-foreground hover:bg-surface-muted"
                      >
                        {cat.name}
                      </Link>
                    </li>
                  ))}
                </ul>
              </>
            ) : null}
          </nav>
        </div>
      ) : null}
    </div>
  );
}
