"use client"

import React, { useState, useRef, useEffect, useCallback, useMemo } from "react"
import {
  Play,
  Pause,
  ShieldCheck,
  Film,
  PlayCircle,
  RotateCcw,
  RotateCw,
  X,
  Maximize2,
  Minimize2,
  Volume2,
  VolumeX,
  ChevronLeft,
} from "lucide-react"
import { useLanguage } from "@/context/LanguageContext"
import { NoctisVideoInterpreterPopup } from "./NoctisVideoInterpreterPopup"
import { VibeLoopVideoAdBumper } from "./VibeLoopVideoAdBumper"
import type { LearnVideoSourceProvider } from "@/lib/skilled-trades-learn-by-doing-data"
import {
  stageConnectLnVideo,
  getConnectLnMoreVideosCatalog,
  extractPlayableYoutubeId,
  type StagedConnectLnVideo,
} from "@/lib/connectln-video-stage"
import { resolveGeminiOriginalForYoutubeId } from "@/lib/connectln-gemini-originals"
import { inferVideoSourceLanguage } from "@/lib/video-source-language"
import {
  acquireSharedMobileVideo,
  isIOSDevice,
  isMobileAutoplayRestricted,
  isMobileAudioUnlocked,
  markUserEnabledMobileSound,
  prepareVideoForMobileAutoplay,
  releaseSharedMobileVideo,
  safeAutoPlayVideo,
  safeUnmuteVideo,
} from "@/lib/mobile-autoplay"

export const CONNECTLN_VIDEO_PLAY_EVENT = "connectln:exclusive-video-play"

export function notifyExclusiveVideoPlay(activePlayerId: string) {
  if (typeof window === "undefined") return
  const win = window as any
  const previousPlayerId = win.__connectlnActiveVideoPlayerId
  win.__connectlnActiveVideoPlayerId = activePlayerId
  const shouldStopNoctisAudio =
    activePlayerId === CONNECTLN_STOP_ALL_PLAYER_ID ||
    activePlayerId === "__connectln_call_silence__" ||
    (win.__activeNoctisPlayerId && win.__activeNoctisPlayerId !== activePlayerId) ||
    (!win.__activeNoctisPlayerId && previousPlayerId && previousPlayerId !== activePlayerId)

  if (shouldStopNoctisAudio) {
    win.__noctisAudioPlaySeq = (win.__noctisAudioPlaySeq || 0) + 1
    win.__noctisVoiceDuckingActive = false
    win.__activeNoctisInterpreterId = ""
    win.__activeNoctisPlayerId = ""
    if (win.__noctisSharedAudioEl instanceof HTMLAudioElement) {
      try {
        win.__noctisSharedAudioEl.onended = null
        win.__noctisSharedAudioEl.onerror = null
        win.__noctisSharedAudioEl.pause()
      } catch {}
    }
    if ("speechSynthesis" in window) {
      try {
        window.speechSynthesis.cancel()
      } catch {}
    }
  }
  window.dispatchEvent(
    new CustomEvent(CONNECTLN_VIDEO_PLAY_EVENT, {
      detail: { playerId: activePlayerId },
    })
  )
  // Also pause & mute any other HTML5 <video>/<audio> elements AND YouTube/Vimeo <iframe> players on the page
  try {
    const videos = document.querySelectorAll("video")
    videos.forEach((v) => {
      if (!v.srcObject && v.dataset.connectlnPlayerId !== activePlayerId) {
        if (!v.paused) v.pause()
        v.muted = true
      }
    })
    const audios = document.querySelectorAll("audio")
    audios.forEach((a) => {
      if (!a.paused) a.pause()
    })
    const iframes = document.querySelectorAll("iframe")
    iframes.forEach((frame) => {
      if (frame.dataset.connectlnPlayerId === activePlayerId) return
      const src = (frame.src || "").toLowerCase()
      const fWin = frame.contentWindow
      if (!fWin) return
      try {
        if (src.includes("youtube.com") || src.includes("youtube-nocookie.com")) {
          fWin.postMessage(JSON.stringify({ event: "command", func: "setVolume", args: [0] }), "*")
          fWin.postMessage(JSON.stringify({ event: "command", func: "mute", args: [] }), "*")
          fWin.postMessage(JSON.stringify({ event: "command", func: "pauseVideo", args: [] }), "*")
        } else if (src.includes("vimeo.com")) {
          fWin.postMessage(JSON.stringify({ method: "setVolume", value: 0 }), "*")
          fWin.postMessage(JSON.stringify({ method: "pause" }), "*")
        }
      } catch {}
    })
  } catch {
    // ignore
  }
}

/** Stop every ConnectLn video + Noctis dub voice (used when switching tabs or hiding the browser tab). */
export const CONNECTLN_STOP_ALL_PLAYER_ID = "__connectln_stop_all_media__"
export function stopAllConnectLnMedia() {
  if (typeof window === "undefined") return
  notifyExclusiveVideoPlay(CONNECTLN_STOP_ALL_PLAYER_ID)
  const w = window as any
  w.__connectlnActiveVideoPlayerId = null
  w.__activePlayingNoctisInstanceId = ""
  w.__activeNoctisInterpreterId = ""
  w.__noctisVoiceDuckingActive = false
}

function hasSessionAudioActivation(): boolean {
  if (typeof window === "undefined") return false
  if ((window as any).__connectlnAudioUnlocked) return true
  const ua = (navigator as any)?.userActivation
  if (ua && (ua.hasBeenActive || ua.isActive)) {
    ;(window as any).__connectlnAudioUnlocked = true
    return true
  }
  return false
}

if (typeof window !== "undefined" && !(window as any).__connectlnGlobalVideoGuardInstalled) {
  ;(window as any).__connectlnGlobalVideoGuardInstalled = true
  const markAudioUnlocked = () => {
    ;(window as any).__connectlnAudioUnlocked = true
  }
  window.addEventListener("pointerdown", markAudioUnlocked, { capture: true, passive: true })
  window.addEventListener("touchstart", markAudioUnlocked, { capture: true, passive: true })
  window.addEventListener("keydown", markAudioUnlocked, { capture: true, passive: true })
  window.addEventListener("click", markAudioUnlocked, { capture: true, passive: true })

  document.addEventListener(
    "play",
    (e) => {
      const target = e.target
      if (
        target instanceof HTMLVideoElement &&
        !target.srcObject &&
        target.dataset.connectlnPriming !== "true"
      ) {
        const w = window as any
        // Hard single-voice lock: while a Video Stage or Noctis Frontiers modal is open, NEVER let a background video or bumper play!
        if (
          w.__connectlnModalVideoActive &&
          target.dataset.connectlnPlayerId !== "noctis-frontiers-modal-player" &&
          !String(target.dataset.connectlnPlayerId || "").startsWith("cln-staged-modal-") &&
          !target.closest('[data-testid="noctis-frontiers-modal"]') &&
          !target.closest('[data-testid="connectln-staged-video-modal"]')
        ) {
          try {
            target.pause()
            target.muted = true
          } catch {}
          return
        }
        if (target.dataset.connectlnBumper === "true") return
        if (!target.dataset.connectlnPlayerId) {
          target.dataset.connectlnPlayerId = `html5-video-${Math.random().toString(36).slice(2, 10)}`
        }
        notifyExclusiveVideoPlay(target.dataset.connectlnPlayerId)
      }
    },
    true
  )
}

interface ConnectLnStudioPlayerProps {
  youtubeId?: string
  sourceProvider?: LearnVideoSourceProvider
  embedUrl?: string
  directVideoUrl?: string
  sourceVideoUrl?: string
  licenseLabel?: string
  title: string
  serialPlate?: string
  speaker?: string
  speakerRole?: string
  speakerAvatarUrl?: string
  posterImageUrl?: string
  durationLabel?: string
  description?: string
  takeaways?: string[]
  /** Spoken language of the source video (defaults to "en"). If non-English (e.g. "es", "fr", "ja"), Noctis translates/interprets! */
  sourceLanguage?: string
  sourceLanguageLabel?: string
  autoPlay?: boolean
  initialMuted?: boolean
  className?: string
  playerId?: string
  onExclusiveStop?: () => void
  onPlaybackTimeChange?: (seconds: number, durationSeconds: number) => void
  seekRequest?: { seconds: number; nonce: number } | null
  isStagedPlayer?: boolean
  relatedVideos?: StagedConnectLnVideo[]
  onSelectMoreVideo?: (video: StagedConnectLnVideo) => void
  /** Keep studio frame mounted at identical height while paused (no iframe mounted until playing) */
  isExternallyPaused?: boolean
  onRequestExternalPlay?: () => void
}

function inferProviderFromUrls(
  explicit?: LearnVideoSourceProvider,
  directVideoUrl?: string,
  embedUrl?: string,
  youtubeId?: string
): LearnVideoSourceProvider {
  if (explicit) return explicit
  if (directVideoUrl) {
    const lowDirect = directVideoUrl.toLowerCase()
    if (lowDirect.includes("nasa.gov")) return "nasa"
    if (lowDirect.includes("wikimedia.org")) return "wikimedia"
    if (lowDirect.includes("archive.org") || (embedUrl && embedUrl.includes("archive.org"))) return "archive_org"
    return "connectln_native"
  }
  if (embedUrl) {
    const low = embedUrl.toLowerCase()
    if (low.includes("vimeo.com")) return "vimeo"
    if (low.includes("archive.org")) return "archive_org"
    if (low.includes("ted.com")) return "ted"
    if (low.includes("nasa.gov")) return "nasa"
    if (low.includes("wikimedia.org")) return "wikimedia"
    if (low.includes("dailymotion.com") || low.includes("dmcdn.net")) return "dailymotion"
    if (low.includes("makertube") || low.includes("tilvids") || low.includes("peertube") || low.includes("/videos/embed/")) {
      return "peertube"
    }
  }
  if (youtubeId) return "youtube"
  return "connectln_native"
}

function getProviderMeta(provider: LearnVideoSourceProvider): {
  badge: string
  pillClass: string
} {
  switch (provider) {
    case "vimeo":
      return {
        badge: "Vimeo Stream",
        pillClass: "bg-sky-500/20 text-sky-200 border-sky-400/40",
      }
    case "archive_org":
      return {
        badge: "Open Archive",
        pillClass: "bg-emerald-500/20 text-emerald-200 border-emerald-400/40",
      }
    case "ted":
      return {
        badge: "TED Briefing",
        pillClass: "bg-rose-500/20 text-rose-200 border-rose-400/40",
      }
    case "peertube":
      return {
        badge: "Open Craft",
        pillClass: "bg-amber-500/20 text-amber-200 border-amber-400/40",
      }
    case "dailymotion":
      return {
        badge: "Dailymotion",
        pillClass: "bg-indigo-500/20 text-indigo-200 border-indigo-400/40",
      }
    case "nasa":
      return {
        badge: "NASA Public",
        pillClass: "bg-blue-500/20 text-blue-200 border-blue-400/40",
      }
    case "wikimedia":
      return {
        badge: "Wikimedia Open",
        pillClass: "bg-teal-500/20 text-teal-200 border-teal-400/40",
      }
    case "cern":
      return {
        badge: "CERN Open",
        pillClass: "bg-cyan-500/20 text-cyan-200 border-cyan-400/40",
      }
    case "ccc_media":
      return {
        badge: "CCC Engineering",
        pillClass: "bg-violet-500/20 text-violet-200 border-violet-400/40",
      }
    case "vibeloop":
      return {
        badge: "VibeLoop 360",
        pillClass: "bg-amber-500/20 text-amber-200 border-amber-400/40",
      }
    case "connectln_native":
      return {
        badge: "Original",
        pillClass: "bg-amber-500/20 text-amber-200 border-amber-400/40",
      }
    case "youtube":
    default:
      return {
        badge: "Creator Stream",
        pillClass: "bg-amber-500/15 text-amber-200 border-amber-400/35",
      }
  }
}

function formatMediaTime(sec: number): string {
  const safe = Math.max(0, Math.floor(Number.isFinite(sec) ? sec : 0))
  const hrs = Math.floor(safe / 3600)
  const mins = Math.floor((safe % 3600) / 60)
  const secs = safe % 60
  if (hrs > 0) {
    return `${hrs}:${String(mins).padStart(2, "0")}:${String(secs).padStart(2, "0")}`
  }
  return `${mins}:${String(secs).padStart(2, "0")}`
}

