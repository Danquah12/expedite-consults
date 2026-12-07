"use client"

import React, { useEffect, useState } from "react"
import { AdminHomeDisplayDashboard } from "./AdminHomeDisplayDashboard"
import {
  DEFAULT_HOME_DISPLAY_CONFIG,
  HOME_DISPLAY_CONFIG_EVENT,
  loadCachedHomeDisplayConfig,
  normalizeHomeDisplayConfig,
  saveCachedHomeDisplayConfig,
  type HomeDisplayConfig,
} from "@/lib/connectln-home-display-config"
import type { GlobalVideoSourceProvider } from "@/lib/connectln-global-video-types"
import { ALL_PROFESSIONS } from "@/lib/connectin-professions"
import { HANDYMAN_250_PROFESSIONS } from "@/lib/connectin-handyman-250-professions"
import type { UserProfile } from "@/lib/connectln-data"

interface AdminHomeDisplayBackendTabProps {
  currentUser: UserProfile
  onShowNotice: (msg: string) => void
  onNavigateTab: (tab: string) => void
}

const serializeConfigForDiff = (cfg: HomeDisplayConfig) =>
  JSON.stringify({
    sections: cfg.sections,
    allowedVideoSources: [...cfg.allowedVideoSources].sort(),
    languageMode: cfg.languageMode,
    allowedLanguages: [...cfg.allowedLanguages].sort(),
    autoPrioritizeLoginProfession: cfg.autoPrioritizeLoginProfession,
    professionFeedRatio: cfg.professionFeedRatio,
  })

