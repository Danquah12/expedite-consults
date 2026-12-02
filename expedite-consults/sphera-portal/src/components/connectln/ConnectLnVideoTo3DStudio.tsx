"use client"

import React, { useState, useRef, useEffect, useCallback } from "react"
import {
  Upload,
  Play,
  Pause,
  RotateCcw,
  Download,
  Share2,
  Sparkles,
  Box,
  Layers,
  Activity,
  ZoomIn,
  ZoomOut,
  CheckCircle2,
} from "lucide-react"

type Render3DMode = "point_cloud" | "wireframe_mesh" | "motion_ribbon" | "lidar_depth"

interface Demo3DScenePreset {
  id: string
  label: string
  profession: string
  description: string
  accentA: string
  accentB: string
  shapeKind: "welder_arc" | "timber_joint" | "ev_motor" | "surgical_arm"
}

const DEMO_3D_PRESETS: Demo3DScenePreset[] = [
  {
    id: "welder_arc",
    label: "🔥 Welder Arc Motion",
    profession: "Structural Welding",
    description: "Extracts 3D torch trajectory & steel bead topography from shop video.",
    accentA: "#F97316",
    accentB: "#38BDF8",
    shapeKind: "welder_arc",
  },
  {
    id: "timber_joint",
    label: "🔨 Timber Joinery 3D",
    profession: "Master Carpentry",
    description: "Reconstructs mortise-and-tenon beam volume & saw pass motion path.",
    accentA: "#E6C687",
    accentB: "#22C55E",
    shapeKind: "timber_joint",
  },
  {
    id: "ev_motor",
    label: "⚡ 800V EV Stator Scan",
    profession: "Auto & EV Diagnostics",
    description: "Maps rotating stator depth field & high-voltage rotor vibration trail.",
    accentA: "#38BDF8",
    accentB: "#A855F7",
    shapeKind: "ev_motor",
  },
  {
    id: "surgical_arm",
    label: "🩺 Surgical Tool Path",
    profession: "Clinical & Surgical",
    description: "Captures precision laparoscopic motion ribbon in 3D space.",
    accentA: "#10B981",
    accentB: "#06B6D4",
    shapeKind: "surgical_arm",
  },
]

interface VoxelPoint {
  x: number
  y: number
  z: number
  r: number
  g: number
  b: number
  motion: number
}

interface ConnectLnVideoTo3DStudioProps {
  compactPreview?: boolean
  onPublishSnapshotToFeed?: (payload: { title: string; summary: string; imageDataUrl: string }) => void
}

