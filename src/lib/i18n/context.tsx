"use client";

import React, { createContext, useContext, useEffect, useState, useCallback } from "react";
import {
  type AppLocale,
  LOCALE_OPTIONS,
  isValidLocale,
  setActiveLocale,
} from "./types";
import { UI_PHRASES, translateDynamicPattern } from "./phrases";

export type { AppLocale };
export { LOCALE_OPTIONS };

const STORAGE_KEY = "app_locale";

function decodeHtmlEntities(input: string): string {
  return input
    .replace(/&amp;/g, "&")
    .replace(/&quot;/g, '"')
    .replace(/&#39;/g, "'")
    .replace(/&lt;/g, "<")
    .replace(/&gt;/g, ">")
    .replace(/&times;/g, "×");
}

export function translateText(text: string, locale: AppLocale): string {
  if (!text || locale === "id") return text;

  const decoded = decodeHtmlEntities(text);
  const leadingMatch = decoded.match(/^\s*/);
  const trailingMatch = decoded.match(/\s*$/);
  const leading = leadingMatch ? leadingMatch[0] : "";
  const trailing = trailingMatch ? trailingMatch[0] : "";
  const normalized = decoded.replace(/\s+/g, " ").trim();

  if (!normalized) return text;

  const exact = UI_PHRASES[normalized];
  if (exact) {
    return `${leading}${exact[locale]}${trailing}`;
  }

  const dynamicHit = translateDynamicPattern(normalized, locale);
  if (dynamicHit) {
    return `${leading}${dynamicHit}${trailing}`;
  }

  return text;
}

interface LanguageContextValue {
  locale: AppLocale;
  setLocale: (next: AppLocale) => void;
  tr: (text: string) => string;
}

const LanguageContext = createContext<LanguageContextValue>({
  locale: "id",
  setLocale: () => {},
  tr: (text: string) => text,
});

export function LanguageProvider({ children }: { children: React.ReactNode }) {
  const [locale, setLocaleState] = useState<AppLocale>("id");

  useEffect(() => {
    try {
      const saved = window.localStorage.getItem(STORAGE_KEY);
      if (isValidLocale(saved)) {
        setActiveLocale(saved);
        setLocaleState(saved);
        const opt = LOCALE_OPTIONS.find((o) => o.code === saved);
        if (opt) {
          document.documentElement.lang = opt.htmlLang;
        }
      }
    } catch {
      // ignore storage errors
    }
  }, []);

  const setLocale = useCallback((next: AppLocale) => {
    setActiveLocale(next);
    setLocaleState(next);
    try {
      window.localStorage.setItem(STORAGE_KEY, next);
      const opt = LOCALE_OPTIONS.find((o) => o.code === next);
      if (opt) {
        document.documentElement.lang = opt.htmlLang;
      }
    } catch {
      // ignore storage errors
    }
  }, []);

  const tr = useCallback(
    (text: string) => translateText(text, locale),
    [locale]
  );

  return (
    <LanguageContext.Provider value={{ locale, setLocale, tr }}>
      {children}
    </LanguageContext.Provider>
  );
}

export function useLanguage(): LanguageContextValue {
  return useContext(LanguageContext);
}