export function ConnectLnStudioPlayer({
  youtubeId = "",
  sourceProvider,
  embedUrl,
  directVideoUrl,
  sourceVideoUrl,
  licenseLabel,
  title,
  serialPlate = "CLN-STUDIO",
  speaker = "ConnectLn Masterclass",
  speakerRole,
  speakerAvatarUrl,
  posterImageUrl,
  durationLabel = "3:00",
  description,
  takeaways,
  sourceLanguage = "en",
  sourceLanguageLabel,
  autoPlay = true,
  initialMuted = false,
  className = "w-full",
  playerId,
  onExclusiveStop,
  onPlaybackTimeChange,
  seekRequest = null,
  isStagedPlayer = false,
  relatedVideos,
  onSelectMoreVideo,
  isExternallyPaused = false,
  onRequestExternalPlay,
}: ConnectLnStudioPlayerProps) {
  const { language } = useLanguage()

  const [inlineVideoOverride, setInlineVideoOverride] = useState<StagedConnectLnVideo | null>(null)
  const [inlineVideoHistory, setInlineVideoHistory] = useState<StagedConnectLnVideo[]>([])

  useEffect(() => {
    setInlineVideoOverride(null)
    setInlineVideoHistory([])
  }, [youtubeId, directVideoUrl, embedUrl, title])

  const explicitEmbedUrl = inlineVideoOverride ? inlineVideoOverride.embedUrl : embedUrl
  const rawYoutubeId =
    (inlineVideoOverride ? inlineVideoOverride.youtubeId || "" : youtubeId) ||
    (explicitEmbedUrl && /youtube(?:-nocookie)?\.com\/embed\//i.test(explicitEmbedUrl)
      ? extractPlayableYoutubeId(explicitEmbedUrl)
      : "")
  const rawDirectVideoUrl = inlineVideoOverride ? inlineVideoOverride.directVideoUrl : directVideoUrl
  // Keep all real-human YouTube practitioner videos playing their real streams inside ConnectLn's cropped Studio frame (no AI replacement)
  const geminiOriginal: ReturnType<typeof resolveGeminiOriginalForYoutubeId> = null
  const activeYoutubeId = geminiOriginal ? "" : rawYoutubeId
  const activeDirectVideoUrl = geminiOriginal ? geminiOriginal.mp4Url : rawDirectVideoUrl
  const activeEmbedUrl = geminiOriginal ? undefined : (inlineVideoOverride ? inlineVideoOverride.embedUrl : embedUrl)
  const activeSourceVideoUrl = inlineVideoOverride ? undefined : sourceVideoUrl
  const activeTitle = inlineVideoOverride?.title || title
  const activeSpeaker = inlineVideoOverride?.speaker || speaker
  const activeSpeakerRole = inlineVideoOverride?.speakerRole || speakerRole
  const activeSerialPlate = inlineVideoOverride?.serialPlate || serialPlate
  const activePosterImageUrl = geminiOriginal?.posterUrl || inlineVideoOverride?.thumbnailUrl || posterImageUrl
  const activeDurationLabel = geminiOriginal?.durationLabel || inlineVideoOverride?.durationLabel || durationLabel
  const activeDescription = inlineVideoOverride?.description || description
  const activeTakeaways = inlineVideoOverride?.takeaways || takeaways
  const activeSourceLangRaw = inlineVideoOverride?.sourceLanguage || sourceLanguage
  const activeSourceLangLabel = inlineVideoOverride?.sourceLanguageLabel || sourceLanguageLabel
  const effectiveAutoPlay = isExternallyPaused ? false : (inlineVideoOverride ? true : autoPlay)

  const [html5FallbackToEmbed, setHtml5FallbackToEmbed] = useState<boolean>(false)
  const [html5FallbackToYoutube, setHtml5FallbackToYoutube] = useState<boolean>(false)
  const effectiveGeminiOriginal = html5FallbackToYoutube ? null : geminiOriginal
  const resolvedYoutubeId = effectiveGeminiOriginal ? "" : rawYoutubeId
  const resolvedDirectVideoUrl = effectiveGeminiOriginal ? effectiveGeminiOriginal.mp4Url : rawDirectVideoUrl
  const effectiveProvider = effectiveGeminiOriginal
    ? "connectln_native"
    : inferProviderFromUrls(
        inlineVideoOverride?.sourceProvider ?? sourceProvider,
        resolvedDirectVideoUrl,
        activeEmbedUrl,
        resolvedYoutubeId
      )
  const isHtml5Direct =
    !html5FallbackToEmbed &&
    !html5FallbackToYoutube &&
    Boolean(resolvedDirectVideoUrl)

  useEffect(() => {
    setHtml5FallbackToEmbed(false)
    setHtml5FallbackToYoutube(false)
  }, [activeDirectVideoUrl, activeEmbedUrl, rawYoutubeId])

  const [playerOrigin, setPlayerOrigin] = useState<string>(() =>
    typeof window !== "undefined" && window.location?.origin
      ? window.location.origin
      : "https://conectln.com"
  )
  useEffect(() => {
    if (
      typeof window !== "undefined" &&
      window.location?.origin &&
      window.location.origin !== playerOrigin
    ) {
      setPlayerOrigin(window.location.origin)
    }
  }, [playerOrigin])

  const inferredSourceInfo = useMemo(
    () =>
      inferVideoSourceLanguage({
        youtubeId: activeYoutubeId,
        explicitSourceLanguage: activeSourceLangRaw,
        explicitSourceLanguageLabel: activeSourceLangLabel,
        title: activeTitle,
        description: activeDescription,
        speakerRole: activeSpeakerRole,
      }),
    [activeYoutubeId, activeSourceLangRaw, activeSourceLangLabel, activeTitle, activeDescription, activeSpeakerRole]
  )
  const [detectedSourceLangOverride, setDetectedSourceLangOverride] = useState<string | null>(null)
  const [translatedDisplayTitle, setTranslatedDisplayTitle] = useState<string | null>(null)
  useEffect(() => {
    setDetectedSourceLangOverride(null)
    setTranslatedDisplayTitle(null)
  }, [activeYoutubeId, activeTitle, activeSourceLangRaw])

  const normalizedSourceLang = (
    detectedSourceLangOverride ||
    inferredSourceInfo.sourceLanguage ||
    "en"
  ).toLowerCase()
  const resolvedSourceLangLabel = activeSourceLangLabel || inferredSourceInfo.sourceLanguageLabel
  const preferredNoctisLang =
    typeof window !== "undefined" && (window as any).__noctisPreferredAudioLang
      ? String((window as any).__noctisPreferredAudioLang).toLowerCase()
      : language
  const isInterpretingNeeded = preferredNoctisLang !== normalizedSourceLang
  const isInterpretingNeededRef = useRef(isInterpretingNeeded)
  isInterpretingNeededRef.current = isInterpretingNeeded
  const sourceLangRef = useRef(normalizedSourceLang)
  sourceLangRef.current = normalizedSourceLang
  const initialLangRef = useRef(preferredNoctisLang)

  const containerRef = useRef<HTMLDivElement>(null)
  const ytIframeRef = useRef<HTMLIFrameElement>(null)
  const externalIframeRef = useRef<HTMLIFrameElement>(null)
  const html5VideoRef = useRef<HTMLVideoElement>(null)
  const mobileHtml5HostRef = useRef<HTMLDivElement>(null)
  const resumeHtml5TimeRef = useRef<number>(0)
  const lastHtml5TimeUiSyncRef = useRef<number>(0)
  const [useSharedMobileHtml5, setUseSharedMobileHtml5] = useState<boolean>(false)
  useEffect(() => {
    setUseSharedMobileHtml5(isMobileAutoplayRestricted())
  }, [])
  useEffect(() => {
    resumeHtml5TimeRef.current = 0
  }, [resolvedDirectVideoUrl])
  // Release Chromium HTML5 video decode buffers immediately on unmount or src switch to prevent tab Out-of-Memory crashes
  useEffect(() => {
    return () => {
      if (useSharedMobileHtml5) return
      const v = html5VideoRef.current
      if (v) {
        try {
          v.pause()
          v.removeAttribute("src")
          v.load()
        } catch {}
      }
    }
  }, [resolvedDirectVideoUrl, useSharedMobileHtml5])
  const generatedIdRef = useRef<string>(`cln-studio-${Math.random().toString(36).slice(2, 10)}`)
  const effectivePlayerId = playerId || generatedIdRef.current
  const onExclusiveStopRef = useRef(onExclusiveStop)
  onExclusiveStopRef.current = onExclusiveStop
  const onPlaybackTimeChangeRef = useRef(onPlaybackTimeChange)
  onPlaybackTimeChangeRef.current = onPlaybackTimeChange
  const lastReportedSecRef = useRef<number>(-1)
  const lastYtTelemetryAtRef = useRef<number>(0)
  const restartReinforceTimersRef = useRef<Array<ReturnType<typeof setTimeout>>>([])

  const [isPlaying, setIsPlaying] = useState<boolean>(effectiveAutoPlay)
  const [isStoppedByOther, setIsStoppedByOther] = useState<boolean>(false)
  const effectiveStopped = isStoppedByOther || isExternallyPaused
  const effectiveStoppedRef = useRef<boolean>(effectiveStopped)
  effectiveStoppedRef.current = effectiveStopped
  const [playbackPhase, setPlaybackPhase] = useState<"playing" | "paused" | "ended">(
    effectiveAutoPlay ? "playing" : "paused"
  )
  const [showMoreVideosOverlay, setShowMoreVideosOverlay] = useState<boolean>(false)
  const [externalIframeLoaded, setExternalIframeLoaded] = useState<boolean>(false)
  const [ytIframeLoaded, setYtIframeLoaded] = useState<boolean>(false)
  const dismissedPauseOverlayRef = useRef<boolean>(false)
  const lastInterceptedYtIdRef = useRef<string>("")
  const wasPlayingBeforeCallRef = useRef<boolean>(false)
  const lastMobileYtUnmuteAtRef = useRef<number>(0)
  const ytActualStateRef = useRef<number>(-1)
  const mountedYtVideoIdRef = useRef<string>("")
  const vimeoReadyRef = useRef<boolean>(false)
  const vimeoPlayingRef = useRef<boolean>(false)
  const vimeoLastUnmuteAtRef = useRef<number>(0)
  const vimeoAutoUnmutedRef = useRef<boolean>(false)
  const isPlayingStateRef = useRef<boolean>(effectiveAutoPlay)
  isPlayingStateRef.current = isPlaying
  const isVoiceDuckingRef = useRef<boolean>(false)
  const [isMutedState, setIsMutedState] = useState<boolean>(() => {
    if (initialMuted || isVoiceDuckingRef.current || isInterpretingNeededRef.current) return true
    if (isMobileAutoplayRestricted() && !isMobileAudioUnlocked()) return true
    return !hasSessionAudioActivation()
  })
  const [controlsVisible, setControlsVisible] = useState<boolean>(true)
  const hideControlsTimerRef = useRef<ReturnType<typeof setTimeout> | null>(null)
  const [isFullscreen, setIsFullscreen] = useState<boolean>(false)
  const [currentTime, setCurrentTime] = useState<number>(0)
  const [duration, setDuration] = useState<number>(() => {
    const parts = (activeDurationLabel || "").split(":").map(Number)
    if (parts.length === 2 && !isNaN(parts[0]) && !isNaN(parts[1])) {
      return Math.max(60, parts[0] * 60 + parts[1])
    }
    return 180
  })

  // Full-Length VibeLoop Market & Bazaar Marketplace Pre-Roll (Start), Mid-Roll, & Pre-End Video Adverts
  const [adPhase, setAdPhase] = useState<"none" | "preroll" | "midroll" | "endroll">("none")
  const adPhaseRef = useRef<"none" | "preroll" | "midroll" | "endroll">("none")
  const preRollDoneRef = useRef<boolean>(false)
  const midRollDoneRef = useRef<boolean>(false)
  const endRollDoneRef = useRef<boolean>(false)
  adPhaseRef.current = adPhase

  const activeMediaSeedKey = `${activeDirectVideoUrl || activeYoutubeId || activeEmbedUrl || ""}::${activeTitle}`
  useEffect(() => {
    preRollDoneRef.current = false
    midRollDoneRef.current = false
    endRollDoneRef.current = false
    adPhaseRef.current = "none"
    setAdPhase("none")
  }, [activeMediaSeedKey])

  // Clear advert overlay if another video takes focus or player is stopped
  useEffect(() => {
    if (effectiveStopped && adPhaseRef.current !== "none") {
      adPhaseRef.current = "none"
      setAdPhase("none")
    }
  }, [effectiveStopped])

  const pauseUnderlyingPlayerForAd = useCallback(() => {
    if (html5VideoRef.current && !html5VideoRef.current.paused) {
      try {
        html5VideoRef.current.pause()
      } catch {}
    } else if (ytIframeRef.current?.contentWindow) {
      try {
        ytIframeRef.current.contentWindow.postMessage(
          JSON.stringify({ event: "command", func: "mute", args: [] }),
          "*"
        )
        ytIframeRef.current.contentWindow.postMessage(
          JSON.stringify({ event: "command", func: "pauseVideo", args: [] }),
          "*"
        )
      } catch {}
    } else if (effectiveProvider === "vimeo") {
      try {
        externalIframeRef.current?.contentWindow?.postMessage(
          JSON.stringify({ method: "pause" }),
          "*"
        )
      } catch {}
    }
  }, [effectiveProvider])

  // Professional Video Ad Cadence: Mid-Roll (middle) & Pre-End (about to complete) ONLY — zero Pre-Roll delay at video start!
  // - Mid-roll triggers cleanly once at 50% (for clips 10s–69s) or at 30s (for longer videos >= 70s).
  // - Pre-end triggers cleanly once right before completion (~last 2.5s), with `onEnded` / `pState===0` as fallback.
  useEffect(() => {
    if (effectiveStopped || !isPlaying || adPhaseRef.current !== "none" || duration < 10) {
      return
    }
    const canPauseCleanly =
      Boolean(html5VideoRef.current) ||
      Boolean(ytIframeRef.current?.contentWindow) ||
      (effectiveProvider === "vimeo" && vimeoReadyRef.current)
    if (!canPauseCleanly) return

    const midTarget = duration >= 70 ? 30 : duration * 0.5
    if (!midRollDoneRef.current && currentTime >= midTarget && currentTime < duration - 2.5) {
      midRollDoneRef.current = true
      adPhaseRef.current = "midroll"
      pauseUnderlyingPlayerForAd()
      setShowMoreVideosOverlay(false)
      setAdPhase("midroll")
      return
    }

    if (!endRollDoneRef.current && currentTime >= duration - 2.5) {
      endRollDoneRef.current = true
      adPhaseRef.current = "endroll"
      pauseUnderlyingPlayerForAd()
      setShowMoreVideosOverlay(false)
      setAdPhase("endroll")
    }
  }, [currentTime, duration, isPlaying, effectiveStopped, effectiveProvider, pauseUnderlyingPlayerForAd])

  useEffect(() => {
    const parts = (activeDurationLabel || "").split(":").map(Number)
    if (parts.length === 2 && !isNaN(parts[0]) && !isNaN(parts[1])) {
      setDuration(Math.max(60, parts[0] * 60 + parts[1]))
    } else {
      setDuration(180)
    }
  }, [activeDurationLabel, activeYoutubeId])

  useEffect(() => {
    const onFsChange = () => {
      setIsFullscreen(
        Boolean(
          document.fullscreenElement &&
            (document.fullscreenElement === containerRef.current ||
              containerRef.current?.contains(document.fullscreenElement))
        )
      )
    }
    document.addEventListener("fullscreenchange", onFsChange)
    return () => {
      document.removeEventListener("fullscreenchange", onFsChange)
      if (hideControlsTimerRef.current) clearTimeout(hideControlsTimerRef.current)
    }
  }, [])

  const revealControlsTemporarily = useCallback(() => {
    setControlsVisible(true)
    if (hideControlsTimerRef.current) clearTimeout(hideControlsTimerRef.current)
    hideControlsTimerRef.current = setTimeout(() => {
      if (isPlayingStateRef.current) {
        setControlsVisible(false)
      }
    }, 2400)
  }, [])

  // Auto-hide bottom playback controls shortly after playback starts so the video canvas is 100% unobstructed
  useEffect(() => {
    if (isPlaying) {
      if (hideControlsTimerRef.current) clearTimeout(hideControlsTimerRef.current)
      hideControlsTimerRef.current = setTimeout(() => {
        if (isPlayingStateRef.current) {
          setControlsVisible(false)
        }
      }, 2200)
    } else {
      setControlsVisible(true)
    }
  }, [isPlaying, activeYoutubeId])

  const moreVideosList = useMemo(
    () =>
      getConnectLnMoreVideosCatalog({
        currentYoutubeId: activeYoutubeId,
        currentDirectUrl: activeDirectVideoUrl,
        currentTitle: activeTitle,
        customRelated: relatedVideos,
        limit: 12,
      }),
    [activeYoutubeId, activeDirectVideoUrl, activeTitle, relatedVideos]
  )

  const currentVideoAsStaged = useMemo<StagedConnectLnVideo>(
    () => ({
      youtubeId: activeYoutubeId || undefined,
      directVideoUrl: activeDirectVideoUrl,
      embedUrl: activeEmbedUrl,
      sourceProvider: effectiveProvider,
      title: activeTitle,
      speaker: activeSpeaker,
      speakerRole: activeSpeakerRole,
      serialPlate: activeSerialPlate,
      durationLabel: activeDurationLabel,
      description: activeDescription,
      takeaways: activeTakeaways,
      thumbnailUrl:
        activePosterImageUrl ||
        (activeYoutubeId ? `https://i.ytimg.com/vi/${activeYoutubeId}/hqdefault.jpg` : undefined),
      sourceLanguage: activeSourceLangRaw,
      sourceLanguageLabel: activeSourceLangLabel,
    }),
    [
      activeYoutubeId,
      activeDirectVideoUrl,
      activeEmbedUrl,
      effectiveProvider,
      activeTitle,
      activeSpeaker,
      activeSpeakerRole,
      activeSerialPlate,
      activeDurationLabel,
      activeDescription,
      activeTakeaways,
      activePosterImageUrl,
      activeSourceLangRaw,
      activeSourceLangLabel,
    ]
  )

  const sendYtCommand = useCallback((func: string, args: any[] = []) => {
    const win = ytIframeRef.current?.contentWindow
    if (!win) return
    win.postMessage(
      JSON.stringify({
        event: "command",
        func,
        args,
      }),
      "*"
    )
  }, [])

  const sendVimeoCommand = useCallback((method: string, value?: any) => {
    const extWin = externalIframeRef.current?.contentWindow
    if (!extWin) return
    try {
      const payload: Record<string, any> = { method }
      if (value !== undefined) payload.value = value
      extWin.postMessage(JSON.stringify(payload), "*")
    } catch {}
  }, [])

  const onSelectMoreVideoRef = useRef(onSelectMoreVideo)
  onSelectMoreVideoRef.current = onSelectMoreVideo

  const playVideoInline = useCallback(
    (videoToPlay: StagedConnectLnVideo) => {
      setShowMoreVideosOverlay(false)
      dismissedPauseOverlayRef.current = false
      if (onSelectMoreVideoRef.current) {
        onSelectMoreVideoRef.current(videoToPlay)
        return
      }
      setInlineVideoHistory((prev) => [...prev, currentVideoAsStaged])
      setInlineVideoOverride(videoToPlay)
      setIsStoppedByOther(false)
      setPlaybackPhase("playing")
      setIsPlaying(true)
      setCurrentTime(0)
      notifyExclusiveVideoPlay(effectivePlayerId)
      revealControlsTemporarily()
    },
    [currentVideoAsStaged, effectivePlayerId, revealControlsTemporarily]
  )

  const playVideoInlineRef = useRef(playVideoInline)
  playVideoInlineRef.current = playVideoInline

  // Track played videos in this player so Up Next auto-advances cleanly through the highlighted More Videos queue until the user scrolls up or down
  const playedInlineKeysRef = useRef<Set<string>>(new Set())
  const [upNextCountdown, setUpNextCountdown] = useState<number | null>(null)
  const upNextCancelledRef = useRef<boolean>(false)

  useEffect(() => {
    const k = activeYoutubeId || activeDirectVideoUrl || activeTitle
    if (k) playedInlineKeysRef.current.add(k)
    upNextCancelledRef.current = false
    setUpNextCountdown(null)
  }, [activeYoutubeId, activeDirectVideoUrl, activeTitle])

  const nextUpVideo = useMemo(() => {
    const list = moreVideosList.slice(0, 8)
    if (list.length === 0) return null
    const unplayed = list.find((v) => {
      const k = v.youtubeId || v.directVideoUrl || v.title
      return k && !playedInlineKeysRef.current.has(k)
    })
    return unplayed || list[0]
  }, [moreVideosList, activeYoutubeId, activeDirectVideoUrl, activeTitle])

  // Auto-play the highlighted Up Next videos one by one when a video ends — stops immediately if the user scrolls up or down
  useEffect(() => {
    if (
      playbackPhase !== "ended" ||
      !showMoreVideosOverlay ||
      effectiveStopped ||
      adPhase !== "none" ||
      upNextCancelledRef.current ||
      !nextUpVideo
    ) {
      setUpNextCountdown(null)
      return
    }

    const startY = typeof window !== "undefined" ? window.scrollY : 0
    let cancelled = false
    let secs = 3
    setUpNextCountdown(secs)

    const cancelOnScroll = () => {
      if (typeof window === "undefined") return
      if (Math.abs(window.scrollY - startY) > 60) {
        cancelled = true
        upNextCancelledRef.current = true
        setUpNextCountdown(null)
      }
    }

    window.addEventListener("scroll", cancelOnScroll, { passive: true })

    const timer = window.setInterval(() => {
      if (cancelled) {
        window.clearInterval(timer)
        return
      }
      secs -= 1
      if (secs <= 0) {
        window.clearInterval(timer)
        setUpNextCountdown(null)
        if (!cancelled && !upNextCancelledRef.current) {
          playVideoInlineRef.current(nextUpVideo)
        }
      } else {
        setUpNextCountdown(secs)
      }
    }, 1000)

    return () => {
      cancelled = true
      window.clearInterval(timer)
      window.removeEventListener("scroll", cancelOnScroll)
    }
  }, [playbackPhase, showMoreVideosOverlay, effectiveStopped, adPhase, nextUpVideo])

  const handleReturnToPreviousInlineVideo = useCallback(() => {
    if (inlineVideoHistory.length === 0) return
    const previous = inlineVideoHistory[inlineVideoHistory.length - 1]
    const nextHistory = inlineVideoHistory.slice(0, -1)
    setInlineVideoHistory(nextHistory)
    setInlineVideoOverride(nextHistory.length === 0 ? null : previous)
    setShowMoreVideosOverlay(false)
    dismissedPauseOverlayRef.current = false
    setIsStoppedByOther(false)
    setPlaybackPhase("playing")
    setIsPlaying(true)
    setCurrentTime(0)
    notifyExclusiveVideoPlay(effectivePlayerId)
    revealControlsTemporarily()
  }, [effectivePlayerId, inlineVideoHistory, revealControlsTemporarily])

  const openInConnectLnStage = useCallback(
    (videoToStage: StagedConnectLnVideo) => {
      setShowMoreVideosOverlay(false)
      dismissedPauseOverlayRef.current = false
      if (onSelectMoreVideoRef.current) {
        onSelectMoreVideoRef.current(videoToStage)
        return
      }
      if (isHtml5Direct && html5VideoRef.current) {
        html5VideoRef.current.pause()
      } else if (effectiveProvider === "youtube") {
        sendYtCommand("mute")
        sendYtCommand("pauseVideo")
      }
      setIsPlaying(false)
      setIsStoppedByOther(true)
      stageConnectLnVideo(videoToStage, {
        openMoreVideos: true,
        relatedVideos: moreVideosList,
      })
    },
    [effectiveProvider, isHtml5Direct, moreVideosList, sendYtCommand]
  )

  const duckReinforceTimersRef = useRef<Array<ReturnType<typeof setTimeout>>>([])

  const shouldMuteForTranslation = useCallback(() => {
    if (typeof window !== "undefined") {
      const w = window as any
      const shared = w.__noctisSharedAudioEl
      const sharedPlaying = Boolean(
        shared instanceof HTMLAudioElement &&
          !shared.paused &&
          !shared.ended &&
          shared.src &&
          !shared.src.startsWith("data:")
      )
      if (sharedPlaying) return true
      // User pressed "Pause dub": the ORIGINAL speaker is the only voice, so never keep it muted
      if (w.__noctisDubPausedByUser === true) {
        return false
      }
      const activeTarget = (
        w.__noctisPreferredAudioLang ||
        document.documentElement.getAttribute("lang") ||
        "en"
      )
        .toString()
        .toLowerCase()
        .split("-")[0]
      if (activeTarget && activeTarget !== sourceLangRef.current) return true
    }
    if (isVoiceDuckingRef.current || isInterpretingNeededRef.current) return true
    return false
  }, [])

  // Reliable HTML5 direct video autoplay.
  // On mobile/iPhone: acquires the single pre-unlocked shared `<video>` DOM node so every ConnectLn Original,
  // direct MP4, and post-ad resume plays WITH SOUND ON automatically (no speaker tap required per video!).
  useEffect(() => {
    const ownerId = `studio::${effectivePlayerId}`
    if (!isHtml5Direct || effectiveStopped || adPhase !== "none" || !resolvedDirectVideoUrl) {
      if (useSharedMobileHtml5 && (effectiveStopped || !isHtml5Direct)) {
        releaseSharedMobileVideo(ownerId)
      }
      return
    }

    const wantMuted = initialMuted || shouldMuteForTranslation()

    if (useSharedMobileHtml5) {
      const host = mobileHtml5HostRef.current
      if (!host) return
      const sharedVid = acquireSharedMobileVideo({
        ownerId,
        host,
        src: resolvedDirectVideoUrl,
        poster: activePosterImageUrl,
        controls: true,
        loop: false,
        className: "h-full w-full bg-black object-contain",
        wantMuted,
        startTime: resumeHtml5TimeRef.current,
        playerId: effectivePlayerId,
        callbacks: {
          onPlay: (v) => {
            notifyExclusiveVideoPlay(effectivePlayerId)
            if (shouldMuteForTranslation()) {
              v.muted = true
              v.volume = 0
              setIsMutedState(true)
            } else {
              setIsMutedState(v.muted || v.volume === 0)
            }
            setIsPlaying(true)
            setPlaybackPhase("playing")
            setShowMoreVideosOverlay(false)
            dismissedPauseOverlayRef.current = false
          },
          onVolumeChange: (v) => {
            if (shouldMuteForTranslation() && (!v.muted || v.volume > 0)) {
              v.muted = true
              v.volume = 0
              setIsMutedState(true)
              return
            }
            setIsMutedState(v.muted || v.volume === 0)
          },
          onPause: (v) => {
            setIsPlaying(false)
            if (!v.seeking && !v.ended && adPhaseRef.current === "none") {
              setPlaybackPhase("paused")
              if (!dismissedPauseOverlayRef.current) {
                setShowMoreVideosOverlay(true)
              }
            }
          },
          onEnded: () => {
            resumeHtml5TimeRef.current = 0
            setIsPlaying(false)
            setPlaybackPhase("ended")
            if (!endRollDoneRef.current && !effectiveStoppedRef.current) {
              endRollDoneRef.current = true
              setAdPhase("endroll")
              return
            }
            dismissedPauseOverlayRef.current = false
            setShowMoreVideosOverlay(true)
          },
          onLoadedMetadata: (v) => {
            const d = v.duration
            if (Number.isFinite(d) && d > 0) setDuration(d)
          },
          onTimeUpdate: (v) => {
            const t = v.currentTime || 0
            resumeHtml5TimeRef.current = t
            const now = Date.now()
            if (now - lastHtml5TimeUiSyncRef.current >= 350) {
              lastHtml5TimeUiSyncRef.current = now
              setCurrentTime(t)
            }
          },
          onError: () => {
            if (activeEmbedUrl) {
              setHtml5FallbackToEmbed(true)
            } else if (rawYoutubeId) {
              setHtml5FallbackToYoutube(true)
            }
          },
          onMuteChange: (muted) => setIsMutedState(muted),
          onRevoked: () => {
            setIsPlaying(false)
            ;(html5VideoRef as React.MutableRefObject<HTMLVideoElement | null>).current = null
          },
        },
      })
      ;(html5VideoRef as React.MutableRefObject<HTMLVideoElement | null>).current = sharedVid
      return () => {
        if (adPhaseRef.current === "none") {
          releaseSharedMobileVideo(ownerId)
        }
      }
    }

    const v = html5VideoRef.current
    if (!v) return
    if (!v.paused && !v.ended) return

    safeAutoPlayVideo(v, {
      wantMuted,
      shouldStillPlay: () => !effectiveStopped && adPhaseRef.current === "none",
      onMuteChange: (muted) => setIsMutedState(muted),
      onPlaying: (muted) => {
        setIsMutedState(muted)
        setIsPlaying(true)
        setPlaybackPhase("playing")
      },
    })
  }, [activeEmbedUrl, activePosterImageUrl, adPhase, effectivePlayerId, effectiveStopped, initialMuted, isHtml5Direct, rawYoutubeId, resolvedDirectVideoUrl, shouldMuteForTranslation, useSharedMobileHtml5])

  // Duck or restore audio safely via official player APIs (YouTube IFrame API or HTML5 <video>.muted)
  const applyVoiceDuckingToPlayer = useCallback(
    (shouldDuck: boolean) => {
      duckReinforceTimersRef.current.forEach((t) => clearTimeout(t))
      duckReinforceTimersRef.current = []

      const muteActive = shouldDuck || shouldMuteForTranslation()
      if (isHtml5Direct && html5VideoRef.current) {
        html5VideoRef.current.muted = muteActive
        html5VideoRef.current.volume = muteActive ? 0 : 1
        setIsMutedState(muteActive)
        return
      }
      if (effectiveProvider === "vimeo") {
        const extWin = externalIframeRef.current?.contentWindow
        if (extWin) {
          try {
            extWin.postMessage(JSON.stringify({ method: "setVolume", value: muteActive ? 0 : 1 }), "*")
            extWin.postMessage(JSON.stringify({ method: "setMuted", value: muteActive }), "*")
          } catch {}
        }
        setIsMutedState(muteActive)
        return
      }
      if (effectiveProvider === "youtube") {
        if (muteActive) {
          sendYtCommand("setVolume", [0])
          sendYtCommand("mute")
          setIsMutedState(true)
          const t1 = setTimeout(() => {
            if (shouldMuteForTranslation()) {
              sendYtCommand("setVolume", [0])
              sendYtCommand("mute")
            }
          }, 150)
          const t2 = setTimeout(() => {
            if (shouldMuteForTranslation()) {
              sendYtCommand("setVolume", [0])
              sendYtCommand("mute")
            }
          }, 450)
          const t3 = setTimeout(() => {
            if (shouldMuteForTranslation()) {
              sendYtCommand("setVolume", [0])
              sendYtCommand("mute")
            }
          }, 1000)
          duckReinforceTimersRef.current.push(t1, t2, t3)
        } else if (!initialMuted) {
          sendYtCommand("unMute")
          sendYtCommand("setVolume", [100])
          setIsMutedState(false)
          const u1 = setTimeout(() => {
            if (!shouldMuteForTranslation() && !initialMuted) {
              sendYtCommand("unMute")
              sendYtCommand("setVolume", [100])
              setIsMutedState(false)
            }
          }, 220)
          duckReinforceTimersRef.current.push(u1)
        }
      }
    },
    [effectiveProvider, initialMuted, isHtml5Direct, sendYtCommand, shouldMuteForTranslation]
  )

  useEffect(() => {
    const syncMuteOnLangOrDuck = (forcedDuck?: boolean, incomingLang?: string) => {
      const w = typeof window !== "undefined" ? (window as any) : {}
      const shared = w.__noctisSharedAudioEl
      const sharedPlaying = Boolean(
        shared instanceof HTMLAudioElement &&
          !shared.paused &&
          !shared.ended &&
          shared.src &&
          !shared.src.startsWith("data:")
      )
      const activeTarget = (
        incomingLang ||
        w.__noctisPreferredAudioLang ||
        language ||
        ""
      )
        .toString()
        .toLowerCase()
      const differsFromSource = Boolean(
        activeTarget &&
          activeTarget !== sourceLangRef.current &&
          w.__noctisDubPausedByUser !== true
      )
      const shouldMute = Boolean(
        forcedDuck ||
          sharedPlaying ||
          (forcedDuck === undefined ? differsFromSource : false)
      )
      isVoiceDuckingRef.current = shouldMute
      if (!shouldMute) {
        isInterpretingNeededRef.current = false
      }
      applyVoiceDuckingToPlayer(shouldMute)
    }

    syncMuteOnLangOrDuck()

    const handleLangEvt = (e: Event) => {
      const detail = (e as CustomEvent<any>).detail
      const nextLang = typeof detail === "string" ? detail : detail?.langCode
      syncMuteOnLangOrDuck(undefined, nextLang)
    }
    const handleDuckEvt = (e: Event) => {
      const custom = e as CustomEvent<{ duck?: boolean }>
      syncMuteOnLangOrDuck(Boolean(custom.detail?.duck))
    }

    const handleUserGestureUnmute = (evt?: Event) => {
      if (typeof window !== "undefined") {
        ;(window as any).__connectlnAudioUnlocked = true
        const w = window as any
        if (
          w.__connectlnModalVideoActive &&
          effectivePlayerId !== "noctis-frontiers-modal-player" &&
          !isStagedPlayer &&
          !effectivePlayerId.startsWith("cln-staged-modal-")
        ) {
          return
        }
        if (w.__connectlnActiveVideoPlayerId && w.__connectlnActiveVideoPlayerId !== effectivePlayerId) {
          return
        }
      }
      if (effectiveStoppedRef.current || !isPlayingStateRef.current || initialMuted) return
      if (shouldMuteForTranslation()) return
      // On mobile touchscreens, NEVER unmute on scroll gestures (touchstart/touchend/pointerdown)
      // or async cross-origin YouTube events — only real taps (`click`)!
      if (
        isMobileAutoplayRestricted() &&
        evt &&
        evt.type !== "click" &&
        evt.type !== "keydown"
      ) {
        return
      }
      isVoiceDuckingRef.current = false
      isInterpretingNeededRef.current = false
      if (isHtml5Direct && html5VideoRef.current) {
        safeUnmuteVideo(html5VideoRef.current, {
          shouldStayMuted: () => initialMuted || shouldMuteForTranslation(),
          onMuteChange: (muted) => setIsMutedState(muted),
          onPlaying: (muted) => {
            setIsMutedState(muted)
            setIsPlaying(true)
          },
        })
      } else if (effectiveProvider === "youtube") {
        // On iPhone/mobile, YouTube unMute MUST only run inside a synchronous `click` while already playing
        if (isMobileAutoplayRestricted()) {
          lastMobileYtUnmuteAtRef.current = Date.now()
        }
        sendYtCommand("unMute")
        sendYtCommand("setVolume", [100])
        sendYtCommand("playVideo")
        setIsMutedState(false)
      } else if (effectiveProvider === "vimeo") {
        vimeoLastUnmuteAtRef.current = Date.now()
        vimeoAutoUnmutedRef.current = true
        sendVimeoCommand("setMuted", false)
        sendVimeoCommand("setVolume", 1)
        sendVimeoCommand("play")
        setIsMutedState(false)
      }
    }

    window.addEventListener("sphera-lang-changed", handleLangEvt)
    window.addEventListener("connectln:noctis-command-language", handleLangEvt)
    window.addEventListener("connectln:noctis-voice-duck", handleDuckEvt)
    window.addEventListener("pointerdown", handleUserGestureUnmute, { passive: true })
    window.addEventListener("keydown", handleUserGestureUnmute, { passive: true })
    window.addEventListener("click", handleUserGestureUnmute, { passive: true })
    window.addEventListener("connectln:audio-unlocked", handleUserGestureUnmute)
    return () => {
      duckReinforceTimersRef.current.forEach((t) => clearTimeout(t))
      duckReinforceTimersRef.current = []
      window.removeEventListener("sphera-lang-changed", handleLangEvt)
      window.removeEventListener("connectln:noctis-command-language", handleLangEvt)
      window.removeEventListener("connectln:noctis-voice-duck", handleDuckEvt)
      window.removeEventListener("pointerdown", handleUserGestureUnmute)
      window.removeEventListener("keydown", handleUserGestureUnmute)
      window.removeEventListener("click", handleUserGestureUnmute)
      window.removeEventListener("connectln:audio-unlocked", handleUserGestureUnmute)
    }
  }, [language, isInterpretingNeeded, applyVoiceDuckingToPlayer, effectiveProvider, initialMuted, isHtml5Direct, sendYtCommand, shouldMuteForTranslation])

  // Single-video mutual exclusion + incoming ConnectLn call pause across all providers
  useEffect(() => {
    const handleExclusivePlay = (e: Event) => {
      const customEvent = e as CustomEvent<{ playerId?: string }>
      const activeId = customEvent.detail?.playerId
      if (activeId && activeId !== effectivePlayerId) {
        // Never allow a background feed player to stop an active ConnectLn Video Stage modal player!
        if (
          isStagedPlayer &&
          activeId !== "__connectln_call_silence__" &&
          activeId !== "noctis-frontiers-modal-player" &&
          !activeId.startsWith("cln-staged-modal-")
        ) {
          return
        }
        if (activeId === "__connectln_call_silence__" && isPlayingStateRef.current) {
          wasPlayingBeforeCallRef.current = true
        }
        if (isHtml5Direct && html5VideoRef.current) {
          html5VideoRef.current.pause()
          html5VideoRef.current.muted = true
        } else if (effectiveProvider === "youtube") {
          sendYtCommand("setVolume", [0])
          sendYtCommand("mute")
          sendYtCommand("pauseVideo")
        } else if (effectiveProvider === "vimeo") {
          sendVimeoCommand("setVolume", 0)
          sendVimeoCommand("setMuted", true)
          sendVimeoCommand("pause")
        }
        if (adPhaseRef.current !== "none") {
          setAdPhase("none")
        }
        setIsPlaying(false)
        setIsStoppedByOther(true)
        if (onExclusiveStopRef.current && activeId !== "__connectln_call_silence__") {
          onExclusiveStopRef.current()
        }
      }
    }

    const handleCallSilenceChange = (e: Event) => {
      const customEvent = e as CustomEvent<{ active?: boolean }>
      const callActive = Boolean(customEvent.detail?.active)
      if (callActive) {
        if (isPlayingStateRef.current) {
          wasPlayingBeforeCallRef.current = true
        }
        if (isHtml5Direct && html5VideoRef.current) {
          html5VideoRef.current.pause()
          html5VideoRef.current.muted = true
        } else if (effectiveProvider === "youtube") {
          sendYtCommand("setVolume", [0])
          sendYtCommand("mute")
          sendYtCommand("pauseVideo")
        } else if (effectiveProvider === "vimeo") {
          sendVimeoCommand("setVolume", 0)
          sendVimeoCommand("setMuted", true)
          sendVimeoCommand("pause")
        }
        if (adPhaseRef.current !== "none") {
          setAdPhase("none")
        }
        setIsPlaying(false)
      } else if (wasPlayingBeforeCallRef.current) {
        wasPlayingBeforeCallRef.current = false
        setIsStoppedByOther(false)
        const muteForTrans = shouldMuteForTranslation()
        if (isHtml5Direct && html5VideoRef.current) {
          html5VideoRef.current.muted = initialMuted || muteForTrans
          html5VideoRef.current.volume = initialMuted || muteForTrans ? 0 : 1
          html5VideoRef.current.play().catch(() => {})
        } else if (effectiveProvider === "youtube") {
          if (!initialMuted && !muteForTrans) {
            sendYtCommand("unMute")
            sendYtCommand("setVolume", [100])
            setIsMutedState(false)
          }
          sendYtCommand("playVideo")
        } else if (effectiveProvider === "vimeo") {
        if (!initialMuted && !muteForTrans) {
          vimeoLastUnmuteAtRef.current = Date.now()
          sendVimeoCommand("setMuted", false)
          sendVimeoCommand("setVolume", 1)
          setIsMutedState(false)
        }
        sendVimeoCommand("play")
      }
      setIsPlaying(true)
    }
  }

  window.addEventListener(CONNECTLN_VIDEO_PLAY_EVENT, handleExclusivePlay)
  window.addEventListener("connectln:call-silence-change", handleCallSilenceChange)
  return () => {
    window.removeEventListener(CONNECTLN_VIDEO_PLAY_EVENT, handleExclusivePlay)
    window.removeEventListener("connectln:call-silence-change", handleCallSilenceChange)
  }
}, [effectivePlayerId, effectiveProvider, initialMuted, isHtml5Direct, sendVimeoCommand, sendYtCommand, shouldMuteForTranslation])

  // Auto-pause and unmount inline player when scrolled out of viewport so top videos never play over bottom ones
  useEffect(() => {
    if (isStagedPlayer || typeof IntersectionObserver === "undefined") return
    const target = containerRef.current
    if (!target) return
    const observer = new IntersectionObserver(
      (entries) => {
        for (const entry of entries) {
          if (
            (!entry.isIntersecting || entry.intersectionRatio < 0.05) &&
            isPlayingStateRef.current &&
            !document.fullscreenElement
          ) {
            if (isHtml5Direct && html5VideoRef.current) {
              html5VideoRef.current.pause()
            } else if (effectiveProvider === "youtube") {
              sendYtCommand("setVolume", [0])
              sendYtCommand("mute")
              sendYtCommand("pauseVideo")
            } else if (effectiveProvider === "vimeo") {
              const extWin = externalIframeRef.current?.contentWindow
              if (extWin) {
                try {
                  extWin.postMessage(JSON.stringify({ method: "setVolume", value: 0 }), "*")
                  extWin.postMessage(JSON.stringify({ method: "pause" }), "*")
                } catch {}
              }
            }
            setIsPlaying(false)
            setPlaybackPhase("paused")
            onExclusiveStopRef.current?.()
          }
        }
      },
      {
        root: null,
        rootMargin: "-52px 0px 0px 0px",
        threshold: [0, 0.08, 0.16],
      }
    )
    observer.observe(target)
    return () => observer.disconnect()
  }, [effectiveProvider, isHtml5Direct, isStagedPlayer, sendYtCommand])

  const shouldMuteForTranslationRef = useRef(shouldMuteForTranslation)
  shouldMuteForTranslationRef.current = shouldMuteForTranslation

  // YouTube official IFrame postMessage telemetry listener (routes any unexpected switch inline into ConnectLn)
  useEffect(() => {
    // Never revive a background player that is externally paused or already stopped by another active video!
    if (isExternallyPaused) return
    setIsStoppedByOther(false)
    setCurrentTime(0)
    setIsPlaying(effectiveAutoPlay)
    setPlaybackPhase(effectiveAutoPlay ? "playing" : "paused")
    setShowMoreVideosOverlay(false)
    dismissedPauseOverlayRef.current = false
    lastInterceptedYtIdRef.current = ""
    ytActualStateRef.current = -1
    setIsMutedState(initialMuted || shouldMuteForTranslationRef.current() || isMobileAutoplayRestricted())
    if (effectiveAutoPlay) {
      notifyExclusiveVideoPlay(effectivePlayerId)
    }

    if (effectiveProvider !== "youtube" || !activeYoutubeId) return

    const handleMessage = (e: MessageEvent) => {
      const win = ytIframeRef.current?.contentWindow
      if (!win || e.source !== win) return
      if (!e.data || typeof e.data !== "string") return
      try {
        const data = JSON.parse(e.data)
        // Official YouTube IFrame API `onReady` event: immediately kick muted inline autoplay on iPhone/mobile!
        if (data.event === "onReady" && effectiveAutoPlay && !effectiveStoppedRef.current && adPhaseRef.current === "none") {
          if (shouldMuteForTranslationRef.current() || isMobileAutoplayRestricted()) {
            sendYtCommand("setVolume", [0])
            sendYtCommand("mute")
            setIsMutedState(true)
            sendYtCommand("playVideo")
          } else if (!initialMuted) {
            sendYtCommand("unMute")
            sendYtCommand("setVolume", [100])
            setIsMutedState(false)
            sendYtCommand("playVideo")
          }
        }
        if (data.event === "infoDelivery" && data.info) {
          const rawReportedId =
            typeof data.info.videoData?.video_id === "string"
              ? data.info.videoData.video_id.trim()
              : ""
          const reportedYtId = extractPlayableYoutubeId(rawReportedId)
          if (
            reportedYtId &&
            reportedYtId !== activeYoutubeId &&
            reportedYtId !== lastInterceptedYtIdRef.current
          ) {
            lastInterceptedYtIdRef.current = reportedYtId
            const vTitle =
              (typeof data.info.videoData?.title === "string" &&
                data.info.videoData.title.trim()) ||
              "ConnectLn Video Briefing"
            const vAuthor =
              (typeof data.info.videoData?.author === "string" &&
                data.info.videoData.author.trim()) ||
              "ConnectLn Studio"
            playVideoInlineRef.current({
              youtubeId: reportedYtId,
              sourceProvider: "youtube",
              title: vTitle,
              speaker: vAuthor,
              serialPlate: "CLN-NEXT",
              thumbnailUrl: `https://i.ytimg.com/vi/${reportedYtId}/hqdefault.jpg`,
              description:
                "Playing inside ConnectLn — zero external transitions.",
            })
            return
          }

          if (typeof data.info.currentTime === "number") {
            lastYtTelemetryAtRef.current = Date.now()
            setCurrentTime(data.info.currentTime)
          }
          if (typeof data.info.duration === "number" && data.info.duration > 0) {
            setDuration(data.info.duration)
          }
          const translationMuting = shouldMuteForTranslation()
          // On desktop and unlocked Android mobile, automatically enable sound once playing;
          // on iOS Safari, avoid async cross-origin unMute on fresh iframes (Apple WebKit pauses them!),
          // while already-unlocked reused iframes (via loadVideoById) keep sound on automatically!
          const canAutoUnmuteAsync =
            !isMobileAutoplayRestricted() || (!isIOSDevice() && isMobileAudioUnlocked())
          if (
            translationMuting &&
            (data.info.muted === false ||
              (typeof data.info.volume === "number" && data.info.volume > 0))
          ) {
            sendYtCommand("setVolume", [0])
            sendYtCommand("mute")
            setIsMutedState(true)
          } else if (
            canAutoUnmuteAsync &&
            !translationMuting &&
            !initialMuted &&
            (data.info.muted === true ||
              (typeof data.info.volume === "number" && data.info.volume === 0))
          ) {
            sendYtCommand("unMute")
            sendYtCommand("setVolume", [100])
            setIsMutedState(false)
          } else if (typeof data.info.muted === "boolean") {
            setIsMutedState(translationMuting ? true : data.info.muted)
          }
          if (typeof data.info.playerState === "number") {
            const pState = data.info.playerState
            ytActualStateRef.current = pState
            if ((window as any).__connectlnCallSilenceActive && pState === 1) {
              sendYtCommand("mute")
              sendYtCommand("pauseVideo")
              setIsPlaying(false)
              setPlaybackPhase("paused")
              return
            }
            if (pState === 1) {
              // Zero audio leak guard: keep YouTube paused & muted while Pre-Roll / Mid-Roll / Pre-End advert plays!
              if (adPhaseRef.current !== "none") {
                sendYtCommand("mute")
                sendYtCommand("pauseVideo")
                return
              }
              setIsPlaying(true)
              setPlaybackPhase("playing")
              setShowMoreVideosOverlay(false)
              dismissedPauseOverlayRef.current = false
              if ((window as any).__connectlnActiveVideoPlayerId !== effectivePlayerId) {
                notifyExclusiveVideoPlay(effectivePlayerId)
              }
              if (shouldMuteForTranslation()) {
                sendYtCommand("setVolume", [0])
                sendYtCommand("mute")
                setIsMutedState(true)
              } else if (canAutoUnmuteAsync && !initialMuted) {
                sendYtCommand("unMute")
                sendYtCommand("setVolume", [100])
                setIsMutedState(false)
              }
            } else if (pState === 2) {
              // iPhone WebKit anti-pause recovery: if YouTube paused immediately after a mobile unMute attempt,
              // immediately re-mute and resume playback so the video never freezes on the red play button!
              if (
                isMobileAutoplayRestricted() &&
                Date.now() - lastMobileYtUnmuteAtRef.current < 1800
              ) {
                lastMobileYtUnmuteAtRef.current = 0
                sendYtCommand("mute")
                sendYtCommand("playVideo")
                setIsMutedState(true)
                return
              }
              setIsPlaying(false)
              setPlaybackPhase("paused")
              setControlsVisible(true)
              if (adPhaseRef.current === "none" && !dismissedPauseOverlayRef.current) {
                setShowMoreVideosOverlay(true)
              }
            } else if (pState === -1) {
              // Unstarted state (red play button): on mobile, immediately kick muted playVideo so it starts rolling!
              if (isMobileAutoplayRestricted() && effectiveAutoPlay && !effectiveStopped) {
                sendYtCommand("mute")
                sendYtCommand("playVideo")
                setIsMutedState(true)
              }
            } else if (pState === 0) {
              setIsPlaying(false)
              setPlaybackPhase("ended")
              setControlsVisible(true)
              if (!endRollDoneRef.current && !effectiveStoppedRef.current) {
                endRollDoneRef.current = true
                setAdPhase("endroll")
                return
              }
              dismissedPauseOverlayRef.current = false
              setShowMoreVideosOverlay(true)
            }
          }
        }
      } catch {
        // ignore non-JSON messages
      }
    }

    window.addEventListener("message", handleMessage)
    const poll = setInterval(() => {
      if (effectiveStoppedRef.current) return
      if (Date.now() - lastYtTelemetryAtRef.current < 3000 && ytActualStateRef.current === 1) {
        return
      }
      const win = ytIframeRef.current?.contentWindow
      if (win) {
        win.postMessage(JSON.stringify({ event: "listening", id: 1, channel: "widget" }), "*")
      }
    }, 1200)

    return () => {
      window.removeEventListener("message", handleMessage)
      clearInterval(poll)
    }
  }, [activeYoutubeId, activeDirectVideoUrl, effectiveProvider, effectiveAutoPlay, effectivePlayerId, initialMuted, isExternallyPaused, sendYtCommand])

  // Official Vimeo Player postMessage bridge: auto-unmute in view, track real playback/duration, and fire zero-cutoff onEnded
  useEffect(() => {
    if (effectiveProvider !== "vimeo" || effectiveStopped || isHtml5Direct) {
      vimeoReadyRef.current = false
      vimeoPlayingRef.current = false
      vimeoAutoUnmutedRef.current = false
      return
    }

    vimeoReadyRef.current = false
    vimeoPlayingRef.current = false
    vimeoAutoUnmutedRef.current = false

    const subscribeVimeoEvents = () => {
      ;["play", "playing", "pause", "ended", "timeupdate", "volumechange"].forEach((evtName) => {
        sendVimeoCommand("addEventListener", evtName)
      })
    }

    const attemptVimeoAutoUnmute = () => {
      if (effectiveStoppedRef.current || adPhaseRef.current !== "none") return
      if (shouldMuteForTranslation() || initialMuted) {
        sendVimeoCommand("setMuted", true)
        sendVimeoCommand("setVolume", 0)
        setIsMutedState(true)
        return
      }
      const canUnmute =
        !isMobileAutoplayRestricted() ||
        isMobileAudioUnlocked() ||
        hasSessionAudioActivation()
      if (!canUnmute) return
      vimeoLastUnmuteAtRef.current = Date.now()
      vimeoAutoUnmutedRef.current = true
      sendVimeoCommand("setMuted", false)
      sendVimeoCommand("setVolume", 1)
      setIsMutedState(false)
    }

    const handleVimeoMessage = (event: MessageEvent) => {
      const extWin = externalIframeRef.current?.contentWindow
      if (!extWin) return
      const isSameWin = event.source === extWin
      const isVimeoOrigin = typeof event.origin === "string" && event.origin.includes("vimeo.com")
      if (!isSameWin && !isVimeoOrigin) return
      if (typeof event.data !== "string" && typeof event.data !== "object") return
      try {
        const data = typeof event.data === "string" ? JSON.parse(event.data) : event.data
        if (!data || typeof data !== "object") return
        const evt = data.event
        if (evt === "ready") {
          vimeoReadyRef.current = true
          subscribeVimeoEvents()
          if (effectiveAutoPlay && !effectiveStoppedRef.current && adPhaseRef.current === "none") {
            attemptVimeoAutoUnmute()
            sendVimeoCommand("play")
          }
          return
        }
        if (evt === "play" || evt === "playing") {
          if (adPhaseRef.current !== "none") {
            sendVimeoCommand("setMuted", true)
            sendVimeoCommand("setVolume", 0)
            sendVimeoCommand("pause")
            return
          }
          vimeoPlayingRef.current = true
          setIsPlaying(true)
          setPlaybackPhase("playing")
          setShowMoreVideosOverlay(false)
          dismissedPauseOverlayRef.current = false
          if ((window as any).__connectlnActiveVideoPlayerId !== effectivePlayerId) {
            notifyExclusiveVideoPlay(effectivePlayerId)
          }
          if ((window as any).__connectlnCallSilenceActive) {
            sendVimeoCommand("setMuted", true)
            sendVimeoCommand("setVolume", 0)
            sendVimeoCommand("pause")
            setIsPlaying(false)
            setPlaybackPhase("paused")
            return
          }
          if (shouldMuteForTranslation() || initialMuted) {
            sendVimeoCommand("setMuted", true)
            sendVimeoCommand("setVolume", 0)
            setIsMutedState(true)
          } else if (!vimeoAutoUnmutedRef.current) {
            attemptVimeoAutoUnmute()
          }
          return
        }
        if (evt === "timeupdate" && data.data) {
          lastYtTelemetryAtRef.current = Date.now()
          if (typeof data.data.seconds === "number") {
            setCurrentTime(data.data.seconds)
          }
          if (typeof data.data.duration === "number" && data.data.duration > 0) {
            setDuration(data.data.duration)
          }
          // If Vimeo started rolling muted before ready/play completed unmuting, unmute once cleanly
          if (!vimeoAutoUnmutedRef.current && !shouldMuteForTranslation() && !initialMuted) {
            attemptVimeoAutoUnmute()
          }
          return
        }
        if (evt === "volumechange" && data.data) {
          const vol = typeof data.data.volume === "number" ? data.data.volume : undefined
          const muted = typeof data.data.muted === "boolean" ? data.data.muted : vol === 0
          if (shouldMuteForTranslation() && !muted) {
            sendVimeoCommand("setMuted", true)
            sendVimeoCommand("setVolume", 0)
            setIsMutedState(true)
          } else {
            setIsMutedState(Boolean(muted))
          }
          return
        }
        if (evt === "pause") {
          // Anti-pause recovery: if the browser autoplay policy immediately paused Vimeo after unmuting,
          // smoothly resume muted so the video never stalls in view.
          if (
            Date.now() - vimeoLastUnmuteAtRef.current < 1800 &&
            effectiveAutoPlay &&
            !effectiveStoppedRef.current &&
            adPhaseRef.current === "none"
          ) {
            vimeoLastUnmuteAtRef.current = 0
            sendVimeoCommand("setMuted", true)
            sendVimeoCommand("setVolume", 0)
            sendVimeoCommand("play")
            setIsMutedState(true)
            return
          }
          vimeoPlayingRef.current = false
          setIsPlaying(false)
          setPlaybackPhase("paused")
          return
        }
        if (evt === "ended") {
          vimeoPlayingRef.current = false
          setIsPlaying(false)
          setPlaybackPhase("ended")
          if (!endRollDoneRef.current && !effectiveStoppedRef.current) {
            endRollDoneRef.current = true
            setAdPhase("endroll")
            return
          }
          dismissedPauseOverlayRef.current = false
          setShowMoreVideosOverlay(true)
        }
      } catch {
        // ignore non-JSON messages
      }
    }

    window.addEventListener("message", handleVimeoMessage)
    return () => {
      window.removeEventListener("message", handleVimeoMessage)
    }
  }, [effectiveProvider, effectiveStopped, isHtml5Direct, effectiveAutoPlay, effectivePlayerId, initialMuted, sendVimeoCommand, shouldMuteForTranslation])

  // Smooth fallback timer tick so playback clock & Noctis Interpreter always track progress (including when YouTube postMessage telemetry lags)
  useEffect(() => {
    if (!isPlaying || effectiveStopped || isHtml5Direct) return
    const timer = setInterval(() => {
      if (effectiveProvider === "youtube" && Date.now() - lastYtTelemetryAtRef.current < 1800) {
        return
      }
      setCurrentTime((prev) => (prev + 1 >= duration ? duration : prev + 1))
    }, 1000)
    return () => clearInterval(timer)
  }, [isPlaying, effectiveStopped, effectiveProvider, isHtml5Direct, duration])

  // Notify parent classroom workspace only when the integer second changes
  useEffect(() => {
    const wholeSec = Math.max(0, Math.floor(currentTime))
    const wholeDur = Math.max(0, Math.floor(duration))
    if (wholeSec !== lastReportedSecRef.current) {
      lastReportedSecRef.current = wholeSec
      onPlaybackTimeChangeRef.current?.(wholeSec, wholeDur)
    }
  }, [currentTime, duration])

  // Seek playback on external timestamp note click using official APIs only
  useEffect(() => {
    if (!seekRequest) return
    const targetSec = Math.max(0, Math.floor(seekRequest.seconds))
    notifyExclusiveVideoPlay(effectivePlayerId)
    setIsStoppedByOther(false)
    const muteForTrans = shouldMuteForTranslation()
    if (isHtml5Direct && html5VideoRef.current) {
      try {
        html5VideoRef.current.muted = initialMuted || muteForTrans
        html5VideoRef.current.volume = initialMuted || muteForTrans ? 0 : 1
        html5VideoRef.current.currentTime = targetSec
        html5VideoRef.current.play().catch(() => {})
      } catch {
        // ignore seek error before metadata load
      }
    } else if (effectiveProvider === "youtube") {
      if (!initialMuted && !muteForTrans) {
        sendYtCommand("unMute")
        sendYtCommand("setVolume", [100])
        setIsMutedState(false)
      }
      sendYtCommand("seekTo", [targetSec, true])
      sendYtCommand("playVideo")
    } else if (effectiveProvider === "vimeo") {
      if (!initialMuted && !muteForTrans) {
        vimeoLastUnmuteAtRef.current = Date.now()
        vimeoAutoUnmutedRef.current = true
        sendVimeoCommand("setMuted", false)
        sendVimeoCommand("setVolume", 1)
        setIsMutedState(false)
      }
      sendVimeoCommand("setCurrentTime", targetSec)
      sendVimeoCommand("play")
    }
    setCurrentTime(targetSec)
    setIsPlaying(true)
  }, [seekRequest?.nonce, seekRequest?.seconds, effectivePlayerId, effectiveProvider, initialMuted, isHtml5Direct, sendVimeoCommand, sendYtCommand, shouldMuteForTranslation])

  // Computed official embed URL for iframe-based non-YouTube providers
  const resolvedExternalEmbedSrc = useMemo(() => {
    if (effectiveProvider === "youtube" || isHtml5Direct) return ""
    const raw = (activeEmbedUrl || activeSourceVideoUrl || "").trim()
    if (!raw) return ""
    // Dailymotion's anonymous geo.dailymotion.com/player.html returns 403 Forbidden (solid black screen) without a partner player ID
    if (effectiveProvider === "dailymotion" || /(?:geo\.|www\.)?dailymotion\.com\/(?:player\.html|embed\/)/i.test(raw)) {
      return ""
    }
    if (effectiveProvider === "vimeo") {
      try {
        const u = new URL(raw)
        // Start unmuted directly when sound is allowed and session/mobile audio is already unlocked;
        // otherwise start muted=1 for guaranteed autoplay and auto-unmute immediately on ready/play.
        const startUnmuted =
          !initialMuted &&
          !shouldMuteForTranslation() &&
          ((!isMobileAutoplayRestricted() && hasSessionAudioActivation()) ||
            (!isIOSDevice() && isMobileAudioUnlocked()))
        const muteFlag = startUnmuted ? "0" : "1"
        if (!u.hostname.includes("player.vimeo.com")) {
          const m = u.pathname.match(/\/(\d{6,12})/)
          if (m?.[1]) {
            return `https://player.vimeo.com/video/${m[1]}?autoplay=${effectiveAutoPlay ? 1 : 0}&muted=${muteFlag}&playsinline=1&api=1&dnt=1`
          }
        }
        u.searchParams.set("autoplay", effectiveAutoPlay ? "1" : "0")
        u.searchParams.set("muted", muteFlag)
        u.searchParams.set("playsinline", "1")
        u.searchParams.set("api", "1")
        return u.toString()
      } catch {
        return raw
      }
    }
    if (effectiveProvider === "peertube" || raw.includes("/videos/embed/")) {
      try {
        const u = new URL(raw)
        // PeerTube cross-origin embeds require muted=1 + autoplay=1 to auto-start in view without requiring click
        u.searchParams.set("autoplay", effectiveAutoPlay ? "1" : "0")
        u.searchParams.set("muted", "1")
        u.searchParams.set("warningTitle", "0")
        u.searchParams.set("peertubeLink", "0")
        return u.toString()
      } catch {
        return raw
      }
    }
    if (effectiveProvider === "archive_org" || raw.includes("archive.org/embed/")) {
      try {
        const u = new URL(raw)
        if (effectiveAutoPlay) {
          u.searchParams.set("autoplay", "1")
        }
        return u.toString()
      } catch {
        return raw
      }
    }
    return raw
  }, [effectiveProvider, isHtml5Direct, activeEmbedUrl, activeSourceVideoUrl, effectiveAutoPlay, initialMuted, shouldMuteForTranslation])

  useEffect(() => {
    setExternalIframeLoaded(false)
  }, [resolvedExternalEmbedSrc])

  // Lock the initial YouTube iframe src so switching videos via `Up Next` / `More Videos`
  // uses `loadVideoById` on the SAME already-unlocked iframe (preserving sound on iPhone!)
  const initialYtIdForIframeRef = useRef<string>("")
  if (resolvedYoutubeId && !effectiveStopped && !initialYtIdForIframeRef.current) {
    initialYtIdForIframeRef.current = resolvedYoutubeId
  }
  if (!resolvedYoutubeId || effectiveStopped) {
    initialYtIdForIframeRef.current = ""
    mountedYtVideoIdRef.current = ""
  }

  useEffect(() => {
    if (effectiveStopped || !resolvedYoutubeId) {
      setYtIframeLoaded(false)
      initialYtIdForIframeRef.current = ""
      mountedYtVideoIdRef.current = ""
    }
  }, [effectiveStopped, resolvedYoutubeId])

  const resolvedPoster =
    activePosterImageUrl ||
    (activeYoutubeId ? `https://i.ytimg.com/vi/${activeYoutubeId}/hqdefault.jpg` : undefined)

  const providerMeta = getProviderMeta(effectiveProvider)

  const compliantYouTubeSrc = useMemo(() => {
    const iframeYtId = initialYtIdForIframeRef.current || resolvedYoutubeId
    if (!iframeYtId) return ""
    // Always pass mute=1 when effectiveAutoPlay is true so cross-origin YouTube iframes are NEVER blocked from autoplaying on scroll by browser autoplay policy
    const muteFlag = effectiveAutoPlay || initialMuted || shouldMuteForTranslation() ? 1 : 0
    const params = new URLSearchParams({
      autoplay: effectiveAutoPlay ? "1" : "0",
      mute: String(muteFlag),
      controls: "0",
      disablekb: "1",
      fs: "0",
      rel: "0",
      iv_load_policy: "3",
      modestbranding: "1",
      playsinline: "1",
      enablejsapi: "1",
      widgetid: "1",
      origin: playerOrigin,
      cc_load_policy: initialLangRef.current !== normalizedSourceLang ? "1" : "0",
      cc_lang_pref: initialLangRef.current,
      hl: initialLangRef.current,
    })
    return `https://www.youtube.com/embed/${iframeYtId}?${params.toString()}`
  }, [resolvedYoutubeId ? "yt-mounted" : "", effectiveAutoPlay, initialMuted, normalizedSourceLang, playerOrigin, shouldMuteForTranslation])

  // When `resolvedYoutubeId` changes while the YouTube iframe is ALREADY mounted (e.g. Up Next auto-advance),
  // seamlessly load the next video inside the SAME iframe via `loadVideoById` so iOS keeps sound enabled!
  useEffect(() => {
    if (effectiveProvider !== "youtube" || !resolvedYoutubeId || effectiveStopped) return
    if (!ytIframeLoaded) {
      mountedYtVideoIdRef.current = resolvedYoutubeId
      return
    }
    if (mountedYtVideoIdRef.current && mountedYtVideoIdRef.current !== resolvedYoutubeId) {
      mountedYtVideoIdRef.current = resolvedYoutubeId
      sendYtCommand("loadVideoById", [resolvedYoutubeId])
      if (shouldMuteForTranslation() || initialMuted) {
        sendYtCommand("setVolume", [0])
        sendYtCommand("mute")
        setIsMutedState(true)
      } else if (!isMutedState || !isIOSDevice()) {
        sendYtCommand("unMute")
        sendYtCommand("setVolume", [100])
        setIsMutedState(false)
      }
      sendYtCommand("playVideo")
    } else {
      mountedYtVideoIdRef.current = resolvedYoutubeId
    }
  }, [effectiveProvider, effectiveStopped, initialMuted, isMutedState, resolvedYoutubeId, sendYtCommand, shouldMuteForTranslation, ytIframeLoaded])

  // Ensure HTML5 direct <video> always starts playing when mounted with effectiveAutoPlay (desktop path; mobile uses shared unlocked video above)
  useEffect(() => {
    if (useSharedMobileHtml5) return
    if (!effectiveAutoPlay || !isHtml5Direct || !activeDirectVideoUrl || isStoppedByOther) return
    const vid = html5VideoRef.current
    if (!vid) return
    const wantMuted = initialMuted || shouldMuteForTranslation()
    safeAutoPlayVideo(vid, {
      wantMuted,
      shouldStillPlay: () => !effectiveStopped && adPhaseRef.current === "none",
      onMuteChange: (muted) => setIsMutedState(muted),
      onPlaying: (muted) => {
        setIsMutedState(muted)
        setIsPlaying(true)
        setPlaybackPhase("playing")
      },
    })
  }, [effectiveAutoPlay, effectiveStopped, isHtml5Direct, activeDirectVideoUrl, isStoppedByOther, initialMuted, shouldMuteForTranslation])

  const handleResumePlayer = useCallback(() => {
    notifyExclusiveVideoPlay(effectivePlayerId)
    setIsStoppedByOther(false)
    setShowMoreVideosOverlay(false)
    dismissedPauseOverlayRef.current = false
    setPlaybackPhase("playing")
    setIsPlaying(true)
    const muteForTrans = shouldMuteForTranslation()
    if (isHtml5Direct && html5VideoRef.current) {
      html5VideoRef.current.muted = initialMuted || muteForTrans
      html5VideoRef.current.volume = initialMuted || muteForTrans ? 0 : 1
      setIsMutedState(initialMuted || muteForTrans)
      if (playbackPhase === "ended") {
        try {
          html5VideoRef.current.currentTime = 0
        } catch {}
      }
      html5VideoRef.current.play().catch(() => {})
    } else if (effectiveProvider === "youtube") {
      if (playbackPhase === "ended") {
        sendYtCommand("seekTo", [0, true])
      }
      if (initialMuted || muteForTrans) {
        sendYtCommand("setVolume", [0])
        sendYtCommand("mute")
        setIsMutedState(true)
        sendYtCommand("playVideo")
      } else if (isMobileAutoplayRestricted()) {
        // On iPhone/mobile, start playVideo + track unmute attempt with automatic muted anti-pause recovery
        lastMobileYtUnmuteAtRef.current = Date.now()
        sendYtCommand("playVideo")
        sendYtCommand("unMute")
        sendYtCommand("setVolume", [100])
        setIsMutedState(false)
      } else {
        sendYtCommand("unMute")
        sendYtCommand("setVolume", [100])
        setIsMutedState(false)
        sendYtCommand("playVideo")
      }
    } else if (effectiveProvider === "vimeo") {
      if (playbackPhase === "ended") {
        sendVimeoCommand("setCurrentTime", 0)
      }
      if (initialMuted || muteForTrans) {
        sendVimeoCommand("setMuted", true)
        sendVimeoCommand("setVolume", 0)
        setIsMutedState(true)
        sendVimeoCommand("play")
      } else {
        vimeoLastUnmuteAtRef.current = Date.now()
        vimeoAutoUnmutedRef.current = true
        sendVimeoCommand("setMuted", false)
        sendVimeoCommand("setVolume", 1)
        setIsMutedState(false)
        sendVimeoCommand("play")
      }
    }
    revealControlsTemporarily()
  }, [effectivePlayerId, effectiveProvider, initialMuted, isHtml5Direct, playbackPhase, revealControlsTemporarily, sendVimeoCommand, sendYtCommand, shouldMuteForTranslation])

  const handleCanvasClick = useCallback(() => {
    // If YouTube hasn't actually entered playing state yet (e.g. unstarted -1 / buffering / paused),
    // tapping the canvas MUST start playback — never send pauseVideo!
    if (effectiveProvider === "youtube" && ytActualStateRef.current !== 1) {
      handleResumePlayer()
      return
    }
    // On mobile/iPhone: if the video is playing muted, first tap anywhere on the video immediately turns sound ON
    if (isPlaying && isMutedState && isMobileAutoplayRestricted() && !shouldMuteForTranslation()) {
      lastMobileYtUnmuteAtRef.current = Date.now()
      markUserEnabledMobileSound()
      sendYtCommand("unMute")
      sendYtCommand("setVolume", [100])
      sendYtCommand("playVideo")
      setIsMutedState(false)
      revealControlsTemporarily()
      return
    }
    if (isPlaying) {
      dismissedPauseOverlayRef.current = false
      sendYtCommand("pauseVideo")
      setIsPlaying(false)
      setPlaybackPhase("paused")
      setShowMoreVideosOverlay(true)
      setControlsVisible(true)
    } else {
      handleResumePlayer()
    }
  }, [effectiveProvider, handleResumePlayer, isMutedState, isPlaying, revealControlsTemporarily, sendYtCommand, shouldMuteForTranslation])

  const toggleYouTubePlayPause = useCallback(() => {
    if (isPlaying) {
      dismissedPauseOverlayRef.current = true
      sendYtCommand("pauseVideo")
      setIsPlaying(false)
      setPlaybackPhase("paused")
      setControlsVisible(true)
    } else {
      handleResumePlayer()
    }
  }, [handleResumePlayer, isPlaying, sendYtCommand])

  const seekYouTubeTo = useCallback(
    (targetSec: number) => {
      const clamped = Math.max(0, Math.min(Math.floor(duration), Math.floor(targetSec)))
      sendYtCommand("seekTo", [clamped, true])
      setCurrentTime(clamped)
      revealControlsTemporarily()
    },
    [duration, revealControlsTemporarily, sendYtCommand]
  )

  const seekYouTubeBy = useCallback(
    (deltaSec: number) => {
      seekYouTubeTo(currentTime + deltaSec)
    },
    [currentTime, seekYouTubeTo]
  )

  const toggleYouTubeMute = useCallback(() => {
    if (isMutedState) {
      if (shouldMuteForTranslation()) {
        if (isHtml5Direct && html5VideoRef.current) {
          html5VideoRef.current.muted = true
          html5VideoRef.current.volume = 0
        } else {
          sendYtCommand("setVolume", [0])
          sendYtCommand("mute")
        }
        setIsMutedState(true)
        revealControlsTemporarily()
        return
      }
      markUserEnabledMobileSound()
      if (isHtml5Direct && html5VideoRef.current) {
        html5VideoRef.current.muted = false
        html5VideoRef.current.volume = 1
        if (html5VideoRef.current.paused && !html5VideoRef.current.ended) {
          html5VideoRef.current.play().catch(() => {})
        }
      } else if (effectiveProvider === "vimeo") {
        const extWin = externalIframeRef.current?.contentWindow
        if (extWin) {
          try {
            extWin.postMessage(JSON.stringify({ method: "setMuted", value: false }), "*")
            extWin.postMessage(JSON.stringify({ method: "setVolume", value: 1 }), "*")
          } catch {}
        }
      } else {
        if (isMobileAutoplayRestricted()) {
          lastMobileYtUnmuteAtRef.current = Date.now()
        }
        sendYtCommand("unMute")
        sendYtCommand("setVolume", [100])
        sendYtCommand("playVideo")
      }
      setIsMutedState(false)
    } else {
      if (isHtml5Direct && html5VideoRef.current) {
        html5VideoRef.current.muted = true
        html5VideoRef.current.volume = 0
      } else if (effectiveProvider === "vimeo") {
        const extWin = externalIframeRef.current?.contentWindow
        if (extWin) {
          try {
            extWin.postMessage(JSON.stringify({ method: "setMuted", value: true }), "*")
            extWin.postMessage(JSON.stringify({ method: "setVolume", value: 0 }), "*")
          } catch {}
        }
      } else {
        sendYtCommand("mute")
        sendYtCommand("setVolume", [0])
      }
      setIsMutedState(true)
    }
    revealControlsTemporarily()
  }, [effectiveProvider, isHtml5Direct, isMutedState, revealControlsTemporarily, sendYtCommand, shouldMuteForTranslation])

  const toggleFullscreen = useCallback(() => {
    const el = containerRef.current
    if (!el) return
    if (document.fullscreenElement) {
      document.exitFullscreen().catch(() => {})
    } else {
      el.requestFullscreen?.().catch(() => {})
    }
    revealControlsTemporarily()
  }, [revealControlsTemporarily])

  const openInPlayerMoreVideos = useCallback(() => {
    dismissedPauseOverlayRef.current = false
    setShowMoreVideosOverlay(true)
    setControlsVisible(true)
    if (isHtml5Direct && html5VideoRef.current && !html5VideoRef.current.paused) {
      html5VideoRef.current.pause()
      setIsPlaying(false)
      setPlaybackPhase("paused")
    } else if (effectiveProvider === "youtube" && isPlayingStateRef.current) {
      sendYtCommand("pauseVideo")
      setIsPlaying(false)
      setPlaybackPhase("paused")
    }
  }, [effectiveProvider, isHtml5Direct, sendYtCommand])

  return (
    <div
      ref={containerRef}
      className={`flex flex-col w-full bg-black overflow-hidden ${className}`}
    >
      {/* Crisp Cinema Frame Boundary wrapping Studio Header + Video Canvas */}
      <div className="p-1.5 sm:p-2 bg-[#090C12]">
      <div
        data-testid="connectln-cinema-frame"
        className="rounded-xl border-2 border-zinc-600/80 ring-1 ring-amber-300/25 shadow-[0_8px_24px_rgba(0,0,0,0.55)] overflow-hidden bg-black"
      >
      {/* Dedicated Cinema Top Bar Positioned Cleanly ABOVE the Video Canvas (Always mounted for 0px layout shift) */}
      {((effectiveProvider === "youtube" && activeYoutubeId) || (isHtml5Direct && activeDirectVideoUrl) || Boolean(resolvedExternalEmbedSrc)) && (
        <div
          data-testid="connectln-studio-top-header-bar"
          className="flex flex-nowrap h-[36px] items-center justify-between gap-1.5 sm:gap-2 bg-[#0d1016] border-b border-zinc-800/80 px-2.5 sm:px-3 text-white overflow-hidden"
        >
          <div className="flex items-center gap-1.5 sm:gap-2 min-w-0 flex-1">
            {inlineVideoHistory.length > 0 && (
              <button
                type="button"
                data-connectln-inline-back="true"
                onClick={(e) => {
                  e.stopPropagation()
                  handleReturnToPreviousInlineVideo()
                }}
                className="inline-flex items-center gap-1 rounded-full bg-zinc-800 hover:bg-[#0A66C2] border border-white/20 px-2 py-0.5 text-[10.5px] sm:text-[11px] font-bold text-white shadow-xs cursor-pointer shrink-0 transition-colors"
              >
                <ChevronLeft className="h-3.5 w-3.5" />
                <span>Back</span>
              </button>
            )}
            <span className="inline-flex items-center gap-1 rounded bg-[#7C4225] border border-amber-400/40 text-amber-50 px-1.5 py-0.5 text-[9px] font-black uppercase tracking-wider shrink-0">
              STUDIO
            </span>
            {normalizedSourceLang !== "en" && (
              <span className="inline-flex items-center gap-1 rounded-full bg-emerald-600/90 text-white px-1.5 py-0.5 text-[8.5px] font-extrabold uppercase tracking-wider shrink-0">
                {normalizedSourceLang.toUpperCase()} → {(preferredNoctisLang || "en").toUpperCase()}
              </span>
            )}
            <span className="text-[10.5px] sm:text-[11px] font-semibold text-zinc-100 line-clamp-1 min-w-0">
              {translatedDisplayTitle || activeTitle}
            </span>
          </div>

          <div className="flex items-center gap-2 shrink-0">
            {!effectiveStopped && isMutedState && !shouldMuteForTranslation() && (
              <button
                type="button"
                onClick={(e) => {
                  e.stopPropagation()
                  toggleYouTubeMute()
                }}
                className="inline-flex items-center gap-1 rounded-full bg-zinc-800 hover:bg-[#0A66C2] border border-white/20 px-2 sm:px-2.5 py-0.5 text-[10.5px] sm:text-[11px] font-bold text-white cursor-pointer transition-colors"
              >
                <VolumeX className="h-3 w-3" />
                <span className="hidden sm:inline">Tap for sound</span>
                <span className="sm:hidden">Sound</span>
              </button>
            )}
            <span
              data-testid="connectln-header-logo"
              data-no-translate="true"
              className="inline-flex items-center gap-1.5 rounded-lg bg-white/10 border border-white/20 px-2.5 py-0.5 text-white select-none shrink-0"
            >
              <img
                src="/brand/connectln-icon-256.png"
                alt="ConnectLn"
                className="h-4 w-4 sm:h-5 sm:w-5 rounded-sm object-cover shrink-0"
              />
              <span
                style={{ fontWeight: 800, letterSpacing: "-0.02em" }}
                className="text-[12.5px] sm:text-[13.5px] leading-none text-white"
              >
                ConnectLn
              </span>
            </span>
          </div>
        </div>
      )}

      {/* 860x496 Ultra-Wide Studio Stage Video Canvas (Strict Sandbox + Unobstructed Video Frame) */}
      <div
        data-testid="connectln-studio-player-stage"
        className="relative w-full max-w-[860px] mx-auto aspect-[860/496] min-h-[200px] bg-black overflow-hidden group/canvas"
        onMouseMove={revealControlsTemporarily}
        onMouseLeave={() => {
          if (isPlayingStateRef.current) setControlsVisible(false)
        }}
        onTouchStart={revealControlsTemporarily}
      >
        {effectiveStopped ? (
          <div
            onClick={() => {
              if (isExternallyPaused && onRequestExternalPlay) {
                onRequestExternalPlay()
              } else {
                handleResumePlayer()
              }
            }}
            className="relative h-full w-full flex flex-col items-center justify-center bg-zinc-950 text-white cursor-pointer group"
          >
            {resolvedPoster && (
              <img
                src={resolvedPoster}
                alt={activeTitle}
                className={`absolute inset-0 h-full w-full object-cover transition-transform duration-500 ${
                  isExternallyPaused ? "opacity-90 group-hover:scale-[1.015]" : "opacity-50"
                }`}
              />
            )}
            <div className="absolute inset-x-0 bottom-0 h-[48%] bg-gradient-to-t from-black/85 via-black/35 to-transparent pointer-events-none" />
            <div className="relative z-10 flex flex-col items-center gap-2 px-4 text-center">
              <button
                type="button"
                onClick={(e) => {
                  e.stopPropagation()
                  if (isExternallyPaused && onRequestExternalPlay) {
                    onRequestExternalPlay()
                  } else {
                    handleResumePlayer()
                  }
                }}
                className={
                  isExternallyPaused
                    ? "flex h-13 w-13 sm:h-14 sm:w-14 items-center justify-center rounded-full bg-black/65 hover:bg-black/85 border border-white/30 text-white shadow-xl backdrop-blur-xs transition-transform duration-200 group-hover:scale-105 cursor-pointer"
                    : "inline-flex items-center gap-2 rounded-full bg-black/80 hover:bg-black border border-white/30 px-4 py-2 text-xs font-bold text-white shadow-lg transition-transform hover:scale-105 cursor-pointer"
                }
                aria-label={isExternallyPaused ? `Play ${activeTitle}` : "Resume Video"}
              >
                <Play className={isExternallyPaused ? "h-5 w-5 sm:h-6 sm:w-6 fill-current ml-0.5" : "h-4 w-4 fill-white"} />
                {!isExternallyPaused && <span>Resume Video</span>}
              </button>
              {!isExternallyPaused && (
                <p className="text-[11px] text-zinc-200 line-clamp-1 max-w-md drop-shadow">
                  {activeTitle}
                </p>
              )}
            </div>
            {isExternallyPaused && (
              <div className="absolute inset-x-0 bottom-0 px-4 sm:px-5 pb-4 pt-8 flex items-end justify-between gap-4 pointer-events-none">
                <h4
                  style={{
                    fontFamily: "Georgia, 'Times New Roman', Times, serif",
                    color: "#FFFFFF",
                  }}
                  className="text-lg sm:text-2xl font-bold leading-[1.15] tracking-tight line-clamp-2 max-w-[84%] drop-shadow-md text-left"
                >
                  {activeTitle}
                </h4>
                <span
                  style={{
                    fontFamily: "Georgia, 'Times New Roman', Times, serif",
                    color: "rgba(255,255,255,0.92)",
                  }}
                  className="text-sm sm:text-base font-bold tracking-tight shrink-0 select-none"
                >
                  CLN
                </span>
              </div>
            )}
          </div>
        ) : isHtml5Direct && resolvedDirectVideoUrl ? (
          useSharedMobileHtml5 ? (
            <div className="relative h-full w-full bg-black">
              {resolvedPoster && (
                <img
                  src={resolvedPoster}
                  alt={activeTitle}
                  className="absolute inset-0 h-full w-full object-contain bg-black"
                />
              )}
              <div
                ref={mobileHtml5HostRef}
                className="relative z-[1] h-full w-full bg-black"
              />
            </div>
          ) : (
            <video
              ref={(el) => {
                ;(html5VideoRef as React.MutableRefObject<HTMLVideoElement | null>).current = el
                if (el) {
                  prepareVideoForMobileAutoplay(
                    el,
                    initialMuted || shouldMuteForTranslation()
                  )
                }
              }}
              key={resolvedDirectVideoUrl}
              src={resolvedDirectVideoUrl}
              poster={resolvedPoster}
              controls
              playsInline
              loop={false}
              preload={effectiveStopped ? "none" : "metadata"}
              autoPlay={!effectiveStopped && adPhase === "none"}
              muted={initialMuted || shouldMuteForTranslation()}
              data-connectln-player-id={effectivePlayerId}
              onCanPlay={(e) => {
                const v = e.currentTarget
                if (effectiveAutoPlay && !effectiveStopped && adPhaseRef.current === "none" && v.paused) {
                  safeAutoPlayVideo(v, {
                    wantMuted: initialMuted || shouldMuteForTranslation(),
                    shouldStillPlay: () => !effectiveStopped && adPhaseRef.current === "none",
                    onMuteChange: (muted) => setIsMutedState(muted),
                    onPlaying: (muted) => {
                      setIsMutedState(muted)
                      setIsPlaying(true)
                      setPlaybackPhase("playing")
                    },
                  })
                }
              }}
              onPlay={(e) => {
                if (adPhaseRef.current !== "none") {
                  try {
                    e.currentTarget.pause()
                  } catch {}
                  return
                }
                notifyExclusiveVideoPlay(effectivePlayerId)
                if (shouldMuteForTranslation()) {
                  e.currentTarget.muted = true
                  e.currentTarget.volume = 0
                  setIsMutedState(true)
                } else if (!initialMuted && !isMobileAutoplayRestricted() && !e.currentTarget.muted) {
                  e.currentTarget.volume = 1
                  setIsMutedState(false)
                } else {
                  setIsMutedState(e.currentTarget.muted || e.currentTarget.volume === 0)
                }
                setIsPlaying(true)
                setPlaybackPhase("playing")
                setShowMoreVideosOverlay(false)
                dismissedPauseOverlayRef.current = false
              }}
              onVolumeChange={(e) => {
                if (shouldMuteForTranslation() && (!e.currentTarget.muted || e.currentTarget.volume > 0)) {
                  e.currentTarget.muted = true
                  e.currentTarget.volume = 0
                  setIsMutedState(true)
                  return
                }
                setIsMutedState(e.currentTarget.muted || e.currentTarget.volume === 0)
              }}
              onPause={(e) => {
                setIsPlaying(false)
                if (!e.currentTarget.seeking && !e.currentTarget.ended && adPhaseRef.current === "none") {
                  setPlaybackPhase("paused")
                  if (!dismissedPauseOverlayRef.current) {
                    setShowMoreVideosOverlay(true)
                  }
                }
              }}
              onEnded={() => {
                setIsPlaying(false)
                setPlaybackPhase("ended")
                if (!endRollDoneRef.current && !effectiveStoppedRef.current) {
                  endRollDoneRef.current = true
                  setAdPhase("endroll")
                  return
                }
                dismissedPauseOverlayRef.current = false
                setShowMoreVideosOverlay(true)
              }}
              onLoadedMetadata={(e) => {
                const d = e.currentTarget.duration
                if (Number.isFinite(d) && d > 0) setDuration(d)
              }}
              onTimeUpdate={(e) => {
                const t = e.currentTarget.currentTime || 0
                resumeHtml5TimeRef.current = t
                const now = Date.now()
                if (now - lastHtml5TimeUiSyncRef.current >= 350) {
                  lastHtml5TimeUiSyncRef.current = now
                  setCurrentTime(t)
                }
              }}
              onError={() => {
                if (activeEmbedUrl) {
                  setHtml5FallbackToEmbed(true)
                } else if (rawYoutubeId) {
                  setHtml5FallbackToYoutube(true)
                } else if (nextUpVideo) {
                  playVideoInlineRef.current(nextUpVideo)
                }
              }}
              className="h-full w-full bg-black object-contain"
            />
          )
        ) : effectiveProvider === "youtube" && resolvedYoutubeId ? (
          <div className="relative h-full w-full overflow-hidden bg-black">
            {resolvedPoster && !ytIframeLoaded && (
              <img
                src={resolvedPoster}
                alt={activeTitle}
                className="absolute inset-0 h-full w-full object-cover z-0"
              />
            )}
            <iframe
              ref={ytIframeRef}
              data-connectln-player-id={effectivePlayerId}
              src={compliantYouTubeSrc}
              title={activeTitle}
              allow="accelerometer; autoplay; clipboard-write; encrypted-media; gyroscope; picture-in-picture; web-share; fullscreen"
              referrerPolicy="strict-origin-when-cross-origin"
              tabIndex={-1}
              onLoad={() => {
                setYtIframeLoaded(true)
                const win = ytIframeRef.current?.contentWindow
                if (win) {
                  win.postMessage(JSON.stringify({ event: "listening", id: 1, channel: "widget" }), "*")
                }
                const mobileRestricted = isMobileAutoplayRestricted()
                // On iPhone/mobile: NEVER call unMute inside async onLoad (WebKit immediately aborts autoplay
                // and shows YouTube's red play button!). Always start muted inline + playVideo!
                if (shouldMuteForTranslation() || mobileRestricted) {
                  sendYtCommand("setVolume", [0])
                  sendYtCommand("mute")
                  setIsMutedState(true)
                  if (effectiveAutoPlay && !effectiveStopped) {
                    sendYtCommand("playVideo")
                    ;[250, 700, 1400].forEach((delay) => {
                      setTimeout(() => {
                        if (
                          !effectiveStoppedRef.current &&
                          (!(window as any).__connectlnModalVideoActive ||
                            isStagedPlayer ||
                            effectivePlayerId === "noctis-frontiers-modal-player") &&
                          adPhaseRef.current === "none" &&
                          ytActualStateRef.current !== 1
                        ) {
                          const w = ytIframeRef.current?.contentWindow
                          if (w) {
                            try {
                              w.postMessage(JSON.stringify({ event: "listening", id: 1, channel: "widget" }), "*")
                            } catch {}
                          }
                          sendYtCommand("mute")
                          sendYtCommand("playVideo")
                        }
                      }, delay)
                    })
                  }
                } else if (!initialMuted) {
                  // Always kick off muted playVideo FIRST so browsers never block cross-origin autoplay,
                  // then unmute cleanly if the session has audio activation!
                  sendYtCommand("mute")
                  if (effectiveAutoPlay && !effectiveStopped) {
                    sendYtCommand("playVideo")
                  }
                  if (hasSessionAudioActivation()) {
                    setTimeout(() => {
                      if (
                        !effectiveStoppedRef.current &&
                        (!(window as any).__connectlnModalVideoActive ||
                          isStagedPlayer ||
                          effectivePlayerId === "noctis-frontiers-modal-player") &&
                        !shouldMuteForTranslation() &&
                        !initialMuted
                      ) {
                        sendYtCommand("unMute")
                        sendYtCommand("setVolume", [100])
                        sendYtCommand("playVideo")
                        setIsMutedState(false)
                      }
                    }, 350)
                    setTimeout(() => {
                      if (
                        !effectiveStoppedRef.current &&
                        (!(window as any).__connectlnModalVideoActive ||
                          isStagedPlayer ||
                          effectivePlayerId === "noctis-frontiers-modal-player") &&
                        !shouldMuteForTranslation() &&
                        !initialMuted
                      ) {
                        if (ytActualStateRef.current === 1) {
                          sendYtCommand("unMute")
                          sendYtCommand("setVolume", [100])
                          setIsMutedState(false)
                        } else if (effectiveAutoPlay && ytActualStateRef.current !== 3) {
                          sendYtCommand("mute")
                          sendYtCommand("playVideo")
                          setIsMutedState(true)
                        }
                      }
                    }, 1200)
                  } else {
                    setIsMutedState(true)
                    ;[300, 900].forEach((delay) => {
                      setTimeout(() => {
                        if (
                          !effectiveStoppedRef.current &&
                          (!(window as any).__connectlnModalVideoActive ||
                            isStagedPlayer ||
                            effectivePlayerId === "noctis-frontiers-modal-player") &&
                          effectiveAutoPlay &&
                          ytActualStateRef.current !== 1
                        ) {
                          sendYtCommand("mute")
                          sendYtCommand("playVideo")
                        }
                      }, delay)
                    })
                  }
                }
              }}
              className={`absolute inset-x-0 -top-[64px] h-[calc(100%+128px)] w-full z-10 border-0 pointer-events-none select-none transition-opacity duration-300 ${
                ytIframeLoaded ? "opacity-100" : "opacity-0"
              }`}
            />
            {/* Clean ConnectLn Floating Sound Pill inside bottom-right of cinema frame (matches native Studio player) */}
            {isPlaying && !effectiveStopped && adPhase === "none" && !showMoreVideosOverlay && !shouldMuteForTranslation() && (
              <button
                type="button"
                data-connectln-mute-toggle="true"
                onClick={(e) => {
                  e.stopPropagation()
                  toggleYouTubeMute()
                }}
                aria-label={isMutedState ? "Unmute video" : "Mute video"}
                className={`absolute bottom-14 right-3 z-20 inline-flex items-center gap-1.5 rounded-full border px-2.5 py-1 text-[10.5px] font-bold text-white shadow-lg backdrop-blur-xs transition cursor-pointer ${
                  isMutedState
                    ? "bg-black/80 hover:bg-black/95 border-white/25"
                    : "bg-black/60 hover:bg-black/85 border-white/20"
                }`}
              >
                {isMutedState ? (
                  <>
                    <VolumeX className="h-3.5 w-3.5 text-amber-400" />
                    <span>Tap for Sound</span>
                  </>
                ) : (
                  <>
                    <Volume2 className="h-3.5 w-3.5 text-emerald-400" />
                    <span>Sound On</span>
                  </>
                )}
              </button>
            )}
          </div>
        ) : resolvedExternalEmbedSrc ? (
          <div className="relative h-full w-full bg-zinc-950">
            {resolvedPoster && (
              <img
                src={resolvedPoster}
                alt={activeTitle}
                className="absolute inset-0 h-full w-full object-cover z-0"
              />
            )}
            {!externalIframeLoaded && (
              <div className="absolute inset-0 z-[5] flex items-center justify-center bg-black/30 pointer-events-none">
                <span className="rounded-full bg-black/70 border border-white/25 px-3 py-1 text-[11px] font-bold text-white backdrop-blur-xs">
                  Loading verified stream...
                </span>
              </div>
            )}
            <iframe
              ref={externalIframeRef}
              key={resolvedExternalEmbedSrc}
              data-connectln-player-id={effectivePlayerId}
              src={resolvedExternalEmbedSrc}
              title={activeTitle}
              frameBorder={0}
              allow="autoplay; fullscreen; picture-in-picture; encrypted-media; web-share"
              allowFullScreen
              referrerPolicy="strict-origin-when-cross-origin"
              onLoad={() => {
                setExternalIframeLoaded(true)
                if (effectiveProvider === "vimeo") {
                  ;["play", "playing", "pause", "ended", "timeupdate", "volumechange"].forEach((evtName) => {
                    sendVimeoCommand("addEventListener", evtName)
                  })
                  const kickVimeoAudioAndPlay = () => {
                    if (effectiveStoppedRef.current || adPhaseRef.current !== "none") return
                    if (shouldMuteForTranslation() || initialMuted) {
                      sendVimeoCommand("setMuted", true)
                      sendVimeoCommand("setVolume", 0)
                      setIsMutedState(true)
                    } else if (
                      !isMobileAutoplayRestricted() ||
                      isMobileAudioUnlocked() ||
                      hasSessionAudioActivation()
                    ) {
                      vimeoLastUnmuteAtRef.current = Date.now()
                      vimeoAutoUnmutedRef.current = true
                      sendVimeoCommand("setMuted", false)
                      sendVimeoCommand("setVolume", 1)
                      setIsMutedState(false)
                    }
                    if (effectiveAutoPlay) {
                      sendVimeoCommand("play")
                    }
                  }
                  kickVimeoAudioAndPlay()
                  setTimeout(() => {
                    if (!effectiveStoppedRef.current && adPhaseRef.current === "none" && !vimeoAutoUnmutedRef.current) {
                      kickVimeoAudioAndPlay()
                    }
                  }, 350)
                  // Cold-session autoplay safety net: if unmuted play was blocked by the browser before any user click,
                  // immediately start muted so playback never freezes, then auto-unmute on first gesture.
                  setTimeout(() => {
                    if (
                      !effectiveStoppedRef.current &&
                      effectiveAutoPlay &&
                      adPhaseRef.current === "none" &&
                      !vimeoPlayingRef.current
                    ) {
                      sendVimeoCommand("setMuted", true)
                      sendVimeoCommand("setVolume", 0)
                      sendVimeoCommand("play")
                      setIsMutedState(true)
                    }
                  }, 950)
                }
              }}
              className={`relative z-10 h-full w-full border-0 transition-opacity duration-300 ${
                externalIframeLoaded ? "opacity-100" : "opacity-0"
              }`}
            />
          </div>
        ) : (
          <div className="relative flex h-full w-full flex-col items-center justify-center bg-zinc-950 text-white">
            {resolvedPoster && (
              <img
                src={resolvedPoster}
                alt={activeTitle}
                className="absolute inset-0 h-full w-full object-cover opacity-80"
              />
            )}
            <div className="absolute inset-0 bg-gradient-to-t from-black/85 via-black/40 to-black/20" />
            <div className="relative z-10 flex flex-col items-center gap-2.5 px-4 text-center max-w-md">
              <p className="text-sm font-extrabold text-white drop-shadow line-clamp-2">
                {activeTitle}
              </p>
              <div className="flex flex-wrap items-center justify-center gap-2">
                {activeSourceVideoUrl && (
                  <a
                    href={activeSourceVideoUrl}
                    target="_blank"
                    rel="noreferrer"
                    className="inline-flex items-center gap-1.5 rounded-full bg-[#0A66C2] hover:bg-[#004182] px-4 py-1.5 text-xs font-bold text-white shadow-md transition-colors"
                  >
                    <Play className="h-3.5 w-3.5 fill-white" />
                    <span>Watch Original Video ↗</span>
                  </a>
                )}
                <button
                  type="button"
                  onClick={() => setShowMoreVideosOverlay(true)}
                  className="inline-flex items-center gap-1.5 rounded-full bg-white/15 hover:bg-white/25 border border-white/30 px-3.5 py-1.5 text-xs font-bold text-white backdrop-blur-xs cursor-pointer"
                >
                  <PlayCircle className="h-3.5 w-3.5" />
                  <span>Play Next Verified Video</span>
                </button>
              </div>
            </div>
          </div>
        )}

        {/* Full-Length VibeLoop Market & Bazaar Marketplace Pre-Roll (Start), Mid-Roll, & Pre-End Video Adverts */}
        {!effectiveStopped && (adPhase === "preroll" || adPhase === "midroll" || adPhase === "endroll") && (
          <VibeLoopVideoAdBumper
            phase={adPhase}
            seedKey={activeMediaSeedKey}
            playerId={effectivePlayerId}
            skipAfterSeconds={5}
            preferMuted={false}
            onComplete={() => {
              const completedPhase = adPhaseRef.current
              adPhaseRef.current = "none"
              setAdPhase("none")
              setShowMoreVideosOverlay(false)
              const v = html5VideoRef.current
              const atEnd =
                completedPhase === "endroll" &&
                (playbackPhase === "ended" ||
                  (v ? v.ended || (Number.isFinite(v.duration) && v.duration > 0 && v.currentTime >= v.duration - 0.8) : currentTime >= duration - 0.8))
              if (atEnd) {
                setIsPlaying(false)
                setPlaybackPhase("ended")
                dismissedPauseOverlayRef.current = false
                setShowMoreVideosOverlay(true)
                return
              }
              setIsPlaying(true)
              setPlaybackPhase("playing")
              if (v) {
                if (completedPhase === "preroll") {
                  try {
                    v.currentTime = 0
                  } catch {}
                }
                v.play().catch(() => {})
              } else if (ytIframeRef.current?.contentWindow) {
                try {
                  if (completedPhase === "preroll") {
                    ytIframeRef.current.contentWindow.postMessage(
                      JSON.stringify({ event: "command", func: "seekTo", args: [0, true] }),
                      "*"
                    )
                  }
                  if (!initialMuted && !shouldMuteForTranslation()) {
                    ytIframeRef.current.contentWindow.postMessage(
                      JSON.stringify({ event: "command", func: "unMute", args: [] }),
                      "*"
                    )
                    ytIframeRef.current.contentWindow.postMessage(
                      JSON.stringify({ event: "command", func: "setVolume", args: [100] }),
                      "*"
                    )
                    setIsMutedState(false)
                  }
                  ytIframeRef.current.contentWindow.postMessage(
                    JSON.stringify({ event: "command", func: "playVideo", args: [] }),
                    "*"
                  )
                } catch {}
              } else if (effectiveProvider === "vimeo") {
                if (!initialMuted && !shouldMuteForTranslation()) {
                  sendVimeoCommand("setMuted", false)
                  sendVimeoCommand("setVolume", 1)
                  setIsMutedState(false)
                }
                sendVimeoCommand("play")
              }
            }}
          />
        )}

        {/* ConnectLn Native Custom Player Controls Overlay (Zero YouTube Popups/Links) */}
        {effectiveProvider === "youtube" &&
          activeYoutubeId &&
          adPhase === "none" &&
          !isStoppedByOther &&
          !showMoreVideosOverlay && (
            <div
              data-connectln-player-controls="true"
              className="absolute inset-0 z-10 flex flex-col justify-end pointer-events-none"
            >
              {/* Transparent canvas click target to pause/play cleanly inside ConnectLn */}
              <button
                type="button"
                tabIndex={-1}
                aria-hidden="true"
                onClick={handleCanvasClick}
                className="absolute inset-0 z-0 w-full h-full bg-transparent pointer-events-auto cursor-pointer focus:outline-none"
              />

              {/* Bottom Control Bar: Seek Slider, Play/Pause, -10s/+10s, Mute, Time, Videos, Fullscreen */}
              <div
                onClick={(e) => e.stopPropagation()}
                className={`relative z-10 bg-gradient-to-t from-black/90 via-black/70 to-transparent px-3 pt-4 pb-2 text-white pointer-events-auto transition-opacity duration-200 space-y-1.5 ${
                  controlsVisible || !isPlaying
                    ? "opacity-100"
                    : "opacity-0 group-hover/canvas:opacity-100"
                }`}
              >
                <input
                  type="range"
                  aria-label="Seek video"
                  min={0}
                  max={Math.max(1, Math.floor(duration))}
                  value={Math.min(Math.floor(currentTime), Math.floor(duration))}
                  onChange={(e) => seekYouTubeTo(Number(e.target.value))}
                  className="w-full h-1.5 accent-[#0A66C2] bg-white/25 rounded-lg cursor-pointer"
                />

                <div className="flex items-center justify-between gap-2">
                  <div className="flex items-center gap-1.5 sm:gap-2">
                    <button
                      type="button"
                      onClick={toggleYouTubePlayPause}
                      aria-label={isPlaying ? "Pause video" : "Play video"}
                      className="inline-flex items-center justify-center rounded-full bg-white/15 hover:bg-[#0A66C2] p-1.5 text-white cursor-pointer transition-colors"
                    >
                      {isPlaying ? (
                        <Pause className="h-3.5 w-3.5 fill-white" />
                      ) : (
                        <Play className="h-3.5 w-3.5 fill-white ml-0.5" />
                      )}
                    </button>

                    <button
                      type="button"
                      onClick={() => seekYouTubeBy(-10)}
                      aria-label="Rewind 10 seconds"
                      className="hidden sm:inline-flex items-center gap-0.5 rounded-full bg-white/10 hover:bg-white/25 px-2 py-1 text-[10px] font-bold text-white cursor-pointer transition-colors"
                    >
                      <RotateCcw className="h-3 w-3" />
                      <span>10s</span>
                    </button>

                    <button
                      type="button"
                      onClick={() => seekYouTubeBy(10)}
                      aria-label="Forward 10 seconds"
                      className="hidden sm:inline-flex items-center gap-0.5 rounded-full bg-white/10 hover:bg-white/25 px-2 py-1 text-[10px] font-bold text-white cursor-pointer transition-colors"
                    >
                      <span>10s</span>
                      <RotateCw className="h-3 w-3" />
                    </button>

                    <button
                      type="button"
                      onClick={toggleYouTubeMute}
                      aria-label={isMutedState ? "Unmute video" : "Mute video"}
                      className="inline-flex items-center justify-center rounded-full bg-white/15 hover:bg-white/25 p-1.5 text-white cursor-pointer transition-colors"
                    >
                      {isMutedState ? (
                        <VolumeX className="h-3.5 w-3.5" />
                      ) : (
                        <Volume2 className="h-3.5 w-3.5" />
                      )}
                    </button>

                    <span className="font-mono text-[10px] sm:text-[11px] text-zinc-200 select-none">
                      {formatMediaTime(currentTime)} / {formatMediaTime(duration)}
                    </span>
                  </div>

                  <div className="flex items-center gap-1.5">
                    <button
                      type="button"
                      data-connectln-inplayer-more-bottom="true"
                      onClick={openInPlayerMoreVideos}
                      className="inline-flex items-center gap-1 rounded-full bg-white/15 hover:bg-[#0A66C2] px-2.5 py-1 text-[10px] font-bold text-white cursor-pointer transition-colors"
                    >
                      <Film className="h-3 w-3 text-amber-300" />
                      <span>Videos</span>
                    </button>

                    <button
                      type="button"
                      onClick={toggleFullscreen}
                      aria-label={isFullscreen ? "Exit fullscreen" : "Fullscreen"}
                      className="inline-flex items-center justify-center rounded-full bg-white/15 hover:bg-white/25 p-1.5 text-white cursor-pointer transition-colors"
                    >
                      {isFullscreen ? (
                        <Minimize2 className="h-3.5 w-3.5" />
                      ) : (
                        <Maximize2 className="h-3.5 w-3.5" />
                      )}
                    </button>
                  </div>
                </div>
              </div>
            </div>
          )}

        {/* Native ConnectLn "More Videos" Overlay Covering Paused/Ended Canvas (Keeps Users Inside ConnectLn) */}
        {showMoreVideosOverlay && !isStoppedByOther && (
          <div className="absolute inset-0 z-20 flex flex-col justify-between bg-gradient-to-t from-black/95 via-black/85 to-black/75 p-3 sm:p-4 text-white backdrop-blur-[2px]">
            <div className="flex flex-wrap items-center justify-between gap-2">
              <div className="flex items-center gap-1.5 flex-wrap">
                {inlineVideoHistory.length > 0 && (
                  <button
                    type="button"
                    data-connectln-inline-back="true"
                    onClick={handleReturnToPreviousInlineVideo}
                    className="inline-flex items-center gap-1 rounded-full bg-white/15 hover:bg-[#0A66C2] border border-white/25 px-2.5 py-1 text-[11px] font-bold text-white cursor-pointer"
                  >
                    <ChevronLeft className="h-3.5 w-3.5" />
                    <span>Previous Video</span>
                  </button>
                )}
                <span className="inline-flex items-center gap-1.5 rounded-full bg-zinc-900/90 border border-white/20 px-2.5 py-1 text-[10px] font-bold text-amber-300">
                  <Film className="h-3 w-3" />
                  <span>
                    {playbackPhase === "ended"
                      ? upNextCountdown !== null
                        ? `Auto-playing Up Next in ${upNextCountdown}s…`
                        : "Up Next"
                      : "Paused · More Videos"}
                  </span>
                </span>
                {playbackPhase === "ended" && upNextCountdown !== null && (
                  <button
                    type="button"
                    onClick={() => {
                      upNextCancelledRef.current = true
                      setUpNextCountdown(null)
                    }}
                    className="rounded-full bg-white/15 hover:bg-white/25 border border-white/25 px-2.5 py-1 text-[10px] font-bold text-white cursor-pointer"
                  >
                    Cancel Auto-Play
                  </button>
                )}
              </div>

              <div className="flex items-center gap-1.5">
                <button
                  type="button"
                  onClick={handleResumePlayer}
                  className="inline-flex items-center gap-1.5 rounded-full bg-[#0A66C2] hover:bg-[#004182] px-3 py-1 text-[11px] font-bold text-white shadow-md cursor-pointer"
                >
                  {playbackPhase === "ended" ? (
                    <RotateCcw className="h-3 w-3" />
                  ) : (
                    <Play className="h-3 w-3 fill-white" />
                  )}
                  <span>{playbackPhase === "ended" ? "Replay" : "Resume"}</span>
                </button>
                {!isStagedPlayer && (
                  <button
                    type="button"
                    onClick={() => openInConnectLnStage(currentVideoAsStaged)}
                    className="inline-flex items-center gap-1 rounded-full bg-white/15 hover:bg-white/25 border border-white/25 px-2.5 py-1 text-[11px] font-bold text-white cursor-pointer"
                  >
                    <Maximize2 className="h-3 w-3" />
                    <span>Stage Player</span>
                  </button>
                )}
                <button
                  type="button"
                  onClick={() => {
                    dismissedPauseOverlayRef.current = true
                    setShowMoreVideosOverlay(false)
                  }}
                  aria-label="Dismiss More Videos overlay"
                  className="rounded-full bg-black/60 hover:bg-black/85 border border-white/20 p-1 text-zinc-200 hover:text-white cursor-pointer"
                >
                  <X className="h-3.5 w-3.5" />
                </button>
              </div>
            </div>

            <div className="space-y-2 mt-2">
              <div className="flex items-center justify-between gap-2">
                <p className="text-xs sm:text-sm font-extrabold text-white">
                  More Videos
                </p>
                <button
                  type="button"
                  onClick={() =>
                    openInConnectLnStage(moreVideosList[0] || currentVideoAsStaged)
                  }
                  className="inline-flex items-center gap-1 rounded-full bg-amber-500 hover:bg-amber-400 px-3 py-1 text-[11px] font-extrabold text-zinc-950 shadow-sm cursor-pointer shrink-0"
                >
                  <span>Stage New Player →</span>
                </button>
              </div>

              <div className="flex gap-2.5 overflow-x-auto pb-1">
                {moreVideosList.slice(0, 8).map((vid, idx) => {
                  const isNextAuto =
                    playbackPhase === "ended" &&
                    upNextCountdown !== null &&
                    nextUpVideo &&
                    (vid.youtubeId || vid.directVideoUrl || vid.title) ===
                      (nextUpVideo.youtubeId || nextUpVideo.directVideoUrl || nextUpVideo.title)
                  return (
                  <button
                    key={`${vid.youtubeId || vid.directVideoUrl || vid.title}-${idx}`}
                    type="button"
                    data-connectln-inplayer-video-card="true"
                    onClick={() => playVideoInline(vid)}
                    className={`group flex w-44 sm:w-52 shrink-0 flex-col overflow-hidden rounded-xl border bg-zinc-900/95 hover:border-amber-400 text-left shadow-lg transition-all cursor-pointer ${
                      isNextAuto
                        ? "border-amber-400 ring-2 ring-amber-400/60"
                        : "border-white/20"
                    }`}
                  >
                    <div className="relative h-22 sm:h-24 w-full bg-black overflow-hidden">
                      {vid.thumbnailUrl ? (
                        <img
                          src={vid.thumbnailUrl}
                          alt={vid.title}
                          className="h-full w-full object-cover group-hover:scale-105 transition-transform duration-300"
                        />
                      ) : (
                        <div className="h-full w-full flex items-center justify-center bg-zinc-800 text-zinc-400 text-xs">
                          HD Video
                        </div>
                      )}
                      {isNextAuto && (
                        <span className="absolute top-1.5 left-1.5 z-10 rounded-full bg-amber-400 px-2 py-0.5 text-[9.5px] font-black text-zinc-950 shadow">
                          Next in {upNextCountdown}s
                        </span>
                      )}
                      <div className="absolute inset-0 bg-black/25 flex items-center justify-center">
                        <span className="flex h-8 w-8 items-center justify-center rounded-full bg-[#0A66C2]/95 text-white shadow-md">
                          <Play className="h-3.5 w-3.5 fill-white ml-0.5" />
                        </span>
                      </div>
                    </div>
                    <div className="p-2 space-y-0.5">
                      <p className="text-[11px] font-bold text-white line-clamp-2 leading-snug group-hover:text-amber-300">
                        {vid.title}
                      </p>
                      <p className="text-[10px] text-zinc-400 truncate">
                        {vid.speaker || "Studio"}
                      </p>
                    </div>
                  </button>
                  )
                })}
              </div>
            </div>
          </div>
        )}
      </div>
      </div>
      </div>

      {/* Compliant In-Platform Attribution Strip Positioned Strictly BELOW the Video Frame */}
      <div className="flex flex-nowrap h-[34px] items-center justify-between gap-2 bg-zinc-950 border-t border-zinc-800/90 px-3 text-[11px] text-zinc-300 overflow-hidden">
        <div className="flex items-center gap-2 min-w-0 flex-nowrap overflow-hidden">
          <span
            className={`inline-flex items-center gap-1 rounded-full border px-2 py-0.5 text-[10px] font-bold shrink-0 ${providerMeta.pillClass}`}
          >
            {effectiveProvider === "connectln_native" && <ShieldCheck className="h-3 w-3" />}
            {providerMeta.badge}
          </span>
          <span className="truncate font-semibold text-zinc-100">{activeSpeaker}</span>
          {licenseLabel && !/youtube/i.test(licenseLabel) && (
            <span className="text-[10px] text-zinc-400 hidden sm:inline">
              · {licenseLabel}
            </span>
          )}
        </div>

        <div className="flex items-center gap-2 shrink-0">
          {!isStagedPlayer && (
            <span className="hidden sm:inline-flex items-center gap-1 text-[10px] font-semibold text-emerald-300">
              <ShieldCheck className="h-3 w-3" />
              <span>Verified Stream</span>
            </span>
          )}
          <button
            type="button"
            data-connectln-more-videos="true"
            onClick={() =>
              openInConnectLnStage(
                isStagedPlayer && moreVideosList[0]
                  ? moreVideosList[0]
                  : currentVideoAsStaged
              )
            }
            className="inline-flex items-center gap-1.5 rounded-full border border-sky-500/40 bg-[#0A66C2]/20 hover:bg-[#0A66C2] px-2.5 py-0.5 text-[10px] font-bold text-sky-100 hover:text-white transition-colors shrink-0 cursor-pointer"
          >
            <PlayCircle className="h-3 w-3" />
            <span>{isStagedPlayer ? "Next Video" : "More Videos"}</span>
          </button>
        </div>
      </div>

      {/* Deep Subject Reference Links & "Other Videos from This Creator" Strip */}
      <ConnectLnCreatorSubjectStrip
        activeTitle={activeTitle}
        activeSpeaker={activeSpeaker}
        activeSpeakerRole={activeSpeakerRole}
        activeDescription={activeDescription}
        activeTakeaways={activeTakeaways}
        activeYoutubeId={activeYoutubeId}
        moreVideosList={moreVideosList}
        onPlayVideoInline={playVideoInline}
      />

      {/* DOCKED NOCTIS LIVE VIDEO LANGUAGE INTERPRETER & VOICE DUBBING BAR (Always mounted so height NEVER jumps when videos start/stop!) */}
      <NoctisVideoInterpreterPopup
        playerId={effectivePlayerId}
        dockedBelow={true}
        youtubeId={activeYoutubeId || geminiOriginal?.youtubeId || undefined}
        title={activeTitle}
        speaker={activeSpeaker}
        speakerRole={activeSpeakerRole}
        serialPlate={activeSerialPlate}
        description={activeDescription}
        takeaways={activeTakeaways}
        sourceLanguage={normalizedSourceLang}
        sourceLanguageLabel={resolvedSourceLangLabel}
        onTranslatedMeta={({ title: nextTranslatedTitle, targetLang }) => {
          if (targetLang === normalizedSourceLang) {
            setTranslatedDisplayTitle(null)
          } else if (nextTranslatedTitle && nextTranslatedTitle.trim().length > 0) {
            setTranslatedDisplayTitle(nextTranslatedTitle.trim())
          }
        }}
        onDetectedSourceLanguage={(detectedLang) => {
          const clean = String(detectedLang || "").trim().toLowerCase().split("-")[0]
          if (!clean) return
          if (clean !== sourceLangRef.current) {
            sourceLangRef.current = clean
            setDetectedSourceLangOverride(clean)
            const w = typeof window !== "undefined" ? (window as any) : {}
            const activeTarget = String(
              w.__noctisPreferredAudioLang || language || "en"
            ).toLowerCase()
            const needsDuck = Boolean(
              activeTarget && activeTarget !== clean && w.__noctisDubPausedByUser !== true
            )
            isInterpretingNeededRef.current = needsDuck
            if (needsDuck) {
              isVoiceDuckingRef.current = true
              applyVoiceDuckingToPlayer(true)
            }
          }
        }}
        currentTime={currentTime}
        duration={duration}
        isPlaying={isPlaying && !effectiveStopped && adPhase === "none"}
          onRestartVideoFromBeginning={(shouldMuteOriginal) => {
            if (isExternallyPaused) onRequestExternalPlay?.()
            restartReinforceTimersRef.current.forEach((t) => clearTimeout(t))
            restartReinforceTimersRef.current = []
            notifyExclusiveVideoPlay(effectivePlayerId)
            setIsStoppedByOther(false)
            setShowMoreVideosOverlay(false)
            dismissedPauseOverlayRef.current = false
            setPlaybackPhase("playing")
            setCurrentTime(0)
            lastYtTelemetryAtRef.current = 0

            const muteOriginal =
              typeof shouldMuteOriginal === "boolean"
                ? shouldMuteOriginal
                : shouldMuteForTranslation()

            isVoiceDuckingRef.current = muteOriginal
            isInterpretingNeededRef.current = muteOriginal
            setIsMutedState(initialMuted || muteOriginal)

            const applyRestart = () => {
              if (isHtml5Direct && html5VideoRef.current) {
                try {
                  html5VideoRef.current.muted = initialMuted || muteOriginal
                  html5VideoRef.current.volume = initialMuted || muteOriginal ? 0 : 1
                  html5VideoRef.current.currentTime = 0
                  html5VideoRef.current.play().catch(() => {})
                } catch {}
              } else if (effectiveProvider === "youtube") {
                if (initialMuted || muteOriginal) {
                  sendYtCommand("setVolume", [0])
                  sendYtCommand("mute")
                } else {
                  sendYtCommand("unMute")
                  sendYtCommand("setVolume", [100])
                }
                sendYtCommand("seekTo", [0, true])
                sendYtCommand("playVideo")
              } else if (effectiveProvider === "vimeo") {
                const extWin = externalIframeRef.current?.contentWindow
                if (extWin) {
                  try {
                    extWin.postMessage(JSON.stringify({ method: "setMuted", value: initialMuted || muteOriginal }), "*")
                    extWin.postMessage(JSON.stringify({ method: "setVolume", value: initialMuted || muteOriginal ? 0 : 1 }), "*")
                    extWin.postMessage(JSON.stringify({ method: "setCurrentTime", value: 0 }), "*")
                    extWin.postMessage(JSON.stringify({ method: "play" }), "*")
                  } catch {}
                }
              }
            }

            applyRestart()
            // Reinforce seekTo(0) once after 260ms so YouTube iframe reliably starts cleanly at 0:00
            const t1 = setTimeout(() => {
              setCurrentTime(0)
              applyRestart()
            }, 260)
            restartReinforceTimersRef.current.push(t1)
            setIsPlaying(true)
          }}
          onRequestPlayVideo={() => {
            if (isExternallyPaused) onRequestExternalPlay?.()
            notifyExclusiveVideoPlay(effectivePlayerId)
            setIsStoppedByOther(false)
            setShowMoreVideosOverlay(false)
            dismissedPauseOverlayRef.current = false
            setPlaybackPhase("playing")
            if (isHtml5Direct && html5VideoRef.current) {
              html5VideoRef.current.muted = shouldMuteForTranslation()
              html5VideoRef.current.play().catch(() => {})
            } else if (effectiveProvider === "youtube") {
              if (shouldMuteForTranslation()) {
                sendYtCommand("setVolume", [0])
                sendYtCommand("mute")
              }
              sendYtCommand("playVideo")
            } else if (effectiveProvider === "vimeo") {
              if (shouldMuteForTranslation() || initialMuted) {
                sendVimeoCommand("setMuted", true)
                sendVimeoCommand("setVolume", 0)
              } else {
                vimeoLastUnmuteAtRef.current = Date.now()
                vimeoAutoUnmutedRef.current = true
                sendVimeoCommand("setMuted", false)
                sendVimeoCommand("setVolume", 1)
                setIsMutedState(false)
              }
              sendVimeoCommand("play")
            }
            setIsPlaying(true)
          }}
          onMuteOriginalVideo={(shouldDuck) => {
            isVoiceDuckingRef.current = shouldDuck
            if (!shouldDuck) {
              isInterpretingNeededRef.current = false
            }
            applyVoiceDuckingToPlayer(shouldDuck)
          }}
        />
    </div>
  )
}

