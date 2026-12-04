"use client";

import React, { createContext, useContext, useEffect, useState, useCallback, useMemo } from "react";
import {
  LanguageCode,
  LanguageMeta,
  SUPPORTED_LANGUAGES,
  TRANSLATIONS
} from "@/lib/translations";
import {
  applyLivePageTranslation,
  isTranslatorMutatingDom,
  lookupInstantTranslation
} from "@/lib/live-page-translator";

interface LanguageContextType {
  language: LanguageCode;
  setLanguage: (lang: LanguageCode) => void;
  t: (key: string, fallback?: string) => string;
  isRTL: boolean;
  currentLanguage: LanguageMeta;
  languages: LanguageMeta[];
}

const DEFAULT_LANG: LanguageCode = "en";

function getInitialLanguage(): LanguageCode {
  if (typeof window === "undefined") return DEFAULT_LANG;
  try {
    const saved =
      (localStorage.getItem("sphera-lang") as LanguageCode | null) ||
      (localStorage.getItem("connectin_lang") as LanguageCode | null) ||
      (localStorage.getItem("vibetok-lang") as LanguageCode | null);
    if (saved && SUPPORTED_LANGUAGES.some((l) => l.code === saved)) {
      return saved;
    }
    const match = document.cookie.match(/(?:^|;\s*)sphera-lang=([^;]+)/);
    if (match && SUPPORTED_LANGUAGES.some((l) => l.code === match[1])) {
      return match[1] as LanguageCode;
    }
    const browserLang = navigator.language?.slice(0, 2) as LanguageCode;
    if (SUPPORTED_LANGUAGES.some((l) => l.code === browserLang)) {
      return browserLang;
    }
  } catch {}
  return DEFAULT_LANG;
}

const LanguageContext = createContext<LanguageContextType>({
  language: DEFAULT_LANG,
  setLanguage: () => {},
  t: (key: string, fallback?: string) => fallback || key,
  isRTL: false,
  currentLanguage: SUPPORTED_LANGUAGES[0],
  languages: SUPPORTED_LANGUAGES,
});

