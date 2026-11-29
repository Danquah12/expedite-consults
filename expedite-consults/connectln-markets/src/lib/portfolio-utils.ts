import type {
  BaseCurrencyCode,
  ConnectLnStore,
  CurrencyCode,
  EnrichedPosition,
  GlobalNetWorthSummary,
  MarketNetWorthBreakdown,
  MarketType,
} from "./types";
import {
  convertCurrency,
  FX_RATES_TO_USD,
  MARKET_CONFIGS,
  MARKET_LIST,
} from "./world-markets";

function round2(n: number): number {
  return Math.round(n * 100) / 100;
}

export function buildPortfolioSnapshot(
  store: ConnectLnStore,
  market: MarketType,
  ratesToUsd: Record<CurrencyCode, number> = FX_RATES_TO_USD
) {
  const account = store.portfolios[market];
  const deskCurrency: CurrencyCode = MARKET_CONFIGS[market].defaultCurrency;

  const positions: EnrichedPosition[] = account.positions.map((pos) => {
    const ticker = store.tickers.find((t) => t.symbol === pos.symbol);
    const currency: CurrencyCode = ticker?.currency ?? deskCurrency;
    const currentPrice = ticker
      ? ticker.candles[ticker.candles.length - 1].close
      : pos.avgPrice;
    const marketValue = round2(currentPrice * pos.qty);
    const costBasis = round2(pos.avgPrice * pos.qty);
    const unrealizedPnl = round2(marketValue - costBasis);
    const unrealizedPnlPct = round2(
      (unrealizedPnl / Math.max(0.01, costBasis)) * 100
    );

    return {
      ...pos,
      name: ticker?.name ?? pos.symbol,
      currency,
      currentPrice,
      marketValue,
      costBasis,
      unrealizedPnl,
      unrealizedPnlPct,
    };
  });

  const investedValue = round2(
    positions.reduce(
      (sum, p) =>
        sum + convertCurrency(p.marketValue, p.currency, deskCurrency, ratesToUsd),
      0
    )
  );
  const totalUnrealizedPnl = round2(
    positions.reduce(
      (sum, p) =>
        sum +
        convertCurrency(p.unrealizedPnl, p.currency, deskCurrency, ratesToUsd),
      0
    )
  );
  const totalEquity = round2(account.cash + investedValue);

  return {
    market,
    deskCurrency,
    cash: round2(account.cash),
    initialCash: account.initialCash,
    investedValue,
    totalEquity,
    totalUnrealizedPnl,
    positions,
    orders: account.orders,
  };
}

export function buildGlobalNetWorthSummary(
  store: ConnectLnStore,
  baseCurrency: BaseCurrencyCode = "USD",
  ratesToUsd: Record<CurrencyCode, number> = FX_RATES_TO_USD
): GlobalNetWorthSummary {
  const byMarket: MarketNetWorthBreakdown[] = MARKET_LIST.map((m) => {
    const cfg = MARKET_CONFIGS[m];
    const snap = buildPortfolioSnapshot(store, m, ratesToUsd);
    const cashInBase = round2(
      convertCurrency(snap.cash, cfg.defaultCurrency, baseCurrency, ratesToUsd)
    );
    const investedInBase = round2(
      snap.positions.reduce(
        (sum, p) =>
          sum + convertCurrency(p.marketValue, p.currency, baseCurrency, ratesToUsd),
        0
      )
    );
    const unrealizedPnlInBase = round2(
      snap.positions.reduce(
        (sum, p) =>
          sum +
          convertCurrency(p.unrealizedPnl, p.currency, baseCurrency, ratesToUsd),
        0
      )
    );
    const equityInBase = round2(cashInBase + investedInBase);

    return {
      market: m,
      label: cfg.label,
      flag: cfg.flag,
      deskCurrency: cfg.defaultCurrency,
      cashInBase,
      investedInBase,
      equityInBase,
      unrealizedPnlInBase,
      positionsCount: snap.positions.length,
    };
  });

  const totalCash = round2(
    byMarket.reduce((sum, item) => sum + item.cashInBase, 0)
  );
  const totalInvested = round2(
    byMarket.reduce((sum, item) => sum + item.investedInBase, 0)
  );
  const totalEquity = round2(totalCash + totalInvested);
  const totalUnrealizedPnl = round2(
    byMarket.reduce((sum, item) => sum + item.unrealizedPnlInBase, 0)
  );

  return {
    baseCurrency,
    totalEquity,
    totalCash,
    totalInvested,
    totalUnrealizedPnl,
    byMarket,
  };
}
