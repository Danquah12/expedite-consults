'use client';

import React, { useCallback, useEffect, useMemo, useRef, useState } from 'react';
import {
  COUNTRY_BY_CODE,
  FALLBACK_FX_RATES,
  RTL_LANG_CODES,
  WORLD_COUNTRIES,
  WORLD_LANGUAGES,
  countryFlagEmoji,
  formatLocalizedPrice,
  isValidCountrySlug,
  isValidLanguageSlug,
  resolveCountry,
  resolveLanguage,
  type CountrySpec,
  type LanguageSpec,
  type WorldRegion,
} from '@/lib/global-localization';

const STORAGE_KEY_COUNTRY = 'vl_global_country_v1';
const STORAGE_KEY_LANG = 'vl_global_lang_v1';
const STORAGE_KEY_CONVERT_FX = 'vl_global_convert_fx_v1';
const CACHE_PREFIX = 'vl_i18n_cache_v2_';

const USD_PRICE_REGEX = /\$\s?(\d{1,3}(?:,\d{3})*(?:\.\d{1,2})?|\d+(?:\.\d{1,2})?)/g;
const REGIONS: Array<'All' | WorldRegion> = [
  'All',
  'Africa',
  'Americas',
  'Asia',
  'Europe',
  'Middle East',
  'Caribbean',
  'Oceania',
];

function readCookie(name: string): string | null {
  if (typeof document === 'undefined') return null;
  const match = document.cookie.match(new RegExp(`(?:^|;\\s*)${name}=([^;]+)`));
  return match ? decodeURIComponent(match[1]) : null;
}

function writeCookie(name: string, value: string) {
  if (typeof document === 'undefined') return;
  document.cookie = `${name}=${encodeURIComponent(value)}; path=/; max-age=31536000; samesite=lax`;
}

function loadLangCache(lang: string): Record<string, string> {
  try {
    const raw = localStorage.getItem(`${CACHE_PREFIX}${lang}`);
    if (!raw) return {};
    const parsed = JSON.parse(raw);
    return parsed && typeof parsed === 'object' ? parsed : {};
  } catch {
    return {};
  }
}

function saveLangCache(lang: string, cache: Record<string, string>) {
  try {
    const keys = Object.keys(cache);
    if (keys.length > 2500) {
      const trimmed: Record<string, string> = {};
      for (const k of keys.slice(-2000)) trimmed[k] = cache[k];
      localStorage.setItem(`${CACHE_PREFIX}${lang}`, JSON.stringify(trimmed));
      return;
    }
    localStorage.setItem(`${CACHE_PREFIX}${lang}`, JSON.stringify(cache));
  } catch {}
}

function isSkippableElement(el: Element | null): boolean {
  if (!el) return true;
  const tag = el.tagName;
  if (
    tag === 'SCRIPT' ||
    tag === 'STYLE' ||
    tag === 'NOSCRIPT' ||
    tag === 'CODE' ||
    tag === 'PRE' ||
    tag === 'TEXTAREA' ||
    tag === 'SVG'
  ) {
    return true;
  }
  if (el.closest('[data-no-translate="true"]')) return true;
  return false;
}

