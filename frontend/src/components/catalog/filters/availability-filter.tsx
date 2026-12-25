"use client";

export interface AvailabilityFilterProps {
  checked: boolean;
  onChange: (inStockOnly: boolean) => void;
}

export function AvailabilityFilter({ checked, onChange }: AvailabilityFilterProps) {
  return (
    <label className="flex cursor-pointer items-center gap-2 text-sm text-foreground">
      <input
        type="checkbox"
        checked={checked}
        onChange={(e) => onChange(e.target.checked)}
        className="h-4 w-4 rounded border-border accent-primary"
      />
      <span>In stock &amp; ready to ship</span>
    </label>
  );
}
