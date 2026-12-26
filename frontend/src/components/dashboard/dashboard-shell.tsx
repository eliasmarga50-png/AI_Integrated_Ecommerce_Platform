"use client";

import { useState, type ReactNode } from "react";
import Link from "next/link";
import { Menu, X } from "lucide-react";
import { LogoutButton } from "@/components/auth/logout-button";
import { cn } from "@/lib/utils";

export interface DashboardNavLink {
  label: string;
  href: string;
}

export interface DashboardShellProps {
  title: string;
  subtitle: string;
  navLinks: DashboardNavLink[];
  children: ReactNode;
}

export function DashboardShell({
  title,
  subtitle,
  navLinks,
  children,
}: DashboardShellProps) {
  const [sidebarOpen, setSidebarOpen] = useState(false);

  return (
    <div className="marketplace-container py-6">
      <div className="grid gap-6 lg:grid-cols-[240px_1fr]">
        <aside
          aria-label="Dashboard navigation"
          className={cn(
            "rounded-xl border border-border bg-surface p-4 space-y-4",
            sidebarOpen ? "block" : "hidden lg:block"
          )}
        >
          <div className="flex items-center justify-between lg:block">
            <p className="text-xs font-semibold uppercase tracking-wider text-muted-foreground">
              Navigation
            </p>
            <button
              type="button"
              onClick={() => setSidebarOpen(false)}
              aria-label="Close dashboard sidebar"
              className="lg:hidden rounded p-1 hover:bg-surface-muted"
            >
              <X className="h-4 w-4" />
            </button>
          </div>
          <nav className="space-y-1">
            {navLinks.map((link) => (
              <Link
                key={link.href}
                href={link.href}
                onClick={() => setSidebarOpen(false)}
                className="block rounded-md px-3 py-2 text-sm font-medium text-foreground hover:bg-surface-muted hover:text-primary"
              >
                {link.label}
              </Link>
            ))}
          </nav>
          <div className="border-t border-border pt-3">
            <LogoutButton />
          </div>
        </aside>

        <div className="min-w-0 space-y-6">
          <div className="flex flex-wrap items-center justify-between gap-3">
            <div className="flex items-center gap-3">
              <button
                type="button"
                onClick={() => setSidebarOpen((s) => !s)}
                aria-expanded={sidebarOpen}
                aria-label="Toggle dashboard navigation"
                className="inline-flex min-h-[40px] min-w-[40px] items-center justify-center rounded-md border border-border bg-surface lg:hidden"
              >
                <Menu className="h-5 w-5" />
              </button>
              <div>
                <h1 className="text-2xl font-bold tracking-tight">{title}</h1>
                <p className="text-sm text-muted-foreground">{subtitle}</p>
              </div>
            </div>
          </div>
          {children}
        </div>
      </div>
    </div>
  );
}