export function LanguageProvider({ children }: { children: React.ReactNode }) {
  const [language, setLanguageState] = useState<LanguageCode>(getInitialLanguage);

  const applyDomAttributes = useCallback((lang: LanguageCode) => {
    if (typeof document === "undefined") return;
    const langMeta =
      SUPPORTED_LANGUAGES.find((l) => l.code === lang) || SUPPORTED_LANGUAGES[0];

    document.documentElement.setAttribute("lang", lang);
    document.documentElement.setAttribute("dir", langMeta.dir);
    document.body?.setAttribute("dir", langMeta.dir);

    if (langMeta.dir === "rtl") {
      document.documentElement.classList.add("rtl");
      document.body?.classList.add("rtl");
    } else {
      document.documentElement.classList.remove("rtl");
      document.body?.classList.remove("rtl");
    }
  }, []);

  const hasHydratedLangRef = React.useRef(false);

  const applyLanguage = useCallback((lang: LanguageCode) => {
    setLanguageState(lang);
    try {
      localStorage.setItem("sphera-lang", lang);
      localStorage.setItem("connectin_lang", lang);
      localStorage.setItem("vibetok-lang", lang);
      document.cookie = `sphera-lang=${lang}; path=/; max-age=31536000; SameSite=Lax`;
    } catch {}

    applyDomAttributes(lang);

    // Notify other components & embedded iframes synchronously with updated preferred audio lang
    if (typeof window !== "undefined") {
      ;(window as any).__noctisPreferredAudioLang = lang;
      window.dispatchEvent(new CustomEvent("sphera-lang-changed", { detail: lang }));
      try {
        window.postMessage({ type: "SPHERA_LANG_CHANGED", language: lang, locale: lang }, "*");
      } catch {}
    }
  }, [applyDomAttributes]);

  // Initial sync strictly once on mount so in-flight storage delays never revert an active language
  useEffect(() => {
    if (hasHydratedLangRef.current) return;
    hasHydratedLangRef.current = true;
    const active = getInitialLanguage();
    if (active !== language) {
      applyLanguage(active);
    } else {
      if (typeof window !== "undefined") {
        ;(window as any).__noctisPreferredAudioLang = active;
      }
      applyDomAttributes(active);
    }
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, []);

  // Sync across storage events & custom events without re-reading initial language
  useEffect(() => {
    const handleStorage = (e: StorageEvent) => {
      if (
        (e.key === "sphera-lang" || e.key === "connectin_lang" || e.key === "vibetok-lang") &&
        e.newValue &&
        SUPPORTED_LANGUAGES.some((l) => l.code === e.newValue)
      ) {
        const newCode = e.newValue as LanguageCode;
        if (typeof window !== "undefined") {
          ;(window as any).__noctisPreferredAudioLang = newCode;
        }
        setLanguageState(newCode);
        applyDomAttributes(newCode);
      }
    };

    const handleCustomChange = (e: Event) => {
      const custom = e as CustomEvent<LanguageCode>;
      if (custom.detail && SUPPORTED_LANGUAGES.some((l) => l.code === custom.detail)) {
        if (typeof window !== "undefined") {
          ;(window as any).__noctisPreferredAudioLang = custom.detail;
        }
        setLanguageState(custom.detail);
        applyDomAttributes(custom.detail);
      }
    };

    window.addEventListener("storage", handleStorage);
    window.addEventListener("sphera-lang-changed", handleCustomChange);
    return () => {
      window.removeEventListener("storage", handleStorage);
      window.removeEventListener("sphera-lang-changed", handleCustomChange);
    };
  }, [applyDomAttributes]);

  // Global DOM-wide translation across all views, tabs, modals, and dynamic cards
  useEffect(() => {
    if (typeof document === "undefined") return;

    let timer: ReturnType<typeof setTimeout> | null = null;
    const triggerTranslate = () => {
      applyLivePageTranslation(language);
    };

    // Translate or restore to English immediately on language switch and after React commits
    triggerTranslate();

    // When English is active, run one quick restore pass (to clean up after switching back from a foreign language)
    // and DO NOT run a continuous MutationObserver loop that fights React text nodes or shakes button widths!
    if (language === "en") {
      const restoreTimer = setTimeout(triggerTranslate, 180);
      return () => {
        clearTimeout(restoreTimer);
      };
    }

    const initialTimer = setTimeout(triggerTranslate, 120);
    const secondTimer = setTimeout(triggerTranslate, 450);
    const thirdTimer = setTimeout(triggerTranslate, 1200);

    // Observe DOM mutations (tab switches, modal opens, expanded "...see more" posts, async loads)
    const observer = new MutationObserver(() => {
      if (isTranslatorMutatingDom()) return;
      if (timer) clearTimeout(timer);
      timer = setTimeout(() => {
        applyLivePageTranslation(language);
      }, 160);
    });

    // Also re-scan gently on scroll when a non-English language is active so newly revealed cards translate right away
    let scrollTimer: ReturnType<typeof setTimeout> | null = null;
    const onScroll = () => {
      if (scrollTimer) clearTimeout(scrollTimer);
      scrollTimer = setTimeout(() => {
        applyLivePageTranslation(language);
      }, 220);
    };

    if (document.body) {
      observer.observe(document.body, {
        childList: true,
        subtree: true,
        characterData: true,
      });
    }
    window.addEventListener("scroll", onScroll, { passive: true });

    return () => {
      clearTimeout(initialTimer);
      clearTimeout(secondTimer);
      clearTimeout(thirdTimer);
      if (timer) clearTimeout(timer);
      if (scrollTimer) clearTimeout(scrollTimer);
      window.removeEventListener("scroll", onScroll);
      observer.disconnect();
    };
  }, [language]);

  const setLanguage = useCallback((newLang: LanguageCode) => {
    applyLanguage(newLang);
  }, [applyLanguage]);

  const t = useCallback((key: string, fallback?: string): string => {
    const enDict = TRANSLATIONS.en;
    const enText = (enDict && enDict[key]) || fallback || key;
    if (language === "en") {
      return enText;
    }
    const langDict = TRANSLATIONS[language];
    if (langDict && langDict[key]) {
      return langDict[key];
    }
    const instant = lookupInstantTranslation(enText, language);
    if (instant) return instant;
    return enText;
  }, [language]);

  const currentLanguage = useMemo(
    () => SUPPORTED_LANGUAGES.find((l) => l.code === language) || SUPPORTED_LANGUAGES[0],
    [language]
  );
  const isRTL = currentLanguage.dir === "rtl";

  return (
    <LanguageContext.Provider
      value={{
        language,
        setLanguage,
        t,
        isRTL,
        currentLanguage,
        languages: SUPPORTED_LANGUAGES,
      }}
    >
      {children}
    </LanguageContext.Provider>
  );
}

export function useLanguage() {
  return useContext(LanguageContext);
}
