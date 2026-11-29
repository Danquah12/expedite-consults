import { NextResponse } from "next/server";
import {
  fetchLiveFxRates,
  fetchYahooChart,
} from "@/lib/live-market-feed";
import {
  buildGlobalNetWorthSummary,
  buildPortfolioSnapshot,
} from "@/lib/portfolio-utils";
import { readStore, updateStore } from "@/lib/storage";
import type { BaseCurrencyCode, MarketType } from "@/lib/types";
import {
  convertCurrency,
  formatPrice,
  isValidBaseCurrency,
  MARKET_CONFIGS,
} from "@/lib/world-markets";

function round2(n: number): number {
  return Math.round(n * 100) / 100;
}

function roundN(n: number, decimals: number): number {
  const factor = 10 ** decimals;
  return Math.round(n * factor) / factor;
}

export async function POST(request: Request) {
  try {
    const body = (await request.json()) as {
      market?: MarketType;
      symbol?: string;
      side?: "BUY" | "SELL";
      qty?: number;
      baseCurrency?: BaseCurrencyCode;
    };

    const symbol = (body.symbol ?? "").trim().toUpperCase();
    const side = body.side === "SELL" ? "SELL" : "BUY";
    const qty = Math.floor(Number(body.qty ?? 0));

    if (!symbol) {
      return NextResponse.json(
        { error: "Ticker symbol is required." },
        { status: 400 }
      );
    }

    if (!Number.isFinite(qty) || qty <= 0) {
      return NextResponse.json(
        { error: "Quantity must be a positive whole number." },
        { status: 400 }
      );
    }

    const currentStore = readStore();
    const ticker = currentStore.tickers.find((t) => t.symbol === symbol);
    if (!ticker) {
      return NextResponse.json(
        { error: `Unknown ticker symbol: ${symbol}` },
        { status: 404 }
      );
    }

    const [fxRes, liveChart] = await Promise.all([
      fetchLiveFxRates(),
      currentStore.settings.dataFeedProvider !== "simulated"
        ? fetchYahooChart(symbol, "15m", true)
        : Promise.resolve(null),
    ]);

    if (liveChart && liveChart.candles.length > 0) {
      ticker.candles = liveChart.candles;
    }

    const market: MarketType = ticker.market;
    const deskCurrency = MARKET_CONFIGS[market].defaultCurrency;
    const executionPrice =
      liveChart?.regularMarketPrice ??
      ticker.candles[ticker.candles.length - 1].close;
    const orderTotalNative = round2(executionPrice * qty);
    const cashImpact = round2(
      convertCurrency(
        orderTotalNative,
        ticker.currency,
        deskCurrency,
        fxRes.ratesToUsd
      )
    );
    const account = currentStore.portfolios[market];

    if (side === "BUY" && account.cash < cashImpact) {
      return NextResponse.json(
        { error: "Insufficient virtual cash balance for this BUY order." },
        { status: 400 }
      );
    }

    const existingPos = account.positions.find((p) => p.symbol === symbol);
    if (side === "SELL" && (!existingPos || existingPos.qty < qty)) {
      return NextResponse.json(
        {
          error: `Insufficient ${symbol} holdings to sell ${qty} units.`,
        },
        { status: 400 }
      );
    }

    const priceDecimals = executionPrice < 10 ? 4 : 2;

    const updated = updateStore((store) => {
      if (liveChart && liveChart.candles.length > 0) {
        const target = store.tickers.find((t) => t.symbol === symbol);
        if (target) {
          target.candles = liveChart.candles.map((b) => ({ ...b }));
        }
      }

      const acct = store.portfolios[market];
      const posIdx = acct.positions.findIndex((p) => p.symbol === symbol);

      if (side === "BUY") {
        acct.cash = round2(acct.cash - cashImpact);
        if (posIdx >= 0) {
          const prev = acct.positions[posIdx];
          const newQty = prev.qty + qty;
          const weightedAvg = roundN(
            (prev.qty * prev.avgPrice + orderTotalNative) / newQty,
            priceDecimals
          );
          acct.positions[posIdx] = {
            ...prev,
            qty: newQty,
            avgPrice: weightedAvg,
          };
        } else {
          acct.positions.push({
            symbol,
            market,
            qty,
            avgPrice: executionPrice,
          });
        }
      } else {
        acct.cash = round2(acct.cash + cashImpact);
        const prev = acct.positions[posIdx];
        const remaining = prev.qty - qty;
        if (remaining <= 0) {
          acct.positions.splice(posIdx, 1);
        } else {
          acct.positions[posIdx] = {
            ...prev,
            qty: remaining,
          };
        }
      }

      acct.orders.unshift({
        id: `ORD-${market}-${Date.now()}`,
        symbol,
        market,
        side,
        qty,
        price: executionPrice,
        total: orderTotalNative,
        status: "FILLED",
        executedAt: new Date().toISOString(),
      });
      if (acct.orders.length > 50) {
        acct.orders = acct.orders.slice(0, 50);
      }

      store.notifications.unshift({
        id: `NOTIF-${Date.now()}`,
        title: `Paper Order Filled: ${side} ${qty} ${symbol}`,
        detail: `Executed at ${formatPrice(
          executionPrice,
          ticker.currency,
          ticker.symbol
        )}${liveChart ? " (Live Price)" : ""}`,
        type: "trade",
        createdAt: new Date().toISOString(),
        read: false,
      });
      if (store.notifications.length > 20) {
        store.notifications = store.notifications.slice(0, 20);
      }
    });

    const baseCurrency: BaseCurrencyCode = isValidBaseCurrency(body.baseCurrency)
      ? body.baseCurrency
      : updated.settings.baseCurrency;

    return NextResponse.json({
      ok: true,
      executionPrice,
      priceSource: liveChart ? "LIVE_API" : "SIMULATED",
      portfolio: buildPortfolioSnapshot(updated, market, fxRes.ratesToUsd),
      baseCurrency,
      fxSource: fxRes.source,
      globalSummary: buildGlobalNetWorthSummary(
        updated,
        baseCurrency,
        fxRes.ratesToUsd
      ),
      notifications: updated.notifications,
    });
  } catch {
    return NextResponse.json(
      { error: "Failed to execute virtual order." },
      { status: 500 }
    );
  }
}
