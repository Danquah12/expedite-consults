import { NextResponse } from "next/server";
import { fetchYahooChart } from "@/lib/live-market-feed";
import { runBacktestEngine } from "@/lib/market-engine";
import { readStore } from "@/lib/storage";
import type { BacktestStrategy, DataSourceMode } from "@/lib/types";

const VALID_STRATEGIES: BacktestStrategy[] = [
  "EMA 20/50 Crossover",
  "RSI Mean Reversion",
  "Bollinger Breakout",
  "ConnectLn AI Ensemble",
];

export async function POST(request: Request) {
  try {
    const body = (await request.json()) as {
      symbol?: string;
      strategy?: BacktestStrategy;
      initialCapital?: number;
      lookback?: number;
    };

    const store = readStore();
    const symbol = (body.symbol ?? "AAPL").toUpperCase();
    const ticker =
      store.tickers.find((t) => t.symbol === symbol) ?? store.tickers[0];

    const strategy: BacktestStrategy = VALID_STRATEGIES.includes(
      body.strategy as BacktestStrategy
    )
      ? (body.strategy as BacktestStrategy)
      : "ConnectLn AI Ensemble";

    const initialCapital = Math.max(
      1000,
      Number(body.initialCapital) || 100000
    );
    const lookback = Math.max(25, Math.min(120, Number(body.lookback) || 60));

    let candlesToTest = ticker.candles;
    let dataSource: DataSourceMode = "SIMULATED";
    let providerLabel = "Simulated Candles";

    if (store.settings.dataFeedProvider !== "simulated") {
      const liveDaily = await fetchYahooChart(ticker.symbol, "1D");
      if (liveDaily && liveDaily.candles.length >= 25) {
        candlesToTest = liveDaily.candles;
        dataSource = "LIVE_API";
        providerLabel = "Yahoo Finance 6M Daily";
      }
    }

    const result = runBacktestEngine({
      symbol: ticker.symbol,
      market: ticker.market,
      currency: ticker.currency,
      candles: candlesToTest,
      strategy,
      initialCapital,
      lookback,
      rsiOversold: store.settings.rsiOversold,
      rsiOverbought: store.settings.rsiOverbought,
    });

    return NextResponse.json({
      ok: true,
      dataSource,
      providerLabel,
      result,
    });
  } catch {
    return NextResponse.json(
      { error: "Failed to execute backtest simulation." },
      { status: 500 }
    );
  }
}
