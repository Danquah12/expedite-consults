import type {
  BaseCurrencyCode,
  CurrencyCode,
  MarketType,
} from "./types";

export const MARKET_LIST: MarketType[] = [
  "US",
  "EU",
  "UK",
  "APAC",
  "FX",
  "CRYPTO",
];

export interface MarketConfig {
  id: MarketType;
  label: string;
  shortLabel: string;
  flag: string;
  exchanges: string;
  defaultCurrency: CurrencyCode;
  timezone: string;
  sessionDesc: string;
}

export const MARKET_CONFIGS: Record<MarketType, MarketConfig> = {
  US: {
    id: "US",
    label: "US Equities (USD)",
    shortLabel: "US",
    flag: "🇺🇸",
    exchanges: "NASDAQ / NYSE",
    defaultCurrency: "USD",
    timezone: "UTC-5 (EST)",
    sessionDesc: "Mon–Fri 14:30–21:00 UTC",
  },
  EU: {
    id: "EU",
    label: "Europe Equities (EUR)",
    shortLabel: "EU",
    flag: "🇪🇺",
    exchanges: "EURONEXT / XETRA",
    defaultCurrency: "EUR",
    timezone: "UTC+1 (CET)",
    sessionDesc: "Mon–Fri 08:00–16:30 UTC",
  },
  UK: {
    id: "UK",
    label: "UK Equities (GBP)",
    shortLabel: "UK",
    flag: "🇬🇧",
    exchanges: "LSE",
    defaultCurrency: "GBP",
    timezone: "UTC+0 (GMT)",
    sessionDesc: "Mon–Fri 08:00–16:30 UTC",
  },
  APAC: {
    id: "APAC",
    label: "Asia-Pacific (JPY/HKD/AUD)",
    shortLabel: "APAC",
    flag: "🌏",
    exchanges: "TSE / HKEX / ASX",
    defaultCurrency: "JPY",
    timezone: "UTC+9 (JST)",
    sessionDesc: "Mon–Fri 00:00–06:00 UTC",
  },
  FX: {
    id: "FX",
    label: "FX & Commodities",
    shortLabel: "FX",
    flag: "💱",
    exchanges: "INTERBANK / COMEX",
    defaultCurrency: "USD",
    timezone: "UTC (24/5)",
    sessionDesc: "Sun 22:00–Fri 22:00 UTC",
  },
  CRYPTO: {
    id: "CRYPTO",
    label: "Digital Assets (USD)",
    shortLabel: "CRYPTO",
    flag: "₿",
    exchanges: "24/7 SPOT",
    defaultCurrency: "USD",
    timezone: "UTC (24/7)",
    sessionDesc: "Continuous 24/7",
  },
};

export const FX_RATES_TO_USD: Record<CurrencyCode, number> = {
  USD: 1,
  EUR: 1.085,
  GBP: 1.27,
  JPY: 0.0065,
  HKD: 0.128,
  AUD: 0.655,
  CHF: 1.13,
  SGD: 0.745,
};

export const CURRENCY_SYMBOLS: Record<CurrencyCode, string> = {
  USD: "$",
  EUR: "€",
  GBP: "£",
  JPY: "¥",
  HKD: "HK$",
  AUD: "A$",
  CHF: "CHF ",
  SGD: "S$",
};

export const BASE_CURRENCIES: BaseCurrencyCode[] = [
  "USD",
  "EUR",
  "GBP",
  "JPY",
];

export function convertCurrency(
  amount: number,
  from: CurrencyCode,
  to: CurrencyCode,
  ratesToUsd: Record<CurrencyCode, number> = FX_RATES_TO_USD
): number {
  if (from === to) return amount;
  const usdValue = amount * (ratesToUsd[from] ?? FX_RATES_TO_USD[from] ?? 1);
  return usdValue / (ratesToUsd[to] ?? FX_RATES_TO_USD[to] ?? 1);
}

const FOUR_DECIMAL_FX_SYMBOLS = new Set(["EUR/USD", "GBP/USD"]);

export function getPriceDecimals(
  value: number,
  currency: CurrencyCode,
  symbol?: string
): number {
  const sym = symbol?.toUpperCase();
  if (sym) {
    if (FOUR_DECIMAL_FX_SYMBOLS.has(sym)) return 4;
    if (sym === "USD/JPY") return 2;
    if (currency === "JPY") return 0;
    return 2;
  }
  if (currency === "JPY") return 0;
  if (Math.abs(value) > 0 && Math.abs(value) < 5 && currency === "USD") {
    // Preserve precision when rendering small FX deltas without explicit symbol
    return Math.abs(value) < 2 && value.toString().split(".")[1]?.length === 4
      ? 4
      : 2;
  }
  return 2;
}

export function formatPrice(
  value: number,
  currency: CurrencyCode,
  symbol?: string
): string {
  const decimals = getPriceDecimals(value, currency, symbol);
  const sym = CURRENCY_SYMBOLS[currency] ?? "$";
  const sign = value < 0 ? "-" : "";
  const formatted = Math.abs(value).toLocaleString("en-US", {
    minimumFractionDigits: decimals,
    maximumFractionDigits: decimals,
  });
  return `${sign}${sym}${formatted}`;
}

export interface MarketSessionStatus {
  status: "LIVE" | "CLOSED";
  label: string;
}

export function getMarketSessionStatus(
  market: MarketType,
  now: Date = new Date()
): MarketSessionStatus {
  if (market === "CRYPTO") {
    return { status: "LIVE", label: "24/7 LIVE" };
  }

  const day = now.getUTCDay(); // 0=Sun .. 6=Sat
  const mins = now.getUTCHours() * 60 + now.getUTCMinutes();

  if (market === "FX") {
    const isOpen =
      (day === 0 && mins >= 22 * 60) ||
      (day >= 1 && day <= 4) ||
      (day === 5 && mins < 22 * 60);
    return isOpen
      ? { status: "LIVE", label: "24/5 LIVE" }
      : { status: "CLOSED", label: "WEEKEND" };
  }

  const isWeekday = day >= 1 && day <= 5;
  if (!isWeekday) {
    return { status: "CLOSED", label: "CLOSED" };
  }

  let openMins = 0;
  let closeMins = 0;
  if (market === "US") {
    openMins = 14 * 60 + 30;
    closeMins = 21 * 60;
  } else if (market === "EU" || market === "UK") {
    openMins = 8 * 60;
    closeMins = 16 * 60 + 30;
  } else {
    // APAC
    openMins = 0;
    closeMins = 6 * 60;
  }

  return mins >= openMins && mins < closeMins
    ? { status: "LIVE", label: "LIVE" }
    : { status: "CLOSED", label: "CLOSED" };
}

export function isValidMarket(value: unknown): value is MarketType {
  return typeof value === "string" && (MARKET_LIST as string[]).includes(value);
}

export function isValidBaseCurrency(value: unknown): value is BaseCurrencyCode {
  return (
    typeof value === "string" && (BASE_CURRENCIES as string[]).includes(value)
  );
}
