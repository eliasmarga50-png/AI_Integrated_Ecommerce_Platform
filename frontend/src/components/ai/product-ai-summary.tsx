"use client";

import { useEffect, useState } from "react";
import { Sparkles } from "lucide-react";

import { fetchAiProductSummary } from "@/lib/api/ai";
import type { AiProductSummary } from "@/types";

export function ProductAiSummary({ slug }: { slug: string }) {
  const [summary, setSummary] = useState<AiProductSummary | null>(null);

  useEffect(() => {
    let cancelled = false;
    fetchAiProductSummary(slug)
      .then((res) => {
        if (!cancelled) setSummary(res);
      })
      .catch(() => {
        if (!cancelled) setSummary(null);
      });
    return () => {
      cancelled = true;
    };
  }, [slug]);

  if (!summary) return null;

  return (
    <section
      aria-label="AI Product Summary"
      className="rounded-xl border border-amber-200 bg-amber-50/50 p-4"
    >
      <div className="flex items-center gap-2 text-sm font-semibold text-slate-900">
        <Sparkles className="h-4 w-4 text-amber-600" />
        AI Catalog Summary
      </div>
      <p className="mt-1.5 text-sm leading-relaxed text-slate-700">
        {summary.summary}
      </p>
      {summary.highlights.length > 0 ? (
        <ul className="mt-2.5 flex flex-wrap gap-2">
          {summary.highlights.map((item) => (
            <li
              key={item}
              className="rounded-full border border-amber-200 bg-white px-2.5 py-1 text-xs text-slate-700"
            >
              {item}
            </li>
          ))}
        </ul>
      ) : null}
    </section>
  );
}
