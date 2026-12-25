"use client";

const LOCATIONS = ["Jimma", "Addis Ababa", "Adama", "Hawassa", "Bahir Dar"] as const;

export interface LocationFilterProps {
  value?: string;
  onChange: (location?: string) => void;
}

export function LocationFilter({ value = "", onChange }: LocationFilterProps) {
  return (
    <div className="space-y-1.5">
      <label htmlFor="catalog-filter-location" className="text-xs font-medium text-muted-foreground">
        Seller Location
      </label>
      <select
        id="catalog-filter-location"
        value={value}
        onChange={(e) => onChange(e.target.value || undefined)}
        className="h-10 w-full rounded-md border border-border bg-surface px-3 text-sm"
      >
        <option value="">All locations</option>
        {LOCATIONS.map((city) => (
          <option key={city} value={city}>
            {city}
          </option>
        ))}
      </select>
    </div>
  );
}