export function ConnectLnCreatorSubjectStrip({
  activeTitle,
  activeSpeaker,
  activeSpeakerRole,
  activeDescription,
  activeTakeaways,
  activeYoutubeId,
  moreVideosList,
  onPlayVideoInline,
}: {
  activeTitle: string
  activeSpeaker: string
  activeSpeakerRole?: string
  activeDescription?: string
  activeTakeaways?: string[]
  activeYoutubeId?: string
  moreVideosList: StagedConnectLnVideo[]
  onPlayVideoInline: (v: StagedConnectLnVideo) => void
}) {
  const [expanded, setExpanded] = useState(false)
  const [noctisSummaryModal, setNoctisSummaryModal] = useState<{
    label: string
    href: string
  } | null>(null)

  // Match other videos by the same creator/channel first, then related subject videos
  const creatorAndSubjectVideos = useMemo(() => {
    const cleanSpeaker = (activeSpeaker || "").toLowerCase().trim()
    const speakerTokens = cleanSpeaker
      .split(/[^a-z0-9]+/)
      .filter((t) => t.length >= 3 && !["connectln", "original", "guild", "studio", "master", "the", "and"].includes(t))
    const bySameCreator = moreVideosList.filter((v) => {
      if (v.youtubeId && v.youtubeId === activeYoutubeId) return false
      const sp = (v.speaker || "").toLowerCase()
      return (
        (cleanSpeaker && sp === cleanSpeaker) ||
        speakerTokens.some((tok) => sp.includes(tok) || (v.title || "").toLowerCase().includes(tok))
      )
    })
    const remaining = moreVideosList.filter(
      (v) =>
        (!v.youtubeId || v.youtubeId !== activeYoutubeId) &&
        !bySameCreator.some((c) => (c.youtubeId || c.title) === (v.youtubeId || v.title))
    )
    return [...bySameCreator, ...remaining].slice(0, 6)
  }, [activeSpeaker, activeYoutubeId, moreVideosList])

  const subjectReferenceLinks = useMemo(() => {
    const q = encodeURIComponent(`${activeTitle} ${activeSpeaker || ""}`.trim())
    const creatorQ = encodeURIComponent(activeSpeaker || activeTitle)
    return [
      {
        label: `More from ${activeSpeaker || "Creator"} (Channel & Archive)`,
        href: `https://www.youtube.com/results?search_query=${creatorQ}`,
      },
      {
        label: "Subject Standards & Technical Reference",
        href: `https://scholar.google.com/scholar?q=${encodeURIComponent(activeTitle)}`,
      },
      {
        label: "Video Topic Deep-Dive & Field Guides",
        href: `https://www.youtube.com/results?search_query=${q}`,
      },
    ]
  }, [activeTitle, activeSpeaker])

  return (
    <div className="bg-zinc-950 border-t border-zinc-800/80 px-3 py-1.5 text-[11px] text-zinc-300">
      <div className="flex flex-nowrap items-center justify-between gap-2 h-[24px] overflow-hidden">
        <button
          type="button"
          data-testid="toggle-subject-links-creator-videos"
          onClick={() => setExpanded((prev) => !prev)}
          className="inline-flex items-center gap-1.5 text-[11px] font-bold text-amber-300 hover:text-amber-200 cursor-pointer truncate min-w-0"
        >
          <span className="truncate">📚 Subject Deep-Dive, Reference Links &amp; More Videos from {activeSpeaker || "Creator"}</span>
          <span className="shrink-0">{expanded ? "▴" : "▾"}</span>
        </button>
        <div className="hidden md:flex items-center gap-2 flex-nowrap shrink-0">
          {subjectReferenceLinks.slice(0, 2).map((lnk) => (
            <button
              key={lnk.label}
              type="button"
              onClick={() => setNoctisSummaryModal(lnk)}
              className="text-[10px] font-semibold text-sky-300 hover:text-sky-200 underline cursor-pointer"
            >
              ✨ {lnk.label} (Noctis Pop-Out)
            </button>
          ))}
        </div>
      </div>

      {expanded && (
        <div className="mt-2.5 pt-2.5 border-t border-zinc-800 space-y-3">
          {/* Subject Summary & Key Takeaways */}
          <div className="space-y-1.5">
            <p className="text-xs font-extrabold text-white">
              {activeTitle} — <span className="text-amber-300">{activeSpeaker}</span>
              {activeSpeakerRole ? <span className="text-zinc-400 font-normal"> · {activeSpeakerRole}</span> : null}
            </p>
            {activeDescription && (
              <p className="text-[11px] text-zinc-300 leading-relaxed">{activeDescription}</p>
            )}
            {activeTakeaways && activeTakeaways.length > 0 && (
              <ul className="grid grid-cols-1 sm:grid-cols-2 gap-1 pt-1">
                {activeTakeaways.slice(0, 4).map((tk, i) => (
                  <li key={i} className="text-[10.5px] text-emerald-300 flex items-start gap-1.5">
                    <span>✓</span>
                    <span>{tk}</span>
                  </li>
                ))}
              </ul>
            )}
          </div>

          {/* Clickable Reference Links (In-App Noctis Summary Pop-Out) */}
          <div className="flex flex-wrap items-center gap-2">
            <span className="text-[10px] font-extrabold uppercase tracking-wider text-zinc-400">
              Reference Links (Noctis In-App Summary):
            </span>
            {subjectReferenceLinks.map((lnk) => (
              <button
                key={lnk.label}
                type="button"
                onClick={() => setNoctisSummaryModal(lnk)}
                className="rounded-lg border border-sky-500/30 bg-sky-950/40 hover:bg-sky-900/50 px-2.5 py-1 text-[10.5px] font-bold text-sky-200 cursor-pointer"
              >
                ✨ {lnk.label}
              </button>
            ))}
          </div>

          {/* Other Videos from This Person / Creator & Subject */}
          {creatorAndSubjectVideos.length > 0 && (
            <div className="space-y-1.5">
              <p className="text-[10.5px] font-extrabold uppercase tracking-wider text-amber-300">
                Other Videos from {activeSpeaker || "This Creator"} &amp; Subject Enclave ({creatorAndSubjectVideos.length})
              </p>
              <div className="flex gap-2.5 overflow-x-auto pb-1">
                {creatorAndSubjectVideos.map((vid, idx) => (
                  <button
                    key={`${vid.youtubeId || vid.title}-${idx}`}
                    type="button"
                    onClick={() => onPlayVideoInline(vid)}
                    className="group w-44 shrink-0 rounded-xl border border-zinc-800 bg-zinc-900/90 hover:border-amber-400 p-2 text-left transition-all cursor-pointer flex flex-col justify-between"
                  >
                    <div>
                      <p className="text-[11px] font-bold text-white line-clamp-2 group-hover:text-amber-300 leading-snug">
                        {vid.title}
                      </p>
                      <p className="text-[10px] text-zinc-400 truncate mt-1">
                        {vid.speaker || activeSpeaker}
                      </p>
                    </div>
                    <span className="mt-1.5 inline-flex items-center gap-1 text-[10px] font-extrabold text-sky-300">
                      ▶ Play in ConnectLn
                    </span>
                  </button>
                ))}
              </div>
            </div>
          )}
        </div>
      )}

      {noctisSummaryModal && (
        <div
          onClick={() => setNoctisSummaryModal(null)}
          className="fixed inset-0 z-[80] bg-black/80 backdrop-blur-xs flex items-center justify-center p-4"
        >
          <div
            onClick={(e) => e.stopPropagation()}
            className="bg-white text-zinc-900 border-2 border-[#0B1F3A] rounded-2xl max-w-xl w-full overflow-hidden shadow-2xl"
          >
            <div className="bg-[#0B1F3A] text-white px-4 py-3 flex items-center justify-between gap-2 border-b-2 border-[#B8935A]">
              <div>
                <span className="rounded bg-[#E6C687] text-[#0B1F3A] px-2 py-0.5 text-[9.5px] font-black uppercase">
                  ✨ Noctis In-App Page Summary · Stays Inside ConnectLn
                </span>
                <h4 className="text-sm font-extrabold text-white mt-1">
                  {noctisSummaryModal.label}
                </h4>
              </div>
              <button
                type="button"
                onClick={() => setNoctisSummaryModal(null)}
                className="rounded-full bg-white/15 hover:bg-white/25 px-3 py-1 text-xs font-bold text-white cursor-pointer"
              >
                ✕ Close
              </button>
            </div>
            <div className="p-4 space-y-3 bg-[#FAF7F2] text-xs">
              <div className="rounded-xl border border-[#D8CFC0] bg-white p-3.5 space-y-1.5">
                <p className="text-[10px] font-mono font-extrabold uppercase text-[#9A7438]">
                  NOCTIS EXECUTIVE SYNTHESIS · {activeSpeaker}
                </p>
                <p className="text-zinc-800 leading-relaxed font-medium">
                  Noctis has summarized the reference archive for <strong>{activeTitle}</strong> by{" "}
                  <strong>{activeSpeaker}</strong>{activeSpeakerRole ? ` (${activeSpeakerRole})` : ""} so you never have to leave ConnectLn.
                </p>
                {activeDescription && (
                  <p className="text-zinc-600 leading-relaxed">{activeDescription}</p>
                )}
              </div>
              {activeTakeaways && activeTakeaways.length > 0 && (
                <div className="rounded-xl border border-[#D8CFC0] bg-white p-3.5 space-y-1.5">
                  <p className="text-[10px] font-mono font-extrabold uppercase text-[#0B1F3A]">
                    KEY TECHNICAL TAKEAWAYS &amp; STANDARDS
                  </p>
                  <ul className="space-y-1.5 text-zinc-700">
                    {activeTakeaways.map((tk, i) => (
                      <li key={i} className="flex items-start gap-2">
                        <span className="font-extrabold text-emerald-700">✓</span>
                        <span>{tk}</span>
                      </li>
                    ))}
                  </ul>
                </div>
              )}
            </div>
          </div>
        </div>
      )}
    </div>
  )
}
