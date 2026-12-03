"use client"

import React, { useCallback, useEffect, useMemo, useRef, useState } from "react"
import {
  Play,
  Pause,
  SkipBack,
  SkipForward,
  Volume2,
  VolumeX,
  CheckCircle2,
  Clock,
  GraduationCap,
  ShieldCheck,
  Wrench,
  BookOpen,
  Award,
  Download,
  Loader2,
  Sparkles,
  ChevronRight,
  LayoutGrid,
  Check,
  Bot,
} from "lucide-react"
import { NoctisVideoHelperPanel } from "@/components/connectln/NoctisVideoHelperPanel"
import {
  MASTERCLASS_CATEGORY_GROUPS,
  PROFESSION_MASTERCLASS_COURSES,
  pickDefaultMasterclassForUser,
  type MasterclassModule,
  type MasterclassTeachingStep,
  type ProfessionMasterclassCourse,
} from "@/lib/connectln-masterclass-courses"

interface ConnectLnMasterclassVideoAcademyProps {
  userProfessionId?: string
  userEnclaveId?: string
  userHeadline?: string
  compactShelf?: boolean
  initialCourseId?: string | null
  onOpenFullMasterclass?: (courseId: string) => void
  onClaimCertificate?: (certTitle: string) => void
}

const STORAGE_KEY = "connectln_masterclass_completed_modules_v1"

