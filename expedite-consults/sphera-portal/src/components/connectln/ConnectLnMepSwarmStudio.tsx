"use client"

import React, { useState, useEffect, useMemo, useRef } from "react"
import {
  Play,
  Pause,
  CheckCircle2,
  Send,
  Layers,
  Sparkles,
  FileSignature,
  RotateCcw,
  Box,
  Video,
  ArrowLeft,
  ChevronLeft,
  ChevronRight,
  Grid2x2,
  Volume2,
  VolumeX,
} from "lucide-react"
import { ConnectLnVideoTo3DStudio } from "./ConnectLnVideoTo3DStudio"
import {
  ConnectLn3DSoundController,
  SOUNDSCAPE_LABELS,
  resolveSoundscapeForShell,
} from "@/lib/connectln-3d-sound-engine"
import {
  BLUEPRINT_CATEGORIES,
  CONNECTLN_3D_BLUEPRINTS,
  type BlueprintCategory,
  type BlueprintShellType,
} from "@/lib/connectln-3d-blueprints"

interface MepChatMessage {
  id: string
  agentId: string
  agentLabel: string
  color: string
  targetTag: string
  text: string
  timestamp: string
}

interface ConnectLnMepSwarmStudioProps {
  compactPreview?: boolean
  initialStudioMode?: "mep_swarm" | "video_to_3d"
  onExpandFullScreen?: () => void
  onReturnHome?: () => void
  onExportToPdfStudio?: () => void
  onPublishSnapshotToFeed?: (payload: { title: string; summary: string; imageDataUrl: string }) => void
}

