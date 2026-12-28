"use client";

import { useEffect, useState } from "react";
import { Download, ShieldAlert, ShieldCheck, Sparkles } from "lucide-react";

import {
  fetchAdminAiAnalytics,
  fetchAdminModerationQueue,
  getAdminAnalyticsCsvUrl,
  submitAdminModerationDecision,
} from "@/lib/api/ai-phase10";
import type { AdminAnalyticsResponse, AdminModerationItem } from "@/types";

export function AdminAiAnalyticsPanel() {
  const [days, setDays] = useState<number | "all">(30);
  const [category, setCategory] = useState("");
  const [analytics, setAnalytics] = useState<AdminAnalyticsResponse | null>(null);
  const [moderation, setModeration] = useState<AdminModerationItem[]>([]);
  const [loading, setLoading] = useState(true);
  const [actionMessage, setActionMessage] = useState<string | null>(null);

  const [reloadTick, setReloadTick] = useState(0);

  useEffect(() => {
    let active = true;
    Promise.all([
      fetchAdminAiAnalytics({ days, category: category.trim() || undefined }),
      fetchAdminModerationQueue(),
    ])
      .then(([report, queue]) => {
        if (!active) return;
        setAnalytics(report);
        setModeration(queue.items);
      })
      .catch(() => {
        if (active) setAnalytics(null);
      })
      .finally(() => {
        if (active) setLoading(false);
      });
    return () => {
      active = false;
    };
  }, [days, category, reloadTick]);

  async function handleModeration(productId: number, decision: "approve" | "reject") {
    try {
      const res = await submitAdminModerationDecision(productId, decision);
      setActionMessage(
        `Human decision recorded: ${res.name} was ${res.decision}d.`,
      );
      setReloadTick((t) => t + 1);
    } catch {
      setActionMessage("Failed to apply moderation decision.");
    }
  }

  return (
    <section
      aria-label="Admin AI Analytics & Moderation"
      className="space-y-6 rounded-2xl border border-slate-200 bg-white p-5 shadow-sm"
    >
      <div className="flex flex-wrap items-center justify-between gap-3 border-b border-slate-100 pb-4">
        <div className="flex items-center gap-2.5">
          <div className="flex h-9 w-9 items-center justify-center rounded-full bg-slate-900 text-white">
            <Sparkles className="h-4 w-4" />
          </div>
          <div>
            <h2 className="text-lg font-semibold text-slate-900">
              AI Marketplace Analytics &amp; Moderation
            </h2>
            <p className="text-xs text-slate-500">
              KPI reporting, seller &amp; category analytics, CSV exports, and human-approved moderation
            </p>
          </div>
        </div>

        <div className="flex flex-wrap items-center gap-2">
          <select
            aria-label="Analytics timeframe"
            value={String(days)}
            onChange={(e) => {
              const val = e.target.value;
              setDays(val === "all" ? "all" : Number(val));
            }}
            className="rounded-lg border border-slate-300 px-3 py-1.5 text-xs font-medium text-slate-700"
          >
            <option value="7">Last 7 days</option>
            <option value="30">Last 30 days</option>
            <option value="90">Last 90 days</option>
            <option value="all">All time</option>
          </select>

          <input
            type="text"
            value={category}
            onChange={(e) => setCategory(e.target.value)}
            placeholder="Filter category slug..."
            aria-label="Filter by category slug"
            className="w-44 rounded-lg border border-slate-300 px-3 py-1.5 text-xs"
          />

          <a
            href={getAdminAnalyticsCsvUrl({ days, category: category.trim() || undefined })}
            className="inline-flex items-center gap-1.5 rounded-lg border border-slate-300 bg-slate-50 px-3 py-1.5 text-xs font-semibold text-slate-800 hover:bg-slate-100"
          >
            <Download className="h-3.5 w-3.5" />
            Export CSV
          </a>
        </div>
      </div>

      {loading && !analytics ? (
        <p className="text-xs text-slate-500">Loading AI analytics...</p>
      ) : analytics ? (
        <>
          <div className="rounded-xl border border-amber-200 bg-amber-50/50 p-4 text-sm text-slate-800">
            <span className="font-semibold text-amber-900">AI Executive Report: </span>
            {analytics.executiveSummary}
          </div>

          <div className="grid gap-3 sm:grid-cols-2 lg:grid-cols-4">
            <div className="rounded-xl border border-slate-200 p-3.5">
              <p className="text-xs text-slate-500">GMV</p>
              <p className="mt-1 text-lg font-bold text-slate-900">
                ETB {analytics.kpis.gmv.toFixed(2)}
              </p>
            </div>
            <div className="rounded-xl border border-slate-200 p-3.5">
              <p className="text-xs text-slate-500">Active / Total Orders</p>
              <p className="mt-1 text-lg font-bold text-slate-900">
                {analytics.kpis.activeOrders} / {analytics.kpis.totalOrders}
              </p>
            </div>
            <div className="rounded-xl border border-slate-200 p-3.5">
              <p className="text-xs text-slate-500">Conversion Proxy</p>
              <p className="mt-1 text-lg font-bold text-slate-900">
                {analytics.kpis.conversionRatePercent}%
              </p>
            </div>
            <div className="rounded-xl border border-slate-200 p-3.5">
              <p className="text-xs text-slate-500">AI Usage &amp; Est. Cost</p>
              <p className="mt-1 text-lg font-bold text-slate-900">
                {analytics.aiUsageMonitoring.totalRequests} req (${analytics.aiUsageMonitoring.estimatedCostUsd.toFixed(4)})
              </p>
            </div>
          </div>

          {analytics.suspiciousActivityIndicators.length > 0 ? (
            <div className="rounded-xl border border-rose-200 bg-rose-50 p-4">
              <div className="flex items-center gap-1.5 text-xs font-semibold text-rose-800">
                <ShieldAlert className="h-4 w-4" />
                Suspicious Activity Indicators
              </div>
              <ul className="mt-2 space-y-1 text-xs text-rose-700">
                {analytics.suspiciousActivityIndicators.map((ind) => (
                  <li key={ind.type}>
                    [{ind.severity.toUpperCase()}] {ind.detail}
                  </li>
                ))}
              </ul>
            </div>
          ) : null}

          {/* Human-in-the-loop Moderation Queue */}
          <div className="space-y-2.5">
            <h3 className="text-sm font-semibold text-slate-900">
              AI-Assisted Product Moderation Queue (Human Approval Required)
            </h3>
            {actionMessage ? (
              <p className="text-xs font-medium text-emerald-700">{actionMessage}</p>
            ) : null}
            {moderation.length === 0 ? (
              <p className="text-xs text-slate-500">No flagged products awaiting moderation.</p>
            ) : (
              <div className="space-y-2">
                {moderation.slice(0, 6).map((item) => (
                  <div
                    key={item.productId}
                    className="flex flex-wrap items-center justify-between gap-3 rounded-xl border border-slate-200 p-3"
                  >
                    <div>
                      <p className="text-sm font-semibold text-slate-900">
                        {item.name}{" "}
                        <span className="text-xs font-normal text-slate-500">
                          ({item.shopName})
                        </span>
                      </p>
                      <p className="text-xs text-amber-700">
                        Flags: {item.aiFlags.join(", ")}
                      </p>
                    </div>
                    <div className="flex items-center gap-2">
                      <button
                        type="button"
                        onClick={() => void handleModeration(item.productId, "approve")}
                        className="inline-flex items-center gap-1 rounded-lg bg-emerald-600 px-3 py-1.5 text-xs font-semibold text-white hover:bg-emerald-700"
                      >
                        <ShieldCheck className="h-3.5 w-3.5" />
                        Approve
                      </button>
                      <button
                        type="button"
                        onClick={() => void handleModeration(item.productId, "reject")}
                        className="rounded-lg bg-rose-600 px-3 py-1.5 text-xs font-semibold text-white hover:bg-rose-700"
                      >
                        Reject
                      </button>
                    </div>
                  </div>
                ))}
              </div>
            )}
          </div>
        </>
      ) : null}
    </section>
  );
}
