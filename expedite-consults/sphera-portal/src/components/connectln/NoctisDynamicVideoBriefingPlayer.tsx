"use client"

import React, { useEffect, useMemo, useRef, useState } from "react"
import {
  Download,
  Loader2,
  Pause,
  Play,
  RotateCcw,
  Volume2,
  VolumeX,
  X,
  Film,
  CheckCircle2,
} from "lucide-react"

export interface NoctisDynamicBriefingProps {
  engineId: string
  engineName: string
  categoryLabel?: string
  title: string
  briefingText: string
  backgroundVideoUrl?: string
  accentHex?: string
  ttsEndpoint?: string
  onClose?: () => void
}

interface BriefingSlide {
  kicker: string
  heading: string
  body: string
  durationMs: number
}

function splitBriefingIntoSlides(title: string, rawText: string, engineId: string): BriefingSlide[] {
  const clean = String(rawText || "")
    .replace(/\*\*|__|`/g, "")
    .replace(/^#+\s*/gm, "")
    .replace(/\r/g, "")
    .trim()

  const rawBlocks = clean
    .split(/\n{2,}/)
    .map((b) => b.replace(/\n+/g, " ").replace(/\s+/g, " ").trim())
    .filter((b) => b.length >= 20)

  const trimAtWordOrSentence = (str: string, maxLen: number) => {
    if (str.length <= maxLen) return str
    const sub = str.slice(0, maxLen)
    const lastSent = Math.max(sub.lastIndexOf(". "), sub.lastIndexOf("! "), sub.lastIndexOf("? "))
    if (lastSent >= Math.floor(maxLen * 0.55)) return sub.slice(0, lastSent + 1).trim()
    const lastSpace = sub.lastIndexOf(" ")
    return (lastSpace > 40 ? sub.slice(0, lastSpace) : sub).trim()
  }

  const chunks: string[] = []
  if (rawBlocks.length >= 2) {
    for (const b of rawBlocks) {
      if (chunks.length < 4) chunks.push(trimAtWordOrSentence(b, 270))
    }
  } else {
    const sentences = clean
      .replace(/\s+/g, " ")
      .split(/(?<=[.!?])\s+/)
      .filter((s) => s.length > 8)
    let cur = ""
    for (const s of sentences) {
      if ((cur + " " + s).trim().length > 210 && cur) {
        chunks.push(cur.trim())
        cur = s
      } else {
        cur = (cur + " " + s).trim()
      }
      if (chunks.length >= 4) break
    }
    if (cur && chunks.length < 4) chunks.push(cur.trim())
  }

  if (chunks.length === 0) {
    chunks.push(clean || "Live Noctis Sovereign Frontiers intelligence briefing ready.")
  }

  const kickers = [
    "CHAPTER 01 · EXECUTIVE SIGNAL",
    "CHAPTER 02 · TECHNICAL ANALYSIS",
    "CHAPTER 03 · OPERATIONAL STEPS",
    "CHAPTER 04 · VERIFICATION & SIGN-OFF",
  ]
  const headings = [
    title.slice(0, 62),
    "Architecture & Risk Breakdown",
    "Recommended Field Action",
    `Sovereign Readiness · ${engineId}`,
  ]

  return chunks.map((body, idx) => {
    const words = body.split(/\s+/).filter(Boolean).length
    const durationMs = Math.max(6500, Math.min(18000, Math.round((words / 2.45) * 1000) + 1800))
    return {
      kicker: kickers[idx] || `CHAPTER 0${idx + 1}`,
      heading: headings[idx] || title.slice(0, 56),
      body,
      durationMs,
    }
  })
}

function drawRoundedRect(
  ctx: CanvasRenderingContext2D,
  x: number,
  y: number,
  w: number,
  h: number,
  r: number
) {
  ctx.beginPath()
  ctx.moveTo(x + r, y)
  ctx.lineTo(x + w - r, y)
  ctx.quadraticCurveTo(x + w, y, x + w, y + r)
  ctx.lineTo(x + w, y + h - r)
  ctx.quadraticCurveTo(x + w, y + h, x + w - r, y + h)
  ctx.lineTo(x + r, y + h)
  ctx.quadraticCurveTo(x, y + h, x, y + h - r)
  ctx.lineTo(x, y + r)
  ctx.quadraticCurveTo(x, y, x + r, y)
  ctx.closePath()
}

function wrapCanvasText(
  ctx: CanvasRenderingContext2D,
  text: string,
  maxWidth: number,
  maxLines: number
): string[] {
  const words = text.split(/\s+/).filter(Boolean)
  const lines: string[] = []
  let cur = ""
  for (const w of words) {
    const cand = cur ? `${cur} ${w}` : w
    if (ctx.measureText(cand).width <= maxWidth || !cur) {
      cur = cand
    } else {
      lines.push(cur)
      cur = w
      if (lines.length >= maxLines - 1) break
    }
  }
  if (cur && lines.length < maxLines) lines.push(cur)
  return lines
}

export function NoctisDynamicVideoBriefingPlayer({
  engineId,
  engineName,
  categoryLabel = "Noctis Frontiers",
  title,
  briefingText,
  backgroundVideoUrl,
  accentHex = "#10b981",
  ttsEndpoint = "/api/connectin/tts",
  onClose,
}: NoctisDynamicBriefingProps) {
  const slides = useMemo(
    () => splitBriefingIntoSlides(title, briefingText, engineId),
    [title, briefingText, engineId]
  )
  const totalDurationMs = useMemo(
    () => slides.reduce((sum, s) => sum + s.durationMs, 0),
    [slides]
  )

  const canvasRef = useRef<HTMLCanvasElement | null>(null)
  const bgVideoRef = useRef<HTMLVideoElement | null>(null)
  const audioRef = useRef<HTMLAudioElement | null>(null)
  const mediaRecorderRef = useRef<MediaRecorder | null>(null)
  const recordedChunksRef = useRef<Blob[]>([])

  const [isPlaying, setIsPlaying] = useState(true)
  const [isMuted, setIsMuted] = useState(false)
  const [voiceGender, setVoiceGender] = useState<"male" | "female">("male")
  const [elapsedMs, setElapsedMs] = useState(0)
  const [isRecording, setIsRecording] = useState(false)
  const [downloadedOk, setDownloadedOk] = useState(false)

  const elapsedRef = useRef(0)
  const playingRef = useRef(true)
  const mutedRef = useRef(false)
  const voiceGenderRef = useRef<"male" | "female">("male")
  const lastSpokenSlideRef = useRef<number>(-1)
  const audioActiveSlideRef = useRef<number | null>(null)
  const audioCacheRef = useRef<Map<string, Blob>>(new Map())
  const speakTokenRef = useRef<number>(0)

  const stopActiveBriefingAudio = () => {
    speakTokenRef.current += 1
    audioActiveSlideRef.current = null
    if (audioRef.current) {
      try {
        audioRef.current.onended = null
        audioRef.current.onerror = null
        audioRef.current.pause()
        audioRef.current.src = ""
      } catch {}
      audioRef.current = null
    }
  }

  useEffect(() => {
    playingRef.current = isPlaying
  }, [isPlaying])

  useEffect(() => {
    mutedRef.current = isMuted
    if (audioRef.current) audioRef.current.muted = isMuted
    if (isMuted) {
      speakTokenRef.current += 1
      audioActiveSlideRef.current = null
    }
  }, [isMuted])

  useEffect(() => {
    voiceGenderRef.current = voiceGender
  }, [voiceGender])

  const getActiveSlideInfo = (ms: number) => {
    let acc = 0
    for (let i = 0; i < slides.length; i++) {
      const end = acc + slides[i].durationMs
      if (ms < end || i === slides.length - 1) {
        const localMs = Math.max(0, ms - acc)
        return { index: i, slide: slides[i], localMs, endMs: end }
      }
      acc = end
    }
    return { index: 0, slide: slides[0], localMs: 0, endMs: slides[0]?.durationMs || 8000 }
  }

  const fetchSlideAudioBlob = async (slideIndex: number, gender: "male" | "female"): Promise<Blob | null> => {
    const slide = slides[slideIndex]
    if (!slide || !ttsEndpoint) return null
    const cacheKey = `${gender}:${slideIndex}:${slide.body.slice(0, 80)}`
    const cached = audioCacheRef.current.get(cacheKey)
    if (cached) return cached
    try {
      const res = await fetch(ttsEndpoint, {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          text: slide.body.slice(0, 850),
          language: "en",
          speaker: gender === "male" ? "Noctis Male Studio Anchor" : "Noctis Female Studio Anchor",
          gender,
        }),
      })
      if (!res.ok) return null
      const ct = res.headers.get("content-type") || ""
      if (!ct.includes("audio/")) return null
      const blob = await res.blob()
      if (blob.size > 1200) {
        audioCacheRef.current.set(cacheKey, blob)
        return blob
      }
    } catch {
      // transient network abort
    }
    return null
  }

  const speakSlide = async (slideIndex: number) => {
    if (mutedRef.current || !playingRef.current) {
      audioActiveSlideRef.current = null
      return
    }
    const slide = slides[slideIndex]
    if (!slide) return

    // Stop any previous playback and invalidate any in-flight TTS fetch
    stopActiveBriefingAudio()
    const myToken = ++speakTokenRef.current
    lastSpokenSlideRef.current = slideIndex
    audioActiveSlideRef.current = slideIndex

    // Pre-fetch next slide audio in the background so slide transitions are seamless
    if (slideIndex + 1 < slides.length) {
      void fetchSlideAudioBlob(slideIndex + 1, voiceGenderRef.current)
    }

    const blob = await fetchSlideAudioBlob(slideIndex, voiceGenderRef.current)
    if (
      !blob ||
      myToken !== speakTokenRef.current ||
      !playingRef.current ||
      mutedRef.current ||
      lastSpokenSlideRef.current !== slideIndex
    ) {
      if (myToken === speakTokenRef.current && audioActiveSlideRef.current === slideIndex) {
        audioActiveSlideRef.current = null
      }
      return
    }

    // Ensure no other Audio instance is still alive before starting playback
    if (audioRef.current) {
      try {
        audioRef.current.onended = null
        audioRef.current.onerror = null
        audioRef.current.pause()
        audioRef.current.src = ""
      } catch {}
      audioRef.current = null
    }

    const url = URL.createObjectURL(blob)
    const audio = new Audio(url)
    audio.muted = mutedRef.current
    audioRef.current = audio
    const releaseSlideHold = () => {
      URL.revokeObjectURL(url)
      if (audioRef.current === audio) {
        audioRef.current = null
      }
      if (myToken === speakTokenRef.current && audioActiveSlideRef.current === slideIndex) {
        audioActiveSlideRef.current = null
      }
    }
    audio.onended = releaseSlideHold
    audio.onerror = releaseSlideHold
    await audio.play().catch(() => {
      releaseSlideHold()
    })
  }

  // Cleanup speech/audio on unmount
  useEffect(() => {
    return () => {
      stopActiveBriefingAudio()
      if (typeof window !== "undefined" && "speechSynthesis" in window) {
        try {
          window.speechSynthesis.cancel()
        } catch {}
      }
    }
  }, [])

  // Main 24fps HD Broadcast Compositor Loop
  useEffect(() => {
    let rafId = 0
    let lastTs = performance.now()

    const renderFrame = (now: number) => {
      const dt = Math.min(100, now - lastTs)
      lastTs = now

      const preInfo = getActiveSlideInfo(elapsedRef.current)
      if (playingRef.current && lastSpokenSlideRef.current !== preInfo.index) {
        void speakSlide(preInfo.index)
      }

      if (playingRef.current) {
        const holdForAudio =
          !mutedRef.current && audioActiveSlideRef.current === preInfo.index
        const maxMs = holdForAudio
          ? Math.max(elapsedRef.current, preInfo.endMs - 140)
          : totalDurationMs
        elapsedRef.current = Math.min(maxMs, elapsedRef.current + dt)
        if (!holdForAudio && elapsedRef.current >= totalDurationMs) {
          playingRef.current = false
          setIsPlaying(false)
          if (mediaRecorderRef.current && mediaRecorderRef.current.state === "recording") {
            mediaRecorderRef.current.stop()
          }
        }
        setElapsedMs(elapsedRef.current)
      }

      const { index, slide, localMs } = getActiveSlideInfo(elapsedRef.current)

      const canvas = canvasRef.current
      const ctx = canvas?.getContext("2d")
      if (canvas && ctx) {
        const cw = canvas.width
        const ch = canvas.height

        // 1. Live cinema video background OR animated dark sovereign grid
        const bgVid = bgVideoRef.current
        if (bgVid && bgVid.readyState >= 2) {
          ctx.save()
          ctx.filter = "brightness(0.42) saturate(0.95)"
          ctx.drawImage(bgVid, 0, 0, cw, ch)
          ctx.restore()
        } else {
          const grad = ctx.createLinearGradient(0, 0, cw, ch)
          grad.addColorStop(0, "#050d14")
          grad.addColorStop(0.55, "#081c28")
          grad.addColorStop(1, "#040912")
          ctx.fillStyle = grad
          ctx.fillRect(0, 0, cw, ch)

          // Subtle moving telemetry grid
          ctx.strokeStyle = "rgba(16, 185, 129, 0.09)"
          ctx.lineWidth = 1
          const shift = ((now * 0.015) % 48)
          for (let gx = -48 + shift; gx < cw; gx += 48) {
            ctx.beginPath()
            ctx.moveTo(gx, 0)
            ctx.lineTo(gx, ch)
            ctx.stroke()
          }
          for (let gy = 0; gy < ch; gy += 48) {
            ctx.beginPath()
            ctx.moveTo(0, gy)
            ctx.lineTo(cw, gy)
            ctx.stroke()
          }
        }

        // Smooth crossfade alpha inside each chapter
        const fadeIn = Math.min(1, localMs / 650)
        const fadeOut = Math.min(1, Math.max(0, (slide.durationMs - localMs) / 550))
        const alpha = Math.min(fadeIn, fadeOut)

        // 2. Top broadcast header pills
        drawRoundedRect(ctx, 40, 28, 430, 38, 19)
        ctx.fillStyle = "rgba(6, 15, 24, 0.85)"
        ctx.fill()
        ctx.strokeStyle = accentHex
        ctx.lineWidth = 2
        ctx.stroke()
        ctx.fillStyle = accentHex
        ctx.font = "700 15px 'Segoe UI', system-ui, sans-serif"
        ctx.fillText(`NOCTIS FRONTIERS  ·  ${engineId.toUpperCase()}`, 58, 52)

        const chPillW = 340
        drawRoundedRect(ctx, cw - 40 - chPillW, 28, chPillW, 38, 19)
        ctx.fillStyle = "rgba(6, 15, 24, 0.85)"
        ctx.fill()
        ctx.strokeStyle = "rgba(255,255,255,0.22)"
        ctx.lineWidth = 1.5
        ctx.stroke()
        ctx.fillStyle = "#e2e8f0"
        ctx.font = "700 14px 'Segoe UI', system-ui, sans-serif"
        ctx.fillText(slide.kicker, cw - 40 - chPillW + 18, 52)

        // 3. Translucent Floating Broadcast Card
        ctx.save()
        ctx.globalAlpha = 0.25 + 0.75 * alpha
        const cardX = 56
        const cardY = 148
        const cardW = cw - 112
        const cardH = 445
        drawRoundedRect(ctx, cardX, cardY, cardW, cardH, 24)
        ctx.fillStyle = "rgba(8, 16, 30, 0.84)"
        ctx.fill()
        ctx.strokeStyle = "rgba(255,255,255,0.16)"
        ctx.lineWidth = 2
        ctx.stroke()

        // Top accent bar on card
        drawRoundedRect(ctx, cardX, cardY, cardW, 7, 3)
        ctx.fillStyle = accentHex
        ctx.fill()

        ctx.fillStyle = "#94a3b8"
        ctx.font = "600 16px 'Segoe UI', system-ui, sans-serif"
        ctx.fillText(`${engineName}  ·  ${categoryLabel}  ·  Live Video Briefing`, cardX + 34, cardY + 46)

        ctx.fillStyle = "#ffffff"
        ctx.font = "800 34px 'Segoe UI', system-ui, sans-serif"
        const hLines = wrapCanvasText(ctx, slide.heading, cardW - 68, 2)
        hLines.forEach((ln, li) => ctx.fillText(ln, cardX + 34, cardY + 96 + li * 42))

        const ruleY = cardY + 106 + (hLines.length - 1) * 42
        ctx.fillStyle = accentHex
        ctx.fillRect(cardX + 34, ruleY + 8, 130, 4)

        // Body narrative text
        ctx.fillStyle = "#e2e8f0"
        ctx.font = "500 24px 'Segoe UI', system-ui, sans-serif"
        const bLines = wrapCanvasText(ctx, slide.body, cardW - 76, 6)
        bLines.forEach((ln, li) => ctx.fillText(ln, cardX + 34, ruleY + 56 + li * 36))

        // Live animated equalizer bars bottom-right of card
        const eqX = cardX + cardW - 140
        const eqY = cardY + cardH - 42
        for (let b = 0; b < 14; b++) {
          const wave = playingRef.current
            ? 6 + Math.abs(Math.sin(now * 0.008 + b * 0.65)) * 22
            : 6
          ctx.fillStyle = accentHex
          ctx.fillRect(eqX + b * 8, eqY - wave, 4, wave)
        }

        ctx.fillStyle = "#94a3b8"
        ctx.font = "600 14px 'Segoe UI', system-ui, sans-serif"
        ctx.fillText(
          `SLIDE ${index + 1} OF ${slides.length}  ·  NOCTIS SOVEREIGN FRONTIERS`,
          cardX + 34,
          cardY + cardH - 24
        )
        ctx.restore()

        // 4. Bottom progress bar
        const pct = totalDurationMs > 0 ? Math.min(1, elapsedRef.current / totalDurationMs) : 0
        ctx.fillStyle = "rgba(255,255,255,0.16)"
        ctx.fillRect(56, ch - 44, cw - 112, 8)
        ctx.fillStyle = accentHex
        ctx.fillRect(56, ch - 44, (cw - 112) * pct, 8)
      }

      rafId = requestAnimationFrame(renderFrame)
    }

    rafId = requestAnimationFrame(renderFrame)
    return () => cancelAnimationFrame(rafId)
  }, [slides, totalDurationMs, engineId, engineName, categoryLabel, accentHex])

  const handleRestart = () => {
    stopActiveBriefingAudio()
    elapsedRef.current = 0
    lastSpokenSlideRef.current = -1
    setElapsedMs(0)
    playingRef.current = true
    setIsPlaying(true)
    if (bgVideoRef.current) {
      bgVideoRef.current.currentTime = 0
      void bgVideoRef.current.play().catch(() => {})
    }
  }

  useEffect(() => {
    handleRestart()
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [engineId, title, briefingText])

  const handleTogglePlay = () => {
    if (elapsedRef.current >= totalDurationMs) {
      handleRestart()
      return
    }
    const next = !isPlaying
    playingRef.current = next
    setIsPlaying(next)
    if (!next) {
      speakTokenRef.current += 1
      if (audioRef.current) audioRef.current.pause()
      audioActiveSlideRef.current = null
      bgVideoRef.current?.pause()
    } else {
      void bgVideoRef.current?.play().catch(() => {})
      if (audioRef.current && audioRef.current.src && audioRef.current.paused && !audioRef.current.ended) {
        const { index } = getActiveSlideInfo(elapsedRef.current)
        audioActiveSlideRef.current = index
        void audioRef.current.play().catch(() => {
          audioActiveSlideRef.current = null
        })
      } else {
        lastSpokenSlideRef.current = -1
      }
    }
  }

  const handleExportVideo = () => {
    const canvas = canvasRef.current
    if (!canvas || typeof MediaRecorder === "undefined") return
    try {
      setDownloadedOk(false)
      setIsRecording(true)
      recordedChunksRef.current = []
      const stream = canvas.captureStream(24)
      const mimeType = MediaRecorder.isTypeSupported("video/webm;codecs=vp9")
        ? "video/webm;codecs=vp9"
        : "video/webm"
      const rec = new MediaRecorder(stream, { mimeType, videoBitsPerSecond: 2_500_000 })
      mediaRecorderRef.current = rec
      rec.ondataavailable = (e) => {
        if (e.data && e.data.size > 0) recordedChunksRef.current.push(e.data)
      }
      rec.onstop = () => {
        setIsRecording(false)
        const blob = new Blob(recordedChunksRef.current, { type: "video/webm" })
        const url = URL.createObjectURL(blob)
        const a = document.createElement("a")
        a.href = url
        a.download = `noctis-${engineId.toLowerCase().replace(/[^a-z0-9]+/g, "-")}-briefing.webm`
        a.click()
        setTimeout(() => URL.revokeObjectURL(url), 3000)
        setDownloadedOk(true)
      }
      handleRestart()
      rec.start(250)
    } catch {
      setIsRecording(false)
    }
  }

  const curSec = Math.floor(elapsedMs / 1000)
  const totSec = Math.max(1, Math.floor(totalDurationMs / 1000))
  const fmt = (s: number) => `${Math.floor(s / 60)}:${String(s % 60).padStart(2, "0")}`

  return (
    <div className="rounded-2xl overflow-hidden border border-emerald-500/40 bg-[#050d14] text-white shadow-2xl">
      {/* Hidden looping 720p cinema backdrop drawn into canvas */}
      {backgroundVideoUrl && (
        <video
          ref={bgVideoRef}
          src={backgroundVideoUrl}
          crossOrigin="anonymous"
          autoPlay
          loop
          muted
          playsInline
          className="hidden"
        />
      )}

      <div className="flex items-center justify-between gap-2 px-3.5 py-2 bg-[#071620] border-b border-emerald-500/25">
        <div className="flex items-center gap-2 min-w-0">
          <Film className="h-4 w-4 text-emerald-400 shrink-0" />
          <span className="text-xs font-extrabold tracking-wide text-emerald-200 truncate">
            Live Video Briefing · {engineName}
          </span>
        </div>
        <div className="flex items-center gap-1.5 shrink-0">
          <button
            type="button"
            data-testid="noctis-voice-gender-toggle"
            onClick={() => {
              const next = voiceGender === "male" ? "female" : "male"
              voiceGenderRef.current = next
              setVoiceGender(next)
              if (playingRef.current && !mutedRef.current) {
                const { index } = getActiveSlideInfo(elapsedRef.current)
                void speakSlide(index)
              }
            }}
            className="inline-flex items-center gap-1 rounded-lg bg-white/10 hover:bg-white/20 border border-white/15 px-2.5 py-1 text-[11px] font-bold text-emerald-100 cursor-pointer"
            title="Switch Noctis Studio human voice actor (Male / Female)"
          >
            {voiceGender === "male" ? "🎙️ Male Voice" : "🎙️ Female Voice"}
          </button>
          <button
            type="button"
            onClick={handleExportVideo}
            disabled={isRecording}
            className="inline-flex items-center gap-1 rounded-lg bg-emerald-600 hover:bg-emerald-500 disabled:opacity-60 px-2.5 py-1 text-[11px] font-bold text-white cursor-pointer"
          >
            {isRecording ? (
              <>
                <Loader2 className="h-3 w-3 animate-spin" /> Recording...
              </>
            ) : downloadedOk ? (
              <>
                <CheckCircle2 className="h-3 w-3" /> Saved .WebM
              </>
            ) : (
              <>
                <Download className="h-3 w-3" /> Export Video
              </>
            )}
          </button>
          {onClose && (
            <button
              type="button"
              onClick={onClose}
              className="rounded-lg bg-white/10 hover:bg-white/20 p-1 text-white/80 cursor-pointer"
              aria-label="Close video briefing"
            >
              <X className="h-3.5 w-3.5" />
            </button>
          )}
        </div>
      </div>

      <div className="relative aspect-video bg-black">
        <canvas
          ref={canvasRef}
          width={1280}
          height={720}
          onClick={handleTogglePlay}
          className="w-full h-full block cursor-pointer"
        />
      </div>

      <div className="flex items-center justify-between gap-2 px-3.5 py-2 bg-[#071620] border-t border-white/10 text-xs">
        <div className="flex items-center gap-2">
          <button
            type="button"
            onClick={handleTogglePlay}
            className="inline-flex items-center gap-1 rounded-lg bg-white/10 hover:bg-white/20 px-2.5 py-1 font-bold cursor-pointer"
          >
            {isPlaying ? <Pause className="h-3.5 w-3.5" /> : <Play className="h-3.5 w-3.5" />}
            {isPlaying ? "Pause" : "Play"}
          </button>
          <button
            type="button"
            onClick={handleRestart}
            className="inline-flex items-center gap-1 rounded-lg bg-white/10 hover:bg-white/20 px-2 py-1 font-semibold cursor-pointer"
          >
            <RotateCcw className="h-3.5 w-3.5" />
          </button>
          <button
            type="button"
            onClick={() => setIsMuted((m) => !m)}
            className="inline-flex items-center gap-1 rounded-lg bg-white/10 hover:bg-white/20 px-2.5 py-1 font-semibold cursor-pointer"
          >
            {isMuted ? <VolumeX className="h-3.5 w-3.5 text-amber-300" /> : <Volume2 className="h-3.5 w-3.5 text-emerald-300" />}
            {isMuted ? "Muted" : "Sound On"}
          </button>
        </div>
        <span className="font-mono text-[11px] text-emerald-200/80">
          {fmt(curSec)} / {fmt(totSec)}
        </span>
      </div>
    </div>
  )
}
