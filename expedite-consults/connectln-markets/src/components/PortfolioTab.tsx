"use client";

import { useEffect, useState, type FormEvent } from "react";
import {
  Briefcase,
  CheckCircle2,
  Globe2,
  Loader2,
  TrendingDown,
  TrendingUp,
  Wallet,
} from "lucide-react";
import type {
  BaseCurrencyCode,
  CurrencyCode,
  EnrichedPosition,
  GlobalNetWorthSummary,
  MarketType,
  PortfolioOrder,
  WatchlistSummary,
} from "@/lib/types";
import {
  BASE_CURRENCIES,
  formatPrice,
  MARKET_CONFIGS,
} from "@/lib/world-markets";

export interface PortfolioData {
  market: MarketType;
  deskCurrency?: CurrencyCode;
  cash: number;
  initialCash: number;
  investedValue: number;
  totalEquity: number;
  totalUnrealizedPnl: number;
  positions: EnrichedPosition[];
  orders: PortfolioOrder[];
  baseCurrency?: BaseCurrencyCode;
  globalSummary?: GlobalNetWorthSummary;
}

interface PortfolioTabProps {
  market: MarketType;
  portfolio: PortfolioData | null;
  globalSummary: GlobalNetWorthSummary | null;
  baseCurrency: BaseCurrencyCode;
  priceSource: "LIVE_API" | "SIMULATED";
  fxSource: "LIVE_API" | "FALLBACK";
  onBaseCurrencyChange: (nextBase: BaseCurrencyCode) => void;
  watchlist: WatchlistSummary[];
  allTickers: WatchlistSummary[];
  onTradeComplete: (
    updated: PortfolioData,
    updatedGlobal?: GlobalNetWorthSummary
  ) => void;
}

