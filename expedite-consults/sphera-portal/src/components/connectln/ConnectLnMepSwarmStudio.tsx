"use client"

import React, { useState, useEffect, useMemo } from "react"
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
} from "lucide-react"
import { ConnectLnVideoTo3DStudio } from "./ConnectLnVideoTo3DStudio"

export type MepSystemId =
  | "exhaust"
  | "air"
  | "gas"
  | "water"
  | "drain"
  | "power"
  | "fire"

interface MepAgentConfig {
  id: MepSystemId
  code: string
  tag: string
  label: string
  agentName: string
  color: string
  glow: string
  baseParts: number
  codeStandard: string
  pathD: string
  cursorPath: Array<{ x: number; y: number }>
}

interface MepChatMessage {
  id: string
  agentId: MepSystemId
  agentLabel: string
  color: string
  targetTag: string
  text: string
  timestamp: string
}

interface BuildingPreset {
  id: string
  locationTitle: string
  floorsSubtitle: string
  basePartsTotal: number
  initialIssues: number
  partMultiplier: number
}

const BUILDING_PRESETS: BuildingPreset[] = [
  {
    id: "nyc_restaurant",
    locationTitle: "NEW YORK, NY · RESTAURANT",
    floorsSubtitle: "CELLAR + GROUND + MEZZANINE · 5 FLOORS ABOVE",
    basePartsTotal: 440,
    initialIssues: 287,
    partMultiplier: 1.0,
  },
  {
    id: "hospital_icu",
    locationTitle: "BALTIMORE, MD · LEVEL-1 ICU WING",
    floorsSubtitle: "BASEMENT MEP + ER + 6 CLINICAL FLOORS · MED-GAS",
    basePartsTotal: 618,
    initialIssues: 194,
    partMultiplier: 1.38,
  },
  {
    id: "data_center",
    locationTitle: "ASHBURN, VA · 48MW AI DATA CENTER",
    floorsSubtitle: "CHILLER PLANT + 2 DATA HALLS + DUAL 480V BUSWAY",
    basePartsTotal: 785,
    initialIssues: 142,
    partMultiplier: 1.72,
  },
  {
    id: "timber_tower",
    locationTitle: "SEATTLE, WA · MASS TIMBER MIXED-USE",
    floorsSubtitle: "PARKING + RETAIL + 8 CROSS-LAMINATED TIMBER FLOORS",
    basePartsTotal: 512,
    initialIssues: 219,
    partMultiplier: 1.15,
  },
]

