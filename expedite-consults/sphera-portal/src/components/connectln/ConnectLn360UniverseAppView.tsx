"use client"

import React, { useEffect, useRef, useState } from "react"
import {
  ExternalLink,
  House,
  Loader2,
  Maximize2,
  Minimize2,
  PlayCircle,
  RefreshCw,
  X,
  Zap,
} from "lucide-react"

export type ConnectLn360UniverseAppId = "noctissocial" | "noctisclinic"

export interface ConnectLn360UniverseAppConfig {
  id: ConnectLn360UniverseAppId
  name: string
  shortName: string
  tagline: string
  url: string
  hostLabel: string
  accentBg: string
  badge: string
}

export const CONNECTLN_360_UNIVERSE_APPS: Record<
  ConnectLn360UniverseAppId,
  ConnectLn360UniverseAppConfig
> = {
  noctissocial: {
    id: "noctissocial",
    name: "Noctis Social",
    shortName: "Noctis Social",
    tagline: "Create, learn, and connect in 60 seconds.",
    url: "https://noctis.social",
    hostLabel: "noctis.social",
    accentBg: "bg-fuchsia-600",
    badge: "360 Universe",
  },
  noctisclinic: {
    id: "noctisclinic",
    name: "Noctis Clinic",
    shortName: "Noctis Clinic",
    tagline: "Watch a Spark. Pass a drill. Take the stamp.",
    url: "https://www.dstrike.app/noctis",
    hostLabel: "www.dstrike.app/noctis",
    accentBg: "bg-cyan-600",
    badge: "360 Universe",
  },
}

interface ConnectLn360UniverseAppViewProps {
  appId: ConnectLn360UniverseAppId
  resetTrigger?: number
  onSwitchApp: (tab: string) => void
}

function forceScrollWindowToTop() {
  if (typeof window === "undefined") return
  const snapTop = () => {
    window.scrollTo({ top: 0, left: 0, behavior: "auto" })
    if (document.documentElement) document.documentElement.scrollTop = 0
    if (document.body) document.body.scrollTop = 0
  }
  snapTop()
  requestAnimationFrame(snapTop)
  setTimeout(snapTop, 40)
  setTimeout(snapTop, 120)
  setTimeout(snapTop, 280)
  setTimeout(snapTop, 600)
}