export function PortfolioTab({
  market,
  portfolio,
  globalSummary,
  baseCurrency,
  priceSource,
  fxSource,
  onBaseCurrencyChange,
  watchlist,
  allTickers,
  onTradeComplete,
}: PortfolioTabProps) {
  const [selectedSymbol, setSelectedSymbol] = useState(
    watchlist[0]?.symbol ?? "AAPL"
  );
  const [side, setSide] = useState<"BUY" | "SELL">("BUY");
  const [qty, setQty] = useState("10");
  const [submitting, setSubmitting] = useState(false);
  const [feedback, setFeedback] = useState<{
    type: "ok" | "err";
    text: string;
  } | null>(null);

  useEffect(() => {
    if (watchlist.length > 0 && !watchlist.some((w) => w.symbol === selectedSymbol)) {
      setSelectedSymbol(watchlist[0].symbol);
    }
  }, [market, watchlist, selectedSymbol]);

  const activeTicker =
    watchlist.find((w) => w.symbol === selectedSymbol) ?? watchlist[0];
  const effectiveSymbol = activeTicker?.symbol ?? selectedSymbol;
  const tickerCurrency: CurrencyCode =
    activeTicker?.currency ?? MARKET_CONFIGS[market].defaultCurrency;
  const estPrice = activeTicker?.price ?? 0;
  const estTotal = Math.max(0, Number(qty) || 0) * estPrice;

  const deskCurrency: CurrencyCode =
    portfolio?.deskCurrency ?? MARKET_CONFIGS[market].defaultCurrency;
  const deskConfig = MARKET_CONFIGS[market];

  const currencyBySymbol = new Map(
    allTickers.map((t) => [t.symbol, t.currency])
  );

  async function handleOrderSubmit(e: FormEvent) {
    e.preventDefault();
    setFeedback(null);
    setSubmitting(true);
    try {
      const res = await fetch("/api/portfolio/trade", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          market,
          symbol: effectiveSymbol,
          side,
          qty: Number(qty),
          baseCurrency,
        }),
      });
      const data = (await res.json()) as {
        ok?: boolean;
        error?: string;
        executionPrice?: number;
        portfolio?: PortfolioData;
        globalSummary?: GlobalNetWorthSummary;
      };
      if (!res.ok || !data.ok || !data.portfolio) {
        setFeedback({
          type: "err",
          text: data.error ?? "Order execution rejected.",
        });
      } else {
        const filledPrice = data.executionPrice ?? estPrice;
        onTradeComplete(data.portfolio, data.globalSummary);
        setFeedback({
          type: "ok",
          text: `${side} ${qty} ${effectiveSymbol} filled at ${formatPrice(
            filledPrice,
            tickerCurrency,
            effectiveSymbol
          )}`,
        });
      }
    } catch {
      setFeedback({ type: "err", text: "Network error submitting order." });
    } finally {
      setSubmitting(false);
    }
  }

  const cash = portfolio?.cash ?? 0;
  const totalEquity = portfolio?.totalEquity ?? 0;
  const unrealized = portfolio?.totalUnrealizedPnl ?? 0;

  return (
    <div className="space-y-5">
      {/* Global Multi-Currency Net Worth Banner */}
      {globalSummary && (
        <div className="rounded-xl border border-[#38BDF8]/30 bg-gradient-to-r from-[#111B33] via-[#15213D] to-[#111B33] p-5">
          <div className="flex flex-wrap items-center justify-between gap-4 border-b border-[#1E2E52] pb-4">
            <div className="flex items-center gap-3">
              <div className="flex h-10 w-10 items-center justify-center rounded-xl border border-[#38BDF8]/30 bg-[#29A8DF]/15 text-[#38BDF8]">
                <Globe2 className="h-5 w-5" />
              </div>
              <div>
                <div className="flex flex-wrap items-center gap-2">
                  <h2 className="text-sm font-bold text-white">
                    Global Multi-Currency Net Worth (All 6 World Desks)
                  </h2>
                  <span className="rounded border border-[#10B981]/40 bg-[#10B981]/10 px-2 py-0.5 text-[10px] font-bold text-[#10B981]">
                    Paper Account •{" "}
                    {priceSource === "LIVE_API" ? "Live Exchange Prices" : "Sim Prices"}{" "}
                    &amp; {fxSource === "LIVE_API" ? "Live FX Rates" : "Static FX"}
                  </span>
                </div>
                <p className="text-xs text-slate-400">
                  Unified real-time FX-converted valuation across US, EU, UK,
                  APAC, FX &amp; Crypto
                </p>
              </div>
            </div>

            {/* Base Currency Toggle */}
            <div className="flex items-center gap-2">
              <span className="text-[11px] font-semibold tracking-wider text-slate-400 uppercase">
                Base Currency
              </span>
              <div className="flex items-center rounded-lg border border-[#1E2E52] bg-[#090E1A] p-0.5 text-xs">
                {BASE_CURRENCIES.map((cur) => (
                  <button
                    key={cur}
                    type="button"
                    onClick={() => onBaseCurrencyChange(cur)}
                    className={`cursor-pointer rounded-md px-2.5 py-1 font-bold transition ${
                      baseCurrency === cur
                        ? "bg-[#29A8DF] text-white"
                        : "text-slate-400 hover:text-white"
                    }`}
                  >
                    {cur}
                  </button>
                ))}
              </div>
            </div>
          </div>

          {/* Unified Net Worth Metrics */}
          <div className="mt-4 grid grid-cols-2 gap-4 lg:grid-cols-4">
            <div>
              <div className="text-[10px] font-semibold tracking-wider text-slate-400 uppercase">
                Consolidated Net Worth
              </div>
              <div className="font-mono-num mt-1 text-2xl font-extrabold text-white">
                {formatPrice(globalSummary.totalEquity, globalSummary.baseCurrency)}
              </div>
            </div>
            <div>
              <div className="text-[10px] font-semibold tracking-wider text-slate-400 uppercase">
                Global Cash Liquidity
              </div>
              <div className="font-mono-num mt-1 text-lg font-bold text-slate-200">
                {formatPrice(globalSummary.totalCash, globalSummary.baseCurrency)}
              </div>
            </div>
            <div>
              <div className="text-[10px] font-semibold tracking-wider text-slate-400 uppercase">
                Global Invested Exposure
              </div>
              <div className="font-mono-num mt-1 text-lg font-bold text-[#38BDF8]">
                {formatPrice(
                  globalSummary.totalInvested,
                  globalSummary.baseCurrency
                )}
              </div>
            </div>
            <div>
              <div className="text-[10px] font-semibold tracking-wider text-slate-400 uppercase">
                Total Unrealized P&amp;L
              </div>
              <div
                className={`font-mono-num mt-1 text-lg font-bold ${
                  globalSummary.totalUnrealizedPnl >= 0
                    ? "text-[#10B981]"
                    : "text-[#EF4444]"
                }`}
              >
                {globalSummary.totalUnrealizedPnl >= 0 ? "+" : ""}
                {formatPrice(
                  globalSummary.totalUnrealizedPnl,
                  globalSummary.baseCurrency
                )}
              </div>
            </div>
          </div>

          {/* 6-Desk Breakdown Strip */}
          <div className="mt-4 grid grid-cols-2 gap-2.5 sm:grid-cols-3 lg:grid-cols-6">
            {globalSummary.byMarket.map((desk) => {
              const isSelectedDesk = desk.market === market;
              return (
                <div
                  key={desk.market}
                  className={`rounded-lg border px-3 py-2 text-xs ${
                    isSelectedDesk
                      ? "border-[#38BDF8]/50 bg-[#090E1A]"
                      : "border-[#1E2E52] bg-[#090E1A]/70"
                  }`}
                >
                  <div className="flex items-center justify-between">
                    <span className="font-bold text-white">
                      {desk.flag} {desk.market}
                    </span>
                    <span className="text-[10px] font-semibold text-slate-400">
                      {desk.deskCurrency}
                    </span>
                  </div>
                  <div className="font-mono-num mt-1 font-semibold text-[#38BDF8]">
                    {formatPrice(desk.equityInBase, globalSummary.baseCurrency)}
                  </div>
                  <div className="text-[10px] text-slate-400">
                    {desk.positionsCount} open pos
                  </div>
                </div>
              );
            })}
          </div>
        </div>
      )}

      {/* Active Desk KPI Row */}
      <div className="grid grid-cols-1 gap-4 sm:grid-cols-4">
        <div className="rounded-xl border border-[#1E2E52] bg-[#111B33] p-4">
          <div className="flex items-center justify-between text-[11px] font-semibold tracking-wider text-slate-400 uppercase">
            <span>
              {deskConfig.flag} {market} Desk Equity ({deskCurrency})
            </span>
            <Briefcase className="h-4 w-4 text-[#38BDF8]" />
          </div>
          <p className="font-mono-num mt-2 text-xl font-bold text-white">
            {formatPrice(totalEquity, deskCurrency)}
          </p>
        </div>

        <div className="rounded-xl border border-[#1E2E52] bg-[#111B33] p-4">
          <div className="flex items-center justify-between text-[11px] font-semibold tracking-wider text-slate-400 uppercase">
            <span>Available Desk Cash</span>
            <Wallet className="h-4 w-4 text-[#10B981]" />
          </div>
          <p className="font-mono-num mt-2 text-xl font-bold text-white">
            {formatPrice(cash, deskCurrency)}
          </p>
        </div>

        <div className="rounded-xl border border-[#1E2E52] bg-[#111B33] p-4">
          <div className="flex items-center justify-between text-[11px] font-semibold tracking-wider text-slate-400 uppercase">
            <span>Desk Invested Holdings</span>
            <TrendingUp className="h-4 w-4 text-[#F59E0B]" />
          </div>
          <p className="font-mono-num mt-2 text-xl font-bold text-white">
            {formatPrice(portfolio?.investedValue ?? 0, deskCurrency)}
          </p>
        </div>

        <div className="rounded-xl border border-[#1E2E52] bg-[#111B33] p-4">
          <div className="flex items-center justify-between text-[11px] font-semibold tracking-wider text-slate-400 uppercase">
            <span>Desk Unrealized P&amp;L</span>
            {unrealized >= 0 ? (
              <TrendingUp className="h-4 w-4 text-[#10B981]" />
            ) : (
              <TrendingDown className="h-4 w-4 text-[#EF4444]" />
            )}
          </div>
          <p
            className={`font-mono-num mt-2 text-xl font-bold ${
              unrealized >= 0 ? "text-[#10B981]" : "text-[#EF4444]"
            }`}
          >
            {unrealized >= 0 ? "+" : ""}
            {formatPrice(unrealized, deskCurrency)}
          </p>
        </div>
      </div>

      {/* Main Grid: Order Ticket + Open Holdings */}
      <div className="grid grid-cols-1 gap-5 lg:grid-cols-12">
        {/* Paper Trading Order Ticket */}
        <div className="rounded-xl border border-[#1E2E52] bg-[#111B33] p-5 lg:col-span-4">
          <h2 className="text-sm font-semibold text-white">
            Paper Order Ticket ({deskConfig.flag} {market} • {tickerCurrency})
          </h2>
          <p className="mt-1 text-xs text-slate-400">
            Instant simulated execution at live terminal quote.
          </p>

          <form onSubmit={handleOrderSubmit} className="mt-4 space-y-4">
            <div className="grid grid-cols-2 gap-2 rounded-lg border border-[#1E2E52] bg-[#090E1A] p-1">
              <button
                type="button"
                onClick={() => setSide("BUY")}
                className={`cursor-pointer rounded-md py-2 text-xs font-bold transition ${
                  side === "BUY"
                    ? "bg-[#10B981] text-white"
                    : "text-slate-400 hover:text-white"
                }`}
              >
                BUY
              </button>
              <button
                type="button"
                onClick={() => setSide("SELL")}
                className={`cursor-pointer rounded-md py-2 text-xs font-bold transition ${
                  side === "SELL"
                    ? "bg-[#EF4444] text-white"
                    : "text-slate-400 hover:text-white"
                }`}
              >
                SELL
              </button>
            </div>

            <div>
              <label className="mb-1.5 block text-[11px] font-semibold tracking-wider text-slate-400 uppercase">
                Instrument ({market} Desk)
              </label>
              <select
                value={effectiveSymbol}
                onChange={(e) => setSelectedSymbol(e.target.value)}
                className="w-full rounded-lg border border-[#1E2E52] bg-[#090E1A] px-3 py-2 text-xs font-semibold text-white focus:border-[#38BDF8] focus:outline-none"
              >
                {watchlist.map((w) => (
                  <option key={w.symbol} value={w.symbol}>
                    {w.symbol} ({w.currency}) —{" "}
                    {formatPrice(w.price, w.currency, w.symbol)}
                  </option>
                ))}
              </select>
            </div>

            <div>
              <label className="mb-1.5 block text-[11px] font-semibold tracking-wider text-slate-400 uppercase">
                Quantity (Units / Shares)
              </label>
              <input
                type="number"
                min={1}
                step={1}
                value={qty}
                onChange={(e) => setQty(e.target.value)}
                className="font-mono-num w-full rounded-lg border border-[#1E2E52] bg-[#090E1A] px-3 py-2 text-sm font-semibold text-white focus:border-[#38BDF8] focus:outline-none"
              />
            </div>

            <div className="space-y-1.5 rounded-lg border border-[#1E2E52] bg-[#090E1A] p-3 text-xs">
              <div className="flex justify-between text-slate-400">
                <span>Execution Price</span>
                <span className="font-mono-num text-white">
                  {formatPrice(estPrice, tickerCurrency, effectiveSymbol)}
                </span>
              </div>
              <div className="flex justify-between text-slate-400">
                <span>Estimated Order Value</span>
                <span className="font-mono-num font-semibold text-[#38BDF8]">
                  {formatPrice(estTotal, tickerCurrency)}
                </span>
              </div>
            </div>

            {feedback && (
              <div
                className={`flex items-center gap-2 rounded-lg border px-3 py-2 text-xs ${
                  feedback.type === "ok"
                    ? "border-[#10B981]/40 bg-[#10B981]/10 text-[#6EE7B7]"
                    : "border-[#EF4444]/40 bg-[#EF4444]/10 text-[#FCA5A5]"
                }`}
              >
                {feedback.type === "ok" && (
                  <CheckCircle2 className="h-4 w-4 shrink-0" />
                )}
                <span>{feedback.text}</span>
              </div>
            )}

            <button
              type="submit"
              disabled={submitting}
              className={`flex w-full cursor-pointer items-center justify-center gap-2 rounded-lg py-2.5 text-xs font-bold text-white transition disabled:opacity-60 ${
                side === "BUY"
                  ? "bg-[#10B981] hover:bg-[#059669]"
                  : "bg-[#EF4444] hover:bg-[#DC2626]"
              }`}
            >
              {submitting && <Loader2 className="h-4 w-4 animate-spin" />}
              Place Paper {side} Order
            </button>
          </form>
        </div>

        {/* Open Holdings & Orders Ledger */}
        <div className="space-y-5 lg:col-span-8">
          <div className="overflow-hidden rounded-xl border border-[#1E2E52] bg-[#111B33]">
            <div className="flex items-center justify-between border-b border-[#1E2E52] px-5 py-3.5">
              <h3 className="text-sm font-semibold text-white">
                {market} Desk Holdings ({portfolio?.positions.length ?? 0})
              </h3>
              <span className="text-xs text-slate-400">
                Native Currency Mark-to-Market
              </span>
            </div>

            <div className="overflow-x-auto">
              <table className="w-full text-left text-xs">
                <thead>
                  <tr className="border-b border-[#1E2E52] bg-[#0D1526] text-[11px] font-semibold tracking-wider text-slate-400 uppercase">
                    <th className="px-4 py-3">Symbol</th>
                    <th className="px-4 py-3 text-right">Qty</th>
                    <th className="px-4 py-3 text-right">Avg Cost</th>
                    <th className="px-4 py-3 text-right">Live Price</th>
                    <th className="px-4 py-3 text-right">Market Value</th>
                    <th className="px-4 py-3 text-right">Unrealized P&amp;L</th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-[#1E2E52]/60">
                  {(!portfolio || portfolio.positions.length === 0) && (
                    <tr>
                      <td
                        colSpan={6}
                        className="px-4 py-8 text-center text-slate-400"
                      >
                        No open positions in {market} desk. Place a paper BUY
                        order to open a position.
                      </td>
                    </tr>
                  )}
                  {portfolio?.positions.map((pos) => {
                    const isGain = pos.unrealizedPnl >= 0;
                    const posCur = pos.currency ?? deskCurrency;
                    return (
                      <tr
                        key={pos.symbol}
                        onClick={() => setSelectedSymbol(pos.symbol)}
                        className="cursor-pointer transition hover:bg-[#15213D]/60"
                      >
                        <td className="px-4 py-3">
                          <div className="flex items-center gap-1.5 font-semibold text-white">
                            <span>{pos.symbol}</span>
                            <span className="rounded bg-[#090E1A] px-1.5 py-0.5 text-[9px] font-bold text-[#38BDF8]">
                              {posCur}
                            </span>
                          </div>
                          <div className="text-[11px] text-slate-400">
                            {pos.name}
                          </div>
                        </td>
                        <td className="font-mono-num px-4 py-3 text-right font-semibold text-white">
                          {pos.qty}
                        </td>
                        <td className="font-mono-num px-4 py-3 text-right text-slate-300">
                          {formatPrice(pos.avgPrice, posCur, pos.symbol)}
                        </td>
                        <td className="font-mono-num px-4 py-3 text-right font-medium text-white">
                          {formatPrice(pos.currentPrice, posCur, pos.symbol)}
                        </td>
                        <td className="font-mono-num px-4 py-3 text-right text-white">
                          {formatPrice(pos.marketValue, posCur)}
                        </td>
                        <td
                          className={`font-mono-num px-4 py-3 text-right font-semibold ${
                            isGain ? "text-[#10B981]" : "text-[#EF4444]"
                          }`}
                        >
                          {isGain ? "+" : ""}
                          {formatPrice(pos.unrealizedPnl, posCur)} (
                          {isGain ? "+" : ""}
                          {pos.unrealizedPnlPct.toFixed(2)}%)
                        </td>
                      </tr>
                    );
                  })}
                </tbody>
              </table>
            </div>
          </div>

          {/* Executed Orders Ledger */}
          <div className="overflow-hidden rounded-xl border border-[#1E2E52] bg-[#111B33]">
            <div className="flex items-center justify-between border-b border-[#1E2E52] px-5 py-3.5">
              <h3 className="text-sm font-semibold text-white">
                Executed Orders Ledger ({market})
              </h3>
              <span className="text-xs text-slate-400">
                Recent {portfolio?.orders.length ?? 0} fills
              </span>
            </div>
            <div className="max-h-[260px] overflow-y-auto">
              <table className="w-full text-left text-xs">
                <thead>
                  <tr className="border-b border-[#1E2E52] bg-[#0D1526] text-[11px] font-semibold tracking-wider text-slate-400 uppercase">
                    <th className="px-4 py-2.5">Order ID</th>
                    <th className="px-4 py-2.5">Symbol</th>
                    <th className="px-4 py-2.5">Side</th>
                    <th className="px-4 py-2.5 text-right">Qty</th>
                    <th className="px-4 py-2.5 text-right">Fill Price</th>
                    <th className="px-4 py-2.5 text-right">Total</th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-[#1E2E52]/60">
                  {portfolio?.orders.map((ord) => {
                    const ordCur =
                      currencyBySymbol.get(ord.symbol) ?? deskCurrency;
                    return (
                      <tr key={ord.id} className="hover:bg-[#15213D]/40">
                        <td className="font-mono-num px-4 py-2.5 text-[11px] text-slate-400">
                          {ord.id}
                        </td>
                        <td className="px-4 py-2.5 font-semibold text-white">
                          {ord.symbol}
                        </td>
                        <td className="px-4 py-2.5">
                          <span
                            className={`rounded px-2 py-0.5 text-[10px] font-bold ${
                              ord.side === "BUY"
                                ? "bg-[#10B981]/15 text-[#10B981]"
                                : "bg-[#EF4444]/15 text-[#EF4444]"
                            }`}
                          >
                            {ord.side}
                          </span>
                        </td>
                        <td className="font-mono-num px-4 py-2.5 text-right text-slate-200">
                          {ord.qty}
                        </td>
                        <td className="font-mono-num px-4 py-2.5 text-right text-slate-200">
                          {formatPrice(ord.price, ordCur, ord.symbol)}
                        </td>
                        <td className="font-mono-num px-4 py-2.5 text-right font-semibold text-white">
                          {formatPrice(ord.total, ordCur)}
                        </td>
                      </tr>
                    );
                  })}
                </tbody>
              </table>
            </div>
          </div>
        </div>
      </div>
    </div>
  );
}
