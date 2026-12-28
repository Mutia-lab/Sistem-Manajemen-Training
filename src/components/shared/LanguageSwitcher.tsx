"use client";

import React, { useState, useRef, useEffect } from "react";
import { Globe, Check, ChevronDown } from "lucide-react";
import { useLanguage, LOCALE_OPTIONS, type AppLocale } from "@/lib/i18n/context";
import { cn } from "@/lib/utils";

interface LanguageSwitcherProps {
  variant?: "dropdown" | "pills" | "cards";
  className?: string;
}

export function LanguageSwitcher({
  variant = "dropdown",
  className,
}: LanguageSwitcherProps) {
  const { locale, setLocale, tr } = useLanguage();
  const [open, setOpen] = useState(false);
  const wrapRef = useRef<HTMLDivElement>(null);

  useEffect(() => {
    if (!open) return;
    const handleClickOutside = (e: MouseEvent) => {
      if (wrapRef.current && !wrapRef.current.contains(e.target as Node)) {
        setOpen(false);
      }
    };
    document.addEventListener("mousedown", handleClickOutside);
    return () => document.removeEventListener("mousedown", handleClickOutside);
  }, [open]);

  const activeOpt =
    LOCALE_OPTIONS.find((o) => o.code === locale) || LOCALE_OPTIONS[0];

  if (variant === "pills") {
    return (
      <div
        className={cn(
          "inline-flex items-center gap-1 p-1 rounded-full bg-white border border-[#EEE7E9] shadow-2xs",
          className
        )}
        role="group"
        aria-label={tr("Pilih Bahasa")}
      >
        <Globe className="w-3.5 h-3.5 text-[#9B6672] ml-1.5 mr-0.5 shrink-0" />
        {LOCALE_OPTIONS.map((opt) => {
          const active = opt.code === locale;
          return (
            <button
              key={opt.code}
              type="button"
              onClick={() => setLocale(opt.code as AppLocale)}
              className={cn(
                "px-2.5 py-1 rounded-full text-[11px] font-semibold transition-colors cursor-pointer",
                active
                  ? "bg-[#EEC0C8] text-[#9B6672]"
                  : "text-[#77727A] hover:text-[#25232A] hover:bg-[#FAF1F3]"
              )}
              title={opt.nativeLabel}
            >
              {opt.shortLabel}
            </button>
          );
        })}
      </div>
    );
  }

  if (variant === "cards") {
    return (
      <div className={cn("grid grid-cols-1 sm:grid-cols-3 gap-3", className)}>
        {LOCALE_OPTIONS.map((opt) => {
          const active = opt.code === locale;
          return (
            <button
              key={opt.code}
              type="button"
              onClick={() => setLocale(opt.code as AppLocale)}
              className={cn(
                "p-3.5 rounded-xl border text-left transition-all cursor-pointer flex items-center justify-between gap-2",
                active
                  ? "border-[#EEC0C8] bg-[#FAF1F3] text-[#9B6672] shadow-xs"
                  : "border-[#EEE7E9] bg-white hover:bg-[#FAF1F3]/40 text-[#25232A]"
              )}
            >
              <div>
                <div className="text-xs font-bold">{opt.nativeLabel}</div>
                <div className="text-[11px] text-[#77727A]">
                  {tr(opt.label)}
                </div>
              </div>
              <div
                className={cn(
                  "w-6 h-6 rounded-full flex items-center justify-center text-[10px] font-bold shrink-0",
                  active
                    ? "bg-[#EEC0C8] text-[#9B6672]"
                    : "bg-gray-100 text-[#77727A]"
                )}
              >
                {active ? <Check className="w-3.5 h-3.5" /> : opt.shortLabel}
              </div>
            </button>
          );
        })}
      </div>
    );
  }

  return (
    <div ref={wrapRef} className={cn("relative", className)}>
      <button
        type="button"
        onClick={() => setOpen((v) => !v)}
        className="flex items-center gap-1.5 px-2.5 py-1.5 rounded-full border border-[#EEE7E9] bg-white hover:border-[#EEC0C8] hover:bg-[#FAF1F3]/50 text-xs font-semibold text-[#25232A] transition-colors cursor-pointer"
        title={tr("Pilih Bahasa")}
        aria-label={tr("Pilih Bahasa")}
      >
        <Globe className="w-3.5 h-3.5 text-[#9B6672] shrink-0" />
        <span className="hidden sm:inline">{activeOpt.shortLabel}</span>
        <ChevronDown
          className={cn(
            "w-3.5 h-3.5 text-[#77727A] transition-transform",
            open && "rotate-180"
          )}
        />
      </button>

      {open && (
        <div className="absolute right-0 mt-1.5 w-48 bg-white rounded-xl border border-[#EEE7E9] shadow-lg py-1.5 z-50">
          <div className="px-3 py-1 text-[10px] font-semibold text-[#77727A] uppercase tracking-wider border-b border-[#EEE7E9] mb-1">
            {tr("Pilih Bahasa")}
          </div>
          {LOCALE_OPTIONS.map((opt) => {
            const active = opt.code === locale;
            return (
              <button
                key={opt.code}
                type="button"
                onClick={() => {
                  setLocale(opt.code);
                  setOpen(false);
                }}
                className={cn(
                  "w-full px-3 py-2 text-left text-xs flex items-center justify-between gap-2 transition-colors cursor-pointer",
                  active
                    ? "bg-[#FAF1F3] text-[#9B6672] font-semibold"
                    : "text-[#25232A] hover:bg-[#FAF1F3]/50"
                )}
              >
                <div>
                  <div>{opt.nativeLabel}</div>
                  <div className="text-[10px] text-[#77727A] font-normal">
                    {tr(opt.label)}
                  </div>
                </div>
                {active && <Check className="w-3.5 h-3.5 text-[#9B6672] shrink-0" />}
              </button>
            );
          })}
        </div>
      )}
    </div>
  );
}

