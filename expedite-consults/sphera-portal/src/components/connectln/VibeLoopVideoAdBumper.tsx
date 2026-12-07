"use client"

import React, { useEffect, useMemo, useRef, useState } from "react"
import { Volume2, VolumeX, Zap, SkipForward, ExternalLink } from "lucide-react"
import { VIBELOOP_SPONSORED_ITEMS } from "@/lib/vibeloop-sponsored-ads"

interface VibeLoopVideoAdBumperProps {
  phase: "midroll" | "endroll" | "preroll"
  seedKey: string
  playerId: string
  skipAfterSeconds?: number
  preferMuted?: boolean
  onComplete: () => void
}

function hashSeed(input: string): number {
  let h = 0
  for (let i = 0; i < input.length; i++) {
    h = (h * 31 + input.charCodeAt(i)) | 0
  }
  return Math.abs(h)
}

/**
 * Full-length VibeLoop Market video advert rendered inline inside ConnectLn's cinema frame
 * before a video starts (pre-roll) and right before it ends (pre-end).
 * Plays the entire commercial to completion (`onEnded`), with an optional Skip Ad button after 5s.
 */
export function VibeLoopVideoAdBumper({
  phase,
  seedKey,
  playerId,
  skipAfterSeconds = 5,
  preferMuted = false,
  onComplete,
}: VibeLoopVideoAdBumperProps) {
  const [elapsed, setElapsed] = useState(0)
  const [totalDuration, setTotalDuration] = useState<number>(12)
  const [isMuted, setIsMuted] = useState(preferMuted)
  const videoRef = useRef<HTMLVideoElement | null>(null)
  const completedRef = useRef(false)
  const errorFallbackTimerRef = useRef<number | null>(null)
  const onCompleteRef = useRef(onComplete)
  onCompleteRef.current = onComplete

  const item = useMemo(() => {
    const baseIdx = hashSeed(seedKey || "connectln") % VIBELOOP_SPONSORED_ITEMS.length
    const offset = phase === "endroll" ? 5 : 0
    return VIBELOOP_SPONSORED_ITEMS[(baseIdx + offset) % VIBELOOP_SPONSORED_ITEMS.length]
  }, [seedKey, phase])

  const finishOnce = () => {
    if (completedRef.current) return
    completedRef.current = true
    if (errorFallbackTimerRef.current) {
      window.clearTimeout(errorFallbackTimerRef.current)
      errorFallbackTimerRef.current = null
    }
    onCompleteRef.current()
  }

  // Start full advert video cleanly (respecting browser autoplay policy & call silence)
  useEffect(() => {
    completedRef.current = false
    setElapsed(0)
    setTotalDuration(12)

    const v = videoRef.current
    if (!v) return
    const callSilent = Boolean(
      typeof window !== "undefined" &&
        (window as unknown as { __connectlnCallSilenceActive?: boolean })
          .__connectlnCallSilenceActive
    )
    const audioUnlocked = Boolean(
      typeof window !== "undefined" &&
        (window as unknown as { __connectlnAudioUnlocked?: boolean }).__connectlnAudioUnlocked
    )
    const startMuted = preferMuted || callSilent || !audioUnlocked
    v.muted = startMuted
    v.volume = startMuted ? 0 : 0.85
    setIsMuted(startMuted)
    v.currentTime = 0
    v.play().catch(() => {
      if (!videoRef.current) return
      videoRef.current.muted = true
      videoRef.current.volume = 0
      setIsMuted(true)
      videoRef.current.play().catch(() => {})
    })

    return () => {
      if (errorFallbackTimerRef.current) {
        window.clearTimeout(errorFallbackTimerRef.current)
        errorFallbackTimerRef.current = null
      }
    }
  }, [item.videoUrl, preferMuted, phase, seedKey])

  const remaining = Math.max(0, Math.ceil(totalDuration - elapsed))
  const canSkip = elapsed >= skipAfterSeconds
  const pct =
    totalDuration > 0 ? Math.min(100, Math.max(0, (elapsed / totalDuration) * 100)) : 0

  const utmSuffix =
    phase === "midroll"
      ? "&utm_medium=video_midroll"
      : phase === "preroll"
        ? "&utm_medium=video_preroll"
        : "&utm_medium=video_endroll"

  return (
    <div
      data-testid={`vibeloop-bumper-${phase}`}
      className="absolute inset-0 z-30 flex flex-col justify-between bg-black overflow-hidden select-none"
      onClick={(e) => e.stopPropagation()}
    >
      {/* Full-Length VibeLoop Commercial Video — Plays Completely to onEnded */}
      <video
        ref={videoRef}
        src={item.videoUrl}
        poster={item.posterUrl}
        data-connectln-player-id={playerId}
        data-connectln-bumper="true"
        playsInline
        muted={isMuted}
        preload="auto"
        onLoadedMetadata={(e) => {
          const d = e.currentTarget.duration
          if (Number.isFinite(d) && d > 0) {
            setTotalDuration(d)
          }
        }}
        onTimeUpdate={(e) => {
          const v = e.currentTarget
          setElapsed(v.currentTime || 0)
          if (Number.isFinite(v.duration) && v.duration > 0) {
            setTotalDuration(v.duration)
          }
        }}
        onEnded={finishOnce}
        onError={() => {
          // Only fall back if the ad video stream itself fails to load
          if (!errorFallbackTimerRef.current) {
            errorFallbackTimerRef.current = window.setTimeout(() => {
              finishOnce()
            }, 4000)
          }
        }}
        className="absolute inset-0 h-full w-full object-contain bg-black"
      />

      {/* Subtle Dark Gradients Top & Bottom for Crisp Readability */}
      <div className="pointer-events-none absolute inset-x-0 top-0 h-16 bg-gradient-to-b from-black/75 to-transparent" />
      <div className="pointer-events-none absolute inset-x-0 bottom-0 h-24 bg-gradient-to-t from-black/85 via-black/45 to-transparent" />

      {/* Top Row: Subtle Sponsored Tag + Mute & Countdown / Skip Pill */}
      <div className="relative z-10 flex items-center justify-between gap-2 px-3 pt-2.5">
        <div className="inline-flex items-center gap-1.5 rounded-full bg-black/70 border border-white/20 px-2.5 py-1 text-[10.5px] font-bold text-white backdrop-blur-xs">
          <span className="inline-flex h-4 w-4 items-center justify-center rounded bg-amber-400 text-black text-[9px] font-black">
            Ad
          </span>
          <span>
            VibeLoop Market · {phase === "preroll" ? "Video starts in" : "Resuming in"} {remaining}s
          </span>
        </div>

        <div className="flex items-center gap-1.5">
          <button
            type="button"
            onClick={() => {
              const v = videoRef.current
              const nextMuted = !isMuted
              setIsMuted(nextMuted)
              if (v) {
                v.muted = nextMuted
                v.volume = nextMuted ? 0 : 0.85
              }
            }}
            aria-label={isMuted ? "Unmute VibeLoop ad" : "Mute VibeLoop ad"}
            className="inline-flex h-7 w-7 items-center justify-center rounded-full bg-black/70 hover:bg-black/90 border border-white/20 text-white cursor-pointer transition-colors"
          >
            {isMuted ? (
              <VolumeX className="h-3.5 w-3.5 text-amber-300" />
            ) : (
              <Volume2 className="h-3.5 w-3.5 text-emerald-400" />
            )}
          </button>

          <button
            type="button"
            disabled={!canSkip}
            onClick={finishOnce}
            data-testid={`vibeloop-bumper-skip-${phase}`}
            className={`inline-flex items-center gap-1 rounded-full px-3 py-1 text-[11px] font-extrabold border backdrop-blur-xs transition-colors ${
              canSkip
                ? "bg-white text-zinc-950 border-white hover:bg-zinc-100 cursor-pointer shadow-sm"
                : "bg-black/65 text-zinc-300 border-white/20 cursor-default"
            }`}
          >
            <span>
              {canSkip
                ? "Skip Ad"
                : `Skip in ${Math.max(1, Math.ceil(skipAfterSeconds - elapsed))}s`}
            </span>
            {canSkip && <SkipForward className="h-3 w-3" />}
          </button>
        </div>
      </div>

      {/* Bottom Row: Compact Shoppable Product Pill + 1-Click Stripe Buy Now */}
      <div className="relative z-10 px-3 pb-3">
        <div className="flex flex-wrap items-center justify-between gap-2 rounded-xl bg-black/75 border border-white/15 px-3 py-2 backdrop-blur-md">
          <div className="flex items-center gap-2.5 min-w-0 flex-1">
            <img
              src={item.thumbUrl}
              alt={item.title}
              className="h-9 w-9 rounded-lg object-cover border border-white/20 shrink-0"
            />
            <div className="min-w-0">
              <p className="text-xs font-bold text-white truncate leading-tight">
                {item.title}
              </p>
              <p className="text-[10.5px] text-zinc-300 flex items-center gap-1.5 truncate">
                <span className="font-extrabold text-amber-300">{item.price}</span>
                <span>·</span>
                <span>Code {item.promoCode} (10% off)</span>
              </p>
            </div>
          </div>

          <div className="flex items-center gap-1.5 shrink-0">
            <a
              href={`${item.vibeloopUrl}${utmSuffix}`}
              target="_blank"
              rel="noopener noreferrer"
              className="hidden sm:inline-flex items-center gap-1 rounded-full border border-white/25 bg-white/10 hover:bg-white/20 px-2.5 py-1 text-[11px] font-bold text-white transition-colors"
            >
              <span>VibeLoop</span>
              <ExternalLink className="h-3 w-3" />
            </a>
            <a
              href={`${item.quickBuyUrl}${utmSuffix}`}
              target="_blank"
              rel="noopener noreferrer"
              className="inline-flex items-center gap-1 rounded-full bg-[#0A66C2] hover:bg-[#004182] px-3 py-1 text-[11px] font-extrabold text-white transition-colors shadow-sm"
            >
              <Zap className="h-3 w-3" />
              <span>Buy Now</span>
            </a>
          </div>
        </div>
      </div>

      {/* Slim Progress Bar Along Bottom Edge */}
      <div className="relative z-10 h-[3px] w-full bg-white/20">
        <div
          className="h-full bg-amber-400 transition-[width] duration-150 ease-linear"
          style={{ width: `${pct}%` }}
        />
      </div>
    </div>
  )
}
