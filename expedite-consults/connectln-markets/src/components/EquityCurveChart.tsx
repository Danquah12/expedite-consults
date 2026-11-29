"use client";

import { useMemo, useState } from "react";
import type { CurrencyCode, EquityPoint, MarketType } from "@/lib/types";
import { formatPrice, MARKET_CONFIGS } from "@/lib/world-markets";

interface EquityCurveChartProps {
  points: EquityPoint[];
  market: MarketType;
  currency?: CurrencyCode;
}

export function EquityCurveChart({
  points,
  market,
  currency,
}: EquityCurveChartProps) {
  const [hoverIdx, setHoverIdx] = useState<number | null>(null);
  const resolvedCurrency: CurrencyCode =
    currency ?? MARKET_CONFIGS[market].defaultCurrency;

  const dims = useMemo(() => {
    const width = 820;
    const height = 260;
    const padLeft = 18;
    const padRight = 84;
    const padTop = 18;
    const padBottom = 28;
    const plotW = width - padLeft - padRight;
    const plotH = height - padTop - padBottom;

    let minV = Infinity;
    let maxV = -Infinity;
    for (const p of points) {
      minV = Math.min(minV, p.equity, p.benchmark);
      maxV = Math.max(maxV, p.equity, p.benchmark);
    }
    if (!Number.isFinite(minV) || !Number.isFinite(maxV)) {
      minV = 0;
      maxV = 100;
    }
    const span = Math.max(10, maxV - minV);
    return {
      width,
      height,
      padLeft,
      padRight,
      padTop,
      padBottom,
      plotW,
      plotH,
      minVal: minV - span * 0.08,
      maxVal: maxV + span * 0.08,
    };
  }, [points]);

  function toX(idx: number): number {
    if (points.length <= 1) return dims.padLeft;
    return dims.padLeft + (idx / (points.length - 1)) * dims.plotW;
  }

  function toY(val: number): number {
    const ratio =
      (val - dims.minVal) / Math.max(0.01, dims.maxVal - dims.minVal);
    return dims.padTop + dims.plotH - ratio * dims.plotH;
  }

  const equityPath = useMemo(
    () =>
      points
        .map(
          (p, i) =>
            `${i === 0 ? "M" : "L"} ${toX(i).toFixed(1)} ${toY(p.equity).toFixed(1)}`
        )
        .join(" "),
    [points, dims]
  );

  const benchmarkPath = useMemo(
    () =>
      points
        .map(
          (p, i) =>
            `${i === 0 ? "M" : "L"} ${toX(i).toFixed(1)} ${toY(p.benchmark).toFixed(1)}`
        )
        .join(" "),
    [points, dims]
  );

  const areaPath = useMemo(() => {
    if (points.length < 2) return "";
    const bottomY = (dims.padTop + dims.plotH).toFixed(1);
    return (
      `M ${toX(0).toFixed(1)} ${bottomY} ` +
      points
        .map((p, i) => `L ${toX(i).toFixed(1)} ${toY(p.equity).toFixed(1)}`)
        .join(" ") +
      ` L ${toX(points.length - 1).toFixed(1)} ${bottomY} Z`
    );
  }, [points, dims]);

  const activeIdx =
    hoverIdx !== null && hoverIdx >= 0 && hoverIdx < points.length
      ? hoverIdx
      : Math.max(0, points.length - 1);
  const activePt = points[activeIdx];

  const yTicks = [0, 0.25, 0.5, 0.75, 1].map(
    (r) => dims.minVal + (dims.maxVal - dims.minVal) * r
  );

  return (
    <div className="rounded-xl border border-[#1E2E52] bg-[#090E1A] p-4">
      <div className="mb-3 flex flex-wrap items-center justify-between gap-2 text-xs">
        <div className="flex items-center gap-4">
          <span className="flex items-center gap-1.5 font-medium text-slate-200">
            <span className="inline-block h-2.5 w-2.5 rounded-full bg-[#10B981]" />
            Strategy Equity
          </span>
          <span className="flex items-center gap-1.5 font-medium text-slate-400">
            <span className="inline-block h-0.5 w-4 border-t border-dashed border-slate-400" />
            Buy & Hold Benchmark
          </span>
        </div>
        {activePt && (
          <div className="font-mono-num flex items-center gap-4 text-[11px]">
            <span className="text-slate-400">{activePt.label}</span>
            <span className="font-semibold text-[#10B981]">
              Strategy: {formatPrice(activePt.equity, resolvedCurrency)}
            </span>
            <span className="text-slate-400">
              Benchmark: {formatPrice(activePt.benchmark, resolvedCurrency)}
            </span>
          </div>
        )}
      </div>

      <svg
        viewBox={`0 0 ${dims.width} ${dims.height}`}
        className="h-auto w-full select-none"
        onMouseLeave={() => setHoverIdx(null)}
        onMouseMove={(e) => {
          if (points.length < 2) return;
          const rect = e.currentTarget.getBoundingClientRect();
          const relX =
            ((e.clientX - rect.left) / Math.max(1, rect.width)) * dims.width;
          const ratio = (relX - dims.padLeft) / Math.max(1, dims.plotW);
          const idx = Math.round(ratio * (points.length - 1));
          setHoverIdx(Math.max(0, Math.min(points.length - 1, idx)));
        }}
      >
        <defs>
          <linearGradient id="equityGrad" x1="0" y1="0" x2="0" y2="1">
            <stop offset="0%" stopColor="#10B981" stopOpacity="0.25" />
            <stop offset="100%" stopColor="#10B981" stopOpacity="0.01" />
          </linearGradient>
        </defs>

        {yTicks.map((v, idx) => {
          const y = toY(v);
          return (
            <g key={`eq-y-${idx}`}>
              <line
                x1={dims.padLeft}
                y1={y}
                x2={dims.width - dims.padRight}
                y2={y}
                stroke="#1E2E52"
                strokeOpacity="0.55"
                strokeDasharray="3 4"
              />
              <text
                x={dims.width - dims.padRight + 8}
                y={y + 3.5}
                fill="#64748B"
                fontSize="10"
                fontFamily="ui-monospace, monospace"
              >
                {Math.round(v).toLocaleString()}
              </text>
            </g>
          );
        })}

        {areaPath && <path d={areaPath} fill="url(#equityGrad)" />}
        {benchmarkPath && (
          <path
            d={benchmarkPath}
            fill="none"
            stroke="#64748B"
            strokeWidth="1.5"
            strokeDasharray="4 4"
          />
        )}
        {equityPath && (
          <path
            d={equityPath}
            fill="none"
            stroke="#10B981"
            strokeWidth="2.2"
            strokeLinejoin="round"
          />
        )}

        {activePt && (
          <g pointerEvents="none">
            <line
              x1={toX(activeIdx)}
              y1={dims.padTop}
              x2={toX(activeIdx)}
              y2={dims.padTop + dims.plotH}
              stroke="#38BDF8"
              strokeOpacity="0.55"
              strokeDasharray="3 3"
            />
            <circle
              cx={toX(activeIdx)}
              cy={toY(activePt.equity)}
              r="4"
              fill="#10B981"
              stroke="#FFFFFF"
              strokeWidth="1.5"
            />
          </g>
        )}
      </svg>
    </div>
  );
}
