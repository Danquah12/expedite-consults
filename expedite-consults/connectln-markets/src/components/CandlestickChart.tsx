"use client";

import { useMemo, useState } from "react";
import type {
  CurrencyCode,
  IndicatorPoint,
  MarketType,
  Timeframe,
} from "@/lib/types";
import {
  CURRENCY_SYMBOLS,
  formatPrice,
  getPriceDecimals,
  MARKET_CONFIGS,
} from "@/lib/world-markets";

interface CandlestickChartProps {
  candles: IndicatorPoint[];
  market: MarketType;
  currency?: CurrencyCode;
  symbol?: string;
  timeframe: Timeframe;
  onTimeframeChange: (tf: Timeframe) => void;
  loading?: boolean;
}

const TIMEFRAMES: Timeframe[] = ["15m", "1H", "1D", "1W"];

export function CandlestickChart({
  candles,
  market,
  currency,
  symbol,
  timeframe,
  onTimeframeChange,
  loading = false,
}: CandlestickChartProps) {
  const [hoverIdx, setHoverIdx] = useState<number | null>(null);

  const resolvedCurrency: CurrencyCode =
    currency ?? MARKET_CONFIGS[market].defaultCurrency;
  const currencySymbol = CURRENCY_SYMBOLS[resolvedCurrency] ?? "$";

  const activeIdx =
    hoverIdx !== null && hoverIdx >= 0 && hoverIdx < candles.length
      ? hoverIdx
      : Math.max(0, candles.length - 1);
  const activeBar = candles[activeIdx];
  const refPrice = activeBar?.close ?? 100;
  const decimals = getPriceDecimals(refPrice, resolvedCurrency, symbol);

  const layout = useMemo(() => {
    const width = 920;
    const priceHeight = 310;
    const rsiHeight = 115;
    const gap = 18;
    const padLeft = 14;
    const padRight = 78;
    const padTop = 16;
    const rsiBottomPad = 24;
    const totalHeight = padTop + priceHeight + gap + rsiHeight + rsiBottomPad;
    const plotWidth = width - padLeft - padRight;

    if (candles.length === 0) {
      return {
        width,
        totalHeight,
        padLeft,
        padRight,
        padTop,
        priceHeight,
        rsiTop: padTop + priceHeight + gap,
        rsiHeight,
        plotWidth,
        minPrice: 0,
        maxPrice: 100,
        stepX: 10,
      };
    }

    let minP = Infinity;
    let maxP = -Infinity;
    for (const c of candles) {
      const candidates = [c.low, c.high];
      if (c.bbLower !== null) candidates.push(c.bbLower);
      if (c.bbUpper !== null) candidates.push(c.bbUpper);
      if (c.ema20 !== null) candidates.push(c.ema20);
      if (c.sma50 !== null) candidates.push(c.sma50);
      for (const v of candidates) {
        if (v < minP) minP = v;
        if (v > maxP) maxP = v;
      }
    }

    const span = Math.max(0.0005, maxP - minP);
    const minPrice = minP - span * 0.08;
    const maxPrice = maxP + span * 0.08;
    const stepX = plotWidth / Math.max(1, candles.length);

    return {
      width,
      totalHeight,
      padLeft,
      padRight,
      padTop,
      priceHeight,
      rsiTop: padTop + priceHeight + gap,
      rsiHeight,
      plotWidth,
      minPrice,
      maxPrice,
      stepX,
    };
  }, [candles]);

  function priceToY(p: number): number {
    const ratio =
      (p - layout.minPrice) / Math.max(0.00001, layout.maxPrice - layout.minPrice);
    return layout.padTop + layout.priceHeight - ratio * layout.priceHeight;
  }

  function rsiToY(r: number): number {
    const clamped = Math.max(0, Math.min(100, r));
    return layout.rsiTop + layout.rsiHeight - (clamped / 100) * layout.rsiHeight;
  }

  function indexToX(idx: number): number {
    return layout.padLeft + idx * layout.stepX + layout.stepX * 0.5;
  }

  const {
    emaPath,
    smaPath,
    bbUpperPath,
    bbLowerPath,
    bbAreaPath,
    rsiPath,
    rsiAreaPath,
  } = useMemo(() => {
    const buildLine = (
      extractor: (c: IndicatorPoint) => number | null,
      yFn: (v: number) => number
    ) => {
      let d = "";
      let started = false;
      candles.forEach((c, idx) => {
        const val = extractor(c);
        if (val === null) return;
        const x = indexToX(idx).toFixed(1);
        const y = yFn(val).toFixed(1);
        d += `${started ? "L" : "M"} ${x} ${y} `;
        started = true;
      });
      return d.trim();
    };

    const upperPts: Array<{ x: number; y: number }> = [];
    const lowerPts: Array<{ x: number; y: number }> = [];
    candles.forEach((c, idx) => {
      if (c.bbUpper !== null && c.bbLower !== null) {
        const x = indexToX(idx);
        upperPts.push({ x, y: priceToY(c.bbUpper) });
        lowerPts.push({ x, y: priceToY(c.bbLower) });
      }
    });

    let area = "";
    if (upperPts.length > 1) {
      area =
        `M ${upperPts[0].x.toFixed(1)} ${upperPts[0].y.toFixed(1)} ` +
        upperPts
          .slice(1)
          .map((p) => `L ${p.x.toFixed(1)} ${p.y.toFixed(1)}`)
          .join(" ") +
        " " +
        lowerPts
          .slice()
          .reverse()
          .map((p) => `L ${p.x.toFixed(1)} ${p.y.toFixed(1)}`)
          .join(" ") +
        " Z";
    }

    const rsiPts: Array<{ x: number; y: number }> = [];
    candles.forEach((c, idx) => {
      if (c.rsi14 !== null) {
        rsiPts.push({ x: indexToX(idx), y: rsiToY(c.rsi14) });
      }
    });
    let rsiArea = "";
    if (rsiPts.length > 1) {
      const bottomY = (layout.rsiTop + layout.rsiHeight).toFixed(1);
      rsiArea =
        `M ${rsiPts[0].x.toFixed(1)} ${bottomY} ` +
        rsiPts
          .map((p) => `L ${p.x.toFixed(1)} ${p.y.toFixed(1)}`)
          .join(" ") +
        ` L ${rsiPts[rsiPts.length - 1].x.toFixed(1)} ${bottomY} Z`;
    }

    return {
      emaPath: buildLine((c) => c.ema20, priceToY),
      smaPath: buildLine((c) => c.sma50, priceToY),
      bbUpperPath: buildLine((c) => c.bbUpper, priceToY),
      bbLowerPath: buildLine((c) => c.bbLower, priceToY),
      bbAreaPath: area,
      rsiPath: buildLine((c) => c.rsi14, rsiToY),
      rsiAreaPath: rsiArea,
    };
  }, [candles, layout]);

  const yTicks = useMemo(() => {
    const count = 5;
    const ticks: number[] = [];
    for (let i = 0; i <= count; i++) {
      ticks.push(
        layout.minPrice + ((layout.maxPrice - layout.minPrice) * i) / count
      );
    }
    return ticks;
  }, [layout.minPrice, layout.maxPrice]);

  const xTickIndices = useMemo(() => {
    if (candles.length <= 6) return candles.map((_, i) => i);
    const step = Math.floor(candles.length / 6);
    const indices: number[] = [];
    for (let i = 0; i < candles.length; i += step) {
      indices.push(i);
    }
    return indices;
  }, [candles]);

  const candleWidth = Math.max(3, Math.min(11, layout.stepX * 0.62));
  const isPositiveBar = activeBar ? activeBar.close >= activeBar.open : true;

  return (
    <div className="rounded-xl border border-[#1E2E52] bg-[#111B33] p-4">
      {/* Top OHLC + Indicator Crosshair Bar + Timeframe Controls */}
      <div className="mb-3 flex flex-wrap items-center justify-between gap-3 border-b border-[#1E2E52] pb-3">
        <div className="flex flex-wrap items-center gap-x-4 gap-y-1.5 text-xs">
          <span className="font-mono-num rounded bg-[#090E1A] px-2 py-0.5 text-[11px] font-medium text-slate-300">
            TIME:{" "}
            <span className="text-white">
              {activeBar?.timeLabel ?? "--"}
            </span>
          </span>
          <div className="font-mono-num flex flex-wrap items-center gap-3 text-[11px]">
            <span className="text-slate-400">
              O{" "}
              <span
                className={
                  isPositiveBar ? "text-[#10B981]" : "text-[#EF4444]"
                }
              >
                {activeBar
                  ? formatPrice(activeBar.open, resolvedCurrency, symbol)
                  : `${currencySymbol}0.00`}
              </span>
            </span>
            <span className="text-slate-400">
              H{" "}
              <span
                className={
                  isPositiveBar ? "text-[#10B981]" : "text-[#EF4444]"
                }
              >
                {activeBar
                  ? formatPrice(activeBar.high, resolvedCurrency, symbol)
                  : `${currencySymbol}0.00`}
              </span>
            </span>
            <span className="text-slate-400">
              L{" "}
              <span
                className={
                  isPositiveBar ? "text-[#10B981]" : "text-[#EF4444]"
                }
              >
                {activeBar
                  ? formatPrice(activeBar.low, resolvedCurrency, symbol)
                  : `${currencySymbol}0.00`}
              </span>
            </span>
            <span className="text-slate-400">
              C{" "}
              <span
                className={
                  isPositiveBar ? "text-[#10B981]" : "text-[#EF4444]"
                }
              >
                {activeBar
                  ? formatPrice(activeBar.close, resolvedCurrency, symbol)
                  : `${currencySymbol}0.00`}
              </span>
            </span>
            <span className="text-slate-400">
              RSI(14){" "}
              <span className="font-semibold text-[#A855F7]">
                {activeBar?.rsi14 !== null && activeBar?.rsi14 !== undefined
                  ? activeBar.rsi14.toFixed(1)
                  : "--"}
              </span>
            </span>
            <span className="text-slate-400">
              EMA(20){" "}
              <span className="font-semibold text-[#F59E0B]">
                {activeBar?.ema20 !== null && activeBar?.ema20 !== undefined
                  ? formatPrice(activeBar.ema20, resolvedCurrency, symbol)
                  : "--"}
              </span>
            </span>
            <span className="text-slate-400">
              SMA(50){" "}
              <span className="font-semibold text-[#38BDF8]">
                {activeBar?.sma50 !== null && activeBar?.sma50 !== undefined
                  ? formatPrice(activeBar.sma50, resolvedCurrency, symbol)
                  : "--"}
              </span>
            </span>
          </div>
        </div>

        {/* Timeframe switcher */}
        <div className="flex items-center gap-1 rounded-lg border border-[#1E2E52] bg-[#090E1A] p-0.5">
          {TIMEFRAMES.map((tf) => {
            const active = tf === timeframe;
            return (
              <button
                key={tf}
                type="button"
                onClick={() => onTimeframeChange(tf)}
                className={`cursor-pointer rounded-md px-2.5 py-1 text-[11px] font-semibold transition ${
                  active
                    ? "bg-[#29A8DF] text-white shadow-sm"
                    : "text-slate-400 hover:text-white"
                }`}
              >
                {tf}
              </button>
            );
          })}
        </div>
      </div>

      {/* Indicator Legend Row */}
      <div className="mb-2 flex flex-wrap items-center justify-between gap-2 text-[11px]">
        <div className="flex flex-wrap items-center gap-4 text-slate-400">
          <span className="flex items-center gap-1.5">
            <span className="inline-block h-2 w-2 rounded-full bg-[#F59E0B]" />
            EMA (20)
          </span>
          <span className="flex items-center gap-1.5">
            <span className="inline-block h-2 w-2 rounded-full bg-[#38BDF8]" />
            SMA (50)
          </span>
          <span className="flex items-center gap-1.5">
            <span className="inline-block h-2 w-3 rounded-sm border border-[#38BDF8]/60 bg-[#38BDF8]/15" />
            Bollinger Bands (20, 2)
          </span>
          <span className="flex items-center gap-1.5">
            <span className="inline-block h-2 w-2 rounded-full bg-[#A855F7]" />
            RSI (14) Oscillator
          </span>
        </div>
        {loading && (
          <span className="text-[11px] font-medium text-[#38BDF8]">
            Updating tick stream...
          </span>
        )}
      </div>

      {/* Interactive Dual-Pane Candlestick + RSI SVG */}
      <div className="relative w-full overflow-hidden rounded-lg border border-[#1E2E52]/70 bg-[#090E1A]">
        <svg
          viewBox={`0 0 ${layout.width} ${layout.totalHeight}`}
          className="h-auto w-full select-none"
          onMouseLeave={() => setHoverIdx(null)}
          onMouseMove={(e) => {
            const rect = e.currentTarget.getBoundingClientRect();
            const relX =
              ((e.clientX - rect.left) / Math.max(1, rect.width)) * layout.width;
            const rawIdx = Math.floor(
              (relX - layout.padLeft) / Math.max(1, layout.stepX)
            );
            const clamped = Math.max(0, Math.min(candles.length - 1, rawIdx));
            setHoverIdx(clamped);
          }}
        >
          <defs>
            <linearGradient id="rsiFillGrad" x1="0" y1="0" x2="0" y2="1">
              <stop offset="0%" stopColor="#A855F7" stopOpacity="0.28" />
              <stop offset="100%" stopColor="#A855F7" stopOpacity="0.02" />
            </linearGradient>
          </defs>

          {/* Horizontal Price Grid Lines & Y-Axis Labels */}
          {yTicks.map((tick, idx) => {
            const y = priceToY(tick);
            return (
              <g key={`ytick-${idx}`}>
                <line
                  x1={layout.padLeft}
                  y1={y}
                  x2={layout.width - layout.padRight}
                  y2={y}
                  stroke="#1E2E52"
                  strokeOpacity="0.5"
                  strokeDasharray="3 4"
                />
                <text
                  x={layout.width - layout.padRight + 8}
                  y={y + 3.5}
                  fill="#64748B"
                  fontSize="10"
                  fontFamily="ui-monospace, monospace"
                >
                  {tick.toFixed(decimals)}
                </text>
              </g>
            );
          })}

          {/* Vertical Grid Lines */}
          {xTickIndices.map((idx) => {
            const x = indexToX(idx);
            return (
              <line
                key={`xgrid-${idx}`}
                x1={x}
                y1={layout.padTop}
                x2={x}
                y2={layout.rsiTop + layout.rsiHeight}
                stroke="#1E2E52"
                strokeOpacity="0.32"
                strokeDasharray="3 5"
              />
            );
          })}

          {/* Shaded Bollinger Bands */}
          {bbAreaPath && (
            <path d={bbAreaPath} fill="#38BDF8" fillOpacity="0.07" />
          )}
          {bbUpperPath && (
            <path
              d={bbUpperPath}
              fill="none"
              stroke="#38BDF8"
              strokeOpacity="0.35"
              strokeWidth="1"
              strokeDasharray="4 4"
            />
          )}
          {bbLowerPath && (
            <path
              d={bbLowerPath}
              fill="none"
              stroke="#38BDF8"
              strokeOpacity="0.35"
              strokeWidth="1"
              strokeDasharray="4 4"
            />
          )}

          {/* SMA(50) Cyan Line */}
          {smaPath && (
            <path
              d={smaPath}
              fill="none"
              stroke="#38BDF8"
              strokeWidth="1.6"
              strokeLinejoin="round"
            />
          )}

          {/* EMA(20) Amber Line */}
          {emaPath && (
            <path
              d={emaPath}
              fill="none"
              stroke="#F59E0B"
              strokeWidth="1.75"
              strokeLinejoin="round"
            />
          )}

          {/* OHLC Candlesticks */}
          {candles.map((bar, idx) => {
            const x = indexToX(idx);
            const isBull = bar.close >= bar.open;
            const color = isBull ? "#10B981" : "#EF4444";
            const yHigh = priceToY(bar.high);
            const yLow = priceToY(bar.low);
            const yOpen = priceToY(bar.open);
            const yClose = priceToY(bar.close);
            const bodyTop = Math.min(yOpen, yClose);
            const bodyHeight = Math.max(1.8, Math.abs(yClose - yOpen));
            const isHovered = hoverIdx === idx;

            return (
              <g key={`bar-${bar.timestamp}-${idx}`}>
                <line
                  x1={x}
                  y1={yHigh}
                  x2={x}
                  y2={yLow}
                  stroke={color}
                  strokeWidth={isHovered ? 1.8 : 1.25}
                />
                <rect
                  x={x - candleWidth / 2}
                  y={bodyTop}
                  width={candleWidth}
                  height={bodyHeight}
                  rx="1"
                  fill={color}
                  fillOpacity={isHovered ? 1 : 0.9}
                  stroke={isHovered ? "#FFFFFF" : "none"}
                  strokeWidth={isHovered ? 0.8 : 0}
                />
              </g>
            );
          })}

          {/* Separator between Price Pane and RSI Pane */}
          <line
            x1={layout.padLeft}
            y1={layout.rsiTop - 8}
            x2={layout.width - layout.padRight}
            y2={layout.rsiTop - 8}
            stroke="#1E2E52"
            strokeWidth="1"
          />

          {/* RSI Pane Title & Reference Bands (70 / 50 / 30) */}
          <text
            x={layout.padLeft + 4}
            y={layout.rsiTop + 11}
            fill="#A855F7"
            fontSize="10"
            fontWeight="600"
          >
            RSI(14)
          </text>

          {[70, 50, 30].map((level) => {
            const y = rsiToY(level);
            return (
              <g key={`rsi-lvl-${level}`}>
                <line
                  x1={layout.padLeft}
                  y1={y}
                  x2={layout.width - layout.padRight}
                  y2={y}
                  stroke={level === 50 ? "#1E2E52" : "#A855F7"}
                  strokeOpacity={level === 50 ? 0.6 : 0.3}
                  strokeDasharray="3 4"
                />
                <text
                  x={layout.width - layout.padRight + 8}
                  y={y + 3.5}
                  fill="#64748B"
                  fontSize="9.5"
                  fontFamily="ui-monospace, monospace"
                >
                  {level}
                </text>
              </g>
            );
          })}

          {/* RSI Area & Line */}
          {rsiAreaPath && <path d={rsiAreaPath} fill="url(#rsiFillGrad)" />}
          {rsiPath && (
            <path
              d={rsiPath}
              fill="none"
              stroke="#A855F7"
              strokeWidth="1.75"
              strokeLinejoin="round"
            />
          )}

          {/* X-Axis Timestamps */}
          {xTickIndices.map((idx) => {
            const bar = candles[idx];
            if (!bar) return null;
            const x = indexToX(idx);
            return (
              <text
                key={`xlabel-${idx}`}
                x={x}
                y={layout.totalHeight - 7}
                textAnchor="middle"
                fill="#64748B"
                fontSize="9.5"
                fontFamily="ui-monospace, monospace"
              >
                {bar.timeLabel}
              </text>
            );
          })}

          {/* Active Hover Crosshair + Right Price Pill */}
          {hoverIdx !== null && activeBar && (
            <g pointerEvents="none">
              <line
                x1={indexToX(activeIdx)}
                y1={layout.padTop}
                x2={indexToX(activeIdx)}
                y2={layout.rsiTop + layout.rsiHeight}
                stroke="#38BDF8"
                strokeOpacity="0.65"
                strokeDasharray="3 3"
              />
              <line
                x1={layout.padLeft}
                y1={priceToY(activeBar.close)}
                x2={layout.width - layout.padRight}
                y2={priceToY(activeBar.close)}
                stroke="#38BDF8"
                strokeOpacity="0.55"
                strokeDasharray="3 3"
              />
              <rect
                x={layout.width - layout.padRight + 2}
                y={priceToY(activeBar.close) - 9}
                width={74}
                height={18}
                rx="4"
                fill="#29A8DF"
              />
              <text
                x={layout.width - layout.padRight + 39}
                y={priceToY(activeBar.close) + 3.5}
                textAnchor="middle"
                fill="#FFFFFF"
                fontSize="10"
                fontWeight="700"
                fontFamily="ui-monospace, monospace"
              >
                {activeBar.close.toFixed(decimals)}
              </text>
            </g>
          )}
        </svg>
      </div>
    </div>
  );
}
