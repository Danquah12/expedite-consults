"use client"

import React, { useEffect, useRef, useState, useCallback } from "react"
import {
  Film,
  Play,
  Square,
  Download,
  Sparkles,
  Tv,
  Wand2,
  Music,
  Volume2,
  VolumeX,
  CheckCircle2,
  Maximize2,
  ArrowLeft,
  Send,
  Layers,
  Clapperboard,
  Sliders,
  Loader2,
  Bot,
} from "lucide-react"
import { NoctisVideoHelperPanel } from "@/components/connectln/NoctisVideoHelperPanel"
import {
  COMMERCIAL_THEMES,
  KLING_BROLL_LIBRARY,
  PREBUILT_INVIDEO_COMMERCIALS,
  YOUTUBE_MIMIC_PRESETS,
  buildInVideoCommercialProject,
  type CommercialAspectRatio,
  type CommercialMusicStyle,
  type CommercialProject,
  type CommercialScene,
  type CommercialThemeId,
  type PrebuiltInVideoCommercial,
} from "@/lib/connectln-commercial-factory"

interface ConnectLnCommercialFactoryProps {
  compactPreview?: boolean
  onExpandFullScreen?: () => void
  onReturnHome?: () => void
  onPublishCommercialToFeed?: (payload: {
    title: string
    summary: string
    videoUrl: string
    posterUrl: string
    serialPlate: string
    takeaways: string[]
    tags: string[]
  }) => void
}

function getCanvasDimensions(ratio: CommercialAspectRatio): { w: number; h: number } {
  if (ratio === "9:16") return { w: 540, h: 960 }
  if (ratio === "1:1") return { w: 720, h: 720 }
  return { w: 960, h: 540 }
}

function wrapCanvasLines(
  ctx: CanvasRenderingContext2D,
  text: string,
  maxWidth: number,
  maxLines = 3
): string[] {
  const words = text.trim().split(/\s+/).filter(Boolean)
  const lines: string[] = []
  let current = ""
  for (const w of words) {
    const test = current ? `${current} ${w}` : w
    if (ctx.measureText(test).width <= maxWidth) {
      current = test
    } else {
      if (current) lines.push(current)
      current = w
      if (lines.length >= maxLines - 1) break
    }
  }
  if (current) lines.push(current)
  return lines.slice(0, maxLines)
}

function drawRoundedRect(
  ctx: CanvasRenderingContext2D,
  x: number,
  y: number,
  w: number,
  h: number,
  r: number
) {
  const radius = Math.min(r, w / 2, h / 2)
  ctx.beginPath()
  ctx.moveTo(x + radius, y)
  ctx.lineTo(x + w - radius, y)
  ctx.quadraticCurveTo(x + w, y, x + w, y + radius)
  ctx.lineTo(x + w, y + h - radius)
  ctx.quadraticCurveTo(x + w, y + h, x + w - radius, y + h)
  ctx.lineTo(x + radius, y + h)
  ctx.quadraticCurveTo(x, y + h, x, y + h - radius)
  ctx.lineTo(x, y + radius)
  ctx.quadraticCurveTo(x, y, x + radius, y)
  ctx.closePath()
}

