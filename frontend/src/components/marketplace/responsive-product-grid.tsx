import type { ReactNode } from "react";
import { cn } from "@/lib/utils";

export interface ResponsiveProductGridProps {
  children: ReactNode;
  className?: string;
}

export function ResponsiveProductGrid({ children, className }: ResponsiveProductGridProps) {
  return (
    <div
      className={cn(
        "grid grid-cols-1 gap-4 sm:grid-cols-2 md:grid-cols-3 lg:grid-cols-4 xl:gap-5",
        className
      )}
    >
      {children}
    </div>
  );
}
