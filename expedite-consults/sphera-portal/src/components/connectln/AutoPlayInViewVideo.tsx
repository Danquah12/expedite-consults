"use client"

import React, { useEffect, useId, useMemo, useRef, useState } from "react"
import { Film, Play, PlayCircle, ShieldCheck, Volume2, VolumeX, X } from "lucide-react"
import { useLanguage } from "@/context/LanguageContext"
import {
  registerViewportVideoSlot,
  notifyManualVideoOverride,
} from "@/lib/connectln-settings"
import {
  CONNECTLN_VIDEO_PLAY_EVENT,
  ConnectLnCreatorSubjectStrip,
  notifyExclusiveVideoPlay,
} from "@/components/connectln/ConnectLnStudioPlayer"
import { NoctisVideoInterpreterPopup } from "@/components/connectln/NoctisVideoInterpreterPopup"
import {
  getConnectLnMoreVideosCatalog,
  type StagedConnectLnVideo,
} from "@/lib/connectln-video-stage"
import { PROFESSION_KLING_VIDEO_FEED_SHOWCASE } from "@/lib/connectln-profession-photos"
import { inferVideoSourceLanguage } from "@/lib/video-source-language"

const SAFE_FALLBACK_AI_VIDEO = {
  src: "/videos/connectln-professions/carpenter-timber-kling.mp4?v=2",
  poster: "/videos/connectln-professions/carpenter-timber-kling-poster.jpg",
}

interface AutoPlayInViewVideoProps {
  src: string
  poster?: string
  slotId?: string
  testId?: string
  className?: string
  loop?: boolean
  videoRefExternal?: React.MutableRefObject<HTMLVideoElement | null>
  /** Enables the full ConnectLn Studio bar: More Videos, Subject Deep-Dive & Audio/Subtitles language switcher */
  showStudioControls?: boolean
  title?: string
  speaker?: string
  speakerRole?: string
  description?: string
  takeaways?: string[]
  serialPlate?: string
  sourceLanguage?: string
  sourceLanguageLabel?: string
}

