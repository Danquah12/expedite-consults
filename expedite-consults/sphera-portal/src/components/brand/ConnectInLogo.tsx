"use client"

import React from "react"

interface ConnectInLogoProps {
  size?: "xs" | "sm" | "md" | "lg" | "xl"
  showSubtitle?: boolean
  className?: string
  variant?: "full" | "icon-only"
  compactOnMobile?: boolean
  inverted?: boolean
}

/**
 * Official ConnectLn Inline Vector Symbol (zero-latency first paint — never flickers blank while loading).
 */
export function ConnectLnSymbol({ className = "h-full w-full" }: { className?: string }) {
  return (
    <svg
      viewBox="0 0 100 100"
      fill="none"
      xmlns="http://www.w3.org/2000/svg"
      aria-label="ConnectLn Logo"
      role="img"
      className={className}
    >
      {/* Charcoal squircle fill */}
      <rect width="100" height="100" rx="22" fill="#1a1917" />
      {/* Warm cream open C */}
      <path
        d="M67.5 31.5C62.2 26.1 54.9 22.8 46.8 22.8C30.8 22.8 18 35.0 18 50C18 65.0 30.8 77.2 46.8 77.2C54.9 77.2 62.2 73.9 67.5 68.5"
        stroke="#efeae0"
        strokeWidth="12.5"
        strokeLinecap="butt"
      />
      {/* Official terracotta horizontal bar */}
      <rect x="49" y="43.5" width="32.5" height="13" rx="2.5" fill="#923b26" />
    </svg>
  )
}

export function ConnectInLogo({
  size = "md",
  showSubtitle = true,
  className = "",
  variant = "full",
  compactOnMobile = false,
  inverted = false
}: ConnectInLogoProps) {
  const iconSizes = {
    xs: "h-6 w-6",
    sm: "h-8 w-8",
    md: "h-10 w-10",
    lg: "h-12 w-12",
    xl: "h-16 w-16"
  }

  const titleSizes = {
    xs: "text-sm",
    sm: "text-base",
    md: "text-xl",
    lg: "text-2xl",
    xl: "text-3xl"
  }

  const subtitleSizes = {
    xs: "text-[8px]",
    sm: "text-[9px]",
    md: "text-[10px]",
    lg: "text-xs",
    xl: "text-sm"
  }

  return (
    <div className={`flex items-center gap-2 select-none shrink-0 ${className}`}>
      {/* ─── Official ConnectLn Squircle Emblem (inline SVG for instant 0ms paint) ─── */}
      <div
        className={`relative flex ${iconSizes[size]} shrink-0 items-center justify-center rounded-xl overflow-hidden shadow-sm transition-transform group-hover:scale-105 bg-[#1a1917] border border-white/10`}
      >
        <ConnectLnSymbol className="h-full w-full" />
      </div>

      {/* ─── Typography & Subtitle ─── */}
      {variant !== "icon-only" && (
        <div className={`${compactOnMobile ? "hidden sm:flex" : "flex"} flex-col leading-none shrink-0`}>
          <div className="relative flex items-center shrink-0" data-no-translate="true" translate="no">
            <span
              className={`notranslate font-semibold tracking-tight font-sans ${titleSizes[size]} ${
                inverted ? "text-white" : "text-[#191919] dark:text-zinc-100"
              }`}
              style={{ letterSpacing: "-0.02em" }}
            >
              Connect<span className={inverted ? "text-white" : "text-[#191919] dark:text-zinc-100"}>L</span>n
            </span>

            {/* Official Terracotta Underline only shown on full hero/subtitle lockups */}
            {showSubtitle && (
              <span
                className="absolute -bottom-1 left-0 h-[2px] rounded-full bg-[#a64532]"
                style={{ width: "70%" }}
              />
            )}
          </div>

          {showSubtitle && (
            <span
              className={`font-medium mt-1.5 whitespace-nowrap tracking-normal hidden min-[440px]:inline ${subtitleSizes[size]} ${
                inverted ? "text-slate-300" : "text-zinc-500 dark:text-zinc-400"
              }`}
            >
              Tickets, vouches, and real work
            </span>
          )}
        </div>
      )}
    </div>
  )
}

// Alias for convenience
export const ConnectLnLogo = ConnectInLogo
