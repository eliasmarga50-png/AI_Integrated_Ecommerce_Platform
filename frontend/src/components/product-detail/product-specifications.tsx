export interface ProductSpecificationsProps {
  attributes?: Record<string, string>;
  brand?: string;
  categoryName: string;
}

export function ProductSpecifications({
  attributes,
  brand,
  categoryName,
}: ProductSpecificationsProps) {
  const entries: Array<[string, string]> = [
    ["Category", categoryName],
    ...(brand ? ([["Brand", brand]] as Array<[string, string]>) : []),
    ...Object.entries(attributes ?? {}),
  ];

  return (
    <section aria-labelledby="specs-heading" className="rounded-xl border border-border bg-surface p-5 space-y-3">
      <h2 id="specs-heading" className="text-base font-semibold">
        Product Specifications
      </h2>
      <dl className="divide-y divide-border text-sm">
        {entries.map(([key, value]) => (
          <div key={key} className="grid grid-cols-2 gap-2 py-2">
            <dt className="text-muted-foreground">{key}</dt>
            <dd className="font-medium text-foreground">{value}</dd>
          </div>
        ))}
      </dl>
    </section>
  );
}
