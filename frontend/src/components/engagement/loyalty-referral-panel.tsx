"use client";

import { useEffect, useState, type FormEvent } from "react";
import { Award, Gift } from "lucide-react";

import {
  fetchLoyaltySummary,
  fetchReferralSummary,
  redeemLoyaltyPoints,
  redeemReferralCode,
} from "@/lib/api/engagement";
import { useI18n } from "@/lib/i18n/i18n-context";
import type { LoyaltySummaryResponse, ReferralSummaryResponse } from "@/types";

export function LoyaltyReferralPanel() {
  const { dict, formatEtb } = useI18n();
  const [loyalty, setLoyalty] = useState<LoyaltySummaryResponse | null>(null);
  const [referral, setReferral] = useState<ReferralSummaryResponse | null>(null);
  const [redeemInput, setRedeemInput] = useState("50");
  const [refCodeInput, setRefCodeInput] = useState("");
  const [statusMessage, setStatusMessage] = useState<string | null>(null);
  const [error, setError] = useState<string | null>(null);

  useEffect(() => {
    let active = true;
    Promise.all([fetchLoyaltySummary(), fetchReferralSummary()])
      .then(([loy, ref]) => {
        if (!active) return;
        setLoyalty(loy);
        setReferral(ref);
      })
      .catch(() => {
        // Optional when unauthenticated
      });
    return () => {
      active = false;
    };
  }, []);

  async function handleRedeemPoints(e: FormEvent) {
    e.preventDefault();
    setError(null);
    setStatusMessage(null);
    const pts = Number(redeemInput);
    if (!Number.isFinite(pts) || pts <= 0) return;

    try {
      const res = await redeemLoyaltyPoints(pts);
      setLoyalty((prev) =>
        prev ? { ...prev, pointsBalance: res.pointsBalance } : prev,
      );
      setStatusMessage(
        `Redeemed ${res.redeemedPoints} points (${formatEtb(res.discountEtb)} credit).`,
      );
    } catch (err) {
      setError(err instanceof Error ? err.message : "Unable to redeem points.");
    }
  }

  async function handleRedeemReferral(e: FormEvent) {
    e.preventDefault();
    if (!refCodeInput.trim()) return;
    setError(null);
    setStatusMessage(null);

    try {
      const res = await redeemReferralCode(refCodeInput.trim());
      setStatusMessage(
        `Referral ${res.redeemedCode} applied (+${res.bonusPointsAwarded} points).`,
      );
      setRefCodeInput("");
    } catch (err) {
      setError(err instanceof Error ? err.message : "Unable to apply referral code.");
    }
  }

  return (
    <section
      aria-label="Loyalty and Referrals"
      className="space-y-4 rounded-xl border border-slate-200 bg-white p-5"
    >
      <div className="grid gap-4 sm:grid-cols-2">
        <div className="rounded-lg border border-slate-200 p-4">
          <div className="flex items-center gap-2 text-sm font-semibold text-slate-900">
            <Award className="h-4 w-4 text-amber-600" />
            {dict.loyaltyPoints}
          </div>
          <p className="mt-1 text-2xl font-bold text-slate-900">
            {loyalty ? `${loyalty.pointsBalance} pts` : "0 pts"}
          </p>
          <form onSubmit={handleRedeemPoints} className="mt-3 flex gap-2">
            <input
              type="number"
              min={1}
              value={redeemInput}
              onChange={(e) => setRedeemInput(e.target.value)}
              aria-label="Points to redeem"
              className="w-24 rounded-lg border border-slate-300 px-2.5 py-1.5 text-xs"
            />
            <button
              type="submit"
              className="rounded-lg bg-slate-900 px-3 py-1.5 text-xs font-semibold text-white hover:bg-slate-800"
            >
              Redeem
            </button>
          </form>
        </div>

        <div className="rounded-lg border border-slate-200 p-4">
          <div className="flex items-center gap-2 text-sm font-semibold text-slate-900">
            <Gift className="h-4 w-4 text-emerald-600" />
            {dict.referrals}
          </div>
          <p className="mt-1 text-xs text-slate-600">
            Your code:{" "}
            <span className="font-mono font-bold text-slate-900">
              {referral?.code ?? "—"}
            </span>
          </p>
          <form onSubmit={handleRedeemReferral} className="mt-3 flex gap-2">
            <input
              type="text"
              value={refCodeInput}
              onChange={(e) => setRefCodeInput(e.target.value)}
              placeholder="Enter friend's code"
              aria-label="Referral code"
              className="flex-1 rounded-lg border border-slate-300 px-2.5 py-1.5 text-xs"
            />
            <button
              type="submit"
              className="rounded-lg bg-amber-600 px-3 py-1.5 text-xs font-semibold text-white hover:bg-amber-700"
            >
              Apply
            </button>
          </form>
        </div>
      </div>

      {statusMessage ? (
        <p className="text-xs font-medium text-emerald-700">{statusMessage}</p>
      ) : null}
      {error ? (
        <p role="alert" className="text-xs font-medium text-rose-600">
          {error}
        </p>
      ) : null}
    </section>
  );
}
