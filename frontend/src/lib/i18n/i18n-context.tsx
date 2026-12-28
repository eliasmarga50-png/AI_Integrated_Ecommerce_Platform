"use client";

import {
  createContext,
  useCallback,
  useContext,
  useEffect,
  useMemo,
  useState,
  type ReactNode,
} from "react";
import {
  MARKETPLACE_DICTIONARIES,
  formatEtbCurrency,
  type MarketplaceDictionary,
  type SupportedLocale,
} from "@/lib/i18n/dictionaries";

const STORAGE_KEY = "marketplace_locale";

interface I18nContextValue {
  locale: SupportedLocale;
  dict: MarketplaceDictionary;
  setLocale: (next: SupportedLocale) => void;
  formatEtb: (amount: number | string) => string;
}

const I18nContext = createContext<I18nContextValue | null>(null);

export function I18nProvider({ children }: { children: ReactNode }) {
  const [locale, setLocaleState] = useState<SupportedLocale>("en");

  useEffect(() => {
    let active = true;
    Promise.resolve().then(() => {
      if (!active) return;
      try {
        const saved = window.localStorage.getItem(STORAGE_KEY) as SupportedLocale | null;
        if (saved === "en" || saved === "om" || saved === "am") {
          setLocaleState(saved);
          document.documentElement.lang = saved;
        }
      } catch {
        // Ignore storage access errors in restricted environments
      }
    });
    return () => {
      active = false;
    };
  }, []);

  const setLocale = useCallback((next: SupportedLocale) => {
    setLocaleState(next);
    try {
      window.localStorage.setItem(STORAGE_KEY, next);
      document.documentElement.lang = next;
    } catch {
      // Ignore storage errors
    }
  }, []);

  const value = useMemo<I18nContextValue>(
    () => ({
      locale,
      dict: MARKETPLACE_DICTIONARIES[locale],
      setLocale,
      formatEtb: (amount) => formatEtbCurrency(amount, locale),
    }),
    [locale, setLocale],
  );

  return <I18nContext.Provider value={value}>{children}</I18nContext.Provider>;
}

export function useI18n(): I18nContextValue {
  const ctx = useContext(I18nContext);
  if (!ctx) {
    return {
      locale: "en",
      dict: MARKETPLACE_DICTIONARIES.en,
      setLocale: () => {},
      formatEtb: (amount) => formatEtbCurrency(amount, "en"),
    };
  }
  return ctx;
}
