"use client";

import { useEffect, useState } from "react";
import Link from "next/link";
import { Sparkles } from "lucide-react";

import { fetchAiRecommendations } from "@/lib/api/ai";
import type { AiRecommendationItem } from "@/types";

interface RecommendationsStripProps {
  productSlug?: string;
  title?: string;
  limit?: number;
}

export function RecommendationsStrip({
  productSlug,
  title = "Recommended for You",
  limit = 4,
}: RecommendationsStripProps) {
  const [items, setItems] = useState<AiRecommendationItem[]>([]);
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    let cancelled = false;
    fetchAiRecommendations({ productSlug, limit })
      .then((res) => {
        if (!cancelled) setItems(res.items);
      })
      .catch(() => {
        if (!cancelled) setItems([]);
      })
      .finally(() => {
        if (!cancelled) setLoading(false);
      });
    return () => {
      cancelled = true;
    };
  }, [productSlug, limit]);

  if (loading) {
    return (
      <section aria-label={title} className="space-y-3">
        <h2 className="text-lg font-semibold text-slate-900">{title}</h2>
        <div className="grid grid-cols-1 gap-3 sm:grid-cols-2 lg:grid-cols-4">
          {Array.from({ length: limit }).map((_, idx) => (
            <div
              key={idx}
              className="h-32 animate-pulse rounded-xl border border-slate-200 bg-slate-100"
            />
          ))}
        </div>
      </section>
    );
  }

  if (items.length === 0) return null;

  return (
    <section aria-label={title} className="space-y-3">
      <div className="flex items-center gap-2">
        <Sparkles className="h-4 w-4 text-amber-600" />
        <h2 className="text-lg font-semibold text-slate-900">{title}</h2>
      </div>
      <div className="grid grid-cols-1 gap-3 sm:grid-cols-2 lg:grid-cols-4">
        {items.map(({ product, reason, strategy }) => (
          <Link
            key={product.id}
            href={`/products/${product.slug}`}
            className="flex flex-col justify-between rounded-xl border border-slate-200 bg-white p-4 transition hover:border-amber-500 hover:shadow-sm"
          >
            <div>
              <span className="inline-block rounded-full bg-amber-50 px-2 py-0.5 text-[10px] font-semibold uppercase tracking-wide text-amber-800">
                {strategy}
              </span>
              <h3 className="mt-2 line-clamp-2 text-sm font-semibold text-slate-900">
                {product.name}
              </h3>
              <p className="mt-1 line-clamp-2 text-xs text-slate-500">
                {reason}
              </p>
            </div>
            <div className="mt-3 flex items-center justify-between">
              <span className="text-sm font-bold text-slate-900">
                ETB {product.price}
              </span>
              <span className="text-xs text-slate-500">{product.shop}</span>
            </div>
          </Link>
        ))}
      </div>
    </section>
  );
}
