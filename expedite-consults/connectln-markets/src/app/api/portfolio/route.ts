import { NextResponse } from "next/server";
import {
  fetchLiveFxRates,
  hydrateStoreWithLiveData,
} from "@/lib/live-market-feed";
import {
  buildGlobalNetWorthSummary,
  buildPortfolioSnapshot,
} from "@/lib/portfolio-utils";
import { readStore } from "@/lib/storage";
import type { BaseCurrencyCode, MarketType } from "@/lib/types";
import { isValidBaseCurrency, isValidMarket } from "@/lib/world-markets";

export async function GET(request: Request) {
  const { searchParams } = new URL(request.url);
  const store = readStore();
  const marketParam = searchParams.get("market");
  const market: MarketType = isValidMarket(marketParam)
    ? marketParam
    : store.settings.defaultMarket;

  const baseParam = searchParams.get("baseCurrency");
  const baseCurrency: BaseCurrencyCode = isValidBaseCurrency(baseParam)
    ? baseParam
    : store.settings.baseCurrency;

  const [fxRes, liveRes] = await Promise.all([
    fetchLiveFxRates(),
    hydrateStoreWithLiveData(store, {
      market,
      timeframe: "15m",
      includeAllMarkets: true,
    }),
  ]);

  return NextResponse.json({
    ...buildPortfolioSnapshot(store, market, fxRes.ratesToUsd),
    baseCurrency,
    fxSource: fxRes.source,
    fxUpdatedAt: fxRes.updatedAt,
    priceSource: liveRes.dataSource,
    globalSummary: buildGlobalNetWorthSummary(
      store,
      baseCurrency,
      fxRes.ratesToUsd
    ),
  });
}