export function ConnectLnVideoTo3DStudio({
  compactPreview = false,
  onPublishSnapshotToFeed,
}: ConnectLnVideoTo3DStudioProps) {
  const [renderMode, setRenderMode] = useState<Render3DMode>("point_cloud")
  const [activePresetId, setActivePresetId] = useState<string>("welder_arc")
  const [uploadedVideoUrl, setUploadedVideoUrl] = useState<string | null>(null)
  const [uploadedFileName, setUploadedFileName] = useState<string>("")
  const [isPlaying, setIsPlaying] = useState<boolean>(true)
  const [autoOrbit, setAutoOrbit] = useState<boolean>(true)
  const [depthScale, setDepthScale] = useState<number>(1.65)
  const [zoom, setZoom] = useState<number>(1.0)
  const [yaw, setYaw] = useState<number>(0.55)
  const [pitch, setPitch] = useState<number>(0.38)
  const [vertexCount, setVertexCount] = useState<number>(1920)
  const [motionTrailCount, setMotionTrailCount] = useState<number>(48)
  const [statusNotice, setStatusNotice] = useState<string | null>(null)

  const displayCanvasRef = useRef<HTMLCanvasElement | null>(null)
  const videoRef = useRef<HTMLVideoElement | null>(null)
  const analysisCanvasRef = useRef<HTMLCanvasElement | null>(null)
  const prevLumaRef = useRef<Float32Array | null>(null)
  const latestGridRef = useRef<{ cols: number; rows: number; points: VoxelPoint[] }>({
    cols: 0,
    rows: 0,
    points: [],
  })
  const motionTrailHistoryRef = useRef<Array<{ x: number; y: number; z: number }>>([])
  const dragRef = useRef<{ active: boolean; lastX: number; lastY: number }>({
    active: false,
    lastX: 0,
    lastY: 0,
  })
  const yawRef = useRef<number>(yaw)
  const pitchRef = useRef<number>(pitch)
  const zoomRef = useRef<number>(zoom)
  const depthRef = useRef<number>(depthScale)
  const modeRef = useRef<Render3DMode>(renderMode)
  const autoOrbitRef = useRef<boolean>(autoOrbit)
  const isPlayingRef = useRef<boolean>(isPlaying)
  const presetRef = useRef<Demo3DScenePreset>(DEMO_3D_PRESETS[0])

  yawRef.current = yaw
  pitchRef.current = pitch
  zoomRef.current = zoom
  depthRef.current = depthScale
  modeRef.current = renderMode
  autoOrbitRef.current = autoOrbit
  isPlayingRef.current = isPlaying
  presetRef.current = DEMO_3D_PRESETS.find((p) => p.id === activePresetId) || DEMO_3D_PRESETS[0]

  useEffect(() => {
    return () => {
      if (uploadedVideoUrl) URL.revokeObjectURL(uploadedVideoUrl)
    }
  }, [uploadedVideoUrl])

  const handleVideoFileSelect = (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0]
    if (!file) return
    if (uploadedVideoUrl) URL.revokeObjectURL(uploadedVideoUrl)
    const nextUrl = URL.createObjectURL(file)
    setUploadedVideoUrl(nextUrl)
    setUploadedFileName(file.name)
    prevLumaRef.current = null
    motionTrailHistoryRef.current = []
    setIsPlaying(true)
    setStatusNotice(`✓ Loaded "${file.name}" — extracting live 3D depth map & motion trails!`)
    setTimeout(() => setStatusNotice(null), 4500)
  }

  const handleClearUpload = () => {
    if (uploadedVideoUrl) URL.revokeObjectURL(uploadedVideoUrl)
    setUploadedVideoUrl(null)
    setUploadedFileName("")
    prevLumaRef.current = null
    motionTrailHistoryRef.current = []
  }

  // Synthesize rich procedural 3D depth+motion surface when no custom file is uploaded yet
  const buildDemoFramePoints = useCallback((timeSec: number, preset: Demo3DScenePreset) => {
    const cols = 48
    const rows = 36
    const points: VoxelPoint[] = []

    for (let ry = 0; ry < rows; ry++) {
      const ny = (ry / (rows - 1)) * 2 - 1 // -1..1
      for (let rx = 0; rx < cols; rx++) {
        const nx = (rx / (cols - 1)) * 2 - 1 // -1..1
        const dist = Math.sqrt(nx * nx + ny * ny)
        let z = 0
        let motion = 0
        let r = 56
        let g = 189
        let b = 248

        if (preset.shapeKind === "welder_arc") {
          const beam = Math.abs(ny) < 0.34 ? 0.55 - Math.abs(ny) * 0.9 : 0.05
          const weldBead = Math.exp(-Math.pow((ny - Math.sin(nx * 4.5 + timeSec * 1.4) * 0.14) * 7, 2)) * 0.72
          const arcX = Math.sin(timeSec * 1.2) * 0.7
          const arcGlow = Math.exp(-((nx - arcX) ** 2 + ny ** 2) * 14)
          z = beam + weldBead + arcGlow * 0.65
          motion = arcGlow
          r = Math.min(255, Math.round(65 + arcGlow * 190 + weldBead * 140))
          g = Math.min(255, Math.round(115 + arcGlow * 125 + weldBead * 55))
          b = Math.min(255, Math.round(180 + (1 - arcGlow) * 65))
        } else if (preset.shapeKind === "timber_joint") {
          const inBeamX = Math.abs(ny) < 0.38 ? 0.55 : 0
          const inBeamY = Math.abs(nx) < 0.28 ? 0.42 : 0
          const mortise = Math.abs(nx) < 0.14 && Math.abs(ny) < 0.18 ? 0.45 : 0
          const wave = Math.sin(nx * 5 + timeSec * 1.1) * 0.08
          z = Math.max(inBeamX, inBeamY) + mortise + wave
          motion = Math.exp(-Math.pow(nx - Math.cos(timeSec) * 0.55, 2) * 18) * 0.85
          r = Math.round(186 + z * 58)
          g = Math.round(145 + z * 55)
          b = Math.round(88 + motion * 120)
        } else if (preset.shapeKind === "ev_motor") {
          const ring = Math.exp(-Math.pow((dist - 0.58) * 6.5, 2)) * 0.95
          const teeth = Math.sin(Math.atan2(ny, nx) * 12 + timeSec * 2.2) * 0.22 * ring
          const core = dist < 0.24 ? 0.65 : 0
          z = ring + teeth + core
          motion = Math.abs(teeth) * 3.5
          r = Math.round(45 + motion * 140 + core * 110)
          g = Math.round(150 + ring * 90)
          b = Math.round(235 + core * 20)
        } else {
          // surgical_arm
          const wave1 = Math.sin(nx * 4.2 + timeSec * 1.5) * Math.cos(ny * 3.6 - timeSec) * 0.48
          const dome = Math.max(0, 0.72 - dist * 0.78)
          z = dome + wave1 * 0.55
          motion = Math.exp(-((nx - Math.sin(timeSec * 1.3) * 0.5) ** 2 + (ny - Math.cos(timeSec * 1.1) * 0.4) ** 2) * 12)
          r = Math.round(20 + motion * 90)
          g = Math.round(185 + z * 60)
          b = Math.round(170 + dome * 75)
        }

        points.push({ x: nx, y: ny, z, r, g, b, motion })
      }
    }

    // Add live 3D motion ribbon breadcrumb
    const t = timeSec
    const mx = Math.sin(t * 1.25) * 0.72
    const my = Math.cos(t * 0.95) * 0.42
    const mz = 0.58 + Math.sin(t * 2.1) * 0.28
    const hist = motionTrailHistoryRef.current
    hist.push({ x: mx, y: my, z: mz })
    if (hist.length > 56) hist.shift()

    return { cols, rows, points }
  }, [])

  // Extract REAL 3D depth heightfield & optical-flow motion vectors from uploaded <video> frames
  const extractFromUploadedVideo = useCallback(() => {
    const vid = videoRef.current
    if (!vid || vid.readyState < 2 || vid.videoWidth === 0) return null
    let ac = analysisCanvasRef.current
    if (!ac) {
      ac = document.createElement("canvas")
      ac.width = 52
      ac.height = 36
      analysisCanvasRef.current = ac
    }
    const actx = ac.getContext("2d", { willReadFrequently: true })
    if (!actx) return null

    const cols = ac.width
    const rows = ac.height
    actx.drawImage(vid, 0, 0, cols, rows)
    const imgData = actx.getImageData(0, 0, cols, rows).data
    const currLuma = new Float32Array(cols * rows)
    const prevLuma = prevLumaRef.current

    const points: VoxelPoint[] = []
    let motionSumX = 0
    let motionSumY = 0
    let motionSumZ = 0
    let motionWeight = 0

    for (let ry = 0; ry < rows; ry++) {
      const ny = (ry / (rows - 1)) * 2 - 1
      for (let rx = 0; rx < cols; rx++) {
        const nx = (rx / (cols - 1)) * 2 - 1
        const idx = ry * cols + rx
        const p = idx * 4
        const r = imgData[p]
        const g = imgData[p + 1]
        const b = imgData[p + 2]
        const luma = (0.299 * r + 0.587 * g + 0.114 * b) / 255
        currLuma[idx] = luma

        const delta = prevLuma ? Math.abs(luma - prevLuma[idx]) : 0
        const motion = Math.min(1, delta * 5.2)
        // Combine smooth center foreground prior + luminance relief + motion boost for rich 3D depth
        const radial = Math.max(0, 1 - Math.sqrt(nx * nx + ny * ny) * 0.65)
        const z = luma * 0.68 + radial * 0.28 + motion * 0.45

        if (motion > 0.25) {
          motionSumX += nx * motion
          motionSumY += ny * motion
          motionSumZ += z * motion
          motionWeight += motion
        }

        points.push({ x: nx, y: ny, z, r, g, b, motion })
      }
    }

    prevLumaRef.current = currLuma
    if (motionWeight > 0.4) {
      const hist = motionTrailHistoryRef.current
      hist.push({
        x: motionSumX / motionWeight,
        y: motionSumY / motionWeight,
        z: motionSumZ / motionWeight + 0.22,
      })
      if (hist.length > 64) hist.shift()
    }

    return { cols, rows, points }
  }, [])

  // Main 60fps interactive 3D projection & rendering loop
  useEffect(() => {
    let rafId = 0
    let frameCounter = 0

    const render = (nowMs: number) => {
      rafId = requestAnimationFrame(render)
      const canvas = displayCanvasRef.current
      if (!canvas) return
      const ctx = canvas.getContext("2d")
      if (!ctx) return

      const dpr = Math.min(2, window.devicePixelRatio || 1)
      const cssW = canvas.clientWidth || 640
      const cssH = canvas.clientHeight || 380
      if (canvas.width !== Math.round(cssW * dpr) || canvas.height !== Math.round(cssH * dpr)) {
        canvas.width = Math.round(cssW * dpr)
        canvas.height = Math.round(cssH * dpr)
      }

      ctx.save()
      ctx.scale(dpr, dpr)

      // Dark 3D Studio Void Background
      const grad = ctx.createRadialGradient(cssW * 0.5, cssH * 0.48, 20, cssW * 0.5, cssH * 0.5, cssW * 0.72)
      grad.addColorStop(0, "#13223E")
      grad.addColorStop(1, "#070B14")
      ctx.fillStyle = grad
      ctx.fillRect(0, 0, cssW, cssH)

      if (autoOrbitRef.current && !dragRef.current.active && isPlayingRef.current) {
        yawRef.current += 0.0085
      }

      // Extract frame data (real uploaded video OR live profession demo scene)
      const timeSec = nowMs * 0.001
      let grid = uploadedVideoUrl ? extractFromUploadedVideo() : null
      if (!grid) {
        if (isPlayingRef.current || latestGridRef.current.points.length === 0) {
          grid = buildDemoFramePoints(timeSec, presetRef.current)
        } else {
          grid = latestGridRef.current
        }
      }
      latestGridRef.current = grid

      frameCounter++
      if (frameCounter % 20 === 0) {
        setVertexCount(grid.points.length)
        setMotionTrailCount(motionTrailHistoryRef.current.length)
      }

      const cy = Math.cos(yawRef.current)
      const sy = Math.sin(yawRef.current)
      const cp = Math.cos(pitchRef.current)
      const sp = Math.sin(pitchRef.current)
      const scaleBase = Math.min(cssW, cssH) * 0.42 * zoomRef.current
      const dScale = depthRef.current * 0.55

      const project = (x: number, y: number, z: number) => {
        // Rotate around Y (yaw), then around X (pitch)
        const ez = (z - 0.35) * dScale
        const x1 = x * cy - ez * sy
        const z1 = x * sy + ez * cy
        const y2 = y * cp - z1 * sp
        const z2 = y * sp + z1 * cp
        const persp = 2.8 / Math.max(0.8, 2.8 - z2)
        return {
          sx: cssW * 0.5 + x1 * scaleBase * persp,
          sy: cssH * 0.52 + y2 * scaleBase * persp,
          zDepth: z2,
          persp,
        }
      }

      // Draw subtle 3D isometric base reference grid
      ctx.strokeStyle = "rgba(56, 189, 248, 0.14)"
      ctx.lineWidth = 1
      for (let g = -4; g <= 4; g++) {
        const u = g * 0.28
        const a = project(u, 0.95, -0.35)
        const b = project(u, -0.95, -0.35)
        ctx.beginPath()
        ctx.moveTo(a.sx, a.sy)
        ctx.lineTo(b.sx, b.sy)
        ctx.stroke()

        const c = project(-1.12, u * 0.85, -0.35)
        const d = project(1.12, u * 0.85, -0.35)
        ctx.beginPath()
        ctx.moveTo(c.sx, c.sy)
        ctx.lineTo(d.sx, d.sy)
        ctx.stroke()
      }

      const { cols, rows, points } = grid
      const projected = points.map((pt) => ({
        ...pt,
        ...project(pt.x * 1.15, pt.y * 0.85, pt.z),
      }))

      const activeMode = modeRef.current

      if (activeMode === "wireframe_mesh") {
        // 3D Architectural Triangulated Wireframe Mesh
        ctx.lineWidth = 0.85
        for (let ry = 0; ry < rows - 1; ry += 2) {
          for (let rx = 0; rx < cols - 1; rx += 2) {
            const p0 = projected[ry * cols + rx]
            const p1 = projected[ry * cols + Math.min(cols - 1, rx + 2)]
            const p2 = projected[Math.min(rows - 1, ry + 2) * cols + rx]
            const alpha = Math.min(0.9, Math.max(0.18, 0.25 + p0.z * 0.65))
            ctx.strokeStyle = `rgba(${p0.r}, ${p0.g}, ${p0.b}, ${alpha})`
            ctx.beginPath()
            ctx.moveTo(p0.sx, p0.sy)
            ctx.lineTo(p1.sx, p1.sy)
            ctx.lineTo(p2.sx, p2.sy)
            ctx.closePath()
            ctx.stroke()
          }
        }
      } else {
        // Depth-sorted 3D Voxels / Point Cloud / LiDAR Elevation
        const sorted = [...projected].sort((a, b) => a.zDepth - b.zDepth)
        for (let i = 0; i < sorted.length; i++) {
          const p = sorted[i]
          const size = Math.max(1.4, (activeMode === "motion_ribbon" ? 1.7 : 2.5) * p.persp)
          if (activeMode === "lidar_depth") {
            const hue = Math.round(190 + p.z * 110) % 360
            ctx.fillStyle = `hsla(${hue}, 92%, ${Math.round(45 + p.z * 32)}%, 0.88)`
          } else if (activeMode === "motion_ribbon") {
            const a = 0.22 + p.motion * 0.78
            ctx.fillStyle =
              p.motion > 0.35
                ? `rgba(249, 115, 22, ${a})`
                : `rgba(${p.r}, ${p.g}, ${p.b}, ${a})`
          } else {
            ctx.fillStyle = `rgba(${p.r}, ${p.g}, ${p.b}, 0.9)`
          }
          ctx.fillRect(p.sx - size * 0.5, p.sy - size * 0.5, size, size)
        }
      }

      // Draw Glowing 3D Motion Object Trajectory Ribbon
      const hist = motionTrailHistoryRef.current
      if (hist.length > 2) {
        ctx.save()
        ctx.beginPath()
        hist.forEach((h, idx) => {
          const hp = project(h.x * 1.15, h.y * 0.85, h.z)
          if (idx === 0) ctx.moveTo(hp.sx, hp.sy)
          else ctx.lineTo(hp.sx, hp.sy)
        })
        ctx.strokeStyle = activeMode === "motion_ribbon" ? "#F97316" : "#38BDF8"
        ctx.lineWidth = activeMode === "motion_ribbon" ? 3.5 : 2.2
        ctx.shadowColor = activeMode === "motion_ribbon" ? "#F97316" : "#38BDF8"
        ctx.shadowBlur = 12
        ctx.stroke()

        const head = hist[hist.length - 1]
        const headP = project(head.x * 1.15, head.y * 0.85, head.z)
        ctx.fillStyle = "#FFFFFF"
        ctx.beginPath()
        ctx.arc(headP.sx, headP.sy, 4.5, 0, Math.PI * 2)
        ctx.fill()
        ctx.restore()
      }

      ctx.restore()
    }

    rafId = requestAnimationFrame(render)
    return () => cancelAnimationFrame(rafId)
  }, [uploadedVideoUrl, extractFromUploadedVideo, buildDemoFramePoints])

  const handleExportObj = () => {
    const { cols, rows, points } = latestGridRef.current
    if (!points.length) return
    const lines: string[] = [
      `# ConnectLn Video-to-3D Reconstructed Wavefront OBJ Mesh`,
      `# Source: ${uploadedFileName || presetRef.current.label}`,
      `# Vertices: ${points.length}`,
      `o ConnectLn_VideoTo3D_Object`,
    ]
    for (const pt of points) {
      lines.push(`v ${(pt.x * 2).toFixed(4)} ${(pt.z * depthScale).toFixed(4)} ${(pt.y * 1.5).toFixed(4)}`)
    }
    for (let ry = 0; ry < rows - 1; ry++) {
      for (let rx = 0; rx < cols - 1; rx++) {
        const a = ry * cols + rx + 1
        const b = a + 1
        const c = (ry + 1) * cols + rx + 1
        const d = c + 1
        lines.push(`f ${a} ${b} ${d}`)
        lines.push(`f ${a} ${d} ${c}`)
      }
    }
    const blob = new Blob([lines.join("\n")], { type: "text/plain;charset=utf-8" })
    const url = URL.createObjectURL(blob)
    const a = document.createElement("a")
    a.href = url
    a.download = `connectln-3d-${(uploadedFileName || activePresetId).replace(/[^a-z0-9_-]/gi, "_")}.obj`
    document.body.appendChild(a)
    a.click()
    a.remove()
    setTimeout(() => URL.revokeObjectURL(url), 1500)
    setStatusNotice(`✓ Exported genuine .OBJ 3D mesh (${points.length} vertices) — ready for Blender / CAD!`)
    setTimeout(() => setStatusNotice(null), 4500)
  }

  const handlePublish3DSnapshot = () => {
    const canvas = displayCanvasRef.current
    if (!canvas) return
    const dataUrl = canvas.toDataURL("image/png")
    const title = uploadedFileName
      ? `3D Motion Reconstruction: ${uploadedFileName}`
      : `ConnectLn Video → 3D Object: ${presetRef.current.label}`
    if (onPublishSnapshotToFeed) {
      onPublishSnapshotToFeed({
        title,
        summary: `Reconstructed ${vertexCount.toLocaleString()} live 3D vertices & ${motionTrailCount} motion trajectory nodes in ConnectLn Video-to-3D Studio (${renderMode.replace("_", " ")}).`,
        imageDataUrl: dataUrl,
      })
      setStatusNotice("✓ Published 3D reconstruction snapshot directly to your ConnectLn Feed!")
      setTimeout(() => setStatusNotice(null), 4500)
    }
  }

  const togglePlayPause = () => {
    const next = !isPlaying
    setIsPlaying(next)
    if (videoRef.current) {
      if (next) videoRef.current.play().catch(() => {})
      else videoRef.current.pause()
    }
  }

  return (
    <div data-testid="connectln-video-to-3d-studio" className="w-full bg-[#070B14] text-white">
      {/* Top Upload & Preset Bar */}
      <div className="flex flex-wrap items-center justify-between gap-2 border-b border-white/10 bg-[#0B1222] px-3 sm:px-5 py-2.5 text-xs">
        <div className="flex items-center gap-2 flex-wrap">
          <label
            data-testid="video-to-3d-upload-label"
            className="inline-flex items-center gap-1.5 rounded-full bg-violet-600 hover:bg-violet-500 text-white px-3.5 py-1.5 text-[11px] font-extrabold cursor-pointer shadow-sm transition-colors"
          >
            <Upload className="h-3.5 w-3.5" />
            <span>{uploadedFileName ? "Swap Video File" : "Upload Any Video (MP4 / MOV)"}</span>
            <input
              type="file"
              accept="video/*"
              onChange={handleVideoFileSelect}
              className="hidden"
            />
          </label>

          {uploadedFileName ? (
            <div className="inline-flex items-center gap-1.5 rounded-full bg-emerald-500/15 border border-emerald-400/35 px-2.5 py-1 text-[10.5px] font-bold text-emerald-300">
              <CheckCircle2 className="h-3 w-3" />
              <span className="truncate max-w-[160px]">{uploadedFileName}</span>
              <button
                type="button"
                onClick={handleClearUpload}
                className="ml-1 text-zinc-300 hover:text-white cursor-pointer"
              >
                ×
              </button>
            </div>
          ) : (
            <div className="flex items-center gap-1 flex-wrap">
              {DEMO_3D_PRESETS.map((pr) => (
                <button
                  key={pr.id}
                  type="button"
                  onClick={() => {
                    setActivePresetId(pr.id)
                    motionTrailHistoryRef.current = []
                  }}
                  className={`rounded-full px-2.5 py-1 text-[10.5px] font-bold cursor-pointer border transition-colors ${
                    activePresetId === pr.id
                      ? "bg-sky-600/90 border-sky-400 text-white"
                      : "bg-white/5 border-white/10 text-slate-300 hover:bg-white/10"
                  }`}
                >
                  {pr.label}
                </button>
              ))}
            </div>
          )}
        </div>

        <div className="flex items-center gap-1.5 flex-wrap">
          <button
            type="button"
            data-testid="video-to-3d-export-obj-btn"
            onClick={handleExportObj}
            className="inline-flex items-center gap-1 rounded-full bg-emerald-600 hover:bg-emerald-500 px-3 py-1.5 text-[11px] font-extrabold text-white cursor-pointer"
          >
            <Download className="h-3 w-3" />
            <span>Export .OBJ Mesh</span>
          </button>

          {onPublishSnapshotToFeed && (
            <button
              type="button"
              onClick={handlePublish3DSnapshot}
              className="inline-flex items-center gap-1 rounded-full bg-[#0A66C2] hover:bg-[#004182] px-3 py-1.5 text-[11px] font-extrabold text-white cursor-pointer"
            >
              <Share2 className="h-3 w-3" />
              <span>Post 3D to Feed</span>
            </button>
          )}
        </div>
      </div>

      {statusNotice && (
        <div className="bg-emerald-950/80 border-b border-emerald-500/40 px-4 py-2 text-[11px] font-bold text-emerald-200">
          {statusNotice}
        </div>
      )}

      {/* Interactive 3D Viewport + Optional Live Source Video PiP */}
      <div className={`relative w-full ${compactPreview ? "h-[330px] sm:h-[420px]" : "h-[380px] sm:h-[500px]"}`}>
        <canvas
          ref={displayCanvasRef}
          data-testid="video-to-3d-canvas"
          onPointerDown={(e) => {
            dragRef.current = { active: true, lastX: e.clientX, lastY: e.clientY }
            ;(e.currentTarget as HTMLCanvasElement).setPointerCapture(e.pointerId)
          }}
          onPointerMove={(e) => {
            if (!dragRef.current.active) return
            const dx = e.clientX - dragRef.current.lastX
            const dy = e.clientY - dragRef.current.lastY
            dragRef.current.lastX = e.clientX
            dragRef.current.lastY = e.clientY
            setYaw((y) => y + dx * 0.01)
            setPitch((p) => Math.max(-1.1, Math.min(1.1, p + dy * 0.01)))
          }}
          onPointerUp={() => {
            dragRef.current.active = false
          }}
          className="w-full h-full block cursor-grab active:cursor-grabbing touch-none"
        />

        {/* Hidden / PiP Source Video Element when user uploads a real video */}
        {uploadedVideoUrl && (
          <div className="absolute top-3 left-3 z-10 rounded-xl overflow-hidden border border-sky-400/50 bg-black shadow-xl w-[124px] sm:w-[164px]">
            <video
              ref={videoRef}
              src={uploadedVideoUrl}
              autoPlay
              loop
              muted
              playsInline
              className="w-full aspect-video object-cover block"
            />
            <div className="bg-black/80 px-2 py-0.5 text-[9px] font-mono text-sky-300 text-center">
              LIVE SOURCE VIDEO
            </div>
          </div>
        )}

        {/* Top-Right 3D Reconstruction Telemetry HUD */}
        <div className="absolute top-3 right-3 z-10 rounded-xl border border-white/10 bg-[#05080F]/85 backdrop-blur-md px-3 py-2 text-right font-mono pointer-events-none">
          <div className="text-[9.5px] uppercase tracking-widest text-violet-300 font-bold">
            VIDEO → 3D ENGINE
          </div>
          <div className="text-lg font-black text-white tabular-nums leading-tight">
            {vertexCount.toLocaleString()} <span className="text-[10px] font-normal text-slate-400">3D PTS</span>
          </div>
          <div className="text-[9.5px] text-sky-300">
            {motionTrailCount} MOTION NODES · DRAG TO ORBIT
          </div>
        </div>

        {/* Bottom-Left Quick Camera Controls */}
        <div className="absolute bottom-3 left-3 z-10 flex items-center gap-1.5 flex-wrap">
          <button
            type="button"
            onClick={togglePlayPause}
            className="rounded-lg bg-black/75 hover:bg-black border border-white/15 px-2.5 py-1 text-[11px] font-bold text-white flex items-center gap-1 cursor-pointer"
          >
            {isPlaying ? <Pause className="h-3 w-3" /> : <Play className="h-3 w-3" />}
            <span>{isPlaying ? "Pause" : "Play"}</span>
          </button>
          <button
            type="button"
            onClick={() => setAutoOrbit((o) => !o)}
            className={`rounded-lg border px-2.5 py-1 text-[11px] font-bold cursor-pointer ${
              autoOrbit
                ? "bg-sky-600/80 border-sky-400 text-white"
                : "bg-black/75 border-white/15 text-slate-300"
            }`}
          >
            360° Orbit: {autoOrbit ? "ON" : "OFF"}
          </button>
          <button
            type="button"
            aria-label="Zoom in 3D object"
            onClick={() => setZoom((z) => Math.min(1.8, Number((z + 0.15).toFixed(2))))}
            className="rounded-lg bg-black/75 hover:bg-black border border-white/15 p-1.5 text-white cursor-pointer"
          >
            <ZoomIn className="h-3.5 w-3.5" />
          </button>
          <button
            type="button"
            aria-label="Zoom out 3D object"
            onClick={() => setZoom((z) => Math.max(0.55, Number((z - 0.15).toFixed(2))))}
            className="rounded-lg bg-black/75 hover:bg-black border border-white/15 p-1.5 text-white cursor-pointer"
          >
            <ZoomOut className="h-3.5 w-3.5" />
          </button>
          <button
            type="button"
            aria-label="Reset 3D camera"
            onClick={() => {
              setYaw(0.55)
              setPitch(0.38)
              setZoom(1.0)
              setDepthScale(1.65)
            }}
            className="rounded-lg bg-black/75 hover:bg-black border border-white/15 p-1.5 text-white cursor-pointer"
          >
            <RotateCcw className="h-3.5 w-3.5" />
          </button>
        </div>
      </div>

      {/* Bottom 3D Render Mode & Extrusion Depth Bar */}
      <div className="border-t border-white/10 bg-[#05080F] px-3 sm:px-5 py-3 flex flex-wrap items-center justify-between gap-3 text-xs">
        <div className="flex items-center gap-1.5 flex-wrap">
          {(
            [
              { id: "point_cloud", label: "3D Point Cloud", icon: Sparkles },
              { id: "wireframe_mesh", label: "CAD Wireframe", icon: Box },
              { id: "motion_ribbon", label: "Motion Ribbon", icon: Activity },
              { id: "lidar_depth", label: "LiDAR Relief", icon: Layers },
            ] as const
          ).map((m) => {
            const Icon = m.icon
            return (
              <button
                key={m.id}
                type="button"
                data-testid={`video-to-3d-mode-${m.id}`}
                onClick={() => setRenderMode(m.id)}
                className={`inline-flex items-center gap-1 rounded-lg px-2.5 py-1.5 text-[11px] font-bold cursor-pointer border transition-colors ${
                  renderMode === m.id
                    ? "bg-violet-600 border-violet-400 text-white"
                    : "bg-white/5 border-white/10 text-slate-300 hover:bg-white/10"
                }`}
              >
                <Icon className="h-3 w-3" />
                <span>{m.label}</span>
              </button>
            )
          })}
        </div>

        <div className="flex items-center gap-2 min-w-[190px]">
          <span className="text-[10.5px] font-mono uppercase text-slate-400 shrink-0">
            3D Depth ({depthScale.toFixed(1)}×)
          </span>
          <input
            type="range"
            aria-label="3D Depth Extrusion"
            min={0.5}
            max={3.0}
            step={0.1}
            value={depthScale}
            onChange={(e) => setDepthScale(Number(e.target.value))}
            className="w-28 sm:w-36 accent-violet-500 cursor-pointer"
          />
        </div>
      </div>
    </div>
  )
}
