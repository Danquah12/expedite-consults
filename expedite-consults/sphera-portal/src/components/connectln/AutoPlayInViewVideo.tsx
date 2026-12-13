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
import { VibeLoopVideoAdBumper } from "@/components/connectln/VibeLoopVideoAdBumper"
import { loadUnifiedSponsoredCatalog } from "@/lib/vibeloop-sponsored-ads"
import {
  getConnectLnMoreVideosCatalog,
  type StagedConnectLnVideo,
} from "@/lib/connectln-video-stage"
import { PROFESSION_KLING_VIDEO_FEED_SHOWCASE } from "@/lib/connectln-profession-photos"
import { inferVideoSourceLanguage } from "@/lib/video-source-language"
import {
  acquireSharedMobileVideo,
  isMobileAutoplayRestricted,
  prepareVideoForMobileAutoplay,
  releaseSharedMobileVideo,
  safeAutoPlayVideo,
  safeUnmuteVideo,
} from "@/lib/mobile-autoplay"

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
  const mobileHostRef = useRef<HTMLDivElement | null>(null)
  const resumeTimeRef = useRef(0)
  const [useSharedMobile, setUseSharedMobile] = useState(false)
  useEffect(() => {
    setUseSharedMobile(isMobileAutoplayRestricted())
  }, [])
  const userPausedInViewRef = useRef(false)
  const userManuallyMutedRef = useRef(false)
  const isInFocusRef = useRef(false)
  const programmaticPauseRef = useRef(false)
  const programmaticPlayRef = useRef(false)
  const programmaticMuteRef = useRef(false)
  const lastTimeEmitRef = useRef(0)

  const setVideoMuteProgrammatically = (v: HTMLVideoElement, muted: boolean) => {
    programmaticMuteRef.current = true
    v.muted = muted
    v.volume = muted ? 0 : 1
    setIsMuted(muted)
    window.setTimeout(() => {
      programmaticMuteRef.current = false
    }, 60)
  }

  const hasSessionAudioActivation = (): boolean => {
    if (typeof window === "undefined") return false
    const w = window as unknown as { __connectlnAudioUnlocked?: boolean }
    if (w.__connectlnAudioUnlocked) return true
    try {
      const ua = (
        navigator as unknown as {
          userActivation?: { hasBeenActive?: boolean; isActive?: boolean }
        }
      ).userActivation
      if (ua && (ua.hasBeenActive || ua.isActive)) {
        w.__connectlnAudioUnlocked = true
        return true
      }
    } catch {}
    return false
  }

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
  const [isNearViewport, setIsNearViewport] = useState(true)
  const [isMuted, setIsMuted] = useState(false)
  const [isTranslatingDuck, setIsTranslatingDuck] = useState(false)
  const [currentTime, setCurrentTime] = useState(0)
  const [duration, setDuration] = useState(35)
  const [adPhase, setAdPhase] = useState<"none" | "preroll" | "midroll" | "endroll">("none")
  const adPhaseRef = useRef<"none" | "preroll" | "midroll" | "endroll">("none")
  const preRollDoneRef = useRef(false)
  const midRollDoneRef = useRef(false)
  const endRollDoneRef = useRef(false)
  const pendingPlayOnMountRef = useRef(false)
  adPhaseRef.current = adPhase

  useEffect(() => {
    setFailedSrc(false)
  }, [src])

  // Release hardware H.264 decoders for far-offscreen cards (> 320px away) so Chrome never hits
  // its 6–8 simultaneous decoder limit (which caused lagging and unplayable AI videos!).
  useEffect(() => {
    if (useSharedMobile || typeof IntersectionObserver === "undefined") {
      setIsNearViewport(true)
      return
    }
    const el = containerRef.current
    if (!el) return
    const obs = new IntersectionObserver(
      (entries) => {
        const entry = entries[0]
        if (!entry) return
        setIsNearViewport(entry.isIntersecting)
      },
      { rootMargin: "900px 0px", threshold: 0 }
    )
    obs.observe(el)
    return () => obs.disconnect()
  }, [useSharedMobile])

  useEffect(() => {
    preRollDoneRef.current = false
    midRollDoneRef.current = false
    endRollDoneRef.current = false
    resumeTimeRef.current = 0
    adPhaseRef.current = "none"
    setAdPhase("none")
    void loadUnifiedSponsoredCatalog()
  }, [activeSrc])

  const acquireMobileSharedMain = (wantMuted: boolean, startTimeSec = 0) => {
    const host = mobileHostRef.current
    if (!host) return null
    const ownerId = `autoplay::${resolvedSlotId}`
    const sharedVid = acquireSharedMobileVideo({
      ownerId,
      host,
      src: activeSrc,
      poster: activePoster,
      controls: true,
      loop: false,
      className,
      wantMuted,
      startTime: startTimeSec,
      playerId: resolvedSlotId,
      callbacks: {
        onError: () => {
          if (!failedSrc) setFailedSrc(true)
        },
        onLoadedMetadata: (vid) => {
          const d = vid.duration
          if (Number.isFinite(d) && d > 0) setDuration(d)
        },
        onTimeUpdate: (vid) => {
          const t = vid.currentTime || 0
          resumeTimeRef.current = t
          const d = Number.isFinite(vid.duration) && vid.duration > 0 ? vid.duration : duration
          const now = performance.now()
          if (now - lastTimeEmitRef.current >= 320) {
            lastTimeEmitRef.current = now
            setCurrentTime(t)
          }
          // Mid-roll full VibeLoop / Bazaar video advert (50% for clips 10s–69s, 30s for longer videos)
          const midTarget = d >= 70 ? 30 : d * 0.5
          if (
            !midRollDoneRef.current &&
            adPhaseRef.current === "none" &&
            isInFocusRef.current &&
            d >= 10 &&
            t >= midTarget &&
            t < d - 2.5
          ) {
            midRollDoneRef.current = true
            adPhaseRef.current = "midroll"
            programmaticPauseRef.current = true
            try {
              vid.pause()
            } catch {}
            window.setTimeout(() => {
              programmaticPauseRef.current = false
            }, 80)
            setAdPhase("midroll")
            return
          }
          // Pre-end full VibeLoop / Bazaar advert right when video is about to complete (~last 2.5s)
          if (
            !endRollDoneRef.current &&
            adPhaseRef.current === "none" &&
            isInFocusRef.current &&
            d >= 10 &&
            t >= d - 2.5
          ) {
            endRollDoneRef.current = true
            adPhaseRef.current = "endroll"
            programmaticPauseRef.current = true
            try {
              vid.pause()
            } catch {}
            window.setTimeout(() => {
              programmaticPauseRef.current = false
            }, 80)
            setAdPhase("endroll")
            return
          }
        },
        onEnded: () => {
          // Video finished 100% of everything being said — NOW play the full advert without cutting off a single word!
          resumeTimeRef.current = 0
          setIsPlaying(false)
          if (!endRollDoneRef.current && adPhaseRef.current === "none" && isInFocusRef.current) {
            endRollDoneRef.current = true
            setAdPhase("endroll")
            return
          }
          if (loop && isInFocusRef.current) {
            endRollDoneRef.current = false
            resumeMainVideoAfterBumper()
          }
        },
        onPlay: (vid) => {
          if (vid.dataset.connectlnPriming === "true") return
          const translating = isTargetNonEnglish()
          const callSilent = Boolean(
            (window as unknown as { __connectlnCallSilenceActive?: boolean }).__connectlnCallSilenceActive
          )
          silenceOtherMedia(vid, translating)
          if (translating || callSilent) {
            setVideoMuteProgrammatically(vid, true)
          }
          setIsPlaying(true)
          setIsMuted(vid.muted || vid.volume === 0)
        },
        onPause: () => {
          setIsPlaying(false)
          if (!programmaticPauseRef.current && adPhaseRef.current === "none") {
            userPausedInViewRef.current = true
          }
        },
        onVolumeChange: (vid) => {
          const nowMuted = vid.muted || vid.volume === 0
          setIsMuted(nowMuted)
          if (!programmaticMuteRef.current) {
            if (nowMuted && !isTargetNonEnglish() && isInFocusRef.current) {
              userManuallyMutedRef.current = true
            } else if (!nowMuted) {
              userManuallyMutedRef.current = false
            }
          }
        },
        onMuteChange: (muted) => {
          programmaticMuteRef.current = true
          setIsMuted(muted)
          window.setTimeout(() => {
            programmaticMuteRef.current = false
          }, 60)
        },
        onRevoked: () => {
          setIsPlaying(false)
          videoRef.current = null
          if (videoRefExternal) videoRefExternal.current = null
        },
      },
    })
    videoRef.current = sharedVid
    if (videoRefExternal) videoRefExternal.current = sharedVid
    return sharedVid
  }

  const resumeMainVideoAfterBumper = () => {
    const translating = isTargetNonEnglish()
    const callSilent = Boolean(
      (window as unknown as { __connectlnCallSilenceActive?: boolean }).__connectlnCallSilenceActive
    )
    const wantMuted = translating || callSilent || userManuallyMutedRef.current
    if (useSharedMobile) {
      programmaticPlayRef.current = true
      acquireMobileSharedMain(wantMuted, resumeTimeRef.current)
      window.setTimeout(() => {
        programmaticPlayRef.current = false
      }, 150)
      return
    }
    const v = videoRef.current
    if (!v) return
    silenceOtherMedia(v, translating)
    programmaticPlayRef.current = true
    safeAutoPlayVideo(v, {
      wantMuted,
      shouldStillPlay: () => isInFocusRef.current && adPhaseRef.current === "none",
      onMuteChange: (muted) => {
        programmaticMuteRef.current = true
        setIsMuted(muted)
        window.setTimeout(() => {
          programmaticMuteRef.current = false
        }, 60)
      },
      onPlaying: (muted) => {
        setIsMuted(muted)
        setIsPlaying(true)
      },
    })
    window.setTimeout(() => {
      programmaticPlayRef.current = false
    }, 150)
  }

  const setRefs = (el: HTMLVideoElement | null) => {
    videoRef.current = el
    if (videoRefExternal) videoRefExternal.current = el
    if (el) {
      prepareVideoForMobileAutoplay(el, false)
    }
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
        setVideoMuteProgrammatically(v, true)
      } else if (!userManuallyMutedRef.current && (isInFocusRef.current || !v.paused)) {
        const callSilent = Boolean((window as unknown as { __connectlnCallSilenceActive?: boolean }).__connectlnCallSilenceActive)
        if (!callSilent) {
          setVideoMuteProgrammatically(v, false)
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
        isInFocusRef.current = false
        if (adPhaseRef.current !== "none") {
          setAdPhase("none")
        }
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
      if (userPausedInViewRef.current) return

      isInFocusRef.current = true
      userManuallyMutedRef.current = false

      if (adPhaseRef.current !== "none") return

      const translating = isTargetNonEnglish()
      const callSilent = Boolean((window as unknown as { __connectlnCallSilenceActive?: boolean }).__connectlnCallSilenceActive)
      const wantMuted = translating || callSilent

      if (useSharedMobile) {
        programmaticPlayRef.current = true
        acquireMobileSharedMain(wantMuted, resumeTimeRef.current)
        window.setTimeout(() => {
          programmaticPlayRef.current = false
        }, 150)
        return
      }

      const v = videoRef.current
      if (!v) {
        pendingPlayOnMountRef.current = true
        setIsNearViewport(true)
        return
      }

      // If already playing in focus, ensure speaker is enabled automatically when not translating/in-call
      if (!v.paused && !v.ended) {
        if (!wantMuted && (v.muted || v.volume === 0)) {
          safeUnmuteVideo(v, {
            shouldStayMuted: () => userManuallyMutedRef.current || isTargetNonEnglish(),
            onMuteChange: (muted) => {
              programmaticMuteRef.current = true
              setIsMuted(muted)
              window.setTimeout(() => {
                programmaticMuteRef.current = false
              }, 60)
            },
          })
        }
        return
      }

      silenceOtherMedia(v, translating)
      programmaticPlayRef.current = true

      safeAutoPlayVideo(v, {
        wantMuted: translating || callSilent,
        shouldStillPlay: () => isInFocusRef.current && !userPausedInViewRef.current && adPhaseRef.current === "none",
        onMuteChange: (muted) => {
          programmaticMuteRef.current = true
          setIsMuted(muted)
          window.setTimeout(() => {
            programmaticMuteRef.current = false
          }, 60)
        },
        onPlaying: (muted) => {
          if (!muted) {
            ;(window as unknown as { __connectlnAudioUnlocked?: boolean }).__connectlnAudioUnlocked = true
          }
          setIsMuted(muted)
          setIsPlaying(true)
        },
      })
      window.setTimeout(() => {
        programmaticPlayRef.current = false
      }, 150)
    }

    const stopAutoplay = () => {
      isInFocusRef.current = false
      pendingPlayOnMountRef.current = false
      userPausedInViewRef.current = false
      userManuallyMutedRef.current = false
      if (adPhaseRef.current !== "none") {
        setAdPhase("none")
      }
      if (useSharedMobile) {
        releaseSharedMobileVideo(`autoplay::${resolvedSlotId}`)
        videoRef.current = null
        if (videoRefExternal) videoRefExternal.current = null
        setIsPlaying(false)
        return
      }
      const v = videoRef.current
      if (v) {
        if (!v.paused) {
          programmaticPauseRef.current = true
          try {
            v.pause()
          } catch {}
          window.setTimeout(() => {
            programmaticPauseRef.current = false
          }, 80)
        }
        setVideoMuteProgrammatically(v, true)
      }
      setIsPlaying(false)
    }

    const unregister = registerViewportVideoSlot({
      id: resolvedSlotId,
      getElement: () => containerRef.current,
      startAutoplay,
      stopAutoplay,
      isActive: () => {
        if (adPhaseRef.current !== "none") return true
        if (isInFocusRef.current && !userPausedInViewRef.current) return true
        const v = videoRef.current
        return Boolean(v && !v.paused && !v.ended)
      },
    })

    return () => {
      unregister()
      isInFocusRef.current = false
      if (useSharedMobile) {
        releaseSharedMobileVideo(`autoplay::${resolvedSlotId}`)
        return
      }
      const v = videoRef.current
      if (v && !v.paused) {
        try {
          v.pause()
        } catch {}
      }
    }
  }, [resolvedSlotId, activeSrc, useSharedMobile])

  // If play was requested right as an offscreen card mounted its <video>, trigger playback ONLY
  // if the card is still genuinely in focus and visible inside the viewport.
  useEffect(() => {
    if (!isNearViewport || useSharedMobile || !pendingPlayOnMountRef.current) return
    const v = videoRef.current
    if (!v) return
    pendingPlayOnMountRef.current = false
    if (!isInFocusRef.current || userPausedInViewRef.current || adPhaseRef.current !== "none") return
    const el = containerRef.current
    if (el) {
      const r = el.getBoundingClientRect()
      const vh = window.innerHeight || 800
      if (r.bottom <= 60 || r.top >= vh) return
    }
    const translating = isTargetNonEnglish()
    const callSilent = Boolean((window as unknown as { __connectlnCallSilenceActive?: boolean }).__connectlnCallSilenceActive)
    silenceOtherMedia(v, translating)
    programmaticPlayRef.current = true
    safeAutoPlayVideo(v, {
      wantMuted: translating || callSilent || userManuallyMutedRef.current,
      shouldStillPlay: () => isInFocusRef.current && !userPausedInViewRef.current && adPhaseRef.current === "none",
      onMuteChange: (muted) => {
        programmaticMuteRef.current = true
        setIsMuted(muted)
        window.setTimeout(() => {
          programmaticMuteRef.current = false
        }, 60)
      },
      onPlaying: (muted) => {
        setIsMuted(muted)
        setIsPlaying(true)
      },
    })
    window.setTimeout(() => {
      programmaticPlayRef.current = false
    }, 150)
  }, [isNearViewport, useSharedMobile, activeSrc])

  // Immediately enable speaker for whichever AI video is currently in focus on the first user gesture
  // (or when audio is unlocked elsewhere on the page) so AI videos never stay stuck muted!
  useEffect(() => {
    const enableSpeakerIfFocused = (evt?: Event) => {
      if (
        evt &&
        evt.target instanceof Element &&
        evt.target.closest("[data-connectln-mute-toggle='true']")
      ) {
        return
      }
      if (
        isMobileAutoplayRestricted() &&
        evt &&
        (evt.type === "touchstart" || evt.type === "pointerdown")
      ) {
        return
      }
      if (typeof window !== "undefined") {
        const w = window as unknown as {
          __connectlnAudioUnlocked?: boolean
          __connectlnModalVideoActive?: boolean
          __connectlnActiveVideoPlayerId?: string
        }
        w.__connectlnAudioUnlocked = true
        if (w.__connectlnModalVideoActive) return
        if (w.__connectlnActiveVideoPlayerId && w.__connectlnActiveVideoPlayerId !== resolvedSlotId) return
      }
      const v = videoRef.current
      if (!v) {
        pendingPlayOnMountRef.current = true
        setIsNearViewport(true)
        return
      }
      if (!v.muted && v.volume > 0) return
      const focusedNow = isInFocusRef.current && !v.paused && !v.ended
      if (!focusedNow || userManuallyMutedRef.current || isTargetNonEnglish()) return
      const callSilent = Boolean(
        (window as unknown as { __connectlnCallSilenceActive?: boolean }).__connectlnCallSilenceActive
      )
      if (callSilent) return
      safeUnmuteVideo(v, {
        shouldStayMuted: () => userManuallyMutedRef.current || isTargetNonEnglish(),
        onMuteChange: (muted) => {
          programmaticMuteRef.current = true
          setIsMuted(muted)
          window.setTimeout(() => {
            programmaticMuteRef.current = false
          }, 60)
        },
        onPlaying: (muted) => {
          setIsMuted(muted)
          setIsPlaying(true)
        },
      })
    }

    if (hasSessionAudioActivation()) {
      enableSpeakerIfFocused()
    }

    window.addEventListener("pointerdown", enableSpeakerIfFocused, { passive: true })
    window.addEventListener("click", enableSpeakerIfFocused, { passive: true })
    window.addEventListener("keydown", enableSpeakerIfFocused, { passive: true })
    window.addEventListener("connectln:audio-unlocked", enableSpeakerIfFocused)
    return () => {
      window.removeEventListener("pointerdown", enableSpeakerIfFocused)
      window.removeEventListener("click", enableSpeakerIfFocused)
      window.removeEventListener("keydown", enableSpeakerIfFocused)
      window.removeEventListener("connectln:audio-unlocked", enableSpeakerIfFocused)
    }
  }, [resolvedSourceLang, language])

  const handleToggleMute = (e: React.MouseEvent) => {
    e.stopPropagation()
    const v = videoRef.current
    if (!v) return
    const nextMuted = !v.muted
    userManuallyMutedRef.current = nextMuted
    setVideoMuteProgrammatically(v, nextMuted)
    if (!nextMuted && typeof window !== "undefined") {
      ;(window as unknown as { __connectlnAudioUnlocked?: boolean }).__connectlnAudioUnlocked = true
      window.dispatchEvent(new Event("connectln:audio-unlocked"))
    }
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
    isInFocusRef.current = true
    userManuallyMutedRef.current = false
    if (typeof window !== "undefined") {
      ;(window as unknown as { __connectlnAudioUnlocked?: boolean }).__connectlnAudioUnlocked = true
      window.dispatchEvent(new Event("connectln:audio-unlocked"))
    }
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
        const wantMuted = isTargetNonEnglish()
        setVideoMuteProgrammatically(v, wantMuted)
        v.play().catch(() => {
          setVideoMuteProgrammatically(v, true)
          v.play().catch(() => {})
        })
      }
    }, 80)
  }

  return (
    <div ref={containerRef} style={{ overflowAnchor: "none" }} className="w-full bg-black">
      {/* Crisp Cinema Frame Boundary wrapping Studio Header + Video Canvas */}
      <div className="p-1.5 sm:p-2 bg-[#090C12]">
      <div
        data-testid="connectln-cinema-frame"
        className="rounded-xl border-2 border-zinc-600/80 ring-1 ring-amber-300/25 shadow-[0_8px_24px_rgba(0,0,0,0.55)] overflow-hidden bg-black"
      >
      {/* Optional ConnectLn Studio Top Header Strip (Locked single-row height — Matches Real Video Player!) */}
      {showStudioControls && (
        <div className="flex flex-nowrap h-[34px] items-center justify-between gap-2 bg-[#070B14] border-b border-white/10 px-3 overflow-hidden">
          <div className="flex items-center gap-2 min-w-0">
            <span className="rounded bg-[#0A66C2] px-1.5 py-0.5 text-[9.5px] font-black uppercase tracking-wider text-white shrink-0">
              STUDIO
            </span>
            <span className="text-[11.5px] font-bold text-white truncate">
              {activeTitle}
            </span>
          </div>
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
      )}

      {/* Main Autoplaying HD Video Canvas — Explicit locked 16:9 aspect-video prevents any height jump on load */}
      <div className="relative w-full aspect-video bg-black overflow-hidden">
        {/* Bold ConnectLn Broadcast Logo when rendered without the top Studio header bar */}
        {!showStudioControls && (
          <div
            data-testid="connectln-video-watermark"
            data-no-translate="true"
            className="pointer-events-none absolute top-3 left-3 z-20 inline-flex items-center gap-2 rounded-xl bg-[#070B14]/88 border border-white/30 px-3 py-1.5 text-white shadow-[0_6px_24px_rgba(0,0,0,0.72)] backdrop-blur-md select-none"
          >
            <img
              src="/brand/connectln-icon-256.png"
              alt="ConnectLn"
              className="h-6 w-6 sm:h-7 sm:w-7 rounded-md object-cover shrink-0 shadow-xs"
            />
            <span
              style={{ fontWeight: 800, letterSpacing: "-0.02em" }}
              className="text-[14px] sm:text-[15.5px] leading-none text-white drop-shadow-xs"
            >
              ConnectLn
            </span>
          </div>
        )}

        {useSharedMobile ? (
          <>
            {activePoster && !isPlaying && (
              <img
                src={activePoster}
                alt={activeTitle}
                className="absolute inset-0 h-full w-full object-cover bg-black"
              />
            )}
            <div
              ref={mobileHostRef}
              className={`relative z-[1] h-full w-full ${isPlaying ? "bg-black" : "bg-transparent"}`}
            />
          </>
        ) : !(isNearViewport || isPlaying || adPhase !== "none") ? (
          <div
            role="button"
            tabIndex={0}
            aria-label={`Play ${activeTitle}`}
            onClick={() => {
              userPausedInViewRef.current = false
              pendingPlayOnMountRef.current = true
              setIsNearViewport(true)
            }}
            onKeyDown={(e) => {
              if (e.key === "Enter" || e.key === " ") {
                e.preventDefault()
                userPausedInViewRef.current = false
                pendingPlayOnMountRef.current = true
                setIsNearViewport(true)
              }
            }}
            className="relative h-full w-full bg-black cursor-pointer group"
          >
            {activePoster && (
              <img
                src={activePoster}
                alt={activeTitle}
                loading="lazy"
                className="h-full w-full object-cover bg-black"
              />
            )}
            <div className="absolute inset-0 flex items-center justify-center bg-black/20 group-hover:bg-black/35 transition">
              <span className="inline-flex h-14 w-14 items-center justify-center rounded-full bg-black/75 border border-white/40 text-white shadow-xl backdrop-blur-xs">
                <Play className="h-6 w-6 fill-white translate-x-0.5" />
              </span>
            </div>
          </div>
        ) : (
        <video
          ref={setRefs}
          key={activeSrc}
          data-testid={testId}
          data-connectln-player-id={resolvedSlotId}
          src={activeSrc}
          poster={
            activePoster && !activePoster.includes("images.unsplash.com")
              ? activePoster
              : undefined
          }
          controls
          playsInline
          muted={isMuted}
          loop={false}
          preload={isPlaying ? "auto" : "metadata"}
          onLoadedData={(e) => {
            const v = e.currentTarget
            pendingPlayOnMountRef.current = false
            const el = containerRef.current
            const stillVisible = el
              ? (() => {
                  const r = el.getBoundingClientRect()
                  const vh = window.innerHeight || 800
                  return r.bottom > 60 && r.top < vh
                })()
              : false
            if (
              isInFocusRef.current &&
              stillVisible &&
              !userPausedInViewRef.current &&
              adPhaseRef.current === "none" &&
              v.paused
            ) {
              programmaticPlayRef.current = true
              safeAutoPlayVideo(v, {
                wantMuted: isTargetNonEnglish() || userManuallyMutedRef.current,
                shouldStillPlay: () =>
                  isInFocusRef.current &&
                  !userPausedInViewRef.current &&
                  adPhaseRef.current === "none",
                onMuteChange: (muted) => {
                  programmaticMuteRef.current = true
                  setIsMuted(muted)
                  window.setTimeout(() => {
                    programmaticMuteRef.current = false
                  }, 60)
                },
                onPlaying: (muted) => {
                  setIsMuted(muted)
                  setIsPlaying(true)
                },
              })
              window.setTimeout(() => {
                programmaticPlayRef.current = false
              }, 150)
            }
          }}
          onCanPlay={(e) => {
            const v = e.currentTarget
            const el = containerRef.current
            const stillVisible = el
              ? (() => {
                  const r = el.getBoundingClientRect()
                  const vh = window.innerHeight || 800
                  return r.bottom > 60 && r.top < vh
                })()
              : false
            if (
              isInFocusRef.current &&
              stillVisible &&
              !userPausedInViewRef.current &&
              adPhaseRef.current === "none" &&
              v.paused
            ) {
              programmaticPlayRef.current = true
              safeAutoPlayVideo(v, {
                wantMuted: isTargetNonEnglish() || userManuallyMutedRef.current,
                shouldStillPlay: () => isInFocusRef.current && !userPausedInViewRef.current && adPhaseRef.current === "none",
                onMuteChange: (muted) => {
                  programmaticMuteRef.current = true
                  setIsMuted(muted)
                  window.setTimeout(() => {
                    programmaticMuteRef.current = false
                  }, 60)
                },
                onPlaying: (muted) => {
                  setIsMuted(muted)
                  setIsPlaying(true)
                },
              })
              window.setTimeout(() => {
                programmaticPlayRef.current = false
              }, 150)
            }
          }}
          onError={() => {
            if (!failedSrc) setFailedSrc(true)
          }}
          onLoadedMetadata={(e) => {
            const d = e.currentTarget.duration
            if (Number.isFinite(d) && d > 0) setDuration(d)
          }}
          onTimeUpdate={(e) => {
            const vid = e.currentTarget
            const t = vid.currentTime || 0
            resumeTimeRef.current = t
            const d = Number.isFinite(vid.duration) && vid.duration > 0 ? vid.duration : duration
            const now = performance.now()
            if (now - lastTimeEmitRef.current >= 320) {
              lastTimeEmitRef.current = now
              setCurrentTime(t)
            }
            // Mid-roll full VibeLoop / Bazaar video advert (50% for clips 10s–69s, 30s for longer videos)
            const midTarget = d >= 70 ? 30 : d * 0.5
            if (
              !midRollDoneRef.current &&
              adPhaseRef.current === "none" &&
              isInFocusRef.current &&
              d >= 10 &&
              t >= midTarget &&
              t < d - 2.5
            ) {
              midRollDoneRef.current = true
              adPhaseRef.current = "midroll"
              programmaticPauseRef.current = true
              try {
                vid.pause()
              } catch {}
              window.setTimeout(() => {
                programmaticPauseRef.current = false
              }, 80)
              setAdPhase("midroll")
              return
            }
            // Pre-end full VibeLoop / Bazaar advert right when video is about to complete (~last 2.5s)
            if (
              !endRollDoneRef.current &&
              adPhaseRef.current === "none" &&
              isInFocusRef.current &&
              d >= 10 &&
              t >= d - 2.5
            ) {
              endRollDoneRef.current = true
              adPhaseRef.current = "endroll"
              programmaticPauseRef.current = true
              try {
                vid.pause()
              } catch {}
              window.setTimeout(() => {
                programmaticPauseRef.current = false
              }, 80)
              setAdPhase("endroll")
              return
            }
          }}
          onEnded={() => {
            // Never cut off a video mid-sentence! Only trigger the full advert AFTER the video finishes completely.
            resumeTimeRef.current = 0
            setIsPlaying(false)
            if (!endRollDoneRef.current && adPhaseRef.current === "none" && isInFocusRef.current) {
              endRollDoneRef.current = true
              setAdPhase("endroll")
              return
            }
            if (loop && isInFocusRef.current) {
              endRollDoneRef.current = false
              resumeMainVideoAfterBumper()
            }
          }}
          onPlay={(e) => {
            const current = e.currentTarget
            if (current.dataset.connectlnPriming === "true") return
            if (adPhaseRef.current !== "none") {
              programmaticPauseRef.current = true
              try {
                current.pause()
              } catch {}
              window.setTimeout(() => {
                programmaticPauseRef.current = false
              }, 80)
              return
            }
            const translating = isTargetNonEnglish()
            const callSilent = Boolean(
              (window as unknown as { __connectlnCallSilenceActive?: boolean }).__connectlnCallSilenceActive
            )
            silenceOtherMedia(current, translating)
            if (translating || callSilent) {
              setVideoMuteProgrammatically(current, true)
            } else if (!programmaticPlayRef.current && !userManuallyMutedRef.current) {
              setVideoMuteProgrammatically(current, false)
            }
            setIsPlaying(true)
            setIsMuted(current.muted || current.volume === 0)
            if (!programmaticPlayRef.current) {
              isInFocusRef.current = true
              userPausedInViewRef.current = false
              if (typeof window !== "undefined") {
                ;(window as unknown as { __connectlnAudioUnlocked?: boolean }).__connectlnAudioUnlocked = true
                window.dispatchEvent(new Event("connectln:audio-unlocked"))
              }
              notifyExclusiveVideoPlay(resolvedSlotId)
              notifyManualVideoOverride(resolvedSlotId, containerRef.current)
            }
          }}
          onPause={() => {
            setIsPlaying(false)
            if (!programmaticPauseRef.current && adPhaseRef.current === "none") {
              userPausedInViewRef.current = true
            }
          }}
          onVolumeChange={(e) => {
            const nowMuted = e.currentTarget.muted || e.currentTarget.volume === 0
            setIsMuted(nowMuted)
            if (!programmaticMuteRef.current) {
              if (nowMuted && !isTargetNonEnglish() && isInFocusRef.current) {
                userManuallyMutedRef.current = true
              } else if (!nowMuted) {
                userManuallyMutedRef.current = false
                if (typeof window !== "undefined") {
                  ;(window as unknown as { __connectlnAudioUnlocked?: boolean }).__connectlnAudioUnlocked = true
                }
              }
            }
          }}
          className={className}
        />
        )}

        {/* Clear Center Play Video Overlay whenever video is paused/buffering so no video card ever looks like a static picture */}
        {!isPlaying && adPhase === "none" && !showMoreDrawer && (
          <button
            type="button"
            aria-label={`Play video: ${activeTitle}`}
            onClick={(e) => {
              e.stopPropagation()
              userPausedInViewRef.current = false
              userManuallyMutedRef.current = false
              isInFocusRef.current = true
              if (typeof window !== "undefined") {
                ;(window as unknown as { __connectlnAudioUnlocked?: boolean }).__connectlnAudioUnlocked = true
                window.dispatchEvent(new Event("connectln:audio-unlocked"))
              }
              notifyManualVideoOverride(resolvedSlotId, containerRef.current)
              notifyExclusiveVideoPlay(resolvedSlotId)
              if (useSharedMobile) {
                acquireMobileSharedMain(isTargetNonEnglish(), resumeTimeRef.current)
                return
              }
              const v = videoRef.current
              if (!v) {
                pendingPlayOnMountRef.current = true
                setIsNearViewport(true)
                return
              }
              if (!v.getAttribute("src")) {
                v.src = activeSrc
                v.load()
              }
              const wantMuted = isTargetNonEnglish()
              setVideoMuteProgrammatically(v, wantMuted)
              v.play().catch(() => {
                setVideoMuteProgrammatically(v, true)
                v.play().catch(() => {})
              })
            }}
            className="absolute inset-0 z-10 flex flex-col items-center justify-center gap-2 bg-black/25 hover:bg-black/35 transition-colors cursor-pointer group/play"
          >
            <span className="flex h-14 w-14 sm:h-16 sm:w-16 items-center justify-center rounded-full bg-[#0A66C2]/95 text-white shadow-[0_8px_28px_rgba(0,0,0,0.65)] ring-4 ring-white/30 transition-transform duration-200 group-hover/play:scale-110">
              <Play className="h-6 w-6 sm:h-7 sm:w-7 fill-current ml-0.5" />
            </span>
            <span className="rounded-full bg-black/75 border border-white/25 px-3 py-0.5 text-[10.5px] font-extrabold uppercase tracking-wider text-white shadow-md backdrop-blur-xs">
              Play Video
            </span>
          </button>
        )}

        {/* Full-Length VibeLoop / Bazaar Pre-Roll (Start), Mid-Roll, & Pre-End Video Adverts */}
        {adPhase !== "none" && (
          <VibeLoopVideoAdBumper
            phase={adPhase}
            seedKey={`${activeSrc}::${activeTitle}`}
            playerId={resolvedSlotId}
            skipAfterSeconds={5}
            preferMuted={false}
            onComplete={() => {
              const finishedPhase = adPhaseRef.current
              adPhaseRef.current = "none"
              setAdPhase("none")
              if (finishedPhase === "endroll") {
                const v = videoRef.current
                const stillHasTail = Boolean(v && !v.ended && Number.isFinite(v.duration) && v.duration > 0 && v.currentTime < v.duration - 0.5)
                if (stillHasTail && isInFocusRef.current) {
                  window.setTimeout(() => {
                    resumeMainVideoAfterBumper()
                  }, 30)
                  return
                }
                if (loop && isInFocusRef.current) {
                  preRollDoneRef.current = false
                  endRollDoneRef.current = false
                  midRollDoneRef.current = false
                  resumeTimeRef.current = 0
                  if (v) {
                    try {
                      v.currentTime = 0
                    } catch {}
                  }
                  window.setTimeout(() => {
                    resumeMainVideoAfterBumper()
                  }, 50)
                }
                return
              }
              if (finishedPhase === "preroll") {
                resumeTimeRef.current = 0
                if (videoRef.current) {
                  try {
                    videoRef.current.currentTime = 0
                  } catch {}
                }
              }
              window.setTimeout(() => {
                resumeMainVideoAfterBumper()
              }, 30)
            }}
          />
        )}

        {/* Crisp floating unmute pill when autoplaying muted before first user click */}
        {isPlaying && isMuted && !isTranslatingDuck && (
          <button
            type="button"
            data-connectln-mute-toggle="true"
            onClick={handleToggleMute}
            data-testid={testId ? `${testId}-unmute` : undefined}
            className="absolute bottom-14 right-3 z-20 inline-flex items-center gap-1.5 rounded-full bg-black/80 hover:bg-black/95 border border-white/25 px-3 py-1.5 text-[11px] font-bold text-white shadow-lg backdrop-blur-xs transition cursor-pointer"
          >
            <VolumeX className="h-3.5 w-3.5 text-amber-400" />
            <span>Tap for Sound</span>
          </button>
        )}
        {isPlaying && !isMuted && !isTranslatingDuck && (
          <button
            type="button"
            data-connectln-mute-toggle="true"
            onClick={handleToggleMute}
            aria-label="Mute video"
            className="absolute bottom-14 right-3 z-20 inline-flex items-center gap-1 rounded-full bg-black/55 hover:bg-black/80 border border-white/15 px-2 py-1 text-[10px] font-semibold text-white/90 transition cursor-pointer"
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
      </div>
      </div>

      {/* Studio Attribution + Subject Deep-Dive + Docked Audio & Subtitles Language Bar */}
      {showStudioControls && (
        <>
          <div className="flex flex-nowrap h-[34px] items-center justify-between gap-2 bg-zinc-950 border-t border-zinc-800/90 px-3 text-[11px] text-zinc-300 overflow-hidden">
            <div className="flex items-center gap-2 min-w-0 flex-nowrap overflow-hidden">
              <span className="inline-flex items-center gap-1 rounded-full border border-amber-500/40 bg-amber-500/15 px-2 py-0.5 text-[10px] font-bold text-amber-200 shrink-0">
                <ShieldCheck className="h-3 w-3" />
                Creator Stream
              </span>
              <span className="truncate font-semibold text-zinc-100">{activeSpeaker}</span>
            </div>

            <div className="flex items-center gap-2 shrink-0">
              <span className="hidden sm:inline-flex items-center gap-1 text-[10px] font-semibold text-emerald-300">
                <ShieldCheck className="h-3 w-3" />
                <span>Verified Stream</span>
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
            isPlaying={isPlaying && adPhase === "none"}
            onMuteOriginalVideo={(duckAudio) => {
              const v = videoRef.current
              setIsTranslatingDuck(duckAudio)
              if (!v) return
              if (duckAudio) {
                setVideoMuteProgrammatically(v, true)
              } else {
                const callSilent = Boolean(
                  (window as unknown as { __connectlnCallSilenceActive?: boolean }).__connectlnCallSilenceActive
                )
                if ((isInFocusRef.current || !v.paused) && !userManuallyMutedRef.current && !callSilent) {
                  setVideoMuteProgrammatically(v, false)
                }
              }
            }}
            onRequestPlayVideo={() => {
              const v = videoRef.current
              if (!v) return
              isInFocusRef.current = true
              userManuallyMutedRef.current = false
              const translating = isTargetNonEnglish()
              programmaticPlayRef.current = true
              setVideoMuteProgrammatically(v, translating)
              v.play()
                .then(() => {
                  if (!translating && typeof window !== "undefined") {
                    ;(window as unknown as { __connectlnAudioUnlocked?: boolean }).__connectlnAudioUnlocked = true
                  }
                })
                .catch(() => {
                  setVideoMuteProgrammatically(v, true)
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
              isInFocusRef.current = true
              userManuallyMutedRef.current = false
              const muteOrig =
                typeof shouldMuteOriginal === "boolean"
                  ? shouldMuteOriginal
                  : isTargetNonEnglish()
              setIsTranslatingDuck(muteOrig)
              programmaticPlayRef.current = true
              setVideoMuteProgrammatically(v, muteOrig)
              v.currentTime = 0
              v.play()
                .then(() => {
                  if (!muteOrig && typeof window !== "undefined") {
                    ;(window as unknown as { __connectlnAudioUnlocked?: boolean }).__connectlnAudioUnlocked = true
                  }
                })
                .catch(() => {
                  setVideoMuteProgrammatically(v, true)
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
