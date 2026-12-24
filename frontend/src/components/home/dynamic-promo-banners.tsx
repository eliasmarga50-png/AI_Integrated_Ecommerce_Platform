import Link from "next/link";

export interface PromoBannerData {
  id: string;
  eyebrow: string;
  title: string;
  description: string;
  ctaLabel: string;
  href: string;
}

export interface DynamicPromoBannersProps {
  banners: PromoBannerData[];
}

export function DynamicPromoBanners({ banners }: DynamicPromoBannersProps) {
  if (banners.length === 0) return null;

  return (
    <section aria-label="Promotional banners" className="grid gap-4 md:grid-cols-2">
      {banners.map((banner) => (
        <div
          key={banner.id}
          className="flex flex-col justify-between rounded-2xl border border-border bg-gradient-to-r from-slate-900 to-teal-900 p-6 text-white shadow-sm"
        >
          <div className="space-y-1.5">
            <span className="text-[11px] font-semibold uppercase tracking-wider text-amber-300">
              {banner.eyebrow}
            </span>
            <h3 className="text-lg font-bold">{banner.title}</h3>
            <p className="text-xs text-slate-200 sm:text-sm">{banner.description}</p>
          </div>
          <div className="pt-4">
            <Link
              href={banner.href}
              className="inline-flex min-h-[40px] items-center rounded-lg bg-white px-4 py-2 text-xs font-semibold text-slate-900 hover:bg-slate-100"
            >
              {banner.ctaLabel} →
            </Link>
          </div>
        </div>
      ))}
    </section>
  );
}
