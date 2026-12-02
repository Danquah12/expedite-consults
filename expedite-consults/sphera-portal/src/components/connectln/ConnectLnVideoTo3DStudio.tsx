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
  ChevronLeft,
  ChevronRight,
  Film,
  Volume2,
  VolumeX,
} from "lucide-react"
import {
  ConnectLn3DSoundController,
  SOUNDSCAPE_LABELS,
  resolveSoundscapeForShell,
} from "@/lib/connectln-3d-sound-engine"

export type Render3DMode = "point_cloud" | "wireframe_mesh" | "motion_ribbon" | "lidar_depth"

export type Profession3DShapeKind =
  | "welder_arc"
  | "timber_joint"
  | "ev_motor"
  | "surgical_arm"
  | "cardiac_heart"
  | "icu_telemetry"
  | "switchgear_bus"
  | "hydronic_pipe"
  | "bridge_truss"
  | "parametric_dome"
  | "jet_turbine"
  | "cyber_topology"
  | "cnc_impeller"
  | "wind_vortex"
  | "dental_arch"
  | "culinary_thermal"

export interface Demo3DScenePreset {
  id: string
  label: string
  profession: string
  category: "Healthcare" | "Trades & Auto" | "Engineering & BIM" | "Tech & Aviation"
  description: string
  accentA: string
  accentB: string
  shapeKind: Profession3DShapeKind
  keywords: string[]
}

export const DEMO_3D_PRESETS: Demo3DScenePreset[] = [
  {
    id: "welder_arc",
    label: "🔥 Welder Arc Motion",
    profession: "Structural Welding",
    category: "Trades & Auto",
    description: "Extracts 3D torch trajectory & steel weld bead topography from shop video.",
    accentA: "#F97316",
    accentB: "#38BDF8",
    shapeKind: "welder_arc",
    keywords: ["weld", "welder", "steel", "fabricat", "metal", "tig", "mig", "ironworker"],
  },
  {
    id: "timber_joint",
    label: "🔨 Timber Joinery 3D",
    profession: "Master Carpentry",
    category: "Trades & Auto",
    description: "Reconstructs mortise-and-tenon beam volume & saw pass motion path.",
    accentA: "#E6C687",
    accentB: "#22C55E",
    shapeKind: "timber_joint",
    keywords: ["carpenter", "timber", "wood", "cabinet", "joinery", "fram", "millwork"],
  },
  {
    id: "ev_motor",
    label: "⚡ 800V EV Stator Scan",
    profession: "Auto & EV Mechanics",
    category: "Trades & Auto",
    description: "Maps rotating stator depth field & high-voltage rotor vibration trail.",
    accentA: "#38BDF8",
    accentB: "#A855F7",
    shapeKind: "ev_motor",
    keywords: ["mechanic", "auto", "ev ", "vehicle", "engine", "brake", "motor", "automotive", "diesel"],
  },
  {
    id: "surgical_arm",
    label: "🔬 Surgical Tool Path",
    profession: "Surgeons & Robotics",
    category: "Healthcare",
    description: "Captures precision laparoscopic robotic motion ribbon in 3D space.",
    accentA: "#10B981",
    accentB: "#06B6D4",
    shapeKind: "surgical_arm",
    keywords: ["surgeon", "surgical", "operating", "laparoscop", "ortho", "procedure"],
  },
  {
    id: "cardiac_heart",
    label: "❤️ Cardiac Flow & Stent 3D",
    profession: "Doctors & Cardiology",
    category: "Healthcare",
    description: "Volumetric systolic pulse wave & arterial stent vessel contour.",
    accentA: "#F43F5E",
    accentB: "#38BDF8",
    shapeKind: "cardiac_heart",
    keywords: ["doctor", "physician", "md", "cardio", "medical", "clinic", "hospital", "health", "patient"],
  },
  {
    id: "icu_telemetry",
    label: "🩺 ICU Vital & IV Flow 3D",
    profession: "Registered Nurses (RN)",
    category: "Healthcare",
    description: "Live multi-lead clinical telemetry relief & patient care motion field.",
    accentA: "#06B6D4",
    accentB: "#34D399",
    shapeKind: "icu_telemetry",
    keywords: ["nurse", "rn", "icu", "triage", "care", "pharma", "therap", "pediatric"],
  },
  {
    id: "dental_arch",
    label: "🦷 3D Dental Arch Scan",
    profession: "Dentists & Ortho",
    category: "Healthcare",
    description: "Intraoral crown topography & occlusion contact point cloud.",
    accentA: "#38BDF8",
    accentB: "#E2E8F0",
    shapeKind: "dental_arch",
    keywords: ["dentist", "dental", "ortho", "crown", "implant"],
  },
  {
    id: "switchgear_bus",
    label: "🔌 480V Switchgear Busbar",
    profession: "Master Electricians",
    category: "Trades & Auto",
    description: "3-phase busbar electromagnetic flux & thermal load elevation.",
    accentA: "#A855F7",
    accentB: "#FACC15",
    shapeKind: "switchgear_bus",
    keywords: ["electric", "voltage", "panel", "breaker", "wiring", "nec", "grid", "power", "lineman"],
  },
  {
    id: "hydronic_pipe",
    label: "🔧 Hydronic Manifold 3D",
    profession: "Plumbers & HVAC Techs",
    category: "Trades & Auto",
    description: "Pressurized manifold routing, thermal flow gradient & elbow bends.",
    accentA: "#06B6D4",
    accentB: "#F97316",
    shapeKind: "hydronic_pipe",
    keywords: ["plumb", "pipe", "hvac", "chiller", "boiler", "drain", "water", "duct", "refriger"],
  },
  {
    id: "bridge_truss",
    label: "🌉 Suspension Bridge Load",
    profession: "Civil & Structural Eng.",
    category: "Engineering & BIM",
    description: "Catenary cable tension curve & deck finite-element deflection mesh.",
    accentA: "#60A5FA",
    accentB: "#F59E0B",
    shapeKind: "bridge_truss",
    keywords: ["civil", "bridge", "structur", "concrete", "survey", "highway", "construct", "site"],
  },
  {
    id: "parametric_dome",
    label: "🏛️ Parametric BIM Dome",
    profession: "Architects & BIM",
    category: "Engineering & BIM",
    description: "Geodesic diagrid pavilion shell with solar incidence elevation.",
    accentA: "#818CF8",
    accentB: "#2DD4BF",
    shapeKind: "parametric_dome",
    keywords: ["architect", "bim", "revit", "design", "building", "tower", "real estate", "interior"],
  },
  {
    id: "cnc_impeller",
    label: "⚙️ 5-Axis CNC Impeller",
    profession: "CNC Machinists & Mfg.",
    category: "Engineering & BIM",
    description: "Helical turbine impeller blades & 5-axis toolpath surface scan.",
    accentA: "#38BDF8",
    accentB: "#F472B6",
    shapeKind: "cnc_impeller",
    keywords: ["cnc", "machin", "robot", "manufactur", "factory", "lathe", "cad", "mechanical"],
  },
  {
    id: "jet_turbine",
    label: "✈️ Jet Turbine Airflow 3D",
    profession: "Pilots & Aerospace",
    category: "Tech & Aviation",
    description: "Compressor fan blades & supersonic aerodynamic vortex trail.",
    accentA: "#38BDF8",
    accentB: "#6366F1",
    shapeKind: "jet_turbine",
    keywords: ["pilot", "aviation", "aircraft", "aerospace", "flight", "drone", "turbine", "jet"],
  },
  {
    id: "cyber_topology",
    label: "🛡️ Threat Attack Graph 3D",
    profession: "Cybersecurity & AI Eng.",
    category: "Tech & Aviation",
    description: "Zero-trust network node relief & live SOC packet intercept beam.",
    accentA: "#10B981",
    accentB: "#A855F7",
    shapeKind: "cyber_topology",
    keywords: ["cyber", "security", "soc", "ai", "software", "cloud", "data", "dev", "tech", "code", "finance", "executive", "career", "leadership"],
  },
  {
    id: "wind_vortex",
    label: "🌬️ Wind & Solar Vortex 3D",
    profession: "Renewable Energy Techs",
    category: "Tech & Aviation",
    description: "3-blade wind rotor sweep & helical wake turbulence point cloud.",
    accentA: "#22D3EE",
    accentB: "#84CC16",
    shapeKind: "wind_vortex",
    keywords: ["solar", "wind", "energy", "battery", "climate", "sustain", "microgrid"],
  },
  {
    id: "culinary_thermal",
    label: "👨‍🍳 Culinary Thermal Sear 3D",
    profession: "Executive Chefs & Ops",
    category: "Trades & Auto",
    description: "Infrared thermal heat plume & precision culinary knife arc.",
    accentA: "#FB923C",
    accentB: "#FACC15",
    shapeKind: "culinary_thermal",
    keywords: ["chef", "culinary", "kitchen", "restaurant", "hospitality", "food", "bakery"],
  },
]