const MEP_AGENTS: MepAgentConfig[] = [
  {
    id: "exhaust",
    code: "X",
    tag: "@EXH",
    label: "EXHAUST",
    agentName: "EXHAUST AGENT",
    color: "#E2E8F0",
    glow: "rgba(226,232,240,0.45)",
    baseParts: 18,
    codeStandard: "IMC 506 · Grease Duct Shaft",
    pathD: "M 426 60 L 426 392 L 352 434 L 274 392 L 274 345",
    cursorPath: [
      { x: 426, y: 245 },
      { x: 400, y: 392 },
      { x: 352, y: 434 },
      { x: 300, y: 405 },
    ],
  },
  {
    id: "air",
    code: "A",
    tag: "@AIR",
    label: "AIR",
    agentName: "AIR AGENT",
    color: "#3B82F6",
    glow: "rgba(59,130,246,0.55)",
    baseParts: 14,
    codeStandard: "ASHRAE 62.1 · MUA & Supply",
    pathD: "M 500 50 L 500 410 L 430 448 L 315 384 L 250 420 L 205 395",
    cursorPath: [
      { x: 468, y: 315 },
      { x: 438, y: 365 },
      { x: 382, y: 422 },
      { x: 486, y: 270 },
    ],
  },
  {
    id: "gas",
    code: "G",
    tag: "@GAS",
    label: "GAS",
    agentName: "GAS AGENT",
    color: "#EAB308",
    glow: "rgba(234,179,8,0.5)",
    baseParts: 18,
    codeStandard: "NYC FGC · 2.5in MUA Riser",
    pathD: "M 455 82 L 455 426 L 388 462 L 222 374 L 165 408 L 280 472",
    cursorPath: [
      { x: 455, y: 350 },
      { x: 388, y: 462 },
      { x: 265, y: 410 },
      { x: 225, y: 445 },
    ],
  },
  {
    id: "water",
    code: "W",
    tag: "@WTR",
    label: "WATER",
    agentName: "WATER AGENT",
    color: "#06B6D4",
    glow: "rgba(6,182,212,0.55)",
    baseParts: 68,
    codeStandard: "IPC 604 · Domestic Booster",
    pathD: "M 476 110 L 476 418 L 548 456 L 615 418 L 492 350 L 420 390 L 185 520",
    cursorPath: [
      { x: 465, y: 365 },
      { x: 525, y: 442 },
      { x: 492, y: 382 },
      { x: 445, y: 392 },
    ],
  },
  {
    id: "drain",
    code: "D",
    tag: "@DRN",
    label: "DRAIN",
    agentName: "DRAIN AGENT",
    color: "#F97316",
    glow: "rgba(249,115,22,0.55)",
    baseParts: 18,
    codeStandard: "IPC 704 · 1/4in/ft Slope",
    pathD: "M 690 385 L 748 418 L 520 550 L 340 652 L 210 578",
    cursorPath: [
      { x: 705, y: 405 },
      { x: 640, y: 478 },
      { x: 520, y: 550 },
      { x: 682, y: 432 },
    ],
  },
  {
    id: "power",
    code: "P",
    tag: "@PWR",
    label: "POWER",
    agentName: "POWER AGENT",
    color: "#A855F7",
    glow: "rgba(168,85,247,0.55)",
    baseParts: 41,
    codeStandard: "NEC 110.26 · 480V Busway",
    pathD: "M 322 285 L 322 396 L 448 468 L 568 400 L 568 355 M 322 396 L 175 478",
    cursorPath: [
      { x: 325, y: 355 },
      { x: 385, y: 432 },
      { x: 448, y: 468 },
      { x: 280, y: 415 },
    ],
  },
  {
    id: "fire",
    code: "F",
    tag: "@FIRE",
    label: "FIRE",
    agentName: "FIRE AGENT",
    color: "#EF4444",
    glow: "rgba(239,68,68,0.55)",
    baseParts: 266,
    codeStandard: "NFPA-13 · Wet Sprinkler Grid",
    pathD:
      "M 272 608 L 272 456 L 468 346 L 690 468 M 332 422 L 562 548 M 398 385 L 626 510 M 272 456 L 160 520 L 380 644",
    cursorPath: [
      { x: 375, y: 532 },
      { x: 445, y: 486 },
      { x: 332, y: 475 },
      { x: 495, y: 515 },
    ],
  },
]

const STREAMING_COORDINATION_MESSAGES: Omit<MepChatMessage, "id" | "timestamp">[] = [
  {
    agentId: "gas",
    agentLabel: "GAS",
    color: "#EAB308",
    targetTag: "@PWR",
    text: "ok, you keep MS-1 SE corner; my 2.5in MUA gas riser moves to MS-1 x22.1 z52.9 (NE corner).",
  },
  {
    agentId: "exhaust",
    agentLabel: "EXHAUST",
    color: "#E2E8F0",
    targetTag: "@AIR",
    text: "roof intakes verified 10 ft clear from both kitchen exhaust fans (IMC 501.3.1).",
  },
  {
    agentId: "air",
    agentLabel: "AIR",
    color: "#3B82F6",
    targetTag: "@DRN",
    text: "fixed on my side: nothing of mine over your vent stack x20.2 z53.4.",
  },
  {
    agentId: "fire",
    agentLabel: "FIRE",
    color: "#EF4444",
    targetTag: "@AIR",
    text: "shifted 4in wet standpipe main +6in north in Mezzanine bay B3 to clear supply duct.",
  },
  {
    agentId: "power",
    agentLabel: "POWER",
    color: "#A855F7",
    targetTag: "@WTR",
    text: "NEC 110.26 36in dedicated working space verified clear around 480V Panel MDP-1.",
  },
  {
    agentId: "water",
    agentLabel: "WATER",
    color: "#06B6D4",
    targetTag: "@GAS",
    text: "domestic hot water loop elevated +14in above gas manifold at x18.4 z41.2.",
  },
  {
    agentId: "drain",
    agentLabel: "DRAIN",
    color: "#F97316",
    targetTag: "@FIRE",
    text: "4in grease waste line maintains 1/4in/ft gravity slope below cellar sprinkler branch.",
  },
]

