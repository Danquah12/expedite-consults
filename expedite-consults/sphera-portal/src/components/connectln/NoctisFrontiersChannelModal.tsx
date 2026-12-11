"use client"

import React, { useEffect, useMemo, useState } from "react"
import {
  Activity,
  ArrowRight,
  Brain,
  Check,
  CheckCircle2,
  Copy,
  Cpu,
  ExternalLink,
  Film,
  Globe,
  Loader2,
  Play,
  Radio,
  Rocket,
  Search,
  Send,
  Shield,
  Sparkles,
  X,
} from "lucide-react"
import {
  NOCTIS_SOVEREIGN_ENGINES,
  NOCTIS_FRONTIER_STUDIO_TRACKS,
  NOCTIS_FRONTIER_WEB_URL,
  buildConnectLnPostFromNoctisBriefing,
  type NoctisLiveTelemetryItem,
  type NoctisSovereignCategory,
  type NoctisSovereignEngineItem,
  type NoctisFrontierStudioTrack,
} from "@/lib/noctis-frontiers-bridge"
import {
  NOCTIS_FRONTIERS_VIDEOS,
  NOCTIS_FRONTIER_VIDEO_BY_ENGINE_ID,
  type NoctisFrontierVideoItem,
} from "@/lib/noctis-frontiers-videos"
import {
  ConnectLnStudioPlayer,
  notifyExclusiveVideoPlay,
} from "./ConnectLnStudioPlayer"
import { NoctisDynamicVideoBriefingPlayer } from "./NoctisDynamicVideoBriefingPlayer"
import type { Post, UserProfile } from "@/lib/connectln-data"

type MatrixTab = "videos" | "all" | NoctisSovereignCategory | "frontiers" | "telemetry"

interface NoctisFrontiersChannelModalProps {
  open: boolean
  onClose: () => void
  currentUser?: UserProfile
  initialTab?: MatrixTab
  initialEngineId?: string
  onPublishBriefingPost?: (post: Post) => void
}

interface ActiveRunState {
  engineId: string
  engineName: string
  categoryLabel: string
  prompt: string
  loading: boolean
  briefing: string
  servedBy?: string
  published?: boolean
  error?: string
}

