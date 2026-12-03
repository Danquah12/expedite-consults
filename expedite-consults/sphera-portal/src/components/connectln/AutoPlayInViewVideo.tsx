"use client"

import React, { useEffect, useId, useRef, useState } from "react"
import { Volume2, VolumeX } from "lucide-react"
import {
  registerViewportVideoSlot,
  notifyManualVideoOverride,
} from "@/lib/connectln-settings"
import {
  CONNECTLN_VIDEO_PLAY_EVENT,
  notifyExclusiveVideoPlay,
} from "@/components/connectln/ConnectLnStudioPlayer"

interface AutoPlayInViewVideoProps {
  src: string
  poster?: string
  slotId?: string
  testId?: string
  className?: string
  loop?: boolean
  videoRefExternal?: React.MutableRefObject<HTMLVideoElement | null>
}

export function AutoPlayInViewVideo({
  src,
  poster,
  slotId,
  testId,
  className = "w-full aspect-video object-cover bg-black block",
  loop = true,
  videoRefExternal,
}: AutoPlayInViewVideoProps) {
  const reactId = useId()
  const resolvedSlotId = slotId || `ai-video-${reactId}`
  const containerRef = useRef<HTMLDivElement | null>(null)
  const videoRef = useRef<HTMLVideoElement | null>(null)
  const userPausedInViewRef = useRef(false)
  const programmaticPauseRef = useRef(false)
  const programmaticPlayRef = useRef(false)

  const [isPlaying, setIsPlaying] = useState(false)
  const [isMuted, setIsMuted] = useState(false)

  const setRefs = (el: HTMLVideoElement | null) => {
    videoRef.current = el
    if (videoRefExternal) videoRefExternal.current = el
  }

  const silenceOtherMedia = (currentEl: HTMLVideoElement | null) => {
    if (typeof document !== "undefined") {
      document.querySelectorAll("video").forEach((v) => {
        if (v !== currentEl && !v.paused) {
          try {
            v.pause()
          } catch {}
        }
      })
      document.querySelectorAll("audio").forEach((a) => {
        if (!a.paused) {
          try {
            a.pause()
          } catch {}
        }
      })
    }
    if (typeof window !== "undefined" && "speechSynthesis" in window) {
      try {
        window.speechSynthesis.cancel()
      } catch {}
    }
  }

  // Listen for exclusive play events from other players (e.g. YouTube studio player or another AI video)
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

      silenceOtherMedia(v)
      programmaticPlayRef.current = true

      // Use unmuted autoplay once the user has interacted with the page; otherwise start muted
      // immediately so the AI video plays smoothly without browser NotAllowedError stutter.
      const unlocked = Boolean((window as unknown as { __connectlnAudioUnlocked?: boolean }).__connectlnAudioUnlocked)
      v.muted = !unlocked
      setIsMuted(v.muted)
      v.play()
        .then(() => {
          setIsMuted(v.muted)
          setIsPlaying(true)
        })
        .catch(() => {
          if (!videoRef.current) return
          v.muted = true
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
      // Reset manual pause memory when scrolled out of view so it autoplays cleanly next time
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
  }, [resolvedSlotId, src])

  const handleToggleMute = (e: React.MouseEvent) => {
    e.stopPropagation()
    const v = videoRef.current
    if (!v) return
    const nextMuted = !v.muted
    v.muted = nextMuted
    if (!nextMuted) v.volume = 1
    setIsMuted(nextMuted)
    if (v.paused) {
      userPausedInViewRef.current = false
      v.play().catch(() => {})
    }
  }

  return (
    <div ref={containerRef} className="relative w-full h-full bg-black">
      <video
        ref={setRefs}
        data-testid={testId}
        data-connectln-player-id={resolvedSlotId}
        src={src}
        poster={poster}
        controls
        playsInline
        loop={loop}
        preload="metadata"
        onPlay={(e) => {
          const current = e.currentTarget
          silenceOtherMedia(current)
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
      {isPlaying && isMuted && (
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
      {isPlaying && !isMuted && (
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
    </div>
  )
}
