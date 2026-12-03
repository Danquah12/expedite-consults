"use client"

import React, { useCallback, useEffect, useMemo, useRef, useState } from "react"
import {
  Play,
  Pause,
  SkipBack,
  SkipForward,
  Volume2,
  VolumeX,
  Music,
  CheckCircle2,
  Clock,
  GraduationCap,
  ShieldCheck,
  Wrench,
  BookOpen,
  Award,
  Download,
  Film,
  Layers,
  Loader2,
  Sparkles,
  ChevronRight,
} from "lucide-react"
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
  maxLines = 4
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
  onClaimCertificate,
}: ConnectLnMasterclassVideoAcademyProps) {
  const [selectedCategory, setSelectedCategory] =
    useState<(typeof MASTERCLASS_CATEGORY_GROUPS)[number]>("All")
  const [activeCourseId, setActiveCourseId] = useState<string>(() =>
    pickDefaultMasterclassForUser(userProfessionId, userEnclaveId, userHeadline).id
  )
  const [playerMode, setPlayerMode] = useState<"masterclass" | "doc_mp4">("masterclass")
  const [activeModuleIdx, setActiveModuleIdx] = useState(0)
  const [activeStepIdx, setActiveStepIdx] = useState(0)
  const [stepElapsedSec, setStepElapsedSec] = useState(0)

  const [isPlaying, setIsPlaying] = useState(false)
  const [playbackSpeed, setPlaybackSpeed] = useState<number>(1)
  const [voiceEnabled, setVoiceEnabled] = useState(true)
  const [studyScoreEnabled, setStudyScoreEnabled] = useState(false)
  const [isRecordingModule, setIsRecordingModule] = useState(false)
  const [exportStatus, setExportStatus] = useState<string | null>(null)

  const [completedModuleIds, setCompletedModuleIds] = useState<string[]>([])
  const [selectedQuizChoice, setSelectedQuizChoice] = useState<number | null>(null)
  const [quizSubmitted, setQuizSubmitted] = useState(false)

  // Refs for smooth 24–30fps canvas rendering, single-voice TTS, and MediaRecorder
  const canvasRef = useRef<HTMLCanvasElement | null>(null)
  const brollVideoRef = useRef<HTMLVideoElement | null>(null)
  const rafRef = useRef<number | null>(null)
  const lastFrameMsRef = useRef<number>(0)
  const audioCtxRef = useRef<AudioContext | null>(null)
  const scoreTimerRef = useRef<number | null>(null)
  const audioDestRef = useRef<MediaStreamAudioDestinationNode | null>(null)
  const mediaRecorderRef = useRef<MediaRecorder | null>(null)
  const recordedChunksRef = useRef<Blob[]>([])
  const spokenKeyRef = useRef<string>("")

  // Load saved module progress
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

  // Compute exact overall course elapsed seconds & total seconds
  const { courseElapsedSec, courseTotalSec } = useMemo(() => {
    let total = 0
    let elapsed = 0
    activeCourse.modules.forEach((m, mi) => {
      m.steps.forEach((st, si) => {
        total += st.durationSec
        if (mi < activeModuleIdx) {
          elapsed += st.durationSec
        } else if (mi === activeModuleIdx && si < activeStepIdx) {
          elapsed += st.durationSec
        } else if (mi === activeModuleIdx && si === activeStepIdx) {
          elapsed += Math.min(st.durationSec, stepElapsedSec)
        }
      })
    })
    return { courseElapsedSec: elapsed, courseTotalSec: Math.max(1, total) }
  }, [activeCourse, activeModuleIdx, activeStepIdx, stepElapsedSec])

  const filteredCourses = useMemo(() => {
    if (selectedCategory === "All") return PROFESSION_MASTERCLASS_COURSES
    return PROFESSION_MASTERCLASS_COURSES.filter((c) => c.categoryGroup === selectedCategory)
  }, [selectedCategory])

  // Stop all competing videos & speech across the entire page (strict single-voice guarantee)
  const silenceOtherPageMedia = useCallback(() => {
    if (typeof document !== "undefined") {
      document.querySelectorAll("video").forEach((v) => {
        if (v !== brollVideoRef.current && !v.paused) {
          v.pause()
        }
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

  const stopScoreEngine = useCallback(() => {
    if (scoreTimerRef.current !== null) {
      window.clearInterval(scoreTimerRef.current)
      scoreTimerRef.current = null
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

  const startSubtleStudyScore = useCallback(
    (needStream: boolean): MediaStream | null => {
      if (typeof window === "undefined") return null
      if (!studyScoreEnabled && !needStream) return null
      try {
        const AudioCtor =
          window.AudioContext ||
          (window as unknown as { webkitAudioContext: typeof AudioContext }).webkitAudioContext
        const ctx = new AudioCtor()
        audioCtxRef.current = ctx
        const master = ctx.createGain()
        master.gain.value = studyScoreEnabled ? 0.06 : 0.0001
        master.connect(ctx.destination)

        let dest: MediaStreamAudioDestinationNode | null = null
        if (needStream) {
          dest = ctx.createMediaStreamDestination()
          master.connect(dest)
          audioDestRef.current = dest
        }

        const chords = [
          [196.0, 246.94, 293.66],
          [164.81, 246.94, 293.66],
          [130.81, 196.0, 246.94],
          [146.83, 220.0, 293.66],
        ]
        let bar = 0
        const pulse = () => {
          if (!audioCtxRef.current || audioCtxRef.current.state === "closed") return
          const now = ctx.currentTime
          const c = chords[bar % chords.length]
          c.forEach((f) => {
            const osc = ctx.createOscillator()
            const g = ctx.createGain()
            osc.type = "sine"
            osc.frequency.setValueAtTime(f, now)
            g.gain.setValueAtTime(0.0005, now)
            g.gain.linearRampToValueAtTime(0.18, now + 0.5)
            g.gain.exponentialRampToValueAtTime(0.0005, now + 3.8)
            osc.connect(g)
            g.connect(master)
            osc.start(now)
            osc.stop(now + 3.9)
          })
          bar += 1
        }
        pulse()
        scoreTimerRef.current = window.setInterval(pulse, 3900)
        return dest ? dest.stream : null
      } catch {
        return null
      }
    },
    [studyScoreEnabled]
  )

  const speakSingleInstructorStep = useCallback(
    (step: MasterclassTeachingStep, course: ProfessionMasterclassCourse) => {
      if (!voiceEnabled || typeof window === "undefined" || !("speechSynthesis" in window)) return
      try {
        window.speechSynthesis.cancel()
        const utter = new SpeechSynthesisUtterance(
          `Step ${step.stepNumber}: ${step.title}. ${step.lectureScript} Key standard: ${step.specLabel}, ${step.specValue}. Safety check: ${step.safetyRule}.`
        )
        const voices = window.speechSynthesis.getVoices() || []
        const preferred =
          voices.find((v) => /en-US/i.test(v.lang) && /natural|neural|google|aria|andrew|guy|david|zira/i.test(v.name)) ||
          voices.find((v) => /en/i.test(v.lang))
        if (preferred) utter.voice = preferred
        utter.rate = Math.min(1.5, Math.max(0.75, playbackSpeed))
        utter.pitch = 0.98
        utter.volume = 1.0
        window.speechSynthesis.speak(utter)
      } catch {
        // ignore speech synthesis restrictions
      }
    },
    [voiceEnabled, playbackSpeed]
  )

  // Draw the HD 16:9 Broadcast Teaching Frame (Exact Home-Tab Field Series aesthetic + Step Procedures!)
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

      const accent = course.accentColor || "#38BDF8"
      const stepProg = Math.min(1, Math.max(0, elapsedInStep / Math.max(1, step.durationSec)))
      const isSplit = step.visualMode === "blueprint_split"
      const vidAreaW = isSplit ? Math.round(W * 0.58) : W

      // 1. Background fill
      ctx.fillStyle = "#060B15"
      ctx.fillRect(0, 0, W, H)

      // 2. Live Kling 4.0 Profession B-roll video (muted smooth loop)
      const vid = brollVideoRef.current
      if (vid && vid.readyState >= 2 && vid.videoWidth > 0 && vid.videoHeight > 0) {
        ctx.save()
        ctx.beginPath()
        ctx.rect(0, 0, vidAreaW, H)
        ctx.clip()

        const zoom =
          step.visualMode === "precision_zoom"
            ? 1.14 + Math.sin(stepProg * Math.PI) * 0.08
            : 1.0 + stepProg * 0.06
        const srcR = vid.videoWidth / vid.videoHeight
        const dstR = vidAreaW / H
        let dw = vidAreaW * zoom
        let dh = H * zoom
        if (srcR > dstR) {
          dh = H * zoom
          dw = dh * srcR
        } else {
          dw = vidAreaW * zoom
          dh = dw / srcR
        }
        ctx.drawImage(vid, (vidAreaW - dw) / 2, (H - dh) / 2, dw, dh)
        ctx.restore()
      } else {
        const g = ctx.createLinearGradient(0, 0, vidAreaW, H)
        g.addColorStop(0, "#0A1428")
        g.addColorStop(1, "#132645")
        ctx.fillStyle = g
        ctx.fillRect(0, 0, vidAreaW, H)
      }

      // 3. Broadcast Top & Bottom Scrim
      const topGrad = ctx.createLinearGradient(0, 0, 0, 120)
      topGrad.addColorStop(0, "rgba(4, 9, 20, 0.86)")
      topGrad.addColorStop(1, "rgba(4, 9, 20, 0)")
      ctx.fillStyle = topGrad
      ctx.fillRect(0, 0, vidAreaW, 120)

      const botGrad = ctx.createLinearGradient(0, H - 230, 0, H)
      botGrad.addColorStop(0, "rgba(4, 9, 20, 0)")
      botGrad.addColorStop(0.55, "rgba(4, 9, 20, 0.72)")
      botGrad.addColorStop(1, "rgba(4, 9, 20, 0.96)")
      ctx.fillStyle = botGrad
      ctx.fillRect(0, H - 230, vidAreaW, 230)

      // 4. Blueprint Split Right Panel (when in blueprint_split mode)
      if (isSplit) {
        const px = vidAreaW
        const pw = W - vidAreaW
        ctx.fillStyle = "#081020"
        ctx.fillRect(px, 0, pw, H)
        ctx.fillStyle = accent
        ctx.fillRect(px, 0, 3, H)

        ctx.fillStyle = accent
        ctx.font = "800 11px Inter, Segoe UI, sans-serif"
        ctx.fillText("STEP-BY-STEP FIELD MANUAL", px + 20, 42)

        ctx.fillStyle = "#FFFFFF"
        ctx.font = "900 18px Inter, Segoe UI, sans-serif"
        const tLines = wrapText(ctx, `Step ${step.stepNumber}: ${step.title}`, pw - 36, 3)
        tLines.forEach((ln, idx) => {
          ctx.fillText(ln, px + 20, 70 + idx * 24)
        })

        // Spec Box
        const sy = 152
        drawRoundedRect(ctx, px + 18, sy, pw - 36, 62, 10)
        ctx.fillStyle = "rgba(255,255,255,0.06)"
        ctx.fill()
        ctx.strokeStyle = accent
        ctx.lineWidth = 1.2
        ctx.stroke()
        ctx.fillStyle = accent
        ctx.font = "800 10px Inter, Segoe UI, sans-serif"
        ctx.fillText(step.specLabel, px + 30, sy + 20)
        ctx.fillStyle = "#FFFFFF"
        ctx.font = "700 13px Inter, Segoe UI, sans-serif"
        wrapText(ctx, step.specValue, pw - 60, 2).forEach((ln, i) => {
          ctx.fillText(ln, px + 30, sy + 39 + i * 16)
        })

        // Live Step Checklist
        ctx.fillStyle = "#94A3B8"
        ctx.font = "800 10.5px Inter, Segoe UI, sans-serif"
        ctx.fillText("LIVE PROCEDURE CHECKLIST", px + 20, 240)
        step.checklistPoints.forEach((pt, idx) => {
          const cy = 264 + idx * 46
          const checked = stepProg >= (idx + 0.35) / step.checklistPoints.length
          drawRoundedRect(ctx, px + 18, cy - 14, pw - 36, 38, 8)
          ctx.fillStyle = checked ? "rgba(16, 185, 129, 0.16)" : "rgba(255,255,255,0.04)"
          ctx.fill()
          ctx.fillStyle = checked ? "#34D399" : "#64748B"
          ctx.font = "900 13px Inter, Segoe UI, sans-serif"
          ctx.fillText(checked ? "✓" : "○", px + 28, cy + 9)
          ctx.fillStyle = checked ? "#F8FAFC" : "#CBD5E1"
          ctx.font = "600 11.5px Inter, Segoe UI, sans-serif"
          wrapText(ctx, pt, pw - 74, 2).forEach((ln, li) => {
            ctx.fillText(ln, px + 48, cy + (li === 0 ? 5 : 19))
          })
        })

        // Safety Bar at bottom of split pane
        drawRoundedRect(ctx, px + 18, H - 86, pw - 36, 62, 10)
        ctx.fillStyle = "rgba(245, 158, 11, 0.14)"
        ctx.fill()
        ctx.strokeStyle = "rgba(245, 158, 11, 0.55)"
        ctx.lineWidth = 1
        ctx.stroke()
        ctx.fillStyle = "#FCD34D"
        ctx.font = "800 10px Inter, Segoe UI, sans-serif"
        ctx.fillText("⚠ SAFETY GATE", px + 30, H - 67)
        ctx.fillStyle = "#FEF3C7"
        ctx.font = "600 11px Inter, Segoe UI, sans-serif"
        wrapText(ctx, step.safetyRule, pw - 60, 2).forEach((ln, i) => {
          ctx.fillText(ln, px + 30, H - 50 + i * 15)
        })
      }

      // 5. Top Broadcast Serial Plate & Module Badge
      const badgeText = `${course.serialPlate} · MOD ${mod.moduleNumber}/${course.modules.length} · STEP ${step.stepNumber}`
      ctx.font = "800 12px Inter, Segoe UI, sans-serif"
      const bw = ctx.measureText(badgeText).width + 26
      drawRoundedRect(ctx, 22, 18, bw, 30, 8)
      ctx.fillStyle = "rgba(8, 14, 28, 0.88)"
      ctx.fill()
      ctx.strokeStyle = accent
      ctx.lineWidth = 1.5
      ctx.stroke()
      ctx.fillStyle = "#FFFFFF"
      ctx.fillText(badgeText, 35, 37)

      if (!isSplit) {
        const seal = `CONNECTLN ACADEMY · ${formatClock(overallElapsed)} / ${formatClock(overallTotal)}`
        const sw = ctx.measureText(seal).width + 24
        drawRoundedRect(ctx, W - 22 - sw, 18, sw, 30, 8)
        ctx.fillStyle = "rgba(8, 14, 28, 0.85)"
        ctx.fill()
        ctx.fillStyle = accent
        ctx.fillText(seal, W - 22 - sw + 12, 37)
      }

      // 6. Safety Callout Banner (in safety_callout mode)
      if (step.visualMode === "safety_callout") {
        const boxW = Math.min(vidAreaW - 44, 620)
        const bx = (vidAreaW - boxW) / 2
        drawRoundedRect(ctx, bx, 68, boxW, 64, 12)
        ctx.fillStyle = "rgba(180, 83, 9, 0.88)"
        ctx.fill()
        ctx.strokeStyle = "#FCD34D"
        ctx.lineWidth = 1.5
        ctx.stroke()
        ctx.fillStyle = "#FEF3C7"
        ctx.font = "900 11px Inter, Segoe UI, sans-serif"
        ctx.fillText(`⚠ MANDATORY SAFETY & CODE CHECK · ${step.specLabel}: ${step.specValue}`, bx + 16, 89)
        ctx.fillStyle = "#FFFFFF"
        ctx.font = "700 13px Inter, Segoe UI, sans-serif"
        wrapText(ctx, step.safetyRule, boxW - 32, 2).forEach((ln, i) => {
          ctx.fillText(ln, bx + 16, 108 + i * 16)
        })
      }

      // 7. Kinetic InVideo-Style Subtitles synced to step progress
      const words = step.lectureScript.split(/\s+/).filter(Boolean)
      const activeWordIdx = Math.min(words.length - 1, Math.floor(stepProg * words.length))
      const chunkLen = isSplit ? 6 : 9
      const cStart = Math.floor(activeWordIdx / chunkLen) * chunkLen
      const chunk = words.slice(cStart, cStart + chunkLen)
      const chunkStr = chunk.join(" ")

      ctx.save()
      ctx.font = isSplit ? "800 16px Inter, Segoe UI, sans-serif" : "800 19px Inter, Segoe UI, sans-serif"
      const cw = ctx.measureText(chunkStr).width
      const barW = Math.min(vidAreaW - 36, cw + 36)
      const barX = (vidAreaW - barW) / 2
      const barY = H - 140
      drawRoundedRect(ctx, barX, barY, barW, 42, 10)
      ctx.fillStyle = "rgba(6, 11, 24, 0.88)"
      ctx.fill()
      ctx.strokeStyle = "rgba(255,255,255,0.14)"
      ctx.lineWidth = 1
      ctx.stroke()

      let cx = (vidAreaW - Math.min(vidAreaW - 56, cw)) / 2
      chunk.forEach((w, i) => {
        const gIdx = cStart + i
        const ww = ctx.measureText(w).width
        const sp = ctx.measureText(w + " ").width
        if (gIdx === activeWordIdx) {
          drawRoundedRect(ctx, cx - 4, barY + 6, ww + 8, 28, 6)
          ctx.fillStyle = accent
          ctx.fill()
          ctx.fillStyle = "#060B15"
        } else {
          ctx.fillStyle = gIdx < activeWordIdx ? "#FFFFFF" : "rgba(226,232,240,0.75)"
        }
        ctx.fillText(w, cx, barY + 26)
        cx += sp
      })
      ctx.restore()

      // 8. Broadcast Lower-Third Plate (Step Title + Spec Value)
      const ltW = vidAreaW - 44
      const ltY = H - 84
      drawRoundedRect(ctx, 22, ltY, ltW, 62, 10)
      ctx.fillStyle = "rgba(8, 14, 28, 0.92)"
      ctx.fill()
      drawRoundedRect(ctx, 22, ltY, 6, 62, 3)
      ctx.fillStyle = accent
      ctx.fill()

      ctx.fillStyle = "#FFFFFF"
      ctx.font = "800 16px Inter, Segoe UI, sans-serif"
      ctx.fillText(`Step ${step.stepNumber}: ${step.title}`, 40, ltY + 25)
      ctx.fillStyle = "#94A3B8"
      ctx.font = "600 12px Inter, Segoe UI, sans-serif"
      ctx.fillText(`Module ${mod.moduleNumber}: ${mod.title} · Tools: ${step.toolsRequired}`, 40, ltY + 46)

      if (!isSplit) {
        ctx.font = "800 11.5px Inter, Segoe UI, sans-serif"
        const pillStr = `${step.specLabel}: ${step.specValue}`.slice(0, 34)
        const pw = ctx.measureText(pillStr).width + 22
        drawRoundedRect(ctx, vidAreaW - 34 - pw, ltY + 15, pw, 32, 16)
        ctx.fillStyle = accent
        ctx.fill()
        ctx.fillStyle = "#060B15"
        ctx.fillText(pillStr, vidAreaW - 34 - pw + 11, ltY + 35)
      }

      // 9. Overall 42–60 Min Course Timeline Bar along bottom
      const pct = Math.min(1, overallElapsed / Math.max(1, overallTotal))
      ctx.fillStyle = "rgba(255,255,255,0.16)"
      ctx.fillRect(0, H - 6, W, 6)
      ctx.fillStyle = accent
      ctx.fillRect(0, H - 6, W * pct, 6)
    },
    []
  )

  // Keep Kling B-roll video element synced to active course
  useEffect(() => {
    const vid = brollVideoRef.current
    if (!vid) return
    if (vid.getAttribute("data-src") !== activeCourse.brollVideoUrl) {
      vid.setAttribute("data-src", activeCourse.brollVideoUrl)
      vid.src = activeCourse.brollVideoUrl
      vid.load()
      vid.play().catch(() => {})
    }
  }, [activeCourse.brollVideoUrl])

  // Render paused frame smoothly whenever user navigates courses/modules/steps
  useEffect(() => {
    if (isPlaying || playerMode !== "masterclass") return
    const timer = window.setInterval(() => {
      drawFrame(activeCourse, activeModule, activeStep, stepElapsedSec, courseElapsedSec, courseTotalSec)
    }, 140)
    return () => window.clearInterval(timer)
  }, [
    isPlaying,
    playerMode,
    activeCourse,
    activeModule,
    activeStep,
    stepElapsedSec,
    courseElapsedSec,
    courseTotalSec,
    drawFrame,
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
    stopScoreEngine()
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
  }, [stopScoreEngine])

  useEffect(() => {
    return () => {
      stopPlayback()
    }
  }, [stopPlayback])

  // Speak cleanly whenever active step changes while playing
  useEffect(() => {
    if (!isPlaying || playerMode !== "masterclass") return
    const key = `${activeCourse.id}_${activeModuleIdx}_${activeStepIdx}`
    if (spokenKeyRef.current !== key) {
      spokenKeyRef.current = key
      speakSingleInstructorStep(activeStep, activeCourse)
    }
  }, [isPlaying, playerMode, activeCourse, activeModuleIdx, activeStepIdx, activeStep, speakSingleInstructorStep])

  // Main continuous playback loop across all 8 modules / 40 steps (42–60 full minutes!)
  useEffect(() => {
    if (!isPlaying || playerMode !== "masterclass") return
    lastFrameMsRef.current = performance.now()
    if (brollVideoRef.current) {
      brollVideoRef.current.play().catch(() => {})
    }

    const tick = (nowMs: number) => {
      const dt = Math.min(0.25, (nowMs - lastFrameMsRef.current) / 1000) * playbackSpeed
      lastFrameMsRef.current = nowMs

      setStepElapsedSec((prev) => {
        const next = prev + dt
        if (next >= activeStep.durationSec) {
          // Advance seamlessly to next step or next module!
          if (activeStepIdx < activeModule.steps.length - 1) {
            setActiveStepIdx((s) => s + 1)
          } else {
            // Mark finished module complete!
            if (!completedModuleIds.includes(activeModule.id)) {
              saveCompletedModules([...completedModuleIds, activeModule.id])
            }
            if (isRecordingModule) {
              stopPlayback()
              return 0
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
          return 0
        }
        return next
      })

      drawFrame(activeCourse, activeModule, activeStep, stepElapsedSec, courseElapsedSec, courseTotalSec)
      rafRef.current = requestAnimationFrame(tick)
    }

    rafRef.current = requestAnimationFrame(tick)
    return () => {
      if (rafRef.current !== null) cancelAnimationFrame(rafRef.current)
    }
  }, [
    isPlaying,
    playerMode,
    playbackSpeed,
    activeCourse,
    activeModule,
    activeStep,
    activeModuleIdx,
    activeStepIdx,
    stepElapsedSec,
    courseElapsedSec,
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
      startSubtleStudyScore(false)
      spokenKeyRef.current = ""
      setIsPlaying(true)
    }
  }

  const handleExportCurrentModuleVideo = () => {
    stopPlayback()
    silenceOtherPageMedia()
    setPlayerMode("masterclass")
    setActiveStepIdx(0)
    setStepElapsedSec(0)
    setExportStatus(`Recording Module ${activeModule.moduleNumber} (${activeModule.title}) to .webm video...`)

    const audioStream = startSubtleStudyScore(true)
    if (canvasRef.current && typeof MediaRecorder !== "undefined") {
      try {
        const streamTracks: MediaStreamTrack[] = [...canvasRef.current.captureStream(24).getVideoTracks()]
        if (audioStream) streamTracks.push(...audioStream.getAudioTracks())
        const combined = new MediaStream(streamTracks)
        const mime = MediaRecorder.isTypeSupported("video/webm;codecs=vp9,opus")
          ? "video/webm;codecs=vp9,opus"
          : "video/webm"
        const rec = new MediaRecorder(combined, { mimeType: mime })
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
            setExportStatus(
              `Saved Module ${activeModule.moduleNumber} video (${(blob.size / (1024 * 1024)).toFixed(2)} MB .webm)!`
            )
          }
          setIsRecordingModule(false)
        }
        mediaRecorderRef.current = rec
        rec.start(250)
        setIsRecordingModule(true)
        setIsPlaying(true)
      } catch {
        setExportStatus("Live playback started (MediaRecorder unavailable in this browser).")
        setIsPlaying(true)
      }
    }
  }

  const handleSelectCourse = (course: ProfessionMasterclassCourse) => {
    stopPlayback()
    setActiveCourseId(course.id)
    setActiveModuleIdx(0)
    setActiveStepIdx(0)
    setStepElapsedSec(0)
    setSelectedQuizChoice(null)
    setQuizSubmitted(false)
    setExportStatus(null)
  }

  const handleJumpModule = (modIdx: number, autoStart = false) => {
    const wasPlaying = isPlaying
    stopPlayback()
    setActiveModuleIdx(modIdx)
    setActiveStepIdx(0)
    setStepElapsedSec(0)
    setSelectedQuizChoice(null)
    setQuizSubmitted(false)
    if (autoStart || wasPlaying) {
      silenceOtherPageMedia()
      setPlayerMode("masterclass")
      startSubtleStudyScore(false)
      setIsPlaying(true)
    }
  }

  const handleJumpStep = (stepIdx: number) => {
    const wasPlaying = isPlaying
    if (wasPlaying && typeof window !== "undefined" && "speechSynthesis" in window) {
      window.speechSynthesis.cancel()
    }
    spokenKeyRef.current = ""
    setActiveStepIdx(stepIdx)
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
          setActiveModuleIdx(mi)
          setActiveStepIdx(si)
          setStepElapsedSec(Math.max(0, targetSec - acc))
          return
        }
        acc += dur
      }
    }
  }

  const courseCompletedCount = activeCourse.modules.filter((m) =>
    completedModuleIds.includes(m.id)
  ).length
  const coursePct = Math.round((courseCompletedCount / activeCourse.modules.length) * 100)

  return (
    <section
      data-testid="connectln-masterclass-video-academy"
      className="w-full rounded-2xl border border-zinc-800 bg-[#070C17] text-white shadow-2xl overflow-hidden"
    >
      {/* Hidden Kling 4.0 Looping B-Roll Source for HD Canvas Compositing */}
      <video
        ref={brollVideoRef}
        muted
        loop
        playsInline
        crossOrigin="anonymous"
        preload="auto"
        className="hidden"
      />

      {/* Top Cinema Academy Header */}
      <div className="flex flex-wrap items-center justify-between gap-2 border-b border-white/10 bg-gradient-to-r from-[#0B1426] via-[#101C34] to-[#0D1A2B] px-4 py-3">
        <div className="flex items-center gap-2.5 min-w-0">
          <span className="inline-flex items-center gap-1.5 rounded-full bg-amber-500/20 border border-amber-400/40 px-2.5 py-0.5 text-[10px] font-black uppercase tracking-wider text-amber-300 shrink-0">
            <GraduationCap className="h-3.5 w-3.5" />
            <span>30–60 Min Step-by-Step Video Academy</span>
          </span>
          <span className="text-xs sm:text-sm font-extrabold text-white truncate">
            {activeCourse.serialPlate} · {activeCourse.title}
          </span>
        </div>

        <div className="flex items-center gap-1.5 shrink-0 flex-wrap">
          <button
            type="button"
            data-testid="masterclass-mode-full-btn"
            onClick={() => setPlayerMode("masterclass")}
            className={`rounded-full px-3 py-1 text-[11px] font-extrabold transition cursor-pointer ${
              playerMode === "masterclass"
                ? "bg-amber-400 text-slate-950 shadow"
                : "bg-white/5 text-slate-300 hover:bg-white/10"
            }`}
          >
            🎓 Full {activeCourse.totalDurationMin}-Min Step-by-Step Video
          </button>
          <button
            type="button"
            data-testid="masterclass-mode-preview-btn"
            onClick={() => {
              stopPlayback()
              setPlayerMode("doc_mp4")
            }}
            className={`rounded-full px-3 py-1 text-[11px] font-extrabold transition cursor-pointer ${
              playerMode === "doc_mp4"
                ? "bg-sky-500 text-slate-950 shadow"
                : "bg-white/5 text-slate-300 hover:bg-white/10"
            }`}
          >
            🎬 35s Field Documentary (HD MP4)
          </button>
        </div>
      </div>

      {/* Main Split Cinema Classroom: Left Video Theater + Right 8-Module Timestamp Syllabus */}
      <div className="grid grid-cols-1 lg:grid-cols-12">
        {/* LEFT 8 COLS: VIDEO STAGE + CONTROLS + STEP MANUAL */}
        <div className="lg:col-span-8 p-3 sm:p-4 space-y-3 border-b lg:border-b-0 lg:border-r border-white/10">
          {playerMode === "masterclass" ? (
            <>
              {/* HD 16:9 Broadcast Teaching Canvas */}
              <div className="relative rounded-xl border border-white/15 bg-black overflow-hidden aspect-video">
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
                    className="absolute inset-0 bg-black/35 hover:bg-black/20 flex flex-col items-center justify-center gap-2 transition cursor-pointer group"
                  >
                    <span className="h-16 w-16 rounded-full bg-amber-400 group-hover:scale-105 transition-transform flex items-center justify-center shadow-2xl">
                      <Play className="h-7 w-7 fill-slate-950 text-slate-950 ml-1" />
                    </span>
                    <span className="rounded-full bg-black/80 border border-white/20 px-4 py-1 text-xs font-extrabold text-white">
                      Start Full {activeCourse.totalDurationMin}-Minute Step-by-Step Class (Module {activeModule.moduleNumber} · Step {activeStep.stepNumber})
                    </span>
                  </button>
                )}
                {isRecordingModule && (
                  <span className="absolute top-3 right-3 inline-flex items-center gap-1.5 rounded-full bg-red-600 px-3 py-1 text-[10.5px] font-black text-white animate-pulse">
                    <span className="h-2 w-2 rounded-full bg-white" />
                    <span>RECORDING MODULE {activeModule.moduleNumber}</span>
                  </span>
                )}
              </div>

              {/* Clickable 42–60 Minute Full Course Timeline Scrubber */}
              <div className="space-y-1">
                <div
                  onClick={handleScrubCourseTimeline}
                  data-testid="masterclass-timeline-scrubber"
                  className="relative h-2.5 w-full rounded-full bg-white/15 hover:bg-white/25 cursor-pointer overflow-hidden"
                  title="Click anywhere to jump across the full 42–60 minute course"
                >
                  <div
                    className="h-full rounded-full transition-all duration-150"
                    style={{
                      width: `${Math.min(100, (courseElapsedSec / courseTotalSec) * 100)}%`,
                      backgroundColor: activeCourse.accentColor,
                    }}
                  />
                </div>
                <div className="flex items-center justify-between text-[10.5px] font-mono text-slate-400">
                  <span>
                    {formatClock(courseElapsedSec)} / {formatClock(courseTotalSec)} ({activeCourse.totalDurationMin} Min Full Course)
                  </span>
                  <span>
                    Module {activeModule.moduleNumber}/{activeCourse.modules.length} · Step {activeStep.stepNumber} ({activeStep.visualMode.replace("_", " ")})
                  </span>
                </div>
              </div>

              {/* Transport, Speed, Single-Voice Audio & Module Video Export Bar */}
              <div className="flex flex-wrap items-center justify-between gap-2 rounded-xl border border-white/10 bg-[#0C1425] p-2.5">
                <div className="flex flex-wrap items-center gap-1.5">
                  <button
                    type="button"
                    data-testid="masterclass-play-toggle-btn"
                    onClick={handleTogglePlay}
                    className="inline-flex items-center gap-1.5 rounded-full bg-amber-400 hover:bg-amber-300 px-3.5 py-1.5 text-xs font-black text-slate-950 transition cursor-pointer"
                  >
                    {isPlaying ? (
                      <>
                        <Pause className="h-3.5 w-3.5 fill-slate-950" />
                        <span>Pause</span>
                      </>
                    ) : (
                      <>
                        <Play className="h-3.5 w-3.5 fill-slate-950" />
                        <span>Play Class</span>
                      </>
                    )}
                  </button>

                  <button
                    type="button"
                    onClick={() => {
                      if (activeStepIdx > 0) handleJumpStep(activeStepIdx - 1)
                      else if (activeModuleIdx > 0) handleJumpModule(activeModuleIdx - 1)
                    }}
                    className="rounded-full bg-white/5 hover:bg-white/10 p-1.5 text-slate-200 cursor-pointer"
                    title="Previous Step"
                  >
                    <SkipBack className="h-3.5 w-3.5" />
                  </button>
                  <button
                    type="button"
                    onClick={() => {
                      if (activeStepIdx < activeModule.steps.length - 1) handleJumpStep(activeStepIdx + 1)
                      else if (activeModuleIdx < activeCourse.modules.length - 1)
                        handleJumpModule(activeModuleIdx + 1)
                    }}
                    className="rounded-full bg-white/5 hover:bg-white/10 p-1.5 text-slate-200 cursor-pointer"
                    title="Next Step"
                  >
                    <SkipForward className="h-3.5 w-3.5" />
                  </button>

                  {/* Playback Speed Pills */}
                  <div className="inline-flex items-center rounded-full border border-white/10 bg-[#070C17] p-0.5 ml-1">
                    {[0.75, 1, 1.25, 1.5].map((spd) => (
                      <button
                        key={spd}
                        type="button"
                        onClick={() => setPlaybackSpeed(spd)}
                        className={`rounded-full px-2 py-0.5 text-[10px] font-mono font-bold transition cursor-pointer ${
                          playbackSpeed === spd
                            ? "bg-sky-500 text-slate-950"
                            : "text-slate-400 hover:text-white"
                        }`}
                      >
                        {spd}x
                      </button>
                    ))}
                  </div>
                </div>

                <div className="flex flex-wrap items-center gap-1.5">
                  <button
                    type="button"
                    onClick={() => {
                      if (voiceEnabled && typeof window !== "undefined" && "speechSynthesis" in window) {
                        window.speechSynthesis.cancel()
                      }
                      setVoiceEnabled((v) => !v)
                    }}
                    className={`inline-flex items-center gap-1 rounded-full px-2.5 py-1 text-[10.5px] font-bold border cursor-pointer ${
                      voiceEnabled
                        ? "border-emerald-400/50 bg-emerald-500/15 text-emerald-200"
                        : "border-white/10 bg-white/5 text-slate-400"
                    }`}
                  >
                    {voiceEnabled ? <Volume2 className="h-3 w-3" /> : <VolumeX className="h-3 w-3" />}
                    <span>Single Voice</span>
                  </button>

                  <button
                    type="button"
                    onClick={() => setStudyScoreEnabled((s) => !s)}
                    className={`inline-flex items-center gap-1 rounded-full px-2.5 py-1 text-[10.5px] font-bold border cursor-pointer ${
                      studyScoreEnabled
                        ? "border-amber-400/50 bg-amber-500/15 text-amber-200"
                        : "border-white/10 bg-white/5 text-slate-400"
                    }`}
                  >
                    <Music className="h-3 w-3" />
                    <span>Score</span>
                  </button>

                  <button
                    type="button"
                    disabled={isRecordingModule}
                    onClick={handleExportCurrentModuleVideo}
                    className="inline-flex items-center gap-1 rounded-full bg-emerald-600 hover:bg-emerald-500 disabled:opacity-60 px-3 py-1 text-[10.5px] font-extrabold text-white transition cursor-pointer"
                  >
                    {isRecordingModule ? (
                      <>
                        <Loader2 className="h-3 w-3 animate-spin" />
                        <span>Recording...</span>
                      </>
                    ) : (
                      <>
                        <Download className="h-3 w-3" />
                        <span>Save Module Video</span>
                      </>
                    )}
                  </button>
                </div>
              </div>

              {exportStatus && (
                <div className="rounded-lg border border-sky-500/30 bg-sky-950/40 px-3 py-1.5 text-[11px] text-sky-200">
                  {exportStatus}
                </div>
              )}

              {/* Active Module 5-Step Strip */}
              <div className="grid grid-cols-1 sm:grid-cols-5 gap-1.5">
                {activeModule.steps.map((st, idx) => {
                  const active = idx === activeStepIdx
                  return (
                    <button
                      key={st.stepNumber}
                      type="button"
                      onClick={() => handleJumpStep(idx)}
                      className={`text-left rounded-lg border p-2 transition cursor-pointer ${
                        active
                          ? "border-amber-400 bg-amber-500/15 text-white"
                          : "border-white/10 bg-[#0B1324] text-slate-300 hover:border-sky-400/40"
                      }`}
                    >
                      <div className="flex items-center justify-between text-[9.5px] font-mono text-amber-300 font-bold">
                        <span>STEP {st.stepNumber}</span>
                        <span>{formatClock(st.durationSec)}</span>
                      </div>
                      <p className="text-[10.5px] font-bold leading-tight mt-0.5 line-clamp-2">
                        {st.title}
                      </p>
                    </button>
                  )
                })}
              </div>
            </>
          ) : (
            /* Pre-Rendered HD 720p Single-Voice Documentary MP4 Preview */
            <div className="space-y-2.5">
              <div className="relative rounded-xl border border-white/15 bg-black overflow-hidden aspect-video">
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
              <div className="flex flex-wrap items-center justify-between gap-2 rounded-xl border border-white/10 bg-[#0C1425] px-3.5 py-2.5">
                <p className="text-xs font-bold text-slate-200">
                  Watching 35-second HD Field Documentary Overview — switch back to{" "}
                  <strong className="text-amber-300">Full {activeCourse.totalDurationMin}-Min Step-by-Step Video</strong>{" "}
                  for the complete 8-module hands-on course!
                </p>
                <a
                  href={activeCourse.docPreviewMp4Url}
                  download={`${activeCourse.serialPlate.toLowerCase()}-overview.mp4`}
                  className="inline-flex items-center gap-1 rounded-full bg-emerald-600 hover:bg-emerald-500 px-3 py-1 text-[11px] font-extrabold text-white"
                >
                  <Download className="h-3 w-3" />
                  <span>Download Overview MP4</span>
                </a>
              </div>
            </div>
          )}

          {/* Comprehensive Step-by-Step Field Manual, Practice Lab & Module Quiz */}
          <div className="rounded-xl border border-white/10 bg-[#0B1324] p-3.5 space-y-3">
            <div className="flex flex-wrap items-start justify-between gap-2">
              <div>
                <span className="text-[10px] font-black uppercase tracking-wider text-amber-300 flex items-center gap-1.5">
                  <BookOpen className="h-3.5 w-3.5" />
                  <span>
                    Module {activeModule.moduleNumber} Field Manual · Step {activeStep.stepNumber} Walkthrough
                  </span>
                </span>
                <h3 className="text-sm sm:text-base font-black text-white mt-0.5">
                  {activeModule.title}
                </h3>
                <p className="text-xs text-slate-300 mt-0.5">{activeModule.objective}</p>
              </div>
              <span className="rounded-full bg-white/5 border border-white/10 px-2.5 py-1 text-[10px] font-mono text-sky-300 shrink-0">
                {activeCourse.instructorName}
              </span>
            </div>

            {/* Active Step Detailed Written Lecture + Specs */}
            <div className="rounded-lg border border-white/10 bg-[#070C17] p-3 space-y-2">
              <p className="text-xs leading-relaxed text-slate-200">{activeStep.lectureScript}</p>
              <div className="grid grid-cols-1 sm:grid-cols-3 gap-2 pt-1 text-[11px]">
                <div className="rounded-lg bg-sky-500/10 border border-sky-400/25 p-2">
                  <div className="text-[9.5px] font-black uppercase text-sky-300">{activeStep.specLabel}</div>
                  <div className="font-bold text-white mt-0.5">{activeStep.specValue}</div>
                </div>
                <div className="rounded-lg bg-amber-500/10 border border-amber-400/25 p-2">
                  <div className="text-[9.5px] font-black uppercase text-amber-300 flex items-center gap-1">
                    <ShieldCheck className="h-3 w-3" />
                    <span>Safety Gate</span>
                  </div>
                  <div className="font-semibold text-amber-100 mt-0.5">{activeStep.safetyRule}</div>
                </div>
                <div className="rounded-lg bg-emerald-500/10 border border-emerald-400/25 p-2">
                  <div className="text-[9.5px] font-black uppercase text-emerald-300 flex items-center gap-1">
                    <Wrench className="h-3 w-3" />
                    <span>Tools Required</span>
                  </div>
                  <div className="font-semibold text-emerald-100 mt-0.5">{activeStep.toolsRequired}</div>
                </div>
              </div>
            </div>

            {/* Hands-On Practice Lab + Module Verification Quiz */}
            <div className="grid grid-cols-1 md:grid-cols-2 gap-3">
              <div className="rounded-lg border border-white/10 bg-[#070C17] p-3 space-y-1.5">
                <div className="text-[10.5px] font-black uppercase tracking-wider text-sky-300 flex items-center gap-1.5">
                  <Sparkles className="h-3.5 w-3.5" />
                  <span>Hands-On Practice Drill (Module {activeModule.moduleNumber})</span>
                </div>
                <p className="text-xs text-slate-200 leading-relaxed">{activeModule.practiceDrill}</p>
                <div className="pt-1 flex flex-wrap gap-1">
                  {activeCourse.standardsCovered.map((std) => (
                    <span
                      key={std}
                      className="rounded-md bg-white/5 border border-white/10 px-2 py-0.5 text-[9.5px] font-mono text-slate-300"
                    >
                      {std}
                    </span>
                  ))}
                </div>
              </div>

              <div className="rounded-lg border border-white/10 bg-[#070C17] p-3 space-y-2">
                <div className="text-[10.5px] font-black uppercase tracking-wider text-amber-300 flex items-center justify-between gap-2">
                  <span>Module {activeModule.moduleNumber} Mastery Check</span>
                  {completedModuleIds.includes(activeModule.id) && (
                    <span className="text-emerald-400 flex items-center gap-1">
                      <CheckCircle2 className="h-3.5 w-3.5" /> Passed
                    </span>
                  )}
                </div>
                <p className="text-[11.5px] font-bold text-white leading-snug">
                  {activeModule.quizQuestion}
                </p>
                <div className="space-y-1">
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
                        className={`w-full text-left rounded-lg border px-2.5 py-1.5 text-[11px] transition cursor-pointer ${
                          quizSubmitted && isRight
                            ? "border-emerald-400 bg-emerald-500/20 text-emerald-100 font-bold"
                            : quizSubmitted && chosen && !isRight
                            ? "border-rose-400 bg-rose-500/20 text-rose-100"
                            : "border-white/10 bg-white/5 text-slate-200 hover:border-sky-400/50"
                        }`}
                      >
                        {opt}
                      </button>
                    )
                  })}
                </div>
                {quizSubmitted && (
                  <p className="text-[10.5px] text-emerald-300 leading-snug pt-0.5">
                    ✓ {activeModule.quizExplanation}
                  </p>
                )}
              </div>
            </div>
          </div>
        </div>

        {/* RIGHT 4 COLS: INTERACTIVE 8-MODULE COURSE SYLLABUS (00:00 → 42:00–60:00) */}
        <div className="lg:col-span-4 p-3 sm:p-4 bg-[#09101E] flex flex-col justify-between gap-3">
          <div className="space-y-2.5">
            <div className="flex items-center justify-between gap-2">
              <div>
                <span className="text-[10.5px] font-black uppercase tracking-wider text-sky-300 flex items-center gap-1.5">
                  <Layers className="h-3.5 w-3.5" />
                  <span>Full Video Syllabus ({activeCourse.totalDurationMin} Min)</span>
                </span>
                <p className="text-[11px] text-slate-400 mt-0.5">
                  {activeCourse.modules.length} Chapters · {activeCourse.modules.length * 5} Step-by-Step Drills
                </p>
              </div>
              <div className="text-right">
                <span className="text-xs font-black text-emerald-400">{coursePct}%</span>
                <p className="text-[9.5px] font-mono text-slate-400">
                  {courseCompletedCount}/{activeCourse.modules.length} Done
                </p>
              </div>
            </div>

            {/* Course Progress Bar */}
            <div className="h-1.5 w-full rounded-full bg-white/10 overflow-hidden">
              <div
                className="h-full rounded-full bg-emerald-400 transition-all"
                style={{ width: `${coursePct}%` }}
              />
            </div>

            {/* 8 Timestamped Modules */}
            <div className="space-y-1.5 max-h-[520px] overflow-y-auto pr-1">
              {activeCourse.modules.map((mod, idx) => {
                const isActive = idx === activeModuleIdx
                const isDone = completedModuleIds.includes(mod.id)
                return (
                  <button
                    key={mod.id}
                    type="button"
                    data-testid={`masterclass-module-btn-${idx + 1}`}
                    onClick={() => handleJumpModule(idx, true)}
                    className={`w-full text-left rounded-xl border p-2.5 transition cursor-pointer flex items-start gap-2.5 ${
                      isActive
                        ? "border-amber-400 bg-[#142038] shadow"
                        : "border-white/10 bg-[#0D1628] hover:border-sky-400/50"
                    }`}
                  >
                    <span
                      className={`mt-0.5 h-6 w-6 rounded-full flex items-center justify-center text-[10.5px] font-black shrink-0 ${
                        isDone
                          ? "bg-emerald-500 text-slate-950"
                          : isActive
                          ? "bg-amber-400 text-slate-950"
                          : "bg-white/10 text-slate-300"
                      }`}
                    >
                      {isDone ? "✓" : mod.moduleNumber}
                    </span>
                    <div className="min-w-0 flex-1">
                      <div className="flex items-center justify-between gap-2">
                        <span className="text-[10px] font-mono font-bold text-amber-300">
                          {mod.timestampStart} · {mod.durationMin} min
                        </span>
                        <span className="text-[9.5px] font-mono text-slate-400">5 steps</span>
                      </div>
                      <p className="text-xs font-extrabold text-white leading-snug mt-0.5">
                        {mod.title}
                      </p>
                      <p className="text-[10.5px] text-slate-400 line-clamp-1 mt-0.5">
                        {mod.objective}
                      </p>
                    </div>
                    <ChevronRight className="h-4 w-4 text-slate-500 shrink-0 mt-1" />
                  </button>
                )
              })}
            </div>
          </div>

          {/* Career Outcome & Certificate Claim Box */}
          <div className="rounded-xl border border-amber-400/30 bg-amber-500/10 p-3 space-y-2">
            <div className="flex items-center gap-1.5 text-[10.5px] font-black uppercase text-amber-300">
              <Award className="h-3.5 w-3.5" />
              <span>Verified Career Outcome</span>
            </div>
            <p className="text-[11px] text-amber-100 leading-snug">{activeCourse.careerOutcome}</p>
            {onClaimCertificate && (
              <button
                type="button"
                onClick={() =>
                  onClaimCertificate(`${activeCourse.serialPlate}: ${activeCourse.title} (${activeCourse.totalDurationMin} Min)`)
                }
                className="w-full rounded-lg bg-amber-400 hover:bg-amber-300 py-1.5 text-[11px] font-black text-slate-950 transition cursor-pointer"
              >
                🏆 Add Verified Masterclass Certificate to Profile
              </button>
            )}
          </div>
        </div>
      </div>

      {/* BOTTOM BROWSE SHELF: ALL 12 FULL 42–60 MINUTE PROFESSION VIDEO MASTERCLASSES */}
      <div className="border-t border-white/10 bg-[#060B15] p-3 sm:p-4 space-y-3">
        <div className="flex flex-wrap items-center justify-between gap-2">
          <div className="flex items-center gap-2">
            <Film className="h-4 w-4 text-amber-400" />
            <h4 className="text-xs sm:text-sm font-black text-white">
              All {PROFESSION_MASTERCLASS_COURSES.length} Full-Length Profession Masterclasses (42–60 Min Each)
            </h4>
          </div>
          <div className="flex items-center gap-1.5 overflow-x-auto pb-0.5">
            {MASTERCLASS_CATEGORY_GROUPS.map((grp) => (
              <button
                key={grp}
                type="button"
                onClick={() => setSelectedCategory(grp)}
                className={`rounded-full px-2.5 py-1 text-[10.5px] font-bold border transition shrink-0 cursor-pointer ${
                  selectedCategory === grp
                    ? "border-sky-400 bg-sky-500/20 text-sky-200"
                    : "border-white/10 bg-white/5 text-slate-400 hover:text-white"
                }`}
              >
                {grp}
              </button>
            ))}
          </div>
        </div>

        <div className="grid grid-cols-1 sm:grid-cols-2 md:grid-cols-3 lg:grid-cols-4 gap-2.5">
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
                    ? "border-amber-400 bg-[#13203A] shadow-[0_0_20px_rgba(245,158,11,0.18)]"
                    : "border-white/10 bg-[#0C1425] hover:border-sky-400/50"
                }`}
              >
                <div className="relative aspect-video bg-black overflow-hidden">
                  <img
                    src={course.posterUrl}
                    alt={course.title}
                    className="w-full h-full object-cover group-hover:scale-105 transition-transform duration-300"
                  />
                  <div className="absolute inset-0 bg-gradient-to-t from-black/80 via-black/25 to-transparent flex items-center justify-center">
                    <span className="h-8 w-8 rounded-full bg-black/75 border border-white/40 flex items-center justify-center">
                      <Play className="h-3.5 w-3.5 fill-white text-white ml-0.5" />
                    </span>
                  </div>
                  <span className="absolute top-1.5 left-1.5 rounded bg-black/80 px-1.5 py-0.5 text-[9px] font-mono font-bold text-amber-300">
                    {course.serialPlate}
                  </span>
                  <span className="absolute bottom-1.5 right-1.5 rounded bg-black/85 border border-white/15 px-1.5 py-0.5 text-[9.5px] font-mono font-bold text-white flex items-center gap-1">
                    <Clock className="h-2.5 w-2.5 text-amber-400" />
                    <span>{course.totalDurationMin}m</span>
                  </span>
                </div>
                <div className="p-2.5">
                  <p className="text-[11.5px] font-extrabold text-white line-clamp-1">
                    {course.title}
                  </p>
                  <p className="text-[10px] text-slate-400 line-clamp-1 mt-0.5">
                    {course.instructorName} · {course.modules.length} Modules
                  </p>
                </div>
              </button>
            )
          })}
        </div>
      </div>
    </section>
  )
}