export function NoctisFrontiersChannelModal({
  open,
  onClose,
  currentUser,
  initialTab = "all",
  initialEngineId,
  onPublishBriefingPost,
}: NoctisFrontiersChannelModalProps) {
  const [activeTab, setActiveTab] = useState<MatrixTab>(initialTab)
  const [searchQuery, setSearchQuery] = useState("")
  const [liveTelemetry, setLiveTelemetry] = useState<NoctisLiveTelemetryItem[]>([])
  const [kevTotal, setKevTotal] = useState<number>(0)
  const [telemetryLoading, setTelemetryLoading] = useState(false)
  const [activeRun, setActiveRun] = useState<ActiveRunState | null>(null)
  const [copied, setCopied] = useState(false)
  const [selectedVideo, setSelectedVideo] = useState<NoctisFrontierVideoItem | null>(
    () => NOCTIS_FRONTIERS_VIDEOS[0] || null
  )
  const [videoCategory, setVideoCategory] = useState<
    "all" | "engines" | "engineering" | "clinical" | "specialist"
  >("all")
  const [visibleVideoCount, setVisibleVideoCount] = useState<number>(12)
  const [dynamicVideoBriefing, setDynamicVideoBriefing] = useState<{
    engineId: string
    engineName: string
    categoryLabel: string
    title: string
    briefingText: string
    backgroundVideoUrl?: string
  } | null>(null)

  const openEngineVideo = (engineId: string) => {
    const matched =
      NOCTIS_FRONTIER_VIDEO_BY_ENGINE_ID[engineId] ||
      NOCTIS_FRONTIERS_VIDEOS.find((v) => v.engineId.toLowerCase() === engineId.toLowerCase()) ||
      NOCTIS_FRONTIERS_VIDEOS[0] ||
      null
    if (matched) {
      setSelectedVideo(matched)
      setDynamicVideoBriefing(null)
      setActiveTab("videos")
    }
  }

  useEffect(() => {
    if (!open) {
      if (typeof window !== "undefined") {
        ;(window as any).__connectlnModalVideoActive = false
      }
      return
    }
    setActiveTab(initialTab)
    setVisibleVideoCount(12)
    // Lock background viewport autoplay while modal is open and continuously enforce single-voice playback
    const enforceSingleModalVoice = () => {
      if (typeof window === "undefined" || typeof document === "undefined") return
      const w = window as any
      const modal = document.querySelector('[data-testid="noctis-frontiers-modal"]')
      document.querySelectorAll("video").forEach((v) => {
        if (modal && modal.contains(v)) return
        if (v.srcObject) return
        try {
          if (!v.paused) v.pause()
          if (!v.muted) v.muted = true
          if (v.volume !== 0) v.volume = 0
        } catch {}
      })
      document.querySelectorAll("audio").forEach((a) => {
        if (modal && modal.contains(a)) return
        try {
          if (!a.paused) a.pause()
          a.muted = true
        } catch {}
      })
      document.querySelectorAll("iframe").forEach((frame) => {
        if (modal && modal.contains(frame)) return
        const fWin = frame.contentWindow
        if (!fWin) return
        try {
          fWin.postMessage(JSON.stringify({ event: "command", func: "setVolume", args: [0] }), "*")
          fWin.postMessage(JSON.stringify({ event: "command", func: "mute", args: [] }), "*")
          fWin.postMessage(JSON.stringify({ event: "command", func: "pauseVideo", args: [] }), "*")
          fWin.postMessage(JSON.stringify({ method: "setVolume", value: 0 }), "*")
          fWin.postMessage(JSON.stringify({ method: "setMuted", value: true }), "*")
          fWin.postMessage(JSON.stringify({ method: "pause" }), "*")
        } catch {}
      })
      // Never allow Noctis TTS interpreter audio to talk over an unmuted modal video!
      const modalVideo = modal?.querySelector("video") as HTMLVideoElement | null
      if (
        modalVideo &&
        !modalVideo.paused &&
        !modalVideo.muted &&
        modalVideo.volume > 0 &&
        w.__noctisSharedAudioEl instanceof HTMLAudioElement &&
        !w.__noctisSharedAudioEl.paused
      ) {
        try {
          w.__noctisSharedAudioEl.pause()
        } catch {}
      }
      if (!dynamicVideoBriefing && "speechSynthesis" in window) {
        try {
          window.speechSynthesis.cancel()
        } catch {}
      }
    }

    if (typeof window !== "undefined") {
      ;(window as any).__connectlnModalVideoActive = true
    }
    notifyExclusiveVideoPlay("noctis-frontiers-modal-player")
    enforceSingleModalVoice()
    const watchdog = window.setInterval(enforceSingleModalVoice, 250)
    return () => {
      window.clearInterval(watchdog)
      if (typeof window !== "undefined") {
        ;(window as any).__connectlnModalVideoActive = false
      }
    }
  }, [open, initialTab, dynamicVideoBriefing])

  useEffect(() => {
    setVisibleVideoCount(12)
  }, [videoCategory, searchQuery])

  useEffect(() => {
    if (!open) return
    let cancelled = false
    setTelemetryLoading(true)
    const encParam = currentUser?.professionEnclave
      ? `?enclave=${encodeURIComponent(currentUser.professionEnclave)}`
      : ""
    fetch(`/api/connectin/noctis-frontiers${encParam}`, { cache: "no-store" })
      .then((r) => (r.ok ? r.json() : null))
      .then((data) => {
        if (cancelled || !data?.ok) return
        if (Array.isArray(data.liveTelemetry)) {
          setLiveTelemetry(data.liveTelemetry)
        }
        if (typeof data.liveKevCatalogTotal === "number") {
          setKevTotal(data.liveKevCatalogTotal)
        }
      })
      .catch(() => {})
      .finally(() => {
        if (!cancelled) setTelemetryLoading(false)
      })
    return () => {
      cancelled = true
    }
  }, [open, currentUser?.professionEnclave])

  const executeFrontierRun = async (params: {
    engineId: string
    engineName: string
    categoryLabel: string
    prompt: string
  }) => {
    setActiveRun({
      engineId: params.engineId,
      engineName: params.engineName,
      categoryLabel: params.categoryLabel,
      prompt: params.prompt,
      loading: true,
      briefing: "",
      published: false,
    })
    try {
      const res = await fetch("/api/connectin/noctis-frontiers", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          engineId: params.engineId,
          engineName: params.engineName,
          prompt: params.prompt,
          profession: currentUser?.profession || currentUser?.headline || "",
        }),
      })
      const data = await res.json().catch(() => null)
      if (!res.ok || !data?.ok) {
        setActiveRun((prev) =>
          prev
            ? {
                ...prev,
                loading: false,
                error: data?.error || "Could not fetch Noctis briefing",
              }
            : null
        )
        return
      }
      setActiveRun((prev) =>
        prev
          ? {
              ...prev,
              loading: false,
              briefing: String(data.briefing || ""),
              servedBy: String(data.servedBy || ""),
            }
          : null
      )
    } catch (err: any) {
      setActiveRun((prev) =>
        prev
          ? {
              ...prev,
              loading: false,
              error: err?.message || "Network error contacting Noctis Frontiers",
            }
          : null
      )
    }
  }

  useEffect(() => {
    if (!open || !initialEngineId) return
    const eng = NOCTIS_SOVEREIGN_ENGINES.find(
      (e) => e.id === initialEngineId || e.key === initialEngineId
    )
    if (eng) {
      executeFrontierRun({
        engineId: eng.id,
        engineName: eng.name,
        categoryLabel: eng.categoryLabel,
        prompt: eng.samplePrompt,
      })
      return
    }
    const trk = NOCTIS_FRONTIER_STUDIO_TRACKS.find((t) => t.id === initialEngineId)
    if (trk) {
      setActiveTab("frontiers")
      executeFrontierRun({
        engineId: trk.id,
        engineName: trk.domain,
        categoryLabel: trk.badge,
        prompt: trk.samplePrompt,
      })
    }
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [open, initialEngineId])

  const filteredEngines = useMemo(() => {
    const q = searchQuery.trim().toLowerCase()
    return NOCTIS_SOVEREIGN_ENGINES.filter((eng) => {
      if (
        activeTab !== "all" &&
        activeTab !== "frontiers" &&
        activeTab !== "telemetry" &&
        eng.category !== activeTab
      ) {
        return false
      }
      if (!q) return true
      return (
        eng.name.toLowerCase().includes(q) ||
        eng.id.toLowerCase().includes(q) ||
        eng.categoryLabel.toLowerCase().includes(q) ||
        eng.badge.toLowerCase().includes(q) ||
        eng.summary.toLowerCase().includes(q)
      )
    })
  }, [activeTab, searchQuery])

  const filteredTracks = useMemo(() => {
    const q = searchQuery.trim().toLowerCase()
    if (!q) return NOCTIS_FRONTIER_STUDIO_TRACKS
    return NOCTIS_FRONTIER_STUDIO_TRACKS.filter(
      (t) =>
        t.domain.toLowerCase().includes(q) ||
        t.summary.toLowerCase().includes(q) ||
        t.highlights.some((h) => h.toLowerCase().includes(q))
    )
  }, [searchQuery])

  if (!open) return null

  const handlePublishToFeed = () => {
    if (!activeRun || !activeRun.briefing || !onPublishBriefingPost) return
    const post = buildConnectLnPostFromNoctisBriefing({
      engineId: activeRun.engineId,
      engineName: activeRun.engineName,
      categoryLabel: activeRun.categoryLabel,
      prompt: activeRun.prompt,
      briefingText: activeRun.briefing,
      enclaveId: currentUser?.professionEnclave,
      authorName: currentUser?.name || "Noctis Sovereign Intelligence",
      authorHeadline: `${activeRun.engineName} (${activeRun.engineId}) · Channeled via Noctis Frontiers`,
      authorAvatar: currentUser?.avatar,
    })
    onPublishBriefingPost(post)
    setActiveRun((prev) => (prev ? { ...prev, published: true } : null))
  }

  const handlePublishTelemetryCard = (item: NoctisLiveTelemetryItem) => {
    if (!onPublishBriefingPost) return
    const post = buildConnectLnPostFromNoctisBriefing({
      engineId: item.cveId || item.dateLabel,
      engineName: `${item.source} Dispatch`,
      categoryLabel: item.source,
      prompt: item.title,
      briefingText: `${item.summary}\n\nRecommended Action: ${item.actionHint}${
        item.referenceUrl ? `\nReference: ${item.referenceUrl}` : ""
      }`,
      enclaveId: item.enclaveId,
      authorName: currentUser?.name || "Noctis Live Telemetry",
      authorHeadline: `${item.source} · Channeled from Noctis Frontiers`,
      authorAvatar: currentUser?.avatar,
    })
    onPublishBriefingPost(post)
  }

  const categoryBadgeStyle = (cat: NoctisSovereignCategory) => {
    switch (cat) {
      case "cyber":
        return "bg-emerald-500/15 text-emerald-300 border-emerald-500/30"
      case "crypto":
        return "bg-amber-500/15 text-amber-300 border-amber-500/30"
      case "epistemic":
        return "bg-sky-500/15 text-sky-300 border-sky-500/30"
      case "governance":
      default:
        return "bg-rose-500/15 text-rose-300 border-rose-500/30"
    }
  }

  return (
    <div
      data-testid="noctis-frontiers-modal"
      className="fixed inset-0 z-[90] flex items-center justify-center bg-black/80 p-3 sm:p-5"
      onClick={onClose}
    >
      <div
        className="relative flex flex-col w-full max-w-6xl max-h-[90vh] rounded-2xl border border-emerald-500/30 bg-[#061511] text-emerald-50 shadow-[0_24px_80px_rgba(0,0,0,0.85)] overflow-hidden"
        onClick={(e) => e.stopPropagation()}
      >
        {/* Top Sovereign Header */}
        <div className="flex flex-wrap items-center justify-between gap-3 px-5 py-4 border-b border-emerald-500/20 bg-gradient-to-r from-[#071c16] via-[#09211a] to-[#061511]">
          <div className="flex items-center gap-3 min-w-0">
            <div className="h-10 w-10 rounded-xl bg-amber-500/15 border border-amber-400/40 flex items-center justify-center text-amber-300 shrink-0">
              <Cpu className="h-5 w-5" />
            </div>
            <div className="min-w-0">
              <div className="flex items-center gap-2 flex-wrap">
                <h2 className="text-base sm:text-lg font-extrabold tracking-tight text-white">
                  Noctis Frontiers · Sovereign Capability Matrix
                </h2>
                <span className="rounded-full bg-amber-400/15 border border-amber-400/40 px-2.5 py-0.5 text-[11px] font-bold text-amber-300">
                  18 Engines Active
                </span>
                <span className="rounded-full bg-emerald-500/15 border border-emerald-400/35 px-2 py-0.5 text-[10.5px] font-bold text-emerald-300">
                  Live Channel → ConnectLn
                </span>
              </div>
              <p className="text-xs text-emerald-200/75 mt-0.5">
                Frontier defense, cryptographic attestation, clinical &amp; engineering solvers, and live telemetry channeled from dstrike.app/noctis.
              </p>
            </div>
          </div>

          <div className="flex items-center gap-2 shrink-0">
            <a
              href={NOCTIS_FRONTIER_WEB_URL}
              target="_blank"
              rel="noreferrer"
              className="inline-flex items-center gap-1.5 rounded-full border border-amber-400/45 bg-amber-500/15 hover:bg-amber-500/25 px-3 py-1.5 text-xs font-bold text-amber-200 transition-colors"
            >
              <span>Full Noctis Desk</span>
              <ExternalLink className="h-3.5 w-3.5" />
            </a>
            <button
              type="button"
              onClick={onClose}
              aria-label="Close Noctis Frontiers"
              className="rounded-full p-1.5 text-emerald-200/80 hover:bg-white/10 hover:text-white cursor-pointer"
            >
              <X className="h-5 w-5" />
            </button>
          </div>
        </div>

        {/* Category Tabs + Search */}
        <div className="flex flex-wrap items-center justify-between gap-2.5 px-5 py-3 border-b border-emerald-500/15 bg-[#05120e]">
          <div className="flex flex-wrap items-center gap-1.5">
            {(
              [
                { id: "videos", label: `Video Channel (${NOCTIS_FRONTIERS_VIDEOS.length})`, icon: "🎬" },
                { id: "all", label: "All Engines (18)", icon: "⚡" },
                { id: "cyber", label: "Cyber & Attack", icon: "🛡️" },
                { id: "crypto", label: "Quantum & Enclaves", icon: "🔐" },
                { id: "epistemic", label: "Epistemic & Swarm", icon: "🧠" },
                { id: "governance", label: "Governance & Crisis", icon: "⚖️" },
                { id: "frontiers", label: "Frontier Studios (68)", icon: "🚀" },
                { id: "telemetry", label: "Live Telemetry", icon: "📡" },
              ] as Array<{ id: MatrixTab; label: string; icon: string }>
            ).map((tab) => {
              const active = activeTab === tab.id
              return (
                <button
                  key={tab.id}
                  type="button"
                  data-testid={`noctis-matrix-tab-${tab.id}`}
                  onClick={() => setActiveTab(tab.id)}
                  className={`inline-flex items-center gap-1.5 rounded-full px-3 py-1 text-xs font-bold border transition-colors cursor-pointer ${
                    active
                      ? "bg-amber-400/20 text-amber-200 border-amber-400/60 shadow-xs"
                      : "bg-white/[0.04] text-emerald-100/80 border-emerald-500/20 hover:bg-emerald-500/10"
                  }`}
                >
                  <span>{tab.icon}</span>
                  <span>{tab.label}</span>
                </button>
              )
            })}
          </div>

          <div className="relative w-full sm:w-64">
            <Search className="h-3.5 w-3.5 text-emerald-300/60 absolute left-3 top-1/2 -translate-y-1/2" />
            <input
              type="text"
              value={searchQuery}
              onChange={(e) => setSearchQuery(e.target.value)}
              placeholder="Search engines (canary, pqc, fhir, scada)..."
              className="w-full rounded-full border border-emerald-500/25 bg-[#081c16] pl-8 pr-3 py-1.5 text-xs text-white placeholder:text-emerald-200/45 focus:outline-none focus:border-amber-400/60"
            />
          </div>
        </div>

        {/* Interactive Runner Drawer (when an engine or Frontier track is active) */}
        {activeRun && (
          <div
            data-testid="noctis-frontier-runner-panel"
            className="border-b border-amber-400/30 bg-[#081f19] px-5 py-4 space-y-3"
          >
            <div className="flex flex-wrap items-center justify-between gap-2">
              <div className="flex items-center gap-2 flex-wrap">
                <span className="font-mono text-[11px] font-bold text-amber-300 bg-amber-400/15 border border-amber-400/35 rounded px-2 py-0.5">
                  {activeRun.engineId}
                </span>
                <span className="text-sm font-extrabold text-white">{activeRun.engineName}</span>
                {activeRun.servedBy && (
                  <span className="text-[10.5px] font-semibold text-emerald-300 bg-emerald-500/15 border border-emerald-400/30 rounded-full px-2 py-0.5">
                    {activeRun.servedBy === "noctis_live_upstream"
                      ? "✓ Live from dstrike.app/noctis"
                      : "✓ Sovereign Frontier Engine"}
                  </span>
                )}
              </div>
              <button
                type="button"
                onClick={() => setActiveRun(null)}
                className="text-xs font-semibold text-emerald-200/75 hover:text-white cursor-pointer"
              >
                Close Runner ✕
              </button>
            </div>

            <div className="flex flex-col sm:flex-row gap-2">
              <input
                type="text"
                value={activeRun.prompt}
                onChange={(e) =>
                  setActiveRun((prev) => (prev ? { ...prev, prompt: e.target.value } : null))
                }
                className="flex-1 rounded-xl border border-emerald-500/30 bg-[#04100d] px-3 py-2 text-xs text-white focus:outline-none focus:border-amber-400/60"
                placeholder="Customize your scenario prompt for Noctis..."
              />
              <button
                type="button"
                disabled={activeRun.loading}
                onClick={() =>
                  executeFrontierRun({
                    engineId: activeRun.engineId,
                    engineName: activeRun.engineName,
                    categoryLabel: activeRun.categoryLabel,
                    prompt: activeRun.prompt,
                  })
                }
                className="inline-flex items-center justify-center gap-1.5 rounded-xl bg-amber-400 hover:bg-amber-300 text-zinc-950 px-4 py-2 text-xs font-extrabold cursor-pointer disabled:opacity-60 shrink-0"
              >
                {activeRun.loading ? (
                  <>
                    <Loader2 className="h-3.5 w-3.5 animate-spin" />
                    <span>Running Noctis...</span>
                  </>
                ) : (
                  <>
                    <Sparkles className="h-3.5 w-3.5" />
                    <span>Run Brief</span>
                  </>
                )}
              </button>
            </div>

            {activeRun.error && (
              <p className="text-xs text-rose-300 bg-rose-950/50 border border-rose-500/30 rounded-lg px-3 py-2">
                {activeRun.error}
              </p>
            )}

            {activeRun.briefing && (
              <div className="space-y-2.5">
                <div className="max-h-56 overflow-y-auto rounded-xl border border-emerald-500/25 bg-[#04100d] p-3.5 text-xs leading-relaxed text-emerald-50 whitespace-pre-wrap">
                  {activeRun.briefing}
                </div>
                <div className="flex flex-wrap items-center justify-between gap-2">
                  <div className="flex flex-wrap items-center gap-2">
                    <button
                      type="button"
                      data-testid="watch-noctis-briefing-video-btn"
                      onClick={() => {
                        const matchedBg =
                          NOCTIS_FRONTIER_VIDEO_BY_ENGINE_ID[activeRun.engineId]?.mp4Url ||
                          NOCTIS_FRONTIERS_VIDEOS[0]?.mp4Url
                        setDynamicVideoBriefing({
                          engineId: activeRun.engineId,
                          engineName: activeRun.engineName,
                          categoryLabel: activeRun.categoryLabel,
                          title: activeRun.prompt || activeRun.engineName,
                          briefingText: activeRun.briefing,
                          backgroundVideoUrl: matchedBg,
                        })
                      }}
                      className="inline-flex items-center gap-1.5 rounded-full bg-amber-400 hover:bg-amber-300 text-zinc-950 px-3.5 py-1.5 text-xs font-extrabold cursor-pointer"
                    >
                      <Film className="h-3.5 w-3.5" />
                      <span>Watch as Video Briefing</span>
                    </button>
                    {onPublishBriefingPost && (
                      <button
                        type="button"
                        data-testid="publish-noctis-briefing-btn"
                        disabled={activeRun.published}
                        onClick={handlePublishToFeed}
                        className="inline-flex items-center gap-1.5 rounded-full bg-emerald-500 hover:bg-emerald-400 text-zinc-950 px-3.5 py-1.5 text-xs font-extrabold cursor-pointer disabled:opacity-70"
                      >
                        {activeRun.published ? (
                          <>
                            <CheckCircle2 className="h-3.5 w-3.5" />
                            <span>Channeled to ConnectLn Feed!</span>
                          </>
                        ) : (
                          <>
                            <Send className="h-3.5 w-3.5" />
                            <span>Channel Briefing to ConnectLn Feed</span>
                          </>
                        )}
                      </button>
                    )}
                    <button
                      type="button"
                      onClick={() => {
                        navigator.clipboard?.writeText(activeRun.briefing).catch(() => {})
                        setCopied(true)
                        setTimeout(() => setCopied(false), 2000)
                      }}
                      className="inline-flex items-center gap-1.5 rounded-full border border-emerald-500/30 bg-white/5 hover:bg-white/10 px-3 py-1.5 text-xs font-semibold text-emerald-100 cursor-pointer"
                    >
                      {copied ? <Check className="h-3.5 w-3.5 text-emerald-300" /> : <Copy className="h-3.5 w-3.5" />}
                      <span>{copied ? "Copied" : "Copy Brief"}</span>
                    </button>
                  </div>
                  <a
                    href={NOCTIS_FRONTIER_WEB_URL}
                    target="_blank"
                    rel="noreferrer"
                    className="inline-flex items-center gap-1 text-xs font-bold text-amber-300 hover:underline"
                  >
                    <span>Open Interactive Studio on Noctis</span>
                    <ExternalLink className="h-3 w-3" />
                  </a>
                </div>
              </div>
            )}
          </div>
        )}

        {/* Main Scrollable Content Area */}
        <div className="flex-1 overflow-y-auto p-5">
          {dynamicVideoBriefing && (
            <div className="mb-5">
              <NoctisDynamicVideoBriefingPlayer
                engineId={dynamicVideoBriefing.engineId}
                engineName={dynamicVideoBriefing.engineName}
                categoryLabel={dynamicVideoBriefing.categoryLabel}
                title={dynamicVideoBriefing.title}
                briefingText={dynamicVideoBriefing.briefingText}
                backgroundVideoUrl={dynamicVideoBriefing.backgroundVideoUrl}
                onClose={() => setDynamicVideoBriefing(null)}
              />
            </div>
          )}

          {activeTab === "videos" ? (
            <div className="space-y-5">
              {selectedVideo && (
                <div className="rounded-2xl overflow-hidden border border-emerald-500/30 bg-[#04100d] shadow-xl">
                  <ConnectLnStudioPlayer
                    key={selectedVideo.slug}
                    playerId="noctis-frontiers-modal-player"
                    youtubeId={selectedVideo.youtubeId}
                    directVideoUrl={selectedVideo.mp4Url}
                    sourceProvider="connectln_native"
                    title={selectedVideo.title}
                    speaker={selectedVideo.speaker}
                    speakerRole={selectedVideo.speakerHeadline}
                    speakerAvatarUrl={selectedVideo.speakerAvatar}
                    durationLabel={selectedVideo.durationLabel}
                    serialPlate={selectedVideo.engineId}
                    description={selectedVideo.narratorScript}
                    takeaways={selectedVideo.takeaways}
                    posterImageUrl={selectedVideo.posterUrl}
                    sourceLanguage="en"
                    sourceLanguageLabel="English"
                    autoPlay={!dynamicVideoBriefing}
                    isExternallyPaused={Boolean(dynamicVideoBriefing)}
                    relatedVideos={NOCTIS_FRONTIERS_VIDEOS.filter((v) => v.slug !== selectedVideo.slug)
                      .slice(0, 24)
                      .map((v) => ({
                        youtubeId: v.youtubeId,
                        directVideoUrl: v.mp4Url,
                        sourceProvider: "connectln_native",
                        title: v.title,
                        speaker: v.speaker,
                        speakerRole: v.speakerHeadline,
                        serialPlate: v.engineId,
                        durationLabel: v.durationLabel,
                        description: v.narratorScript,
                        takeaways: v.takeaways,
                        thumbnailUrl: v.posterUrl,
                        categoryLabel: v.kind === "studio" ? "Frontier Studio" : "Sovereign Engine",
                        enclaveId: v.enclaveId,
                      }))}
                  />
                </div>
              )}

              <div className="flex flex-col gap-3">
                <div className="flex items-center justify-between flex-wrap gap-2">
                  <h3 className="text-sm font-extrabold text-white flex items-center gap-2">
                    <Film className="h-4 w-4 text-emerald-400" />
                    <span>All Noctis Frontiers HD Documentaries ({NOCTIS_FRONTIERS_VIDEOS.length})</span>
                  </h3>
                  <span className="text-[11px] text-emerald-300/80">
                    18 Sovereign Engines · 5 Track Overviews · 68 Individual Frontier Studios
                  </span>
                </div>

                <div className="flex flex-wrap items-center gap-1.5">
                  {(
                    [
                      { id: "all", label: `All (${NOCTIS_FRONTIERS_VIDEOS.length})` },
                      {
                        id: "engines",
                        label: `Sovereign Engines (${NOCTIS_FRONTIERS_VIDEOS.filter((v) => v.kind === "engine").length})`,
                      },
                      {
                        id: "engineering",
                        label: `20 Engineering Solvers (${NOCTIS_FRONTIERS_VIDEOS.filter((v) => v.engineId.startsWith("NEC-")).length})`,
                      },
                      {
                        id: "clinical",
                        label: `Clinical, ICU & Bio (${NOCTIS_FRONTIERS_VIDEOS.filter((v) => v.enclaveId === "healthcare_medicine" || v.enclaveId === "science_laboratory_research").length})`,
                      },
                      {
                        id: "specialist",
                        label: "Quant, SCADA & Tracks",
                      },
                    ] as const
                  ).map((pill) => (
                    <button
                      key={pill.id}
                      type="button"
                      onClick={() => setVideoCategory(pill.id)}
                      className={`rounded-full px-3 py-1 text-[11px] font-bold transition-colors cursor-pointer border ${
                        videoCategory === pill.id
                          ? "bg-amber-400 text-zinc-950 border-amber-300"
                          : "bg-white/[0.04] text-emerald-100/85 border-emerald-500/25 hover:bg-emerald-500/15"
                      }`}
                    >
                      {pill.label}
                    </button>
                  ))}
                </div>
              </div>

              {(() => {
                const filteredVideos = NOCTIS_FRONTIERS_VIDEOS.filter((v) => {
                  if (videoCategory === "engines" && v.kind !== "engine") return false
                  if (videoCategory === "engineering" && !v.engineId.startsWith("NEC-")) return false
                  if (
                    videoCategory === "clinical" &&
                    v.enclaveId !== "healthcare_medicine" &&
                    v.enclaveId !== "science_laboratory_research"
                  ) {
                    return false
                  }
                  if (
                    videoCategory === "specialist" &&
                    (v.kind === "engine" ||
                      v.engineId.startsWith("NEC-") ||
                      v.enclaveId === "healthcare_medicine" ||
                      v.enclaveId === "science_laboratory_research")
                  ) {
                    return false
                  }
                  const q = searchQuery.trim().toLowerCase()
                  if (!q) return true
                  return (
                    v.title.toLowerCase().includes(q) ||
                    v.engineId.toLowerCase().includes(q) ||
                    v.speaker.toLowerCase().includes(q)
                  )
                })
                const displayedVideos = filteredVideos.slice(0, visibleVideoCount)
                return (
                  <>
                    <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-3.5">
                      {displayedVideos.map((vid) => {
                        const isCurrent = selectedVideo?.slug === vid.slug
                        return (
                          <button
                            key={vid.slug}
                            type="button"
                            onClick={() => {
                              setSelectedVideo(vid)
                              setDynamicVideoBriefing(null)
                              notifyExclusiveVideoPlay("noctis-frontiers-modal-player")
                            }}
                            className={`text-left rounded-xl overflow-hidden border transition-colors cursor-pointer flex flex-col ${
                              isCurrent
                                ? "border-amber-400 bg-[#0d2a22] ring-1 ring-amber-400/50"
                                : "border-emerald-500/25 bg-[#091e18] hover:border-amber-400/55"
                            }`}
                          >
                            <div className="relative aspect-video bg-black overflow-hidden">
                              <img
                                src={vid.posterUrl}
                                alt={vid.title}
                                loading="lazy"
                                decoding="async"
                                className="w-full h-full object-cover opacity-90"
                              />
                              <div className="absolute inset-0 bg-gradient-to-t from-black/80 via-black/20 to-transparent" />
                              <span className="absolute top-2 left-2 rounded-full bg-black/75 border border-emerald-400/40 px-2 py-0.5 font-mono text-[9.5px] font-bold text-emerald-300">
                                {vid.engineId}
                              </span>
                              <span className="absolute bottom-2 right-2 rounded bg-black/80 px-1.5 py-0.5 font-mono text-[10px] font-bold text-white">
                                {vid.durationLabel}
                              </span>
                              <div className="absolute inset-0 flex items-center justify-center">
                                <span className="h-10 w-10 rounded-full bg-amber-400/90 text-zinc-950 flex items-center justify-center shadow-lg">
                                  <Play className="h-4 w-4 fill-current ml-0.5" />
                                </span>
                              </div>
                            </div>
                            <div className="p-3 space-y-1 flex-1 flex flex-col justify-between">
                              <div>
                                <span className="text-[10px] font-bold uppercase tracking-wider text-amber-300">
                                  {vid.kind === "studio" ? "Frontier Studio Track" : "Sovereign Engine"}
                                </span>
                                <h4 className="text-xs font-extrabold text-white leading-snug line-clamp-2 mt-0.5">
                                  {vid.title}
                                </h4>
                              </div>
                              <p className="text-[11px] text-emerald-200/75 truncate">
                                {vid.speaker}
                              </p>
                            </div>
                          </button>
                        )
                      })}
                    </div>
                    {filteredVideos.length > visibleVideoCount && (
                      <div className="flex justify-center pt-1">
                        <button
                          type="button"
                          onClick={() => setVisibleVideoCount((c) => c + 24)}
                          className="rounded-full border border-emerald-400/40 bg-emerald-500/15 hover:bg-emerald-500/25 px-5 py-2 text-xs font-bold text-emerald-200 transition-colors cursor-pointer"
                        >
                          Load more documentaries ({filteredVideos.length - visibleVideoCount} remaining)
                        </button>
                      </div>
                    )}
                  </>
                )
              })()}
            </div>
          ) : activeTab === "frontiers" ? (
            <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
              {filteredTracks.map((track: NoctisFrontierStudioTrack) => (
                <div
                  key={track.id}
                  className="rounded-xl border border-emerald-500/25 bg-[#091e18] hover:border-amber-400/50 transition-colors p-4 flex flex-col justify-between gap-3"
                >
                  <div className="space-y-2">
                    <div className="flex items-start justify-between gap-2">
                      <div className="flex items-center gap-2">
                        <span className="text-xl">{track.icon}</span>
                        <h3 className="text-sm font-extrabold text-white">{track.domain}</h3>
                      </div>
                      <span className="rounded-full bg-amber-400/15 border border-amber-400/35 px-2.5 py-0.5 text-[10.5px] font-bold text-amber-200 shrink-0">
                        {track.badge}
                      </span>
                    </div>
                    <p className="text-xs text-emerald-100/80 leading-relaxed">{track.summary}</p>
                    <ul className="space-y-1 pt-1">
                      {track.highlights.map((h) => (
                        <li key={h} className="text-[11.5px] text-emerald-200/90 flex items-center gap-1.5">
                          <span className="text-amber-300">▸</span>
                          <span>{h}</span>
                        </li>
                      ))}
                    </ul>
                  </div>

                  <div className="flex items-center justify-between gap-2 pt-2 border-t border-emerald-500/15">
                    <span className="text-[11px] font-semibold text-emerald-300/80">
                      {track.moduleCount} Frontier Modules
                    </span>
                    <div className="flex items-center gap-1.5 flex-wrap">
                      <button
                        type="button"
                        onClick={() => openEngineVideo(track.id)}
                        className="inline-flex items-center gap-1 rounded-full bg-amber-400 hover:bg-amber-300 text-zinc-950 px-2.5 py-1 text-[11px] font-extrabold cursor-pointer"
                      >
                        <Play className="h-3 w-3 fill-current" />
                        <span>Watch Video</span>
                      </button>
                      <button
                        type="button"
                        onClick={() =>
                          executeFrontierRun({
                            engineId: track.id,
                            engineName: track.domain,
                            categoryLabel: track.badge,
                            prompt: track.samplePrompt,
                          })
                        }
                        className="inline-flex items-center gap-1 rounded-full bg-emerald-500/20 hover:bg-emerald-500/30 border border-emerald-400/40 px-3 py-1 text-xs font-bold text-emerald-100 cursor-pointer"
                      >
                        <span>Run Brief</span>
                        <ArrowRight className="h-3 w-3" />
                      </button>
                      <a
                        href={NOCTIS_FRONTIER_WEB_URL}
                        target="_blank"
                        rel="noreferrer"
                        className="inline-flex items-center gap-1 rounded-full border border-white/15 bg-white/5 hover:bg-white/10 px-2.5 py-1 text-[11px] font-semibold text-emerald-100"
                      >
                        <span>Noctis</span>
                        <ExternalLink className="h-3 w-3" />
                      </a>
                    </div>
                  </div>
                </div>
              ))}
            </div>
          ) : activeTab === "telemetry" ? (
            <div className="space-y-3">
              <div className="flex flex-wrap items-center justify-between gap-2 rounded-xl border border-emerald-500/25 bg-[#081c16] px-4 py-2.5 text-xs">
                <div className="flex items-center gap-2">
                  <Radio className="h-4 w-4 text-emerald-400 animate-pulse" />
                  <span className="font-bold text-white">
                    NOCTIS-FEEDS-001 · Live CISA KEV &amp; Frontier Dispatches
                  </span>
                </div>
                <span className="text-emerald-300 font-semibold">
                  {kevTotal > 0 ? `${kevTotal.toLocaleString()} KEV CVEs Monitored Live` : "Live Telemetry Active"}
                </span>
              </div>

              {telemetryLoading && liveTelemetry.length === 0 ? (
                <div className="py-10 text-center text-xs text-emerald-200/70">
                  Syncing live CISA KEV &amp; Noctis Frontier telemetry...
                </div>
              ) : (
                <div className="grid grid-cols-1 md:grid-cols-2 gap-3">
                  {liveTelemetry.map((item) => (
                    <div
                      key={item.id}
                      className="rounded-xl border border-emerald-500/20 bg-[#091e18] p-3.5 flex flex-col justify-between gap-2.5"
                    >
                      <div className="space-y-1.5">
                        <div className="flex items-center justify-between gap-2 flex-wrap">
                          <span
                            className={`rounded-full px-2 py-0.5 text-[10px] font-extrabold border ${
                              item.severity === "CRITICAL"
                                ? "bg-rose-500/20 text-rose-300 border-rose-500/40"
                                : item.severity === "HIGH"
                                ? "bg-amber-500/20 text-amber-300 border-amber-500/40"
                                : "bg-sky-500/20 text-sky-300 border-sky-500/40"
                            }`}
                          >
                            {item.source} · {item.severity}
                          </span>
                          <span className="font-mono text-[10.5px] text-emerald-300/75">
                            {item.dateLabel}
                          </span>
                        </div>
                        <h4 className="text-xs sm:text-sm font-bold text-white leading-snug">
                          {item.title}
                        </h4>
                        <p className="text-[11.5px] text-emerald-100/80 leading-relaxed">
                          {item.summary}
                        </p>
                        <p className="text-[11px] text-amber-200/90">
                          <strong className="text-amber-300">Action:</strong> {item.actionHint}
                        </p>
                      </div>
                      <div className="flex items-center justify-between gap-2 pt-2 border-t border-emerald-500/15">
                        <div className="flex items-center gap-1.5 flex-wrap">
                          <button
                            type="button"
                            onClick={() =>
                              setDynamicVideoBriefing({
                                engineId: item.cveId || item.dateLabel,
                                engineName: `${item.source} Live Alert`,
                                categoryLabel: item.severity,
                                title: item.title,
                                briefingText: `${item.summary}\n\nRecommended Action: ${item.actionHint}`,
                                backgroundVideoUrl:
                                  NOCTIS_FRONTIER_VIDEO_BY_ENGINE_ID["NOCTIS-FEEDS-001"]?.mp4Url ||
                                  NOCTIS_FRONTIERS_VIDEOS[0]?.mp4Url,
                              })
                            }
                            className="inline-flex items-center gap-1 rounded-full bg-amber-400 hover:bg-amber-300 text-zinc-950 px-2.5 py-1 text-[11px] font-extrabold cursor-pointer"
                          >
                            <Play className="h-3 w-3 fill-current" />
                            <span>Play Video</span>
                          </button>
                          {onPublishBriefingPost && (
                            <button
                              type="button"
                              onClick={() => handlePublishTelemetryCard(item)}
                              className="inline-flex items-center gap-1 rounded-full bg-emerald-500/20 hover:bg-emerald-500/30 border border-emerald-400/35 px-2.5 py-1 text-[11px] font-bold text-emerald-100 cursor-pointer"
                            >
                              <Send className="h-3 w-3" />
                              <span>Share to Feed</span>
                            </button>
                          )}
                        </div>
                        {item.referenceUrl && (
                          <a
                            href={item.referenceUrl}
                            target="_blank"
                            rel="noreferrer"
                            className="inline-flex items-center gap-1 text-[11px] font-semibold text-amber-300 hover:underline"
                          >
                            <span>Inspect Source</span>
                            <ExternalLink className="h-3 w-3" />
                          </a>
                        )}
                      </div>
                    </div>
                  ))}
                </div>
              )}
            </div>
          ) : (
            <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-3.5">
              {filteredEngines.map((eng: NoctisSovereignEngineItem) => (
                <div
                  key={eng.id}
                  data-testid={`noctis-engine-card-${eng.key}`}
                  className="rounded-xl border border-emerald-500/25 bg-[#091e18] hover:border-amber-400/50 transition-all p-4 flex flex-col justify-between gap-3"
                >
                  <div className="space-y-2">
                    <div className="flex items-start justify-between gap-2">
                      <div>
                        <p className="font-mono text-[10.5px] font-bold text-emerald-300/75">
                          {eng.id}
                        </p>
                        <h3 className="text-sm font-extrabold text-white leading-snug mt-0.5">
                          {eng.name}
                        </h3>
                      </div>
                      <span
                        className={`rounded-full border px-2 py-0.5 text-[10px] font-bold shrink-0 ${categoryBadgeStyle(
                          eng.category
                        )}`}
                      >
                        {eng.badge}
                      </span>
                    </div>
                    <p className="text-xs text-emerald-100/80 leading-relaxed">{eng.summary}</p>
                    <div className="flex flex-wrap gap-1 pt-0.5">
                      {eng.deliverables.map((d) => (
                        <span
                          key={d}
                          className="rounded-md bg-white/[0.04] border border-emerald-500/15 px-1.5 py-0.5 text-[10px] text-emerald-200/85"
                        >
                          {d}
                        </span>
                      ))}
                    </div>
                  </div>

                  <div className="flex items-center justify-between gap-2 pt-2.5 border-t border-emerald-500/15">
                    <span className="text-[11px] font-semibold text-emerald-300/75 truncate">
                      {eng.categoryLabel}
                    </span>
                    <div className="flex items-center gap-1.5 shrink-0">
                      <button
                        type="button"
                        onClick={() => openEngineVideo(eng.id)}
                        className="inline-flex items-center gap-1 rounded-full bg-emerald-500/20 hover:bg-emerald-400 hover:text-zinc-950 border border-emerald-400/40 px-2.5 py-1 text-[11px] font-extrabold text-emerald-200 transition-colors cursor-pointer"
                      >
                        <Play className="h-3 w-3 fill-current" />
                        <span>Watch</span>
                      </button>
                      <button
                        type="button"
                        onClick={() =>
                          executeFrontierRun({
                            engineId: eng.id,
                            engineName: eng.name,
                            categoryLabel: eng.categoryLabel,
                            prompt: eng.samplePrompt,
                          })
                        }
                        className="inline-flex items-center gap-1 rounded-full bg-white/10 hover:bg-amber-400 hover:text-zinc-950 border border-white/15 px-2.5 py-1 text-[11px] font-bold text-white transition-colors cursor-pointer"
                      >
                        <span>Run</span>
                        <ArrowRight className="h-3 w-3" />
                      </button>
                    </div>
                  </div>
                </div>
              ))}
            </div>
          )}
        </div>

        {/* Footer Attestation Strip */}
        <div className="flex flex-wrap items-center justify-between gap-2 px-5 py-2.5 border-t border-emerald-500/20 bg-[#04100d] text-[11px] text-emerald-300/80">
          <div className="flex items-center gap-2 flex-wrap">
            <span className="inline-flex items-center gap-1 font-bold text-emerald-400">
              <CheckCircle2 className="h-3.5 w-3.5" />
              <span>All 18 Engines FIPS &amp; NIST Verified</span>
            </span>
            <span className="text-emerald-500/50">|</span>
            <span>68 Frontier Studios · Live CISA KEV Telemetry</span>
          </div>
          <span className="font-mono text-[10.5px] text-emerald-300/70">
            Architecture: NOCTIS-SOVEREIGN-v3.0
          </span>
        </div>
      </div>
    </div>
  )
}