function formatClock(totalSeconds: number): string {
  const s = Math.max(0, Math.floor(totalSeconds))
  const m = Math.floor(s / 60)
  const rem = s % 60
  return `${String(m).padStart(2, "0")}:${String(rem).padStart(2, "0")}`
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

function wrapText(
  ctx: CanvasRenderingContext2D,
  text: string,
  maxWidth: number,
  maxLines = 3
): string[] {
  const words = text.trim().split(/\s+/).filter(Boolean)
  const lines: string[] = []
  let line = ""
  for (const w of words) {
    const test = line ? `${line} ${w}` : w
    if (ctx.measureText(test).width <= maxWidth) {
      line = test
    } else {
      if (line) lines.push(line)
      line = w
      if (lines.length >= maxLines - 1) break
    }
  }
  if (line) lines.push(line)
  return lines.slice(0, maxLines)
}

export function ConnectLnMasterclassVideoAcademy({
  userProfessionId,
  userEnclaveId,
  userHeadline,
  compactShelf = false,
  initialCourseId = null,
  onOpenFullMasterclass,
  onClaimCertificate,
}: ConnectLnMasterclassVideoAcademyProps) {
  const [selectedCategory, setSelectedCategory] =
    useState<(typeof MASTERCLASS_CATEGORY_GROUPS)[number]>("All")
  const [activeCourseId, setActiveCourseId] = useState<string>(() => {
    if (initialCourseId && PROFESSION_MASTERCLASS_COURSES.some((c) => c.id === initialCourseId)) {
      return initialCourseId
    }
    return pickDefaultMasterclassForUser(userProfessionId, userEnclaveId, userHeadline).id
  })
  const [playerMode, setPlayerMode] = useState<"masterclass" | "doc_mp4">("masterclass")
  const [workspaceTab, setWorkspaceTab] = useState<"steps" | "practice" | "quiz" | "noctis" | "catalog">("steps")
  const [activeModuleIdx, setActiveModuleIdx] = useState(0)
  const [activeStepIdx, setActiveStepIdx] = useState(0)
  const [stepElapsedSec, setStepElapsedSec] = useState(0)

  const [isPlaying, setIsPlaying] = useState(false)
  const [playbackSpeed, setPlaybackSpeed] = useState<number>(1)
  const [voiceEnabled, setVoiceEnabled] = useState(true)
  const [isRecordingModule, setIsRecordingModule] = useState(false)
  const [exportStatus, setExportStatus] = useState<string | null>(null)

  const [completedModuleIds, setCompletedModuleIds] = useState<string[]>([])
  const [selectedQuizChoice, setSelectedQuizChoice] = useState<number | null>(null)
  const [quizSubmitted, setQuizSubmitted] = useState(false)

  const canvasRef = useRef<HTMLCanvasElement | null>(null)
  const brollVideoRef = useRef<HTMLVideoElement | null>(null)
  const humanAudioRef = useRef<HTMLAudioElement | null>(null)
  const audioBlobCacheRef = useRef<Map<string, string>>(new Map())
  const inFlightVoiceFetchRef = useRef<Map<string, Promise<string>>>(new Map())
  const speechTokenRef = useRef<number>(0)
  const audioWaitingRef = useRef<boolean>(false)
  const rafRef = useRef<number | null>(null)
  const lastFrameMsRef = useRef<number>(0)
  const lastDrawMsRef = useRef<number>(0)
  const stepElapsedRef = useRef<number>(0)
  const mediaRecorderRef = useRef<MediaRecorder | null>(null)
  const recordedChunksRef = useRef<Blob[]>([])
  const spokenKeyRef = useRef<string>("")

  useEffect(() => {
    if (initialCourseId && PROFESSION_MASTERCLASS_COURSES.some((c) => c.id === initialCourseId)) {
      setActiveCourseId(initialCourseId)
      setActiveModuleIdx(0)
      setActiveStepIdx(0)
      setStepElapsedSec(0)
    }
  }, [initialCourseId])

  useEffect(() => {
    if (typeof window === "undefined") return
    try {
      const raw = localStorage.getItem(STORAGE_KEY)
      if (raw) {
        const parsed = JSON.parse(raw)
        if (Array.isArray(parsed)) setCompletedModuleIds(parsed)
      }
    } catch {
      // ignore
    }
  }, [])

  const saveCompletedModules = useCallback((next: string[]) => {
    setCompletedModuleIds(next)
    if (typeof window !== "undefined") {
      try {
        localStorage.setItem(STORAGE_KEY, JSON.stringify(next))
      } catch {
        // ignore
      }
    }
  }, [])

  const activeCourse: ProfessionMasterclassCourse = useMemo(
    () =>
      PROFESSION_MASTERCLASS_COURSES.find((c) => c.id === activeCourseId) ||
      PROFESSION_MASTERCLASS_COURSES[0],
    [activeCourseId]
  )

  const activeModule: MasterclassModule =
    activeCourse.modules[activeModuleIdx] || activeCourse.modules[0]
  const activeStep: MasterclassTeachingStep =
    activeModule.steps[activeStepIdx] || activeModule.steps[0]

  const { baseCourseElapsedSec, courseTotalSec } = useMemo(() => {
    let total = 0
    let baseElapsed = 0
    activeCourse.modules.forEach((m, mi) => {
      m.steps.forEach((st, si) => {
        total += st.durationSec
        if (mi < activeModuleIdx) baseElapsed += st.durationSec
        else if (mi === activeModuleIdx && si < activeStepIdx) baseElapsed += st.durationSec
      })
    })
    return { baseCourseElapsedSec: baseElapsed, courseTotalSec: Math.max(1, total) }
  }, [activeCourse, activeModuleIdx, activeStepIdx])

  const courseElapsedSec = baseCourseElapsedSec + Math.min(activeStep.durationSec, stepElapsedSec)

  const filteredCourses = useMemo(() => {
    if (selectedCategory === "All") return PROFESSION_MASTERCLASS_COURSES
    return PROFESSION_MASTERCLASS_COURSES.filter((c) => c.categoryGroup === selectedCategory)
  }, [selectedCategory])

  const silenceOtherPageMedia = useCallback(() => {
    if (typeof document !== "undefined") {
      document.querySelectorAll("video").forEach((v) => {
        if (v !== brollVideoRef.current && !v.paused) v.pause()
      })
      document.querySelectorAll("audio").forEach((a) => {
        if (a !== humanAudioRef.current && !a.paused) a.pause()
      })
    }
    if (typeof window !== "undefined" && "speechSynthesis" in window) {
      try {
        window.speechSynthesis.cancel()
      } catch {
        // ignore
      }
    }
  }, [])

  const buildStepVoiceChunks = useCallback((step: MasterclassTeachingStep): string[] => {
    const fullText = `Step ${step.stepNumber}. ${step.title}. ${step.lectureScript} Key standard: ${step.specLabel}, ${step.specValue}. Safety check: ${step.safetyRule}.`
      .replace(/\s+/g, " ")
      .trim()
      .slice(0, 880)

    const rawSentences = fullText
      .split(/(?<=[.!?])\s+/)
      .map((s) => s.trim())
      .filter(Boolean)

    const chunks: string[] = []
    let buf = ""
    // Keep Chunk 0 extra short (<= 165 chars) so first audio starts in < 400ms!
    for (const s of rawSentences) {
      const limit = chunks.length === 0 ? 165 : 220
      if (!buf) {
        if (s.length <= limit) {
          buf = s
        } else {
          // Split long single sentence on clause punctuation or word boundary
          const words = s.split(" ")
          let part = ""
          for (const w of words) {
            if ((part ? `${part} ${w}` : w).length <= limit) {
              part = part ? `${part} ${w}` : w
            } else {
              if (part) chunks.push(part)
              part = w
            }
          }
          if (part) buf = part
        }
      } else if (`${buf} ${s}`.length <= limit) {
        buf = `${buf} ${s}`
      } else {
        chunks.push(buf)
        buf = s.length <= 220 ? s : s.slice(0, 220)
      }
    }
    if (buf) chunks.push(buf)
    return chunks.length > 0 ? chunks : [fullText.slice(0, 165)]
  }, [])

  const buildChunkVoiceUrl = useCallback((chunkText: string, instructorName: string) => {
    return `/api/connectin/tts?text=${encodeURIComponent(chunkText)}&lang=en&speaker=${encodeURIComponent(instructorName)}`
  }, [])

  const fetchVoiceChunkObjUrl = useCallback(
    async (chunkText: string, instructorName: string): Promise<string> => {
      const url = buildChunkVoiceUrl(chunkText, instructorName)
      const cached = audioBlobCacheRef.current.get(url)
      if (cached) return cached
      const existing = inFlightVoiceFetchRef.current.get(url)
      if (existing) return existing

      const promise = (async () => {
        try {
          const res = await fetch(url)
          if (res.ok) {
            const blob = await res.blob()
            if (blob.size > 400) {
              const objUrl = URL.createObjectURL(blob)
              audioBlobCacheRef.current.set(url, objUrl)
              return objUrl
            }
          }
        } catch {
          // fallback to direct streaming URL
        } finally {
          inFlightVoiceFetchRef.current.delete(url)
        }
        return url
      })()

      inFlightVoiceFetchRef.current.set(url, promise)
      return promise
    },
    [buildChunkVoiceUrl]
  )

  const prefetchHumanVoiceBlob = useCallback(
    async (step: MasterclassTeachingStep, instructorName: string): Promise<string> => {
      const chunks = buildStepVoiceChunks(step)
      // Always pre-warm Chunk 0 first (instant Play), then Chunk 1 right behind it
      const firstUrl = await fetchVoiceChunkObjUrl(chunks[0], instructorName)
      if (chunks[1]) {
        fetchVoiceChunkObjUrl(chunks[1], instructorName).catch(() => {})
      }
      return firstUrl
    },
    [buildStepVoiceChunks, fetchVoiceChunkObjUrl]
  )

  const speakSingleInstructorStep = useCallback(
    (
      step: MasterclassTeachingStep,
      instructorName: string,
      nextStep?: MasterclassTeachingStep | null
    ) => {
      if (!voiceEnabled || typeof window === "undefined") return
      if ("speechSynthesis" in window) {
        try {
          window.speechSynthesis.cancel()
        } catch {}
      }
      const audioEl = humanAudioRef.current
      if (!audioEl) return

      const token = ++speechTokenRef.current
      const chunks = buildStepVoiceChunks(step)
      audioEl.onended = null
      try {
        audioEl.pause()
      } catch {}

      const playChunkIndex = async (idx: number) => {
        if (token !== speechTokenRef.current || idx >= chunks.length) {
          audioWaitingRef.current = false
          return
        }
        const chunkText = chunks[idx]
        const directUrl = buildChunkVoiceUrl(chunkText, instructorName)
        const cached = audioBlobCacheRef.current.get(directUrl)

        // Pre-warm next chunk(s) in parallel so transitions have 0ms gap
        if (chunks[idx + 1]) {
          fetchVoiceChunkObjUrl(chunks[idx + 1], instructorName).catch(() => {})
        }
        if (idx === chunks.length - 1 && nextStep) {
          prefetchHumanVoiceBlob(nextStep, instructorName).catch(() => {})
        }

        if (idx === 0 && !cached) {
          audioWaitingRef.current = true
          // Never hold video timer longer than 1.2s even on slow mobile networks
          window.setTimeout(() => {
            if (token === speechTokenRef.current) audioWaitingRef.current = false
          }, 1200)
        }

        const srcToPlay = cached || (await fetchVoiceChunkObjUrl(chunkText, instructorName))
        if (token !== speechTokenRef.current) {
          audioWaitingRef.current = false
          return
        }

        try {
          audioEl.onended = () => {
            if (token === speechTokenRef.current) {
              playChunkIndex(idx + 1).catch(() => {})
            }
          }
          audioEl.onplaying = () => {
            if (token === speechTokenRef.current) audioWaitingRef.current = false
          }
          audioEl.onerror = () => {
            if (token === speechTokenRef.current) {
              audioWaitingRef.current = false
              playChunkIndex(idx + 1).catch(() => {})
            }
          }
          audioEl.src = srcToPlay
          audioEl.playbackRate = Math.min(1.5, Math.max(0.75, playbackSpeed))
          audioEl.volume = 1.0
          audioEl.currentTime = 0
          await audioEl.play()
          audioWaitingRef.current = false
        } catch {
          audioWaitingRef.current = false
        }
      }

      playChunkIndex(0).catch(() => {
        audioWaitingRef.current = false
      })
    },
    [
      voiceEnabled,
      playbackSpeed,
      buildStepVoiceChunks,
      buildChunkVoiceUrl,
      fetchVoiceChunkObjUrl,
      prefetchHumanVoiceBlob,
    ]
  )

  // Clean, cinematic, ZERO-COLLISION 16:9 canvas frame renderer
  const drawFrame = useCallback(
    (
      course: ProfessionMasterclassCourse,
      mod: MasterclassModule,
      step: MasterclassTeachingStep,
      elapsedInStep: number,
      overallElapsed: number,
      overallTotal: number
    ) => {
      const canvas = canvasRef.current
      if (!canvas) return
      const ctx = canvas.getContext("2d")
      if (!ctx) return

      const W = 960
      const H = 540
      if (canvas.width !== W || canvas.height !== H) {
        canvas.width = W
        canvas.height = H
      }

      const accent = course.accentColor || "#0A66C2"
      const stepProg = Math.min(1, Math.max(0, elapsedInStep / Math.max(1, step.durationSec)))
      const isSplit = step.visualMode === "blueprint_split"
      const vidW = isSplit ? Math.round(W * 0.62) : W

      ctx.fillStyle = "#090D16"
      ctx.fillRect(0, 0, W, H)

      // Live Kling 4.0 action background
      const vid = brollVideoRef.current
      if (vid && vid.readyState >= 2 && vid.videoWidth > 0 && vid.videoHeight > 0) {
        ctx.save()
        ctx.beginPath()
        ctx.rect(0, 0, vidW, H)
        ctx.clip()
        const zoom =
          step.visualMode === "precision_zoom"
            ? 1.12 + Math.sin(stepProg * Math.PI) * 0.06
            : 1.0 + stepProg * 0.04
        const srcR = vid.videoWidth / vid.videoHeight
        const dstR = vidW / H
        let dw = vidW * zoom
        let dh = H * zoom
        if (srcR > dstR) {
          dh = H * zoom
          dw = dh * srcR
        } else {
          dw = vidW * zoom
          dh = dw / srcR
        }
        ctx.drawImage(vid, (vidW - dw) / 2, (H - dh) / 2, dw, dh)
        ctx.restore()
      }

      // Soft cinema vignette (subtle, never murky)
      const botGrad = ctx.createLinearGradient(0, H - 175, 0, H)
      botGrad.addColorStop(0, "rgba(6, 10, 18, 0)")
      botGrad.addColorStop(0.65, "rgba(6, 10, 18, 0.70)")
      botGrad.addColorStop(1, "rgba(6, 10, 18, 0.94)")
      ctx.fillStyle = botGrad
      ctx.fillRect(0, H - 175, vidW, 175)

      // Minimalist Top-Left Chapter Pill (single clean badge)
      const tag = `Module ${mod.moduleNumber} · Step ${step.stepNumber}`
      ctx.font = "700 12.5px Inter, Segoe UI, sans-serif"
      const tw = ctx.measureText(tag).width + 24
      drawRoundedRect(ctx, 20, 18, tw, 30, 15)
      ctx.fillStyle = "rgba(9, 13, 22, 0.78)"
      ctx.fill()
      ctx.fillStyle = "#F8FAFC"
      ctx.fillText(tag, 32, 37)

      // Optional clean Blueprint Split right pane (only during blueprint_split steps)
      if (isSplit) {
        const px = vidW
        const pw = W - vidW
        ctx.fillStyle = "#0F172A"
        ctx.fillRect(px, 0, pw, H)
        ctx.fillStyle = accent
        ctx.fillRect(px, 0, 3, H)

        ctx.fillStyle = "#94A3B8"
        ctx.font = "700 11px Inter, Segoe UI, sans-serif"
        ctx.fillText("STEP PROCEDURE", px + 24, 42)

        ctx.fillStyle = "#FFFFFF"
        ctx.font = "800 18px Inter, Segoe UI, sans-serif"
        wrapText(ctx, step.title, pw - 44, 3).forEach((ln, i) => {
          ctx.fillText(ln, px + 24, 72 + i * 24)
        })

        // Clean Spec Card
        drawRoundedRect(ctx, px + 22, 156, pw - 44, 62, 10)
        ctx.fillStyle = "rgba(255,255,255,0.06)"
        ctx.fill()
        ctx.fillStyle = accent
        ctx.font = "800 10.5px Inter, Segoe UI, sans-serif"
        ctx.fillText(step.specLabel, px + 34, 178)
        ctx.fillStyle = "#FFFFFF"
        ctx.font = "700 13px Inter, Segoe UI, sans-serif"
        wrapText(ctx, step.specValue, pw - 68, 2).forEach((ln, i) => {
          ctx.fillText(ln, px + 34, 198 + i * 16)
        })

        // Clean 4-item Checklist
        step.checklistPoints.forEach((pt, idx) => {
          const cy = 248 + idx * 54
          const done = stepProg >= (idx + 0.3) / step.checklistPoints.length
          ctx.fillStyle = done ? "#34D399" : "#64748B"
          ctx.font = "800 14px Inter, Segoe UI, sans-serif"
          ctx.fillText(done ? "✓" : "•", px + 24, cy + 4)
          ctx.fillStyle = done ? "#F8FAFC" : "#CBD5E1"
          ctx.font = "500 12px Inter, Segoe UI, sans-serif"
          wrapText(ctx, pt, pw - 64, 2).forEach((ln, li) => {
            ctx.fillText(ln, px + 44, cy + li * 16)
          })
        })
      }

      // Clean Kinetic Subtitles (well-spaced above bottom bar, zero overlap!)
      const words = step.lectureScript.split(/\s+/).filter(Boolean)
      const activeWordIdx = Math.min(words.length - 1, Math.floor(stepProg * words.length))
      const chunkLen = isSplit ? 6 : 9
      const cStart = Math.floor(activeWordIdx / chunkLen) * chunkLen
      const chunk = words.slice(cStart, cStart + chunkLen)
      const chunkStr = chunk.join(" ")

      ctx.save()
      ctx.font = isSplit ? "700 16px Inter, Segoe UI, sans-serif" : "700 19px Inter, Segoe UI, sans-serif"
      const cw = ctx.measureText(chunkStr).width
      const barW = Math.min(vidW - 44, cw + 36)
      const barX = (vidW - barW) / 2
      const barY = H - 96
      drawRoundedRect(ctx, barX, barY, barW, 40, 10)
      ctx.fillStyle = "rgba(9, 13, 22, 0.86)"
      ctx.fill()

      let cx = (vidW - Math.min(vidW - 64, cw)) / 2
      chunk.forEach((w, i) => {
        const gIdx = cStart + i
        const ww = ctx.measureText(w).width
        const sp = ctx.measureText(w + " ").width
        if (gIdx === activeWordIdx) {
          drawRoundedRect(ctx, cx - 4, barY + 6, ww + 8, 28, 6)
          ctx.fillStyle = accent
          ctx.fill()
          ctx.fillStyle = "#090D16"
        } else {
          ctx.fillStyle = gIdx < activeWordIdx ? "#FFFFFF" : "rgba(226,232,240,0.8)"
        }
        ctx.fillText(w, cx, barY + 26)
        cx += sp
      })
      ctx.restore()

      // Single crisp bottom title line (no competing right pill!)
      ctx.fillStyle = "#E2E8F0"
      ctx.font = "700 13.5px Inter, Segoe UI, sans-serif"
      const captionLine = `${step.title}  ·  ${step.specLabel}: ${step.specValue}`
      const truncated =
        ctx.measureText(captionLine).width > vidW - 44
          ? captionLine.slice(0, 74) + "…"
          : captionLine
      ctx.fillText(truncated, 22, H - 24)

      // Sleek 4px Progress Bar
      const pct = Math.min(1, overallElapsed / Math.max(1, overallTotal))
      ctx.fillStyle = "rgba(255,255,255,0.2)"
      ctx.fillRect(0, H - 4, W, 4)
      ctx.fillStyle = accent
      ctx.fillRect(0, H - 4, W * pct, 4)
    },
    []
  )

  // Sync Kling B-roll source when in full classroom mode (pause while idle so 0% background CPU!)
  useEffect(() => {
    if (compactShelf) return
    const vid = brollVideoRef.current
    if (!vid) return
    const drawPausedOnce = () => {
      drawFrame(
        activeCourse,
        activeModule,
        activeStep,
        stepElapsedRef.current,
        baseCourseElapsedSec + stepElapsedRef.current,
        courseTotalSec
      )
    }
    const handleLoaded = () => {
      drawPausedOnce()
      if (!isPlaying) {
        try { vid.pause() } catch {}
      }
    }
    vid.addEventListener("loadeddata", handleLoaded)
    vid.addEventListener("seeked", drawPausedOnce)
    if (vid.getAttribute("data-src") !== activeCourse.brollVideoUrl) {
      vid.setAttribute("data-src", activeCourse.brollVideoUrl)
      vid.src = activeCourse.brollVideoUrl
      vid.load()
    } else {
      drawPausedOnce()
      if (!isPlaying && !vid.paused) {
        try { vid.pause() } catch {}
      }
    }
    // Pre-warm current step's studio human voice MP3 in background for instant 0ms start on Play
    prefetchHumanVoiceBlob(activeStep, activeCourse.instructorName).catch(() => {})
    return () => {
      vid.removeEventListener("loadeddata", handleLoaded)
      vid.removeEventListener("seeked", drawPausedOnce)
    }
  }, [
    compactShelf,
    isPlaying,
    playerMode,
    activeCourse,
    activeModule,
    activeStep,
    baseCourseElapsedSec,
    courseTotalSec,
    drawFrame,
    prefetchHumanVoiceBlob,
  ])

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
    speechTokenRef.current += 1
    audioWaitingRef.current = false
    if (humanAudioRef.current) {
      try {
        humanAudioRef.current.onended = null
        humanAudioRef.current.pause()
      } catch {
        // ignore
      }
    }
    if (typeof window !== "undefined" && "speechSynthesis" in window) {
      try {
        window.speechSynthesis.cancel()
      } catch {
        // ignore
      }
    }
    spokenKeyRef.current = ""
    setIsPlaying(false)
    setIsRecordingModule(false)
  }, [])

  useEffect(() => {
    return () => stopPlayback()
  }, [stopPlayback])

  // Keep studio human actor playback speed synced immediately
  useEffect(() => {
    if (humanAudioRef.current) {
      humanAudioRef.current.playbackRate = Math.min(1.5, Math.max(0.75, playbackSpeed))
    }
  }, [playbackSpeed])

  useEffect(() => {
    if (compactShelf || !isPlaying || playerMode !== "masterclass") return
    const key = `${activeCourse.id}_${activeModuleIdx}_${activeStepIdx}`
    if (spokenKeyRef.current !== key) {
      spokenKeyRef.current = key
      const nextStep =
        activeModule.steps[activeStepIdx + 1] ||
        activeCourse.modules[activeModuleIdx + 1]?.steps[0] ||
        null
      speakSingleInstructorStep(activeStep, activeCourse.instructorName, nextStep)
    }
  }, [
    compactShelf,
    isPlaying,
    playerMode,
    activeCourse,
    activeModule,
    activeModuleIdx,
    activeStepIdx,
    activeStep,
    speakSingleInstructorStep,
  ])

  // Zero-lag 30fps Canvas loop — mutates ref directly and updates React UI clock only 1x/sec!
  useEffect(() => {
    if (compactShelf || !isPlaying || playerMode !== "masterclass") return
    lastFrameMsRef.current = performance.now()
    lastDrawMsRef.current = 0
    let lastReportedSec = Math.floor(stepElapsedRef.current)
    if (brollVideoRef.current) brollVideoRef.current.play().catch(() => {})

    const tick = (nowMs: number) => {
      const rawDt = Math.min(0.25, (nowMs - lastFrameMsRef.current) / 1000) * playbackSpeed
      lastFrameMsRef.current = nowMs
      // Briefly hold step clock while first voice chunk resolves (<= 1.2s cap) so voice & captions start together
      const dt = audioWaitingRef.current ? 0 : rawDt
      const next = stepElapsedRef.current + dt

      if (next >= activeStep.durationSec) {
        stepElapsedRef.current = 0
        setStepElapsedSec(0)
        if (activeStepIdx < activeModule.steps.length - 1) {
          setActiveStepIdx((s) => s + 1)
        } else {
          if (!completedModuleIds.includes(activeModule.id)) {
            saveCompletedModules([...completedModuleIds, activeModule.id])
          }
          if (isRecordingModule) {
            stopPlayback()
            return
          }
          if (activeModuleIdx < activeCourse.modules.length - 1) {
            setActiveModuleIdx((m) => m + 1)
            setActiveStepIdx(0)
            setSelectedQuizChoice(null)
            setQuizSubmitted(false)
          } else {
            stopPlayback()
          }
        }
        return
      }

      stepElapsedRef.current = next
      const wholeSec = Math.floor(next)
      if (wholeSec !== lastReportedSec) {
        lastReportedSec = wholeSec
        setStepElapsedSec(wholeSec)
      }

      // Smooth 30fps canvas paint (32ms cadence)
      if (nowMs - lastDrawMsRef.current >= 32) {
        lastDrawMsRef.current = nowMs
        drawFrame(
          activeCourse,
          activeModule,
          activeStep,
          next,
          baseCourseElapsedSec + next,
          courseTotalSec
        )
      }
      rafRef.current = requestAnimationFrame(tick)
    }

    rafRef.current = requestAnimationFrame(tick)
    return () => {
      if (rafRef.current !== null) cancelAnimationFrame(rafRef.current)
    }
  }, [
    compactShelf,
    isPlaying,
    playerMode,
    playbackSpeed,
    activeCourse,
    activeModule,
    activeStep,
    activeModuleIdx,
    activeStepIdx,
    baseCourseElapsedSec,
    courseTotalSec,
    completedModuleIds,
    isRecordingModule,
    saveCompletedModules,
    drawFrame,
    stopPlayback,
  ])

  const handleTogglePlay = () => {
    if (isPlaying) {
      stopPlayback()
    } else {
      silenceOtherPageMedia()
      setPlayerMode("masterclass")
      spokenKeyRef.current = ""
      setIsPlaying(true)
    }
  }

  const handleCycleSpeed = () => {
    const speeds = [0.75, 1, 1.25, 1.5]
    const next = speeds[(speeds.indexOf(playbackSpeed) + 1) % speeds.length]
    setPlaybackSpeed(next)
  }

  const handleExportCurrentModuleVideo = () => {
    stopPlayback()
    silenceOtherPageMedia()
    setPlayerMode("masterclass")
    setActiveStepIdx(0)
    stepElapsedRef.current = 0
    setStepElapsedSec(0)
    setExportStatus(`Recording Module ${activeModule.moduleNumber} to .webm...`)

    if (canvasRef.current && typeof MediaRecorder !== "undefined") {
      try {
        const stream = canvasRef.current.captureStream(24)
        const mime = MediaRecorder.isTypeSupported("video/webm;codecs=vp9")
          ? "video/webm;codecs=vp9"
          : "video/webm"
        const rec = new MediaRecorder(stream, { mimeType: mime })
        recordedChunksRef.current = []
        rec.ondataavailable = (ev) => {
          if (ev.data && ev.data.size > 0) recordedChunksRef.current.push(ev.data)
        }
        rec.onstop = () => {
          const blob = new Blob(recordedChunksRef.current, { type: "video/webm" })
          if (blob.size > 0) {
            const url = URL.createObjectURL(blob)
            const a = document.createElement("a")
            a.href = url
            a.download = `${activeCourse.serialPlate.toLowerCase()}-module-${activeModule.moduleNumber}.webm`
            document.body.appendChild(a)
            a.click()
            a.remove()
            setTimeout(() => URL.revokeObjectURL(url), 4000)
            setExportStatus(`Saved Module ${activeModule.moduleNumber} video (${(blob.size / (1024 * 1024)).toFixed(2)} MB).`)
          }
          setIsRecordingModule(false)
        }
        mediaRecorderRef.current = rec
        rec.start(250)
        setIsRecordingModule(true)
        setIsPlaying(true)
      } catch {
        setExportStatus("Started live module playback.")
        setIsPlaying(true)
      }
    }
  }

  const handleSelectCourse = (course: ProfessionMasterclassCourse) => {
    stopPlayback()
    setActiveCourseId(course.id)
    setActiveModuleIdx(0)
    setActiveStepIdx(0)
    stepElapsedRef.current = 0
    setStepElapsedSec(0)
    setSelectedQuizChoice(null)
    setQuizSubmitted(false)
    setExportStatus(null)
    setWorkspaceTab("steps")
  }

  const handleJumpModule = (modIdx: number, autoStart = false) => {
    const wasPlaying = isPlaying
    stopPlayback()
    setActiveModuleIdx(modIdx)
    setActiveStepIdx(0)
    stepElapsedRef.current = 0
    setStepElapsedSec(0)
    setSelectedQuizChoice(null)
    setQuizSubmitted(false)
    if (autoStart || wasPlaying) {
      silenceOtherPageMedia()
      setPlayerMode("masterclass")
      setIsPlaying(true)
    }
  }

  const handleJumpStep = (stepIdx: number) => {
    if (humanAudioRef.current) {
      try {
        humanAudioRef.current.pause()
      } catch {}
    }
    if (isPlaying && typeof window !== "undefined" && "speechSynthesis" in window) {
      window.speechSynthesis.cancel()
    }
    spokenKeyRef.current = ""
    setActiveStepIdx(stepIdx)
    stepElapsedRef.current = 0
    setStepElapsedSec(0)
  }

  const handleScrubCourseTimeline = (e: React.MouseEvent<HTMLDivElement>) => {
    const rect = e.currentTarget.getBoundingClientRect()
    const pct = Math.min(1, Math.max(0, (e.clientX - rect.left) / rect.width))
    const targetSec = pct * courseTotalSec
    let acc = 0
    for (let mi = 0; mi < activeCourse.modules.length; mi++) {
      for (let si = 0; si < activeCourse.modules[mi].steps.length; si++) {
        const dur = activeCourse.modules[mi].steps[si].durationSec
        if (targetSec <= acc + dur) {
          spokenKeyRef.current = ""
          const offset = Math.max(0, targetSec - acc)
          setActiveModuleIdx(mi)
          setActiveStepIdx(si)
          stepElapsedRef.current = offset
          setStepElapsedSec(Math.floor(offset))
          return
        }
        acc += dur
      }
    }
  }

  // COMPACT SHELF MODE (Clean preview card on Hands-On Videos tab — zero clutter!)
  if (compactShelf) {
    const featured = [
      activeCourse,
      ...PROFESSION_MASTERCLASS_COURSES.filter((c) => c.id !== activeCourse.id).slice(0, 3),
    ]
    return (
      <section
        data-testid="connectln-masterclass-compact-shelf"
        className="w-full rounded-2xl border border-zinc-200/90 dark:border-zinc-800 bg-white dark:bg-zinc-900 p-4 sm:p-5 shadow-xs space-y-3.5"
      >
        <div className="flex flex-wrap items-center justify-between gap-2">
          <div>
            <div className="inline-flex items-center gap-1.5 text-[11px] font-bold text-[#0A66C2] dark:text-sky-400">
              <GraduationCap className="h-3.5 w-3.5" />
              <span>Full-Length Video Masterclasses (42–60 Min Each)</span>
            </div>
            <h2 className="text-base sm:text-lg font-bold text-zinc-900 dark:text-zinc-100 mt-0.5">
              Step-by-Step Profession Courses
            </h2>
          </div>
          <button
            type="button"
            data-testid="open-all-masterclasses-btn"
            onClick={() => onOpenFullMasterclass?.(activeCourse.id)}
            className="inline-flex items-center gap-1.5 rounded-full bg-[#0A66C2] hover:bg-[#004182] px-4 py-1.5 text-xs font-semibold text-white transition cursor-pointer"
          >
            <span>Explore All 12 Courses</span>
            <ChevronRight className="h-3.5 w-3.5" />
          </button>
        </div>

        <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-3">
          {featured.map((course) => (
            <button
              key={course.id}
              type="button"
              onClick={() => onOpenFullMasterclass?.(course.id)}
              className="group text-left rounded-xl border border-zinc-200 dark:border-zinc-800 bg-zinc-50/70 dark:bg-zinc-950/60 hover:border-[#0A66C2] hover:shadow-sm overflow-hidden transition cursor-pointer"
            >
              <div className="relative aspect-video bg-zinc-900 overflow-hidden">
                <img
                  src={course.posterUrl}
                  alt={course.title}
                  className="w-full h-full object-cover group-hover:scale-105 transition-transform duration-300"
                />
                <div className="absolute inset-0 bg-black/25 group-hover:bg-black/15 flex items-center justify-center transition">
                  <span className="h-9 w-9 rounded-full bg-white/95 flex items-center justify-center shadow">
                    <Play className="h-4 w-4 fill-zinc-900 text-zinc-900 ml-0.5" />
                  </span>
                </div>
                <span className="absolute bottom-2 right-2 rounded-md bg-black/80 px-2 py-0.5 text-[10px] font-semibold text-white">
                  {course.totalDurationMin} min
                </span>
              </div>
              <div className="p-3">
                <p className="text-xs font-bold text-zinc-900 dark:text-zinc-100 line-clamp-2 leading-snug">
                  {course.title}
                </p>
                <p className="text-[11px] text-zinc-500 dark:text-zinc-400 mt-1 truncate">
                  {course.instructorName} · {course.modules.length} chapters
                </p>
              </div>
            </button>
          ))}
        </div>
      </section>
    )
  }

  // FULL MASTERCLASS CLASSROOM (Clean Light-Harmonized Coursera / LinkedIn Learning Layout!)
  const courseCompletedCount = activeCourse.modules.filter((m) =>
    completedModuleIds.includes(m.id)
  ).length
  const coursePct = Math.round((courseCompletedCount / activeCourse.modules.length) * 100)

  return (
    <section
      data-testid="connectln-masterclass-video-academy"
      className="w-full space-y-5"
    >
      {/* Hidden Kling 4.0 Looping B-Roll Source & Studio Natural Human Voice Actor Audio */}
      <video
        ref={brollVideoRef}
        muted
        loop
        playsInline
        crossOrigin="anonymous"
        preload="auto"
        className="hidden"
      />
      <audio ref={humanAudioRef} preload="auto" className="hidden" />

      {/* Clean Course Header Strip */}
      <div className="rounded-2xl border border-zinc-200/90 dark:border-zinc-800 bg-white dark:bg-zinc-900 p-4 sm:p-5 shadow-xs flex flex-col md:flex-row md:items-center justify-between gap-4">
        <div className="min-w-0 space-y-1">
          <div className="flex items-center gap-2 flex-wrap text-xs">
            <span className="rounded-md bg-blue-50 dark:bg-blue-950/50 text-[#0A66C2] dark:text-sky-300 border border-blue-200/70 dark:border-blue-800/60 px-2 py-0.5 font-bold text-[11px]">
              {activeCourse.serialPlate} · {activeCourse.totalDurationMin} Min
            </span>
            <span className="text-zinc-500 dark:text-zinc-400 font-medium">
              {activeCourse.categoryGroup}
            </span>
            <span className="text-zinc-300 dark:text-zinc-700">·</span>
            <span className="text-zinc-600 dark:text-zinc-300 font-medium">
              {activeCourse.instructorName}
            </span>
          </div>
          <h2 className="text-lg sm:text-xl font-bold text-zinc-900 dark:text-zinc-100 leading-snug">
            {activeCourse.title}
          </h2>
        </div>

        <div className="flex items-center gap-2 shrink-0 flex-wrap">
          <div className="inline-flex rounded-full bg-zinc-100 dark:bg-zinc-800 p-1 border border-zinc-200 dark:border-zinc-700">
            <button
              type="button"
              data-testid="masterclass-mode-full-btn"
              onClick={() => setPlayerMode("masterclass")}
              className={`rounded-full px-3 py-1 text-xs font-semibold transition cursor-pointer ${
                playerMode === "masterclass"
                  ? "bg-white dark:bg-zinc-900 text-zinc-900 dark:text-white shadow-2xs"
                  : "text-zinc-600 dark:text-zinc-400 hover:text-zinc-900"
              }`}
            >
              Full {activeCourse.totalDurationMin}m Course
            </button>
            <button
              type="button"
              data-testid="masterclass-mode-preview-btn"
              onClick={() => {
                stopPlayback()
                setPlayerMode("doc_mp4")
              }}
              className={`rounded-full px-3 py-1 text-xs font-semibold transition cursor-pointer ${
                playerMode === "doc_mp4"
                  ? "bg-white dark:bg-zinc-900 text-zinc-900 dark:text-white shadow-2xs"
                  : "text-zinc-600 dark:text-zinc-400 hover:text-zinc-900"
              }`}
            >
              35s Overview
            </button>
          </div>

          <button
            type="button"
            data-testid="masterclass-ask-noctis-btn"
            onClick={() => setWorkspaceTab("noctis")}
            className="inline-flex items-center gap-1.5 rounded-full border border-sky-300 dark:border-sky-700 bg-sky-50 dark:bg-sky-950/50 hover:bg-sky-100 px-3.5 py-1.5 text-xs font-semibold text-[#0A66C2] dark:text-sky-300 transition cursor-pointer"
          >
            <Bot className="h-3.5 w-3.5" />
            <span>Ask Noctis</span>
          </button>

          <button
            type="button"
            onClick={() => setWorkspaceTab("catalog")}
            className="inline-flex items-center gap-1.5 rounded-full border border-zinc-300 dark:border-zinc-700 bg-white dark:bg-zinc-800 hover:border-[#0A66C2] px-3.5 py-1.5 text-xs font-semibold text-zinc-800 dark:text-zinc-100 transition cursor-pointer"
          >
            <LayoutGrid className="h-3.5 w-3.5 text-[#0A66C2]" />
            <span>Switch Course (12)</span>
          </button>
        </div>
      </div>

      {/* Main Clean 2-Column Classroom Grid */}
      <div className="grid grid-cols-1 lg:grid-cols-12 gap-5 items-start">
        {/* LEFT 8 COLS: VIDEO PLAYER + CLEAN TABBED WORKSPACE */}
        <div className="lg:col-span-8 space-y-4">
          {/* Pure Cinema Player Card */}
          <div className="rounded-2xl border border-zinc-200/90 dark:border-zinc-800 bg-white dark:bg-zinc-900 shadow-xs overflow-hidden">
            {playerMode === "masterclass" ? (
              <>
                <div className="relative bg-black aspect-video">
                  <canvas
                    ref={canvasRef}
                    data-testid="masterclass-video-canvas"
                    className="w-full h-full block object-contain"
                  />
                  {!isPlaying && (
                    <button
                      type="button"
                      data-testid="masterclass-big-play-btn"
                      onClick={handleTogglePlay}
                      className="absolute inset-0 bg-black/25 hover:bg-black/15 flex items-center justify-center transition cursor-pointer group"
                    >
                      <span className="h-16 w-16 rounded-full bg-white/95 group-hover:scale-105 transition-transform flex items-center justify-center shadow-xl">
                        <Play className="h-7 w-7 fill-zinc-900 text-zinc-900 ml-1" />
                      </span>
                    </button>
                  )}
                  {isRecordingModule && (
                    <span className="absolute top-3 right-3 inline-flex items-center gap-1.5 rounded-full bg-red-600 px-3 py-1 text-[11px] font-bold text-white">
                      <span className="h-2 w-2 rounded-full bg-white animate-pulse" />
                      <span>Recording Module {activeModule.moduleNumber}</span>
                    </span>
                  )}
                </div>

                {/* Minimal, Clean Scrubber & Transport Controls */}
                <div className="px-4 py-3 space-y-2.5 bg-white dark:bg-zinc-900 border-t border-zinc-100 dark:border-zinc-800">
                  <div
                    onClick={handleScrubCourseTimeline}
                    data-testid="masterclass-timeline-scrubber"
                    className="h-2 w-full rounded-full bg-zinc-200 dark:bg-zinc-800 hover:bg-zinc-300 cursor-pointer overflow-hidden"
                    title="Jump anywhere across the full course"
                  >
                    <div
                      className="h-full rounded-full bg-[#0A66C2] transition-all duration-150"
                      style={{
                        width: `${Math.min(100, (courseElapsedSec / courseTotalSec) * 100)}%`,
                      }}
                    />
                  </div>

                  <div className="flex flex-wrap items-center justify-between gap-2">
                    <div className="flex items-center gap-2">
                      <button
                        type="button"
                        data-testid="masterclass-play-toggle-btn"
                        onClick={handleTogglePlay}
                        className="inline-flex items-center gap-1.5 rounded-full bg-[#0A66C2] hover:bg-[#004182] px-4 py-1.5 text-xs font-semibold text-white transition cursor-pointer"
                      >
                        {isPlaying ? (
                          <>
                            <Pause className="h-3.5 w-3.5 fill-white" />
                            <span>Pause</span>
                          </>
                        ) : (
                          <>
                            <Play className="h-3.5 w-3.5 fill-white" />
                            <span>Play Lesson</span>
                          </>
                        )}
                      </button>

                      <button
                        type="button"
                        onClick={() => {
                          if (activeStepIdx > 0) handleJumpStep(activeStepIdx - 1)
                          else if (activeModuleIdx > 0) handleJumpModule(activeModuleIdx - 1)
                        }}
                        className="rounded-full border border-zinc-200 dark:border-zinc-700 hover:bg-zinc-100 dark:hover:bg-zinc-800 p-1.5 text-zinc-700 dark:text-zinc-200 cursor-pointer"
                        title="Previous Step"
                      >
                        <SkipBack className="h-3.5 w-3.5" />
                      </button>
                      <button
                        type="button"
                        onClick={() => {
                          if (activeStepIdx < activeModule.steps.length - 1)
                            handleJumpStep(activeStepIdx + 1)
                          else if (activeModuleIdx < activeCourse.modules.length - 1)
                            handleJumpModule(activeModuleIdx + 1)
                        }}
                        className="rounded-full border border-zinc-200 dark:border-zinc-700 hover:bg-zinc-100 dark:hover:bg-zinc-800 p-1.5 text-zinc-700 dark:text-zinc-200 cursor-pointer"
                        title="Next Step"
                      >
                        <SkipForward className="h-3.5 w-3.5" />
                      </button>

                      <span className="text-xs font-mono text-zinc-500 dark:text-zinc-400 pl-1">
                        {formatClock(courseElapsedSec)} / {formatClock(courseTotalSec)}
                      </span>
                    </div>

                    <div className="flex items-center gap-2">
                      <button
                        type="button"
                        onClick={handleCycleSpeed}
                        className="rounded-full border border-zinc-200 dark:border-zinc-700 bg-zinc-50 dark:bg-zinc-800 hover:border-[#0A66C2] px-2.5 py-1 text-xs font-mono font-semibold text-zinc-700 dark:text-zinc-200 cursor-pointer"
                        title="Playback speed"
                      >
                        {playbackSpeed}x
                      </button>

                      <button
                        type="button"
                        onClick={() => {
                          if (voiceEnabled && humanAudioRef.current) {
                            try { humanAudioRef.current.pause() } catch {}
                          }
                          if (voiceEnabled && typeof window !== "undefined" && "speechSynthesis" in window) {
                            window.speechSynthesis.cancel()
                          }
                          setVoiceEnabled((v) => !v)
                        }}
                        className={`inline-flex items-center gap-1 rounded-full border px-2.5 py-1 text-xs font-medium cursor-pointer ${
                          voiceEnabled
                            ? "border-emerald-300 bg-emerald-50 text-emerald-700 dark:border-emerald-800 dark:bg-emerald-950/40 dark:text-emerald-300"
                            : "border-zinc-200 bg-zinc-50 text-zinc-500 dark:border-zinc-700 dark:bg-zinc-800"
                        }`}
                      >
                        {voiceEnabled ? <Volume2 className="h-3.5 w-3.5" /> : <VolumeX className="h-3.5 w-3.5" />}
                        <span>{voiceEnabled ? "Human Voice" : "Muted"}</span>
                      </button>

                      <button
                        type="button"
                        disabled={isRecordingModule}
                        onClick={handleExportCurrentModuleVideo}
                        className="inline-flex items-center gap-1 rounded-full border border-zinc-200 dark:border-zinc-700 bg-zinc-50 dark:bg-zinc-800 hover:border-[#0A66C2] px-3 py-1 text-xs font-semibold text-zinc-700 dark:text-zinc-200 cursor-pointer"
                      >
                        {isRecordingModule ? (
                          <Loader2 className="h-3.5 w-3.5 animate-spin" />
                        ) : (
                          <Download className="h-3.5 w-3.5" />
                        )}
                        <span className="hidden sm:inline">Save Video</span>
                      </button>
                    </div>
                  </div>

                  {exportStatus && (
                    <p className="text-xs text-[#0A66C2] dark:text-sky-400 font-medium">{exportStatus}</p>
                  )}
                </div>
              </>
            ) : (
              <div>
                <div className="bg-black aspect-video">
                  <video
                    key={activeCourse.docPreviewMp4Url}
                    data-testid="masterclass-hd-mp4-preview"
                    src={activeCourse.docPreviewMp4Url}
                    poster={activeCourse.posterUrl}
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
                        try {
                          window.speechSynthesis.cancel()
                        } catch {}
                      }
                    }}
                    className="w-full h-full object-contain bg-black block"
                  />
                </div>
                <div className="px-4 py-3 flex flex-wrap items-center justify-between gap-2 border-t border-zinc-100 dark:border-zinc-800">
                  <span className="text-xs text-zinc-600 dark:text-zinc-400">
                    35-second HD Field Documentary Overview · Switch to{" "}
                    <button
                      type="button"
                      onClick={() => setPlayerMode("masterclass")}
                      className="font-semibold text-[#0A66C2] hover:underline cursor-pointer"
                    >
                      Full {activeCourse.totalDurationMin}m Step-by-Step Course
                    </button>
                  </span>
                  <a
                    href={activeCourse.docPreviewMp4Url}
                    download={`${activeCourse.serialPlate.toLowerCase()}-overview.mp4`}
                    className="inline-flex items-center gap-1 rounded-full bg-zinc-100 dark:bg-zinc-800 hover:bg-zinc-200 px-3 py-1 text-xs font-semibold text-zinc-800 dark:text-zinc-200"
                  >
                    <Download className="h-3.5 w-3.5" />
                    <span>Download MP4</span>
                  </a>
                </div>
              </div>
            )}
          </div>

          {/* Clean Tabbed Learning Workspace (1 Focused Panel Open at a Time!) */}
          <div className="rounded-2xl border border-zinc-200/90 dark:border-zinc-800 bg-white dark:bg-zinc-900 shadow-xs overflow-hidden">
            <div className="flex items-center gap-1 border-b border-zinc-200 dark:border-zinc-800 px-4 pt-2 overflow-x-auto">
              {[
                { id: "steps", label: "Overview & Steps", icon: BookOpen },
                { id: "practice", label: "Practice Lab", icon: Sparkles },
                { id: "quiz", label: "Knowledge Check", icon: CheckCircle2 },
                { id: "noctis", label: "Noctis Helper", icon: Bot },
                { id: "catalog", label: `All ${PROFESSION_MASTERCLASS_COURSES.length} Courses`, icon: LayoutGrid },
              ].map((tab) => {
                const Icon = tab.icon
                const active = workspaceTab === tab.id
                return (
                  <button
                    key={tab.id}
                    type="button"
                    data-testid={`masterclass-tab-${tab.id}`}
                    onClick={() => setWorkspaceTab(tab.id as typeof workspaceTab)}
                    className={`inline-flex items-center gap-1.5 px-3.5 py-2.5 text-xs font-semibold border-b-2 transition shrink-0 cursor-pointer ${
                      active
                        ? "border-[#0A66C2] text-[#0A66C2] dark:text-sky-400"
                        : "border-transparent text-zinc-500 hover:text-zinc-900 dark:hover:text-zinc-200"
                    }`}
                  >
                    <Icon className="h-3.5 w-3.5" />
                    <span>{tab.label}</span>
                  </button>
                )
              })}
            </div>

            <div className="p-4 sm:p-5">
              {/* TAB 1: OVERVIEW & CLEAN STEP-BY-STEP GUIDE */}
              {workspaceTab === "steps" && (
                <div className="space-y-4">
                  <div>
                    <p className="text-[11px] font-bold uppercase tracking-wider text-[#0A66C2] dark:text-sky-400">
                      Module {activeModule.moduleNumber} · {activeModule.durationMin} Minutes
                    </p>
                    <h3 className="text-base font-bold text-zinc-900 dark:text-zinc-100 mt-0.5">
                      {activeModule.title}
                    </h3>
                    <p className="text-sm text-zinc-600 dark:text-zinc-400 mt-1">
                      {activeModule.objective}
                    </p>
                  </div>

                  {/* Clean Step Selector List */}
                  <div className="divide-y divide-zinc-100 dark:divide-zinc-800 rounded-xl border border-zinc-200 dark:border-zinc-800 overflow-hidden">
                    {activeModule.steps.map((st, idx) => {
                      const selected = idx === activeStepIdx
                      return (
                        <button
                          key={st.stepNumber}
                          type="button"
                          onClick={() => handleJumpStep(idx)}
                          className={`w-full text-left px-3.5 py-3 flex items-start gap-3 transition cursor-pointer ${
                            selected
                              ? "bg-blue-50/70 dark:bg-blue-950/30"
                              : "bg-white dark:bg-zinc-900 hover:bg-zinc-50 dark:hover:bg-zinc-800/50"
                          }`}
                        >
                          <span
                            className={`mt-0.5 h-6 w-6 rounded-full text-[11px] font-bold flex items-center justify-center shrink-0 ${
                              selected
                                ? "bg-[#0A66C2] text-white"
                                : "bg-zinc-100 dark:bg-zinc-800 text-zinc-600 dark:text-zinc-300"
                            }`}
                          >
                            {idx + 1}
                          </span>
                          <div className="min-w-0 flex-1">
                            <div className="flex items-center justify-between gap-2">
                              <span className="text-xs sm:text-sm font-semibold text-zinc-900 dark:text-zinc-100">
                                {st.title}
                              </span>
                              <span className="text-[11px] font-mono text-zinc-400 shrink-0">
                                {formatClock(st.durationSec)}
                              </span>
                            </div>
                            {selected && (
                              <p className="text-xs text-zinc-600 dark:text-zinc-300 leading-relaxed mt-1.5">
                                {st.lectureScript}
                              </p>
                            )}
                          </div>
                        </button>
                      )
                    })}
                  </div>

                  {/* Clean 3-Column Reference Bar */}
                  <div className="grid grid-cols-1 sm:grid-cols-3 gap-3 text-xs">
                    <div className="rounded-xl bg-zinc-50 dark:bg-zinc-800/60 border border-zinc-200/80 dark:border-zinc-700 p-3">
                      <span className="text-[10px] font-bold uppercase tracking-wider text-zinc-500">
                        {activeStep.specLabel}
                      </span>
                      <p className="font-semibold text-zinc-900 dark:text-zinc-100 mt-1">
                        {activeStep.specValue}
                      </p>
                    </div>
                    <div className="rounded-xl bg-amber-50/70 dark:bg-amber-950/25 border border-amber-200/80 dark:border-amber-900/60 p-3">
                      <span className="text-[10px] font-bold uppercase tracking-wider text-amber-700 dark:text-amber-300 flex items-center gap-1">
                        <ShieldCheck className="h-3.5 w-3.5" /> Safety Rule
                      </span>
                      <p className="font-medium text-zinc-800 dark:text-zinc-200 mt-1">
                        {activeStep.safetyRule}
                      </p>
                    </div>
                    <div className="rounded-xl bg-zinc-50 dark:bg-zinc-800/60 border border-zinc-200/80 dark:border-zinc-700 p-3">
                      <span className="text-[10px] font-bold uppercase tracking-wider text-zinc-500 flex items-center gap-1">
                        <Wrench className="h-3.5 w-3.5" /> Required Tools
                      </span>
                      <p className="font-medium text-zinc-800 dark:text-zinc-200 mt-1">
                        {activeStep.toolsRequired}
                      </p>
                    </div>
                  </div>
                </div>
              )}

              {/* TAB 2: HANDS-ON PRACTICE LAB */}
              {workspaceTab === "practice" && (
                <div className="space-y-4">
                  <div>
                    <h3 className="text-sm font-bold text-zinc-900 dark:text-zinc-100">
                      Module {activeModule.moduleNumber} Hands-On Field Drill
                    </h3>
                    <p className="text-sm text-zinc-700 dark:text-zinc-300 leading-relaxed mt-1.5">
                      {activeModule.practiceDrill}
                    </p>
                  </div>

                  <div className="grid grid-cols-1 sm:grid-cols-2 gap-3 pt-1">
                    <div className="rounded-xl bg-zinc-50 dark:bg-zinc-800/60 border border-zinc-200 dark:border-zinc-700 p-3.5 space-y-2">
                      <p className="text-[11px] font-bold uppercase tracking-wider text-zinc-500">
                        Industry Codes &amp; Standards Covered
                      </p>
                      <div className="flex flex-wrap gap-1.5">
                        {activeCourse.standardsCovered.map((std) => (
                          <span
                            key={std}
                            className="rounded-full bg-white dark:bg-zinc-900 border border-zinc-200 dark:border-zinc-700 px-2.5 py-0.5 text-[11px] font-medium text-zinc-700 dark:text-zinc-300"
                          >
                            {std}
                          </span>
                        ))}
                      </div>
                    </div>
                    <div className="rounded-xl bg-zinc-50 dark:bg-zinc-800/60 border border-zinc-200 dark:border-zinc-700 p-3.5 space-y-2">
                      <p className="text-[11px] font-bold uppercase tracking-wider text-zinc-500">
                        Full Course Tools &amp; Gear
                      </p>
                      <p className="text-xs text-zinc-700 dark:text-zinc-300 leading-relaxed">
                        {activeCourse.toolsAndGear.join(" · ")}
                      </p>
                    </div>
                  </div>
                </div>
              )}

              {/* TAB 3: FOCUSED MODULE KNOWLEDGE CHECK */}
              {workspaceTab === "quiz" && (
                <div className="space-y-3 max-w-2xl">
                  <div className="flex items-center justify-between gap-2">
                    <span className="text-xs font-bold text-[#0A66C2] dark:text-sky-400">
                      Module {activeModule.moduleNumber} Knowledge Check
                    </span>
                    {completedModuleIds.includes(activeModule.id) && (
                      <span className="inline-flex items-center gap-1 rounded-full bg-emerald-50 dark:bg-emerald-950/40 text-emerald-700 dark:text-emerald-300 px-2.5 py-0.5 text-xs font-semibold">
                        <CheckCircle2 className="h-3.5 w-3.5" /> Completed
                      </span>
                    )}
                  </div>
                  <p className="text-sm font-bold text-zinc-900 dark:text-zinc-100">
                    {activeModule.quizQuestion}
                  </p>
                  <div className="space-y-2">
                    {activeModule.quizOptions.map((opt, idx) => {
                      const chosen = selectedQuizChoice === idx
                      const isRight = idx === activeModule.quizCorrectIndex
                      return (
                        <button
                          key={idx}
                          type="button"
                          onClick={() => {
                            setSelectedQuizChoice(idx)
                            setQuizSubmitted(true)
                            if (isRight && !completedModuleIds.includes(activeModule.id)) {
                              saveCompletedModules([...completedModuleIds, activeModule.id])
                            }
                          }}
                          className={`w-full text-left rounded-xl border px-3.5 py-2.5 text-xs sm:text-sm transition cursor-pointer ${
                            quizSubmitted && isRight
                              ? "border-emerald-500 bg-emerald-50 dark:bg-emerald-950/30 text-emerald-900 dark:text-emerald-100 font-semibold"
                              : quizSubmitted && chosen && !isRight
                              ? "border-rose-400 bg-rose-50 dark:bg-rose-950/30 text-rose-800 dark:text-rose-200"
                              : "border-zinc-200 dark:border-zinc-700 bg-white dark:bg-zinc-900 text-zinc-800 dark:text-zinc-200 hover:border-[#0A66C2]"
                          }`}
                        >
                          {opt}
                        </button>
                      )
                    })}
                  </div>
                  {quizSubmitted && (
                    <div className="rounded-xl bg-emerald-50/70 dark:bg-emerald-950/20 border border-emerald-200 dark:border-emerald-900 p-3 text-xs text-emerald-900 dark:text-emerald-200">
                      <strong>Explanation:</strong> {activeModule.quizExplanation}
                    </div>
                  )}
                </div>
              )}

              {/* TAB 4: NOCTIS LIVE VIDEO HELPER (dstrike.app/noctis) */}
              {workspaceTab === "noctis" && (
                <NoctisVideoHelperPanel
                  variant="light"
                  context={{
                    surface: "masterclass",
                    videoTitle: activeCourse.title,
                    professionOrTopic: activeCourse.categoryGroup,
                    moduleTitle: `Module ${activeModule.moduleNumber}: ${activeModule.title}`,
                    stepTitle: `Step ${activeStep.stepNumber}: ${activeStep.title}`,
                    specSummary: `${activeStep.specLabel}: ${activeStep.specValue}`,
                    safetyRule: activeStep.safetyRule,
                    toolsRequired: activeStep.toolsRequired,
                  }}
                />
              )}

              {/* TAB 5: CLEAN COURSE CATALOG (ALL 12 COURSES) */}
              {workspaceTab === "catalog" && (
                <div className="space-y-4">
                  <div className="flex items-center gap-1.5 overflow-x-auto pb-1">
                    {MASTERCLASS_CATEGORY_GROUPS.map((grp) => (
                      <button
                        key={grp}
                        type="button"
                        onClick={() => setSelectedCategory(grp)}
                        className={`rounded-full px-3 py-1 text-xs font-semibold border transition shrink-0 cursor-pointer ${
                          selectedCategory === grp
                            ? "border-[#0A66C2] bg-[#0A66C2] text-white"
                            : "border-zinc-200 dark:border-zinc-700 bg-zinc-50 dark:bg-zinc-800 text-zinc-700 dark:text-zinc-300 hover:border-[#0A66C2]"
                        }`}
                      >
                        {grp}
                      </button>
                    ))}
                  </div>

                  <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-3">
                    {filteredCourses.map((course) => {
                      const isSelected = course.id === activeCourse.id
                      return (
                        <button
                          key={course.id}
                          type="button"
                          data-testid={`masterclass-course-card-${course.id}`}
                          onClick={() => handleSelectCourse(course)}
                          className={`group text-left rounded-xl border overflow-hidden transition cursor-pointer ${
                            isSelected
                              ? "border-[#0A66C2] ring-2 ring-[#0A66C2]/20 bg-blue-50/40 dark:bg-blue-950/20"
                              : "border-zinc-200 dark:border-zinc-800 bg-white dark:bg-zinc-900 hover:border-[#0A66C2]"
                          }`}
                        >
                          <div className="relative aspect-video bg-zinc-900 overflow-hidden">
                            <img
                              src={course.posterUrl}
                              alt={course.title}
                              className="w-full h-full object-cover group-hover:scale-105 transition-transform duration-300"
                            />
                            <span className="absolute bottom-2 right-2 rounded-md bg-black/80 px-2 py-0.5 text-[10px] font-semibold text-white flex items-center gap-1">
                              <Clock className="h-2.5 w-2.5" />
                              {course.totalDurationMin}m
                            </span>
                          </div>
                          <div className="p-3">
                            <p className="text-xs font-bold text-zinc-900 dark:text-zinc-100 line-clamp-2 leading-snug">
                              {course.title}
                            </p>
                            <p className="text-[11px] text-zinc-500 dark:text-zinc-400 mt-1 truncate">
                              {course.instructorName} · {course.modules.length} chapters
                            </p>
                          </div>
                        </button>
                      )
                    })}
                  </div>
                </div>
              )}
            </div>
          </div>
        </div>

        {/* RIGHT 4 COLS: CLEAN, AIRY COURSE CHAPTER LIST (COURSERA / LINKEDIN LEARNING STYLE) */}
        <aside className="lg:col-span-4 rounded-2xl border border-zinc-200/90 dark:border-zinc-800 bg-white dark:bg-zinc-900 shadow-xs overflow-hidden">
          <div className="p-4 border-b border-zinc-100 dark:border-zinc-800 space-y-2">
            <div className="flex items-center justify-between">
              <h3 className="text-sm font-bold text-zinc-900 dark:text-zinc-100">
                Course Content
              </h3>
              <span className="text-xs font-semibold text-[#0A66C2] dark:text-sky-400">
                {coursePct}% Complete
              </span>
            </div>
            <div className="h-1.5 w-full rounded-full bg-zinc-100 dark:bg-zinc-800 overflow-hidden">
              <div
                className="h-full rounded-full bg-emerald-500 transition-all"
                style={{ width: `${coursePct}%` }}
              />
            </div>
            <p className="text-[11px] text-zinc-500 dark:text-zinc-400">
              {activeCourse.modules.length} chapters · {activeCourse.totalDurationMin} min total
            </p>
          </div>

          <div className="divide-y divide-zinc-100 dark:divide-zinc-800 max-h-[540px] overflow-y-auto">
            {activeCourse.modules.map((mod, idx) => {
              const isActive = idx === activeModuleIdx
              const isDone = completedModuleIds.includes(mod.id)
              return (
                <button
                  key={mod.id}
                  type="button"
                  data-testid={`masterclass-module-btn-${idx + 1}`}
                  onClick={() => handleJumpModule(idx, true)}
                  className={`w-full text-left px-4 py-3 flex items-start gap-3 transition cursor-pointer ${
                    isActive
                      ? "bg-blue-50/70 dark:bg-blue-950/30 border-l-3 border-l-[#0A66C2]"
                      : "hover:bg-zinc-50 dark:hover:bg-zinc-800/50"
                  }`}
                >
                  <span
                    className={`mt-0.5 h-6 w-6 rounded-full flex items-center justify-center text-[11px] font-bold shrink-0 ${
                      isDone
                        ? "bg-emerald-500 text-white"
                        : isActive
                        ? "bg-[#0A66C2] text-white"
                        : "bg-zinc-100 dark:bg-zinc-800 text-zinc-600 dark:text-zinc-300"
                    }`}
                  >
                    {isDone ? <Check className="h-3.5 w-3.5" /> : mod.moduleNumber}
                  </span>
                  <div className="min-w-0 flex-1">
                    <p
                      className={`text-xs font-semibold leading-snug ${
                        isActive
                          ? "text-[#0A66C2] dark:text-sky-300"
                          : "text-zinc-900 dark:text-zinc-100"
                      }`}
                    >
                      {mod.title}
                    </p>
                    <p className="text-[11px] text-zinc-500 dark:text-zinc-400 mt-0.5">
                      {mod.timestampStart} · {mod.durationMin} min · 5 steps
                    </p>
                  </div>
                </button>
              )
            })}
          </div>

          {/* Clean Certificate Footer */}
          <div className="p-4 border-t border-zinc-100 dark:border-zinc-800 bg-zinc-50/70 dark:bg-zinc-950/40 space-y-2">
            <div className="flex items-center gap-1.5 text-xs font-bold text-zinc-800 dark:text-zinc-200">
              <Award className="h-4 w-4 text-amber-500 shrink-0" />
              <span>Career Outcome &amp; Certificate</span>
            </div>
            <p className="text-[11.5px] text-zinc-600 dark:text-zinc-400 leading-snug">
              {activeCourse.careerOutcome}
            </p>
            {onClaimCertificate && (
              <button
                type="button"
                onClick={() =>
                  onClaimCertificate(
                    `${activeCourse.serialPlate}: ${activeCourse.title} (${activeCourse.totalDurationMin} Min)`
                  )
                }
                className="w-full rounded-lg bg-[#0A66C2] hover:bg-[#004182] py-2 text-xs font-semibold text-white transition cursor-pointer"
              >
                Add Certificate to Profile
              </button>
            )}
          </div>
        </aside>
      </div>
    </section>
  )
}