function shouldTranslateText(text: string): boolean {
  const s = text.trim();
  if (!s || s.length > 380) return false;
  // Must contain at least two Latin letters to be translatable English prose/UI
  if (!/[A-Za-z]{2,}/.test(s)) return false;
  // Skip handles, URLs, emails, pure codes
  if (/^@[A-Za-z0-9_.-]+$/.test(s)) return false;
  if (/^https?:\/\//i.test(s)) return false;
  if (/^[\w.+-]+@[\w.-]+\.[A-Za-z]{2,}$/.test(s)) return false;
  // Skip brand marks by themselves
  if (/^(VibeLoop|VL|VLS|VLN|VLEF|Bazaar|USD|EUR|GBP|GHS|NGN|JPY|CAD|AUD)$/i.test(s)) return false;
  return true;
}

function tokenizeUsdPrices(
  input: string,
  country: CountrySpec,
  rates: Record<string, number>,
  convertFx: boolean
): { template: string; replacements: Array<{ token: string; rendered: string }> } {
  const replacements: Array<{ token: string; rendered: string }> = [];
  if (!convertFx || country.currency === 'USD') {
    return { template: input, replacements };
  }
  let idx = 0;
  const template = input.replace(USD_PRICE_REGEX, (fullMatch, numStr) => {
    const parsed = Number(String(numStr).replace(/,/g, ''));
    if (!Number.isFinite(parsed) || parsed <= 0) return fullMatch;
    const token = `8809${String(idx++).padStart(2, '0')}`;
    replacements.push({
      token,
      rendered: formatLocalizedPrice(parsed, country, rates),
    });
    return token;
  });
  return { template, replacements };
}

function restorePriceTokens(
  text: string,
  replacements: Array<{ token: string; rendered: string }>
): string {
  let out = text;
  for (const r of replacements) {
    out = out.split(r.token).join(r.rendered);
  }
  return out;
}

export function GlobalCountryLanguageShell() {
  const [hydrated, setHydrated] = useState(false);
  const [open, setOpen] = useState(false);
  const [activeTab, setActiveTab] = useState<'countries' | 'languages'>('countries');
  const [regionFilter, setRegionFilter] = useState<'All' | WorldRegion>('All');
  const [searchQuery, setSearchQuery] = useState('');
  const [countryCode, setCountryCode] = useState<string>('US');
  const [langCode, setLangCode] = useState<string>('en');
  const [convertFx, setConvertFx] = useState<boolean>(true);
  const [fxRates, setFxRates] = useState<Record<string, number>>(FALLBACK_FX_RATES);
  const [translating, setTranslating] = useState<boolean>(false);
  const [copiedUrl, setCopiedUrl] = useState<boolean>(false);
  const [detectedCountry, setDetectedCountry] = useState<string>('US');
  const [editionBanner, setEditionBanner] = useState<string>('');

  // React-safe WeakMap storing pristine original English/USD strings for every DOM text node & input placeholder
  const originalTextMapRef = useRef<WeakMap<Text, string>>(new WeakMap());
  const originalPlaceholderMapRef = useRef<WeakMap<Element, string>>(new WeakMap());
  const lastAppliedTextMapRef = useRef<WeakMap<Text, string>>(new WeakMap());
  const translatedValuesRef = useRef<Set<string>>(new Set());
  const langCachesRef = useRef<Record<string, Record<string, string>>>({});
  const inFlightSetRef = useRef<Set<string>>(new Set());
  const scanTimerRef = useRef<number | null>(null);
  const bannerTimerRef = useRef<number | null>(null);

  const activeCountry: CountrySpec = useMemo(() => resolveCountry(countryCode), [countryCode]);
  const activeLang: LanguageSpec = useMemo(() => resolveLanguage(langCode), [langCode]);

  const regionalUrl = useMemo(() => {
    const cc = activeCountry.code.toLowerCase();
    const isDefaultLang = activeLang.code === activeCountry.defaultLang;
    const path = isDefaultLang ? `/${cc}` : `/${cc}/${activeLang.code}`;
    if (typeof window !== 'undefined') {
      return `${window.location.origin}${path}`;
    }
    return `https://noctis.social${path}`;
  }, [activeCountry, activeLang]);

  const showEditionToast = useCallback((msg: string) => {
    setEditionBanner(msg);
    if (bannerTimerRef.current) window.clearTimeout(bannerTimerRef.current);
    bannerTimerRef.current = window.setTimeout(() => setEditionBanner(''), 3400);
  }, []);

  useEffect(() => {
    const onOpenModal = () => setOpen(true);
    window.addEventListener('vibeloop-open-locale-modal', onOpenModal);
    return () => window.removeEventListener('vibeloop-open-locale-modal', onOpenModal);
  }, []);

  // Sync URL cleanly for country-specific regional editions when on home / regional path
  const syncBrowserUrlAndMeta = useCallback((c: CountrySpec, l: LanguageSpec, allowPathRewrite = false) => {
    if (typeof window === 'undefined') return;
    try {
      const isRtl = Boolean(l.rtl || RTL_LANG_CODES.has(l.code));
      document.documentElement.lang = l.code;
      document.documentElement.dir = isRtl ? 'rtl' : 'ltr';
      document.documentElement.setAttribute('data-vl-country', c.code);
      document.documentElement.setAttribute('data-vl-lang', l.code);
      document.documentElement.setAttribute('data-vl-currency', c.currency);

      const flag = countryFlagEmoji(c.code);
      document.title =
        c.code === 'US' && l.code === 'en'
          ? 'VibeLoop — Global Creator Video & Marketplace'
          : `${flag} VibeLoop ${c.name} (${l.nativeName} · ${c.currencySymbol}) — Global Edition`;

      // Update regional path seamlessly ONLY when explicitly switching region/language or already on a /<cc> path,
      // and ALWAYS preserve `window.history.state` so Next.js App Router's internal flight state is never wiped!
      const segs = window.location.pathname.split('/').filter(Boolean);
      const alreadyOnCountryPath =
        (segs.length === 1 && isValidCountrySlug(segs[0])) ||
        (segs.length === 2 && isValidCountrySlug(segs[0]) && isValidLanguageSlug(segs[1]));
      const onRegionalRoot = (segs.length === 0 && allowPathRewrite) || alreadyOnCountryPath;

      if (onRegionalRoot) {
        const targetPath =
          c.code === 'US' && l.code === 'en'
            ? '/'
            : l.code === c.defaultLang
            ? `/${c.code.toLowerCase()}`
            : `/${c.code.toLowerCase()}/${l.code}`;
        const url = new URL(window.location.href);
        url.searchParams.delete('country');
        url.searchParams.delete('lang');
        const qs = url.searchParams.toString();
        const finalUrl = `${targetPath}${qs ? `?${qs}` : ''}${url.hash || ''}`;
        if (`${window.location.pathname}${window.location.search}${window.location.hash}` !== finalUrl) {
          window.history.replaceState(window.history.state, '', finalUrl);
        }
      }

      // Sync outbound Bazaar Standalone links so users keep their selected Country & Language across apps
      document.querySelectorAll<HTMLAnchorElement>('a[href*="bazaar-standalone.vercel.app"]').forEach((a) => {
        try {
          const u = new URL(a.href);
          u.searchParams.set('country', c.code);
          u.searchParams.set('lang', l.code);
          a.href = u.toString();
        } catch {}
      });

      window.dispatchEvent(
        new CustomEvent('vl:locale-changed', {
          detail: {
            country: c.code,
            countryName: c.name,
            lang: l.code,
            langName: l.name,
            currency: c.currency,
            currencySymbol: c.currencySymbol,
            rtl: isRtl,
          },
        })
      );
    } catch {}
  }, []);

  // Hydrate initial Country & Language from URL path (/gh, /fr/fr) -> query (?country=GH&lang=ak) -> cookie -> localStorage -> geo
  useEffect(() => {
    let initCountry = 'US';
    let initLang = 'en';
    let initFx = true;

    try {
      // Purge stale v1 translation cache keys so fixed e-commerce glossary translations take effect immediately
      for (let i = localStorage.length - 1; i >= 0; i--) {
        const k = localStorage.key(i);
        if (k && k.startsWith('vl_i18n_cache_v1_')) {
          localStorage.removeItem(k);
        }
      }

      const segs = window.location.pathname.split('/').filter(Boolean);
      const sp = new URLSearchParams(window.location.search);
      const qCountry = sp.get('country');
      const qLang = sp.get('lang');
      const pathCountry = segs.length >= 1 && isValidCountrySlug(segs[0]) ? segs[0].toUpperCase() : null;
      const pathLang =
        pathCountry && segs.length >= 2 && isValidLanguageSlug(segs[1]) ? segs[1] : null;

      let savedCountry = localStorage.getItem(STORAGE_KEY_COUNTRY) || readCookie('vl_country');
      let savedLang = localStorage.getItem(STORAGE_KEY_LANG) || readCookie('vl_lang');
      if (!savedCountry) {
        const wsSaved = localStorage.getItem('vlGlobalLocale');
        if (wsSaved) {
          const p = JSON.parse(wsSaved);
          if (p?.country) savedCountry = String(p.country).toUpperCase();
          if (p?.lang && !savedLang) {
            const raw = String(p.lang).toLowerCase();
            savedLang = raw === 'zh' ? 'zh-CN' : raw === 'tw' ? 'ak' : raw;
          }
        }
      }
      const savedFx = localStorage.getItem(STORAGE_KEY_CONVERT_FX);
      if (savedFx === '0') initFx = false;

      if (pathCountry && COUNTRY_BY_CODE[pathCountry]) {
        initCountry = pathCountry;
        const c = resolveCountry(initCountry);
        initLang = resolveLanguage(pathLang || qLang || c.defaultLang).code;
      } else if (qCountry && COUNTRY_BY_CODE[qCountry.toUpperCase()]) {
        initCountry = qCountry.toUpperCase();
        const c = resolveCountry(initCountry);
        initLang = resolveLanguage(qLang || c.defaultLang).code;
      } else if (savedCountry && COUNTRY_BY_CODE[savedCountry.toUpperCase()]) {
        initCountry = savedCountry.toUpperCase();
        initLang = resolveLanguage(savedLang || resolveCountry(initCountry).defaultLang).code;
      } else if (qLang) {
        initLang = resolveLanguage(qLang).code;
      }
    } catch {}

    setCountryCode(initCountry);
    setLangCode(initLang);
    setConvertFx(initFx);
    setHydrated(true);

    // Fetch live FX rates & visitor IP country
    fetch('/api/v1/i18n/rates')
      .then((r) => r.json())
      .then((d) => {
        if (d?.rates && typeof d.rates === 'object') {
          setFxRates((prev) => ({ ...prev, ...d.rates }));
        }
        if (d?.detectedCountry && COUNTRY_BY_CODE[d.detectedCountry]) {
          setDetectedCountry(d.detectedCountry);
        }
      })
      .catch(() => {});
  }, []);

  // Two-way sync when workspace header modal changes locale
  useEffect(() => {
    const onWorkspaceLocaleChanged = (e: Event) => {
      const detail = (e as CustomEvent<{ country?: string; lang?: string }>).detail;
      if (!detail?.country) return;
      const c = resolveCountry(String(detail.country).toUpperCase());
      const rawLang = String(detail.lang || c.defaultLang);
      const mappedLang = rawLang === 'zh' ? 'zh-CN' : rawLang === 'tw' ? 'ak' : rawLang;
      const l = resolveLanguage(mappedLang);
      setCountryCode(c.code);
      setLangCode(l.code);
      try {
        localStorage.setItem(STORAGE_KEY_COUNTRY, c.code);
        localStorage.setItem(STORAGE_KEY_LANG, l.code);
      } catch {}
      writeCookie('vl_country', c.code);
      writeCookie('vl_lang', l.code);
    };
    window.addEventListener('vl:workspace-locale-changed', onWorkspaceLocaleChanged);
    return () => window.removeEventListener('vl:workspace-locale-changed', onWorkspaceLocaleChanged);
  }, []);

  // Core React-safe DOM translation + live local currency formatter
  const applyLocalizationPass = useCallback(() => {
    if (typeof document === 'undefined' || !hydrated) return;
    const country = activeCountry;
    const lang = activeLang;
    const needTranslate = lang.code !== 'en';
    const needFx = convertFx && country.currency !== 'USD';

    if (!langCachesRef.current[lang.code]) {
      langCachesRef.current[lang.code] = needTranslate ? loadLangCache(lang.code) : {};
    }
    const cache = langCachesRef.current[lang.code];

    const pendingNodes: Array<{
      node: Text;
      leading: string;
      trailing: string;
      template: string;
      replacements: Array<{ token: string; rendered: string }>;
    }> = [];
    const pendingPlaceholders: Array<{
      el: HTMLInputElement | HTMLTextAreaElement;
      template: string;
      replacements: Array<{ token: string; rendered: string }>;
    }> = [];
    const stringsToFetch = new Set<string>();

    const walker = document.createTreeWalker(document.body, NodeFilter.SHOW_TEXT);
    let currentNode: Node | null;
    while ((currentNode = walker.nextNode())) {
      const textNode = currentNode as Text;
      const parent = textNode.parentElement;
      if (isSkippableElement(parent)) continue;

      const curVal = textNode.nodeValue || '';
      if (!curVal.trim()) continue;

      // Capture pristine original English/USD string (never overwrite with known translated text)
      const prevApplied = lastAppliedTextMapRef.current.get(textNode);
      const curTrimmed = curVal.trim();
      if (
        (!originalTextMapRef.current.has(textNode) || (prevApplied !== undefined && curVal !== prevApplied)) &&
        !translatedValuesRef.current.has(curTrimmed)
      ) {
        originalTextMapRef.current.set(textNode, curVal);
      }
      const orig = originalTextMapRef.current.get(textNode) || curVal;

      if (!needTranslate && !needFx) {
        if (curVal !== orig) {
          textNode.nodeValue = orig;
        }
        lastAppliedTextMapRef.current.set(textNode, orig);
        continue;
      }

      const leadingMatch = orig.match(/^\s*/);
      const trailingMatch = orig.match(/\s*$/);
      const leading = leadingMatch ? leadingMatch[0] : '';
      const trailing = trailingMatch ? trailingMatch[0] : '';
      const trimmed = orig.trim();

      const { template, replacements } = tokenizeUsdPrices(trimmed, country, fxRates, convertFx);
      const canTranslate = needTranslate && shouldTranslateText(template);

      if (!canTranslate) {
        // Pure price or non-translatable label (0ms instant local currency conversion!)
        const rendered = `${leading}${restorePriceTokens(template, replacements)}${trailing}`;
        if (curVal !== rendered) {
          textNode.nodeValue = rendered;
        }
        lastAppliedTextMapRef.current.set(textNode, rendered);
        continue;
      }

      const cached = cache[template];
      if (cached) {
        const rendered = `${leading}${restorePriceTokens(cached, replacements)}${trailing}`;
        translatedValuesRef.current.add(cached.trim());
        translatedValuesRef.current.add(rendered.trim());
        if (curVal !== rendered) {
          textNode.nodeValue = rendered;
        }
        lastAppliedTextMapRef.current.set(textNode, rendered);
      } else {
        // Apply FX immediately while text translates in background
        if (replacements.length > 0) {
          const fxOnly = `${leading}${restorePriceTokens(template, replacements)}${trailing}`;
          if (curVal !== fxOnly) textNode.nodeValue = fxOnly;
          lastAppliedTextMapRef.current.set(textNode, fxOnly);
        }
        pendingNodes.push({ node: textNode, leading, trailing, template, replacements });
        if (!inFlightSetRef.current.has(`${lang.code}::${template}`)) {
          stringsToFetch.add(template);
        }
      }
    }

    // Also localize input/textarea placeholders
    document
      .querySelectorAll<HTMLInputElement | HTMLTextAreaElement>('input[placeholder], textarea[placeholder]')
      .forEach((el) => {
        if (isSkippableElement(el)) return;
        if (!originalPlaceholderMapRef.current.has(el)) {
          originalPlaceholderMapRef.current.set(el, el.placeholder);
        }
        const origPh = originalPlaceholderMapRef.current.get(el) || el.placeholder;
        if (!needTranslate && !needFx) {
          if (el.placeholder !== origPh) el.placeholder = origPh;
          return;
        }
        const { template, replacements } = tokenizeUsdPrices(origPh, country, fxRates, convertFx);
        if (!needTranslate || !shouldTranslateText(template)) {
          const nextPh = restorePriceTokens(template, replacements);
          if (el.placeholder !== nextPh) el.placeholder = nextPh;
          return;
        }
        const cached = cache[template];
        if (cached) {
          const nextPh = restorePriceTokens(cached, replacements);
          if (el.placeholder !== nextPh) el.placeholder = nextPh;
        } else {
          pendingPlaceholders.push({ el, template, replacements });
          if (!inFlightSetRef.current.has(`${lang.code}::${template}`)) {
            stringsToFetch.add(template);
          }
        }
      });

    if (stringsToFetch.size === 0) return;

    const batchList = Array.from(stringsToFetch);
    const targetLangCode = lang.code;
    setTranslating(true);

    // Process in chunks of 60 strings
    const chunks: string[][] = [];
    for (let i = 0; i < batchList.length; i += 60) {
      chunks.push(batchList.slice(i, i + 60));
    }

    for (const s of batchList) inFlightSetRef.current.add(`${targetLangCode}::${s}`);

    Promise.all(
      chunks.map((chunk) =>
        fetch('/api/v1/i18n/translate', {
          method: 'POST',
          headers: { 'Content-Type': 'application/json' },
          body: JSON.stringify({ targetLang: targetLangCode, texts: chunk }),
        })
          .then((r) => r.json())
          .catch(() => ({ translations: {} }))
      )
    )
      .then((results) => {
        let updatedCount = 0;
        for (const res of results) {
          const map = res?.translations || {};
          for (const [k, v] of Object.entries(map)) {
            if (typeof v === 'string' && v.trim()) {
              cache[k] = v;
              updatedCount++;
            }
          }
        }
        if (updatedCount > 0) {
          saveLangCache(targetLangCode, cache);
        }
        // Apply freshly translated strings immediately if still on this language
        if (document.documentElement.getAttribute('data-vl-lang') === targetLangCode) {
          for (const item of pendingNodes) {
            const tr = cache[item.template];
            if (tr && item.node.isConnected) {
              const rendered = `${item.leading}${restorePriceTokens(tr, item.replacements)}${item.trailing}`;
              translatedValuesRef.current.add(tr.trim());
              translatedValuesRef.current.add(rendered.trim());
              item.node.nodeValue = rendered;
              lastAppliedTextMapRef.current.set(item.node, rendered);
            }
          }
          for (const ph of pendingPlaceholders) {
            const tr = cache[ph.template];
            if (tr && ph.el.isConnected) {
              ph.el.placeholder = restorePriceTokens(tr, ph.replacements);
            }
          }
        }
      })
      .finally(() => {
        for (const s of batchList) inFlightSetRef.current.delete(`${targetLangCode}::${s}`);
        setTranslating(false);
      });
  }, [activeCountry, activeLang, convertFx, fxRates, hydrated]);

  // Run localization on state changes + observe dynamic DOM updates (tabs, modals, products, menus)
  useEffect(() => {
    if (!hydrated) return;
    syncBrowserUrlAndMeta(activeCountry, activeLang);
    applyLocalizationPass();

    const needWatch = activeLang.code !== 'en' || (convertFx && activeCountry.currency !== 'USD');
    if (!needWatch) return;

    const observer = new MutationObserver((mutations) => {
      let relevant = false;
      for (const m of mutations) {
        if (m.type === 'childList' && m.addedNodes.length > 0) {
          relevant = true;
          break;
        }
        if (m.type === 'characterData') {
          const t = m.target as Text;
          if (lastAppliedTextMapRef.current.get(t) !== t.nodeValue) {
            relevant = true;
            break;
          }
        }
      }
      if (!relevant) return;
      if (scanTimerRef.current) window.clearTimeout(scanTimerRef.current);
      scanTimerRef.current = window.setTimeout(() => {
        applyLocalizationPass();
      }, 140);
    });

    observer.observe(document.body, {
      childList: true,
      subtree: true,
      characterData: true,
    });

    return () => {
      observer.disconnect();
      if (scanTimerRef.current) window.clearTimeout(scanTimerRef.current);
    };
  }, [hydrated, activeCountry, activeLang, convertFx, fxRates, syncBrowserUrlAndMeta, applyLocalizationPass]);

  const selectCountry = useCallback(
    (cc: string, keepCurrentLanguage = false) => {
      const c = resolveCountry(cc);
      const nextLang = keepCurrentLanguage ? activeLang.code : c.defaultLang;
      const l = resolveLanguage(nextLang);
      const wsLang = l.code === 'zh-CN' || l.code === 'zh-TW' ? 'zh' : l.code === 'ak' ? 'tw' : l.code;
      setCountryCode(c.code);
      setLangCode(l.code);
      try {
        localStorage.setItem(STORAGE_KEY_COUNTRY, c.code);
        localStorage.setItem(STORAGE_KEY_LANG, l.code);
        localStorage.setItem('vlGlobalLocale', JSON.stringify({ country: c.code, lang: wsLang }));
        window.dispatchEvent(new CustomEvent('vl:locale-changed', { detail: { country: c.code, lang: wsLang } }));
      } catch {}
      writeCookie('vl_country', c.code);
      writeCookie('vl_lang', l.code);
      syncBrowserUrlAndMeta(c, l, true);
      showEditionToast(
        `${countryFlagEmoji(c.code)} Switched to VibeLoop ${c.name} (${l.nativeName} · ${c.currencySymbol} ${c.currency})`
      );
    },
    [activeLang.code, showEditionToast]
  );

  const selectLanguage = useCallback(
    (lc: string) => {
      const l = resolveLanguage(lc);
      const wsLang = l.code === 'zh-CN' || l.code === 'zh-TW' ? 'zh' : l.code === 'ak' ? 'tw' : l.code;
      setLangCode(l.code);
      try {
        localStorage.setItem(STORAGE_KEY_LANG, l.code);
        localStorage.setItem('vlGlobalLocale', JSON.stringify({ country: activeCountry.code, lang: wsLang }));
        window.dispatchEvent(new CustomEvent('vl:locale-changed', { detail: { country: activeCountry.code, lang: wsLang } }));
      } catch {}
      writeCookie('vl_lang', l.code);
      showEditionToast(
        `${countryFlagEmoji(activeCountry.code)} ${activeCountry.name} · Language set to ${l.name} (${l.nativeName})`
      );
    },
    [activeCountry, showEditionToast]
  );

  const toggleConvertFx = useCallback((nextVal: boolean) => {
    setConvertFx(nextVal);
    try {
      localStorage.setItem(STORAGE_KEY_CONVERT_FX, nextVal ? '1' : '0');
    } catch {}
  }, []);

  const filteredCountries = useMemo(() => {
    const q = searchQuery.trim().toLowerCase();
    return WORLD_COUNTRIES.filter((c) => {
      if (regionFilter !== 'All' && c.region !== regionFilter) return false;
      if (!q) return true;
      return (
        c.name.toLowerCase().includes(q) ||
        c.nativeName.toLowerCase().includes(q) ||
        c.code.toLowerCase().includes(q) ||
        c.currency.toLowerCase().includes(q) ||
        c.region.toLowerCase().includes(q)
      );
    });
  }, [regionFilter, searchQuery]);

  const filteredLanguages = useMemo(() => {
    const q = searchQuery.trim().toLowerCase();
    return WORLD_LANGUAGES.filter((l) => {
      if (!q) return true;
      return (
        l.name.toLowerCase().includes(q) ||
        l.nativeName.toLowerCase().includes(q) ||
        l.code.toLowerCase().includes(q)
      );
    });
  }, [searchQuery]);

  const flag = countryFlagEmoji(activeCountry.code);

  return (
    <div data-no-translate="true">
      {/* Subtle Edition Switch Toast */}
      {editionBanner && (
        <div
          role="status"
          style={{
            position: 'fixed',
            top: 16,
            left: '50%',
            transform: 'translateX(-50%)',
            zIndex: 980,
            padding: '9px 16px',
            borderRadius: 999,
            background: 'rgba(13, 20, 36, 0.96)',
            border: '1px solid rgba(52, 211, 153, 0.72)',
            color: '#ECFDF5',
            fontSize: 12.5,
            fontWeight: 800,
            boxShadow: '0 14px 36px rgba(0,0,0,0.6)',
            backdropFilter: 'blur(12px)',
            whiteSpace: 'nowrap',
            maxWidth: '92vw',
            overflow: 'hidden',
            textOverflow: 'ellipsis',
          }}
        >
          {editionBanner}
        </div>
      )}

      {/* Persistent Global Country & Language Switcher Pill (Every Page) */}
      <div
        className="vl-global-locale-fab"
        style={{
          position: 'fixed',
          left: 16,
          bottom: 58,
          zIndex: 430,
        }}
      >
        <button
          type="button"
          onClick={() => setOpen(true)}
          aria-label="Select Country, Regional Site and Language"
          title={`VibeLoop ${activeCountry.name} (${activeLang.nativeName} · ${activeCountry.currency}) — Click to switch among 195+ countries & 110+ languages`}
          style={{
            display: 'inline-flex',
            alignItems: 'center',
            gap: 7,
            padding: '7px 12px',
            borderRadius: 999,
            border:
              activeCountry.code !== 'US' || activeLang.code !== 'en'
                ? '1.5px solid #34D399'
                : '1px solid #343C56',
            background: 'rgba(16, 20, 34, 0.94)',
            color: '#F8FAFC',
            fontSize: 12,
            fontWeight: 800,
            cursor: 'pointer',
            boxShadow: '0 8px 24px rgba(0,0,0,0.48)',
            backdropFilter: 'blur(10px)',
          }}
        >
          <span style={{ fontSize: 15, lineHeight: 1 }}>{hydrated ? flag : '🌍'}</span>
          <span className="vl-locale-fab-text">
            {hydrated
              ? `${activeCountry.code} · ${activeLang.code.toUpperCase()} · ${
                  convertFx ? activeCountry.currencySymbol : '$'
                }`
              : 'US · EN · $'}
          </span>
          {translating && (
            <span
              style={{
                width: 7,
                height: 7,
                borderRadius: 999,
                background: '#34D399',
                display: 'inline-block',
              }}
              title="Translating page…"
            />
          )}
        </button>
      </div>

      {/* Full Worldwide Country & Language Selector Modal (195+ Countries x 110+ Languages) */}
      {open && (
        <div
          role="dialog"
          aria-modal="true"
          aria-label="VibeLoop Global Country and Language Switcher"
          onClick={() => setOpen(false)}
          style={{
            position: 'fixed',
            inset: 0,
            zIndex: 960,
            background: 'rgba(5, 8, 18, 0.78)',
            backdropFilter: 'blur(8px)',
            display: 'flex',
            alignItems: 'center',
            justifyContent: 'center',
            padding: 14,
          }}
        >
          <div
            onClick={(e) => e.stopPropagation()}
            style={{
              width: '100%',
              maxWidth: 820,
              maxHeight: '88dvh',
              borderRadius: 20,
              background: '#0E1322',
              border: '1px solid rgba(52, 211, 153, 0.35)',
              boxShadow: '0 24px 72px rgba(0, 0, 0, 0.78)',
              color: '#F8FAFC',
              display: 'flex',
              flexDirection: 'column',
              overflow: 'hidden',
            }}
          >
            {/* Header */}
            <div
              style={{
                padding: '16px 18px',
                borderBottom: '1px solid #1E263D',
                display: 'flex',
                alignItems: 'center',
                justifyContent: 'space-between',
                gap: 12,
                background: 'linear-gradient(135deg, rgba(16, 185, 129, 0.14), rgba(56, 189, 248, 0.08))',
              }}
            >
              <div style={{ minWidth: 0 }}>
                <div style={{ fontSize: 16, fontWeight: 900, color: '#FFFFFF', display: 'flex', alignItems: 'center', gap: 8 }}>
                  <span>🌍</span>
                  <span>Global Editions — All Countries &amp; Languages</span>
                </div>
                <div style={{ fontSize: 12, color: '#94A3B8', marginTop: 3 }}>
                  Active Site: <strong style={{ color: '#6EE7B7' }}>{flag} VibeLoop {activeCountry.name}</strong> ·{' '}
                  {activeLang.name} ({activeLang.nativeName}) · {activeCountry.currencySymbol} {activeCountry.currency}
                </div>
              </div>
              <button
                type="button"
                onClick={() => setOpen(false)}
                aria-label="Close global country selector"
                style={{
                  width: 34,
                  height: 34,
                  borderRadius: 17,
                  border: '1px solid #334155',
                  background: '#161D31',
                  color: '#E2E8F0',
                  fontSize: 16,
                  fontWeight: 900,
                  cursor: 'pointer',
                  flexShrink: 0,
                }}
              >
                ✕
              </button>
            </div>

            {/* Active Country Regional URL + Quick Actions Bar */}
            <div
              style={{
                padding: '10px 18px',
                borderBottom: '1px solid #1E263D',
                background: '#121829',
                display: 'flex',
                alignItems: 'center',
                justifyContent: 'space-between',
                flexWrap: 'wrap',
                gap: 8,
              }}
            >
              <div style={{ display: 'flex', alignItems: 'center', gap: 8, flexWrap: 'wrap', fontSize: 12 }}>
                <span style={{ color: '#94A3B8', fontWeight: 700 }}>Regional Site URL:</span>
                <code
                  style={{
                    padding: '3px 8px',
                    borderRadius: 6,
                    background: '#090D18',
                    border: '1px solid #26314E',
                    color: '#5EEAD4',
                    fontSize: 11.5,
                    fontWeight: 700,
                  }}
                >
                  {regionalUrl}
                </code>
                <button
                  type="button"
                  onClick={() => {
                    navigator.clipboard?.writeText(regionalUrl).catch(() => {});
                    setCopiedUrl(true);
                    setTimeout(() => setCopiedUrl(false), 2000);
                  }}
                  style={{
                    padding: '4px 10px',
                    borderRadius: 8,
                    border: '1px solid rgba(52, 211, 153, 0.5)',
                    background: 'rgba(16, 185, 129, 0.14)',
                    color: '#6EE7B7',
                    fontSize: 11,
                    fontWeight: 800,
                    cursor: 'pointer',
                  }}
                >
                  {copiedUrl ? '✓ Copied!' : '📋 Copy Edition Link'}
                </button>
              </div>

              <div style={{ display: 'flex', alignItems: 'center', gap: 10, flexWrap: 'wrap' }}>
                <button
                  type="button"
                  onClick={() => selectCountry(detectedCountry, false)}
                  style={{
                    padding: '5px 10px',
                    borderRadius: 8,
                    border: '1px solid #334155',
                    background: '#1A233A',
                    color: '#E2E8F0',
                    fontSize: 11.5,
                    fontWeight: 800,
                    cursor: 'pointer',
                  }}
                >
                  📍 Auto-Detect ({countryFlagEmoji(detectedCountry)} {detectedCountry})
                </button>
                <label
                  style={{
                    display: 'inline-flex',
                    alignItems: 'center',
                    gap: 6,
                    fontSize: 11.5,
                    fontWeight: 700,
                    color: '#CBD5E1',
                    cursor: 'pointer',
                  }}
                >
                  <input
                    type="checkbox"
                    checked={convertFx}
                    onChange={(e) => toggleConvertFx(e.target.checked)}
                  />
                  <span>Local Prices ({activeCountry.currencySymbol})</span>
                </label>
              </div>
            </div>

            {/* Country Quick Languages Strip (for multilingual countries like Ghana, Nigeria, India, Canada, Switzerland) */}
            {activeCountry.languages.length > 1 && (
              <div
                style={{
                  padding: '8px 18px',
                  borderBottom: '1px solid #1E263D',
                  background: '#0F1526',
                  display: 'flex',
                  alignItems: 'center',
                  gap: 6,
                  flexWrap: 'wrap',
                  fontSize: 11.5,
                }}
              >
                <span style={{ color: '#94A3B8', fontWeight: 700 }}>
                  {flag} Popular languages in {activeCountry.name}:
                </span>
                {activeCountry.languages.map((lc) => {
                  const ls = resolveLanguage(lc);
                  const active = ls.code === activeLang.code;
                  return (
                    <button
                      key={lc}
                      type="button"
                      onClick={() => selectLanguage(ls.code)}
                      style={{
                        padding: '3px 9px',
                        borderRadius: 999,
                        border: active ? '1px solid #34D399' : '1px solid #2A3554',
                        background: active ? 'rgba(16, 185, 129, 0.22)' : '#172036',
                        color: active ? '#6EE7B7' : '#E2E8F0',
                        fontSize: 11,
                        fontWeight: 800,
                        cursor: 'pointer',
                      }}
                    >
                      {ls.nativeName} ({ls.name})
                    </button>
                  );
                })}
              </div>
            )}

            {/* Tabs + Search */}
            <div
              style={{
                padding: '12px 18px',
                borderBottom: '1px solid #1E263D',
                display: 'flex',
                flexDirection: 'column',
                gap: 10,
              }}
            >
              <div style={{ display: 'flex', gap: 8, flexWrap: 'wrap', alignItems: 'center' }}>
                <button
                  type="button"
                  onClick={() => setActiveTab('countries')}
                  style={{
                    padding: '8px 14px',
                    borderRadius: 10,
                    border: activeTab === 'countries' ? '1.5px solid #34D399' : '1px solid #2A3554',
                    background: activeTab === 'countries' ? 'rgba(16, 185, 129, 0.2)' : '#161D31',
                    color: activeTab === 'countries' ? '#6EE7B7' : '#CBD5E1',
                    fontSize: 12.5,
                    fontWeight: 900,
                    cursor: 'pointer',
                  }}
                >
                  🌎 Countries &amp; Regional Sites ({WORLD_COUNTRIES.length})
                </button>
                <button
                  type="button"
                  onClick={() => setActiveTab('languages')}
                  style={{
                    padding: '8px 14px',
                    borderRadius: 10,
                    border: activeTab === 'languages' ? '1.5px solid #38BDF8' : '1px solid #2A3554',
                    background: activeTab === 'languages' ? 'rgba(56, 189, 248, 0.18)' : '#161D31',
                    color: activeTab === 'languages' ? '#7DD3FC' : '#CBD5E1',
                    fontSize: 12.5,
                    fontWeight: 900,
                    cursor: 'pointer',
                  }}
                >
                  🗣️ All World Languages ({WORLD_LANGUAGES.length})
                </button>
                <input
                  type="search"
                  value={searchQuery}
                  onChange={(e) => setSearchQuery(e.target.value)}
                  placeholder={
                    activeTab === 'countries'
                      ? 'Search any country, currency (GHS, EUR, NGN, JPY), or region…'
                      : 'Search any language (Twi, Español, Français, 日本語, العربية, हिन्दी)…'
                  }
                  style={{
                    flex: 1,
                    minWidth: 210,
                    padding: '8px 12px',
                    borderRadius: 10,
                    border: '1px solid #2E3A59',
                    background: '#090D18',
                    color: '#F8FAFC',
                    fontSize: 12.5,
                    outline: 'none',
                  }}
                />
              </div>

              {activeTab === 'countries' && (
                <div style={{ display: 'flex', gap: 6, flexWrap: 'wrap' }}>
                  {REGIONS.map((reg) => {
                    const selected = regionFilter === reg;
                    return (
                      <button
                        key={reg}
                        type="button"
                        onClick={() => setRegionFilter(reg)}
                        style={{
                          padding: '4px 10px',
                          borderRadius: 999,
                          border: selected ? '1px solid #34D399' : '1px solid #26314E',
                          background: selected ? 'rgba(16, 185, 129, 0.2)' : '#141B2E',
                          color: selected ? '#6EE7B7' : '#94A3B8',
                          fontSize: 11,
                          fontWeight: 800,
                          cursor: 'pointer',
                        }}
                      >
                        {reg}
                      </button>
                    );
                  })}
                </div>
              )}
            </div>

            {/* Scrollable Country or Language Grid */}
            <div
              style={{
                flex: 1,
                overflowY: 'auto',
                padding: '14px 18px',
                display: 'grid',
                gridTemplateColumns: 'repeat(auto-fill, minmax(220px, 1fr))',
                gap: 8,
                alignContent: 'start',
              }}
            >
              {activeTab === 'countries'
                ? filteredCountries.map((c) => {
                    const isActive = c.code === activeCountry.code;
                    const defLang = resolveLanguage(c.defaultLang);
                    return (
                      <button
                        key={c.code}
                        type="button"
                        onClick={() => {
                          selectCountry(c.code, false);
                          setOpen(false);
                        }}
                        style={{
                          textAlign: 'left',
                          padding: '10px 12px',
                          borderRadius: 12,
                          border: isActive ? '1.5px solid #34D399' : '1px solid #222C47',
                          background: isActive ? 'rgba(16, 185, 129, 0.16)' : '#141A2C',
                          color: '#F8FAFC',
                          cursor: 'pointer',
                          display: 'flex',
                          alignItems: 'center',
                          gap: 10,
                        }}
                      >
                        <span style={{ fontSize: 22, lineHeight: 1, flexShrink: 0 }}>
                          {countryFlagEmoji(c.code)}
                        </span>
                        <div style={{ minWidth: 0, flex: 1 }}>
                          <div
                            style={{
                              fontSize: 12.5,
                              fontWeight: 800,
                              color: isActive ? '#6EE7B7' : '#FFFFFF',
                              overflow: 'hidden',
                              textOverflow: 'ellipsis',
                              whiteSpace: 'nowrap',
                            }}
                          >
                            {c.name}
                          </div>
                          <div
                            style={{
                              fontSize: 10.5,
                              color: '#94A3B8',
                              overflow: 'hidden',
                              textOverflow: 'ellipsis',
                              whiteSpace: 'nowrap',
                            }}
                          >
                            {c.nativeName} · {defLang.nativeName}
                          </div>
                          <div
                            style={{
                              fontSize: 10,
                              color: '#5EEAD4',
                              marginTop: 2,
                              fontWeight: 700,
                            }}
                          >
                            /{c.code.toLowerCase()} · {c.currencySymbol} {c.currency}
                          </div>
                        </div>
                      </button>
                    );
                  })
                : filteredLanguages.map((l) => {
                    const isActive = l.code === activeLang.code;
                    return (
                      <button
                        key={l.code}
                        type="button"
                        onClick={() => {
                          selectLanguage(l.code);
                          setOpen(false);
                        }}
                        style={{
                          textAlign: 'left',
                          padding: '10px 12px',
                          borderRadius: 12,
                          border: isActive ? '1.5px solid #38BDF8' : '1px solid #222C47',
                          background: isActive ? 'rgba(56, 189, 248, 0.16)' : '#141A2C',
                          color: '#F8FAFC',
                          cursor: 'pointer',
                          display: 'flex',
                          alignItems: 'center',
                          justifyContent: 'space-between',
                          gap: 8,
                        }}
                      >
                        <div style={{ minWidth: 0 }}>
                          <div
                            style={{
                              fontSize: 13,
                              fontWeight: 800,
                              color: isActive ? '#7DD3FC' : '#FFFFFF',
                              overflow: 'hidden',
                              textOverflow: 'ellipsis',
                              whiteSpace: 'nowrap',
                            }}
                          >
                            {l.nativeName}
                          </div>
                          <div style={{ fontSize: 11, color: '#94A3B8' }}>
                            {l.name} ({l.code})
                          </div>
                        </div>
                        {l.rtl && (
                          <span
                            style={{
                              padding: '2px 6px',
                              borderRadius: 999,
                              background: 'rgba(245, 158, 11, 0.18)',
                              color: '#FCD34D',
                              fontSize: 9.5,
                              fontWeight: 900,
                              flexShrink: 0,
                            }}
                          >
                            RTL
                          </span>
                        )}
                      </button>
                    );
                  })}
            </div>

            {/* Footer */}
            <div
              style={{
                padding: '10px 18px',
                borderTop: '1px solid #1E263D',
                background: '#0B101D',
                display: 'flex',
                alignItems: 'center',
                justifyContent: 'space-between',
                flexWrap: 'wrap',
                gap: 8,
                fontSize: 11,
                color: '#94A3B8',
              }}
            >
              <span>
                Instantly translates the entire platform, adapts RTL layouts, updates regional URLs &amp; converts prices live across 166 currencies.
              </span>
              {(activeCountry.code !== 'US' || activeLang.code !== 'en') && (
                <button
                  type="button"
                  onClick={() => {
                    selectCountry('US', false);
                    setOpen(false);
                  }}
                  style={{
                    padding: '5px 10px',
                    borderRadius: 8,
                    border: '1px solid #334155',
                    background: '#172036',
                    color: '#E2E8F0',
                    fontSize: 11,
                    fontWeight: 800,
                    cursor: 'pointer',
                  }}
                >
                  Reset to 🇺🇸 US (English / USD)
                </button>
              )}
            </div>
          </div>
        </div>
      )}
    </div>
  );
}
