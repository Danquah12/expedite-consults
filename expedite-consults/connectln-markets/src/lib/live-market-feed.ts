import { formatBarTime } from "./market-engine";
import { updateStore } from "./storage";
import type {
  ConnectLnStore,
  CurrencyCode,
  DataFeedProvider,
  DataSourceMode,
  MarketType,
  OHLCBar,
  TickerRecord,
  Timeframe,
} from "./types";
import { FX_RATES_TO_USD } from "./world-markets";

const USER_AGENT =
  "Mozilla/5.0 (Windows NT 10.0; Win64; x64) ConnectLnMarkets/1.0";

export const YAHOO_SYMBOL_MAP: Record<string, string> = {
  // US Mega-Caps & Institutions (USD)
  AAPL: "AAPL",
  NVDA: "NVDA",
  MSFT: "MSFT",
  TSLA: "TSLA",
  AMZN: "AMZN",
  META: "META",
  GOOGL: "GOOGL",
  SPY: "SPY",
  QQQ: "QQQ",
  JPM: "JPM",
  GS: "GS",
  MS: "MS",
  BAC: "BAC",
  C: "C",
  WFC: "WFC",
  BLK: "BLK",
  "BRK-B": "BRK-B",
  V: "V",
  MA: "MA",
  AXP: "AXP",
  SCHW: "SCHW",
  CME: "CME",
  ICE: "ICE",
  NDAQ: "NDAQ",
  SPGI: "SPGI",
  // Europe Equities & Financial Institutions (EUR / CHF)
  ASML: "ASML.AS",
  SAP: "SAP.DE",
  LVMH: "MC.PA",
  SIE: "SIE.DE",
  AIR: "AIR.PA",
  OR: "OR.PA",
  "BNP.PA": "BNP.PA",
  "DBK.DE": "DBK.DE",
  "ALV.DE": "ALV.DE",
  "SAN.MC": "SAN.MC",
  "INGA.AS": "INGA.AS",
  "DB1.DE": "DB1.DE",
  "ENX.PA": "ENX.PA",
  "UBSG.SW": "UBSG.SW",
  // UK Equities & Banks (LSE GBP)
  "AZN.L": "AZN.L",
  "SHEL.L": "SHEL.L",
  "HSBA.L": "HSBA.L",
  "ULVR.L": "ULVR.L",
  "BP.L": "BP.L",
  "BARC.L": "BARC.L",
  "LLOY.L": "LLOY.L",
  "LSEG.L": "LSEG.L",
  "STAN.L": "STAN.L",
  "NWG.L": "NWG.L",
  "PRU.L": "PRU.L",
  // Asia-Pacific Mega-Caps & Banks (JPY / HKD / AUD / SGD / USD)
  "7203.T": "7203.T",
  "6758.T": "6758.T",
  "9988.HK": "9988.HK",
  "0700.HK": "0700.HK",
  "BHP.AX": "BHP.AX",
  TSM: "TSM",
  "8306.T": "8306.T",
  "8316.T": "8316.T",
  "8604.T": "8604.T",
  "0388.HK": "0388.HK",
  "1299.HK": "1299.HK",
  "CBA.AX": "CBA.AX",
  "MQG.AX": "MQG.AX",
  "D05.SI": "D05.SI",
  // Global Benchmarks, Yields, FX & Commodities
  "EUR/USD": "EURUSD=X",
  "GBP/USD": "GBPUSD=X",
  "USD/JPY": "JPY=X",
  "XAU/USD": "GC=F",
  WTI: "CL=F",
  "^GSPC": "^GSPC",
  "^DJI": "^DJI",
  "^IXIC": "^IXIC",
  "^FTSE": "^FTSE",
  "^GDAXI": "^GDAXI",
  "^N225": "^N225",
  "^TNX": "^TNX",
  "DX-Y.NYB": "DX-Y.NYB",
  "XAG/USD": "SI=F",
  BRENT: "BZ=F",
  // Digital Assets & Institutional Crypto Equities
  "BTC-USD": "BTC-USD",
  "ETH-USD": "ETH-USD",
  "SOL-USD": "SOL-USD",
  "BNB-USD": "BNB-USD",
  "XRP-USD": "XRP-USD",
  COIN: "COIN",
  IBIT: "IBIT",
  MSTR: "MSTR",
  "ADA-USD": "ADA-USD",
  "LINK-USD": "LINK-USD",
};

