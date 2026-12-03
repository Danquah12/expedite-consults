"use client";

import React, { useState, useRef, useEffect, useMemo } from "react";
import { Globe, Check, ChevronDown, Search } from "lucide-react";
import { useLanguage } from "@/context/LanguageContext";
import { LanguageCode } from "@/lib/translations";

interface LanguageSwitcherProps {
  compact?: boolean;
  navItem?: boolean;
  align?: "left" | "right";
  className?: string;
}

export function LanguageSwitcher({
  compact = false,
  navItem = false,
  align = "right",
  className = ""
}: LanguageSwitcherProps) {
  const { language, setLanguage, currentLanguage, languages, t } = useLanguage();
  const [isOpen, setIsOpen] = useState(false);
  const [searchQuery, setSearchQuery] = useState("");
  const containerRef = useRef<HTMLDivElement>(null);

  // Close when clicking outside
  useEffect(() => {
    function handleClickOutside(event: MouseEvent) {
      if (containerRef.current && !containerRef.current.contains(event.target as Node)) {
        setIsOpen(false);
      }
    }
    document.addEventListener("mousedown", handleClickOutside);
    return () => document.removeEventListener("mousedown", handleClickOutside);
  }, []);

  const filteredLanguages = useMemo(() => {
    const q = searchQuery.trim().toLowerCase();
    if (!q) return languages;
    return languages.filter(
      (l) =>
        l.localName.toLowerCase().includes(q) ||
        l.name.toLowerCase().includes(q) ||
        l.code.toLowerCase().includes(q) ||
        (l.region && l.region.toLowerCase().includes(q))
    );
  }, [languages, searchQuery]);

  const handleSelectLanguage = (code: LanguageCode) => {
    setLanguage(code);
    setIsOpen(false);
    setSearchQuery("");
  };

  return (
    <div
      ref={containerRef}
      data-no-translate="true"
      translate="no"
      className={`notranslate relative inline-block text-left ${className}`}
    >
      {/* Trigger Button */}
      {navItem ? (
        <button
          type="button"
          onClick={() => setIsOpen(!isOpen)}
          className={`flex h-[52px] min-w-[38px] xl:min-w-[44px] flex-col items-center justify-center px-1 border-b-2 transition-colors cursor-pointer shrink-0 ${
            isOpen
              ? "text-[#191919] dark:text-white border-[#191919] dark:border-white"
              : "text-[#666666] hover:text-[#191919] dark:text-zinc-400 dark:hover:text-white border-transparent"
          }`}
          title={t("language_select", "Select Language")}
          aria-label="Select Language"
          aria-expanded={isOpen}
        >
          <Globe strokeWidth={1.75} className="h-[20px] w-[20px]" />
          <span
            style={{ fontWeight: 400 }}
            className="flex items-center gap-0.5 text-[12px] leading-[1.33333] mt-0.5 whitespace-nowrap"
          >
            <span className="max-w-[64px] truncate">
              {language === "en" ? "EN" : currentLanguage.localName.split(" ")[0]}
            </span>
            <ChevronDown className={`h-3 w-3 shrink-0 transition-transform duration-200 ${isOpen ? "rotate-180" : ""}`} />
          </span>
        </button>
      ) : (
        <button
          type="button"
          onClick={() => setIsOpen(!isOpen)}
          className={`flex items-center gap-1.5 rounded-lg border transition-all cursor-pointer ${
            isOpen
              ? "border-[#0A66C2] bg-blue-50/70 text-[#0A66C2] dark:border-sky-500 dark:bg-sky-950/40 dark:text-sky-300"
              : "border-zinc-200 bg-white hover:bg-zinc-50 text-zinc-700 dark:border-zinc-800 dark:bg-zinc-900 dark:hover:bg-zinc-800 dark:text-zinc-200"
          } ${compact ? "px-2 py-1 text-xs" : "px-2.5 py-1.5 text-xs font-semibold shadow-2xs"}`}
          title={t("language_select", "Select Language")}
          aria-label="Select Language"
          aria-expanded={isOpen}
        >
          <Globe className="h-3.5 w-3.5 text-[#0A66C2] dark:text-sky-400 shrink-0" />
          {!compact && (
            <span className="truncate max-w-[82px] hidden lg:inline-block">
              {currentLanguage.localName}
            </span>
          )}
          <span className="text-[11px] uppercase font-semibold text-zinc-600 dark:text-zinc-300">
            {currentLanguage.code}
          </span>
          <ChevronDown
            className={`h-3 w-3 text-zinc-400 transition-transform duration-200 ${
              isOpen ? "rotate-180 text-[#0A66C2]" : ""
            }`}
          />
        </button>
      )}

      {/* Popover Dropdown */}
      {isOpen && (
        <>
          <div
            className="fixed inset-0 z-40 bg-black/5"
            onClick={() => setIsOpen(false)}
          />
          <div
            className={`fixed inset-x-2.5 top-14 sm:absolute sm:inset-x-auto z-50 sm:mt-1.5 w-auto sm:w-72 max-w-[calc(100vw-20px)] rounded-xl border border-zinc-200 bg-white p-1.5 shadow-2xl dark:border-zinc-800 dark:bg-zinc-900 animate-in fade-in zoom-in-95 ${
              align === "right" ? "sm:right-0" : "sm:left-0"
            }`}
          >
            {/* Popover Header */}
            <div className="flex items-center justify-between px-2.5 py-2 border-b border-zinc-100 dark:border-zinc-800">
              <span className="text-[11px] font-bold text-zinc-900 dark:text-zinc-100 flex items-center gap-1.5">
                <Globe className="h-3.5 w-3.5 text-[#0A66C2] dark:text-sky-400" />
                {t("language_select", "Global & African Languages")}
              </span>
              <span className="text-[10px] font-mono font-bold text-[#0A66C2] dark:text-sky-300 bg-blue-50 dark:bg-sky-950/60 px-1.5 py-0.5 rounded">
                {languages.length} Languages
              </span>
            </div>

            {/* Instant Search Filter */}
            <div className="px-2 pt-2 pb-1">
              <div className="relative flex items-center">
                <Search className="h-3.5 w-3.5 text-zinc-400 absolute left-2.5 pointer-events-none" />
                <input
                  type="text"
                  value={searchQuery}
                  onChange={(e) => setSearchQuery(e.target.value)}
                  placeholder="Search English, Español, Français, 中文..."
                  className="w-full rounded-lg border border-zinc-200 dark:border-zinc-700 bg-zinc-50 dark:bg-zinc-800 pl-8 pr-2.5 py-1.5 text-xs text-zinc-900 dark:text-zinc-100 placeholder:text-zinc-400 focus:outline-none focus:border-[#0A66C2]"
                />
              </div>
            </div>

            {/* Language Options List */}
            <div className="max-h-80 overflow-y-auto py-1 space-y-0.5 scrollbar-thin">
              {filteredLanguages.map((item) => {
                const isSelected = item.code === language;

                return (
                  <button
                    key={item.code}
                    type="button"
                    onClick={() => handleSelectLanguage(item.code)}
                    className={`w-full flex items-center justify-between rounded-lg px-2.5 py-1.5 text-left text-xs transition-colors cursor-pointer ${
                      isSelected
                        ? "bg-blue-50 text-[#0A66C2] font-bold dark:bg-sky-950/50 dark:text-sky-300"
                        : "text-zinc-700 hover:bg-zinc-100 dark:text-zinc-300 dark:hover:bg-zinc-800"
                    }`}
                  >
                    <div className="flex items-center gap-2 min-w-0">
                      <span className="inline-flex h-5 min-w-[26px] items-center justify-center rounded bg-zinc-100 dark:bg-zinc-800 px-1 text-[10px] font-semibold uppercase text-zinc-600 dark:text-zinc-300 shrink-0">
                        {item.code}
                      </span>
                      <div className="min-w-0">
                        <p className="truncate font-semibold leading-tight">
                          {item.localName}
                        </p>
                        <p className="text-[10px] text-zinc-400 truncate">
                          {item.name} {item.dir === "rtl" ? "· RTL" : ""}
                        </p>
                      </div>
                    </div>

                    <div className="flex items-center gap-1.5 shrink-0 ml-2">
                      <span className="font-mono text-[9px] uppercase px-1 py-0.2 rounded bg-zinc-100 dark:bg-zinc-800 text-zinc-500">
                        {item.code}
                      </span>
                      {isSelected && (
                        <Check className="h-3.5 w-3.5 text-[#0A66C2] dark:text-sky-400" />
                      )}
                    </div>
                  </button>
                );
              })}
            </div>

            {/* Quick Helper Note */}
            <div className="border-t border-zinc-100 px-2 py-1.5 text-[10px] text-zinc-400 dark:border-zinc-800 text-center">
              Translates entire platform &amp; Noctis video interpretation
            </div>
          </div>
        </>
      )}
    </div>
  );
}
