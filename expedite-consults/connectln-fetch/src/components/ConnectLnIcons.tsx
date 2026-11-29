'use client';

import React from 'react';
import {
  Archive,
  FileText,
  Film,
  Music,
  Package,
} from 'lucide-react';
import type { DownloadCategory, Segment } from '@/lib/types';

export function ConnectLnFetchLogo({ className = 'w-6 h-6' }: { className?: string }) {
  return (
    <svg
      viewBox="0 0 36 36"
      fill="none"
      xmlns="http://www.w3.org/2000/svg"
      className={className}
      aria-label="ConnectLn Fetch logo"
    >
      <defs>
        <linearGradient id="connectlnFlame" x1="4" y1="4" x2="32" y2="33" gradientUnits="userSpaceOnUse">
          <stop offset="0%" stopColor="#FBBF24" />
          <stop offset="48%" stopColor="#F97316" />
          <stop offset="100%" stopColor="#EA580C" />
        </linearGradient>
        <linearGradient id="connectlnInner" x1="10" y1="8" x2="26" y2="30" gradientUnits="userSpaceOnUse">
          <stop offset="0%" stopColor="#FEF3C7" />
          <stop offset="100%" stopColor="#FDBA74" />
        </linearGradient>
      </defs>
      <rect width="36" height="36" rx="9" fill="url(#connectlnFlame)" fillOpacity="0.16" />
      <rect
        x="2.5"
        y="2.5"
        width="31"
        height="31"
        rx="8"
        stroke="url(#connectlnFlame)"
        strokeOpacity="0.45"
        strokeWidth="1.5"
      />
      <path
        d="M18 7.5V21.5M18 21.5L12.5 16M18 21.5L23.5 16"
        stroke="url(#connectlnFlame)"
        strokeWidth="2.8"
        strokeLinecap="round"
        strokeLinejoin="round"
      />
      <path
        d="M9.5 24.5C9.5 26.433 11.067 28 13 28H23C24.933 28 26.5 26.433 26.5 24.5"
        stroke="url(#connectlnInner)"
        strokeWidth="2.4"
        strokeLinecap="round"
      />
      <circle cx="9.5" cy="11.5" r="2" fill="#3B82F6" />
      <circle cx="26.5" cy="11.5" r="2" fill="#F97316" />
    </svg>
  );
}

export function CategoryIcon({
  category,
  className = 'w-4 h-4',
}: {
  category: DownloadCategory;
  className?: string;
}) {
  switch (category) {
    case 'Video':
      return <Film className={className} />;
    case 'Music':
      return <Music className={className} />;
    case 'Documents':
      return <FileText className={className} />;
    case 'Compressed':
      return <Archive className={className} />;
    case 'Programs':
    default:
      return <Package className={className} />;
  }
}

export function SpeedSparkline({
  data,
  isActive,
  isCompleted,
  isLight,
}: {
  data: number[];
  isActive: boolean;
  isCompleted: boolean;
  isLight: boolean;
}) {
  const width = 276;
  const height = 74;
  const padX = 2;
  const padY = 8;

  const pointsData = data.length >= 2 ? data : [0, ...(data.length === 1 ? data : [0])];
  const maxVal = Math.max(10, ...pointsData) * 1.15;

  const coords = pointsData.map((val, idx) => {
    const x = padX + (idx / Math.max(1, pointsData.length - 1)) * (width - padX * 2);
    const y = height - padY - (Math.max(0, val) / maxVal) * (height - padY * 2);
    return { x, y };
  });

  const linePath = coords
    .map((pt, i) => `${i === 0 ? 'M' : 'L'} ${pt.x.toFixed(1)} ${pt.y.toFixed(1)}`)
    .join(' ');

  const areaPath = `${linePath} L ${coords[coords.length - 1].x.toFixed(1)} ${height} L ${coords[0].x.toFixed(1)} ${height} Z`;

  const strokeColor = isCompleted ? '#22C55E' : isActive ? '#F97316' : '#64748B';
  const gradId = isCompleted ? 'sparkGreen' : isActive ? 'sparkOrange' : 'sparkSlate';
  const lastPt = coords[coords.length - 1];

  return (
    <div
      className={`relative rounded-lg border overflow-hidden ${
        isLight ? 'bg-slate-50 border-slate-200' : 'bg-[#111318] border-[#252A36]'
      }`}
    >
      <svg
        viewBox={`0 0 ${width} ${height}`}
        className="w-full h-[74px] block"
        preserveAspectRatio="none"
      >
        <defs>
          <linearGradient id={gradId} x1="0" y1="0" x2="0" y2="1">
            <stop offset="0%" stopColor={strokeColor} stopOpacity="0.34" />
            <stop offset="100%" stopColor={strokeColor} stopOpacity="0.02" />
          </linearGradient>
        </defs>
        {/* Subtle horizontal reference gridlines */}
        <line
          x1="0"
          y1={height * 0.33}
          x2={width}
          y2={height * 0.33}
          stroke={isLight ? '#E2E8F0' : '#1E2330'}
          strokeDasharray="3 3"
          strokeWidth="1"
        />
        <line
          x1="0"
          y1={height * 0.66}
          x2={width}
          y2={height * 0.66}
          stroke={isLight ? '#E2E8F0' : '#1E2330'}
          strokeDasharray="3 3"
          strokeWidth="1"
        />
        <path d={areaPath} fill={`url(#${gradId})`} />
        <path
          d={linePath}
          fill="none"
          stroke={strokeColor}
          strokeWidth="2"
          strokeLinecap="round"
          strokeLinejoin="round"
        />
        {isActive && (
          <>
            <circle cx={lastPt.x} cy={lastPt.y} r="5" fill={strokeColor} fillOpacity="0.25" />
            <circle cx={lastPt.x} cy={lastPt.y} r="2.5" fill={strokeColor} />
          </>
        )}
      </svg>
    </div>
  );
}

