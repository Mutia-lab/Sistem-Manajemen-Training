export type AppLocale = "id" | "zh" | "jv";

export interface LocaleOption {
  code: AppLocale;
  label: string;
  nativeLabel: string;
  shortLabel: string;
  htmlLang: string;
}

export const LOCALE_OPTIONS: LocaleOption[] = [
  {
    code: "id",
    label: "Bahasa Indonesia",
    nativeLabel: "Bahasa Indonesia",
    shortLabel: "ID",
    htmlLang: "id",
  },
  {
    code: "zh",
    label: "Bahasa China (Mandarin)",
    nativeLabel: "中文（简体）",
    shortLabel: "中文",
    htmlLang: "zh-CN",
  },
  {
    code: "jv",
    label: "Bahasa Jawa",
    nativeLabel: "Basa Jawa (Krama)",
    shortLabel: "Jawa",
    htmlLang: "jv",
  },
];

let currentActiveLocale: AppLocale = "id";

export function getActiveLocale(): AppLocale {
  return currentActiveLocale;
}

export function setActiveLocale(locale: AppLocale): void {
  currentActiveLocale = locale;
}

export function isValidLocale(val: string | null | undefined): val is AppLocale {
  return val === "id" || val === "zh" || val === "jv";
}

