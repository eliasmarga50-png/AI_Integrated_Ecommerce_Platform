"use client";

import { Globe } from "lucide-react";

import { updateUserPreferences } from "@/lib/api/engagement";
import type { SupportedLocale } from "@/lib/i18n/dictionaries";
import { useI18n } from "@/lib/i18n/i18n-context";

export function LanguageSwitcher() {
  const { locale, setLocale } = useI18n();

  async function handleChange(next: SupportedLocale) {
    setLocale(next);
    try {
      await updateUserPreferences({ language: next });
    } catch {
      // Anonymous users keep preference in localStorage cleanly
    }
  }

  return (
    <label className="inline-flex items-center gap-1.5 rounded-lg border border-slate-200 bg-white px-2.5 py-1.5 text-xs font-medium text-slate-700">
      <Globe className="h-3.5 w-3.5 text-slate-500" />
      <span className="sr-only">Language</span>
      <select
        aria-label="Select marketplace language"
        value={locale}
        onChange={(e) => void handleChange(e.target.value as SupportedLocale)}
        className="bg-transparent text-xs font-medium text-slate-800 focus:outline-none"
      >
        <option value="en">EN</option>
        <option value="om">OM</option>
        <option value="am">AM</option>
      </select>
    </label>
  );
}