export function AutoPlayInViewVideo({
  src,
  poster,
  slotId,
  testId,
  className = "w-full aspect-video object-cover bg-black block",
  loop = true,
  videoRefExternal,
  showStudioControls = false,
  title = "ConnectLn Profession Film",
  speaker = "ConnectLn Studio",
  speakerRole = "Verified Profession Documentary",
  description,
  takeaways,
  serialPlate = "CLN",
  sourceLanguage,
  sourceLanguageLabel,
}: AutoPlayInViewVideoProps) {
  const reactId = useId()
  const resolvedSlotId = slotId || `ai-video-${reactId}`
  const containerRef = useRef<HTMLDivElement | null>(null)
  const videoRef = useRef<HTMLVideoElement | null>(null)
  const userPausedInViewRef = useRef(false)
  const programmaticPauseRef = useRef(false)
  const programmaticPlayRef = useRef(false)
  const lastTimeEmitRef = useRef(0)

  const { language } = useLanguage()

  // Inline video switcher state so "More Videos" plays right inside ConnectLn
  const [inlineOverride, setInlineOverride] = useState<{
    src: string
    poster?: string
    title: string
    speaker: string
    speakerRole?: string
    description?: string
    takeaways?: string[]
  } | null>(null)
  const [showMoreDrawer, setShowMoreDrawer] = useState(false)
  const [failedSrc, setFailedSrc] = useState(false)

  const activeSrc = failedSrc
    ? SAFE_FALLBACK_AI_VIDEO.src
    : inlineOverride?.src || src
  const activePoster = failedSrc
    ? SAFE_FALLBACK_AI_VIDEO.poster
    : inlineOverride?.poster || poster || SAFE_FALLBACK_AI_VIDEO.poster
  const activeTitle = inlineOverride?.title || title
  const activeSpeaker = inlineOverride?.speaker || speaker
  const activeSpeakerRole = inlineOverride?.speakerRole || speakerRole
  const activeDescription = inlineOverride?.description || description
  const activeTakeaways = inlineOverride?.takeaways || takeaways

  const [isPlaying, setIsPlaying] = useState(false)
  const [isMuted, setIsMuted] = useState(false)
  const [isTranslatingDuck, setIsTranslatingDuck] = useState(false)
  const [currentTime, setCurrentTime] = useState(0)
  const [duration, setDuration] = useState(35)

  const setRefs = (el: HTMLVideoElement | null) => {
    videoRef.current = el
    if (videoRefExternal) videoRefExternal.current = el
  }

  const inferredSourceInfo = useMemo(
    () =>
      inferVideoSourceLanguage({
        explicitSourceLanguage: sourceLanguage,
        explicitSourceLanguageLabel: sourceLanguageLabel,
        title: activeTitle,
        description: activeDescription,
        speakerRole: activeSpeakerRole,
      }),
    [sourceLanguage, sourceLanguageLabel, activeTitle, activeDescription, activeSpeakerRole]
  )
  const resolvedSourceLang = (inferredSourceInfo.sourceLanguage || "en").toLowerCase()
  const resolvedSourceLangLabel =
    sourceLanguageLabel || inferredSourceInfo.sourceLanguageLabel || "English (EN)"

  const isTargetNonEnglish = () => {
    const w = typeof window !== "undefined" ? (window as unknown as { __noctisPreferredAudioLang?: string }) : null
    const activeLang = String(
      w?.__noctisPreferredAudioLang ||
        (typeof document !== "undefined" ? document.documentElement.getAttribute("lang") : "") ||
        language ||
        "en"
    )
      .toLowerCase()
      .trim()
      .split("-")[0]
    return Boolean(activeLang && activeLang !== resolvedSourceLang)
  }

  const silenceOtherMedia = (currentEl: HTMLVideoElement | null, preserveTranslatedDub = false) => {
    if (typeof document !== "undefined") {
      document.querySelectorAll("video").forEach((v) => {
        if (v !== currentEl && !v.paused) {
          try {
            v.pause()
          } catch {}
        }
      })
      if (!preserveTranslatedDub) {
        document.querySelectorAll("audio").forEach((a) => {
          if (!a.paused) {
            try {
              a.pause()
            } catch {}
          }
        })
      }
    }
    if (typeof window !== "undefined" && "speechSynthesis" in window) {
      try {
        window.speechSynthesis.cancel()
      } catch {}
    }
  }

  // Sync mute state cleanly whenever global language (top-right EN dropdown) or Noctis voice-duck changes
  useEffect(() => {
    const syncLanguageMute = (forcedDuck?: boolean) => {
      const v = videoRef.current
      const shouldDuck = typeof forcedDuck === "boolean" ? forcedDuck : isTargetNonEnglish()
      setIsTranslatingDuck(shouldDuck)
      if (!v) return
      if (shouldDuck) {
        v.muted = true
        v.volume = 0
        setIsMuted(true)
      } else {
        const unlocked = Boolean((window as unknown as { __connectlnAudioUnlocked?: boolean }).__connectlnAudioUnlocked)
        if (unlocked) {
          v.muted = false
          v.volume = 1
          setIsMuted(false)
        }
      }
    }

    syncLanguageMute()

    const onLangEvt = () => syncLanguageMute()
    const onDuckEvt = (e: Event) => {
      const detail = (e as CustomEvent<{ duck?: boolean }>).detail
      syncLanguageMute(Boolean(detail?.duck))
    }
    window.addEventListener("sphera-lang-changed", onLangEvt)
    window.addEventListener("connectln:language-change", onLangEvt)
    window.addEventListener("connectln:voice-duck", onDuckEvt)
    return () => {
      window.removeEventListener("sphera-lang-changed", onLangEvt)
      window.removeEventListener("connectln:language-change", onLangEvt)
      window.removeEventListener("connectln:voice-duck", onDuckEvt)
    }
  }, [language])

  // Listen for exclusive play events from other players (YouTube or other AI videos)
  useEffect(() => {
    const onExclusive = (e: Event) => {
      const detail = (e as CustomEvent<{ playerId?: string }>).detail
      if (detail?.playerId && detail.playerId !== resolvedSlotId) {
        const v = videoRef.current
        if (v && !v.paused) {
          programmaticPauseRef.current = true
          try {
            v.pause()
          } catch {}
          window.setTimeout(() => {
            programmaticPauseRef.current = false
          }, 80)
        }
      }
    }
    window.addEventListener(CONNECTLN_VIDEO_PLAY_EVENT, onExclusive)
    return () => window.removeEventListener(CONNECTLN_VIDEO_PLAY_EVENT, onExclusive)
  }, [resolvedSlotId])

  // Register with ConnectLn's central Home Viewport Autoplay Coordinator
  useEffect(() => {
    userPausedInViewRef.current = false

    const startAutoplay = () => {
      const v = videoRef.current
      if (!v || userPausedInViewRef.current) return
      if (!v.paused && !v.ended) return

      const translating = isTargetNonEnglish()
      silenceOtherMedia(v, translating)
      programmaticPlayRef.current = true

      const unlocked = Boolean((window as unknown as { __connectlnAudioUnlocked?: boolean }).__connectlnAudioUnlocked)
      v.muted = translating || !unlocked
      v.volume = v.muted ? 0 : 1
      setIsMuted(v.muted)

      v.play()
        .then(() => {
          setIsMuted(v.muted)
          setIsPlaying(true)
        })
        .catch(() => {
          if (!videoRef.current) return
          v.muted = true
          v.volume = 0
          setIsMuted(true)
          v.play()
            .then(() => {
              setIsPlaying(true)
            })
            .catch(() => {
              // ignore browser abort during rapid scroll
            })
        })
        .finally(() => {
          window.setTimeout(() => {
            programmaticPlayRef.current = false
          }, 120)
        })
    }

    const stopAutoplay = () => {
      userPausedInViewRef.current = false
      const v = videoRef.current
      if (v && !v.paused) {
        programmaticPauseRef.current = true
        try {
          v.pause()
        } catch {}
        window.setTimeout(() => {
          programmaticPauseRef.current = false
        }, 80)
      }
      setIsPlaying(false)
    }

    const unregister = registerViewportVideoSlot({
      id: resolvedSlotId,
      getElement: () => containerRef.current,
      startAutoplay,
      stopAutoplay,
      isActive: () => {
        const v = videoRef.current
        return Boolean(v && !v.paused && !v.ended)
      },
    })

    return () => {
      unregister()
      const v = videoRef.current
      if (v && !v.paused) {
        try {
          v.pause()
        } catch {}
      }
    }
  }, [resolvedSlotId, activeSrc])

  const handleToggleMute = (e: React.MouseEvent) => {
    e.stopPropagation()
    const v = videoRef.current
    if (!v) return
    const nextMuted = !v.muted
    v.muted = nextMuted
    v.volume = nextMuted ? 0 : 1
    setIsMuted(nextMuted)
    if (v.paused) {
      userPausedInViewRef.current = false
      v.play().catch(() => {})
    }
  }

  const relatedAiVideos = useMemo(
    () =>
      PROFESSION_KLING_VIDEO_FEED_SHOWCASE.filter(
        (item) => item.videoUrl !== activeSrc
      ).slice(0, 8),
    [activeSrc]
  )

  const moreSubjectVideos = useMemo<StagedConnectLnVideo[]>(() => {
    try {
      return getConnectLnMoreVideosCatalog(activeTitle).slice(0, 6)
    } catch {
      return []
    }
  }, [activeTitle])

  const switchToAiVideoInline = (item: (typeof PROFESSION_KLING_VIDEO_FEED_SHOWCASE)[number]) => {
    setFailedSrc(false)
    setInlineOverride({
      src: item.videoUrl,
      poster: item.posterUrl,
      title: item.title.replace(/^[^\w]+/, "").trim(),
      speaker: item.authorName,
      speakerRole: item.authorHeadline,
      description: item.subtitle,
      takeaways: item.takeaways,
    })
    setShowMoreDrawer(false)
    window.setTimeout(() => {
      const v = videoRef.current
      if (v) {
        v.currentTime = 0
        v.muted = isTargetNonEnglish()
        v.volume = v.muted ? 0 : 1
        v.play().catch(() => {
          v.muted = true
          v.play().catch(() => {})
        })
      }
    }, 80)
  }

  return (
    <div ref={containerRef} style={{ overflowAnchor: "none" }} className="w-full bg-black">
      {/* Optional ConnectLn Studio Top Header Strip (Locked single-row height — Matches Real Video Player!) */}
      {showStudioControls && (
        <div className="flex flex-nowrap h-[34px] items-center justify-between gap-2 bg-[#070B14] border-b border-white/10 px-3 overflow-hidden">
          <div className="flex items-center gap-2 min-w-0">
            <span className="rounded bg-[#0A66C2] px-1.5 py-0.5 text-[9.5px] font-black uppercase tracking-wider text-white shrink-0">
              CONNECTLN STUDIO
            </span>
            <span className="text-[11.5px] font-bold text-white truncate">
              {activeTitle}
            </span>
          </div>
          <button
            type="button"
            data-testid={`ai-top-more-videos-${resolvedSlotId}`}
            onClick={() => setShowMoreDrawer((prev) => !prev)}
            className="inline-flex items-center gap-1 rounded-full border border-amber-400/45 bg-amber-500/15 hover:bg-amber-500/30 px-2.5 py-0.5 text-[10px] font-bold text-amber-200 transition cursor-pointer shrink-0"
          >
            <Film className="h-3 w-3" />
            <span>{showMoreDrawer ? "Close Videos" : "More Videos"}</span>
          </button>
        </div>
      )}

      {/* Main Autoplaying HD Video Canvas — Explicit locked 16:9 aspect-video prevents any height jump on load */}
      <div className="relative w-full aspect-video bg-black overflow-hidden">
        {/* Branded Video Corner Watermark with Official ConnectLn Logo */}
        <div
          data-testid="connectln-video-watermark"
          className="pointer-events-none absolute top-3 left-3 z-20 inline-flex items-center gap-1.5 rounded-full bg-black/70 border border-white/20 px-2.5 py-1 text-[10.5px] font-bold text-white shadow-md backdrop-blur-xs select-none"
        >
          <img
            src="/brand/connectln-icon-256.png"
            alt="ConnectLn"
            className="h-4 w-4 rounded-sm object-cover shrink-0"
          />
          <span>ConnectLn</span>
        </div>

        <video
          ref={setRefs}
          key={activeSrc}
          data-testid={testId}
          data-connectln-player-id={resolvedSlotId}
          src={activeSrc}
          poster={activePoster}
          controls
          playsInline
          loop={loop}
          preload="metadata"
          onError={() => {
            if (!failedSrc) setFailedSrc(true)
          }}
          onLoadedMetadata={(e) => {
            const d = e.currentTarget.duration
            if (Number.isFinite(d) && d > 0) setDuration(d)
          }}
          onTimeUpdate={(e) => {
            const now = performance.now()
            if (now - lastTimeEmitRef.current >= 320) {
              lastTimeEmitRef.current = now
              setCurrentTime(e.currentTarget.currentTime || 0)
            }
          }}
          onPlay={(e) => {
            const current = e.currentTarget
            const translating = isTargetNonEnglish()
            silenceOtherMedia(current, translating)
            if (translating) {
              current.muted = true
              current.volume = 0
            }
            setIsPlaying(true)
            setIsMuted(current.muted)
            if (!programmaticPlayRef.current) {
              userPausedInViewRef.current = false
              notifyExclusiveVideoPlay(resolvedSlotId)
              notifyManualVideoOverride(resolvedSlotId, containerRef.current)
            }
          }}
          onPause={() => {
            setIsPlaying(false)
            if (!programmaticPauseRef.current) {
              userPausedInViewRef.current = true
            }
          }}
          onVolumeChange={(e) => {
            setIsMuted(e.currentTarget.muted || e.currentTarget.volume === 0)
          }}
          className={className}
        />

        {/* Crisp floating unmute pill when autoplaying muted before first user click */}
        {isPlaying && isMuted && !isTranslatingDuck && (
          <button
            type="button"
            onClick={handleToggleMute}
            data-testid={testId ? `${testId}-unmute` : undefined}
            className="absolute top-3 right-3 z-20 inline-flex items-center gap-1.5 rounded-full bg-black/80 hover:bg-black/95 border border-white/25 px-3 py-1.5 text-[11px] font-bold text-white shadow-lg backdrop-blur-xs transition cursor-pointer"
          >
            <VolumeX className="h-3.5 w-3.5 text-amber-400" />
            <span>Tap for Sound</span>
          </button>
        )}
        {isPlaying && !isMuted && !isTranslatingDuck && (
          <button
            type="button"
            onClick={handleToggleMute}
            aria-label="Mute video"
            className="absolute top-3 right-3 z-20 inline-flex items-center gap-1 rounded-full bg-black/55 hover:bg-black/80 border border-white/15 px-2 py-1 text-[10px] font-semibold text-white/90 transition cursor-pointer"
          >
            <Volume2 className="h-3 w-3 text-emerald-400" />
            <span className="hidden sm:inline">Sound On</span>
          </button>
        )}

        {/* Inline "More Videos" Drawer Overlay right inside ConnectLn */}
        {showStudioControls && showMoreDrawer && (
          <div className="absolute inset-0 z-30 bg-[#070B14]/95 backdrop-blur-sm p-3 sm:p-4 overflow-y-auto flex flex-col justify-between">
            <div>
              <div className="flex items-center justify-between gap-2 pb-2.5 mb-2.5 border-b border-white/10">
                <div className="flex items-center gap-2">
                  <Film className="h-4 w-4 text-amber-400" />
                  <span className="text-xs font-extrabold text-white">
                    More ConnectLn Profession Films &amp; Commercials
                  </span>
                </div>
                <button
                  type="button"
                  onClick={() => setShowMoreDrawer(false)}
                  className="rounded-full bg-white/10 hover:bg-white/20 p-1 text-white cursor-pointer"
                  aria-label="Close more videos"
                >
                  <X className="h-3.5 w-3.5" />
                </button>
              </div>
              <div className="grid grid-cols-2 sm:grid-cols-4 gap-2.5">
                {relatedAiVideos.map((vid) => (
                  <button
                    key={vid.id}
                    type="button"
                    onClick={() => switchToAiVideoInline(vid)}
                    className="group text-left rounded-lg overflow-hidden border border-white/15 bg-zinc-900 hover:border-sky-400 transition cursor-pointer"
                  >
                    <div className="relative aspect-video bg-black overflow-hidden">
                      <img
                        src={vid.posterUrl}
                        alt={vid.title}
                        className="h-full w-full object-cover group-hover:scale-105 transition-transform duration-300"
                      />
                      <div className="absolute inset-0 bg-black/30 flex items-center justify-center">
                        <span className="h-7 w-7 rounded-full bg-white/90 text-zinc-950 flex items-center justify-center">
                          <Play className="h-3.5 w-3.5 fill-current ml-0.5" />
                        </span>
                      </div>
                      <span className="absolute bottom-1 right-1 rounded bg-black/80 px-1 py-0.5 text-[9px] font-bold text-white">
                        {vid.duration}
                      </span>
                    </div>
                    <div className="p-1.5">
                      <p className="text-[10.5px] font-bold text-white line-clamp-2 leading-snug">
                        {vid.title.replace(/^[^\w]+/, "").trim()}
                      </p>
                      <p className="text-[9.5px] text-zinc-400 truncate mt-0.5">
                        {vid.authorName}
                      </p>
                    </div>
                  </button>
                ))}
              </div>
            </div>
          </div>
        )}
      </div>

      {/* Official ConnectLn Broadcast Strip with ConnectLn Logo (Locked 30px height — 0px shift) */}
      <div
        data-testid="connectln-brand-strip"
        title="Official ConnectLn Original Broadcast"
        className="flex flex-nowrap h-[30px] items-center justify-between gap-2 bg-[#111622] border-t border-white/10 px-3 text-[11px] text-zinc-200 overflow-hidden"
      >
        <div className="flex items-center gap-2 min-w-0 flex-nowrap overflow-hidden">
          <img
            src="/brand/connectln-icon-256.png"
            alt="ConnectLn Logo"
            className="h-4 w-4 rounded-sm object-cover shrink-0"
          />
          <span className="font-bold text-white shrink-0">ConnectLn</span>
          <span className="text-zinc-400 hidden sm:inline truncate">
            · Official Original Broadcast
          </span>
        </div>
        <span className="inline-flex items-center gap-1 rounded-full bg-white/10 border border-white/15 px-2 py-0.5 text-[9.5px] font-extrabold text-sky-200 shrink-0">
          <img
            src="/brand/connectln-icon-256.png"
            alt=""
            aria-hidden="true"
            className="h-3 w-3 rounded-xs object-cover shrink-0"
          />
          <span>ConnectLn</span>
        </span>
      </div>

      {/* Exact Studio Attribution + Subject Deep-Dive + Docked Audio & Subtitles Language Bar */}
      {showStudioControls && (
        <>
          <div className="flex flex-nowrap h-[34px] items-center justify-between gap-2 bg-zinc-950 border-t border-zinc-800/90 px-3 text-[11px] text-zinc-300 overflow-hidden">
            <div className="flex items-center gap-2 min-w-0 flex-nowrap overflow-hidden">
              <span className="inline-flex items-center gap-1 rounded-full border border-amber-500/40 bg-amber-500/15 px-2 py-0.5 text-[10px] font-bold text-amber-200 shrink-0">
                <ShieldCheck className="h-3 w-3" />
                ConnectLn Studio · Creator Stream
              </span>
              <span className="truncate font-semibold text-zinc-100">{activeSpeaker}</span>
            </div>

            <div className="flex items-center gap-2 shrink-0">
              <span className="hidden sm:inline-flex items-center gap-1 text-[10px] font-semibold text-emerald-300">
                <ShieldCheck className="h-3 w-3" />
                <span>Plays inside ConnectLn</span>
              </span>
              <button
                type="button"
                data-connectln-more-videos="true"
                onClick={() => setShowMoreDrawer((prev) => !prev)}
                className="inline-flex items-center gap-1.5 rounded-full border border-sky-500/40 bg-[#0A66C2]/20 hover:bg-[#0A66C2] px-2.5 py-0.5 text-[10px] font-bold text-sky-100 hover:text-white transition-colors shrink-0 cursor-pointer"
              >
                <PlayCircle className="h-3 w-3" />
                <span>More Videos</span>
              </button>
            </div>
          </div>

          <ConnectLnCreatorSubjectStrip
            activeTitle={activeTitle}
            activeSpeaker={activeSpeaker}
            activeSpeakerRole={activeSpeakerRole}
            activeDescription={activeDescription}
            activeTakeaways={activeTakeaways}
            moreVideosList={moreSubjectVideos}
            onPlayVideoInline={() => setShowMoreDrawer(true)}
          />

          <NoctisVideoInterpreterPopup
            playerId={resolvedSlotId}
            dockedBelow={true}
            title={activeTitle}
            speaker={activeSpeaker}
            speakerRole={activeSpeakerRole}
            serialPlate={serialPlate}
            description={activeDescription}
            takeaways={activeTakeaways}
            sourceLanguage={resolvedSourceLang}
            sourceLanguageLabel={resolvedSourceLangLabel}
            currentTime={currentTime}
            duration={duration}
            isPlaying={isPlaying}
            onMuteOriginalVideo={(duckAudio) => {
              const v = videoRef.current
              setIsTranslatingDuck(duckAudio)
              if (!v) return
              if (duckAudio) {
                v.muted = true
                v.volume = 0
                setIsMuted(true)
              } else {
                const unlocked = Boolean(
                  (window as unknown as { __connectlnAudioUnlocked?: boolean }).__connectlnAudioUnlocked
                )
                if (unlocked) {
                  v.muted = false
                  v.volume = 1
                  setIsMuted(false)
                }
              }
            }}
            onRequestPlayVideo={() => {
              const v = videoRef.current
              if (!v) return
              const translating = isTargetNonEnglish()
              programmaticPlayRef.current = true
              v.muted = translating
              v.volume = translating ? 0 : 1
              setIsMuted(v.muted)
              v.play()
                .catch(() => {
                  v.muted = true
                  v.volume = 0
                  setIsMuted(true)
                  v.play().catch(() => {})
                })
                .finally(() => {
                  window.setTimeout(() => {
                    programmaticPlayRef.current = false
                  }, 120)
                })
            }}
            onRestartVideoFromBeginning={(shouldMuteOriginal) => {
              const v = videoRef.current
              if (!v) return
              const muteOrig =
                typeof shouldMuteOriginal === "boolean"
                  ? shouldMuteOriginal
                  : isTargetNonEnglish()
              setIsTranslatingDuck(muteOrig)
              programmaticPlayRef.current = true
              v.muted = muteOrig
              v.volume = muteOrig ? 0 : 1
              setIsMuted(muteOrig)
              v.currentTime = 0
              v.play()
                .catch(() => {
                  v.muted = true
                  v.volume = 0
                  setIsMuted(true)
                  v.play().catch(() => {})
                })
                .finally(() => {
                  window.setTimeout(() => {
                    programmaticPlayRef.current = false
                  }, 120)
                })
            }}
          />
        </>
      )}
    </div>
  )
}
