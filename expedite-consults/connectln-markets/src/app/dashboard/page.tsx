import { redirect } from "next/navigation";
import {
  DashboardClient,
  type InitialDashboardData,
} from "@/components/DashboardClient";
import { getServerSession } from "@/lib/auth";
import { hydrateStoreWithLiveData } from "@/lib/live-market-feed";
import {
  buildWatchlistSummary,
  computeAIForecast,
  enrichCandles,
  resampleCandles,
} from "@/lib/market-engine";
import {
  buildGlobalNetWorthSummary,
  buildPortfolioSnapshot,
} from "@/lib/portfolio-utils";
import { readStore } from "@/lib/storage";
import type { MarketType, Timeframe } from "@/lib/types";

export const dynamic = "force-dynamic";

export default async function DashboardPage() {
  const session = await getServerSession();
  if (!session) {
    redirect("/login");
  }

  const store = readStore();
  const market: MarketType = store.settings.defaultMarket ?? "US";
  const timeframe: Timeframe = "15m";

  const preMarketTickers = store.tickers.filter((t) => t.market === market);
  const preActiveTicker = preMarketTickers[0] ?? store.tickers[0];

  const liveResult = await hydrateStoreWithLiveData(store, {
    market,
    activeSymbol: preActiveTicker.symbol,
    timeframe,
    includeAllMarkets: true,
    persistCandles: true,
  });

  const marketTickers = store.tickers.filter((t) => t.market === market);
  const activeTicker =
    marketTickers.find((t) => t.symbol === preActiveTicker.symbol) ??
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

  const latest = candles[candles.length - 1];
  const prev = candles[Math.max(0, candles.length - 2)];
  const decFactor = latest.close > 0 && latest.close < 10 ? 10000 : 100;
  const change = Math.round((latest.close - prev.close) * decFactor) / decFactor;
  const changePct =
    Math.round((change / Math.max(0.0001, prev.close)) * 10000) / 100;

  const initial: InitialDashboardData = {
    user: session,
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
    fxSource: liveResult.fxSource,
    price: latest.close,
    change,
    changePct,
    candles,
    forecast,
    watchlist: marketTickers.map((t) =>
      buildWatchlistSummary(
        t,
        store.settings.rsiOversold,
        store.settings.rsiOverbought
      )
    ),
    scanner: store.tickers.map((t) =>
      buildWatchlistSummary(
        t,
        store.settings.rsiOversold,
        store.settings.rsiOverbought
      )
    ),
    portfolio: buildPortfolioSnapshot(store, market, liveResult.liveFxRates),
    globalSummary: buildGlobalNetWorthSummary(
      store,
      store.settings.baseCurrency,
      liveResult.liveFxRates
    ),
    telegramLogs: store.telegramLogs,
    settings: store.settings,
    notifications: store.notifications,
  };

  return <DashboardClient initial={initial} />;
}
