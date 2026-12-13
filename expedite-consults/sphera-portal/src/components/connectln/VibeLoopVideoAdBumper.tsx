"use client"

import React, { useEffect, useMemo, useRef, useState } from "react"
import { Volume2, VolumeX, Zap, ExternalLink } from "lucide-react"
import { useUnifiedSponsoredCatalog } from "@/lib/use-sponsored-catalog"
import {
  acquireSharedMobileVideo,
  isMobileAutoplayRestricted,
  prepareVideoForMobileAutoplay,
  releaseSharedMobileVideo,
  safeAutoPlayVideo,
  safeUnmuteVideo,
} from "@/lib/mobile-autoplay"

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
 * Full-length VibeLoop Market + Bazaar Marketplace video advert rendered inline inside
 * ConnectLn's cinema frame at mid-roll (50%) and right before the video ends.
 * Showcases BOTH VibeLoop Market and Bazaar Marketplace products across the full 205+ live catalog,
 * plays completely to natural completion (`onEnded`), and enables sound automatically.
 */
export function VibeLoopVideoAdBumper({
  phase,
  seedKey,
  playerId,
  onComplete,
}: VibeLoopVideoAdBumperProps) {
  const catalog = useUnifiedSponsoredCatalog()
  const [elapsed, setElapsed] = useState(0)
  const [totalDuration, setTotalDuration] = useState<number>(15)
  const [isMuted, setIsMuted] = useState(false)
  const userManuallyMutedRef = useRef(false)
  const videoRef = useRef<HTMLVideoElement | null>(null)
  const mobileHostRef = useRef<HTMLDivElement | null>(null)
  const [useSharedMobile, setUseSharedMobile] = useState(false)
  const bumperOwnerId = `bumper::${playerId}::${phase}::${seedKey}`
  const completedRef = useRef(false)

  useEffect(() => {
    setUseSharedMobile(isMobileAutoplayRestricted())
  }, [])
  const errorFallbackTimerRef = useRef<number | null>(null)
  const onCompleteRef = useRef(onComplete)
  onCompleteRef.current = onComplete

  // Lock the selected item for this ad break so background catalog hydration never swaps mid-commercial
  const initialSelection = useMemo(() => {
    const h = hashSeed(seedKey || "connectln")
    const vibeList = catalog.filter((it) => it.source !== "bazaar")
    const bazaarList = catalog.filter((it) => it.source === "bazaar")

    // Rotate 3 distinct commercials per video across Pre-Roll, Mid-Roll, and Pre-End, alternating VibeLoop Market & Bazaar Marketplace!
    const useBazaar =
      bazaarList.length > 0 &&
      ((phase === "preroll" && h % 2 === 0) ||
        (phase === "midroll" && h % 2 === 1) ||
        (phase === "endroll" && h % 2 === 0))

    const phaseOffset = phase === "preroll" ? 0 : phase === "midroll" ? 7 : 17

    if (useBazaar) {
      const idx = (h + phaseOffset) % bazaarList.length
      return bazaarList[idx]
    }
    if (vibeList.length > 0) {
      const idx = (h + phaseOffset) % vibeList.length
      return vibeList[idx]
    }
    return catalog[(h + phaseOffset) % Math.max(1, catalog.length)]
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [seedKey, phase])

  const item = initialSelection
  const isBazaar = item?.source === "bazaar"
  const platformLabel = item?.sourceLabel || (isBazaar ? "Bazaar Marketplace" : "VibeLoop Market")

  const finishOnce = () => {
    if (completedRef.current) return
    completedRef.current = true
    if (typeof window !== "undefined") {
      const w = window as unknown as { __connectlnActiveBumperPlayerId?: string }
      if (w.__connectlnActiveBumperPlayerId === playerId) {
        w.__connectlnActiveBumperPlayerId = ""
      }
    }
    if (errorFallbackTimerRef.current) {
      window.clearTimeout(errorFallbackTimerRef.current)
      errorFallbackTimerRef.current = null
    }
    onCompleteRef.current()
  }

  // Always attempt full unmuted audio playback FIRST; on mobile/iPhone reuse the single pre-unlocked `<video>` element
  // so every commercial plays 100% completely to natural `onEnded` WITH SOUND ON without ever being cut off!
  useEffect(() => {
    completedRef.current = false
    userManuallyMutedRef.current = false
    setElapsed(0)
    setTotalDuration(15)

    if (!item) return

    if (typeof window !== "undefined") {
      const w = window as unknown as {
        __connectlnActiveBumperPlayerId?: string
        __noctisSharedAudioEl?: HTMLAudioElement
      }
      w.__connectlnActiveBumperPlayerId = playerId
      // Pause any lingering Noctis interpreter voice while the commercial plays so nothing talks over or mutes the advert
      if (w.__noctisSharedAudioEl instanceof HTMLAudioElement && !w.__noctisSharedAudioEl.paused) {
        try {
          w.__noctisSharedAudioEl.pause()
        } catch {}
      }
    }

    const callSilent = Boolean(
      typeof window !== "undefined" &&
        (window as unknown as { __connectlnCallSilenceActive?: boolean })
          .__connectlnCallSilenceActive
    )

    if (useSharedMobile) {
      const host = mobileHostRef.current
      if (!host) return
      const sharedVid = acquireSharedMobileVideo({
        ownerId: bumperOwnerId,
        host,
        src: item.videoUrl,
        poster: item.posterUrl,
        controls: false,
        loop: false,
        className: "h-full w-full object-contain bg-black",
        wantMuted: callSilent,
        playerId,
        isBumper: true,
        callbacks: {
          onLoadedMetadata: (vid) => {
            const d = vid.duration
            if (Number.isFinite(d) && d > 0) setTotalDuration(d)
          },
          onTimeUpdate: (vid) => {
            setElapsed(vid.currentTime || 0)
            if (Number.isFinite(vid.duration) && vid.duration > 0) {
              setTotalDuration(vid.duration)
            }
          },
          onEnded: finishOnce,
          onError: () => {
            if (!errorFallbackTimerRef.current) {
              errorFallbackTimerRef.current = window.setTimeout(() => {
                finishOnce()
              }, 4000)
            }
          },
          onMuteChange: (muted) => setIsMuted(muted),
        },
      })
      videoRef.current = sharedVid
    } else {
      const v = videoRef.current
      if (!v) return
      v.currentTime = 0
      safeAutoPlayVideo(v, {
        wantMuted: callSilent,
        shouldStillPlay: () => !completedRef.current,
        onMuteChange: (muted) => setIsMuted(muted),
        onPlaying: (muted) => {
          setIsMuted(muted)
          if (!muted && typeof window !== "undefined") {
            ;(window as unknown as { __connectlnAudioUnlocked?: boolean }).__connectlnAudioUnlocked = true
          }
        },
      })
    }

    const unmuteOnGesture = (evt: Event) => {
      if (
        typeof window !== "undefined" &&
        (window as unknown as { __connectlnModalVideoActive?: boolean }).__connectlnModalVideoActive &&
        playerId !== "noctis-frontiers-modal-player" &&
        !playerId.startsWith("cln-staged-modal-")
      ) {
        return
      }
      if (
        evt.target instanceof Element &&
        evt.target.closest("[data-vibeloop-mute-btn='true']")
      ) {
        return
      }
      if (
        isMobileAutoplayRestricted() &&
        (evt.type === "touchstart" || evt.type === "pointerdown")
      ) {
        return
      }
      if (userManuallyMutedRef.current || callSilent) return
      const el = videoRef.current
      if (!el) return
      safeUnmuteVideo(el, {
        shouldStayMuted: () => userManuallyMutedRef.current || callSilent,
        onMuteChange: (muted) => setIsMuted(muted),
      })
    }

    window.addEventListener("pointerdown", unmuteOnGesture, { passive: true })
    window.addEventListener("click", unmuteOnGesture, { passive: true })
    window.addEventListener("keydown", unmuteOnGesture, { passive: true })
    window.addEventListener("connectln:audio-unlocked", unmuteOnGesture)

    return () => {
      if (typeof window !== "undefined") {
        const w = window as unknown as { __connectlnActiveBumperPlayerId?: string }
        if (w.__connectlnActiveBumperPlayerId === playerId) {
          w.__connectlnActiveBumperPlayerId = ""
        }
      }
      window.removeEventListener("pointerdown", unmuteOnGesture)
      window.removeEventListener("click", unmuteOnGesture)
      window.removeEventListener("keydown", unmuteOnGesture)
      window.removeEventListener("connectln:audio-unlocked", unmuteOnGesture)
      if (useSharedMobile) {
        releaseSharedMobileVideo(bumperOwnerId)
      }
      if (errorFallbackTimerRef.current) {
        window.clearTimeout(errorFallbackTimerRef.current)
        errorFallbackTimerRef.current = null
      }
    }
  }, [bumperOwnerId, item?.posterUrl, item?.videoUrl, phase, playerId, seedKey, useSharedMobile])

  if (!item) return null

  const remaining = Math.max(0, Math.ceil(totalDuration - elapsed))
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
      {/* Instant Poster Backdrop (eliminates black flash while commercial MP4 buffers) */}
      {item.posterUrl && (
        <img
          src={item.posterUrl}
          alt={item.title}
          className="pointer-events-none absolute inset-0 h-full w-full object-contain bg-black"
        />
      )}

      {/* Full-Length VibeLoop / Bazaar Commercial Video — Plays Completely to onEnded with Sound On */}
      {useSharedMobile ? (
        <div
          ref={mobileHostRef}
          className="absolute inset-0 h-full w-full"
        />
      ) : (
        <video
          ref={videoRef}
          src={item.videoUrl}
          poster={item.posterUrl}
          data-connectln-player-id={playerId}
          data-connectln-bumper="true"
          autoPlay
          muted={isMuted}
          playsInline
          preload="auto"
          onCanPlay={(e) => {
            const v = e.currentTarget
            const silentNow = Boolean(
              typeof window !== "undefined" &&
                (window as unknown as { __connectlnCallSilenceActive?: boolean })
                  .__connectlnCallSilenceActive
            )
            if (v.paused && !completedRef.current) {
              safeAutoPlayVideo(v, {
                wantMuted: silentNow || userManuallyMutedRef.current,
                shouldStillPlay: () => !completedRef.current,
                onMuteChange: (muted) => setIsMuted(muted),
              })
            }
          }}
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
            if (!errorFallbackTimerRef.current) {
              errorFallbackTimerRef.current = window.setTimeout(() => {
                finishOnce()
              }, 4000)
            }
          }}
          className="absolute inset-0 h-full w-full object-contain"
        />
      )}

      {/* Subtle Dark Gradients Top & Bottom for Crisp Readability */}
      <div className="pointer-events-none absolute inset-x-0 top-0 h-16 bg-gradient-to-b from-black/75 to-transparent" />
      <div className="pointer-events-none absolute inset-x-0 bottom-0 h-24 bg-gradient-to-t from-black/85 via-black/45 to-transparent" />

      {/* Top Row: Subtle Sponsored Tag + Live Countdown + Sound Toggle */}
      <div className="relative z-10 flex items-center justify-between gap-2 px-3 pt-2.5">
        <div className="inline-flex items-center gap-1.5 rounded-full bg-black/70 border border-white/20 px-2.5 py-1 text-[10.5px] font-bold text-white backdrop-blur-xs">
          <span
            className={`inline-flex h-4 px-1 items-center justify-center rounded text-[9px] font-black ${
              isBazaar ? "bg-[#b85c38] text-white" : "bg-amber-400 text-black"
            }`}
          >
            Ad
          </span>
          <span>
            {platformLabel} · {phase === "preroll" ? "Video starts in" : phase === "endroll" ? "Finishes in" : "Resuming in"} {remaining}s
          </span>
        </div>

        <button
          type="button"
          data-vibeloop-mute-btn="true"
          onClick={() => {
            const v = videoRef.current
            const nextMuted = !isMuted
            userManuallyMutedRef.current = nextMuted
            setIsMuted(nextMuted)
            if (v) {
              v.muted = nextMuted
              v.volume = nextMuted ? 0 : 1
              if (!nextMuted && v.paused && !v.ended) {
                v.play().catch(() => {})
              }
            }
          }}
          aria-label={isMuted ? "Enable ad sound" : "Mute ad sound"}
          className="inline-flex items-center gap-1 rounded-full bg-black/75 hover:bg-black/90 border border-white/25 px-2.5 py-1 text-[11px] font-bold text-white cursor-pointer transition-colors backdrop-blur-xs"
        >
          {isMuted ? (
            <>
              <VolumeX className="h-3.5 w-3.5 text-amber-300" />
              <span>Tap for Sound</span>
            </>
          ) : (
            <>
              <Volume2 className="h-3.5 w-3.5 text-emerald-400" />
              <span>Sound On</span>
            </>
          )}
        </button>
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
              <span>{isBazaar ? "Bazaar" : "VibeLoop"}</span>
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
          className={`h-full transition-[width] duration-150 ease-linear ${
            isBazaar ? "bg-[#d97742]" : "bg-amber-400"
          }`}
          style={{ width: `${pct}%` }}
        />
      </div>
    </div>
  )
}