const TIMEFRAME_TO_YAHOO: Record<
  Timeframe,
  { interval: string; range: string }
> = {
  "15m": { interval: "15m", range: "5d" },
  "1H": { interval: "60m", range: "1mo" },
  "1D": { interval: "1d", range: "6mo" },
  "1W": { interval: "1wk", range: "2y" },
};

interface CachedChart {
  candles: OHLCBar[];
  regularMarketPrice: number | null;
  fetchedAt: number;
}

const CHART_CACHE_TTL_MS = 90_000;
const FX_CACHE_TTL_MS = 15 * 60_000;

const chartCache = new Map<string, CachedChart>();
let fxCache: {
  ratesToUsd: Record<CurrencyCode, number>;
  updatedAt: string;
  fetchedAt: number;
} | null = null;

function roundN(n: number, decimals: number): number {
  const factor = 10 ** decimals;
  return Math.round(n * factor) / factor;
}

export async function fetchYahooChart(
  symbol: string,
  timeframe: Timeframe = "15m",
  forceRefresh = false
): Promise<{ candles: OHLCBar[]; regularMarketPrice: number | null } | null> {
  const cleanSymbol = symbol.toUpperCase();
  const cacheKey = `${cleanSymbol}:${timeframe}`;
  const now = Date.now();

  if (!forceRefresh) {
    const cached = chartCache.get(cacheKey);
    if (cached && now - cached.fetchedAt < CHART_CACHE_TTL_MS) {
      return {
        candles: cached.candles,
        regularMarketPrice: cached.regularMarketPrice,
      };
    }
  }

  const yfSymbol = YAHOO_SYMBOL_MAP[cleanSymbol] ?? cleanSymbol;
  const yfParams = TIMEFRAME_TO_YAHOO[timeframe];
  const url = `https://query1.finance.yahoo.com/v8/finance/chart/${encodeURIComponent(
    yfSymbol
  )}?interval=${yfParams.interval}&range=${yfParams.range}`;

  try {
    const res = await fetch(url, {
      headers: { "User-Agent": USER_AGENT },
      signal: AbortSignal.timeout(5000),
      cache: "no-store",
    });
    if (!res.ok) return null;

    const json = (await res.json()) as {
      chart?: {
        result?: Array<{
          meta?: {
            currency?: string;
            regularMarketPrice?: number;
            chartPreviousClose?: number;
          };
          timestamp?: number[];
          indicators?: {
            quote?: Array<{
              open?: Array<number | null>;
              high?: Array<number | null>;
              low?: Array<number | null>;
              close?: Array<number | null>;
              volume?: Array<number | null>;
            }>;
          };
        }>;
      };
    };

    const result = json.chart?.result?.[0];
    if (!result || !Array.isArray(result.timestamp) || !result.indicators?.quote?.[0]) {
      return null;
    }

    const meta = result.meta ?? {};
    const priceDivisor = meta.currency === "GBp" ? 100 : 1;
    const rawSpot =
      typeof meta.regularMarketPrice === "number" &&
      Number.isFinite(meta.regularMarketPrice)
        ? meta.regularMarketPrice / priceDivisor
        : null;

    const q = result.indicators.quote[0];
    const timestamps = result.timestamp;
    const opens = q.open ?? [];
    const highs = q.high ?? [];
    const lows = q.low ?? [];
    const closes = q.close ?? [];
    const volumes = q.volume ?? [];

    const validBars: OHLCBar[] = [];
    for (let i = 0; i < timestamps.length; i++) {
      const cRaw = closes[i];
      const oRaw = opens[i];
      const hRaw = highs[i];
      const lRaw = lows[i];
      if (
        typeof cRaw !== "number" ||
        !Number.isFinite(cRaw) ||
        cRaw <= 0 ||
        typeof oRaw !== "number" ||
        !Number.isFinite(oRaw) ||
        oRaw <= 0
      ) {
        continue;
      }

      const closeScaled = cRaw / priceDivisor;
      const openScaled = oRaw / priceDivisor;
      const highScaled =
        typeof hRaw === "number" && Number.isFinite(hRaw) && hRaw > 0
          ? hRaw / priceDivisor
          : Math.max(openScaled, closeScaled);
      const lowScaled =
        typeof lRaw === "number" && Number.isFinite(lRaw) && lRaw > 0
          ? lRaw / priceDivisor
          : Math.min(openScaled, closeScaled);

      const decimals = closeScaled < 10 ? 4 : 2;
      const tsMs = timestamps[i] * 1000;
      const close = roundN(closeScaled, decimals);
      const open = roundN(openScaled, decimals);
      const high = roundN(Math.max(highScaled, open, close), decimals);
      const low = roundN(Math.min(lowScaled, open, close), decimals);
      const vol =
        typeof volumes[i] === "number" && Number.isFinite(volumes[i]!)
          ? Math.max(0, Math.round(volumes[i]!))
          : 0;

      validBars.push({
        timestamp: tsMs,
        timeLabel: formatBarTime(tsMs, timeframe),
        open,
        high,
        low,
        close,
        volume: vol,
      });
    }

    if (validBars.length === 0) return null;

    const sliced = validBars.slice(-90);
    let finalSpot = rawSpot;
    if (finalSpot !== null && Number.isFinite(finalSpot) && finalSpot > 0) {
      const decimals = finalSpot < 10 ? 4 : 2;
      finalSpot = roundN(finalSpot, decimals);
      const last = sliced[sliced.length - 1];
      last.close = finalSpot;
      last.high = roundN(Math.max(last.high, last.open, finalSpot), decimals);
      last.low = roundN(Math.min(last.low, last.open, finalSpot), decimals);
    } else {
      finalSpot = sliced[sliced.length - 1].close;
    }

    chartCache.set(cacheKey, {
      candles: sliced,
      regularMarketPrice: finalSpot,
      fetchedAt: now,
    });

    return { candles: sliced, regularMarketPrice: finalSpot };
  } catch {
    return null;
  }
}

