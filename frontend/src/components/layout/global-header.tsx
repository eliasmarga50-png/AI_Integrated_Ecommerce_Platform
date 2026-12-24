"use client";

import type { ReactNode } from "react";
import { cn } from "@/lib/utils";

export interface GlobalHeaderProps {
  logoSlot?: ReactNode;
  locationSlot?: ReactNode;
  searchSlot?: ReactNode;
  aiSearchSlot?: ReactNode;
  actionsSlot?: ReactNode;
  mobileNavSlot?: ReactNode;
  categoryBarSlot?: ReactNode;
  className?: string;
}

export function GlobalHeader({
  logoSlot,
  locationSlot,
  searchSlot,
  aiSearchSlot,
  actionsSlot,
  mobileNavSlot,
  categoryBarSlot,
  className,
}: GlobalHeaderProps) {
  return (
    <header className={cn("sticky top-0 z-40 border-b border-border bg-surface shadow-2xs", className)}>
      <div className="marketplace-container flex flex-wrap items-center justify-between gap-3 py-3">
        <div className="flex items-center gap-3">
          {mobileNavSlot}
          {logoSlot}
          <div className="hidden lg:block">{locationSlot}</div>
        </div>

        <div className="order-3 flex w-full items-center gap-2 md:order-2 md:flex-1 md:max-w-2xl">
          <div className="flex-1">{searchSlot}</div>
          {aiSearchSlot}
        </div>

        <div className="order-2 flex items-center gap-1.5 sm:gap-2 md:order-3">
          {actionsSlot}
        </div>
      </div>

      {categoryBarSlot ? (
        <div className="border-t border-border bg-surface-muted/70">{categoryBarSlot}</div>
      ) : null}
    </header>
  );
}