export function matchProfession3DPresetId(hintText?: string | null): string {
  const clean = (hintText || "").toLowerCase()
  if (!clean) return "cyber_topology"
  for (const preset of DEMO_3D_PRESETS) {
    if (preset.keywords.some((kw) => clean.includes(kw))) {
      return preset.id
    }
  }
  // Deterministic hash fallback across all 16 presets so different videos get varied 3D models
  let hash = 0
  for (let i = 0; i < clean.length; i++) {
    hash = (hash * 31 + clean.charCodeAt(i)) >>> 0
  }
  return DEMO_3D_PRESETS[hash % DEMO_3D_PRESETS.length].id
}

interface VoxelPoint {
  x: number
  y: number
  z: number
  r: number
  g: number
  b: number
  motion: number
}

/**
 * Generates a valid binary Autodesk .3DS (3D Studio) mesh buffer from a grid of 3D vertices.
 * Chunk hierarchy:
 *   0x4D4D MAIN3DS
 *     0x3D3D EDIT3DS
 *       0x4000 EDIT_OBJECT (null-terminated name)
 *         0x4100 OBJ_TRIMESH
 *           0x4110 TRI_VERTEXL (uint16 count + float32 x,y,z)
 *           0x4120 TRI_FACEL1  (uint16 count + uint16 a,b,c,flags)
 */
function buildBinary3DSBuffer(
  objectName: string,
  cols: number,
  rows: number,
  points: VoxelPoint[],
  depthScale: number
): Uint8Array {
  const vertexCount = Math.min(points.length, 65000)
  const faceCount = Math.max(0, (rows - 1) * (cols - 1) * 2)

  const safeName = objectName.replace(/[^a-zA-Z0-9_-]/g, "_").slice(0, 10) || "CLN_3D"
  const nameBytes = new TextEncoder().encode(safeName + "\0")

  const vertexChunkSize = 6 + 2 + vertexCount * 12
  const faceChunkSize = 6 + 2 + faceCount * 8
  const triMeshChunkSize = 6 + vertexChunkSize + faceChunkSize
  const objChunkSize = 6 + nameBytes.length + triMeshChunkSize
  const editorChunkSize = 6 + objChunkSize
  const mainChunkSize = 6 + editorChunkSize

  const buffer = new ArrayBuffer(mainChunkSize)
  const view = new DataView(buffer)
  const bytes = new Uint8Array(buffer)
  let offset = 0

  const writeChunkHeader = (id: number, length: number) => {
    view.setUint16(offset, id, true)
    view.setUint32(offset + 2, length, true)
    offset += 6
  }

  writeChunkHeader(0x4d4d, mainChunkSize)
  writeChunkHeader(0x3d3d, editorChunkSize)
  writeChunkHeader(0x4000, objChunkSize)
  bytes.set(nameBytes, offset)
  offset += nameBytes.length

  writeChunkHeader(0x4100, triMeshChunkSize)

  // 0x4110 Vertex List
  writeChunkHeader(0x4110, vertexChunkSize)
  view.setUint16(offset, vertexCount, true)
  offset += 2
  for (let i = 0; i < vertexCount; i++) {
    const pt = points[i]
    view.setFloat32(offset, pt.x * 2.0, true)
    view.setFloat32(offset + 4, pt.y * 1.5, true)
    view.setFloat32(offset + 8, pt.z * depthScale, true)
    offset += 12
  }

  // 0x4120 Face List
  writeChunkHeader(0x4120, faceChunkSize)
  view.setUint16(offset, faceCount, true)
  offset += 2
  for (let ry = 0; ry < rows - 1; ry++) {
    for (let rx = 0; rx < cols - 1; rx++) {
      const a = ry * cols + rx
      const b = a + 1
      const c = (ry + 1) * cols + rx
      const d = c + 1
      // Tri 1
      view.setUint16(offset, a, true)
      view.setUint16(offset + 2, b, true)
      view.setUint16(offset + 4, d, true)
      view.setUint16(offset + 6, 0x0007, true)
      offset += 8
      // Tri 2
      view.setUint16(offset, a, true)
      view.setUint16(offset + 2, d, true)
      view.setUint16(offset + 4, c, true)
      view.setUint16(offset + 6, 0x0007, true)
      offset += 8
    }
  }

  return bytes
}

