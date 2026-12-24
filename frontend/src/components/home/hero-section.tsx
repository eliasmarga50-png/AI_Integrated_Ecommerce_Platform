import Link from "next/link";
import { ArrowRight, ShieldCheck, Sparkles } from "lucide-react";

export interface HeroSectionProps {
  productCount?: number;
  shopCount?: number;
}

export function HeroSection({ productCount = 0, shopCount = 0 }: HeroSectionProps) {
  return (
    <section
      aria-labelledby="hero-heading"
      className="relative overflow-hidden rounded-2xl bg-gradient-to-br from-teal-900 via-teal-800 to-slate-900 px-6 py-10 text-white shadow-md sm:px-10 sm:py-14"
    >
      <div className="max-w-2xl space-y-4">
        <div className="inline-flex items-center gap-2 rounded-full bg-white/10 px-3 py-1 text-xs font-medium text-teal-100">
          <Sparkles className="h-3.5 w-3.5 text-amber-300" aria-hidden="true" />
          <span>AI-Assisted Multi-Vendor Marketplace</span>
        </div>

        <h1
          id="hero-heading"
          className="text-2xl font-bold tracking-tight sm:text-4xl lg:text-[2.5rem] lg:leading-tight"
        >
          Discover Verified Sellers &amp; Intelligent Shopping in One Place
        </h1>

        <p className="text-sm text-teal-50/90 sm:text-base">
          Compare products across local and regional suppliers, pay securely with Chapa and Telebirr,
          and get grounded AI product guidance.
        </p>

        <div className="flex flex-wrap items-center gap-3 pt-2">
          <Link
            href="/products"
            className="inline-flex min-h-[44px] items-center gap-2 rounded-lg bg-accent px-5 py-2.5 text-sm font-semibold text-white transition-opacity hover:opacity-90"
          >
            <span>Browse Marketplace</span>
            <ArrowRight className="h-4 w-4" aria-hidden="true" />
          </Link>
          <Link
            href="/ai/assistant"
            className="inline-flex min-h-[44px] items-center gap-2 rounded-lg border border-white/25 bg-white/10 px-5 py-2.5 text-sm font-semibold text-white hover:bg-white/20"
          >
            <span>Try AI Assistant</span>
          </Link>
        </div>

        {(productCount > 0 || shopCount > 0) ? (
          <div className="flex flex-wrap items-center gap-4 pt-3 text-xs text-teal-100">
            <span className="inline-flex items-center gap-1.5">
              <ShieldCheck className="h-4 w-4 text-amber-300" aria-hidden="true" />
              {shopCount} active storefronts
            </span>
            <span>{productCount} live listings</span>
          </div>
        ) : null}
      </div>
    </section>
  );
}