export function ConnectLn360UniverseAppView({
  appId,
  resetTrigger = 0,
  onSwitchApp,
}: ConnectLn360UniverseAppViewProps) {
  const app = CONNECTLN_360_UNIVERSE_APPS[appId]
  const [iframeKey, setIframeKey] = useState(0)
  const [isLoading, setIsLoading] = useState(true)
  const [isFullscreen, setIsFullscreen] = useState(false)
  const [showAuthTip, setShowAuthTip] = useState(true)
  const iframeRef = useRef<HTMLIFrameElement | null>(null)
  const prevResetRef = useRef(resetTrigger)

  useEffect(() => {
    forceScrollWindowToTop()
    if (prevResetRef.current !== resetTrigger) {
      prevResetRef.current = resetTrigger
      setIframeKey((prev) => prev + 1)
    }
  }, [appId, resetTrigger])

  useEffect(() => {
    setIsLoading(true)
    forceScrollWindowToTop()
    const fallbackTimer = setTimeout(() => {
      setIsLoading(false)
      forceScrollWindowToTop()
    }, 4000)
    return () => clearTimeout(fallbackTimer)
  }, [appId, iframeKey])

  const AppIcon = app.id === "noctissocial" ? PlayCircle : Zap

  return (
    <section
      data-testid={`connectln-360-universe-${app.id}`}
      aria-label={`${app.name} — ConnectLn 360 Universe`}
      className={
        isFullscreen
          ? "fixed inset-0 z-[170] flex flex-col bg-white dark:bg-zinc-950"
          : "w-full rounded-2xl border border-[#E7E2DA] dark:border-zinc-800 bg-white dark:bg-zinc-950 shadow-[0_14px_40px_rgba(11,31,58,0.08)] overflow-hidden flex flex-col"
      }
    >
      {/* Top Universe Toolbar */}
      <div className="flex flex-wrap items-center justify-between gap-2 px-3 sm:px-4 py-2.5 bg-[#FAF7F2] dark:bg-zinc-900/95 border-b border-[#E7E2DA] dark:border-zinc-800 shrink-0">
        <div className="flex items-center gap-2.5 min-w-0">
          <span
            className={`flex h-8 w-8 shrink-0 items-center justify-center rounded-xl text-white shadow-2xs ${app.accentBg}`}
          >
            <AppIcon className="h-4.5 w-4.5" />
          </span>
          <div className="min-w-0">
            <div className="flex items-center gap-1.5 flex-wrap">
              <h2 className="text-sm font-extrabold tracking-tight text-[#0B1F3A] dark:text-zinc-100 truncate">
                {app.name}
              </h2>
              <span className="rounded-full bg-[#0067B8]/10 text-[#0067B8] dark:bg-sky-950 dark:text-sky-300 px-2 py-0.5 text-[10px] font-bold">
                {app.badge}
              </span>
              <span className="hidden sm:inline-flex rounded-full border border-[#E7E2DA] dark:border-zinc-700 bg-white dark:bg-zinc-800 px-2 py-0.5 text-[10px] font-mono text-[#4B5563] dark:text-zinc-300">
                {app.hostLabel}
              </span>
            </div>
            <p className="text-[11px] text-[#4B5563] dark:text-zinc-400 truncate">
              {app.tagline}
            </p>
          </div>
        </div>

        <div className="flex items-center gap-1.5 sm:gap-2 flex-wrap">
          {/* Universe Switcher Pills */}
          <div className="inline-flex items-center rounded-full border border-[#E7E2DA] dark:border-zinc-700 bg-white dark:bg-zinc-950 p-0.5 text-[11px] font-bold">
            <button
              type="button"
              onClick={() => {
                setIsFullscreen(false)
                forceScrollWindowToTop()
                onSwitchApp("powerapps")
              }}
              className="inline-flex items-center gap-1 rounded-full px-2.5 py-1 text-[#6D28D9] hover:text-[#4C1D95] dark:text-violet-300 dark:hover:text-white transition-colors cursor-pointer"
              title="Back to ConnectLn Forge Hub"
            >
              <span>📁 ConnectLn Forge</span>
            </button>
            <button
              type="button"
              onClick={() => {
                setIsFullscreen(false)
                forceScrollWindowToTop()
                onSwitchApp("home")
              }}
              className="inline-flex items-center gap-1 rounded-full px-2.5 py-1 text-[#4B5563] hover:text-[#0B1F3A] dark:text-zinc-300 dark:hover:text-white transition-colors cursor-pointer"
              title="Back to ConnectLn Home"
            >
              <House className="h-3.5 w-3.5" />
              <span className="hidden md:inline">ConnectLn Home</span>
            </button>
            <button
              type="button"
              onClick={() => {
                forceScrollWindowToTop()
                if (appId === "noctissocial") {
                  setIframeKey((prev) => prev + 1)
                } else {
                  onSwitchApp("noctissocial")
                }
              }}
              className={`inline-flex items-center gap-1 rounded-full px-2.5 py-1 transition-colors cursor-pointer ${
                appId === "noctissocial"
                  ? "bg-fuchsia-600 text-white shadow-2xs"
                  : "text-[#4B5563] hover:text-[#0B1F3A] dark:text-zinc-300 dark:hover:text-white"
              }`}
              title="Noctis Social (https://noctis.social)"
            >
              <PlayCircle className="h-3.5 w-3.5" />
              <span>Noctis Social</span>
            </button>
            <button
              type="button"
              onClick={() => {
                forceScrollWindowToTop()
                if (appId === "noctisclinic") {
                  setIframeKey((prev) => prev + 1)
                } else {
                  onSwitchApp("noctisclinic")
                }
              }}
              className={`inline-flex items-center gap-1 rounded-full px-2.5 py-1 transition-colors cursor-pointer ${
                appId === "noctisclinic"
                  ? "bg-cyan-600 text-white shadow-2xs"
                  : "text-[#4B5563] hover:text-[#0B1F3A] dark:text-zinc-300 dark:hover:text-white"
              }`}
              title="Noctis Clinic (https://www.dstrike.app/noctis)"
            >
              <Zap className="h-3.5 w-3.5" />
              <span>Noctis Clinic</span>
            </button>
          </div>

          <button
            type="button"
            onClick={() => {
              setIsLoading(true)
              forceScrollWindowToTop()
              setIframeKey((prev) => prev + 1)
            }}
            className="inline-flex h-8 w-8 items-center justify-center rounded-xl border border-[#E7E2DA] dark:border-zinc-700 bg-white dark:bg-zinc-900 text-[#0B1F3A] dark:text-zinc-200 hover:bg-[#F3EFE8] dark:hover:bg-zinc-800 transition-colors cursor-pointer"
            title={`Reload ${app.name}`}
            aria-label={`Reload ${app.name}`}
          >
            <RefreshCw className="h-3.5 w-3.5" />
          </button>

          <button
            type="button"
            onClick={() => setIsFullscreen((prev) => !prev)}
            className="inline-flex h-8 w-8 items-center justify-center rounded-xl border border-[#E7E2DA] dark:border-zinc-700 bg-white dark:bg-zinc-900 text-[#0B1F3A] dark:text-zinc-200 hover:bg-[#F3EFE8] dark:hover:bg-zinc-800 transition-colors cursor-pointer"
            title={isFullscreen ? "Exit Fullscreen" : "Fullscreen"}
            aria-label={isFullscreen ? "Exit Fullscreen" : "Fullscreen"}
          >
            {isFullscreen ? (
              <Minimize2 className="h-3.5 w-3.5" />
            ) : (
              <Maximize2 className="h-3.5 w-3.5" />
            )}
          </button>

          <a
            href={app.url}
            target="_blank"
            rel="noopener noreferrer"
            className="inline-flex items-center gap-1 rounded-xl border border-[#0067B8]/30 bg-white dark:bg-zinc-900 px-2.5 py-1.5 text-[11px] font-bold text-[#0067B8] dark:text-sky-400 hover:bg-sky-50 dark:hover:bg-zinc-800 transition-colors shrink-0"
            title={`Open ${app.url} in a new tab`}
          >
            <span className="hidden sm:inline">Open in New Tab</span>
            <ExternalLink className="h-3.5 w-3.5" />
          </a>
        </div>
      </div>

      {/* Dismissible Cross-App Sign-In Helper Bar */}
      {showAuthTip && (
        <div className="flex flex-wrap items-center justify-between gap-2 px-3 sm:px-4 py-2 bg-amber-50/90 dark:bg-amber-950/35 border-b border-amber-200/80 dark:border-amber-800/60 text-xs text-amber-950 dark:text-amber-100 shrink-0">
          <p className="text-[11.5px] font-medium leading-snug flex-1 min-w-0">
            {appId === "noctisclinic"
              ? "Noctis Clinic uses its own separate login from ConnectLn. Use Instant Guest Access, Forgot password?, or sign in via a full tab if your browser restricts embedded cookies."
              : "Noctis Social uses its own account session. If sign-in cookies are restricted inside the embedded frame, open it in a full tab."}
          </p>
          <div className="flex items-center gap-1.5 shrink-0">
            <a
              href={app.url}
              target="_blank"
              rel="noopener noreferrer"
              className="inline-flex items-center gap-1 rounded-lg bg-[#0B1F3A] hover:bg-[#163259] text-white px-2.5 py-1 text-[11px] font-bold transition-colors"
            >
              <span>{appId === "noctisclinic" ? "Sign in via Full Tab" : "Open Full Tab"}</span>
              <ExternalLink className="h-3 w-3" />
            </a>
            <button
              type="button"
              onClick={() => setShowAuthTip(false)}
              aria-label="Dismiss sign-in helper"
              className="rounded-lg p-1 text-amber-800 hover:bg-amber-200/60 dark:text-amber-200 dark:hover:bg-amber-900/60 cursor-pointer"
            >
              <X className="h-3.5 w-3.5" />
            </button>
          </div>
        </div>
      )}

      {/* Live Embedded App Viewport */}
      <div
        className={`relative w-full bg-white dark:bg-zinc-950 ${
          isFullscreen
            ? "flex-1 min-h-0"
            : "h-[calc(100dvh-175px)] lg:h-[calc(100dvh-136px)] min-h-[520px]"
        }`}
      >
        {isLoading && (
          <div className="absolute inset-0 z-10 flex flex-col items-center justify-center gap-2 bg-[#FAF7F2]/90 dark:bg-zinc-950/90 backdrop-blur-xs pointer-events-none">
            <Loader2 className="h-7 w-7 animate-spin text-[#0067B8]" />
            <p className="text-xs font-bold text-[#0B1F3A] dark:text-zinc-100">
              Loading {app.name} ({app.hostLabel}) inside ConnectLn 360...
            </p>
          </div>
        )}

        <iframe
          ref={iframeRef}
          key={`${app.id}-${iframeKey}`}
          src={app.url}
          title={`${app.name} — ConnectLn 360 Universe`}
          className="w-full h-full border-0 bg-white dark:bg-zinc-950"
          allow="camera; microphone; autoplay; clipboard-read; clipboard-write; fullscreen; picture-in-picture; display-capture"
          allowFullScreen
          onLoad={() => {
            setIsLoading(false)
            forceScrollWindowToTop()
            try {
              iframeRef.current?.contentWindow?.postMessage({ type: "SCROLL_TO_TOP" }, "*")
            } catch {}
          }}
        />
      </div>
    </section>
  )
}
