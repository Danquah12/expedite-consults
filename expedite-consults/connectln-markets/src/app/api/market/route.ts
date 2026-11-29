import { NextResponse } from "next/server";
import { hydrateStoreWithLiveData } from "@/lib/live-market-feed";
import {
  buildWatchlistSummary,
  computeAIForecast,
  enrichCandles,
  resampleCandles,
} from "@/lib/market-engine";
import { readStore } from "@/lib/storage";
import type { MarketType, Timeframe } from "@/lib/types";
import { isValidMarket } from "@/lib/world-markets";

export async function GET(request: Request) {
  const { searchParams } = new URL(request.url);
  const store = readStore();

  const marketParam = searchParams.get("market");
  const market: MarketType = isValidMarket(marketParam)
    ? marketParam
    : store.settings.defaultMarket;

  const tfParam = searchParams.get("timeframe");
  const timeframe: Timeframe =
    tfParam === "15m" ||
    tfParam === "1H" ||
    tfParam === "1D" ||
    tfParam === "1W"
      ? tfParam
      : "15m";

  const requestedSymbol = searchParams.get("symbol")?.toUpperCase();
  const includeAllMarkets = searchParams.get("scanner") === "1";
  const forceRefresh = searchParams.get("refresh") === "1";

  const liveResult = await hydrateStoreWithLiveData(store, {
    market,
    activeSymbol: requestedSymbol,
    timeframe,
    includeAllMarkets,
    forceRefresh,
    persistCandles: forceRefresh,
  });

  const marketTickers = store.tickers.filter((t) => t.market === market);
  const activeTicker =
    marketTickers.find((t) => t.symbol === requestedSymbol) ??
    marketTickers[0] ??
    store.tickers[0];

  const resampled =
    liveResult.activeTimeframeCandles ??
    resampleCandles(activeTicker.candles, timeframe);
  const candles = enrichCandles(resampled);
  const forecast = computeAIForecast(
    resampled,
    store.settings.rsiOversold,
    store.settings.rsiOverbought
  );

  const watchlist = marketTickers.map((t) =>
    buildWatchlistSummary(
      t,
      store.settings.rsiOversold,
      store.settings.rsiOverbought
    )
  );

  const scanner = store.tickers.map((t) =>
    buildWatchlistSummary(
      t,
      store.settings.rsiOversold,
      store.settings.rsiOverbought
    )
  );

  const latest = candles[candles.length - 1];
  const prev = candles[Math.max(0, candles.length - 2)];
  const decFactor = latest.close > 0 && latest.close < 10 ? 10000 : 100;
  const change = Math.round((latest.close - prev.close) * decFactor) / decFactor;
  const changePct =
    Math.round((change / Math.max(0.0001, prev.close)) * 10000) / 100;

  return NextResponse.json({
    market,
    timeframe,
    activeSymbol: activeTicker.symbol,
    activeName: activeTicker.name,
    activeExchange: activeTicker.exchange,
    activeSector: activeTicker.sector,
    activeCurrency: activeTicker.currency,
    dataSource: liveResult.dataSource,
    providerLabel: liveResult.providerLabel,
    syncedAt: liveResult.syncedAt,
    price: latest.close,
    change,
    changePct,
    candles,
    forecast,
    watchlist,
    scanner,
    notifications: store.notifications,
    telegramLogs: store.telegramLogs,
  });
}