export async function fetchLiveFxRates(forceRefresh = false): Promise<{
  ratesToUsd: Record<CurrencyCode, number>;
  source: "LIVE_API" | "FALLBACK";
  updatedAt: string;
}> {
  const now = Date.now();
  if (!forceRefresh && fxCache && now - fxCache.fetchedAt < FX_CACHE_TTL_MS) {
    return {
      ratesToUsd: fxCache.ratesToUsd,
      source: "LIVE_API",
      updatedAt: fxCache.updatedAt,
    };
  }

  try {
    const res = await fetch("https://open.er-api.com/v6/latest/USD", {
      signal: AbortSignal.timeout(4500),
      cache: "no-store",
    });
    if (!res.ok) {
      return {
        ratesToUsd: FX_RATES_TO_USD,
        source: "FALLBACK",
        updatedAt: "Static Desk Fallback",
      };
    }

    const json = (await res.json()) as {
      result?: string;
      time_last_update_utc?: string;
      rates?: Record<string, number>;
    };

    const raw = json.rates;
    if (!raw || typeof raw.EUR !== "number" || typeof raw.GBP !== "number") {
      return {
        ratesToUsd: FX_RATES_TO_USD,
        source: "FALLBACK",
        updatedAt: "Static Desk Fallback",
      };
    }

    const ratesToUsd: Record<CurrencyCode, number> = {
      USD: 1,
      EUR: raw.EUR > 0 ? 1 / raw.EUR : FX_RATES_TO_USD.EUR,
      GBP: raw.GBP > 0 ? 1 / raw.GBP : FX_RATES_TO_USD.GBP,
      JPY: raw.JPY && raw.JPY > 0 ? 1 / raw.JPY : FX_RATES_TO_USD.JPY,
      HKD: raw.HKD && raw.HKD > 0 ? 1 / raw.HKD : FX_RATES_TO_USD.HKD,
      AUD: raw.AUD && raw.AUD > 0 ? 1 / raw.AUD : FX_RATES_TO_USD.AUD,
      CHF: raw.CHF && raw.CHF > 0 ? 1 / raw.CHF : FX_RATES_TO_USD.CHF,
      SGD: raw.SGD && raw.SGD > 0 ? 1 / raw.SGD : FX_RATES_TO_USD.SGD,
    };

    const updatedAt = json.time_last_update_utc ?? new Date().toUTCString();
    fxCache = { ratesToUsd, updatedAt, fetchedAt: now };

    return {
      ratesToUsd,
      source: "LIVE_API",
      updatedAt,
    };
  } catch {
    return {
      ratesToUsd: FX_RATES_TO_USD,
      source: "FALLBACK",
      updatedAt: "Static Desk Fallback",
    };
  }
}

