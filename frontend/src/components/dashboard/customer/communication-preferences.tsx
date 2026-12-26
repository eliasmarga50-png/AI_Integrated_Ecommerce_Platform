"use client";

import { useState } from "react";
import { Bell } from "lucide-react";

export function CommunicationPreferences() {
  const [prefs, setPrefs] = useState({
    orderUpdatesEmail: true,
    orderUpdatesSms: false,
    promotionsEmail: false,
    backInStockInApp: true,
  });

  const toggle = (key: keyof typeof prefs) => {
    setPrefs((prev) => ({ ...prev, [key]: !prev[key] }));
  };

  return (
    <section aria-labelledby="comm-prefs-heading" className="rounded-xl border border-border bg-surface p-5 space-y-3">
      <h2 id="comm-prefs-heading" className="flex items-center gap-2 text-base font-semibold">
        <Bell className="h-4 w-4 text-primary" aria-hidden="true" />
        <span>Communication Preferences</span>
      </h2>
      <div className="space-y-2.5 text-sm">
        {(
          [
            ["orderUpdatesEmail", "Order status & receipt emails"],
            ["orderUpdatesSms", "SMS delivery notifications"],
            ["backInStockInApp", "In-app restock & price-drop alerts"],
            ["promotionsEmail", "Marketplace promotions & flash deals"],
          ] as Array<[keyof typeof prefs, string]>
        ).map(([key, label]) => (
          <label key={key} className="flex cursor-pointer items-center justify-between rounded-lg border border-border px-3 py-2">
            <span>{label}</span>
            <input
              type="checkbox"
              checked={prefs[key]}
              onChange={() => toggle(key)}
              className="h-4 w-4 accent-primary"
            />
          </label>
        ))}
      </div>
    </section>
  );
}