function renderArchitecturalShell(
  shellType: BlueprintShellType,
  floorOpacity: (floor: "cellar" | "ground" | "mezzanine") => number,
  accentColor: string
) {
  if (shellType === "supertall_tower") {
    return (
      <g>
        {/* 5 Tall Stacked Sky-Lobby Plates */}
        {[0, 1, 2, 3, 4].map((lvl) => {
          const dy = lvl * 68
          return (
            <polygon
              key={`st_${lvl}`}
              points={`460,${115 + dy} 680,${235 + dy} 460,${330 + dy} 240,${210 + dy}`}
              fill="url(#floorPlateGrad)"
              stroke={lvl % 2 === 0 ? accentColor : "#64748B"}
              strokeOpacity={lvl % 2 === 0 ? 0.55 : 0.4}
              strokeWidth="1.2"
            />
          )
        })}
        {/* Tall Core Structural Columns */}
        {[
          [460, 48, 602],
          [680, 168, 507],
          [240, 142, 482],
          [460, 262, 602],
        ].map(([x, y1, y2], idx) => (
          <line key={`sc_${idx}`} x1={x} y1={y1} x2={x} y2={y2} stroke="#94A3B8" strokeOpacity="0.4" strokeWidth="1.2" />
        ))}
        {/* Crown Spire & Tuned Mass Damper */}
        <polygon points="460,26 520,60 460,94 400,60" fill={accentColor} fillOpacity="0.28" stroke={accentColor} />
        <line x1="460" y1="4" x2="460" y2="55" stroke="#BAE6FD" strokeWidth="2.2" />
      </g>
    )
  }

  if (shellType === "hangar_vault") {
    return (
      <g>
        {/* Clear-Span Hangar Slab */}
        <polygon
          points="460,260 835,465 340,655 85,485"
          fill="url(#floorPlateGrad)"
          stroke={accentColor}
          strokeOpacity="0.55"
          strokeWidth="1.4"
        />
        {/* 5 Arched Widebody Truss Ribs */}
        {[0, 1, 2, 3, 4].map((i) => {
          const ox = i * 74
          const oy = i * 40
          return (
            <path
              key={`truss_${i}`}
              d={`M ${135 + ox} ${465 - oy * 0.45} Q ${295 + ox} ${145 - oy * 0.15} ${475 + ox} ${285 + oy * 0.4}`}
              fill="none"
              stroke={accentColor}
              strokeOpacity="0.48"
              strokeWidth="2"
            />
          )
        })}
        {/* Widebody Aircraft Wireframe Silhouette Inside Hangar */}
        <path
          d="M 335 470 L 560 365 M 370 390 L 545 480 M 515 352 L 575 388"
          stroke="#BAE6FD"
          strokeOpacity="0.55"
          strokeWidth="3.5"
          strokeLinecap="round"
        />
      </g>
    )
  }

  if (shellType === "microgrid_array") {
    return (
      <g>
        {/* Site Pad */}
        <polygon
          points="460,250 825,455 340,655 95,485"
          fill="url(#floorPlateGrad)"
          stroke={accentColor}
          strokeOpacity="0.45"
          strokeWidth="1.2"
        />
        {/* 6 Angled Solar PV Canopy Arrays */}
        {[0, 1, 2].map((row) =>
          [0, 1].map((col) => {
            const bx = 210 + row * 125 + col * 110
            const by = 435 - row * 50 + col * 58
            return (
              <polygon
                key={`pv_${row}_${col}`}
                points={`${bx},${by} ${bx + 84},${by - 38} ${bx + 124},${by - 14} ${bx + 40},${by + 24}`}
                fill="#1D4ED8"
                fillOpacity="0.45"
                stroke="#FACC15"
                strokeOpacity="0.65"
                strokeWidth="1.2"
              />
            )
          })
        )}
        {/* BESS Battery Containers */}
        {[0, 1, 2, 3].map((i) => (
          <rect
            key={`bess_${i}`}
            x={545 + i * 36}
            y={370 + i * 20}
            width="28"
            height="46"
            rx="3"
            fill="#FACC15"
            fillOpacity="0.42"
            stroke="#FEF08A"
          />
        ))}
      </g>
    )
  }

  if (shellType === "metro_tunnel") {
    return (
      <g>
        {/* Concourse Upper Deck */}
        <g opacity={floorOpacity("mezzanine")}>
          <polygon
            points="460,185 805,375 340,540 115,405"
            fill="url(#floorPlateGrad)"
            stroke="#94A3B8"
            strokeOpacity="0.45"
          />
        </g>
        {/* Twin Subterranean Bore Tunnel Rings */}
        {[0, 1, 2, 3, 4, 5].map((i) => (
          <g key={`bore_${i}`}>
            <ellipse
              cx={245 + i * 86}
              cy={535 - i * 44}
              rx="48"
              ry="68"
              fill="none"
              stroke={accentColor}
              strokeOpacity="0.45"
              strokeWidth="1.8"
            />
            <ellipse
              cx={345 + i * 86}
              cy={585 - i * 44}
              rx="48"
              ry="68"
              fill="none"
              stroke="#60A5FA"
              strokeOpacity="0.4"
              strokeWidth="1.8"
            />
          </g>
        ))}
      </g>
    )
  }

  if (shellType === "auto_service_bay") {
    return (
      <g>
        {/* Concrete Service Floor Slab */}
        <polygon
          points="460,255 815,455 340,650 105,490"
          fill="url(#floorPlateGrad)"
          stroke={accentColor}
          strokeOpacity="0.5"
          strokeWidth="1.3"
        />
        {/* 4 Hydraulic 2-Post Vehicle Lifts */}
        {[0, 1, 2, 3].map((bay) => {
          const x = 250 + bay * 112
          const y = 480 - bay * 48
          return (
            <g key={`lift_${bay}`}>
              <rect x={x} y={y - 68} width="10" height="72" rx="2" fill="#FB923C" fillOpacity="0.65" stroke="#FED7AA" />
              <rect x={x + 48} y={y - 44} width="10" height="72" rx="2" fill="#FB923C" fillOpacity="0.65" stroke="#FED7AA" />
              {/* Vehicle Chassis Wireframe on Lift */}
              <polygon
                points={`${x + 6},${y - 34} ${x + 56},${y - 56} ${x + 92},${y - 36} ${x + 42},${y - 14}`}
                fill="#38BDF8"
                fillOpacity="0.28"
                stroke="#7DD3FC"
                strokeWidth="1.3"
              />
            </g>
          )
        })}
        {/* Overhead Roof Truss */}
        <polygon
          points="460,155 815,355 340,550 105,390"
          fill="none"
          stroke="#94A3B8"
          strokeOpacity="0.32"
          strokeDasharray="6 4"
        />
      </g>
    )
  }

  if (shellType === "data_hall" || shellType === "cleanroom_fab") {
    return (
      <g>
        {/* Raised Floor Sub-Plenum */}
        <g opacity={floorOpacity("cellar")}>
          <polygon
            points="460,305 815,500 340,660 105,525"
            fill="url(#floorPlateGrad)"
            stroke={accentColor}
            strokeOpacity="0.5"
          />
        </g>
        {/* Server Rack / Cleanroom Pod Rows */}
        {[0, 1, 2, 3, 4].map((row) => (
          <g key={`pod_${row}`}>
            <rect
              x={215 + row * 72}
              y={435 - row * 34}
              width="26"
              height="64"
              rx="3"
              fill={accentColor}
              fillOpacity="0.4"
              stroke="#E2E8F0"
              strokeOpacity="0.65"
            />
            <rect
              x={340 + row * 72}
              y={495 - row * 34}
              width="26"
              height="64"
              rx="3"
              fill="#6366F1"
              fillOpacity="0.42"
              stroke="#C7D2FE"
              strokeOpacity="0.65"
            />
          </g>
        ))}
        {/* Walkable Ceiling Plenum */}
        <g opacity={floorOpacity("mezzanine")}>
          <polygon
            points="460,180 815,375 340,535 105,400"
            fill="url(#floorPlateGrad)"
            stroke="#94A3B8"
            strokeOpacity="0.42"
          />
        </g>
      </g>
    )
  }

  // Default: stacked_floors, clinical_wing, timber_residence
  return (
    <g>
      <g opacity={floorOpacity("cellar")}>
        <polygon
          points="460,310 810,505 340,665 110,535"
          fill="url(#floorPlateGrad)"
          stroke="#475569"
          strokeOpacity="0.55"
          strokeWidth="1.2"
        />
      </g>
      <g opacity={floorOpacity("ground")}>
        <polygon
          points="460,245 810,440 340,600 110,470"
          fill="url(#floorPlateGrad)"
          stroke={shellType === "timber_residence" ? "#F59E0B" : "#64748B"}
          strokeOpacity="0.55"
          strokeWidth="1.2"
        />
      </g>
      <g opacity={floorOpacity("mezzanine")}>
        <polygon
          points="460,185 810,380 340,540 110,410"
          fill="url(#floorPlateGrad)"
          stroke={shellType === "timber_residence" ? "#FBBF24" : "#94A3B8"}
          strokeOpacity="0.48"
          strokeWidth="1.2"
        />
        {[
          [460, 185, 310],
          [810, 380, 505],
          [340, 540, 665],
          [110, 410, 535],
        ].map(([x, y1, y2], idx) => (
          <line
            key={`col_${idx}`}
            x1={x}
            y1={y1}
            x2={x}
            y2={y2}
            stroke={shellType === "timber_residence" ? "#F59E0B" : "#94A3B8"}
            strokeOpacity="0.42"
            strokeWidth="1.3"
          />
        ))}
      </g>
      {/* Vertical Mechanical Riser Shafts */}
      <polygon points="410,18 446,36 446,425 410,406" fill="url(#shaftExhGrad)" stroke="#CBD5E1" strokeOpacity="0.4" />
      <polygon points="484,12 520,30 520,442 484,424" fill="url(#shaftAirGrad)" stroke="#60A5FA" strokeOpacity="0.65" />
      <polygon points="402,22 442,4 484,22 444,40" fill={accentColor} fillOpacity="0.7" stroke="#BAE6FD" />
      <polygon points="402,22 444,40 444,62 402,44" fill="#0284C7" fillOpacity="0.7" />
      <rect x="148" y="492" width="32" height="54" rx="4" fill="#06B6D4" fillOpacity="0.55" stroke="#67E8F9" />
      <rect x="184" y="508" width="32" height="54" rx="4" fill="#0891B2" fillOpacity="0.65" stroke="#67E8F9" />
      <rect x="556" y="346" width="22" height="44" rx="3" fill="#A855F7" fillOpacity="0.68" stroke="#D8B4FE" />
    </g>
  )
}

