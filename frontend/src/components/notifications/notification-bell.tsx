"use client";

import { useEffect, useState } from "react";
import Link from "next/link";
import { Bell } from "lucide-react";

import { fetchNotifications, markNotificationsRead } from "@/lib/api/engagement";
import type { NotificationItem } from "@/types";

export function NotificationBell() {
  const [open, setOpen] = useState(false);
  const [unreadCount, setUnreadCount] = useState(0);
  const [items, setItems] = useState<NotificationItem[]>([]);

  useEffect(() => {
    let active = true;
    fetchNotifications()
      .then((res) => {
        if (!active) return;
        setUnreadCount(res.unreadCount);
        setItems(res.items);
      })
      .catch(() => {
        // Guest or unauthenticated session
      });
    return () => {
      active = false;
    };
  }, []);

  async function handleMarkAllRead() {
    try {
      await markNotificationsRead();
      setUnreadCount(0);
      setItems((prev) => prev.map((n) => ({ ...n, isRead: true })));
    } catch {
      // Ignore transient errors
    }
  }

  return (
    <div className="relative">
      <button
        type="button"
        aria-label="Notifications"
        onClick={() => setOpen((prev) => !prev)}
        className="relative inline-flex items-center justify-center rounded-lg border border-slate-200 bg-white p-2 text-slate-700 hover:bg-slate-50"
      >
        <Bell className="h-4 w-4" />
        {unreadCount > 0 ? (
          <span className="absolute -top-1 -right-1 rounded-full bg-amber-600 px-1.5 text-[10px] font-bold text-white">
            {unreadCount}
          </span>
        ) : null}
      </button>

      {open ? (
        <div
          role="region"
          aria-label="Recent notifications"
          className="absolute right-0 z-50 mt-2 w-72 rounded-xl border border-slate-200 bg-white p-3 shadow-lg"
        >
          <div className="flex items-center justify-between border-b border-slate-100 pb-2">
            <span className="text-xs font-semibold text-slate-900">Notifications</span>
            {unreadCount > 0 ? (
              <button
                type="button"
                onClick={() => void handleMarkAllRead()}
                className="text-[11px] font-medium text-amber-700 hover:underline"
              >
                Mark all read
              </button>
            ) : null}
          </div>
          {items.length === 0 ? (
            <p className="py-4 text-center text-xs text-slate-500">No notifications yet.</p>
          ) : (
            <ul className="mt-2 max-h-60 space-y-2 overflow-y-auto">
              {items.slice(0, 6).map((item) => (
                <li
                  key={item.id}
                  className={`rounded-lg p-2 text-xs ${
                    item.isRead ? "bg-slate-50 text-slate-600" : "bg-amber-50/70 text-slate-900"
                  }`}
                >
                  <p className="font-semibold">{item.title}</p>
                  <p className="mt-0.5 line-clamp-2">{item.message}</p>
                  {item.linkUrl ? (
                    <Link
                      href={item.linkUrl}
                      className="mt-1 inline-block text-[11px] font-medium text-amber-700 hover:underline"
                    >
                      Open →
                    </Link>
                  ) : null}
                </li>
              ))}
            </ul>
          )}
        </div>
      ) : null}
    </div>
  );
}
