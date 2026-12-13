"use client"

import React, { useState, useRef, useEffect } from "react"
import {
  ShoppingBag,
  ExternalLink,
  Volume2,
  VolumeX,
  X,
  ChevronRight,
  Zap,
  Play,
} from "lucide-react"
import { type VibeLoopSponsoredItem } from "@/lib/vibeloop-sponsored-ads"
import { useUnifiedSponsoredCatalog } from "@/lib/use-sponsored-catalog"
import {
  acquireSharedMobileVideo,
  isMobileAutoplayRestricted,
  prepareVideoForMobileAutoplay,
  releaseSharedMobileVideo,
  safeAutoPlayVideo,
  safeUnmuteVideo,
} from "@/lib/mobile-autoplay"

interface VibeLoopSponsoredCardProps {
  variant?: "feed" | "sidebar"
  adIndex?: number
}

/**
 * Clean, understated LinkedIn-style Promoted card for BOTH VibeLoop Market & Bazaar Marketplace
 * (rotates seamlessly across all 205+ unified catalog products without cluttering ConnectLn).
 */
export function VibeLoopSponsoredCard({
  variant = "feed",
  adIndex = 0,
}: VibeLoopSponsoredCardProps) {
  const catalog = useUnifiedSponsoredCatalog()
  const [dismissed, setDismissed] = useState(false)
  const [currentIdx, setCurrentIdx] = useState(() => Math.abs(adIndex))
  const [isMuted, setIsMuted] = useState(false)
  const [isPlaying, setIsPlaying] = useState(false)
  const [isInView, setIsInView] = useState(false)
  const userManuallyMutedRef = useRef(false)
  const inViewRef = useRef(false)
  const videoRef = useRef<HTMLVideoElement | null>(null)
  const mobileHostRef = useRef<HTMLDivElement | null>(null)
  const [useSharedMobile, setUseSharedMobile] = useState(false)
  const cardRef = useRef<HTMLDivElement | null>(null)
  const ownerIdRef = useRef(`sponsored::${adIndex}::${Math.random().toString(36).slice(2, 8)}`)

  useEffect(() => {
    setUseSharedMobile(isMobileAutoplayRestricted())
  }, [])

  const item: VibeLoopSponsoredItem =
    catalog[currentIdx % Math.max(1, catalog.length)]

  const isBazaar = item?.source === "bazaar"
  const platformLabel = item?.sourceLabel || (isBazaar ? "Bazaar Marketplace" : "VibeLoop Market")
  const secondaryCtaLabel = isBazaar ? "Bazaar Store" : "VibeLoop"

  // Auto-play with sound enabled automatically while the in-feed sponsored card is visibly in viewport.
  // On mobile/iPhone, reuses the single pre-unlocked `<video>` element so every sponsored product card plays WITH SOUND!
  useEffect(() => {
    if (variant !== "feed" || dismissed || !item) return
    const el = cardRef.current
    if (!el || typeof IntersectionObserver === "undefined") return

    const ownerId = ownerIdRef.current
    const minRatio = isMobileAutoplayRestricted() ? 0.35 : 0.45

    const startCardVideo = () => {
      if (useSharedMobile) {
        const host = mobileHostRef.current
        if (!host) return
        const sharedVid = acquireSharedMobileVideo({
          ownerId,
          host,
          src: item.videoUrl,
          poster: item.posterUrl,
          controls: false,
          loop: true,
          className: "w-full h-full max-h-[380px] object-contain cursor-pointer bg-black",
          wantMuted: userManuallyMutedRef.current,
          callbacks: {
            onPlay: () => setIsPlaying(true),
            onPause: () => setIsPlaying(false),
            onMuteChange: (muted) => setIsMuted(muted),
            onRevoked: () => {
              setIsPlaying(false)
              videoRef.current = null
            },
          },
        })
        videoRef.current = sharedVid
      } else {
        const vid = videoRef.current
        if (!vid) return
        prepareVideoForMobileAutoplay(vid, userManuallyMutedRef.current)
        safeAutoPlayVideo(vid, {
          wantMuted: userManuallyMutedRef.current,
          shouldStillPlay: () => inViewRef.current,
          onMuteChange: (muted) => setIsMuted(muted),
          onPlaying: (muted) => {
            setIsMuted(muted)
            setIsPlaying(true)
          },
        })
      }
    }

    const stopCardVideo = () => {
      if (useSharedMobile) {
        releaseSharedMobileVideo(ownerId)
        videoRef.current = null
      } else if (videoRef.current) {
        videoRef.current.pause()
      }
      setIsPlaying(false)
    }

    const obs = new IntersectionObserver(
      (entries) => {
        const entry = entries[0]
        if (!entry) return
        if (entry.isIntersecting && entry.intersectionRatio >= minRatio) {
          inViewRef.current = true
          setIsInView(true)
          if (useSharedMobile) {
            startCardVideo()
          }
        } else {
          inViewRef.current = false
          stopCardVideo()
          if (!entry.isIntersecting || entry.intersectionRatio < 0.2) {
            setIsInView(false)
          }
        }
      },
      { rootMargin: "0px", threshold: [0, 0.2, 0.35, 0.45, 0.65] }
    )
    obs.observe(el)

    const unmuteIfInView = (evt: Event) => {
      if (
        evt.target instanceof Element &&
        evt.target.closest("[data-sponsored-mute-btn='true']")
      ) {
        return
      }
      if (
        isMobileAutoplayRestricted() &&
        (evt.type === "touchstart" || evt.type === "pointerdown")
      ) {
        return
      }
      if (!inViewRef.current || userManuallyMutedRef.current) return
      const v = videoRef.current
      if (!v) return
      safeUnmuteVideo(v, {
        shouldStayMuted: () => userManuallyMutedRef.current || !inViewRef.current,
        onMuteChange: (muted) => setIsMuted(muted),
        onPlaying: (muted) => {
          setIsMuted(muted)
          setIsPlaying(true)
        },
      })
    }

    window.addEventListener("click", unmuteIfInView, { passive: true })
    window.addEventListener("connectln:audio-unlocked", unmuteIfInView)

    return () => {
      inViewRef.current = false
      obs.disconnect()
      if (useSharedMobile) {
        releaseSharedMobileVideo(ownerId)
      }
      window.removeEventListener("click", unmuteIfInView)
      window.removeEventListener("connectln:audio-unlocked", unmuteIfInView)
    }
  }, [variant, dismissed, currentIdx, item?.posterUrl, item?.videoUrl, useSharedMobile])

  // Trigger desktop HTML5 autoplay cleanly in an effect when the visible <video> mounts
  useEffect(() => {
    if (variant !== "feed" || useSharedMobile || !isInView || !item) return
    const el = videoRef.current
    if (!el) return
    prepareVideoForMobileAutoplay(el, userManuallyMutedRef.current)
    safeAutoPlayVideo(el, {
      wantMuted: userManuallyMutedRef.current,
      shouldStillPlay: () => inViewRef.current,
      onMuteChange: (muted) => setIsMuted(muted),
      onPlaying: (muted) => {
        setIsMuted(muted)
        setIsPlaying(true)
      },
    })
  }, [variant, useSharedMobile, isInView, item?.videoUrl])

  if (dismissed || !item) return null

  // ─── COMPACT DESKTOP RIGHT-SIDEBAR PROMOTED PICK (Bazaar + VibeLoop Rotation) ───
  if (variant === "sidebar") {
    return (
      <div
        data-testid="vibeloop-sidebar-sponsored"
        className="mt-3 rounded-xl border border-zinc-200/90 dark:border-zinc-800 bg-white dark:bg-zinc-900 p-3.5 shadow-xs space-y-2.5"
      >
        <div className="flex items-center justify-between gap-2">
          <div className="flex items-center gap-1.5 min-w-0">
            <span
              className={`inline-flex h-5 w-5 items-center justify-center rounded-md text-[10px] font-black shrink-0 ${
                isBazaar
                  ? "bg-[#b85c38] text-white"
                  : "bg-zinc-900 dark:bg-zinc-100 text-white dark:text-zinc-900"
              }`}
            >
              {isBazaar ? "B" : "V"}
            </span>
            <span className="text-[11px] font-bold text-zinc-500 dark:text-zinc-400 truncate">
              Promoted · {platformLabel}
            </span>
          </div>
          <div className="flex items-center gap-1 shrink-0">
            <button
              type="button"
              onClick={() => setCurrentIdx((prev) => (prev + 1) % catalog.length)}
              title="Next Bazaar / VibeLoop pick"
              className="rounded-md px-1.5 py-0.5 text-[10px] font-semibold text-zinc-500 hover:text-zinc-900 dark:hover:text-zinc-100 hover:bg-zinc-100 dark:hover:bg-zinc-800 transition-colors cursor-pointer inline-flex items-center gap-0.5"
            >
              <span>Next</span>
              <ChevronRight className="h-3 w-3" />
            </button>
            <button
              type="button"
              onClick={() => setDismissed(true)}
              aria-label="Hide promoted deal"
              className="rounded-md p-0.5 text-zinc-400 hover:text-zinc-700 dark:hover:text-zinc-200 hover:bg-zinc-100 dark:hover:bg-zinc-800 cursor-pointer"
            >
              <X className="h-3.5 w-3.5" />
            </button>
          </div>
        </div>

        <a
          href={item.quickBuyUrl}
          target="_blank"
          rel="noopener noreferrer"
          className="group flex items-center gap-3 rounded-lg p-1 -m-1 hover:bg-zinc-50 dark:hover:bg-zinc-800/60 transition-colors"
        >
          <div className="relative h-16 w-16 rounded-lg overflow-hidden bg-zinc-100 dark:bg-zinc-800 shrink-0 border border-zinc-200/70 dark:border-zinc-700/70">
            <img
              src={item.thumbUrl}
              alt={item.title}
              className="h-full w-full object-cover group-hover:scale-105 transition-transform duration-300"
              loading="lazy"
            />
            <span className="absolute bottom-1 right-1 inline-flex h-4 w-4 items-center justify-center rounded-full bg-black/65 text-white">
              <Play className="h-2.5 w-2.5 fill-current" />
            </span>
          </div>
          <div className="min-w-0 flex-1 space-y-0.5">
            <p className="text-xs font-bold text-zinc-900 dark:text-zinc-100 line-clamp-2 leading-snug group-hover:text-[#0A66C2] dark:group-hover:text-sky-400">
              {item.title}
            </p>
            <div className="flex items-center gap-1.5 text-[11px]">
              <span className="font-extrabold text-zinc-900 dark:text-zinc-100">
                {item.price}
              </span>
              <span className="text-zinc-400">·</span>
              <span className="text-emerald-700 dark:text-emerald-400 font-semibold truncate">
                {item.badge}
              </span>
            </div>
            <p className="text-[10px] text-zinc-500 dark:text-zinc-400">
              Code{" "}
              <span className="font-mono font-bold text-zinc-700 dark:text-zinc-300">
                {item.promoCode}
              </span>{" "}
              · 10% off
            </p>
          </div>
        </a>

        <div className="flex items-center gap-2 pt-0.5">
          <a
            href={item.quickBuyUrl}
            target="_blank"
            rel="noopener noreferrer"
            className="flex-1 inline-flex items-center justify-center gap-1.5 rounded-full bg-[#0A66C2] hover:bg-[#004182] px-3 py-1.5 text-[11px] font-bold text-white transition-colors"
          >
            <Zap className="h-3 w-3" />
            <span>Quick Buy</span>
          </a>
          <a
            href={item.vibeloopUrl}
            target="_blank"
            rel="noopener noreferrer"
            className="inline-flex items-center justify-center gap-1 rounded-full border border-zinc-300 dark:border-zinc-700 hover:bg-zinc-50 dark:hover:bg-zinc-800 px-3 py-1.5 text-[11px] font-bold text-zinc-700 dark:text-zinc-200 transition-colors"
          >
            <span>{secondaryCtaLabel}</span>
            <ExternalLink className="h-3 w-3" />
          </a>
        </div>
      </div>
    )
  }

  // ─── NATIVE LINKEDIN-STYLE IN-FEED PROMOTED VIDEO CARD (VibeLoop & Bazaar) ───
  return (
    <article
      ref={cardRef}
      data-testid="vibeloop-feed-sponsored"
      className="bg-white dark:bg-zinc-900 border-y sm:border border-zinc-200/90 dark:border-zinc-800 sm:rounded-xl overflow-hidden shadow-xs"
    >
      {/* Subtle Native Header */}
      <div className="flex items-center justify-between gap-3 px-4 pt-3 pb-2">
        <div className="flex items-center gap-2.5 min-w-0">
          <div
            className={`flex h-10 w-10 items-center justify-center rounded-lg font-black text-sm shrink-0 border ${
              isBazaar
                ? "bg-[#b85c38] text-white border-[#a34e2e]"
                : "bg-[#1a1917] text-white border-zinc-800"
            }`}
          >
            {isBazaar ? "BZ" : "VL"}
          </div>
          <div className="min-w-0">
            <p className="text-sm font-bold text-zinc-900 dark:text-zinc-100 truncate leading-tight">
              {item.brand}
            </p>
            <p className="text-[11px] text-zinc-500 dark:text-zinc-400 flex items-center gap-1.5">
              <span>Promoted</span>
              <span>·</span>
              <span>{platformLabel} · Stripe Verified</span>
            </p>
          </div>
        </div>
        <div className="flex items-center gap-1 shrink-0">
          <button
            type="button"
            onClick={() => setCurrentIdx((prev) => (prev + 1) % catalog.length)}
            title="See next product"
            className="rounded-full px-2.5 py-1 text-[11px] font-semibold text-zinc-500 hover:text-zinc-900 dark:hover:text-zinc-100 hover:bg-zinc-100 dark:hover:bg-zinc-800 transition-colors cursor-pointer inline-flex items-center gap-0.5"
          >
            <span>Next</span>
            <ChevronRight className="h-3.5 w-3.5" />
          </button>
          <button
            type="button"
            onClick={() => setDismissed(true)}
            aria-label="Hide promoted post"
            title="Hide this promoted item"
            className="rounded-full p-1.5 text-zinc-400 hover:text-zinc-700 dark:hover:text-zinc-200 hover:bg-zinc-100 dark:hover:bg-zinc-800 transition-colors cursor-pointer"
          >
            <X className="h-4 w-4" />
          </button>
        </div>
      </div>

      {/* Concise 2-Line Copy */}
      <div className="px-4 pb-2.5">
        <p className="text-[13.5px] text-zinc-800 dark:text-zinc-200 leading-relaxed">
          {item.tagline}{" "}
          <span className="text-zinc-500 dark:text-zinc-400">
            Use code{" "}
            <strong className="font-mono text-zinc-800 dark:text-zinc-200">
              {item.promoCode}
            </strong>{" "}
            for 10% off.
          </span>
        </p>
      </div>

      {/* Clean Bounded Video Stage (Sound ON Automatically After First Tap via Shared Mobile Video!) */}
      <div className="relative bg-zinc-950 w-full flex items-center justify-center min-h-[220px] max-h-[380px] aspect-video overflow-hidden">
        {useSharedMobile ? (
          <>
            {item.posterUrl && (
              <img
                src={item.posterUrl}
                alt={item.title}
                className="absolute inset-0 h-full w-full object-contain bg-black"
              />
            )}
            <div
              ref={mobileHostRef}
              onClick={() => {
                const vid = videoRef.current
                if (!vid) return
                if (vid.muted) {
                  userManuallyMutedRef.current = false
                  vid.muted = false
                  vid.volume = 1
                  setIsMuted(false)
                  if (vid.paused) vid.play().then(() => setIsPlaying(true)).catch(() => {})
                  return
                }
                if (vid.paused) {
                  vid.play().then(() => setIsPlaying(true)).catch(() => {})
                } else {
                  vid.pause()
                  setIsPlaying(false)
                }
              }}
              className="relative z-[1] h-full w-full"
            />
          </>
        ) : !isInView ? (
          <div
            role="button"
            tabIndex={0}
            aria-label={`Play ${item.title}`}
            onClick={() => {
              inViewRef.current = true
              setIsInView(true)
            }}
            onKeyDown={(e) => {
              if (e.key === "Enter" || e.key === " ") {
                e.preventDefault()
                inViewRef.current = true
                setIsInView(true)
              }
            }}
            className="relative w-full bg-black cursor-pointer group"
          >
            <img
              src={item.posterUrl}
              alt={item.title}
              loading="lazy"
              className="w-full max-h-[380px] object-contain bg-black"
            />
          </div>
        ) : (
          <video
            ref={videoRef}
            key={item.videoUrl}
            src={item.videoUrl}
            poster={item.posterUrl}
            autoPlay
            muted={isMuted}
            loop
            playsInline
            preload="auto"
            onPlay={(e) => {
              setIsPlaying(true)
              const vid = e.currentTarget
              if (inViewRef.current && !userManuallyMutedRef.current && vid.muted) {
                safeUnmuteVideo(vid, {
                  shouldStayMuted: () => userManuallyMutedRef.current || !inViewRef.current,
                  onMuteChange: (muted) => setIsMuted(muted),
                })
              }
            }}
            onPlaying={(e) => {
              setIsPlaying(true)
              const vid = e.currentTarget
              if (inViewRef.current && !userManuallyMutedRef.current && vid.muted) {
                safeUnmuteVideo(vid, {
                  shouldStayMuted: () => userManuallyMutedRef.current || !inViewRef.current,
                  onMuteChange: (muted) => setIsMuted(muted),
                })
              }
            }}
            onPause={() => setIsPlaying(false)}
            onCanPlay={(e) => {
              const vid = e.currentTarget
              if (inViewRef.current && vid.paused) {
                safeAutoPlayVideo(vid, {
                  wantMuted: userManuallyMutedRef.current,
                  shouldStillPlay: () => inViewRef.current,
                  onMuteChange: (muted) => setIsMuted(muted),
                  onPlaying: (muted) => {
                    setIsMuted(muted)
                    setIsPlaying(true)
                  },
                })
              }
            }}
            onClick={() => {
              const vid = videoRef.current
              if (!vid) return
              if (vid.paused) {
                vid.play().then(() => setIsPlaying(true)).catch(() => {})
              } else {
                vid.pause()
                setIsPlaying(false)
              }
            }}
            className="w-full max-h-[380px] object-contain cursor-pointer"
          />
        )}

        <span className="pointer-events-none absolute top-2.5 left-3 rounded-full bg-black/65 backdrop-blur-xs px-2.5 py-0.5 text-[10.5px] font-bold text-white">
          {item.badge}
        </span>

        <button
          type="button"
          data-sponsored-mute-btn="true"
          onClick={(e) => {
            e.stopPropagation()
            const nextMuted = !isMuted
            userManuallyMutedRef.current = nextMuted
            setIsMuted(nextMuted)
            if (videoRef.current) {
              videoRef.current.muted = nextMuted
              videoRef.current.volume = nextMuted ? 0 : 1
              if (!nextMuted && videoRef.current.paused) {
                videoRef.current.play().then(() => setIsPlaying(true)).catch(() => {})
              }
            }
          }}
          aria-label={isMuted ? "Unmute video" : "Mute video"}
          className="absolute bottom-2.5 right-3 inline-flex items-center gap-1 rounded-full bg-black/70 hover:bg-black/85 px-2.5 py-1 text-[11px] font-semibold text-white transition-colors cursor-pointer"
        >
          {isMuted ? <VolumeX className="h-3.5 w-3.5" /> : <Volume2 className="h-3.5 w-3.5" />}
          <span>{isMuted ? "Sound off" : "Sound on"}</span>
        </button>

        {!isPlaying && (
          <button
            type="button"
            onClick={() => {
              const vid = videoRef.current
              if (!vid) return
              vid.play().then(() => setIsPlaying(true)).catch(() => {})
            }}
            aria-label="Play product video"
            className="absolute inset-0 m-auto flex h-12 w-12 items-center justify-center rounded-full bg-black/65 hover:bg-black/80 text-white transition-colors cursor-pointer"
          >
            <Play className="h-5 w-5 fill-current ml-0.5" />
          </button>
        )}
      </div>

      {/* LinkedIn-Style Clean Product CTA Footer Strip */}
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-2.5 px-4 py-3 bg-zinc-50/90 dark:bg-zinc-800/40 border-t border-zinc-200/80 dark:border-zinc-800">
        <div className="min-w-0">
          <p className="text-sm font-bold text-zinc-900 dark:text-zinc-100 truncate">
            {item.title}
          </p>
          <p className="text-xs text-zinc-600 dark:text-zinc-400 flex items-center gap-2">
            <span className="font-extrabold text-zinc-900 dark:text-zinc-100">{item.price}</span>
            <span>·</span>
            <span>Apple Pay &amp; Card · Free shipping $75+</span>
          </p>
        </div>

        <div className="flex items-center gap-2 shrink-0">
          <a
            href={item.vibeloopUrl}
            target="_blank"
            rel="noopener noreferrer"
            className="inline-flex items-center justify-center gap-1.5 rounded-full border border-zinc-300 dark:border-zinc-700 hover:bg-zinc-100 dark:hover:bg-zinc-800 px-3.5 py-1.5 text-xs font-bold text-zinc-700 dark:text-zinc-200 transition-colors"
          >
            <ShoppingBag className="h-3.5 w-3.5" />
            <span>{secondaryCtaLabel}</span>
          </a>
          <a
            href={item.quickBuyUrl}
            target="_blank"
            rel="noopener noreferrer"
            className="inline-flex items-center justify-center gap-1.5 rounded-full bg-[#0A66C2] hover:bg-[#004182] px-4 py-1.5 text-xs font-extrabold text-white transition-colors"
          >
            <Zap className="h-3.5 w-3.5" />
            <span>Quick Buy</span>
          </a>
        </div>
      </div>
    </article>
  )
}
