import Link from "next/link";
import { ShieldCheck, Truck, Zap } from "lucide-react";

export interface CampaignItem {
  id: string;
  title: string;
  subtitle: string;
  ctaLabel: string;
  href: string;
  tone?: "primary" | "accent" | "neutral";
}

export interface PromoCampaignSectionProps {
  campaigns?: CampaignItem[];
}

const DEFAULT_CAMPAIGNS: CampaignItem[] = [
  {
    id: "verified-vendors",
    title: "Verified Local Suppliers",
    subtitle: "Shop directly from vetted storefronts with transparent pricing.",
    ctaLabel: "Explore shops",
    href: "/shops",
    tone: "primary",
  },
  {
    id: "flash-savings",
    title: "Weekly Marketplace Deals",
    subtitle: "Freshly updated offers across electronics, coffee, and essentials.",
    ctaLabel: "View deals",
    href: "/products?sort=popular",
    tone: "accent",
  },
  {
    id: "fast-delivery",
    title: "Reliable Regional Delivery",
    subtitle: "Track multi-vendor orders from checkout to doorstep.",
    ctaLabel: "Track orders",
    href: "/orders",
    tone: "neutral",
  },
];

export function PromoCampaignSection({ campaigns = DEFAULT_CAMPAIGNS }: PromoCampaignSectionProps) {
  if (campaigns.length === 0) return null;

  return (
    <section aria-label="Marketplace highlights" className="grid gap-4 sm:grid-cols-2 lg:grid-cols-3">
      {campaigns.map((camp, idx) => {
        const Icon = idx === 0 ? ShieldCheck : idx === 1 ? Zap : Truck;
        return (
          <Link
            key={camp.id}
            href={camp.href}
            className="group flex items-start gap-3 rounded-xl border border-border bg-surface p-4 transition-shadow hover:shadow-sm"
          >
            <span className="flex h-10 w-10 shrink-0 items-center justify-center rounded-lg bg-primary/10 text-primary">
              <Icon className="h-5 w-5" aria-hidden="true" />
            </span>
            <div className="space-y-1">
              <h2 className="text-sm font-semibold text-foreground group-hover:text-primary">
                {camp.title}
              </h2>
              <p className="text-xs text-muted-foreground">{camp.subtitle}</p>
              <span className="inline-block text-xs font-semibold text-primary">
                {camp.ctaLabel} →
              </span>
            </div>
          </Link>
        );
      })}
    </section>
  );
}