export function SegmentMap({
  segments,
  isCompleted,
  isLight,
}: {
  segments: Segment[];
  isCompleted: boolean;
  isLight: boolean;
}) {
  const activeCount = segments.filter((s) => s.state === 'active').length;

  return (
    <div className="space-y-2">
      <div className="flex items-center justify-between text-[11px]">
        <span className={`font-semibold tracking-wider uppercase ${isLight ? 'text-slate-500' : 'text-slate-400'}`}>
          SEGMENT MAP
        </span>
        <span className={`tabular-nums ${isLight ? 'text-slate-500' : 'text-slate-400'}`}>
          {segments.length} {segments.length === 1 ? 'segment' : 'segments'} · {activeCount} active
        </span>
      </div>

      <div className="grid gap-1.5" style={{ gridTemplateColumns: `repeat(${segments.length}, minmax(0, 1fr))` }}>
        {segments.map((seg) => {
          const segLen = Math.max(1, seg.endByte - seg.startByte + 1);
          const pct = Math.min(100, Math.max(0, (seg.downloadedBytes / segLen) * 100));
          const isDone = isCompleted || seg.state === 'done' || pct >= 99.9;
          const isActive = !isDone && seg.state === 'active';

          const verifiedBluePct = isActive ? Math.max(0, pct - 14) : isDone ? 100 : 0;
          const activeOrangePct = isActive ? Math.min(100 - verifiedBluePct, Math.max(12, pct - verifiedBluePct)) : 0;

          return (
            <div
              key={seg.index}
              title={`Segment #${seg.index + 1}: ${pct.toFixed(1)}% (${seg.state})`}
              className={`relative h-3.5 rounded-[3px] overflow-hidden border ${
                isLight ? 'bg-slate-200 border-slate-300' : 'bg-[#1D222D] border-[#2B3140]'
              }`}
            >
              {verifiedBluePct > 0 && (
                <div
                  className={`absolute inset-y-0 left-0 transition-all duration-300 ${
                    isCompleted ? 'bg-[#22C55E]' : 'bg-[#3B82F6]'
                  }`}
                  style={{ width: `${verifiedBluePct}%` }}
                />
              )}
              {activeOrangePct > 0 && (
                <div
                  className="absolute inset-y-0 bg-[#F97316] transition-all duration-300"
                  style={{
                    left: `${verifiedBluePct}%`,
                    width: `${activeOrangePct}%`,
                  }}
                />
              )}
            </div>
          );
        })}
      </div>

      <div className="flex items-center justify-between text-[10px] pt-0.5">
        <div className="flex items-center gap-3">
          <span className="flex items-center gap-1 text-slate-400">
            <span className={`w-2 h-2 rounded-[2px] ${isCompleted ? 'bg-[#22C55E]' : 'bg-[#3B82F6]'}`} />
            Downloaded
          </span>
          <span className="flex items-center gap-1 text-slate-400">
            <span className="w-2 h-2 rounded-[2px] bg-[#F97316]" />
            Active
          </span>
          <span className="flex items-center gap-1 text-slate-400">
            <span className={`w-2 h-2 rounded-[2px] ${isLight ? 'bg-slate-300' : 'bg-[#252A36]'}`} />
            Pending
          </span>
        </div>
        <span className="text-slate-500 tabular-nums">HTTP/2 Range</span>
      </div>
    </div>
  );
}
