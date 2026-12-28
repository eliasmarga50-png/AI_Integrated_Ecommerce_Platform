"use client";

import { useEffect, useState, type FormEvent } from "react";
import { AlertTriangle, CheckCircle2, Sparkles, TrendingUp } from "lucide-react";

import {
  fetchSellerAiInsights,
  generateSellerListingAssist,
} from "@/lib/api/ai-phase10";
import type {
  SellerInsightsResponse,
  SellerListingAssistResponse,
} from "@/types";

export function SellerAiCopilot() {
  const [insights, setInsights] = useState<SellerInsightsResponse | null>(null);
  const [insightsLoading, setInsightsLoading] = useState(true);
  const [titleInput, setTitleInput] = useState("");
  const [notesInput, setNotesInput] = useState("");
  const [priceInput, setPriceInput] = useState("");
  const [draft, setDraft] = useState<SellerListingAssistResponse | null>(null);
  const [approvedDraft, setApprovedDraft] = useState(false);
  const [generating, setGenerating] = useState(false);
  const [error, setError] = useState<string | null>(null);

  useEffect(() => {
    let active = true;
    fetchSellerAiInsights()
      .then((res) => {
        if (active) setInsights(res);
      })
      .catch(() => {
        if (active) setInsights(null);
      })
      .finally(() => {
        if (active) setInsightsLoading(false);
      });
    return () => {
      active = false;
    };
  }, []);

  async function handleGenerate(e: FormEvent) {
    e.preventDefault();
    if (!titleInput.trim() || generating) return;

    setGenerating(true);
    setError(null);
    setApprovedDraft(false);
    try {
      const res = await generateSellerListingAssist({
        title: titleInput.trim(),
        notes: notesInput.trim(),
        price: priceInput.trim() || undefined,
      });
      setDraft(res);
    } catch (err) {
      setError(
        err instanceof Error ? err.message : "Unable to generate listing draft.",
      );
    } finally {
      setGenerating(false);
    }
  }

  return (
    <section
      aria-label="AI Seller Copilot"
      className="space-y-6 rounded-2xl border border-slate-200 bg-white p-5 shadow-sm"
    >
      <div className="flex flex-wrap items-center justify-between gap-3 border-b border-slate-100 pb-4">
        <div className="flex items-center gap-2.5">
          <div className="flex h-9 w-9 items-center justify-center rounded-full bg-amber-100 text-amber-700">
            <Sparkles className="h-5 w-5" />
          </div>
          <div>
            <h2 className="text-lg font-semibold text-slate-900">
              AI Seller Copilot
            </h2>
            <p className="text-xs text-slate-500">
              Draft listings (requires your approval), pricing guidance, low-stock alerts, and review sentiment
            </p>
          </div>
        </div>
        {insights ? (
          <span className="rounded-full bg-slate-100 px-3 py-1 text-xs font-medium text-slate-700">
            AI Quota: {insights.aiUsage.remaining}/{insights.aiUsage.dailyLimit} left today
          </span>
        ) : null}
      </div>

      {/* Listing Draft Assistant */}
      <div className="grid gap-6 lg:grid-cols-2">
        <form onSubmit={handleGenerate} className="space-y-3 rounded-xl border border-slate-200 p-4">
          <h3 className="text-sm font-semibold text-slate-900">
            AI Listing Draft &amp; Quality Assistant
          </h3>
          <input
            type="text"
            value={titleInput}
            onChange={(e) => setTitleInput(e.target.value)}
            placeholder="Product name or idea (e.g. USB-C Mechanical Keyboard)"
            aria-label="Product idea or title"
            className="w-full rounded-lg border border-slate-300 px-3 py-2 text-sm"
          />
          <textarea
            rows={2}
            value={notesInput}
            onChange={(e) => setNotesInput(e.target.value)}
            placeholder="Key specs, materials, or warranty notes..."
            aria-label="Product notes"
            className="w-full rounded-lg border border-slate-300 px-3 py-2 text-sm"
          />
          <div className="flex items-center gap-2">
            <input
              type="text"
              value={priceInput}
              onChange={(e) => setPriceInput(e.target.value)}
              placeholder="Target price (ETB)"
              aria-label="Target price"
              className="w-40 rounded-lg border border-slate-300 px-3 py-2 text-sm"
            />
            <button
              type="submit"
              disabled={!titleInput.trim() || generating}
              className="rounded-lg bg-amber-600 px-4 py-2 text-sm font-semibold text-white hover:bg-amber-700 disabled:opacity-50"
            >
              {generating ? "Generating..." : "Generate Draft"}
            </button>
          </div>
          {error ? (
            <p role="alert" className="text-xs font-medium text-rose-600">
              {error}
            </p>
          ) : null}
        </form>

        <div className="rounded-xl border border-slate-200 bg-slate-50/70 p-4">
          {draft ? (
            <div className="space-y-2.5">
              <div className="flex items-center justify-between">
                <span className="text-xs font-semibold uppercase tracking-wide text-amber-700">
                  Draft Suggestion (Requires Seller Approval)
                </span>
                <span className="rounded-full bg-white px-2.5 py-0.5 text-xs font-semibold text-slate-700">
                  Quality: {draft.qualityFeedback.score}/100 ({draft.qualityFeedback.grade})
                </span>
              </div>
              <p className="text-sm font-semibold text-slate-900">
                {draft.suggestedTitle}
              </p>
              <p className="text-xs leading-relaxed text-slate-700">
                {draft.suggestedDescription}
              </p>
              {draft.suggestedCategory ? (
                <p className="text-xs text-slate-600">
                  Suggested Category:{" "}
                  <span className="font-semibold">{draft.suggestedCategory.name}</span>
                </p>
              ) : null}
              <div className="flex flex-wrap gap-1.5">
                {draft.suggestedKeywords.map((kw) => (
                  <span
                    key={kw}
                    className="rounded-full border border-slate-200 bg-white px-2 py-0.5 text-[11px] text-slate-600"
                  >
                    #{kw}
                  </span>
                ))}
              </div>
              <div className="pt-1">
                {approvedDraft ? (
                  <span className="inline-flex items-center gap-1 text-xs font-semibold text-emerald-700">
                    <CheckCircle2 className="h-4 w-4" />
                    Draft approved for your product form
                  </span>
                ) : (
                  <button
                    type="button"
                    onClick={() => setApprovedDraft(true)}
                    className="rounded-lg bg-slate-900 px-3 py-1.5 text-xs font-semibold text-white hover:bg-slate-800"
                  >
                    Approve Draft
                  </button>
                )}
              </div>
            </div>
          ) : (
            <p className="text-xs text-slate-500">
              Generate a listing draft to preview AI title, description, category, keywords, and quality score before publishing.
            </p>
          )}
        </div>
      </div>

      {/* Store Insights */}
      {insightsLoading ? (
        <p className="text-xs text-slate-500">Loading store AI insights...</p>
      ) : insights ? (
        <div className="grid gap-4 md:grid-cols-3">
          <div className="rounded-xl border border-slate-200 p-4">
            <div className="flex items-center gap-1.5 text-xs font-semibold text-slate-700">
              <AlertTriangle className="h-4 w-4 text-amber-600" />
              Low-Stock &amp; Replenishment ({insights.lowStockAlerts.length})
            </div>
            {insights.lowStockAlerts.length === 0 ? (
              <p className="mt-2 text-xs text-slate-500">All products are sufficiently stocked.</p>
            ) : (
              <ul className="mt-2 space-y-1.5 text-xs text-slate-700">
                {insights.lowStockAlerts.slice(0, 4).map((item) => (
                  <li key={item.productId} className="flex justify-between gap-2">
                    <span className="truncate font-medium">{item.name}</span>
                    <span className="text-amber-700">
                      {item.stock} left (+{item.recommendedRestockUnits})
                    </span>
                  </li>
                ))}
              </ul>
            )}
          </div>

          <div className="rounded-xl border border-slate-200 p-4">
            <div className="flex items-center gap-1.5 text-xs font-semibold text-slate-700">
              <TrendingUp className="h-4 w-4 text-emerald-600" />
              Pricing &amp; Promo Insights
            </div>
            <ul className="mt-2 space-y-1.5 text-xs text-slate-700">
              {insights.promotionalSuggestions.slice(0, 2).map((s) => (
                <li key={s}>{s}</li>
              ))}
              {insights.pricingInsights.slice(0, 2).map((p) => (
                <li key={p.productId} className="text-slate-600">
                  <span className="font-medium text-slate-800">{p.name}:</span> {p.guidance}
                </li>
              ))}
            </ul>
          </div>

          <div className="rounded-xl border border-slate-200 p-4">
            <div className="text-xs font-semibold text-slate-700">
              Review Sentiment ({insights.reviewSentiment.totalReviews} reviews)
            </div>
            <p className="mt-2 text-xs text-slate-600">
              Positive: {insights.reviewSentiment.counts.positive ?? 0} · Neutral:{" "}
              {insights.reviewSentiment.counts.neutral ?? 0} · Negative:{" "}
              {insights.reviewSentiment.counts.negative ?? 0}
            </p>
            {insights.reviewSentiment.complaintSummaries.length > 0 ? (
              <ul className="mt-2 space-y-1 text-xs text-rose-700">
                {insights.reviewSentiment.complaintSummaries.slice(0, 2).map((c) => (
                  <li key={c} className="line-clamp-2">
                    {c}
                  </li>
                ))}
              </ul>
            ) : (
              <p className="mt-2 text-xs text-slate-500">No recent negative review complaints.</p>
            )}
          </div>
        </div>
      ) : null}
    </section>
  );
}
