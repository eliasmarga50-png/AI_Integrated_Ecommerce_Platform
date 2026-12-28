"use client";

import { useEffect, useState } from "react";
import { UserCheck, UserPlus } from "lucide-react";

import { fetchShopFollowStatus, toggleShopFollow } from "@/lib/api/engagement";
import { useI18n } from "@/lib/i18n/i18n-context";

export function ShopFollowButton({ shopSlug }: { shopSlug: string }) {
  const { dict } = useI18n();
  const [isFollowing, setIsFollowing] = useState(false);
  const [followerCount, setFollowerCount] = useState(0);
  const [busy, setBusy] = useState(false);

  useEffect(() => {
    let active = true;
    fetchShopFollowStatus(shopSlug)
      .then((res) => {
        if (!active) return;
        setIsFollowing(res.isFollowing);
        setFollowerCount(res.followerCount);
      })
      .catch(() => {
        // Ignore if unavailable
      });
    return () => {
      active = false;
    };
  }, [shopSlug]);

  async function handleToggle() {
    if (busy) return;
    setBusy(true);
    try {
      const res = await toggleShopFollow(shopSlug);
      setIsFollowing(res.isFollowing);
      setFollowerCount(res.followerCount);
    } catch {
      // Requires sign-in
    } finally {
      setBusy(false);
    }
  }

  return (
    <button
      type="button"
      onClick={() => void handleToggle()}
      disabled={busy}
      className={`inline-flex items-center gap-1.5 rounded-lg border px-3 py-1.5 text-xs font-semibold transition ${
        isFollowing
          ? "border-emerald-300 bg-emerald-50 text-emerald-800"
          : "border-slate-300 bg-white text-slate-800 hover:bg-slate-50"
      }`}
    >
      {isFollowing ? (
        <UserCheck className="h-3.5 w-3.5" />
      ) : (
        <UserPlus className="h-3.5 w-3.5" />
      )}
      <span>{isFollowing ? dict.followingShop : dict.followShop}</span>
      <span className="text-slate-500">({followerCount})</span>
    </button>
  );
}
