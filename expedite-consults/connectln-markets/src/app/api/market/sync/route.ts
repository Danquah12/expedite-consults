import { NextResponse } from "next/server";
import { hydrateStoreWithLiveData } from "@/lib/live-market-feed";
import {
  buildWatchlistSummary,
  computeAIForecast,
  enrichCandles,
  generateNextCandleTick,
  resampleCandles,
} from "@/lib/market-engine";
import { readStore, updateStore } from "@/lib/storage";
import type { MarketType, Timeframe } from "@/lib/types";
import { formatPrice, isValidMarket } from "@/lib/world-markets";

export async function POST(request: Request) {
  try {
    const body = (await request.json()) as {
      market?: MarketType;
      symbol?: string;
      timeframe?: Timeframe;
    };

    const currentStore = readStore();
    const market: MarketType = isValidMarket(body.market)
      ? body.market
      : currentStore.settings.defaultMarket;
    const timeframe: Timeframe =
      body.timeframe === "15m" ||
      body.timeframe === "1H" ||
      body.timeframe === "1D" ||
      body.timeframe === "1W"
        ? body.timeframe
        : "15m";

    const marketTickersBefore = currentStore.tickers.filter(
      (t) => t.market === market
    );
    const targetSymbol = body.symbol?.toUpperCase();
    const targetTicker =
      marketTickersBefore.find((t) => t.symbol === targetSymbol) ??
      marketTickersBefore[0] ??
      currentStore.tickers[0];

    const liveResult = await hydrateStoreWithLiveData(currentStore, {
      market,
      activeSymbol: targetTicker.symbol,
      timeframe,
      forceRefresh: true,
      persistCandles: true,
    });

    const dataSource = liveResult.dataSource;

    const updatedStore = updateStore((store) => {
      const marketTickers = store.tickers.filter((t) => t.market === market);

      if (dataSource === "SIMULATED") {
        for (const ticker of marketTickers) {
          const isTarget = ticker.symbol === targetTicker.symbol;
          if (isTarget || Math.random() > 0.35) {
            const nextBar = generateNextCandleTick(ticker.candles, "15m");
            ticker.candles.push(nextBar);
            if (ticker.candles.length > 90) {
              ticker.candles.shift();
            }
          }
        }
      }

      const active =
        marketTickers.find((t) => t.symbol === targetTicker.symbol) ??
        marketTickers[0];
      const latestClose = active.candles[active.candles.length - 1].close;
      const forecast = computeAIForecast(
        active.candles,
        store.settings.rsiOversold,
        store.settings.rsiOverbought
      );

      store.notifications.unshift({
        id: `NOTIF-${Date.now()}`,
        title: `${active.symbol} ${
          dataSource === "LIVE_API" ? "Live Exchange" : "Quant Tick"
        } Synced`,
        detail: `${formatPrice(
          latestClose,
          active.currency,
          active.symbol
        )} (${liveResult.providerLabel}) • Forecast ${
          forecast.direction
        } (${forecast.confidence.toFixed(1)}%)`,
        type: "sync",
        createdAt: new Date().toISOString(),
        read: false,
      });
      if (store.notifications.length > 20) {
        store.notifications = store.notifications.slice(0, 20);
      }
    });

    const marketTickers = updatedStore.tickers.filter(
      (t) => t.market === market
    );
    const activeTicker =
      marketTickers.find((t) => t.symbol === targetTicker.symbol) ??
      marketTickers[0];

    const resampled =
      liveResult.activeTimeframeCandles ??
      resampleCandles(activeTicker.candles, timeframe);
    const candles = enrichCandles(resampled);
    const forecast = computeAIForecast(
      resampled,
      updatedStore.settings.rsiOversold,
      updatedStore.settings.rsiOverbought
    );
    const latest = candles[candles.length - 1];
    const prev = candles[Math.max(0, candles.length - 2)];
    const decFactor = latest.close > 0 && latest.close < 10 ? 10000 : 100;
    const change = Math.round((latest.close - prev.close) * decFactor) / decFactor;
    const changePct =
      Math.round((change / Math.max(0.0001, prev.close)) * 10000) / 100;

    return NextResponse.json({
      ok: true,
      syncedAt: liveResult.syncedAt ?? new Date().toISOString(),
      market,
      timeframe,
      activeSymbol: activeTicker.symbol,
      activeName: activeTicker.name,
      activeExchange: activeTicker.exchange,
      activeSector: activeTicker.sector,
      activeCurrency: activeTicker.currency,
      dataSource,
      providerLabel: liveResult.providerLabel,
      price: latest.close,
      change,
      changePct,
      candles,
      forecast,
      watchlist: marketTickers.map((t) =>
        buildWatchlistSummary(
          t,
          updatedStore.settings.rsiOversold,
          updatedStore.settings.rsiOverbought
        )
      ),
      scanner: updatedStore.tickers.map((t) =>
        buildWatchlistSummary(
          t,
          updatedStore.settings.rsiOversold,
          updatedStore.settings.rsiOverbought
        )
      ),
      notifications: updatedStore.notifications,
    });
  } catch {
    return NextResponse.json(
      { error: "Failed to synchronize live market feed." },
      { status: 500 }
    );
  }
}