export async function fetchExternalPrice(
  provider: DataFeedProvider,
  apiKey: string,
  symbol: string
): Promise<number | null> {
  const cleanKey = apiKey.trim();
  if (!cleanKey || provider === "simulated" || provider === "yahoo") {
    return null;
  }

  try {
    let url = "";
    if (provider === "twelvedata") {
      url = `https://api.twelvedata.com/price?symbol=${encodeURIComponent(
        symbol
      )}&apikey=${encodeURIComponent(cleanKey)}`;
    } else if (provider === "finnhub") {
      url = `https://finnhub.io/api/v1/quote?symbol=${encodeURIComponent(
        symbol
      )}&token=${encodeURIComponent(cleanKey)}`;
    } else if (provider === "alphavantage") {
      url = `https://www.alphavantage.co/query?function=GLOBAL_QUOTE&symbol=${encodeURIComponent(
        symbol
      )}&apikey=${encodeURIComponent(cleanKey)}`;
    }

    if (!url) return null;

    const res = await fetch(url, {
      signal: AbortSignal.timeout(4000),
      cache: "no-store",
    });
    if (!res.ok) return null;

    const json = (await res.json()) as Record<string, unknown>;
    let parsedPrice: number | null = null;

    if (provider === "twelvedata") {
      const val = Number(json.price);
      if (Number.isFinite(val) && val > 0) parsedPrice = val;
    } else if (provider === "finnhub") {
      const val = Number(json.c);
      if (Number.isFinite(val) && val > 0) parsedPrice = val;
    } else if (provider === "alphavantage") {
      const quote = json["Global Quote"] as Record<string, unknown> | undefined;
      const val = quote ? Number(quote["05. price"]) : NaN;
      if (Number.isFinite(val) && val > 0) parsedPrice = val;
    }

    return parsedPrice;
  } catch {
    return null;
  }
}

export function getProviderDisplayLabel(provider: DataFeedProvider): string {
  switch (provider) {
    case "yahoo":
      return "Yahoo Finance";
    case "twelvedata":
      return "Twelve Data";
    case "finnhub":
      return "Finnhub";
    case "alphavantage":
      return "Alpha Vantage";
    case "simulated":
    default:
      return "Simulated Quant Engine";
  }
}

async function mapInChunks<T, R>(
  items: T[],
  chunkSize: number,
  fn: (item: T) => Promise<R>
): Promise<R[]> {
  const results: R[] = [];
  for (let i = 0; i < items.length; i += chunkSize) {
    const chunk = items.slice(i, i + chunkSize);
    const chunkResults = await Promise.all(chunk.map(fn));
    results.push(...chunkResults);
  }
  return results;
}

export interface LiveHydrationResult {
  dataSource: DataSourceMode;
  providerLabel: string;
  liveFxRates: Record<CurrencyCode, number>;
  fxSource: "LIVE_API" | "FALLBACK";
  fxUpdatedAt: string;
  syncedAt: string | null;
  activeTimeframeCandles: OHLCBar[] | null;
}

