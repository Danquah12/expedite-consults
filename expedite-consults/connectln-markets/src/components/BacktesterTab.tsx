"use client";

import { useEffect, useState } from "react";
import { Cpu, Loader2, Play } from "lucide-react";
import type {
  BacktestResult,
  BacktestStrategy,
  CurrencyCode,
  DataSourceMode,
  MarketType,
  WatchlistSummary,
} from "@/lib/types";
import { formatPrice, MARKET_CONFIGS } from "@/lib/world-markets";
import { EquityCurveChart } from "./EquityCurveChart";

interface BacktesterTabProps {
  market: MarketType;
  activeSymbol: string;
  allTickers: WatchlistSummary[];
}

const STRATEGIES: BacktestStrategy[] = [
  "ConnectLn AI Ensemble",
  "EMA 20/50 Crossover",
  "RSI Mean Reversion",
  "Bollinger Breakout",
];

export function BacktesterTab({
  market,
  activeSymbol,
  allTickers,
}: BacktesterTabProps) {
  const [symbol, setSymbol] = useState(activeSymbol);
  const [strategy, setStrategy] = useState<BacktestStrategy>(
    "ConnectLn AI Ensemble"
  );
  const [initialCapital, setInitialCapital] = useState("100000");
  const [lookback, setLookback] = useState("60");
  const [running, setRunning] = useState(false);
  const [result, setResult] = useState<BacktestResult | null>(null);
  const [backtestSource, setBacktestSource] = useState<DataSourceMode>("LIVE_API");
  const [backtestProviderLabel, setBacktestProviderLabel] = useState(
    "Yahoo Finance 6M Daily"
  );

  async function executeBacktest(targetSym?: string) {
    setRunning(true);
    try {
      const res = await fetch("/api/backtest", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          symbol: targetSym ?? symbol,
          strategy,
          initialCapital: Number(initialCapital) || 100000,
          lookback: Number(lookback) || 60,
        }),
      });
      const data = (await res.json()) as {
        ok?: boolean;
        dataSource?: DataSourceMode;
        providerLabel?: string;
        result?: BacktestResult;
      };
      if (data.ok && data.result) {
        setResult(data.result);
        if (data.dataSource) setBacktestSource(data.dataSource);
        if (data.providerLabel) setBacktestProviderLabel(data.providerLabel);
      }
    } finally {
      setRunning(false);
    }
  }

  useEffect(() => {
    setSymbol(activeSymbol);
    void executeBacktest(activeSymbol);
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [activeSymbol]);

  const resultMarket: MarketType = result?.market ?? market;
  const resultCurrency: CurrencyCode =
    result?.currency ?? MARKET_CONFIGS[resultMarket].defaultCurrency;

  return (
    <div className="space-y-5">
      {/* Configuration Controls */}
      <div className="rounded-xl border border-[#1E2E52] bg-[#111B33] p-5">
        <div className="mb-4 flex flex-wrap items-center justify-between gap-2">
          <div className="flex items-center gap-2">
            <Cpu className="h-4 w-4 text-[#38BDF8]" />
            <h2 className="text-sm font-semibold text-white">
              World Markets Quantitative Strategy Backtester
            </h2>
          </div>
          <span
            className={`rounded border px-2.5 py-0.5 text-[10px] font-bold uppercase ${
              backtestSource === "LIVE_API"
                ? "border-[#10B981]/40 bg-[#10B981]/10 text-[#10B981]"
                : "border-purple-400/30 bg-purple-500/10 text-purple-300"
            }`}
          >
            {backtestSource === "LIVE_API"
              ? `Real Historical Exchange Data (${backtestProviderLabel})`
              : "Simulated Candles"}
          </span>
        </div>

        <div className="grid grid-cols-1 gap-4 sm:grid-cols-2 lg:grid-cols-5">
          <div>
            <label className="mb-1.5 block text-[11px] font-semibold tracking-wider text-slate-400 uppercase">
              Instrument (All 6 Desks)
            </label>
            <select
              value={symbol}
              onChange={(e) => setSymbol(e.target.value)}
              className="w-full rounded-lg border border-[#1E2E52] bg-[#090E1A] px-3 py-2 text-xs font-semibold text-white focus:border-[#38BDF8] focus:outline-none"
            >
              {allTickers.map((t) => (
                <option key={`${t.market}-${t.symbol}`} value={t.symbol}>
                  {t.symbol} ({t.market} • {t.currency})
                </option>
              ))}
            </select>
          </div>

          <div>
            <label className="mb-1.5 block text-[11px] font-semibold tracking-wider text-slate-400 uppercase">
              Strategy Model
            </label>
            <select
              value={strategy}
              onChange={(e) => setStrategy(e.target.value as BacktestStrategy)}
              className="w-full rounded-lg border border-[#1E2E52] bg-[#090E1A] px-3 py-2 text-xs font-semibold text-white focus:border-[#38BDF8] focus:outline-none"
            >
              {STRATEGIES.map((st) => (
                <option key={st} value={st}>
                  {st}
                </option>
              ))}
            </select>
          </div>

          <div>
            <label className="mb-1.5 block text-[11px] font-semibold tracking-wider text-slate-400 uppercase">
              Initial Capital
            </label>
            <input
              type="number"
              min={1000}
              step={1000}
              value={initialCapital}
              onChange={(e) => setInitialCapital(e.target.value)}
              className="font-mono-num w-full rounded-lg border border-[#1E2E52] bg-[#090E1A] px-3 py-2 text-xs font-semibold text-white focus:border-[#38BDF8] focus:outline-none"
            />
          </div>

          <div>
            <label className="mb-1.5 block text-[11px] font-semibold tracking-wider text-slate-400 uppercase">
              Lookback Bars
            </label>
            <select
              value={lookback}
              onChange={(e) => setLookback(e.target.value)}
              className="w-full rounded-lg border border-[#1E2E52] bg-[#090E1A] px-3 py-2 text-xs font-semibold text-white focus:border-[#38BDF8] focus:outline-none"
            >
              <option value="30">30 Bars</option>
              <option value="45">45 Bars</option>
              <option value="60">60 Bars</option>
            </select>
          </div>

          <div className="flex items-end">
            <button
              type="button"
              onClick={() => void executeBacktest()}
              disabled={running}
              className="flex w-full cursor-pointer items-center justify-center gap-2 rounded-lg bg-[#29A8DF] px-4 py-2 text-xs font-bold text-white shadow-[0_4px_16px_rgba(41,168,223,0.3)] transition hover:bg-[#38BDF8] disabled:opacity-60"
            >
              {running ? (
                <Loader2 className="h-4 w-4 animate-spin" />
              ) : (
                <Play className="h-3.5 w-3.5" />
              )}
              Run Backtest
            </button>
          </div>
        </div>
      </div>

      {result && (
        <>
          {/* Metrics Grid */}
          <div className="grid grid-cols-2 gap-4 lg:grid-cols-5">
            <div className="rounded-xl border border-[#1E2E52] bg-[#111B33] p-4">
              <p className="text-[11px] font-semibold tracking-wider text-slate-400 uppercase">
                Total Return
              </p>
              <p
                className={`font-mono-num mt-1.5 text-xl font-bold ${
                  result.totalReturnPct >= 0
                    ? "text-[#10B981]"
                    : "text-[#EF4444]"
                }`}
              >
                {result.totalReturnPct >= 0 ? "+" : ""}
                {result.totalReturnPct.toFixed(2)}%
              </p>
            </div>

            <div className="rounded-xl border border-[#1E2E52] bg-[#111B33] p-4">
              <p className="text-[11px] font-semibold tracking-wider text-slate-400 uppercase">
                Final Equity ({resultCurrency})
              </p>
              <p className="font-mono-num mt-1.5 text-xl font-bold text-white">
                {formatPrice(result.finalCapital, resultCurrency)}
              </p>
            </div>

            <div className="rounded-xl border border-[#1E2E52] bg-[#111B33] p-4">
              <p className="text-[11px] font-semibold tracking-wider text-slate-400 uppercase">
                Win Rate
              </p>
              <p className="font-mono-num mt-1.5 text-xl font-bold text-[#38BDF8]">
                {result.winRatePct.toFixed(1)}%
              </p>
            </div>

            <div className="rounded-xl border border-[#1E2E52] bg-[#111B33] p-4">
              <p className="text-[11px] font-semibold tracking-wider text-slate-400 uppercase">
                Max Drawdown
              </p>
              <p className="font-mono-num mt-1.5 text-xl font-bold text-[#EF4444]">
                -{result.maxDrawdownPct.toFixed(2)}%
              </p>
            </div>

            <div className="rounded-xl border border-[#1E2E52] bg-[#111B33] p-4">
              <p className="text-[11px] font-semibold tracking-wider text-slate-400 uppercase">
                Sharpe Ratio
              </p>
              <p className="font-mono-num mt-1.5 text-xl font-bold text-[#A855F7]">
                {result.sharpeRatio.toFixed(2)}
              </p>
            </div>
          </div>

          {/* Equity Curve Chart */}
          <EquityCurveChart
            points={result.equityCurve}
            market={resultMarket}
            currency={resultCurrency}
          />

          {/* Simulated Trade Log */}
          <div className="overflow-hidden rounded-xl border border-[#1E2E52] bg-[#111B33]">
            <div className="flex items-center justify-between border-b border-[#1E2E52] px-5 py-3.5">
              <h3 className="text-sm font-semibold text-white">
                Simulated Trade Execution Log ({result.totalTrades} trades)
              </h3>
              <span className="text-xs text-slate-400">
                {result.symbol} ({result.market}) • {result.strategy}
              </span>
            </div>
            <div className="max-h-[260px] overflow-y-auto">
              <table className="w-full text-left text-xs">
                <thead>
                  <tr className="border-b border-[#1E2E52] bg-[#0D1526] text-[11px] font-semibold tracking-wider text-slate-400 uppercase">
                    <th className="px-4 py-2.5">Trade</th>
                    <th className="px-4 py-2.5">Entry</th>
                    <th className="px-4 py-2.5">Exit</th>
                    <th className="px-4 py-2.5 text-right">Qty</th>
                    <th className="px-4 py-2.5 text-right">Entry Price</th>
                    <th className="px-4 py-2.5 text-right">Exit Price</th>
                    <th className="px-4 py-2.5 text-right">Net P&amp;L</th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-[#1E2E52]/60">
                  {result.trades.length === 0 && (
                    <tr>
                      <td
                        colSpan={7}
                        className="px-4 py-6 text-center text-slate-400"
                      >
                        No closed round-trip trades triggered in this lookback
                        window.
                      </td>
                    </tr>
                  )}
                  {result.trades.map((tr) => {
                    const isWin = tr.pnl >= 0;
                    return (
                      <tr key={tr.id} className="hover:bg-[#15213D]/40">
                        <td className="font-mono-num px-4 py-2.5 text-slate-300">
                          {tr.id}
                        </td>
                        <td className="px-4 py-2.5 text-slate-300">
                          {tr.entryTime}
                        </td>
                        <td className="px-4 py-2.5 text-slate-300">
                          {tr.exitTime}
                        </td>
                        <td className="font-mono-num px-4 py-2.5 text-right text-white">
                          {tr.qty}
                        </td>
                        <td className="font-mono-num px-4 py-2.5 text-right text-slate-300">
                          {formatPrice(tr.entryPrice, resultCurrency, result.symbol)}
                        </td>
                        <td className="font-mono-num px-4 py-2.5 text-right text-slate-300">
                          {formatPrice(tr.exitPrice, resultCurrency, result.symbol)}
                        </td>
                        <td
                          className={`font-mono-num px-4 py-2.5 text-right font-semibold ${
                            isWin ? "text-[#10B981]" : "text-[#EF4444]"
                          }`}
                        >
                          {isWin ? "+" : ""}
                          {formatPrice(tr.pnl, resultCurrency)} (
                          {isWin ? "+" : ""}
                          {tr.pnlPct.toFixed(2)}%)
                        </td>
                      </tr>
                    );
                  })}
                </tbody>
              </table>
            </div>
          </div>
        </>
      )}
    </div>
  );
}