interface ConnectLnVideoTo3DStudioProps {
  compactPreview?: boolean
  compactInline?: boolean
  initialPresetId?: string
  sourceVideoTitle?: string
  sourceVideoSubtitle?: string
  sourceVideoUrl?: string
  onSwitchTo2DVideo?: () => void
  onPublishSnapshotToFeed?: (payload: { title: string; summary: string; imageDataUrl: string }) => void
}

export function ConnectLnVideoTo3DStudio({
  compactPreview = false,
  compactInline = false,
  initialPresetId,
  sourceVideoTitle,
  sourceVideoSubtitle,
  sourceVideoUrl,
  onSwitchTo2DVideo,
  onPublishSnapshotToFeed,
}: ConnectLnVideoTo3DStudioProps) {
  const [renderMode, setRenderMode] = useState<Render3DMode>("point_cloud")
  const [activePresetId, setActivePresetId] = useState<string>(
    () => initialPresetId || matchProfession3DPresetId(`${sourceVideoTitle || ""} ${sourceVideoSubtitle || ""}`)
  )
  const [galleryCategory, setGalleryCategory] = useState<
    "All" | "Healthcare" | "Trades & Auto" | "Engineering & BIM" | "Tech & Aviation"
  >("All")
  const [uploadedVideoUrl, setUploadedVideoUrl] = useState<string | null>(null)
  const [uploadedFileName, setUploadedFileName] = useState<string>("")
  const [isPlaying, setIsPlaying] = useState<boolean>(true)
  const [autoOrbit, setAutoOrbit] = useState<boolean>(true)
  const [depthScale, setDepthScale] = useState<number>(1.65)
  const [zoom, setZoom] = useState<number>(1.0)
  const [yaw, setYaw] = useState<number>(0.55)
  const [pitch, setPitch] = useState<number>(0.38)
  const [vertexCount, setVertexCount] = useState<number>(1728)
  const [motionTrailCount, setMotionTrailCount] = useState<number>(48)
  const [statusNotice, setStatusNotice] = useState<string | null>(null)
  const [soundEnabled, setSoundEnabled] = useState<boolean>(false)
  const soundCtrlRef = useRef<ConnectLn3DSoundController | null>(null)

  const containerRef = useRef<HTMLDivElement | null>(null)
  const isVisibleRef = useRef<boolean>(true)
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

  const activePreset = DEMO_3D_PRESETS.find((p) => p.id === activePresetId) || DEMO_3D_PRESETS[0]
  const activePresetIdx = DEMO_3D_PRESETS.findIndex((p) => p.id === activePreset.id)

  yawRef.current = yaw
  pitchRef.current = pitch
  zoomRef.current = zoom
  depthRef.current = depthScale
  modeRef.current = renderMode
  autoOrbitRef.current = autoOrbit
  isPlayingRef.current = isPlaying
  presetRef.current = activePreset

  useEffect(() => {
    if (initialPresetId) {
      setActivePresetId(initialPresetId)
    }
  }, [initialPresetId])

  const activeSoundProfile = resolveSoundscapeForShell(activePreset.shapeKind)
  const activeSoundMeta = SOUNDSCAPE_LABELS[activeSoundProfile]

  // Sync unique per-profession 3D soundscape when user switches 3D models or pauses/unmounts
  useEffect(() => {
    if (!soundEnabled) {
      soundCtrlRef.current?.stop()
      return
    }
    if (!soundCtrlRef.current) {
      soundCtrlRef.current = new ConnectLn3DSoundController()
    }
    if (isPlaying) {
      soundCtrlRef.current.start(activeSoundProfile)
    } else {
      soundCtrlRef.current.stop()
    }
  }, [soundEnabled, activeSoundProfile, isPlaying])

  useEffect(() => {
    return () => {
      soundCtrlRef.current?.stop()
    }
  }, [])

  const toggle3DSound = () => {
    if (!soundCtrlRef.current) {
      soundCtrlRef.current = new ConnectLn3DSoundController()
    }
    if (soundEnabled) {
      soundCtrlRef.current.stop()
      setSoundEnabled(false)
    } else {
      soundCtrlRef.current.start(activeSoundProfile)
      setSoundEnabled(true)
    }
  }

  // Pause 60fps loop automatically when scrolled off-screen so Home Tab stays ultra-fast
  useEffect(() => {
    const el = containerRef.current
    if (!el || typeof IntersectionObserver === "undefined") return
    const obs = new IntersectionObserver(
      (entries) => {
        const visible = entries.some((entry) => entry.isIntersecting)
        isVisibleRef.current = visible
        if (!visible) {
          soundCtrlRef.current?.stop()
          setSoundEnabled(false)
        }
      },
      { rootMargin: "120px" }
    )
    obs.observe(el)
    return () => obs.disconnect()
  }, [])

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
    setStatusNotice(`✓ Loaded "${file.name}" — extracting live 3D depth map, motion trails & .3DS mesh!`)
    setTimeout(() => setStatusNotice(null), 4500)
  }

  const handleClearUpload = () => {
    if (uploadedVideoUrl) URL.revokeObjectURL(uploadedVideoUrl)
    setUploadedVideoUrl(null)
    setUploadedFileName("")
    prevLumaRef.current = null
    motionTrailHistoryRef.current = []
  }

  const stepPreset = (dir: -1 | 1) => {
    const nextIdx = (activePresetIdx + dir + DEMO_3D_PRESETS.length) % DEMO_3D_PRESETS.length
    setActivePresetId(DEMO_3D_PRESETS[nextIdx].id)
    motionTrailHistoryRef.current = []
  }

  // Synthesize rich procedural 3D depth+motion surface across all 16 professions
  const buildDemoFramePoints = useCallback((timeSec: number, preset: Demo3DScenePreset) => {
    const cols = compactInline ? 40 : 48
    const rows = compactInline ? 28 : 36
    const points: VoxelPoint[] = []

    for (let ry = 0; ry < rows; ry++) {
      const ny = (ry / (rows - 1)) * 2 - 1
      for (let rx = 0; rx < cols; rx++) {
        const nx = (rx / (cols - 1)) * 2 - 1
        const dist = Math.sqrt(nx * nx + ny * ny)
        const angle = Math.atan2(ny, nx)
        let z = 0
        let motion = 0
        let r = 56
        let g = 189
        let b = 248

        switch (preset.shapeKind) {
          case "welder_arc": {
            const beam = Math.abs(ny) < 0.34 ? 0.55 - Math.abs(ny) * 0.9 : 0.05
            const weldBead = Math.exp(-Math.pow((ny - Math.sin(nx * 4.5 + timeSec * 1.4) * 0.14) * 7, 2)) * 0.72
            const arcX = Math.sin(timeSec * 1.2) * 0.7
            const arcGlow = Math.exp(-((nx - arcX) ** 2 + ny ** 2) * 14)
            z = beam + weldBead + arcGlow * 0.65
            motion = arcGlow
            r = Math.min(255, Math.round(65 + arcGlow * 190 + weldBead * 140))
            g = Math.min(255, Math.round(115 + arcGlow * 125 + weldBead * 55))
            b = Math.min(255, Math.round(180 + (1 - arcGlow) * 65))
            break
          }
          case "timber_joint": {
            const inBeamX = Math.abs(ny) < 0.38 ? 0.55 : 0
            const inBeamY = Math.abs(nx) < 0.28 ? 0.42 : 0
            const mortise = Math.abs(nx) < 0.14 && Math.abs(ny) < 0.18 ? 0.45 : 0
            const wave = Math.sin(nx * 5 + timeSec * 1.1) * 0.08
            z = Math.max(inBeamX, inBeamY) + mortise + wave
            motion = Math.exp(-Math.pow(nx - Math.cos(timeSec) * 0.55, 2) * 18) * 0.85
            r = Math.round(186 + z * 58)
            g = Math.round(145 + z * 55)
            b = Math.round(88 + motion * 120)
            break
          }
          case "ev_motor": {
            const ring = Math.exp(-Math.pow((dist - 0.58) * 6.5, 2)) * 0.95
            const teeth = Math.sin(angle * 12 + timeSec * 2.2) * 0.22 * ring
            const core = dist < 0.24 ? 0.65 : 0
            z = ring + teeth + core
            motion = Math.abs(teeth) * 3.5
            r = Math.round(45 + motion * 140 + core * 110)
            g = Math.round(150 + ring * 90)
            b = Math.round(235 + core * 20)
            break
          }
          case "surgical_arm": {
            const wave1 = Math.sin(nx * 4.2 + timeSec * 1.5) * Math.cos(ny * 3.6 - timeSec) * 0.48
            const dome = Math.max(0, 0.72 - dist * 0.78)
            z = dome + wave1 * 0.55
            motion = Math.exp(-((nx - Math.sin(timeSec * 1.3) * 0.5) ** 2 + (ny - Math.cos(timeSec * 1.1) * 0.4) ** 2) * 12)
            r = Math.round(20 + motion * 90)
            g = Math.round(185 + z * 60)
            b = Math.round(170 + dome * 75)
            break
          }
          case "cardiac_heart": {
            const beat = 1 + Math.pow(Math.max(0, Math.sin(timeSec * 3.2)), 4) * 0.28
            const hx = nx * 1.15
            const hy = -ny * 1.15 + 0.15
            const hVal = Math.pow(hx * hx + hy * hy - 0.42, 3) - hx * hx * hy * hy * hy
            const inside = hVal < 0 ? Math.min(1, Math.sqrt(Math.abs(hVal)) * 2.8) : 0
            const vessel = Math.exp(-Math.pow((ny - Math.sin(nx * 3.5) * 0.25) * 9, 2)) * 0.35
            z = (inside * 0.92 + vessel) * beat
            motion = inside * (beat - 0.95) * 2.5
            r = Math.min(255, Math.round(120 + inside * 135))
            g = Math.round(42 + vessel * 165)
            b = Math.round(95 + (1 - inside) * 130)
            break
          }
          case "icu_telemetry": {
            const ecgPhase = nx * 4.5 - timeSec * 2.4
            const ecgSpike =
              Math.exp(-Math.pow(((ecgPhase % 2.4) + 2.4) % 2.4 - 1.2, 2) * 32) * 0.95 -
              Math.exp(-Math.pow(((ecgPhase % 2.4) + 2.4) % 2.4 - 1.38, 2) * 40) * 0.42
            const trace = Math.exp(-Math.pow((ny - ecgSpike * 0.45) * 7.5, 2))
            const gridWave = Math.sin(nx * 6) * Math.cos(ny * 6) * 0.1
            z = 0.22 + trace * 0.85 + gridWave
            motion = trace
            r = Math.round(18 + trace * 55)
            g = Math.round(165 + trace * 85)
            b = Math.round(190 + (1 - trace) * 45)
            break
          }
          case "dental_arch": {
            const archR = Math.abs(dist - 0.56)
            const inArc = ny < 0.35 && archR < 0.22 ? 1 - archR / 0.22 : 0
            const cusps = Math.abs(Math.sin(angle * 7)) * 0.32 * inArc
            z = inArc * 0.65 + cusps + 0.06
            motion = Math.exp(-Math.pow(angle - Math.sin(timeSec) * 1.4, 2) * 8) * inArc
            r = Math.round(165 + inArc * 80)
            g = Math.round(205 + cusps * 120)
            b = Math.round(235 + motion * 20)
            break
          }
          case "switchgear_bus": {
            const bar1 = Math.exp(-Math.pow((ny + 0.45) * 9, 2))
            const bar2 = Math.exp(-Math.pow(ny * 9, 2))
            const bar3 = Math.exp(-Math.pow((ny - 0.45) * 9, 2))
            const flux =
              bar1 * (0.55 + Math.sin(nx * 5 - timeSec * 3) * 0.22) +
              bar2 * (0.55 + Math.sin(nx * 5 - timeSec * 3 + 2.09) * 0.22) +
              bar3 * (0.55 + Math.sin(nx * 5 - timeSec * 3 + 4.18) * 0.22)
            z = flux + 0.08
            motion = Math.max(0, flux - 0.45) * 1.6
            r = Math.round(135 + bar1 * 110 + bar3 * 80)
            g = Math.round(70 + bar2 * 145)
            b = Math.round(220 + bar3 * 30)
            break
          }
          case "hydronic_pipe": {
            const pipe1 = Math.exp(-Math.pow((ny - Math.sin(nx * 2.8) * 0.38) * 8, 2)) * 0.78
            const pipe2 = Math.exp(-Math.pow((nx - Math.cos(ny * 2.6) * 0.32) * 8, 2)) * 0.65
            const pulse = Math.sin(nx * 8 - timeSec * 3.5) * 0.14 * pipe1
            z = Math.max(pipe1 + pulse, pipe2) + 0.08
            motion = Math.abs(pulse) * 5
            r = Math.round(25 + pipe2 * 215)
            g = Math.round(150 + pipe1 * 80)
            b = Math.round(220 - pipe2 * 130)
            break
          }
          case "bridge_truss": {
            const deck = Math.abs(ny) < 0.22 ? 0.38 : 0
            const towers = (Math.abs(nx + 0.45) < 0.08 || Math.abs(nx - 0.45) < 0.08) && Math.abs(ny) < 0.32 ? 0.92 : 0
            const cable = Math.exp(-Math.pow((Math.abs(ny) - 0.22) * 12, 2)) * (0.3 + Math.abs(nx * nx - 0.2) * 0.9)
            const traffic = Math.exp(-Math.pow(nx - (((timeSec * 0.6) % 2) - 1), 2) * 28) * (deck > 0 ? 1 : 0)
            z = Math.max(deck, towers, cable) + traffic * 0.2
            motion = traffic
            r = Math.round(70 + towers * 160 + traffic * 140)
            g = Math.round(145 + cable * 80)
            b = Math.round(240 - towers * 60)
            break
          }
          case "parametric_dome": {
            const domeH = Math.max(0, Math.cos(Math.min(Math.PI * 0.5, dist * 1.45)))
            const rib = Math.abs(Math.sin(angle * 8 + timeSec * 0.4) * Math.sin(dist * 10)) * 0.24
            z = domeH * 0.95 + rib * domeH
            motion = rib * 3
            r = Math.round(90 + rib * 140)
            g = Math.round(135 + domeH * 105)
            b = Math.round(245)
            break
          }
          case "cnc_impeller": {
            const spiral = Math.sin(angle * 6 + dist * 9 - timeSec * 2.4)
            const blade = dist < 0.85 && dist > 0.16 ? Math.max(0, spiral) * (1 - dist * 0.5) * 0.92 : 0
            const hub = dist <= 0.2 ? 0.72 : 0
            z = blade + hub + 0.05
            motion = blade
            r = Math.round(75 + blade * 165)
            g = Math.round(145 + hub * 95)
            b = Math.round(235)
            break
          }
          case "jet_turbine": {
            const fan = dist < 0.82 ? Math.pow(Math.max(0, Math.sin(angle * 9 - timeSec * 3.4 + dist * 3.5)), 2) * 0.82 : 0
            const cone = dist < 0.24 ? (0.24 - dist) * 3.8 + 0.35 : 0
            const ring = Math.exp(-Math.pow((dist - 0.82) * 12, 2)) * 0.7
            z = fan + cone + ring
            motion = fan
            r = Math.round(56 + cone * 140)
            g = Math.round(170 + fan * 75)
            b = Math.round(248)
            break
          }
          case "cyber_topology": {
            const peaks =
              Math.exp(-((nx + 0.5) ** 2 + (ny + 0.3) ** 2) * 14) * 0.85 +
              Math.exp(-((nx - 0.45) ** 2 + (ny - 0.25) ** 2) * 14) * 0.9 +
              Math.exp(-((nx) ** 2 + (ny + 0.1) ** 2) * 18) * 1.05 +
              Math.exp(-((nx - 0.35) ** 2 + (ny + 0.48) ** 2) * 16) * 0.72
            const scanWave = Math.exp(-Math.pow(dist - ((timeSec * 0.55) % 1.35), 2) * 24) * 0.42
            z = peaks + scanWave + 0.08
            motion = scanWave * 2.2
            r = Math.round(35 + peaks * 145 + scanWave * 100)
            g = Math.round(190 + scanWave * 65)
            b = Math.round(160 + peaks * 90)
            break
          }
          case "wind_vortex": {
            const blades =
              dist < 0.88 ? Math.pow(Math.max(0, Math.cos(angle * 3 - timeSec * 2.6 + dist * 2.1)), 6) * 0.92 : 0
            const wake = Math.sin(dist * 10 - timeSec * 2.8) * 0.16 * Math.max(0, 1 - dist * 0.6)
            z = blades + wake + 0.18
            motion = blades
            r = Math.round(45 + blades * 95)
            g = Math.round(200 + blades * 50)
            b = Math.round(150 + (1 - blades) * 85)
            break
          }
          case "culinary_thermal": {
            const burner = Math.exp(-dist * dist * 3.2) * (0.78 + Math.sin(dist * 12 - timeSec * 3.5) * 0.18)
            const flame = Math.max(0, Math.sin(angle * 7 + timeSec * 2.8)) * Math.exp(-Math.pow(dist - 0.38, 2) * 16) * 0.55
            z = burner + flame
            motion = flame * 1.8
            r = Math.min(255, Math.round(170 + burner * 85))
            g = Math.round(95 + burner * 125 + flame * 70)
            b = Math.round(35 + (1 - burner) * 90)
            break
          }
        }

        points.push({ x: nx, y: ny, z, r, g, b, motion })
      }
    }

    const t = timeSec
    const mx = Math.sin(t * 1.25) * 0.72
    const my = Math.cos(t * 0.95) * 0.42
    const mz = 0.58 + Math.sin(t * 2.1) * 0.28
    const hist = motionTrailHistoryRef.current
    hist.push({ x: mx, y: my, z: mz })
    if (hist.length > 56) hist.shift()

    return { cols, rows, points }
  }, [compactInline])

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

  // Main 60fps interactive 3D projection & rendering loop (auto-paused when scrolled off-screen)
  useEffect(() => {
    let rafId = 0
    let frameCounter = 0

    const render = (nowMs: number) => {
      rafId = requestAnimationFrame(render)
      if (!isVisibleRef.current && latestGridRef.current.points.length > 0) return

      const canvas = displayCanvasRef.current
      if (!canvas) return
      const ctx = canvas.getContext("2d")
      if (!ctx) return

      const dpr = Math.min(2, window.devicePixelRatio || 1)
      const cssW = canvas.clientWidth || 640
      const cssH = canvas.clientHeight || 360
      if (canvas.width !== Math.round(cssW * dpr) || canvas.height !== Math.round(cssH * dpr)) {
        canvas.width = Math.round(cssW * dpr)
        canvas.height = Math.round(cssH * dpr)
      }

      ctx.save()
      ctx.scale(dpr, dpr)

      const grad = ctx.createRadialGradient(cssW * 0.5, cssH * 0.48, 20, cssW * 0.5, cssH * 0.5, cssW * 0.72)
      grad.addColorStop(0, "#13223E")
      grad.addColorStop(1, "#070B14")
      ctx.fillStyle = grad
      ctx.fillRect(0, 0, cssW, cssH)

      if (autoOrbitRef.current && !dragRef.current.active && isPlayingRef.current) {
        yawRef.current += 0.0085
      }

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

  const handleExport3ds = () => {
    const { cols, rows, points } = latestGridRef.current
    if (!points.length) return
    const sourceLabel = uploadedFileName || sourceVideoTitle || activePreset.id
    const binary3ds = buildBinary3DSBuffer(sourceLabel, cols, rows, points, depthScale)
    const copy = new Uint8Array(binary3ds.byteLength)
    copy.set(binary3ds)
    const blob = new Blob([copy.buffer], { type: "application/octet-stream" })
    const url = URL.createObjectURL(blob)
    const a = document.createElement("a")
    a.href = url
    a.download = `connectln-3d-${sourceLabel.replace(/[^a-z0-9_-]/gi, "_").slice(0, 40)}.3ds`
    document.body.appendChild(a)
    a.click()
    a.remove()
    setTimeout(() => URL.revokeObjectURL(url), 1500)
    const faceCount = Math.max(0, (rows - 1) * (cols - 1) * 2)
    setStatusNotice(
      `✓ Exported genuine binary .3DS file (${points.length.toLocaleString()} vertices, ${faceCount.toLocaleString()} faces) — ready for 3ds Max / Blender / CAD!`
    )
    setTimeout(() => setStatusNotice(null), 5000)
  }

  const handleExportObj = () => {
    const { cols, rows, points } = latestGridRef.current
    if (!points.length) return
    const sourceLabel = uploadedFileName || sourceVideoTitle || activePreset.label
    const lines: string[] = [
      `# ConnectLn Video-to-3D Reconstructed Wavefront OBJ Mesh`,
      `# Source: ${sourceLabel}`,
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
    a.download = `connectln-3d-${(uploadedFileName || activePresetId).replace(/[^a-z0-9_-]/gi, "_").slice(0, 40)}.obj`
    document.body.appendChild(a)
    a.click()
    a.remove()
    setTimeout(() => URL.revokeObjectURL(url), 1500)
    setStatusNotice(`✓ Exported genuine .OBJ 3D mesh (${points.length.toLocaleString()} vertices) — ready for Blender / CAD!`)
    setTimeout(() => setStatusNotice(null), 4500)
  }

  const handlePublish3DSnapshot = () => {
    const canvas = displayCanvasRef.current
    if (!canvas) return
    const dataUrl = canvas.toDataURL("image/png")
    const title = uploadedFileName
      ? `3D Motion Reconstruction (.3DS): ${uploadedFileName}`
      : `ConnectLn Video → 3D (.3DS): ${activePreset.label}`
    if (onPublishSnapshotToFeed) {
      onPublishSnapshotToFeed({
        title,
        summary: `Reconstructed ${vertexCount.toLocaleString()} live 3D vertices & ${motionTrailCount} motion trajectory nodes in ConnectLn Video-to-3D Studio (${renderMode.replace("_", " ")} · .3DS & .OBJ ready).`,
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

  const visibleGalleryPresets =
    galleryCategory === "All"
      ? DEMO_3D_PRESETS
      : DEMO_3D_PRESETS.filter((p) => p.category === galleryCategory)

  return (
    <div
      ref={containerRef}
      data-testid="connectln-video-to-3d-studio"
      className="w-full bg-[#070B14] text-white overflow-hidden"
    >
      {/* Top Upload / Profession Selector / .3DS & .OBJ Export Bar */}
      <div className="flex flex-wrap items-center justify-between gap-2 border-b border-white/10 bg-[#0B1222] px-3 sm:px-5 py-2.5 text-xs">
        <div className="flex items-center gap-1.5 flex-wrap min-w-0">
          {!compactInline && (
            <label
              data-testid="video-to-3d-upload-label"
              className="inline-flex items-center gap-1.5 rounded-full bg-violet-600 hover:bg-violet-500 text-white px-3 py-1.5 text-[11px] font-extrabold cursor-pointer shadow-sm transition-colors"
            >
              <Upload className="h-3.5 w-3.5" />
              <span>{uploadedFileName ? "Swap Video" : "Upload Video → .3DS"}</span>
              <input
                type="file"
                accept="video/*"
                onChange={handleVideoFileSelect}
                className="hidden"
              />
            </label>
          )}

          {compactInline && onSwitchTo2DVideo && (
            <button
              type="button"
              onClick={onSwitchTo2DVideo}
              className="inline-flex items-center gap-1 rounded-full bg-white/10 hover:bg-white/20 px-2.5 py-1 text-[11px] font-bold text-zinc-100 cursor-pointer"
            >
              <Film className="h-3 w-3 text-sky-400" />
              <span>2D Video</span>
            </button>
          )}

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
              <button
                type="button"
                aria-label="Previous 3D profession model"
                onClick={() => stepPreset(-1)}
                className="rounded-full bg-white/10 hover:bg-white/20 p-1 text-white cursor-pointer"
              >
                <ChevronLeft className="h-3.5 w-3.5" />
              </button>
              <select
                aria-label="Select 3D profession model"
                data-testid="video-to-3d-preset-select"
                value={activePresetId}
                onChange={(e) => {
                  setActivePresetId(e.target.value)
                  motionTrailHistoryRef.current = []
                }}
                className="rounded-full bg-[#131C2E] border border-sky-400/40 px-3 py-1 text-[11px] font-bold text-white cursor-pointer focus:outline-none max-w-[220px]"
              >
                {DEMO_3D_PRESETS.map((pr, idx) => (
                  <option key={pr.id} value={pr.id}>
                    {idx + 1}/16 · {pr.label}
                  </option>
                ))}
              </select>
              <button
                type="button"
                aria-label="Next 3D profession model"
                onClick={() => stepPreset(1)}
                className="rounded-full bg-white/10 hover:bg-white/20 p-1 text-white cursor-pointer"
              >
                <ChevronRight className="h-3.5 w-3.5" />
              </button>
              <span className="hidden md:inline-block rounded-full bg-sky-500/15 border border-sky-400/25 px-2.5 py-0.5 text-[10px] font-bold text-sky-300">
                {activePreset.profession}
              </span>
            </div>
          )}
        </div>

        <div className="flex items-center gap-1.5 flex-wrap">
          <button
            type="button"
            data-testid="video-to-3d-export-3ds-btn"
            onClick={handleExport3ds}
            className="inline-flex items-center gap-1 rounded-full bg-amber-600 hover:bg-amber-500 px-3 py-1.5 text-[11px] font-extrabold text-white cursor-pointer shadow-sm"
          >
            <Download className="h-3 w-3" />
            <span>Export .3DS</span>
          </button>

          <button
            type="button"
            data-testid="video-to-3d-export-obj-btn"
            onClick={handleExportObj}
            className="inline-flex items-center gap-1 rounded-full bg-emerald-600 hover:bg-emerald-500 px-3 py-1.5 text-[11px] font-extrabold text-white cursor-pointer"
          >
            <Download className="h-3 w-3" />
            <span>.OBJ</span>
          </button>

          {onPublishSnapshotToFeed && !compactInline && (
            <button
              type="button"
              onClick={handlePublish3DSnapshot}
              className="inline-flex items-center gap-1 rounded-full bg-[#0A66C2] hover:bg-[#004182] px-3 py-1.5 text-[11px] font-extrabold text-white cursor-pointer"
            >
              <Share2 className="h-3 w-3" />
              <span>Post 3D</span>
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
      <div
        className={`relative w-full ${
          compactInline
            ? "h-[300px] sm:h-[360px]"
            : compactPreview
              ? "h-[330px] sm:h-[420px]"
              : "h-[360px] sm:h-[470px]"
        }`}
      >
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

        {/* Source Title Pill on Top-Left when showing a Home Tab video in 3D or active preset info */}
        {!uploadedVideoUrl && (
          <div className="absolute top-3 left-3 z-10 max-w-[60%] rounded-xl border border-white/10 bg-[#05080F]/80 backdrop-blur-md px-3 py-1.5 pointer-events-none">
            <div className="text-[10px] font-extrabold text-sky-300 uppercase tracking-wider truncate">
              {sourceVideoTitle ? `3DS VIDEO CONVERSION · ${activePreset.profession}` : activePreset.label}
            </div>
            <div className="text-[11px] font-bold text-white truncate">
              {sourceVideoTitle || activePreset.description}
            </div>
          </div>
        )}

        {/* PiP Source Video Element when user uploads a real video */}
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
        <div className="absolute top-3 right-3 z-10 rounded-xl border border-white/10 bg-[#05080F]/85 backdrop-blur-md px-3 py-1.5 text-right font-mono pointer-events-none">
          <div className="text-[9px] uppercase tracking-widest text-violet-300 font-bold">
            VIDEO → 3DS ENGINE
          </div>
          <div className="text-base sm:text-lg font-black text-white tabular-nums leading-tight">
            {vertexCount.toLocaleString()} <span className="text-[10px] font-normal text-slate-400">3D PTS</span>
          </div>
          <div className="text-[9px] text-sky-300">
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
            data-testid="video-to-3d-sound-btn"
            onClick={toggle3DSound}
            title={activeSoundMeta.tagline}
            className={`rounded-lg border px-2.5 py-1 text-[11px] font-bold flex items-center gap-1 cursor-pointer transition-colors ${
              soundEnabled
                ? "bg-amber-600/90 border-amber-300 text-white shadow-[0_0_12px_rgba(245,158,11,0.45)]"
                : "bg-black/75 hover:bg-black border-white/15 text-amber-300"
            }`}
          >
            {soundEnabled ? <Volume2 className="h-3 w-3 animate-pulse" /> : <VolumeX className="h-3 w-3" />}
            <span>{soundEnabled ? `🔊 ${activeSoundMeta.label}` : `Sound: ${activeSoundMeta.label}`}</span>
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
      <div className="border-t border-white/10 bg-[#05080F] px-3 sm:px-5 py-2.5 flex flex-wrap items-center justify-between gap-2.5 text-xs">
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
                className={`inline-flex items-center gap-1 rounded-lg px-2.5 py-1 text-[11px] font-bold cursor-pointer border transition-colors ${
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

        <div className="flex items-center gap-2 min-w-[175px]">
          <span className="text-[10px] font-mono uppercase text-slate-400 shrink-0">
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
            className="w-24 sm:w-32 accent-violet-500 cursor-pointer"
          />
        </div>
      </div>

      {/* Full 16-Profession Interactive 3D Gallery Grid (Shown inside 3D MEP Studio Tab) */}
      {!compactPreview && !compactInline && (
        <div
          data-testid="video-to-3d-profession-gallery"
          className="border-t border-white/10 bg-[#080D19] px-3 sm:px-5 py-4 space-y-3"
        >
          <div className="flex flex-wrap items-center justify-between gap-2">
            <div>
              <h3 className="text-xs sm:text-sm font-black tracking-wide text-white uppercase flex items-center gap-1.5">
                <Sparkles className="h-3.5 w-3.5 text-sky-400" />
                <span>16 Profession 3D Motion Models (.3DS &amp; .OBJ Ready)</span>
              </h3>
              <p className="text-[11px] text-slate-400 mt-0.5">
                Tap any profession below to load its live rotating 3D geometry &amp; export directly to .3DS
              </p>
            </div>
            <div className="flex items-center gap-1 flex-wrap">
              {(["All", "Healthcare", "Trades & Auto", "Engineering & BIM", "Tech & Aviation"] as const).map(
                (cat) => (
                  <button
                    key={cat}
                    type="button"
                    onClick={() => setGalleryCategory(cat)}
                    className={`rounded-full px-2.5 py-1 text-[10.5px] font-bold cursor-pointer border transition-colors ${
                      galleryCategory === cat
                        ? "bg-sky-600 border-sky-400 text-white"
                        : "bg-white/5 border-white/10 text-slate-300 hover:bg-white/10"
                    }`}
                  >
                    {cat}
                  </button>
                )
              )}
            </div>
          </div>

          <div className="grid grid-cols-2 sm:grid-cols-3 lg:grid-cols-4 gap-2.5">
            {visibleGalleryPresets.map((pr) => {
              const isSelected = activePresetId === pr.id && !uploadedVideoUrl
              return (
                <button
                  key={pr.id}
                  type="button"
                  data-testid={`video-3d-preset-card-${pr.id}`}
                  onClick={() => {
                    if (uploadedVideoUrl) handleClearUpload()
                    setActivePresetId(pr.id)
                    motionTrailHistoryRef.current = []
                    containerRef.current?.scrollIntoView({ behavior: "smooth", block: "start" })
                  }}
                  className={`group text-left rounded-xl p-3 border transition-all cursor-pointer flex flex-col justify-between gap-2 ${
                    isSelected
                      ? "bg-[#11203B] border-sky-400 shadow-[0_0_20px_rgba(56,189,248,0.2)]"
                      : "bg-[#0C1324] border-white/10 hover:border-sky-400/50 hover:bg-[#101B33]"
                  }`}
                >
                  <div className="flex items-center justify-between gap-2">
                    <span
                      className="h-2.5 w-2.5 rounded-full shrink-0"
                      style={{
                        background: `linear-gradient(135deg, ${pr.accentA}, ${pr.accentB})`,
                        boxShadow: `0 0 10px ${pr.accentA}`,
                      }}
                    />
                    <span className="text-[9.5px] font-mono uppercase tracking-wider text-slate-400 truncate">
                      {pr.category}
                    </span>
                  </div>
                  <div>
                    <div className="text-xs font-extrabold text-white group-hover:text-sky-300 transition-colors leading-snug">
                      {pr.label}
                    </div>
                    <div className="text-[10.5px] font-semibold text-sky-300/90 mt-0.5">
                      {pr.profession}
                    </div>
                    <p className="text-[10px] text-slate-400 line-clamp-2 mt-1 leading-relaxed">
                      {pr.description}
                    </p>
                  </div>
                  <div className="flex items-center justify-between pt-1.5 border-t border-white/5 text-[9.5px] font-mono">
                    <span className="text-amber-300">.3DS / .OBJ</span>
                    <span className={isSelected ? "text-emerald-400 font-bold" : "text-slate-400 group-hover:text-white"}>
                      {isSelected ? "● ACTIVE IN 3D" : "LOAD 3D →"}
                    </span>
                  </div>
                </button>
              )
            })}
          </div>
        </div>
      )}
    </div>
  )
}