export async function hydrateStoreWithLiveData(
  store: ConnectLnStore,
  options: {
    market: MarketType;
    activeSymbol?: string;
    timeframe: Timeframe;
    includeAllMarkets?: boolean;
    forceRefresh?: boolean;
    persistCandles?: boolean;
  }
): Promise<LiveHydrationResult> {
  const {
    market,
    activeSymbol,
    timeframe,
    includeAllMarkets = false,
    forceRefresh = false,
    persistCandles = false,
  } = options;

  const provider = store.settings.dataFeedProvider;

  if (provider === "simulated") {
    return {
      dataSource: "SIMULATED",
      providerLabel: "Simulated Quant Engine",
      liveFxRates: FX_RATES_TO_USD,
      fxSource: "FALLBACK",
      fxUpdatedAt: "Static Desk Fallback",
      syncedAt: null,
      activeTimeframeCandles: null,
    };
  }

  const targetTickers: TickerRecord[] = includeAllMarkets
    ? store.tickers
    : store.tickers.filter((t) => t.market === market);

  const requestedUpper = activeSymbol?.toUpperCase();
  const activeTicker =
    targetTickers.find((t) => t.symbol === requestedUpper) ??
    targetTickers[0] ??
    store.tickers[0];

  const [fxRes, fetchedCharts, activeTfChart, externalSpot] = await Promise.all([
    fetchLiveFxRates(forceRefresh),
    mapInChunks(targetTickers, 12, async (ticker) => ({
      symbol: ticker.symbol,
      chart: await fetchYahooChart(ticker.symbol, "15m", forceRefresh),
    })),
    timeframe !== "15m" && activeTicker
      ? fetchYahooChart(activeTicker.symbol, timeframe, forceRefresh)
      : Promise.resolve(null),
    provider !== "yahoo" &&
    store.settings.marketApiKey.trim() &&
    activeTicker
      ? fetchExternalPrice(
          provider,
          store.settings.marketApiKey,
          activeTicker.symbol
        )
      : Promise.resolve(null),
  ]);

  let liveCount = 0;
  const freshMap = new Map<string, OHLCBar[]>();

  for (const item of fetchedCharts) {
    if (item.chart && item.chart.candles.length > 0) {
      liveCount++;
      freshMap.set(item.symbol, item.chart.candles);
    }
  }

  for (const ticker of store.tickers) {
    const fresh = freshMap.get(ticker.symbol);
    if (fresh) {
      ticker.candles = fresh.map((b) => ({ ...b }));
    }
  }

  let activeTimeframeCandles = activeTfChart?.candles
    ? activeTfChart.candles.map((b) => ({ ...b }))
    : null;

  if (externalSpot !== null && activeTicker) {
    liveCount++;
    const decimals = externalSpot < 10 ? 4 : 2;
    const roundedSpot = roundN(externalSpot, decimals);

    const last15 = activeTicker.candles[activeTicker.candles.length - 1];
    if (last15) {
      last15.close = roundedSpot;
      last15.high = roundN(
        Math.max(last15.high, last15.open, roundedSpot),
        decimals
      );
      last15.low = roundN(
        Math.min(last15.low, last15.open, roundedSpot),
        decimals
      );
      freshMap.set(activeTicker.symbol, activeTicker.candles);
    }

    if (activeTimeframeCandles && activeTimeframeCandles.length > 0) {
      const lastTf = activeTimeframeCandles[activeTimeframeCandles.length - 1];
      lastTf.close = roundedSpot;
      lastTf.high = roundN(
        Math.max(lastTf.high, lastTf.open, roundedSpot),
        decimals
      );
      lastTf.low = roundN(
        Math.min(lastTf.low, lastTf.open, roundedSpot),
        decimals
      );
    }
  }

  if (persistCandles && freshMap.size > 0) {
    updateStore((persisted) => {
      for (const ticker of persisted.tickers) {
        const updated = freshMap.get(ticker.symbol);
        if (updated) {
          ticker.candles = updated.map((b) => ({ ...b }));
        }
      }
    });
  }

  const dataSource: DataSourceMode = liveCount > 0 ? "LIVE_API" : "SIMULATED";
  const providerLabel =
    externalSpot !== null
      ? `${getProviderDisplayLabel(provider)} + Yahoo Finance`
      : liveCount > 0
        ? "Yahoo Finance"
        : "Simulated Quant Fallback";

  return {
    dataSource,
    providerLabel,
    liveFxRates: fxRes.ratesToUsd,
    fxSource: fxRes.source,
    fxUpdatedAt: fxRes.updatedAt,
    syncedAt: liveCount > 0 ? new Date().toISOString() : null,
    activeTimeframeCandles,
  };
}
