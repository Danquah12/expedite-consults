"use client";

import { useMemo, useState } from "react";
import {
  ArrowDownRight,
  ArrowUpRight,
  ExternalLink,
  RefreshCw,
  Search,
  Sparkles,
} from "lucide-react";
import type {
  DataSourceMode,
  MarketType,
  WatchlistSummary,
} from "@/lib/types";
import {
  formatPrice,
  MARKET_CONFIGS,
  MARKET_LIST,
} from "@/lib/world-markets";

interface ScannerTabProps {
  items: WatchlistSummary[];
  dataSource: DataSourceMode;
  providerLabel: string;
  refreshing: boolean;
  onRefreshAllLive: () => void;
  onOpenTerminal: (symbol: string, market: MarketType) => void;
}

export function ScannerTab({
  items,
  dataSource,
  providerLabel,
  refreshing,
  onRefreshAllLive,
  onOpenTerminal,
}: ScannerTabProps) {
  const [marketFilter, setMarketFilter] = useState<"ALL" | MarketType>("ALL");
  const [directionFilter, setDirectionFilter] = useState<"ALL" | "UP" | "DOWN">(
    "ALL"
  );
  const [query, setQuery] = useState("");

  const filtered = useMemo(() => {
    return items.filter((item) => {
      if (marketFilter !== "ALL" && item.market !== marketFilter) return false;
      if (
        directionFilter !== "ALL" &&
        item.forecast.direction !== directionFilter
      ) {
        return false;
      }
      if (query.trim()) {
        const q = query.trim().toLowerCase();
        return (
          item.symbol.toLowerCase().includes(q) ||
          item.name.toLowerCase().includes(q) ||
          item.sector.toLowerCase().includes(q) ||
          item.exchange.toLowerCase().includes(q) ||
          item.currency.toLowerCase().includes(q)
        );
      }
      return true;
    });
  }, [items, marketFilter, directionFilter, query]);

  const bullCount = items.filter((i) => i.forecast.direction === "UP").length;
  const avgConfidence =
    items.length > 0
      ? items.reduce((s, i) => s + i.forecast.confidence, 0) / items.length
      : 0;

  return (
    <div className="space-y-5">
      {/* Top Scanner Summary Cards */}
      <div className="grid grid-cols-1 gap-4 sm:grid-cols-3">
        <div className="rounded-xl border border-[#1E2E52] bg-[#111B33] p-4">
          <p className="text-[11px] font-semibold tracking-wider text-slate-400 uppercase">
            Scanned Instruments
          </p>
          <p className="font-mono-num mt-1.5 text-2xl font-bold text-white">
            {items.length}{" "}
            <span className="text-xs font-medium text-slate-400">
              (6 World Desks)
            </span>
          </p>
        </div>
        <div className="rounded-xl border border-[#1E2E52] bg-[#111B33] p-4">
          <p className="text-[11px] font-semibold tracking-wider text-slate-400 uppercase">
            Bullish AI Signals
          </p>
          <p className="font-mono-num mt-1.5 text-2xl font-bold text-[#10B981]">
            {bullCount}{" "}
            <span className="text-xs font-medium text-slate-400">
              / {items.length} UP
            </span>
          </p>
        </div>
        <div className="rounded-xl border border-[#1E2E52] bg-[#111B33] p-4">
          <p className="text-[11px] font-semibold tracking-wider text-slate-400 uppercase">
            Mean Model Confidence
          </p>
          <p className="font-mono-num mt-1.5 text-2xl font-bold text-[#38BDF8]">
            {avgConfidence.toFixed(1)}%
          </p>
        </div>
      </div>

      {/* Filter Bar */}
      <div className="flex flex-wrap items-center justify-between gap-3 rounded-xl border border-[#1E2E52] bg-[#111B33] p-4">
        <div className="flex flex-wrap items-center gap-2">
          <div className="flex flex-wrap items-center rounded-lg border border-[#1E2E52] bg-[#090E1A] p-0.5 text-xs">
            <button
              type="button"
              onClick={() => setMarketFilter("ALL")}
              className={`cursor-pointer rounded-md px-2.5 py-1.5 font-semibold transition ${
                marketFilter === "ALL"
                  ? "bg-[#29A8DF] text-white"
                  : "text-slate-400 hover:text-white"
              }`}
            >
              ALL
            </button>
            {MARKET_LIST.map((m) => {
              const cfg = MARKET_CONFIGS[m];
              return (
                <button
                  key={m}
                  type="button"
                  onClick={() => setMarketFilter(m)}
                  className={`cursor-pointer rounded-md px-2.5 py-1.5 font-semibold transition ${
                    marketFilter === m
                      ? "bg-[#29A8DF] text-white"
                      : "text-slate-400 hover:text-white"
                  }`}
                >
                  {cfg.flag} {cfg.shortLabel}
                </button>
              );
            })}
          </div>

          <div className="flex items-center rounded-lg border border-[#1E2E52] bg-[#090E1A] p-0.5 text-xs">
            {(["ALL", "UP", "DOWN"] as const).map((d) => (
              <button
                key={d}
                type="button"
                onClick={() => setDirectionFilter(d)}
                className={`cursor-pointer rounded-md px-3 py-1.5 font-semibold transition ${
                  directionFilter === d
                    ? "bg-[#15213D] text-[#38BDF8]"
                    : "text-slate-400 hover:text-white"
                }`}
              >
                {d === "ALL"
                  ? "All Signals"
                  : d === "UP"
                    ? "Bullish UP"
                    : "Bearish DOWN"}
              </button>
            ))}
          </div>
        </div>

        <div className="relative min-w-[240px] flex-1 sm:max-w-xs">
          <Search className="pointer-events-none absolute top-1/2 left-3 h-4 w-4 -translate-y-1/2 text-slate-400" />
          <input
            type="text"
            value={query}
            onChange={(e) => setQuery(e.target.value)}
            placeholder="Filter ticker, company, exchange..."
            className="w-full rounded-lg border border-[#1E2E52] bg-[#090E1A] py-2 pr-3 pl-9 text-xs text-slate-100 placeholder:text-slate-500 focus:border-[#38BDF8] focus:outline-none"
          />
        </div>
      </div>

      {/* Multi-Ticker Quantitative Table */}
      <div className="overflow-hidden rounded-xl border border-[#1E2E52] bg-[#111B33]">
        <div className="flex flex-wrap items-center justify-between gap-3 border-b border-[#1E2E52] px-5 py-3.5">
          <div className="flex flex-wrap items-center gap-2">
            <Sparkles className="h-4 w-4 text-[#38BDF8]" />
            <h2 className="text-sm font-semibold text-white">
              Multi-Exchange World Markets Quantitative AI Scanner
            </h2>
            <span
              className={`rounded border px-2 py-0.5 text-[10px] font-bold uppercase ${
                dataSource === "LIVE_API"
                  ? "border-[#10B981]/40 bg-[#10B981]/10 text-[#10B981]"
                  : "border-purple-400/30 bg-purple-500/10 text-purple-300"
              }`}
            >
              {dataSource === "LIVE_API" ? `LIVE • ${providerLabel}` : "QUANT SIM"}
            </span>
          </div>
          <div className="flex items-center gap-3">
            <span className="text-xs text-slate-400">
              Showing {filtered.length} tickers
            </span>
            <button
              type="button"
              onClick={onRefreshAllLive}
              disabled={refreshing}
              className="inline-flex cursor-pointer items-center gap-1.5 rounded-lg border border-[#38BDF8]/40 bg-[#38BDF8]/10 px-3 py-1.5 text-[11px] font-semibold text-[#38BDF8] transition hover:bg-[#29A8DF] hover:text-white disabled:opacity-60"
            >
              <RefreshCw
                className={`h-3.5 w-3.5 ${refreshing ? "animate-spin" : ""}`}
              />
              {refreshing ? "Refreshing..." : "Refresh All 35 Live Quotes"}
            </button>
          </div>
        </div>

        <div className="overflow-x-auto">
          <table className="w-full text-left text-xs">
            <thead>
              <tr className="border-b border-[#1E2E52] bg-[#0D1526] text-[11px] font-semibold tracking-wider text-slate-400 uppercase">
                <th className="px-4 py-3">Symbol</th>
                <th className="px-4 py-3">Desk / Exchange</th>
                <th className="px-4 py-3 text-right">Last Price</th>
                <th className="px-4 py-3 text-right">RSI (14)</th>
                <th className="px-4 py-3">EMA Trend</th>
                <th className="px-4 py-3">AI Direction</th>
                <th className="px-4 py-3 text-right">Model Conf.</th>
                <th className="px-4 py-3 text-right">Target Upside</th>
                <th className="px-4 py-3 text-right">Action</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-[#1E2E52]/60">
              {filtered.map((item) => {
                const isUp = item.forecast.direction === "UP";
                const isPosChange = item.change >= 0;
                const cfg = MARKET_CONFIGS[item.market];
                return (
                  <tr
                    key={`${item.market}-${item.symbol}`}
                    className="transition hover:bg-[#15213D]/60"
                  >
                    <td className="px-4 py-3">
                      <div className="flex items-center gap-1.5 font-semibold text-white">
                        <span>{item.symbol}</span>
                        <span className="rounded bg-[#090E1A] px-1.5 py-0.5 text-[9px] font-bold text-[#38BDF8]">
                          {item.currency}
                        </span>
                      </div>
                      <div className="text-[11px] text-slate-400">
                        {item.name}
                      </div>
                    </td>
                    <td className="px-4 py-3">
                      <span className="rounded border border-[#1E2E52] bg-[#090E1A] px-2 py-0.5 text-[10px] font-semibold text-slate-300">
                        {cfg.flag} {item.market} •{" "}
                        {item.exchange.replace(" - EQ", "")}
                      </span>
                    </td>
                    <td className="font-mono-num px-4 py-3 text-right">
                      <div className="font-semibold text-white">
                        {formatPrice(item.price, item.currency, item.symbol)}
                      </div>
                      <div
                        className={`text-[11px] ${
                          isPosChange ? "text-[#10B981]" : "text-[#EF4444]"
                        }`}
                      >
                        {isPosChange ? "+" : ""}
                        {item.changePct.toFixed(2)}%
                      </div>
                    </td>
                    <td className="font-mono-num px-4 py-3 text-right">
                      <span
                        className={`font-semibold ${
                          item.rsi14 <= 32
                            ? "text-[#10B981]"
                            : item.rsi14 >= 68
                              ? "text-[#EF4444]"
                              : "text-[#A855F7]"
                        }`}
                      >
                        {item.rsi14.toFixed(1)}
                      </span>
                    </td>
                    <td className="px-4 py-3">
                      <span
                        className={`inline-flex rounded px-2 py-0.5 text-[10px] font-semibold ${
                          item.forecast.emaTrend === "BULLISH"
                            ? "bg-[#10B981]/15 text-[#10B981]"
                            : item.forecast.emaTrend === "BEARISH"
                              ? "bg-[#EF4444]/15 text-[#EF4444]"
                              : "bg-slate-700/40 text-slate-300"
                        }`}
                      >
                        {item.forecast.emaTrend}
                      </span>
                    </td>
                    <td className="px-4 py-3">
                      <span
                        className={`inline-flex items-center gap-1 rounded-md px-2 py-0.5 font-semibold ${
                          isUp
                            ? "bg-[#10B981]/15 text-[#10B981]"
                            : "bg-[#EF4444]/15 text-[#EF4444]"
                        }`}
                      >
                        {isUp ? (
                          <ArrowUpRight className="h-3.5 w-3.5" />
                        ) : (
                          <ArrowDownRight className="h-3.5 w-3.5" />
                        )}
                        {item.forecast.direction}
                      </span>
                    </td>
                    <td className="font-mono-num px-4 py-3 text-right font-semibold text-white">
                      {item.forecast.confidence.toFixed(1)}%
                    </td>
                    <td
                      className={`font-mono-num px-4 py-3 text-right font-semibold ${
                        item.forecast.upsidePct >= 0
                          ? "text-[#10B981]"
                          : "text-[#EF4444]"
                      }`}
                    >
                      {item.forecast.upsidePct >= 0 ? "+" : ""}
                      {item.forecast.upsidePct.toFixed(2)}%
                    </td>
                    <td className="px-4 py-3 text-right">
                      <button
                        type="button"
                        onClick={() => onOpenTerminal(item.symbol, item.market)}
                        className="inline-flex cursor-pointer items-center gap-1.5 rounded-lg border border-[#38BDF8]/40 bg-[#38BDF8]/10 px-3 py-1.5 text-[11px] font-semibold text-[#38BDF8] transition hover:bg-[#29A8DF] hover:text-white"
                      >
                        Open Terminal
                        <ExternalLink className="h-3 w-3" />
                      </button>
                    </td>
                  </tr>
                );
              })}
            </tbody>
          </table>
        </div>
      </div>
    </div>
  );
}