export function ConnectLnCommercialFactory({
  compactPreview = false,
  onExpandFullScreen,
  onReturnHome,
  onPublishCommercialToFeed,
}: ConnectLnCommercialFactoryProps) {
  const [activeMode, setActiveMode] = useState<"reel" | "builder">(compactPreview ? "reel" : "builder")
  const [activeReelId, setActiveReelId] = useState<string>(PREBUILT_INVIDEO_COMMERCIALS[0].id)
  const [downloadedReelId, setDownloadedReelId] = useState<string | null>(null)
  const reelVideoRef = useRef<HTMLVideoElement | null>(null)

  // Builder state
  const [selectedPresetId, setSelectedPresetId] = useState<string>(YOUTUBE_MIMIC_PRESETS[0].id)
  const [youtubeInput, setYoutubeInput] = useState<string>("")
  const [topicInput, setTopicInput] = useState<string>("")
  const [salaryHookInput, setSalaryHookInput] = useState<string>("")
  const [ctaInput, setCtaInput] = useState<string>("")
  const [project, setProject] = useState<CommercialProject>(() =>
    buildInVideoCommercialProject({ presetId: YOUTUBE_MIMIC_PRESETS[0].id })
  )
  const [selectedSceneIdx, setSelectedSceneIdx] = useState<number>(0)

  // Live Canvas Compositor & Audio Engine state
  const canvasRef = useRef<HTMLCanvasElement | null>(null)
  const hiddenVideoRef = useRef<HTMLVideoElement | null>(null)
  const voiceAudioRef = useRef<HTMLAudioElement | null>(null)
  const rafRef = useRef<number | null>(null)
  const audioCtxRef = useRef<AudioContext | null>(null)
  const audioDestRef = useRef<MediaStreamAudioDestinationNode | null>(null)
  const musicIntervalRef = useRef<number | null>(null)
  const mediaRecorderRef = useRef<MediaRecorder | null>(null)
  const recordedChunksRef = useRef<Blob[]>([])

  const [isPlaying, setIsPlaying] = useState(false)
  const [isRecording, setIsRecording] = useState(false)
  const [voiceEnabled, setVoiceEnabled] = useState(true)
  const [musicEnabled, setMusicEnabled] = useState(true)
  const [playheadSec, setPlayheadSec] = useState(0)
  const [statusBanner, setStatusBanner] = useState<string | null>(null)
  const [publishedToast, setPublishedToast] = useState(false)
  const [showNoctisHelper, setShowNoctisHelper] = useState(false)

  const activeReel: PrebuiltInVideoCommercial =
    PREBUILT_INVIDEO_COMMERCIALS.find((c) => c.id === activeReelId) || PREBUILT_INVIDEO_COMMERCIALS[0]

  const totalDurationSec = project.scenes.reduce((acc, s) => acc + Math.max(2, s.durationSec), 0)
  const currentScene = project.scenes[selectedSceneIdx] || project.scenes[0]

  const stopAudioEngine = useCallback(() => {
    if (musicIntervalRef.current !== null) {
      window.clearInterval(musicIntervalRef.current)
      musicIntervalRef.current = null
    }
    if (voiceAudioRef.current) {
      try {
        voiceAudioRef.current.pause()
      } catch {}
    }
    if (typeof window !== "undefined" && "speechSynthesis" in window) {
      try {
        window.speechSynthesis.cancel()
      } catch {
        // ignore
      }
    }
    if (audioCtxRef.current) {
      try {
        audioCtxRef.current.close()
      } catch {
        // ignore
      }
      audioCtxRef.current = null
      audioDestRef.current = null
    }
  }, [])

  const startMusicBed = useCallback(
    (style: CommercialMusicStyle, wantStreamDest: boolean): MediaStream | null => {
      if (typeof window === "undefined") return null
      try {
        const AudioCtor =
          window.AudioContext || (window as unknown as { webkitAudioContext: typeof AudioContext }).webkitAudioContext
        const ctx = new AudioCtor()
        audioCtxRef.current = ctx
        const master = ctx.createGain()
        master.gain.value = musicEnabled ? 0.14 : 0.0001
        master.connect(ctx.destination)

        let streamDest: MediaStreamAudioDestinationNode | null = null
        if (wantStreamDest) {
          streamDest = ctx.createMediaStreamDestination()
          master.connect(streamDest)
          audioDestRef.current = streamDest
        }

        const chordSets: Record<CommercialMusicStyle, number[][]> = {
          upbeat_corporate: [
            [261.63, 329.63, 392.0, 523.25],
            [220.0, 261.63, 329.63, 440.0],
            [174.61, 220.0, 261.63, 349.23],
            [196.0, 246.94, 293.66, 392.0],
          ],
          epic_documentary: [
            [146.83, 220.0, 293.66, 349.23],
            [116.54, 174.61, 233.08, 293.66],
            [130.81, 196.0, 261.63, 329.63],
            [164.81, 220.0, 277.18, 329.63],
          ],
          modern_tech_pulse: [
            [196.0, 246.94, 293.66, 392.0],
            [164.81, 246.94, 293.66, 329.63],
            [130.81, 196.0, 246.94, 329.63],
            [146.83, 220.0, 293.66, 369.99],
          ],
          warm_acoustic: [
            [196.0, 246.94, 293.66, 440.0],
            [130.81, 196.0, 246.94, 329.63],
            [164.81, 196.0, 246.94, 392.0],
            [146.83, 220.0, 293.66, 369.99],
          ],
        }

        const chords = chordSets[style] || chordSets.upbeat_corporate
        let step = 0
        const triggerBeat = () => {
          if (!audioCtxRef.current || audioCtxRef.current.state === "closed") return
          const now = ctx.currentTime
          const chord = chords[Math.floor(step / 4) % chords.length]

          if (step % 4 === 0) {
            chord.forEach((freq, idx) => {
              const osc = ctx.createOscillator()
              const gain = ctx.createGain()
              osc.type = style === "modern_tech_pulse" ? "triangle" : "sine"
              osc.frequency.setValueAtTime(freq, now)
              gain.gain.setValueAtTime(0.001, now)
              gain.gain.linearRampToValueAtTime(idx === 0 ? 0.28 : 0.14, now + 0.12)
              gain.gain.exponentialRampToValueAtTime(0.001, now + 1.85)
              osc.connect(gain)
              gain.connect(master)
              osc.start(now)
              osc.stop(now + 1.9)
            })
          }

          // Subtle broadcast pulse / pluck
          const pluck = ctx.createOscillator()
          const pGain = ctx.createGain()
          pluck.type = "triangle"
          const noteFreq = chord[step % chord.length] * 2
          pluck.frequency.setValueAtTime(noteFreq, now)
          pGain.gain.setValueAtTime(0.001, now)
          pGain.gain.linearRampToValueAtTime(0.08, now + 0.02)
          pGain.gain.exponentialRampToValueAtTime(0.001, now + 0.28)
          pluck.connect(pGain)
          pGain.connect(master)
          pluck.start(now)
          pluck.stop(now + 0.3)

          step += 1
        }

        triggerBeat()
        musicIntervalRef.current = window.setInterval(triggerBeat, 460)
        return streamDest ? streamDest.stream : null
      } catch {
        return null
      }
    },
    [musicEnabled]
  )

  const speakSceneNarration = useCallback(
    (scene: CommercialScene, sceneIndex: number) => {
      if (!voiceEnabled || typeof window === "undefined") return
      if ("speechSynthesis" in window) {
        try { window.speechSynthesis.cancel() } catch {}
      }
      const audioEl = voiceAudioRef.current
      if (!audioEl) return
      const gender =
        project.voiceProfile === "male_authority"
          ? "male"
          : project.voiceProfile === "female_editorial"
          ? "female"
          : sceneIndex % 2 === 0
          ? "male"
          : "female"
      const url = `/api/connectin/tts?text=${encodeURIComponent(scene.narration.slice(0, 800))}&lang=en&gender=${gender}`
      try {
        audioEl.pause()
        audioEl.src = url
        audioEl.currentTime = 0
        audioEl.play().catch(() => {})
      } catch {
        // ignore
      }
    },
    [voiceEnabled, project.voiceProfile]
  )

  const renderFrameToCanvas = useCallback(
    (
      scene: CommercialScene,
      sceneIndex: number,
      sceneElapsed: number,
      totalElapsed: number,
      proj: CommercialProject
    ) => {
      const canvas = canvasRef.current
      if (!canvas) return
      const ctx = canvas.getContext("2d")
      if (!ctx) return

      const { w, h } = getCanvasDimensions(proj.aspectRatio)
      if (canvas.width !== w || canvas.height !== h) {
        canvas.width = w
        canvas.height = h
      }

      const theme = COMMERCIAL_THEMES[proj.theme] || COMMERCIAL_THEMES.midnight_broadcast
      const sceneDur = Math.max(2, scene.durationSec)
      const sceneProgress = Math.min(1, Math.max(0, sceneElapsed / sceneDur))

      // 1. Background fill
      ctx.fillStyle = "#060A14"
      ctx.fillRect(0, 0, w, h)

      // 2. Live Kling 4.0 B-roll video frame (cover crop + gentle Ken Burns zoom)
      const vid = hiddenVideoRef.current
      if (vid && vid.readyState >= 2 && vid.videoWidth > 0 && vid.videoHeight > 0) {
        const zoom = 1.0 + sceneProgress * 0.08
        const srcRatio = vid.videoWidth / vid.videoHeight
        const dstRatio = w / h
        let drawW = w * zoom
        let drawH = h * zoom
        if (srcRatio > dstRatio) {
          drawH = h * zoom
          drawW = drawH * srcRatio
        } else {
          drawW = w * zoom
          drawH = drawW / srcRatio
        }
        const dx = (w - drawW) / 2
        const dy = (h - drawH) / 2
        ctx.drawImage(vid, dx, dy, drawW, drawH)
      } else {
        // Fallback crisp gradient backdrop while video frame buffers
        const grad = ctx.createLinearGradient(0, 0, w, h)
        grad.addColorStop(0, "#0A1428")
        grad.addColorStop(1, "#112240")
        ctx.fillStyle = grad
        ctx.fillRect(0, 0, w, h)
      }

      // 3. Cinematic InVideo broadcast color wash + bottom gradient vignette
      ctx.fillStyle = theme.overlayTint
      ctx.fillRect(0, 0, w, h)

      const vig = ctx.createLinearGradient(0, 0, 0, h)
      vig.addColorStop(0, "rgba(4, 8, 18, 0.72)")
      vig.addColorStop(0.28, "rgba(4, 8, 18, 0.14)")
      vig.addColorStop(0.62, "rgba(4, 8, 18, 0.28)")
      vig.addColorStop(1, "rgba(4, 8, 18, 0.92)")
      ctx.fillStyle = vig
      ctx.fillRect(0, 0, w, h)

      const pad = Math.round(w * 0.04)

      // 4. Top Broadcast Bar (Serial Plate + Beat Label + ConnectLn Watermark)
      ctx.save()
      drawRoundedRect(ctx, pad, pad, Math.min(270, w * 0.45), 34, 8)
      ctx.fillStyle = theme.badgeBg
      ctx.fill()
      ctx.fillStyle = "#FFFFFF"
      ctx.font = "800 13px Inter, Segoe UI, sans-serif"
      ctx.fillText(`${proj.serialPlate} · ${scene.beatLabel}`, pad + 12, pad + 22)

      // Top-right ConnectLn Broadcast Seal
      const brandLabel = "CONNECTLN COMMERCIAL"
      ctx.font = "800 12px Inter, Segoe UI, sans-serif"
      const bWidth = ctx.measureText(brandLabel).width + 24
      drawRoundedRect(ctx, w - pad - bWidth, pad, bWidth, 34, 8)
      ctx.fillStyle = "rgba(9, 15, 30, 0.84)"
      ctx.fill()
      ctx.strokeStyle = theme.accent
      ctx.lineWidth = 1.5
      ctx.stroke()
      ctx.fillStyle = theme.accent
      ctx.fillText(brandLabel, w - pad - bWidth + 12, pad + 21)
      ctx.restore()

      // 5. Center-Upper Headline Impact Banner
      const headlineY = proj.aspectRatio === "9:16" ? h * 0.24 : h * 0.25
      ctx.save()
      const headlineSize = proj.aspectRatio === "9:16" ? 32 : 36
      ctx.font = `900 ${headlineSize}px Inter, Segoe UI, sans-serif`
      const hLines = wrapCanvasLines(ctx, scene.headline, w - pad * 2.5, 2)
      ctx.textAlign = "center"
      hLines.forEach((line, idx) => {
        const ly = headlineY + idx * (headlineSize + 8)
        ctx.shadowColor = "rgba(0,0,0,0.85)"
        ctx.shadowBlur = 16
        ctx.fillStyle = idx === 0 ? "#FFFFFF" : theme.textHighlight
        ctx.fillText(line, w / 2, ly)
      })
      ctx.restore()

      // 6. InVideo-Style Kinetic Word-Highlight Subtitles (Dynamic Word Pop!)
      const words = scene.narration.trim().split(/\s+/).filter(Boolean)
      const activeWordIdx = Math.min(
        words.length - 1,
        Math.floor(sceneProgress * words.length)
      )
      const chunkStart = Math.floor(activeWordIdx / 7) * 7
      const chunkWords = words.slice(chunkStart, chunkStart + 7)
      const subY = proj.aspectRatio === "9:16" ? h * 0.68 : h * 0.69

      ctx.save()
      const subFontSize = proj.aspectRatio === "9:16" ? 20 : 22
      ctx.font = `800 ${subFontSize}px Inter, Segoe UI, sans-serif`
      const fullChunkText = chunkWords.join(" ")
      const chunkWidth = Math.min(w - pad * 2, ctx.measureText(fullChunkText).width + 40)
      drawRoundedRect(ctx, (w - chunkWidth) / 2, subY - 30, chunkWidth, 46, 12)
      ctx.fillStyle = "rgba(6, 11, 24, 0.86)"
      ctx.fill()
      ctx.strokeStyle = "rgba(255,255,255,0.18)"
      ctx.lineWidth = 1
      ctx.stroke()

      let cursorX = (w - ctx.measureText(fullChunkText).width) / 2
      chunkWords.forEach((word, i) => {
        const globalIdx = chunkStart + i
        const isCurrent = globalIdx === activeWordIdx
        const wMeasure = ctx.measureText(word + " ").width
        if (isCurrent) {
          drawRoundedRect(ctx, cursorX - 4, subY - 22, ctx.measureText(word).width + 8, 30, 6)
          ctx.fillStyle = theme.accent
          ctx.fill()
          ctx.fillStyle = "#060B18"
        } else {
          ctx.fillStyle = globalIdx < activeWordIdx ? "#FFFFFF" : "rgba(226,232,240,0.75)"
        }
        ctx.fillText(word, cursorX, subY)
        cursorX += wMeasure
      })
      ctx.restore()

      // 7. Broadcast Lower-Third Bar (Mimicking ConnectLn YouTube Trade Cards)
      const ltH = 66
      const ltY = h - pad - ltH - 14
      ctx.save()
      drawRoundedRect(ctx, pad, ltY, w - pad * 2, ltH, 12)
      ctx.fillStyle = "rgba(8, 14, 28, 0.90)"
      ctx.fill()
      ctx.fillStyle = theme.accent
      drawRoundedRect(ctx, pad, ltY, 6, ltH, 3)
      ctx.fill()

      ctx.fillStyle = "#FFFFFF"
      ctx.font = "800 17px Inter, Segoe UI, sans-serif"
      ctx.fillText(scene.lowerThirdTitle, pad + 18, ltY + 28)

      ctx.fillStyle = "#94A3B8"
      ctx.font = "600 12px Inter, Segoe UI, sans-serif"
      ctx.fillText(scene.lowerThirdSubtitle, pad + 18, ltY + 49)

      // Right-aligned stat / CTA pill inside lower third
      ctx.font = "800 12px Inter, Segoe UI, sans-serif"
      const pillW = Math.min(230, ctx.measureText(scene.statPill).width + 24)
      drawRoundedRect(ctx, w - pad - pillW - 12, ltY + 16, pillW, 34, 17)
      ctx.fillStyle = theme.badgeBg
      ctx.fill()
      ctx.fillStyle = "#FFFFFF"
      ctx.textAlign = "center"
      ctx.fillText(scene.statPill, w - pad - pillW / 2 - 12, ltY + 37)
      ctx.restore()

      // 8. Bottom Commercial Timeline Bar
      const totalDur = proj.scenes.reduce((a, s) => a + Math.max(2, s.durationSec), 0)
      const pct = Math.min(1, totalElapsed / Math.max(1, totalDur))
      ctx.fillStyle = "rgba(255,255,255,0.16)"
      ctx.fillRect(0, h - 6, w, 6)
      ctx.fillStyle = theme.accent
      ctx.fillRect(0, h - 6, w * pct, 6)
    },
    []
  )

  // Render static frame once on edit while paused (0% idle CPU — no setInterval!)
  useEffect(() => {
    if (isPlaying || activeMode !== "builder") return
    const scene = project.scenes[selectedSceneIdx] || project.scenes[0]
    const asset = KLING_BROLL_LIBRARY.find((b) => b.id === scene.brollId) || KLING_BROLL_LIBRARY[0]
    const vid = hiddenVideoRef.current
    const paintOnce = () => {
      renderFrameToCanvas(scene, selectedSceneIdx, scene.durationSec * 0.45, selectedSceneIdx * 5 + 2, project)
    }
    const handleLoaded = () => {
      paintOnce()
      if (vid && !isPlaying) {
        try { vid.pause() } catch {}
      }
    }
    if (vid) {
      vid.addEventListener("loadeddata", handleLoaded)
      if (vid.getAttribute("data-src") !== asset.videoUrl) {
        vid.setAttribute("data-src", asset.videoUrl)
        vid.src = asset.videoUrl
        vid.load()
      } else {
        paintOnce()
        if (!vid.paused) {
          try { vid.pause() } catch {}
        }
      }
    } else {
      paintOnce()
    }
    return () => {
      if (vid) vid.removeEventListener("loadeddata", handleLoaded)
    }
  }, [isPlaying, activeMode, project, selectedSceneIdx, renderFrameToCanvas])

  const stopPlayback = useCallback(() => {
    if (rafRef.current !== null) {
      cancelAnimationFrame(rafRef.current)
      rafRef.current = null
    }
    if (mediaRecorderRef.current && mediaRecorderRef.current.state !== "inactive") {
      try {
        mediaRecorderRef.current.stop()
      } catch {
        // ignore
      }
    }
    stopAudioEngine()
    setIsPlaying(false)
    setIsRecording(false)
  }, [stopAudioEngine])

  useEffect(() => {
    return () => {
      stopPlayback()
    }
  }, [stopPlayback])

  const startPlaybackOrExport = useCallback(
    (recordToDownload: boolean) => {
      stopPlayback()
      setActiveMode("builder")
      setIsPlaying(true)
      setIsRecording(recordToDownload)
      setStatusBanner(
        recordToDownload
          ? "Recording live HD InVideo commercial with Kling 4.0 B-roll + soundtrack..."
          : "Playing live InVideo commercial preview..."
      )

      const audioStream = startMusicBed(project.musicStyle, recordToDownload)

      if (recordToDownload && canvasRef.current && typeof MediaRecorder !== "undefined") {
        try {
          const canvasStream = canvasRef.current.captureStream(30)
          const tracks: MediaStreamTrack[] = [...canvasStream.getVideoTracks()]
          if (audioStream) {
            tracks.push(...audioStream.getAudioTracks())
          }
          const combined = new MediaStream(tracks)
          const mime = MediaRecorder.isTypeSupported("video/webm;codecs=vp9,opus")
            ? "video/webm;codecs=vp9,opus"
            : MediaRecorder.isTypeSupported("video/webm")
            ? "video/webm"
            : ""
          const recorder = mime ? new MediaRecorder(combined, { mimeType: mime }) : new MediaRecorder(combined)
          recordedChunksRef.current = []
          recorder.ondataavailable = (ev) => {
            if (ev.data && ev.data.size > 0) recordedChunksRef.current.push(ev.data)
          }
          recorder.onstop = () => {
            const blob = new Blob(recordedChunksRef.current, { type: "video/webm" })
            if (blob.size > 0) {
              const url = URL.createObjectURL(blob)
              const a = document.createElement("a")
              a.href = url
              a.download = `${project.serialPlate.toLowerCase()}-connectln-commercial.webm`
              document.body.appendChild(a)
              a.click()
              a.remove()
              setTimeout(() => URL.revokeObjectURL(url), 4000)
              setStatusBanner(`Exported ${project.serialPlate} commercial (${(blob.size / (1024 * 1024)).toFixed(2)} MB .webm) — download started!`)
            }
            setIsRecording(false)
          }
          mediaRecorderRef.current = recorder
          recorder.start(250)
        } catch {
          setStatusBanner("Playing live commercial preview (MediaRecorder unavailable in this browser).")
          setIsRecording(false)
        }
      }

      const startMs = performance.now()
      let lastSpokenIdx = -1
      let loadedBrollId = ""
      let lastUiUpdateMs = 0
      let lastDrawMs = 0

      const tick = (nowMs: number) => {
        const elapsedSec = (nowMs - startMs) / 1000
        if (nowMs - lastUiUpdateMs >= 450) {
          lastUiUpdateMs = nowMs
          setPlayheadSec(elapsedSec)
        }

        // Find active scene
        let acc = 0
        let activeIdx = 0
        let sceneElapsed = 0
        for (let i = 0; i < project.scenes.length; i++) {
          const dur = Math.max(2, project.scenes[i].durationSec)
          if (elapsedSec < acc + dur || i === project.scenes.length - 1) {
            activeIdx = i
            sceneElapsed = Math.max(0, elapsedSec - acc)
            break
          }
          acc += dur
        }

        const activeScene = project.scenes[activeIdx]
        if (activeIdx !== lastSpokenIdx) {
          lastSpokenIdx = activeIdx
          setSelectedSceneIdx(activeIdx)
          speakSceneNarration(activeScene, activeIdx)
        }

        if (activeScene.brollId !== loadedBrollId && hiddenVideoRef.current) {
          loadedBrollId = activeScene.brollId
          const asset = KLING_BROLL_LIBRARY.find((b) => b.id === activeScene.brollId) || KLING_BROLL_LIBRARY[0]
          hiddenVideoRef.current.setAttribute("data-src", asset.videoUrl)
          hiddenVideoRef.current.src = asset.videoUrl
          hiddenVideoRef.current.currentTime = 0
          hiddenVideoRef.current.play().catch(() => {})
        }

        if (nowMs - lastDrawMs >= 32) {
          lastDrawMs = nowMs
          renderFrameToCanvas(activeScene, activeIdx, sceneElapsed, elapsedSec, project)
        }

        if (elapsedSec >= totalDurationSec) {
          if (mediaRecorderRef.current && mediaRecorderRef.current.state !== "inactive") {
            mediaRecorderRef.current.stop()
          }
          stopAudioEngine()
          setIsPlaying(false)
          if (!recordToDownload) {
            setStatusBanner(`Completed ${project.serialPlate} commercial playback (${totalDurationSec}s).`)
          }
          return
        }

        rafRef.current = requestAnimationFrame(tick)
      }

      rafRef.current = requestAnimationFrame(tick)
    },
    [
      project,
      totalDurationSec,
      stopPlayback,
      startMusicBed,
      speakSceneNarration,
      renderFrameToCanvas,
      stopAudioEngine,
    ]
  )

  const handleApplyMimicGenerator = (overridePresetId?: string) => {
    stopPlayback()
    const nextProj = buildInVideoCommercialProject({
      presetId: overridePresetId || selectedPresetId,
      customYouTubeUrl: youtubeInput,
      customTopic: topicInput,
      salaryOrValueHook: salaryHookInput,
      ctaHeadline: ctaInput,
      aspectRatio: project.aspectRatio,
      theme: overridePresetId
        ? YOUTUBE_MIMIC_PRESETS.find((p) => p.id === overridePresetId)?.theme || project.theme
        : project.theme,
      musicStyle: overridePresetId
        ? YOUTUBE_MIMIC_PRESETS.find((p) => p.id === overridePresetId)?.musicStyle || project.musicStyle
        : project.musicStyle,
      voiceProfile: project.voiceProfile,
    })
    setProject(nextProj)
    setSelectedSceneIdx(0)
    setStatusBanner(
      `Generated 5-scene InVideo storyboard (${nextProj.serialPlate}) mimicking ${nextProj.sourceYouTubeTitle}.`
    )
  }

  const updateCurrentScene = (patch: Partial<CommercialScene>) => {
    setProject((prev) => ({
      ...prev,
      scenes: prev.scenes.map((sc, idx) => (idx === selectedSceneIdx ? { ...sc, ...patch } : sc)),
    }))
  }

  const handlePublishToFeed = () => {
    if (!onPublishCommercialToFeed) return
    const heroBroll =
      KLING_BROLL_LIBRARY.find((b) => b.id === project.scenes[0]?.brollId) || KLING_BROLL_LIBRARY[0]
    onPublishCommercialToFeed({
      title: `🎬 [${project.serialPlate} · InVideo Commercial] ${project.title}`,
      summary: `${project.scenes.map((s) => `${s.beatLabel}: ${s.narration}`).join("\n\n")}\n\n🚀 ${project.ctaHeadline} · ${project.ctaUrl}`,
      videoUrl: heroBroll.videoUrl,
      posterUrl: heroBroll.posterUrl,
      serialPlate: project.serialPlate,
      takeaways: project.scenes.map((s) => `${s.beatLabel} (${s.durationSec}s) — ${s.headline} · ${s.lowerThirdTitle}`),
      tags: ["InVideoCommercial", "ConnectLnFactory", project.serialPlate.replace(/[^a-zA-Z0-9]/g, "")],
    })
    setPublishedToast(true)
    setTimeout(() => setPublishedToast(false), 4000)
  }

  return (
    <div
      data-testid="connectln-commercial-factory"
      className="w-full rounded-2xl border border-amber-500/30 bg-[#080D18] text-white shadow-2xl overflow-hidden"
    >
      {/* Hidden Kling B-Roll Video Element & Studio Human Voiceover Audio */}
      <video
        ref={hiddenVideoRef}
        muted
        loop
        playsInline
        crossOrigin="anonymous"
        preload="auto"
        className="hidden"
      />
      <audio ref={voiceAudioRef} preload="auto" className="hidden" />

      {/* Top Studio Header */}
      <div className="flex flex-wrap items-center justify-between gap-2 border-b border-white/10 bg-gradient-to-r from-[#0E172A] via-[#131D35] to-[#1A1328] px-4 py-3">
        <div className="flex items-center gap-2.5 min-w-0">
          {!compactPreview && onReturnHome && (
            <button
              type="button"
              onClick={onReturnHome}
              className="inline-flex items-center gap-1 rounded-full border border-white/15 bg-white/5 hover:bg-white/10 px-2.5 py-1 text-[11px] font-bold text-slate-200 transition cursor-pointer"
            >
              <ArrowLeft className="h-3.5 w-3.5" />
              <span>Home Feed</span>
            </button>
          )}
          <span className="inline-flex items-center gap-1.5 rounded-full bg-gradient-to-r from-amber-500/20 to-orange-500/20 border border-amber-400/40 px-2.5 py-0.5 text-[10px] font-black uppercase tracking-wider text-amber-300 shrink-0">
            <Clapperboard className="h-3 w-3" />
            <span>InVideo Commercial Factory</span>
          </span>
          <span className="text-xs sm:text-sm font-extrabold text-white truncate">
            YouTube-Mimic AI Commercial Studio · 12 Kling 4.0 B-Roll Clips
          </span>
        </div>

        <div className="flex items-center gap-1.5 shrink-0">
          <button
            type="button"
            data-testid="commercial-mode-reel-btn"
            onClick={() => {
              stopPlayback()
              setActiveMode("reel")
            }}
            className={`rounded-full px-3 py-1 text-[11px] font-extrabold transition cursor-pointer ${
              activeMode === "reel"
                ? "bg-amber-500 text-slate-950 shadow"
                : "bg-white/5 text-slate-300 hover:bg-white/10"
            }`}
          >
            📺 Ready Commercials (3)
          </button>
          <button
            type="button"
            data-testid="commercial-mode-builder-btn"
            onClick={() => setActiveMode("builder")}
            className={`rounded-full px-3 py-1 text-[11px] font-extrabold transition cursor-pointer ${
              activeMode === "builder"
                ? "bg-sky-500 text-slate-950 shadow"
                : "bg-white/5 text-slate-300 hover:bg-white/10"
            }`}
          >
            🎬 Build & Export Commercial
          </button>
          <button
            type="button"
            data-testid="commercial-noctis-helper-toggle"
            onClick={() => setShowNoctisHelper((prev) => !prev)}
            className={`inline-flex items-center gap-1 rounded-full px-3 py-1 text-[11px] font-extrabold border transition cursor-pointer ${
              showNoctisHelper
                ? "border-sky-400 bg-sky-500/25 text-sky-100"
                : "border-sky-400/35 bg-sky-500/10 text-sky-200 hover:bg-sky-500/20"
            }`}
          >
            <Bot className="h-3.5 w-3.5" />
            <span>Noctis Helper</span>
          </button>
          {compactPreview && onExpandFullScreen && (
            <button
              type="button"
              data-testid="commercial-factory-expand-btn"
              onClick={onExpandFullScreen}
              className="inline-flex items-center gap-1 rounded-full border border-sky-400/40 bg-sky-500/15 hover:bg-sky-500/25 px-2.5 py-1 text-[11px] font-extrabold text-sky-200 transition cursor-pointer"
            >
              <Maximize2 className="h-3 w-3" />
              <span className="hidden sm:inline">Full Studio</span>
            </button>
          )}
        </div>
      </div>

      {/* Optional Collapsible Noctis Commercial Script & Hook Helper (dstrike.app/noctis) */}
      {showNoctisHelper && (
        <div className="px-3 sm:px-4 pt-3">
          <NoctisVideoHelperPanel
            variant="dark"
            context={{
              surface: "commercial_factory",
              videoTitle: project.title,
              professionOrTopic: project.targetProfession,
              stepTitle: currentScene.beatLabel,
              specSummary: project.salaryOrValueHook,
            }}
            onApplyScriptSuggestion={(text) => {
              const cleaned = text.replace(/[#*_>`-]+/g, " ").replace(/\s+/g, " ").trim().slice(0, 240)
              updateCurrentScene({ narration: cleaned })
              setActiveMode("builder")
              setStatusBanner(`Applied Noctis script suggestion into Scene ${selectedSceneIdx + 1} (${currentScene.beatLabel}).`)
            }}
          />
        </div>
      )}

      {/* MODE 1: PRE-RENDERED HD INVIDEO COMMERCIAL REEL */}
      {activeMode === "reel" && (
        <div className="p-3 sm:p-4 space-y-3.5">
          <div className="relative w-full rounded-xl overflow-hidden bg-black aspect-video border border-white/10">
            <video
              ref={reelVideoRef}
              key={activeReel.videoUrl}
              data-testid={`invideo-prebuilt-player-${activeReel.id}`}
              src={activeReel.videoUrl}
              poster={activeReel.posterUrl}
              controls
              playsInline
              preload="metadata"
              onPlay={(e) => {
                if (typeof document !== "undefined") {
                  const current = e.currentTarget
                  document.querySelectorAll("video").forEach((v) => {
                    if (v !== current && !v.paused) v.pause()
                  })
                }
                if (typeof window !== "undefined" && "speechSynthesis" in window) {
                  try { window.speechSynthesis.cancel() } catch {}
                }
              }}
              className="w-full h-full object-contain bg-black block"
            />
            <span className="pointer-events-none absolute top-2.5 left-2.5 rounded-md bg-black/75 border border-amber-400/40 px-2 py-0.5 text-[10px] font-mono font-bold text-amber-300">
              {activeReel.serialPlate} · {activeReel.badge}
            </span>
          </div>

          <div className="flex flex-wrap items-start justify-between gap-2">
            <div className="min-w-0">
              <h3 className="text-sm sm:text-base font-black text-white">{activeReel.title}</h3>
              <p className="text-[11.5px] text-slate-300 mt-0.5">{activeReel.subtitle}</p>
              <p className="text-[10.5px] font-mono text-sky-300 mt-1 flex items-center gap-1.5">
                <Tv className="h-3.5 w-3.5 text-red-400 shrink-0" />
                <span>{activeReel.mimickedYouTubeRef}</span>
              </p>
            </div>
            <div className="flex items-center gap-2 shrink-0">
              <a
                href={activeReel.videoUrl}
                download={`${activeReel.serialPlate.toLowerCase()}-${activeReel.id}.mp4`}
                onClick={() => {
                  setDownloadedReelId(activeReel.id)
                  setTimeout(() => setDownloadedReelId(null), 3000)
                }}
                className="inline-flex items-center gap-1.5 rounded-full bg-emerald-600 hover:bg-emerald-500 px-3 py-1.5 text-[11px] font-extrabold text-white transition"
              >
                {downloadedReelId === activeReel.id ? (
                  <>
                    <CheckCircle2 className="h-3.5 w-3.5" />
                    <span>Saved MP4</span>
                  </>
                ) : (
                  <>
                    <Download className="h-3.5 w-3.5" />
                    <span>Download HD MP4</span>
                  </>
                )}
              </a>
              <button
                type="button"
                onClick={() => setActiveMode("builder")}
                className="inline-flex items-center gap-1.5 rounded-full bg-sky-500 hover:bg-sky-400 px-3 py-1.5 text-[11px] font-extrabold text-slate-950 transition cursor-pointer"
              >
                <Wand2 className="h-3.5 w-3.5" />
                <span>Clone & Customize</span>
              </button>
            </div>
          </div>

          {/* Commercial Shot-by-Shot Breakdown */}
          <div className="rounded-xl border border-white/10 bg-[#0C1425] p-3 space-y-1.5">
            <div className="flex items-center justify-between gap-2">
              <span className="text-[10.5px] font-black uppercase tracking-wider text-amber-300 flex items-center gap-1.5">
                <Layers className="h-3.5 w-3.5" />
                <span>Commercial Blueprint Breakdown (InVideo Format)</span>
              </span>
              <span className="text-[10px] font-mono text-slate-400">{activeReel.durationLabel}</span>
            </div>
            <ul className="space-y-1">
              {activeReel.commercialBreakdown.map((item, idx) => (
                <li key={idx} className="text-[11.5px] leading-snug text-slate-200 flex items-start gap-2">
                  <span className="text-sky-400 font-black mt-0.5">•</span>
                  <span>{item}</span>
                </li>
              ))}
            </ul>
          </div>

          {/* Commercial Switcher Cards */}
          <div className="grid grid-cols-1 sm:grid-cols-3 gap-2.5">
            {PREBUILT_INVIDEO_COMMERCIALS.map((spot) => {
              const selected = spot.id === activeReel.id
              return (
                <button
                  key={spot.id}
                  type="button"
                  data-testid={`invideo-spot-card-${spot.id}`}
                  onClick={() => {
                    setActiveReelId(spot.id)
                    setTimeout(() => {
                      if (reelVideoRef.current) {
                        reelVideoRef.current.load()
                        reelVideoRef.current.play().catch(() => {})
                      }
                    }, 60)
                  }}
                  className={`group text-left rounded-xl border overflow-hidden transition cursor-pointer ${
                    selected
                      ? "border-amber-400 bg-[#142038] shadow-[0_0_20px_rgba(245,158,11,0.18)]"
                      : "border-white/10 bg-[#0D1527] hover:border-amber-400/50"
                  }`}
                >
                  <div className="relative aspect-video bg-black overflow-hidden">
                    <img
                      src={spot.posterUrl}
                      alt={spot.title}
                      className="w-full h-full object-cover group-hover:scale-105 transition-transform duration-300"
                    />
                    <div className="absolute inset-0 bg-black/35 flex items-center justify-center">
                      <span className="h-8 w-8 rounded-full bg-black/75 border border-white/40 flex items-center justify-center">
                        <Play className="h-3.5 w-3.5 fill-white text-white ml-0.5" />
                      </span>
                    </div>
                    <span className="absolute top-1.5 left-1.5 rounded bg-black/80 px-1.5 py-0.5 text-[9px] font-mono font-bold text-amber-300">
                      {spot.serialPlate}
                    </span>
                    <span className="absolute bottom-1.5 right-1.5 rounded bg-black/80 px-1.5 py-0.5 text-[9px] font-mono text-sky-300">
                      {spot.durationLabel}
                    </span>
                  </div>
                  <div className="p-2.5">
                    <p className="text-[11.5px] font-extrabold text-white line-clamp-1">{spot.title}</p>
                    <p className="text-[10px] text-slate-400 line-clamp-1 mt-0.5">
                      {spot.professionsFeatured.join(" · ")}
                    </p>
                  </div>
                </button>
              )
            })}
          </div>
        </div>
      )}

      {/* MODE 2: INTERACTIVE INVIDEO-STYLE COMMERCIAL BUILDER & EXPORTER */}
      {activeMode === "builder" && (
        <div className="p-3 sm:p-4 space-y-4">
          {/* Step 1: Mimic Any ConnectLn YouTube Video or Custom Prompt */}
          <div className="rounded-xl border border-white/10 bg-[#0C1426] p-3 space-y-3">
            <div className="flex flex-wrap items-center justify-between gap-2">
              <div className="flex items-center gap-2 text-xs font-black text-amber-300 uppercase tracking-wider">
                <Tv className="h-4 w-4 text-red-400" />
                <span>Step 1 · Mimic ConnectLn YouTube Blueprint</span>
              </div>
              <span className="text-[10.5px] font-mono text-slate-400">
                Clones Hook → Gap → Field Proof → Standards → CTA
              </span>
            </div>

            {/* Preset YouTube Chips */}
            <div className="flex flex-wrap gap-1.5">
              {YOUTUBE_MIMIC_PRESETS.map((preset) => {
                const active = preset.id === selectedPresetId
                return (
                  <button
                    key={preset.id}
                    type="button"
                    onClick={() => {
                      setSelectedPresetId(preset.id)
                      handleApplyMimicGenerator(preset.id)
                    }}
                    className={`rounded-full px-2.5 py-1 text-[10.5px] font-bold border transition cursor-pointer ${
                      active
                        ? "border-amber-400 bg-amber-500/20 text-amber-200"
                        : "border-white/10 bg-white/5 text-slate-300 hover:border-sky-400/50"
                    }`}
                  >
                    {preset.serialPlate} · {preset.youtubeTitle.slice(0, 34)}
                  </button>
                )
              })}
            </div>

            {/* Custom YouTube URL + Topic + Offer Hook Inputs */}
            <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-2">
              <input
                type="text"
                value={youtubeInput}
                onChange={(e) => setYoutubeInput(e.target.value)}
                placeholder="Paste YouTube URL or ID (optional)"
                className="rounded-lg border border-white/15 bg-[#070C17] px-3 py-2 text-xs text-white placeholder:text-slate-500 focus:border-sky-400 focus:outline-none"
              />
              <input
                type="text"
                value={topicInput}
                onChange={(e) => setTopicInput(e.target.value)}
                placeholder="Target Profession / Product (e.g. Solar Techs)"
                className="rounded-lg border border-white/15 bg-[#070C17] px-3 py-2 text-xs text-white placeholder:text-slate-500 focus:border-sky-400 focus:outline-none"
              />
              <input
                type="text"
                value={salaryHookInput}
                onChange={(e) => setSalaryHookInput(e.target.value)}
                placeholder="Value / Pay Hook (e.g. $115K+ Verified Roles)"
                className="rounded-lg border border-white/15 bg-[#070C17] px-3 py-2 text-xs text-white placeholder:text-slate-500 focus:border-sky-400 focus:outline-none"
              />
              <button
                type="button"
                data-testid="commercial-generate-script-btn"
                onClick={() => handleApplyMimicGenerator()}
                className="inline-flex items-center justify-center gap-1.5 rounded-lg bg-gradient-to-r from-amber-500 to-orange-500 hover:from-amber-400 hover:to-orange-400 px-3 py-2 text-xs font-black text-slate-950 transition cursor-pointer"
              >
                <Sparkles className="h-3.5 w-3.5" />
                <span>Generate 5-Scene Spot</span>
              </button>
            </div>
          </div>

          {/* Step 2: Live Canvas Broadcast Monitor + Production Controls */}
          <div className="grid grid-cols-1 lg:grid-cols-12 gap-4">
            {/* Live Canvas Preview */}
            <div className="lg:col-span-7 space-y-2.5">
              <div className="relative rounded-xl border border-white/15 bg-black overflow-hidden flex items-center justify-center min-h-[240px]">
                <canvas
                  ref={canvasRef}
                  data-testid="commercial-factory-canvas"
                  className={`block max-w-full max-h-[420px] ${
                    project.aspectRatio === "9:16"
                      ? "h-[380px] w-auto"
                      : project.aspectRatio === "1:1"
                      ? "h-[340px] w-[340px]"
                      : "w-full h-auto aspect-video"
                  }`}
                />
                {isRecording && (
                  <span className="absolute top-3 right-3 inline-flex items-center gap-1.5 rounded-full bg-red-600 px-2.5 py-1 text-[10.5px] font-black text-white animate-pulse">
                    <span className="h-2 w-2 rounded-full bg-white" />
                    <span>REC · {playheadSec.toFixed(1)}s / {totalDurationSec}s</span>
                  </span>
                )}
              </div>

              {/* Transport & Export Bar */}
              <div className="flex flex-wrap items-center justify-between gap-2 rounded-xl border border-white/10 bg-[#0C1426] p-2.5">
                <div className="flex flex-wrap items-center gap-2">
                  {!isPlaying ? (
                    <button
                      type="button"
                      data-testid="commercial-play-preview-btn"
                      onClick={() => startPlaybackOrExport(false)}
                      className="inline-flex items-center gap-1.5 rounded-full bg-sky-500 hover:bg-sky-400 px-3.5 py-1.5 text-xs font-black text-slate-950 transition cursor-pointer"
                    >
                      <Play className="h-3.5 w-3.5 fill-slate-950" />
                      <span>Preview Spot ({totalDurationSec}s)</span>
                    </button>
                  ) : (
                    <button
                      type="button"
                      onClick={stopPlayback}
                      className="inline-flex items-center gap-1.5 rounded-full bg-rose-600 hover:bg-rose-500 px-3.5 py-1.5 text-xs font-black text-white transition cursor-pointer"
                    >
                      <Square className="h-3 w-3 fill-white" />
                      <span>Stop ({playheadSec.toFixed(1)}s)</span>
                    </button>
                  )}

                  <button
                    type="button"
                    data-testid="commercial-export-video-btn"
                    disabled={isRecording}
                    onClick={() => startPlaybackOrExport(true)}
                    className="inline-flex items-center gap-1.5 rounded-full bg-emerald-600 hover:bg-emerald-500 disabled:opacity-60 px-3.5 py-1.5 text-xs font-black text-white transition cursor-pointer"
                  >
                    {isRecording ? (
                      <>
                        <Loader2 className="h-3.5 w-3.5 animate-spin" />
                        <span>Rendering Video...</span>
                      </>
                    ) : (
                      <>
                        <Download className="h-3.5 w-3.5" />
                        <span>Export Video (.webm)</span>
                      </>
                    )}
                  </button>

                  {onPublishCommercialToFeed && (
                    <button
                      type="button"
                      data-testid="commercial-publish-feed-btn"
                      onClick={handlePublishToFeed}
                      className="inline-flex items-center gap-1.5 rounded-full border border-amber-400/50 bg-amber-500/15 hover:bg-amber-500/25 px-3 py-1.5 text-xs font-extrabold text-amber-200 transition cursor-pointer"
                    >
                      {publishedToast ? (
                        <>
                          <CheckCircle2 className="h-3.5 w-3.5 text-emerald-400" />
                          <span>Published to Feed!</span>
                        </>
                      ) : (
                        <>
                          <Send className="h-3.5 w-3.5" />
                          <span>Publish to Feed</span>
                        </>
                      )}
                    </button>
                  )}
                </div>

                <div className="flex items-center gap-1.5">
                  <button
                    type="button"
                    onClick={() => setVoiceEnabled((v) => !v)}
                    className={`inline-flex items-center gap-1 rounded-full px-2.5 py-1 text-[10.5px] font-bold border cursor-pointer ${
                      voiceEnabled
                        ? "border-sky-400/50 bg-sky-500/15 text-sky-200"
                        : "border-white/10 bg-white/5 text-slate-400"
                    }`}
                  >
                    {voiceEnabled ? <Volume2 className="h-3 w-3" /> : <VolumeX className="h-3 w-3" />}
                    <span>Voice</span>
                  </button>
                  <button
                    type="button"
                    onClick={() => setMusicEnabled((m) => !m)}
                    className={`inline-flex items-center gap-1 rounded-full px-2.5 py-1 text-[10.5px] font-bold border cursor-pointer ${
                      musicEnabled
                        ? "border-amber-400/50 bg-amber-500/15 text-amber-200"
                        : "border-white/10 bg-white/5 text-slate-400"
                    }`}
                  >
                    <Music className="h-3 w-3" />
                    <span>Score</span>
                  </button>
                </div>
              </div>

              {statusBanner && (
                <div className="rounded-lg border border-sky-500/30 bg-sky-950/40 px-3 py-2 text-[11px] font-medium text-sky-200">
                  {statusBanner}
                </div>
              )}
            </div>

            {/* Right Production Inspector: Format, Theme, Score + Active Scene Editor */}
            <div className="lg:col-span-5 space-y-3">
              {/* Format & Style Bar */}
              <div className="rounded-xl border border-white/10 bg-[#0C1426] p-3 space-y-2.5">
                <div className="flex items-center gap-1.5 text-[11px] font-black uppercase tracking-wider text-sky-300">
                  <Sliders className="h-3.5 w-3.5" />
                  <span>Broadcast Format & Theme</span>
                </div>
                <div className="grid grid-cols-3 gap-1.5">
                  {(["16:9", "9:16", "1:1"] as CommercialAspectRatio[]).map((r) => (
                    <button
                      key={r}
                      type="button"
                      onClick={() => setProject((p) => ({ ...p, aspectRatio: r }))}
                      className={`rounded-lg py-1.5 text-[11px] font-extrabold border transition cursor-pointer ${
                        project.aspectRatio === r
                          ? "border-sky-400 bg-sky-500/20 text-white"
                          : "border-white/10 bg-[#070C17] text-slate-400 hover:text-white"
                      }`}
                    >
                      {r === "16:9" ? "16:9 YouTube" : r === "9:16" ? "9:16 Shorts" : "1:1 Square"}
                    </button>
                  ))}
                </div>
                <div className="grid grid-cols-2 gap-2">
                  <select
                    value={project.theme}
                    onChange={(e) =>
                      setProject((p) => ({ ...p, theme: e.target.value as CommercialThemeId }))
                    }
                    className="rounded-lg border border-white/15 bg-[#070C17] px-2.5 py-1.5 text-[11px] font-semibold text-white"
                  >
                    {(Object.keys(COMMERCIAL_THEMES) as CommercialThemeId[]).map((tid) => (
                      <option key={tid} value={tid}>
                        {COMMERCIAL_THEMES[tid].label}
                      </option>
                    ))}
                  </select>
                  <select
                    value={project.musicStyle}
                    onChange={(e) =>
                      setProject((p) => ({ ...p, musicStyle: e.target.value as CommercialMusicStyle }))
                    }
                    className="rounded-lg border border-white/15 bg-[#070C17] px-2.5 py-1.5 text-[11px] font-semibold text-white"
                  >
                    <option value="upbeat_corporate">🎵 Upbeat Corporate</option>
                    <option value="epic_documentary">🎻 Epic Documentary</option>
                    <option value="modern_tech_pulse">⚡ Modern Tech Pulse</option>
                    <option value="warm_acoustic">🎸 Warm Acoustic</option>
                  </select>
                </div>
              </div>

              {/* 5-Scene Storyboard Selector & Editor */}
              <div className="rounded-xl border border-white/10 bg-[#0C1426] p-3 space-y-2.5">
                <div className="flex items-center justify-between gap-2">
                  <span className="text-[11px] font-black uppercase tracking-wider text-amber-300 flex items-center gap-1.5">
                    <Film className="h-3.5 w-3.5" />
                    <span>5-Scene Storyboard</span>
                  </span>
                  <span className="text-[10px] font-mono text-slate-400">
                    Scene {selectedSceneIdx + 1} of {project.scenes.length}
                  </span>
                </div>

                <div className="grid grid-cols-5 gap-1">
                  {project.scenes.map((sc, idx) => (
                    <button
                      key={sc.id}
                      type="button"
                      onClick={() => setSelectedSceneIdx(idx)}
                      className={`rounded-lg px-1.5 py-1.5 text-center border transition cursor-pointer ${
                        idx === selectedSceneIdx
                          ? "border-amber-400 bg-amber-500/20 text-amber-200"
                          : "border-white/10 bg-[#070C17] text-slate-400 hover:text-white"
                      }`}
                    >
                      <div className="text-[10px] font-black">0{idx + 1}</div>
                      <div className="text-[9px] font-mono">{sc.durationSec}s</div>
                    </button>
                  ))}
                </div>

                {/* Active Scene Controls */}
                <div className="space-y-2 pt-1">
                  <div>
                    <label className="text-[10px] font-bold uppercase text-slate-400">
                      Kling 4.0 Live Video B-Roll Clip
                    </label>
                    <select
                      value={currentScene.brollId}
                      onChange={(e) => updateCurrentScene({ brollId: e.target.value })}
                      className="mt-0.5 w-full rounded-lg border border-white/15 bg-[#070C17] px-2.5 py-1.5 text-[11.5px] font-semibold text-white"
                    >
                      {KLING_BROLL_LIBRARY.map((asset) => (
                        <option key={asset.id} value={asset.id}>
                          🎥 {asset.label}
                        </option>
                      ))}
                    </select>
                  </div>

                  <div>
                    <label className="text-[10px] font-bold uppercase text-slate-400">
                      On-Screen Impact Headline
                    </label>
                    <input
                      type="text"
                      value={currentScene.headline}
                      onChange={(e) => updateCurrentScene({ headline: e.target.value })}
                      className="mt-0.5 w-full rounded-lg border border-white/15 bg-[#070C17] px-2.5 py-1.5 text-xs text-white"
                    />
                  </div>

                  <div>
                    <label className="text-[10px] font-bold uppercase text-slate-400">
                      Voiceover & Kinetic Subtitle Script
                    </label>
                    <textarea
                      rows={2}
                      value={currentScene.narration}
                      onChange={(e) => updateCurrentScene({ narration: e.target.value })}
                      className="mt-0.5 w-full rounded-lg border border-white/15 bg-[#070C17] px-2.5 py-1.5 text-xs text-white resize-none"
                    />
                  </div>

                  <div className="grid grid-cols-3 gap-2">
                    <div className="col-span-2">
                      <label className="text-[10px] font-bold uppercase text-slate-400">
                        Lower-Third Proof Plate
                      </label>
                      <input
                        type="text"
                        value={currentScene.lowerThirdTitle}
                        onChange={(e) => updateCurrentScene({ lowerThirdTitle: e.target.value })}
                        className="mt-0.5 w-full rounded-lg border border-white/15 bg-[#070C17] px-2.5 py-1.5 text-[11px] text-white"
                      />
                    </div>
                    <div>
                      <label className="text-[10px] font-bold uppercase text-slate-400">
                        Duration (s)
                      </label>
                      <input
                        type="number"
                        min={3}
                        max={8}
                        value={currentScene.durationSec}
                        onChange={(e) =>
                          updateCurrentScene({
                            durationSec: Math.min(8, Math.max(3, Number(e.target.value) || 5)),
                          })
                        }
                        className="mt-0.5 w-full rounded-lg border border-white/15 bg-[#070C17] px-2.5 py-1.5 text-[11px] text-white"
                      />
                    </div>
                  </div>
                </div>
              </div>
            </div>
          </div>
        </div>
      )}
    </div>
  )
}
