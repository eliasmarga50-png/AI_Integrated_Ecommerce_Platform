"use client";

import { useState } from "react";
import { SlidersHorizontal } from "lucide-react";
import type { Category, ShopSummary } from "@/types";
import type { CatalogQueryParams } from "@/lib/api/catalog";
import { Button } from "@/components/ui/button";
import { Modal } from "@/components/ui/modal";
import { CatalogFiltersSidebar } from "@/components/catalog/catalog-filters-sidebar";

export interface MobileFilterDrawerProps {
  filters: CatalogQueryParams;
  categories: Category[];
  shops: ShopSummary[];
  lockedCategorySlug?: string;
  onUpdate: (next: Partial<CatalogQueryParams>) => void;
  onClear: () => void;
}

export function MobileFilterDrawer(props: MobileFilterDrawerProps) {
  const [open, setOpen] = useState(false);

  return (
    <div className="lg:hidden">
      <Button variant="outline" size="sm" onClick={() => setOpen(true)}>
        <SlidersHorizontal className="h-4 w-4" aria-hidden="true" />
        <span>Filters</span>
      </Button>

      <Modal open={open} onClose={() => setOpen(false)} title="Filter Products">
        <div className="max-h-[70vh] overflow-y-auto space-y-4">
          <CatalogFiltersSidebar {...props} />
          <Button className="w-full" onClick={() => setOpen(false)}>
            Apply Filters
          </Button>
        </div>
      </Modal>
    </div>
  );
}