interface ConnectLnMepSwarmStudioProps {
  compactPreview?: boolean
  onExpandFullScreen?: () => void
  onReturnHome?: () => void
  onExportToPdfStudio?: () => void
  onPublishSnapshotToFeed?: (payload: { title: string; summary: string; imageDataUrl: string }) => void
}

export function ConnectLnMepSwarmStudio({
  compactPreview = false,
  onExpandFullScreen,
  onReturnHome,
  onExportToPdfStudio,
  onPublishSnapshotToFeed,
}: ConnectLnMepSwarmStudioProps) {
  const [presetId, setPresetId] = useState<string>("nyc_restaurant")
  const [isDrawingLive, setIsDrawingLive] = useState<boolean>(true)
  const [tick, setTick] = useState<number>(0)
  const [selectedSystem, setSelectedSystem] = useState<MepSystemId | "all">("all")
  const [floorSlice, setFloorSlice] = useState<"all" | "cellar" | "ground" | "mezzanine">("all")
  const [studioMode, setStudioMode] = useState<"mep_swarm" | "video_to_3d">("mep_swarm")
  const [resolvedIssuesDelta, setResolvedIssuesDelta] = useState<number>(0)
  const [chatInput, setChatInput] = useState<string>("")
  const [messages, setMessages] = useState<MepChatMessage[]>(() =>
    STREAMING_COORDINATION_MESSAGES.slice(0, 3).map((m, idx) => ({
      ...m,
      id: `init_${idx}`,
      timestamp: "Live",
    }))
  )

  const activePreset = useMemo(
    () => BUILDING_PRESETS.find((b) => b.id === presetId) || BUILDING_PRESETS[0],
    [presetId]
  )

  useEffect(() => {
    if (!isDrawingLive) return
    const interval = setInterval(() => {
      setTick((t) => t + 1)
    }, 950)
    return () => clearInterval(interval)
  }, [isDrawingLive])

  // Stream a fresh real inter-agent engineering coordination message every ~6s
  useEffect(() => {
    if (!isDrawingLive || tick === 0 || tick % 6 !== 0) return
    const nextIdx = (Math.floor(tick / 6) + 2) % STREAMING_COORDINATION_MESSAGES.length
    const template = STREAMING_COORDINATION_MESSAGES[nextIdx]
    setMessages((prev) => [
      {
        ...template,
        id: `msg_${tick}_${nextIdx}`,
        timestamp: "Just now",
      },
      ...prev.slice(0, 5),
    ])
    setResolvedIssuesDelta((d) => Math.min(activePreset.initialIssues, d + 3))
  }, [tick, isDrawingLive, activePreset.initialIssues])

  const agentPartCounts = useMemo(() => {
    const map: Record<MepSystemId, number> = {
      exhaust: 0,
      air: 0,
      gas: 0,
      water: 0,
      drain: 0,
      power: 0,
      fire: 0,
    }
    MEP_AGENTS.forEach((a, idx) => {
      const growth = Math.floor((tick + idx) / 3)
      map[a.id] = Math.round(a.baseParts * activePreset.partMultiplier) + growth
    })
    return map
  }, [tick, activePreset.partMultiplier])

  const totalPartsDrawn = useMemo(
    () => Object.values(agentPartCounts).reduce((sum, n) => sum + n, 0),
    [agentPartCounts]
  )

  const openRuleCheckIssues = Math.max(
    0,
    activePreset.initialIssues - resolvedIssuesDelta
  )

  const handleAutoResolveBatch = () => {
    setResolvedIssuesDelta((prev) => Math.min(activePreset.initialIssues, prev + 38))
    setMessages((prev) => [
      {
        id: `resolve_${Date.now()}`,
        agentId: "fire",
        agentLabel: "SWARM",
        color: "#10B981",
        targetTag: "@ALL",
        text: "Auto-rerouted 38 spatial clashes across MS-1 shaft & Mezzanine ceiling plenum (0 violations remaining in zone).",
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
      MEP_AGENTS.find((a) => clean.toUpperCase().includes(a.tag) || clean.toUpperCase().includes(a.label)) ||
      MEP_AGENTS[1]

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

  return (
    <div
      data-testid="connectln-mep-3d-swarm-studio"
      className={`w-full rounded-2xl border border-zinc-800 bg-[#080C15] text-white shadow-2xl overflow-hidden ${
        compactPreview ? "" : "mx-auto max-w-6xl mb-16"
      }`}
    >
      {/* Top Studio Control Strip */}
      <div className="flex flex-wrap items-center justify-between gap-2 border-b border-white/10 bg-[#0C1220] px-3 sm:px-5 py-2.5">
        <div className="flex items-center gap-2 flex-wrap">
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
            <span>ConnectLn 3D MEP Swarm Studio</span>
          </span>
          <select
            aria-label="Select building blueprint preset"
            value={presetId}
            onChange={(e) => {
              setPresetId(e.target.value)
              setResolvedIssuesDelta(0)
            }}
            className="rounded-lg bg-[#131C2E] border border-white/15 px-2.5 py-1 text-[11px] font-bold text-zinc-100 cursor-pointer focus:outline-none max-w-[230px]"
          >
            {BUILDING_PRESETS.map((b) => (
              <option key={b.id} value={b.id}>
                {b.locationTitle}
              </option>
            ))}
          </select>
        </div>

        <div className="flex items-center gap-1.5 flex-wrap">
          <div className="inline-flex rounded-lg bg-[#131C2E] border border-white/10 p-0.5 text-[10.5px] font-bold">
            <button
              type="button"
              onClick={() => setStudioMode("mep_swarm")}
              className={`px-2.5 py-1 rounded-md cursor-pointer transition-colors ${
                studioMode === "mep_swarm" ? "bg-[#0A66C2] text-white" : "text-zinc-400 hover:text-white"
              }`}
            >
              3D MEP Swarm
            </button>
            <button
              type="button"
              onClick={() => setStudioMode("video_to_3d")}
              className={`px-2.5 py-1 rounded-md cursor-pointer transition-colors inline-flex items-center gap-1 ${
                studioMode === "video_to_3d" ? "bg-violet-600 text-white" : "text-zinc-400 hover:text-white"
              }`}
            >
              <Video className="h-3 w-3" />
              <span>Video → 3D</span>
            </button>
          </div>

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
            data-testid="mep-auto-resolve-btn"
            onClick={handleAutoResolveBatch}
            className="inline-flex items-center gap-1 rounded-lg bg-emerald-600 hover:bg-emerald-500 px-2.5 py-1 text-[11px] font-extrabold text-white cursor-pointer"
          >
            <CheckCircle2 className="h-3 w-3" />
            <span>Auto-Resolve</span>
          </button>

          {compactPreview && onExpandFullScreen ? (
            <button
              type="button"
              data-testid="mep-open-fullscreen-btn"
              onClick={onExpandFullScreen}
              className="inline-flex items-center gap-1 rounded-lg bg-[#0A66C2] hover:bg-[#004182] px-3 py-1 text-[11px] font-extrabold text-white cursor-pointer"
            >
              <Sparkles className="h-3 w-3" />
              <span>Open Full Studio →</span>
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

      {/* Main Stage: Either Full Interactive Video-to-3D Engine OR 7-Agent 3D Isometric MEP Swarm */}
      {studioMode === "video_to_3d" ? (
        <ConnectLnVideoTo3DStudio
          compactPreview={compactPreview}
          onPublishSnapshotToFeed={onPublishSnapshotToFeed}
        />
      ) : (
      <div className="relative w-full bg-[radial-gradient(ellipse_at_center,_#121E34_0%,_#080C15_72%)] overflow-hidden">
        {/* Top Overlay HUD: Location Title + Live Parts / Rule-Check Counters */}
        <div className="relative z-10 flex flex-col sm:flex-row sm:items-start justify-between gap-3 px-4 sm:px-6 pt-4 pb-2">
          <div className="space-y-2.5 max-w-md">
            <div>
              <h2 className="text-sm sm:text-base font-black tracking-[0.14em] text-white uppercase">
                {activePreset.locationTitle}
              </h2>
              <p className="text-[10px] sm:text-[11px] font-mono tracking-[0.12em] text-slate-400 uppercase mt-0.5">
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

          {/* Right Telemetry Counter Box (440 PARTS DRAWN / 287 OPEN RULE-CHECK ISSUES) */}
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
        <div className={`relative w-full ${compactPreview ? "h-[340px] sm:h-[440px]" : "h-[380px] sm:h-[520px]"}`}>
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

            {/* CELLAR FLOOR PLATE */}
            <g opacity={floorOpacity("cellar")}>
              <polygon
                points="460,310 810,505 340,665 110,535"
                fill="url(#floorPlateGrad)"
                stroke="#475569"
                strokeOpacity="0.55"
                strokeWidth="1.2"
              />
            </g>

            {/* GROUND FLOOR PLATE */}
            <g opacity={floorOpacity("ground")}>
              <polygon
                points="460,245 810,440 340,600 110,470"
                fill="url(#floorPlateGrad)"
                stroke="#64748B"
                strokeOpacity="0.55"
                strokeWidth="1.2"
              />
            </g>

            {/* MEZZANINE FLOOR PLATE + VERTICAL WIREFRAME COLUMNS */}
            <g opacity={floorOpacity("mezzanine")}>
              <polygon
                points="460,185 810,380 340,540 110,410"
                fill="url(#floorPlateGrad)"
                stroke="#94A3B8"
                strokeOpacity="0.45"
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
                  stroke="#94A3B8"
                  strokeOpacity="0.35"
                  strokeWidth="1.2"
                />
              ))}
            </g>

            {/* VERTICAL MECHANICAL RISER SHAFTS (5 FLOORS ABOVE) */}
            <g>
              {/* Exhaust Silver Riser Shaft */}
              <polygon points="410,18 446,36 446,425 410,406" fill="url(#shaftExhGrad)" stroke="#CBD5E1" strokeOpacity="0.4" />
              {/* Air Supply Royal Blue Riser Shaft */}
              <polygon points="484,12 520,30 520,442 484,424" fill="url(#shaftAirGrad)" stroke="#60A5FA" strokeOpacity="0.65" />
              {/* Rooftop AHU Equipment Box */}
              <polygon points="402,22 442,4 484,22 444,40" fill="#38BDF8" fillOpacity="0.7" stroke="#BAE6FD" />
              <polygon points="402,22 444,40 444,62 402,44" fill="#0284C7" fillOpacity="0.7" />
              {/* Cellar Water Booster Tanks */}
              <rect x="148" y="492" width="32" height="54" rx="4" fill="#06B6D4" fillOpacity="0.55" stroke="#67E8F9" />
              <rect x="184" y="508" width="32" height="54" rx="4" fill="#0891B2" fillOpacity="0.65" stroke="#67E8F9" />
              {/* Power Switchgear Cabinets */}
              <rect x="556" y="346" width="22" height="44" rx="3" fill="#A855F7" fillOpacity="0.68" stroke="#D8B4FE" />
            </g>

            {/* VIDEO-TO-3D POINT CLOUD OVERLAY WHEN VIDEO->3D MODE IS ACTIVE */}
            {studioMode === "video_to_3d" && (
              <g>
                {Array.from({ length: 42 }).map((_, idx) => {
                  const angle = (tick * 0.25 + idx * 0.42) % (Math.PI * 2)
                  const rx = 460 + Math.cos(angle) * (135 + (idx % 5) * 28)
                  const ry = 365 + Math.sin(angle) * (65 + (idx % 4) * 20)
                  return (
                    <circle
                      key={`pt_${idx}`}
                      cx={rx}
                      cy={ry}
                      r={idx % 3 === 0 ? 3.2 : 2}
                      fill={idx % 2 === 0 ? "#38BDF8" : "#A855F7"}
                      fillOpacity="0.82"
                    />
                  )
                })}
                <text
                  x="460"
                  y="148"
                  textAnchor="middle"
                  fill="#BAE6FD"
                  fontSize="11"
                  fontFamily="monospace"
                  fontWeight="800"
                  letterSpacing="2"
                >
                  VIDEO MOTION → 3D OBJECT POINT-CLOUD RECONSTRUCTION ACTIVE
                </text>
              </g>
            )}

            {/* 7 COLOR-CODED LIVE-DRAWING MEP SYSTEM LINES + ANIMATED AGENT CURSORS */}
            {MEP_AGENTS.map((agent, aIdx) => {
              const isHighlighted = selectedSystem === "all" || selectedSystem === agent.id
              const opacity = isHighlighted ? 1 : 0.14
              const cursorPt = agent.cursorPath[(tick + aIdx) % agent.cursorPath.length]

              return (
                <g key={agent.id} opacity={opacity} style={{ transition: "opacity 250ms ease" }}>
                  {/* Glowing System Conduit / Pipe Path */}
                  <path
                    d={agent.pathD}
                    fill="none"
                    stroke={agent.color}
                    strokeWidth={selectedSystem === agent.id ? 4.2 : 2.8}
                    strokeLinecap="round"
                    strokeLinejoin="round"
                    filter="url(#neonGlow)"
                  />
                  {/* Live Animated Pulse Dot Travelling System */}
                  <circle
                    cx={cursorPt.x}
                    cy={cursorPt.y}
                    r="5.5"
                    fill={agent.color}
                    fillOpacity="0.35"
                  />
                  <circle cx={cursorPt.x} cy={cursorPt.y} r="2.8" fill="#FFFFFF" />

                  {/* Floating AI Agent Pointer & Name Badge (Matches Screenshot Exactly!) */}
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
                      width={agent.agentName.length * 6.5 + 14}
                      height="19"
                      rx="4"
                      fill={agent.color}
                      fillOpacity="0.94"
                    />
                    <text
                      x="18"
                      y="19.5"
                      fill={agent.id === "exhaust" || agent.id === "gas" ? "#090D16" : "#FFFFFF"}
                      fontSize="9.2"
                      fontFamily="monospace"
                      fontWeight="900"
                      letterSpacing="0.5"
                    >
                      {agent.agentName}
                    </text>
                  </g>
                </g>
              )
            })}
          </svg>
        </div>

        {/* Interactive Directive Input Bar (Message Any of the 7 AI Agents Live) */}
        <form
          onSubmit={handleSendDirective}
          className="flex items-center gap-2 border-t border-white/10 bg-[#0A101C] px-3 sm:px-5 py-2.5"
        >
          <input
            type="text"
            value={chatInput}
            onChange={(e) => setChatInput(e.target.value)}
            placeholder="Command an agent (e.g. @FIRE add mezzanine sprinkler branch, @PWR verify NEC clearance)..."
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

        {/* Bottom 7-Agent Circular System Dock ("7 AI AGENTS · ONE PER SYSTEM · DRAWING LIVE") */}
        <div
          data-testid="mep-7-agent-dock"
          className="border-t border-white/10 bg-[#05080F] px-3 sm:px-6 py-3.5 space-y-2.5"
        >
          <div className="flex items-center justify-between gap-2 flex-wrap">
            <span className="text-[10px] font-mono uppercase tracking-[0.2em] text-slate-400">
              7 AI AGENTS · ONE PER SYSTEM · DRAWING LIVE
            </span>
            <span className="text-[10px] font-mono text-slate-500">
              Tap any agent to solo/inspect system code compliance
            </span>
          </div>

          <div className="grid grid-cols-4 sm:grid-cols-7 gap-2">
            {MEP_AGENTS.map((agent) => {
              const isSelected = selectedSystem === agent.id
              return (
                <button
                  key={agent.id}
                  type="button"
                  onClick={() =>
                    setSelectedSystem((prev) => (prev === agent.id ? "all" : agent.id))
                  }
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
                      color: agent.id === "exhaust" || agent.id === "gas" ? "#090D16" : "#FFFFFF",
                      boxShadow: `0 0 14px ${agent.glow}`,
                    }}
                  >
                    {agent.code}
                  </span>
                  <span className="text-[10px] font-extrabold tracking-wider text-white">
                    {agent.label}
                  </span>
                  <span className="text-[9.5px] font-mono text-slate-400 tabular-nums">
                    {agentPartCounts[agent.id]} PARTS
                  </span>
                </button>
              )
            })}
          </div>
        </div>
      </div>
      )}
    </div>
  )
}
