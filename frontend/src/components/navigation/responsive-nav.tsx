"use client";

import { useState } from "react";
import Link from "next/link";
import { Menu, X } from "lucide-react";
import type { NavLinkItem } from "@/components/navigation/role-nav";
import { useEscapeKey } from "@/hooks/use-keyboard-nav";
import { cn } from "@/lib/utils";

export interface ResponsiveNavProps {
  items: NavLinkItem[];
  brandName?: string;
  className?: string;
}

export function ResponsiveNav({
  items,
  brandName = "ZemaMarket",
  className,
}: ResponsiveNavProps) {
  const [drawerOpen, setDrawerOpen] = useState(false);
  useEscapeKey(() => setDrawerOpen(false), drawerOpen);

  return (
    <header className={cn("border-b border-border bg-surface", className)}>
      <div className="marketplace-container flex h-16 items-center justify-between gap-4">
        <Link href="/" className="text-lg font-bold tracking-tight text-primary">
          {brandName}
        </Link>

        <nav aria-label="Primary navigation" className="hidden md:flex items-center gap-6">
          {items.map((item) => (
            <Link
              key={item.href}
              href={item.href}
              className="text-sm font-medium text-foreground hover:text-primary"
            >
              {item.label}
            </Link>
          ))}
        </nav>

        <button
          type="button"
          onClick={() => setDrawerOpen((prev) => !prev)}
          aria-expanded={drawerOpen}
          aria-controls="mobile-nav-drawer"
          aria-label={drawerOpen ? "Close navigation menu" : "Open navigation menu"}
          className="inline-flex min-h-[44px] min-w-[44px] items-center justify-center rounded-md border border-border md:hidden"
        >
          {drawerOpen ? <X className="h-5 w-5" /> : <Menu className="h-5 w-5" />}
        </button>
      </div>

      {drawerOpen ? (
        <nav
          id="mobile-nav-drawer"
          aria-label="Mobile navigation"
          className="border-t border-border bg-surface px-4 py-3 md:hidden"
        >
          <ul className="space-y-1">
            {items.map((item) => (
              <li key={item.href}>
                <Link
                  href={item.href}
                  onClick={() => setDrawerOpen(false)}
                  className="block rounded-md px-3 py-2.5 text-sm font-medium text-foreground hover:bg-surface-muted"
                >
                  {item.label}
                </Link>
              </li>
            ))}
          </ul>
        </nav>
      ) : null}
    </header>
  );
}