export function AdminHomeDisplayBackendTab({
  currentUser,
  onShowNotice,
  onNavigateTab,
}: AdminHomeDisplayBackendTabProps) {
  const [config, setConfig] = useState<HomeDisplayConfig>(() =>
    loadCachedHomeDisplayConfig()
  )
  const [publishedConfigJson, setPublishedConfigJson] = useState<string>(() =>
    serializeConfigForDiff(loadCachedHomeDisplayConfig())
  )
  const [isSaving, setIsSaving] = useState(false)
  const [saveNotice, setSaveNotice] = useState<string | null>(null)
  const [isLoadingRemote, setIsLoadingRemote] = useState(true)

  // Operational preview / sync controls inside the Backend tab
  const [activeProfId, setActiveProfId] = useState<string>(
    currentUser?.professionId || "carpenter"
  )
  const [showHomeTradeFolders, setShowHomeTradeFolders] = useState(false)
  const [selectedHomeTradeFolder, setSelectedHomeTradeFolder] = useState(1)
  const [isSyncingFeedVideos, setIsSyncingFeedVideos] = useState(false)
  const [isPullingGlobalVideos, setIsPullingGlobalVideos] = useState(false)
  const [syncStatusNote, setSyncStatusNote] = useState<string>(
    "Connected to MongoDB Atlas · Global Video Engine Ready"
  )
  const [globalVideoLangFilter, setGlobalVideoLangFilter] = useState<string>("all")
  const [globalVideoSourceFilter, setGlobalVideoSourceFilter] = useState<
    "all" | GlobalVideoSourceProvider
  >("all")
  const [globalVideoMeta, setGlobalVideoMeta] = useState<{
    totalVideos?: number
    languageBreakdown?: Record<string, number>
    sourceBreakdown?: Record<string, number>
  } | null>(null)

  const resolvedProfTitle =
    HANDYMAN_250_PROFESSIONS.find((p) => p.id === activeProfId)?.title ||
    ALL_PROFESSIONS.find((p) => p.id === activeProfId)?.title ||
    currentUser?.profession ||
    "Master Carpenter"

  // Load latest authoritative Home Display Config & Global Video counts from MongoDB Atlas
  useEffect(() => {
    let active = true
    ;(async () => {
      try {
        const [cfgRes, vidRes] = await Promise.all([
          fetch("/api/connectin/home-config", { cache: "no-store" }),
          fetch("/api/connectin/global-videos?limit=1", { cache: "no-store" }),
        ])
        if (active && cfgRes.ok) {
          const data = await cfgRes.json()
          if (data?.config) {
            const norm = normalizeHomeDisplayConfig(data.config)
            setConfig(norm)
            setPublishedConfigJson(serializeConfigForDiff(norm))
            saveCachedHomeDisplayConfig(norm)
          }
        }
        if (active && vidRes.ok) {
          const vData = await vidRes.json()
          const meta = vData?.meta || vData
          if (meta) {
            const total = Number(meta.totalVideos || meta.total || vData?.videos?.length || 0)
            setGlobalVideoMeta({
              totalVideos: total,
              languageBreakdown: meta.languageBreakdown || {},
              sourceBreakdown: meta.sourceBreakdown || {},
            })
            if (total > 0) {
              setSyncStatusNote(`${total} verified global profession videos active`)
            }
          }
        }
      } catch {
        // Fallback to cached config cleanly
      } finally {
        if (active) setIsLoadingRemote(false)
      }
    })()
    return () => {
      active = false
    }
  }, [])

  const handleSaveAndPublish = async () => {
    setIsSaving(true)
    setSaveNotice(null)
    try {
      const res = await fetch("/api/connectin/home-config", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          actor: {
            email: currentUser?.email || "",
            role: currentUser?.role || "",
            name: currentUser?.name || "Admin",
          },
          config,
        }),
      })
      const data = await res.json().catch(() => null)
      if (!res.ok || !data?.ok) {
        const errMsg = data?.error || "Failed to publish Home Page parameters."
        setSaveNotice(`Error: ${errMsg}`)
        onShowNotice(`⚠️ ${errMsg}`)
        return
      }
      const saved = normalizeHomeDisplayConfig(data.config || config)
      setConfig(saved)
      setPublishedConfigJson(serializeConfigForDiff(saved))
      saveCachedHomeDisplayConfig(saved)
      if (typeof window !== "undefined") {
        window.dispatchEvent(
          new CustomEvent(HOME_DISPLAY_CONFIG_EVENT, { detail: saved })
        )
      }
      const msg = data.mongoConnected
        ? "Published to MongoDB Atlas — live on Home Page for all users."
        : "Published — live on Home Page for all users."
      setSaveNotice(msg)
      onShowNotice(`✓ ${msg}`)
    } catch {
      const fallback = "Network error saving Home Page parameters."
      setSaveNotice(`Error: ${fallback}`)
      onShowNotice(`⚠️ ${fallback}`)
    } finally {
      setIsSaving(false)
    }
  }

  const handleSyncFreshFeedVideos = async () => {
    setIsSyncingFeedVideos(true)
    setSyncStatusNote("Syncing fresh media feeds...")
    try {
      const res = await fetch("/api/connectin/media-harvester", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ action: "harvest_now", profession: resolvedProfTitle }),
      })
      if (res.ok) {
        const data = await res.json().catch(() => null)
        const note = data?.message || `Synced new videos for ${resolvedProfTitle}.`
        setSyncStatusNote(note)
        onShowNotice(`✓ ${note}`)
      } else {
        setSyncStatusNote("Media sync completed with cached catalog.")
      }
    } catch {
      setSyncStatusNote("Unable to reach media harvester right now.")
    } finally {
      setIsSyncingFeedVideos(false)
    }
  }

  const handlePullGlobalVideos = async (opts?: {
    language?: string
    source?: "all" | GlobalVideoSourceProvider
  }) => {
    setIsPullingGlobalVideos(true)
    setSyncStatusNote(`Pulling global videos for ${resolvedProfTitle}...`)
    try {
      const res = await fetch("/api/connectin/global-videos", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          profession: resolvedProfTitle,
          language: opts?.language && opts.language !== "all" ? opts.language : undefined,
          source: opts?.source && opts.source !== "all" ? opts.source : undefined,
        }),
      })
      const data = await res.json().catch(() => null)
      if (res.ok) {
        const added = Number(data?.addedCount ?? data?.pulled ?? 0)
        const total = Number(data?.totalVideos ?? globalVideoMeta?.totalVideos ?? 0)
        if (data?.languageBreakdown || data?.sourceBreakdown || total > 0) {
          setGlobalVideoMeta({
            totalVideos: total,
            languageBreakdown: data?.languageBreakdown || globalVideoMeta?.languageBreakdown || {},
            sourceBreakdown: data?.sourceBreakdown || globalVideoMeta?.sourceBreakdown || {},
          })
        }
        const msg =
          added > 0
            ? `Pulled ${added} fresh verified videos (${total} total active).`
            : `Global catalog refreshed (${total} verified videos active).`
        setSyncStatusNote(msg)
        onShowNotice(`✓ ${msg}`)
      } else {
        setSyncStatusNote("Global video pull returned a non-200 status.")
      }
    } catch {
      setSyncStatusNote("Network error while pulling global videos.")
    } finally {
      setIsPullingGlobalVideos(false)
    }
  }

  return (
    <div className="space-y-4">
      {isLoadingRemote && (
        <div className="rounded-xl border border-sky-200 dark:border-sky-800/60 bg-sky-50/70 dark:bg-sky-950/30 px-4 py-2 text-xs font-semibold text-[#0A66C2] dark:text-sky-300">
          Loading published Home Page configuration from MongoDB Atlas...
        </div>
      )}

      <AdminHomeDisplayDashboard
        backendMode={true}
        previewButtonLabel="View Home Page"
        config={config || DEFAULT_HOME_DISPLAY_CONFIG}
        hasUnsavedChanges={
          serializeConfigForDiff(config) !== publishedConfigJson
        }
        isSaving={isSaving}
        saveNotice={saveNotice}
        onChangeConfig={(next) => setConfig(next)}
        onSaveAndPublish={handleSaveAndPublish}
        onPreviewAsRegularUser={() => onNavigateTab("home")}
        activeProfId={activeProfId}
        activeProfTitle={resolvedProfTitle}
        onSwitchActiveProfession={(profId) => setActiveProfId(profId)}
        showHomeTradeFolders={showHomeTradeFolders}
        setShowHomeTradeFolders={setShowHomeTradeFolders}
        selectedHomeTradeFolder={selectedHomeTradeFolder}
        setSelectedHomeTradeFolder={setSelectedHomeTradeFolder}
        onOpenJobsTabWithFolder={(folderNumber) => {
          try {
            window.sessionStorage.setItem(
              "connectln_jobs_trade_folder",
              String(folderNumber)
            )
          } catch {}
          onNavigateTab("jobs")
        }}
        onSyncFreshFeedVideos={handleSyncFreshFeedVideos}
        isSyncingFeedVideos={isSyncingFeedVideos}
        onPullGlobalVideos={handlePullGlobalVideos}
        isPullingGlobalVideos={isPullingGlobalVideos}
        onOpenNoctisFrontiers={() => onNavigateTab("home")}
        syncStatusNote={syncStatusNote}
        onJumpToTradeLessons={() => onNavigateTab("learning")}
        onOpenLearningTab={() => onNavigateTab("learning")}
        globalVideoLangFilter={globalVideoLangFilter}
        setGlobalVideoLangFilter={setGlobalVideoLangFilter}
        globalVideoSourceFilter={globalVideoSourceFilter}
        setGlobalVideoSourceFilter={setGlobalVideoSourceFilter}
        globalVideoMeta={globalVideoMeta}
        hasGlobalVideosForLang={(lang) =>
          Boolean(globalVideoMeta?.languageBreakdown?.[lang])
        }
        hasGlobalVideosForSource={(src) =>
          Boolean(globalVideoMeta?.sourceBreakdown?.[src])
        }
      />
    </div>
  )
}