export function ConnectLnMepSwarmStudio({
  compactPreview = false,
  initialStudioMode = "mep_swarm",
  onExpandFullScreen,
  onReturnHome,
  onExportToPdfStudio,
  onPublishSnapshotToFeed,
}: ConnectLnMepSwarmStudioProps) {
  const [presetId, setPresetId] = useState<string>("nyc_restaurant")
  const [galleryCategory, setGalleryCategory] = useState<BlueprintCategory>("All")
  const [isDrawingLive, setIsDrawingLive] = useState<boolean>(true)
  const [tick, setTick] = useState<number>(0)
  const [selectedSystem, setSelectedSystem] = useState<string>("all")
  const [floorSlice, setFloorSlice] = useState<"all" | "cellar" | "ground" | "mezzanine">("all")
  const [studioMode, setStudioMode] = useState<"mep_swarm" | "video_to_3d">(initialStudioMode)
  const [resolvedIssuesDelta, setResolvedIssuesDelta] = useState<number>(0)
  const [chatInput, setChatInput] = useState<string>("")
  const [soundEnabled, setSoundEnabled] = useState<boolean>(false)
  const soundCtrlRef = useRef<ConnectLn3DSoundController | null>(null)
  const studioTopRef = useRef<HTMLDivElement | null>(null)

  const activePreset = useMemo(
    () => CONNECTLN_3D_BLUEPRINTS.find((b) => b.id === presetId) || CONNECTLN_3D_BLUEPRINTS[0],
    [presetId]
  )
  const activePresetIdx = useMemo(
    () => CONNECTLN_3D_BLUEPRINTS.findIndex((b) => b.id === activePreset.id),
    [activePreset.id]
  )

  const [messages, setMessages] = useState<MepChatMessage[]>(() =>
    CONNECTLN_3D_BLUEPRINTS[0].messages.slice(0, 3).map((m, idx) => ({
      ...m,
      id: `init_${idx}`,
      timestamp: "Live",
    }))
  )

  const activeMepSoundProfile = resolveSoundscapeForShell(activePreset.id || activePreset.shellType)
  const activeMepSoundMeta = SOUNDSCAPE_LABELS[activeMepSoundProfile]

  // Sync distinct per-blueprint 3D soundscape when switching among the 16 MEP blueprints
  useEffect(() => {
    if (!soundEnabled || studioMode !== "mep_swarm" || !isDrawingLive) {
      soundCtrlRef.current?.stop()
      return
    }
    if (!soundCtrlRef.current) {
      soundCtrlRef.current = new ConnectLn3DSoundController()
    }
    soundCtrlRef.current.start(activeMepSoundProfile)
  }, [soundEnabled, studioMode, isDrawingLive, activeMepSoundProfile])

  useEffect(() => {
    return () => {
      soundCtrlRef.current?.stop()
    }
  }, [])

  const toggleMep3DSound = () => {
    if (!soundCtrlRef.current) {
      soundCtrlRef.current = new ConnectLn3DSoundController()
    }
    if (soundEnabled) {
      soundCtrlRef.current.stop()
      setSoundEnabled(false)
    } else {
      soundCtrlRef.current.start(activeMepSoundProfile)
      setSoundEnabled(true)
    }
  }

  // Reset live project chat & selected agent whenever user switches 3D blueprints
  useEffect(() => {
    setSelectedSystem("all")
    setResolvedIssuesDelta(0)
    setMessages(
      activePreset.messages.slice(0, 3).map((m, idx) => ({
        ...m,
        id: `${activePreset.id}_init_${idx}`,
        timestamp: "Live",
      }))
    )
  }, [activePreset])

  useEffect(() => {
    if (!isDrawingLive || studioMode !== "mep_swarm") return
    const interval = setInterval(() => {
      setTick((t) => t + 1)
    }, 950)
    return () => clearInterval(interval)
  }, [isDrawingLive, studioMode])

  useEffect(() => {
    if (!isDrawingLive || studioMode !== "mep_swarm" || tick === 0 || tick % 6 !== 0) return
    const pool = activePreset.messages
    const nextIdx = (Math.floor(tick / 6) + 2) % pool.length
    const template = pool[nextIdx]
    setMessages((prev) => [
      {
        ...template,
        id: `msg_${activePreset.id}_${tick}_${nextIdx}`,
        timestamp: "Just now",
      },
      ...prev.slice(0, 5),
    ])
    setResolvedIssuesDelta((d) => Math.min(activePreset.initialIssues, d + 3))
  }, [tick, isDrawingLive, studioMode, activePreset])

  const agentPartCounts = useMemo(() => {
    const map: Record<string, number> = {}
    activePreset.agents.forEach((a, idx) => {
      const growth = Math.floor((tick + idx) / 3)
      map[a.id] = a.baseParts + growth
    })
    return map
  }, [tick, activePreset])

  const totalPartsDrawn = useMemo(
    () => Object.values(agentPartCounts).reduce((sum, n) => sum + n, 0),
    [agentPartCounts]
  )

  const openRuleCheckIssues = Math.max(0, activePreset.initialIssues - resolvedIssuesDelta)

  const handleSelectBlueprint = (id: string, scrollUp = false) => {
    setPresetId(id)
    if (scrollUp) {
      studioTopRef.current?.scrollIntoView({ behavior: "smooth", block: "start" })
    }
  }

  const stepBlueprint = (dir: -1 | 1) => {
    const nextIdx = (activePresetIdx + dir + CONNECTLN_3D_BLUEPRINTS.length) % CONNECTLN_3D_BLUEPRINTS.length
    handleSelectBlueprint(CONNECTLN_3D_BLUEPRINTS[nextIdx].id)
  }

  const handleAutoResolveBatch = () => {
    setResolvedIssuesDelta((prev) => Math.min(activePreset.initialIssues, prev + 38))
    setMessages((prev) => [
      {
        id: `resolve_${Date.now()}`,
        agentId: activePreset.agents[0]?.id || "sys_0",
        agentLabel: "SWARM",
        color: "#10B981",
        targetTag: "@ALL",
        text: `Auto-rerouted 38 spatial clashes across ${activePreset.shortName} (0 code violations remaining in zone).`,
        timestamp: "Just now",
      },
      ...prev.slice(0, 5),
    ])
  }

  const handleSendDirective = (e: React.FormEvent) => {
    e.preventDefault()
    const clean = chatInput.trim()
    if (!clean) return
    const matchedAgent =
      activePreset.agents.find(
        (a) => clean.toUpperCase().includes(a.tag) || clean.toUpperCase().includes(a.label)
      ) || activePreset.agents[1]

    setMessages((prev) => [
      {
        id: `reply_${Date.now()}`,
        agentId: matchedAgent.id,
        agentLabel: matchedAgent.label,
        color: matchedAgent.color,
        targetTag: "@YOU",
        text: `Copy — applying "${clean.slice(0, 68)}" per ${matchedAgent.codeStandard}. Rerouting 3D geometry & re-running clash check.`,
        timestamp: "Just now",
      },
      ...prev.slice(0, 5),
    ])
    setResolvedIssuesDelta((prev) => Math.min(activePreset.initialIssues, prev + 6))
    setChatInput("")
  }

  const floorOpacity = (floor: "cellar" | "ground" | "mezzanine") => {
    if (floorSlice === "all") return 1
    return floorSlice === floor ? 1 : 0.16
  }

  const visibleBlueprints = useMemo(() => {
    if (galleryCategory === "All") return CONNECTLN_3D_BLUEPRINTS
    return CONNECTLN_3D_BLUEPRINTS.filter((b) => b.category === galleryCategory)
  }, [galleryCategory])

  return (
    <div
      ref={studioTopRef}
      data-testid="connectln-mep-3d-swarm-studio"
      className={`w-full rounded-2xl border border-zinc-800 bg-[#080C15] text-white shadow-2xl overflow-hidden ${
        compactPreview ? "" : "mx-auto max-w-6xl mb-16"
      }`}
    >
      {/* Top Studio Control Strip */}
      <div className="flex flex-wrap items-center justify-between gap-2 border-b border-white/10 bg-[#0C1220] px-3 sm:px-5 py-2.5">
        <div className="flex items-center gap-1.5 flex-wrap">
          {onReturnHome && !compactPreview && (
            <button
              type="button"
              onClick={onReturnHome}
              className="inline-flex items-center gap-1 rounded-full bg-white/10 hover:bg-white/20 px-2.5 py-1 text-[11px] font-bold text-zinc-200 cursor-pointer"
            >
              <ArrowLeft className="h-3 w-3" />
              <span>Feed</span>
            </button>
          )}
          <span className="inline-flex items-center gap-1.5 rounded-full bg-sky-500/15 border border-sky-400/30 px-2.5 py-0.5 text-[10px] font-black uppercase tracking-wider text-sky-300">
            <Box className="h-3 w-3" />
            <span>ConnectLn 3D Studio · 32 Models</span>
          </span>

          {studioMode === "mep_swarm" && (
            <div className="flex items-center gap-1">
              <button
                type="button"
                aria-label="Previous 3D blueprint"
                onClick={() => stepBlueprint(-1)}
                className="rounded-lg bg-white/10 hover:bg-white/20 p-1 text-white cursor-pointer"
              >
                <ChevronLeft className="h-3.5 w-3.5" />
              </button>
              <select
                aria-label="Select 3D engineering blueprint"
                data-testid="mep-blueprint-select"
                value={presetId}
                onChange={(e) => handleSelectBlueprint(e.target.value)}
                className="rounded-lg bg-[#131C2E] border border-white/15 px-2.5 py-1 text-[11px] font-bold text-zinc-100 cursor-pointer focus:outline-none max-w-[235px]"
              >
                {CONNECTLN_3D_BLUEPRINTS.map((b, idx) => (
                  <option key={b.id} value={b.id}>
                    {idx + 1}/16 · {b.locationTitle}
                  </option>
                ))}
              </select>
              <button
                type="button"
                aria-label="Next 3D blueprint"
                onClick={() => stepBlueprint(1)}
                className="rounded-lg bg-white/10 hover:bg-white/20 p-1 text-white cursor-pointer"
              >
                <ChevronRight className="h-3.5 w-3.5" />
              </button>
            </div>
          )}
        </div>

        <div className="flex items-center gap-1.5 flex-wrap">
          <div className="inline-flex rounded-lg bg-[#131C2E] border border-white/10 p-0.5 text-[10.5px] font-bold">
            <button
              type="button"
              data-testid="studio-mode-mep-swarm-btn"
              onClick={() => setStudioMode("mep_swarm")}
              className={`px-2.5 py-1 rounded-md cursor-pointer transition-colors ${
                studioMode === "mep_swarm" ? "bg-[#0A66C2] text-white" : "text-zinc-400 hover:text-white"
              }`}
            >
              3D MEP Swarm (16)
            </button>
            <button
              type="button"
              data-testid="studio-mode-video-to-3d-btn"
              onClick={() => setStudioMode("video_to_3d")}
              className={`px-2.5 py-1 rounded-md cursor-pointer transition-colors inline-flex items-center gap-1 ${
                studioMode === "video_to_3d" ? "bg-violet-600 text-white" : "text-zinc-400 hover:text-white"
              }`}
            >
              <Video className="h-3 w-3" />
              <span>Video → 3DS (16)</span>
            </button>
          </div>

          {studioMode === "mep_swarm" && (
            <>
              <button
                type="button"
                onClick={() => setIsDrawingLive((p) => !p)}
                className="inline-flex items-center gap-1 rounded-lg bg-white/10 hover:bg-white/20 px-2.5 py-1 text-[11px] font-bold text-white cursor-pointer"
              >
                {isDrawingLive ? <Pause className="h-3 w-3" /> : <Play className="h-3 w-3" />}
                <span>{isDrawingLive ? "Live" : "Paused"}</span>
              </button>

              <button
                type="button"
                data-testid="mep-3d-sound-btn"
                onClick={toggleMep3DSound}
                title={activeMepSoundMeta.tagline}
                className={`inline-flex items-center gap-1 rounded-lg border px-2.5 py-1 text-[11px] font-bold cursor-pointer transition-colors ${
                  soundEnabled
                    ? "bg-amber-600 border-amber-300 text-white shadow-[0_0_12px_rgba(245,158,11,0.45)]"
                    : "bg-white/10 hover:bg-white/20 border-white/10 text-amber-300"
                }`}
              >
                {soundEnabled ? <Volume2 className="h-3 w-3 animate-pulse" /> : <VolumeX className="h-3 w-3" />}
                <span>{soundEnabled ? activeMepSoundMeta.label : `Sound: ${activeMepSoundMeta.label}`}</span>
              </button>

              <button
                type="button"
                data-testid="mep-auto-resolve-btn"
                onClick={handleAutoResolveBatch}
                className="inline-flex items-center gap-1 rounded-lg bg-emerald-600 hover:bg-emerald-500 px-2.5 py-1 text-[11px] font-extrabold text-white cursor-pointer"
              >
                <CheckCircle2 className="h-3 w-3" />
                <span>Auto-Resolve</span>
              </button>
            </>
          )}

          {compactPreview && onExpandFullScreen ? (
            <button
              type="button"
              data-testid="mep-open-fullscreen-btn"
              onClick={onExpandFullScreen}
              className="inline-flex items-center gap-1 rounded-lg bg-[#0A66C2] hover:bg-[#004182] px-3 py-1 text-[11px] font-extrabold text-white cursor-pointer"
            >
              <Sparkles className="h-3 w-3" />
              <span>Explore All 32 3Ds →</span>
            </button>
          ) : (
            onExportToPdfStudio && (
              <button
                type="button"
                onClick={onExportToPdfStudio}
                className="inline-flex items-center gap-1 rounded-lg bg-[#0A66C2] hover:bg-[#004182] px-2.5 py-1 text-[11px] font-extrabold text-white cursor-pointer"
              >
                <FileSignature className="h-3 w-3" />
                <span>Export SOW PDF</span>
              </button>
            )
          )}
        </div>
      </div>

      {/* Main Stage: Either 16-Profession Video-to-3DS Engine OR 16-Blueprint 7-Agent 3D MEP Swarm */}
      {studioMode === "video_to_3d" ? (
        <ConnectLnVideoTo3DStudio
          compactPreview={compactPreview}
          onPublishSnapshotToFeed={onPublishSnapshotToFeed}
        />
      ) : (
        <div
          className="relative w-full overflow-hidden"
          style={{
            background: `radial-gradient(ellipse at center, ${activePreset.bgGlowColor} 0%, #080C15 74%)`,
          }}
        >
          {/* Top Overlay HUD: Location Title + Live Parts / Rule-Check Counters */}
          <div className="relative z-10 flex flex-col sm:flex-row sm:items-start justify-between gap-3 px-4 sm:px-6 pt-4 pb-2">
            <div className="space-y-2.5 max-w-md">
              <div>
                <div className="flex items-center gap-2 flex-wrap">
                  <h2 className="text-sm sm:text-base font-black tracking-[0.12em] text-white uppercase">
                    {activePreset.locationTitle}
                  </h2>
                  <span
                    className="rounded-full px-2 py-0.5 text-[9.5px] font-extrabold uppercase tracking-wider border"
                    style={{
                      color: activePreset.accentColor,
                      borderColor: `${activePreset.accentColor}55`,
                      backgroundColor: `${activePreset.accentColor}15`,
                    }}
                  >
                    {activePreset.professionTag}
                  </span>
                </div>
                <p className="text-[10px] sm:text-[11px] font-mono tracking-[0.1em] text-slate-400 uppercase mt-0.5">
                  {activePreset.floorsSubtitle}
                </p>
              </div>

              {/* PROJECT CHAT · REAL MESSAGES Overlay Panel */}
              <div
                data-testid="mep-project-chat-panel"
                className="rounded-xl border border-white/10 bg-[#060911]/85 backdrop-blur-md p-3 space-y-1.5 shadow-xl"
              >
                <div className="flex items-center justify-between text-[9.5px] font-mono uppercase tracking-[0.16em] text-slate-400">
                  <span>PROJECT CHAT · REAL MESSAGES</span>
                  <span className="inline-flex items-center gap-1 text-emerald-400">
                    <span className="h-1.5 w-1.5 rounded-full bg-emerald-400 animate-pulse" />
                    SYNCING
                  </span>
                </div>
                <div className="space-y-1.5 max-h-[116px] overflow-y-auto pr-1">
                  {messages.slice(0, 3).map((m) => (
                    <div key={m.id} className="text-[11px] leading-snug font-mono">
                      <span className="font-black mr-1.5" style={{ color: m.color }}>
                        {m.agentLabel}
                      </span>
                      <span className="text-sky-300 font-bold mr-1">{m.targetTag}</span>
                      <span className="text-slate-200">{m.text}</span>
                    </div>
                  ))}
                </div>
              </div>
            </div>

            {/* Right Telemetry Counter Box */}
            <div className="flex flex-row sm:flex-col items-end justify-between sm:justify-start gap-2 shrink-0">
              <div className="rounded-xl border border-white/10 bg-[#05080F]/90 px-4 py-2.5 text-right shadow-xl min-w-[175px]">
                <div
                  data-testid="mep-parts-drawn-counter"
                  className="text-3xl sm:text-4xl font-black tracking-tight tabular-nums text-white leading-none"
                >
                  {totalPartsDrawn}
                </div>
                <div className="text-[10px] font-mono uppercase tracking-[0.16em] text-slate-400 mt-1">
                  PARTS DRAWN
                </div>
              </div>
              <div
                data-testid="mep-open-issues-counter"
                className={`rounded-lg border px-3 py-1 text-[10.5px] font-mono font-black tracking-wider uppercase ${
                  openRuleCheckIssues === 0
                    ? "bg-emerald-500/15 border-emerald-400/40 text-emerald-300"
                    : "bg-rose-500/15 border-rose-500/40 text-rose-400"
                }`}
              >
                {openRuleCheckIssues === 0
                  ? "✓ 0 OPEN RULE-CHECK ISSUES"
                  : `${openRuleCheckIssues} OPEN RULE-CHECK ISSUES`}
              </div>

              {/* Floor Slice Selector */}
              <div className="hidden sm:flex items-center gap-1 rounded-lg bg-[#05080F]/80 border border-white/10 p-1 text-[10px] font-bold">
                <Layers className="h-3 w-3 text-slate-400 ml-1" />
                {(["all", "cellar", "ground", "mezzanine"] as const).map((fl) => (
                  <button
                    key={fl}
                    type="button"
                    onClick={() => setFloorSlice(fl)}
                    className={`px-2 py-0.5 rounded capitalize cursor-pointer ${
                      floorSlice === fl ? "bg-sky-600 text-white" : "text-slate-400 hover:text-white"
                    }`}
                  >
                    {fl}
                  </button>
                ))}
              </div>
            </div>
          </div>

          {/* 3D ISOMETRIC BUILDING & 7-AGENT LIVE DRAWING SVG CANVAS */}
          <div className={`relative w-full ${compactPreview ? "h-[330px] sm:h-[420px]" : "h-[370px] sm:h-[500px]"}`}>
            <svg
              viewBox="0 0 920 680"
              className="w-full h-full block select-none"
              preserveAspectRatio="xMidYMid meet"
            >
              <defs>
                <linearGradient id="shaftAirGrad" x1="0" y1="0" x2="0" y2="1">
                  <stop offset="0%" stopColor="#3B82F6" stopOpacity="0.88" />
                  <stop offset="100%" stopColor="#1D4ED8" stopOpacity="0.45" />
                </linearGradient>
                <linearGradient id="shaftExhGrad" x1="0" y1="0" x2="0" y2="1">
                  <stop offset="0%" stopColor="#E2E8F0" stopOpacity="0.55" />
                  <stop offset="100%" stopColor="#64748B" stopOpacity="0.28" />
                </linearGradient>
                <linearGradient id="floorPlateGrad" x1="0" y1="0" x2="1" y2="1">
                  <stop offset="0%" stopColor="#1E293B" stopOpacity="0.34" />
                  <stop offset="100%" stopColor="#0F172A" stopOpacity="0.14" />
                </linearGradient>
                <filter id="neonGlow" x="-20%" y="-20%" width="140%" height="140%">
                  <feGaussianBlur stdDeviation="2.2" result="blur" />
                  <feMerge>
                    <feMergeNode in="blur" />
                    <feMergeNode in="SourceGraphic" />
                  </feMerge>
                </filter>
              </defs>

              {/* Isometric Background Perspective Grid */}
              <g stroke="#334155" strokeOpacity="0.22" strokeWidth="1">
                {[0, 1, 2, 3, 4, 5, 6, 7].map((i) => (
                  <line
                    key={`g1_${i}`}
                    x1={90 + i * 75}
                    y1={160 + i * 42}
                    x2={490 + i * 75}
                    y2={385 + i * 42}
                  />
                ))}
                {[0, 1, 2, 3, 4, 5, 6, 7].map((i) => (
                  <line
                    key={`g2_${i}`}
                    x1={490 - i * 60}
                    y1={140 + i * 34}
                    x2={830 - i * 60}
                    y2={330 + i * 34}
                  />
                ))}
              </g>

              {/* Dynamic 3D Architectural Shell per Blueprint */}
              {renderArchitecturalShell(activePreset.shellType, floorOpacity, activePreset.accentColor)}

              {/* 7 COLOR-CODED LIVE-DRAWING SYSTEM LINES + ANIMATED AGENT CURSORS */}
              {activePreset.agents.map((agent, aIdx) => {
                const isHighlighted = selectedSystem === "all" || selectedSystem === agent.id
                const opacity = isHighlighted ? 1 : 0.14
                const cursorPt = agent.cursorPath[(tick + aIdx) % agent.cursorPath.length]

                return (
                  <g key={agent.id} opacity={opacity} style={{ transition: "opacity 250ms ease" }}>
                    <path
                      d={agent.pathD}
                      fill="none"
                      stroke={agent.color}
                      strokeWidth={selectedSystem === agent.id ? 4.2 : 2.8}
                      strokeLinecap="round"
                      strokeLinejoin="round"
                      filter="url(#neonGlow)"
                    />
                    <circle cx={cursorPt.x} cy={cursorPt.y} r="5.5" fill={agent.color} fillOpacity="0.35" />
                    <circle cx={cursorPt.x} cy={cursorPt.y} r="2.8" fill="#FFFFFF" />

                    <g
                      transform={`translate(${cursorPt.x}, ${cursorPt.y})`}
                      style={{ transition: "transform 850ms cubic-bezier(0.22, 1, 0.36, 1)" }}
                    >
                      <polygon
                        points="0,0 11,8 5,10 3,15"
                        fill="#FFFFFF"
                        stroke="#080C15"
                        strokeWidth="1.2"
                      />
                      <rect
                        x="11"
                        y="7"
                        width={agent.agentName.length * 6.3 + 14}
                        height="19"
                        rx="4"
                        fill={agent.color}
                        fillOpacity="0.94"
                      />
                      <text
                        x="18"
                        y="19.5"
                        fill={agent.color === "#E2E8F0" || agent.color === "#EAB308" ? "#090D16" : "#FFFFFF"}
                        fontSize="9.1"
                        fontFamily="monospace"
                        fontWeight="900"
                        letterSpacing="0.4"
                      >
                        {agent.agentName}
                      </text>
                    </g>
                  </g>
                )
              })}
            </svg>
          </div>

          {/* Interactive Directive Input Bar */}
          <form
            onSubmit={handleSendDirective}
            className="flex items-center gap-2 border-t border-white/10 bg-[#0A101C] px-3 sm:px-5 py-2.5"
          >
            <input
              type="text"
              value={chatInput}
              onChange={(e) => setChatInput(e.target.value)}
              placeholder={`Command ${activePreset.shortName} agents (e.g. ${activePreset.agents[6]?.tag || "@FIRE"} reroute clash, ${activePreset.agents[5]?.tag || "@PWR"} verify clearance)...`}
              className="flex-1 min-w-0 rounded-lg bg-[#121B2D] border border-white/15 px-3 py-1.5 text-xs text-white placeholder:text-slate-400 focus:border-sky-400 focus:outline-none"
            />
            <button
              type="submit"
              className="shrink-0 inline-flex items-center gap-1 rounded-lg bg-[#0A66C2] hover:bg-[#004182] px-3.5 py-1.5 text-xs font-extrabold text-white cursor-pointer"
            >
              <Send className="h-3.5 w-3.5" />
              <span>Dispatch</span>
            </button>
            {selectedSystem !== "all" && (
              <button
                type="button"
                onClick={() => setSelectedSystem("all")}
                className="shrink-0 inline-flex items-center gap-1 rounded-lg bg-white/10 hover:bg-white/20 px-2.5 py-1.5 text-[11px] font-bold text-slate-200 cursor-pointer"
              >
                <RotateCcw className="h-3 w-3" />
                <span>All 7</span>
              </button>
            )}
          </form>

          {/* Bottom 7-Agent Circular System Dock */}
          <div
            data-testid="mep-7-agent-dock"
            className="border-t border-white/10 bg-[#05080F] px-3 sm:px-6 py-3.5 space-y-2.5"
          >
            <div className="flex items-center justify-between gap-2 flex-wrap">
              <span className="text-[10px] font-mono uppercase tracking-[0.2em] text-slate-400">
                7 AI AGENTS · ONE PER SYSTEM · DRAWING LIVE
              </span>
              <span className="text-[10px] font-mono text-slate-500">
                Tap any agent to solo/inspect code compliance
              </span>
            </div>

            <div className="grid grid-cols-2 sm:grid-cols-4 lg:grid-cols-7 gap-2">
              {activePreset.agents.map((agent) => {
                const isSelected = selectedSystem === agent.id
                return (
                  <button
                    key={agent.id}
                    type="button"
                    onClick={() => setSelectedSystem((prev) => (prev === agent.id ? "all" : agent.id))}
                    className={`flex flex-col items-center justify-center rounded-xl py-2 px-1 transition-all cursor-pointer border ${
                      isSelected
                        ? "bg-white/15 border-white/40 scale-[1.03]"
                        : "bg-white/[0.03] border-white/5 hover:bg-white/10"
                    }`}
                  >
                    <span
                      className="h-8 w-8 rounded-full flex items-center justify-center font-black text-xs shadow-md mb-1.5"
                      style={{
                        backgroundColor: agent.color,
                        color: agent.color === "#E2E8F0" || agent.color === "#EAB308" ? "#090D16" : "#FFFFFF",
                        boxShadow: `0 0 14px ${agent.glow}`,
                      }}
                    >
                      {agent.code}
                    </span>
                    <span className="text-[9.5px] font-extrabold tracking-wider text-white truncate max-w-full">
                      {agent.label}
                    </span>
                    <span className="text-[9px] font-mono text-slate-400 tabular-nums">
                      {agentPartCounts[agent.id] || agent.baseParts} PARTS
                    </span>
                  </button>
                )
              })}
            </div>
          </div>

          {/* FULL 16-BLUEPRINT MULTI-PROFESSION 3D GALLERY GRID (Shown in Full 3D MEP Tab) */}
          {!compactPreview && (
            <div
              data-testid="mep-3d-blueprint-gallery"
              className="border-t border-white/10 bg-[#070B14] px-3 sm:px-6 py-5 space-y-4"
            >
              <div className="flex flex-wrap items-center justify-between gap-2.5">
                <div>
                  <h3 className="text-xs sm:text-sm font-black uppercase tracking-wider text-white flex items-center gap-1.5">
                    <Grid2x2 className="h-4 w-4 text-sky-400" />
                    <span>16 Multi-Profession 3D Engineering Blueprints (Live 7-Agent Swarm)</span>
                  </h3>
                  <p className="text-[11px] text-slate-400 mt-0.5">
                    Click any 3D blueprint below to load its architectural shell, 7 specialized AI agents &amp; live clash resolution — or switch to{" "}
                    <button
                      type="button"
                      onClick={() => setStudioMode("video_to_3d")}
                      className="text-violet-300 font-bold underline hover:text-violet-200 cursor-pointer"
                    >
                      Video → 3DS (16 Profession Point Clouds)
                    </button>
                    .
                  </p>
                </div>

                {/* Category Filter Pills */}
                <div className="flex items-center gap-1 flex-wrap">
                  {BLUEPRINT_CATEGORIES.map((cat) => (
                    <button
                      key={cat}
                      type="button"
                      onClick={() => setGalleryCategory(cat)}
                      className={`rounded-full px-2.5 py-1 text-[10.5px] font-bold cursor-pointer border transition-colors ${
                        galleryCategory === cat
                          ? "bg-[#0A66C2] border-sky-400 text-white"
                          : "bg-white/5 border-white/10 text-slate-300 hover:bg-white/10"
                      }`}
                    >
                      {cat === "All" ? `All (${CONNECTLN_3D_BLUEPRINTS.length})` : cat}
                    </button>
                  ))}
                </div>
              </div>

              <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-3">
                {visibleBlueprints.map((bp) => {
                  const isActive = bp.id === activePreset.id
                  return (
                    <button
                      key={bp.id}
                      type="button"
                      data-testid={`mep-blueprint-card-${bp.id}`}
                      onClick={() => handleSelectBlueprint(bp.id, true)}
                      className={`group text-left rounded-xl border overflow-hidden transition-all cursor-pointer flex flex-col justify-between ${
                        isActive
                          ? "border-sky-400 bg-[#10203A] shadow-[0_0_24px_rgba(56,189,248,0.22)]"
                          : "border-white/10 bg-[#0B1221] hover:border-sky-400/50 hover:bg-[#0F192E]"
                      }`}
                    >
                      {/* Mini Live Isometric 3D Blueprint Thumbnail */}
                      <div
                        className="relative h-28 w-full overflow-hidden border-b border-white/10"
                        style={{
                          background: `radial-gradient(ellipse at center, ${bp.bgGlowColor} 0%, #060911 85%)`,
                        }}
                      >
                        <svg viewBox="0 0 920 680" className="w-full h-full opacity-90 group-hover:scale-105 transition-transform duration-300">
                          {renderArchitecturalShell(bp.shellType, () => 1, bp.accentColor)}
                          {bp.agents.map((ag) => (
                            <path
                              key={`${bp.id}_${ag.id}`}
                              d={ag.pathD}
                              fill="none"
                              stroke={ag.color}
                              strokeWidth="4"
                              strokeOpacity="0.82"
                            />
                          ))}
                        </svg>
                        <span
                          className="absolute top-2 left-2 rounded-md px-1.5 py-0.5 text-[9px] font-mono font-bold uppercase tracking-wider bg-black/75 border"
                          style={{ color: bp.accentColor, borderColor: `${bp.accentColor}55` }}
                        >
                          {bp.professionTag}
                        </span>
                        <span className="absolute bottom-2 right-2 rounded bg-black/80 px-1.5 py-0.5 text-[9px] font-mono text-white font-bold">
                          {bp.basePartsTotal} PARTS
                        </span>
                      </div>

                      <div className="p-3 space-y-1.5 flex-1 flex flex-col justify-between">
                        <div>
                          <div className="text-xs font-extrabold text-white group-hover:text-sky-300 transition-colors leading-snug">
                            {bp.shortName}
                          </div>
                          <div className="text-[10px] font-mono text-slate-400 mt-0.5 truncate">
                            {bp.locationTitle}
                          </div>
                        </div>

                        <div className="flex items-center justify-between pt-2 border-t border-white/5 text-[9.5px] font-mono">
                          <div className="flex items-center -space-x-1">
                            {bp.agents.slice(0, 5).map((a) => (
                              <span
                                key={`dot_${bp.id}_${a.id}`}
                                className="h-3.5 w-3.5 rounded-full border border-[#070B14]"
                                style={{ backgroundColor: a.color }}
                              />
                            ))}
                          </div>
                          <span className={isActive ? "text-emerald-400 font-bold" : "text-sky-300 group-hover:text-white"}>
                            {isActive ? "● LIVE ON STAGE" : "LOAD 3D →"}
                          </span>
                        </div>
                      </div>
                    </button>
                  )
                })}
              </div>
            </div>
          )}
        </div>
      )}
    </div>
  )
}
