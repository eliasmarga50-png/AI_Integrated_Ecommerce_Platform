"use client";

import { LayoutGrid, List } from "lucide-react";
import { Button } from "@/components/ui/button";

export type CatalogViewMode = "grid" | "list";

export interface CatalogViewToggleProps {
  mode: CatalogViewMode;
  onChange: (mode: CatalogViewMode) => void;
  totalCount: number;
}

export function CatalogViewToggle({ mode, onChange, totalCount }: CatalogViewToggleProps) {
  return (
    <div className="flex items-center justify-between gap-3">
      <p className="text-xs text-muted-foreground sm:text-sm">
        Showing <strong className="text-foreground">{totalCount}</strong> products
      </p>
      <div className="inline-flex rounded-lg border border-border bg-surface p-0.5" role="group" aria-label="Catalog view mode">
        <Button
          variant={mode === "grid" ? "primary" : "ghost"}
          size="sm"
          onClick={() => onChange("grid")}
          aria-pressed={mode === "grid"}
          aria-label="Grid view"
          className="h-8 px-2.5"
        >
          <LayoutGrid className="h-4 w-4" aria-hidden="true" />
        </Button>
        <Button
          variant={mode === "list" ? "primary" : "ghost"}
          size="sm"
          onClick={() => onChange("list")}
          aria-pressed={mode === "list"}
          aria-label="List view"
          className="h-8 px-2.5"
        >
          <List className="h-4 w-4" aria-hidden="true" />
        </Button>
      </div>
    </div>
  );
}
