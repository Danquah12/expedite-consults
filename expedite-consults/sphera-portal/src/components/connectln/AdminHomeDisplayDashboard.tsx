"use client"

import React, { useState } from "react"
import {
  ShieldCheck,
  Eye,
  Save,
  CheckCircle2,
  RotateCcw,
  RefreshCw,
  Globe,
  Sparkles,
  ChevronDown,
  ChevronUp,
  SlidersHorizontal,
  CheckSquare,
  Tv,
  Compass,
} from "lucide-react"
import {
  ALL_HOME_VIDEO_SOURCES,
  DEFAULT_HOME_DISPLAY_CONFIG,
  HOME_DISPLAY_SECTION_META,
  type HomeDisplayConfig,
  type HomeDisplayLanguageMode,
  type HomeDisplaySectionsConfig,
} from "@/lib/connectln-home-display-config"
import {
  GLOBAL_MAJOR_LANGUAGES,
  type GlobalVideoSourceProvider,
} from "@/lib/connectln-global-video-types"
import {
  HANDYMAN_250_FOLDERS,
  HANDYMAN_250_PROFESSIONS,
} from "@/lib/connectin-handyman-250-professions"
import { ALL_PROFESSIONS } from "@/lib/connectin-professions"

const VIDEO_SOURCE_META: Array<{
  id: GlobalVideoSourceProvider
  label: string
  icon: string
  note: string
}> = [
  { id: "dailymotion", label: "Dailymotion", icon: "🌐", note: "Global broadcast & trade channels" },
  { id: "peertube", label: "PeerTube", icon: "📡", note: "Federated technical & craft streams" },
  { id: "nasa", label: "NASA", icon: "🚀", note: "Aerospace, STEM & engineering HD video" },
  { id: "archive_org", label: "Archive.org", icon: "🏛️", note: "Public instructional & trade archives" },
  { id: "wikimedia", label: "Wikimedia", icon: "📚", note: "Open educational media & medical clips" },
  { id: "vimeo", label: "Vimeo", icon: "🎬", note: "Creative, architecture & design films" },
  { id: "youtube", label: "Global Streams", icon: "🎬", note: "Curated global profession channels" },
]

interface AdminHomeDisplayDashboardProps {
  config: HomeDisplayConfig
  hasUnsavedChanges: boolean
  isSaving: boolean
  saveNotice: string | null
  onChangeConfig: (next: HomeDisplayConfig) => void
  onSaveAndPublish: () => void
  onPreviewAsRegularUser: () => void
  backendMode?: boolean
  previewButtonLabel?: string
  // Admin operational preview & sync controls
  activeProfId: string
  activeProfTitle: string
  onSwitchActiveProfession: (profId: string) => void
  showHomeTradeFolders: boolean
  setShowHomeTradeFolders: React.Dispatch<React.SetStateAction<boolean>>
  selectedHomeTradeFolder: number
  setSelectedHomeTradeFolder: React.Dispatch<React.SetStateAction<number>>
  onOpenJobsTabWithFolder: (folderNumber: number) => void
  onSyncFreshFeedVideos: () => void
  isSyncingFeedVideos: boolean
  onPullGlobalVideos: (opts?: { language?: string; source?: "all" | GlobalVideoSourceProvider }) => void
  isPullingGlobalVideos: boolean
  onOpenNoctisFrontiers: () => void
  syncStatusNote: string
  onJumpToTradeLessons: () => void
  onOpenLearningTab: () => void
  globalVideoLangFilter: string
  setGlobalVideoLangFilter: (lang: string) => void
  globalVideoSourceFilter: "all" | GlobalVideoSourceProvider
  setGlobalVideoSourceFilter: (src: "all" | GlobalVideoSourceProvider) => void
  globalVideoMeta: {
    totalVideos?: number
    languageBreakdown?: Record<string, number>
    sourceBreakdown?: Record<string, number>
  } | null
  hasGlobalVideosForLang: (lang: string) => boolean
  hasGlobalVideosForSource: (src: GlobalVideoSourceProvider) => boolean
}

export function AdminHomeDisplayDashboard({
  config,
  hasUnsavedChanges,
  isSaving,
  saveNotice,
  onChangeConfig,
  onSaveAndPublish,
  onPreviewAsRegularUser,
  backendMode = false,
  previewButtonLabel,
  activeProfId,
  activeProfTitle,
  onSwitchActiveProfession,
  showHomeTradeFolders,
  setShowHomeTradeFolders,
  selectedHomeTradeFolder,
  setSelectedHomeTradeFolder,
  onOpenJobsTabWithFolder,
  onSyncFreshFeedVideos,
  isSyncingFeedVideos,
  onPullGlobalVideos,
  isPullingGlobalVideos,
  onOpenNoctisFrontiers,
  syncStatusNote,
  onJumpToTradeLessons,
  onOpenLearningTab,
  globalVideoLangFilter,
  setGlobalVideoLangFilter,
  globalVideoSourceFilter,
  setGlobalVideoSourceFilter,
  globalVideoMeta,
  hasGlobalVideosForLang,
  hasGlobalVideosForSource,
}: AdminHomeDisplayDashboardProps) {
  const [isExpanded, setIsExpanded] = useState(true)
  const [activeDashboardTab, setActiveDashboardTab] = useState<
    "checklist" | "sources" | "preview"
  >("checklist")

  const feedSections = HOME_DISPLAY_SECTION_META.filter((m) => m.group === "feed")
  const sidebarSections = HOME_DISPLAY_SECTION_META.filter((m) => m.group === "sidebar")

  const enabledSectionsCount = Object.values(config.sections).filter(Boolean).length
  const totalSectionsCount = HOME_DISPLAY_SECTION_META.length

  const toggleSection = (key: keyof HomeDisplaySectionsConfig) => {
    onChangeConfig({
      ...config,
      sections: {
        ...config.sections,
        [key]: !config.sections[key],
      },
    })
  }

  const toggleVideoSource = (src: GlobalVideoSourceProvider) => {
    const exists = config.allowedVideoSources.includes(src)
    const nextSources = exists
      ? config.allowedVideoSources.filter((s) => s !== src)
      : [...config.allowedVideoSources, src]
    onChangeConfig({
      ...config,
      allowedVideoSources: nextSources,
    })
  }

  const toggleAllowedLanguage = (code: string) => {
    const norm = code.toLowerCase()
    const exists = config.allowedLanguages.includes(norm)
    const nextLangs = exists
      ? config.allowedLanguages.filter((l) => l !== norm)
      : [...config.allowedLanguages, norm]
    onChangeConfig({
      ...config,
      allowedLanguages: nextLangs.length > 0 ? nextLangs : ["en"],
    })
  }

  const setLanguageMode = (mode: HomeDisplayLanguageMode) => {
    onChangeConfig({
      ...config,
      languageMode: mode,
    })
  }

  const applyPreset = (preset: "all" | "focused" | "reset") => {
    if (preset === "all" || preset === "reset") {
      onChangeConfig({
        ...DEFAULT_HOME_DISPLAY_CONFIG,
        sections: { ...DEFAULT_HOME_DISPLAY_CONFIG.sections },
        allowedVideoSources: [...ALL_HOME_VIDEO_SOURCES],
      })
      return
    }
    // Clean Focused Home: Start a Post, Profession Videos, Veterans Hub, Ask Noctis, ConnectLn News, Verified Fellows
    onChangeConfig({
      ...config,
      sections: {
        showPostCreator: true,
        showTopProfessionVideos: true,
        showAiStudioVideos: false,
        showInteractive3DModels: false,
        showVeteransHubCard: true,
        showVeteransFeedPosts: true,
        showSovereignSuiteHub: false,
        showStoriesStrip: false,
        showMasterclassWheel: false,
        showCommunityBar: false,
        showEndlessCategoryStream: true,
        showRightAskNoctis: true,
        showNoctisFrontiersCard: true,
        showZeroDayCveBanner: false,
        showConnectLnNews: true,
        showVerifiedFellows: true,
      },
    })
  }

  return (
    <div
      data-testid="admin-home-display-dashboard"
      style={{ contain: "layout style", overflowAnchor: "none" }}
      className="rounded-xl border-2 border-[#0A66C2]/35 dark:border-sky-700/60 bg-white dark:bg-zinc-900 shadow-sm overflow-hidden"
    >
      {/* Top Admin Control Header */}
      <div className="bg-gradient-to-r from-[#06182c] via-[#0A3A6B] to-[#0A66C2] px-3.5 py-2.5 text-white">
        <div className="flex flex-wrap items-center justify-between gap-2">
          <div className="flex items-center gap-2 min-w-0">
            <div className="h-7 w-7 rounded-lg bg-white/15 border border-white/25 flex items-center justify-center shrink-0">
              <ShieldCheck className="h-4 w-4 text-amber-300" />
            </div>
            <div className="min-w-0">
              <div className="flex items-center gap-1.5 flex-wrap">
                <h2 className="text-[13px] font-extrabold tracking-tight text-white">
                  {backendMode
                    ? "Home Page Display & Feed Parameters (Backend)"
                    : "Admin Home Page Control Dashboard"}
                </h2>
                <span className="rounded-full bg-amber-400/20 border border-amber-300/50 px-2 py-0.5 text-[10px] font-bold text-amber-200">
                  {backendMode ? "Backend Control" : "Admin Only"}
                </span>
                {hasUnsavedChanges && (
                  <span className="rounded-full bg-rose-500/90 px-2 py-0.5 text-[10px] font-bold text-white animate-pulse">
                    Unsaved Changes
                  </span>
                )}
              </div>
              <p className="text-[11px] text-sky-100/90 truncate">
                {backendMode
                  ? "Configure what appears on the Home Page for all users · Changes publish globally via MongoDB Atlas & keep Home clean."
                  : "Checklist what appears on the Home Tab for all users · Regular users never see this bar and keep their login profession locked."}
              </p>
            </div>
          </div>

          <div className="flex items-center gap-1.5 flex-wrap shrink-0">
            <button
              type="button"
              data-testid="admin-preview-regular-user-btn"
              onClick={onPreviewAsRegularUser}
              className="inline-flex items-center gap-1 rounded-lg bg-white/15 hover:bg-white/25 border border-white/25 px-2.5 py-1 text-[11px] font-bold text-white transition-colors cursor-pointer"
              title={
                backendMode
                  ? "Return to the live Home Page to view published changes"
                  : "Hide this Admin Dashboard temporarily to preview the exact Home Page regular users see"
              }
            >
              <Eye className="h-3.5 w-3.5" />
              <span>{previewButtonLabel || (backendMode ? "View Home Page" : "Preview as User")}</span>
            </button>
            <button
              type="button"
              data-testid="admin-save-home-config-btn"
              onClick={onSaveAndPublish}
              disabled={isSaving}
              className="inline-flex items-center gap-1 rounded-lg bg-emerald-500 hover:bg-emerald-400 text-zinc-950 px-3 py-1 text-[11px] font-extrabold shadow-xs transition-colors cursor-pointer disabled:opacity-60"
            >
              <Save className="h-3.5 w-3.5" />
              <span>{isSaving ? "Publishing..." : "Save & Publish"}</span>
            </button>
            <button
              type="button"
              onClick={() => setIsExpanded((prev) => !prev)}
              className="inline-flex items-center justify-center rounded-lg bg-white/10 hover:bg-white/20 p-1 text-white transition-colors cursor-pointer"
              title={isExpanded ? "Collapse Admin Dashboard" : "Expand Admin Dashboard"}
            >
              {isExpanded ? <ChevronUp className="h-4 w-4" /> : <ChevronDown className="h-4 w-4" />}
            </button>
          </div>
        </div>

        {/* Status Bar */}
        <div className="mt-2 pt-2 border-t border-white/15 flex flex-wrap items-center justify-between gap-2 text-[10.5px] text-sky-100">
          <div className="flex items-center gap-2.5 flex-wrap">
            <span>
              ✅ <strong className="text-white">{enabledSectionsCount}/{totalSectionsCount}</strong> Home sections enabled
            </span>
            <span>·</span>
            <span>
              📺 <strong className="text-white">{config.allowedVideoSources.length}/{ALL_HOME_VIDEO_SOURCES.length}</strong> video sources
            </span>
            <span>·</span>
            <span>
              🎯 Feed Mix:{" "}
              <strong className="text-emerald-300">
                {config.autoPrioritizeLoginProfession
                  ? `${config.professionFeedRatio}% Login Profession / ${100 - config.professionFeedRatio}% Other`
                  : "Balanced (All Areas)"}
              </strong>
            </span>
            <span>·</span>
            <span>
              🌍 Policy:{" "}
              <strong className="text-amber-200">
                {config.languageMode === "match_user_language"
                  ? "User's Active Language"
                  : config.languageMode === "selected"
                  ? `${config.allowedLanguages.length} Selected Languages`
                  : "All 21 Languages"}
              </strong>
            </span>
          </div>
          <div className="flex items-center gap-2">
            {saveNotice ? (
              <span className="inline-flex items-center gap-1 text-emerald-300 font-bold">
                <CheckCircle2 className="h-3.5 w-3.5" />
                {saveNotice}
              </span>
            ) : config.updatedAtIso ? (
              <span className="text-sky-200/80">
                Last published by {config.updatedBy || "Admin"} ·{" "}
                {new Date(config.updatedAtIso).toLocaleTimeString([], {
                  hour: "numeric",
                  minute: "2-digit",
                })}
              </span>
            ) : (
              <span className="text-sky-200/80">Default global Home layout active</span>
            )}
          </div>
        </div>
      </div>

      {/* Collapsible Dashboard Body */}
      {isExpanded && (
        <div className="p-3.5 space-y-3">
          {/* Sub-Tabs */}
          <div className="flex flex-wrap items-center justify-between gap-2 border-b border-zinc-200 dark:border-zinc-800 pb-2">
            <div className="flex items-center gap-1.5 flex-wrap">
              <button
                type="button"
                data-testid="admin-tab-checklist"
                onClick={() => setActiveDashboardTab("checklist")}
                className={`inline-flex items-center gap-1.5 rounded-lg px-3 py-1.5 text-xs font-bold transition-colors cursor-pointer ${
                  activeDashboardTab === "checklist"
                    ? "bg-[#0A66C2] text-white shadow-2xs"
                    : "bg-zinc-100 dark:bg-zinc-800 text-zinc-700 dark:text-zinc-300 hover:bg-zinc-200 dark:hover:bg-zinc-700"
                }`}
              >
                <CheckSquare className="h-3.5 w-3.5" />
                <span>Home Page Checklist ({enabledSectionsCount}/{totalSectionsCount})</span>
              </button>
              <button
                type="button"
                data-testid="admin-tab-sources"
                onClick={() => setActiveDashboardTab("sources")}
                className={`inline-flex items-center gap-1.5 rounded-lg px-3 py-1.5 text-xs font-bold transition-colors cursor-pointer ${
                  activeDashboardTab === "sources"
                    ? "bg-[#0A66C2] text-white shadow-2xs"
                    : "bg-zinc-100 dark:bg-zinc-800 text-zinc-700 dark:text-zinc-300 hover:bg-zinc-200 dark:hover:bg-zinc-700"
                }`}
              >
                <Tv className="h-3.5 w-3.5" />
                <span>Video Sources &amp; Languages ({config.allowedVideoSources.length})</span>
              </button>
              <button
                type="button"
                data-testid="admin-tab-preview"
                onClick={() => setActiveDashboardTab("preview")}
                className={`inline-flex items-center gap-1.5 rounded-lg px-3 py-1.5 text-xs font-bold transition-colors cursor-pointer ${
                  activeDashboardTab === "preview"
                    ? "bg-[#0A66C2] text-white shadow-2xs"
                    : "bg-zinc-100 dark:bg-zinc-800 text-zinc-700 dark:text-zinc-300 hover:bg-zinc-200 dark:hover:bg-zinc-700"
                }`}
              >
                <Compass className="h-3.5 w-3.5" />
                <span>Admin Profession Preview &amp; Sync</span>
              </button>
            </div>

            {activeDashboardTab === "checklist" && (
              <div className="flex items-center gap-1.5">
                <button
                  type="button"
                  onClick={() => applyPreset("all")}
                  className="rounded-md border border-zinc-200 dark:border-zinc-700 bg-zinc-50 dark:bg-zinc-800 hover:bg-zinc-100 px-2 py-1 text-[10.5px] font-bold text-zinc-700 dark:text-zinc-200 cursor-pointer"
                >
                  Check All
                </button>
                <button
                  type="button"
                  onClick={() => applyPreset("focused")}
                  className="rounded-md border border-sky-200 dark:border-sky-800 bg-sky-50 dark:bg-sky-950/40 hover:bg-sky-100 px-2 py-1 text-[10.5px] font-bold text-[#0A66C2] dark:text-sky-300 cursor-pointer"
                >
                  Clean Focused Home
                </button>
                <button
                  type="button"
                  onClick={() => applyPreset("reset")}
                  className="inline-flex items-center gap-1 rounded-md border border-zinc-200 dark:border-zinc-700 bg-white dark:bg-zinc-900 hover:bg-zinc-50 px-2 py-1 text-[10.5px] font-semibold text-zinc-600 dark:text-zinc-300 cursor-pointer"
                >
                  <RotateCcw className="h-3 w-3" />
                  <span>Reset</span>
                </button>
              </div>
            )}
          </div>

          {/* TAB 1: HOME PAGE CHECKLIST */}
          {activeDashboardTab === "checklist" && (
            <div className="space-y-3">
              {/* Auto-Selected Login Profession Priority Mix (Default 75% Own Profession / 25% Other Areas) */}
              <div
                data-testid="admin-profession-ratio-card"
                className="rounded-xl border border-[#0A66C2]/30 bg-gradient-to-r from-[#0A66C2]/8 via-sky-50/70 to-amber-50/50 dark:from-sky-950/40 dark:via-zinc-900 dark:to-amber-950/25 p-3 space-y-2.5"
              >
                <div className="flex flex-wrap items-start justify-between gap-2">
                  <label className="flex items-start gap-2.5 cursor-pointer flex-1 min-w-[220px]">
                    <input
                      type="checkbox"
                      data-testid="toggle-auto-prioritize-profession"
                      checked={config.autoPrioritizeLoginProfession}
                      onChange={() =>
                        onChangeConfig({
                          ...config,
                          autoPrioritizeLoginProfession: !config.autoPrioritizeLoginProfession,
                        })
                      }
                      className="mt-0.5 h-4 w-4 rounded border-zinc-300 text-[#0A66C2] focus:ring-[#0A66C2] cursor-pointer shrink-0"
                    />
                    <div className="min-w-0">
                      <div className="flex items-center gap-1.5 flex-wrap">
                        <span className="text-xs font-extrabold text-zinc-900 dark:text-zinc-100">
                          🎯 Auto-Prioritize Each User&apos;s Login Profession Area
                        </span>
                        <span className="rounded-full bg-emerald-600/15 border border-emerald-600/35 px-2 py-0.5 text-[10px] font-extrabold text-emerald-700 dark:text-emerald-300">
                          Auto-Selected
                        </span>
                      </div>
                      <p className="text-[11px] text-zinc-600 dark:text-zinc-400 mt-0.5">
                        Example: When a Doctor logs in, ~{config.professionFeedRatio}% of their Home Tab shows Medicine &amp; Healthcare and {100 - config.professionFeedRatio}% shows other professional areas.
                      </p>
                    </div>
                  </label>
                  <div className="flex items-center gap-1 flex-wrap shrink-0">
                    {[
                      { val: 75, label: "75% / 25% (Default)" },
                      { val: 85, label: "85% / 15%" },
                      { val: 100, label: "100% Own Area" },
                      { val: 60, label: "60% / 40%" },
                    ].map((preset) => (
                      <button
                        key={preset.val}
                        type="button"
                        disabled={!config.autoPrioritizeLoginProfession}
                        onClick={() =>
                          onChangeConfig({
                            ...config,
                            autoPrioritizeLoginProfession: true,
                            professionFeedRatio: preset.val,
                          })
                        }
                        className={`rounded-full px-2.5 py-0.5 text-[10.5px] font-bold border transition-colors cursor-pointer disabled:opacity-45 ${
                          config.autoPrioritizeLoginProfession && config.professionFeedRatio === preset.val
                            ? "bg-[#0A66C2] text-white border-[#0A66C2]"
                            : "bg-white dark:bg-zinc-900 text-zinc-700 dark:text-zinc-200 border-zinc-200 dark:border-zinc-700 hover:bg-sky-50"
                        }`}
                      >
                        {preset.label}
                      </button>
                    ))}
                  </div>
                </div>

                {config.autoPrioritizeLoginProfession && (
                  <div className="space-y-1.5 pt-1">
                    <div className="flex items-center gap-3">
                      <input
                        type="range"
                        min={50}
                        max={100}
                        step={5}
                        aria-label="Login profession feed percentage"
                        value={config.professionFeedRatio}
                        onChange={(e) =>
                          onChangeConfig({
                            ...config,
                            professionFeedRatio: Number(e.target.value),
                          })
                        }
                        className="flex-1 accent-[#0A66C2] cursor-pointer h-1.5"
                      />
                      <span className="text-[11px] font-extrabold text-[#0A66C2] dark:text-sky-300 shrink-0 tabular-nums">
                        {config.professionFeedRatio}% Own Profession · {100 - config.professionFeedRatio}% Other
                      </span>
                    </div>
                    <div className="h-2 w-full rounded-full overflow-hidden bg-amber-200/80 dark:bg-amber-900/50 flex">
                      <div
                        style={{ width: `${config.professionFeedRatio}%` }}
                        className="h-full bg-[#0A66C2] transition-all duration-200"
                      />
                    </div>
                  </div>
                )}
              </div>

              {/* Main Center Feed Checklist */}
              <div>
                <p className="text-[11px] font-extrabold uppercase tracking-wider text-zinc-500 dark:text-zinc-400 mb-2 flex items-center gap-1.5">
                  <SlidersHorizontal className="h-3.5 w-3.5 text-[#0A66C2]" />
                  <span>Main Home Feed Sections (Checked = Visible to All Users)</span>
                </p>
                <div className="grid grid-cols-1 sm:grid-cols-2 gap-1.5">
                  {feedSections.map((item) => {
                    const checked = config.sections[item.key]
                    return (
                      <label
                        key={item.key}
                        data-testid={`home-checklist-${item.key}`}
                        className={`flex items-start gap-2.5 rounded-lg border p-2 cursor-pointer transition-colors ${
                          checked
                            ? "border-[#0A66C2]/40 bg-sky-50/50 dark:bg-sky-950/25 dark:border-sky-800/60"
                            : "border-zinc-200 dark:border-zinc-800 bg-zinc-50/60 dark:bg-zinc-900/50 opacity-75 hover:opacity-100"
                        }`}
                      >
                        <input
                          type="checkbox"
                          checked={checked}
                          onChange={() => toggleSection(item.key)}
                          className="mt-0.5 h-4 w-4 rounded border-zinc-300 text-[#0A66C2] focus:ring-[#0A66C2] cursor-pointer shrink-0"
                        />
                        <div className="min-w-0 flex-1">
                          <p className="text-xs font-bold text-zinc-900 dark:text-zinc-100 leading-tight flex items-center gap-1">
                            <span>{item.icon}</span>
                            <span className="truncate">{item.label}</span>
                          </p>
                          <p className="text-[10.5px] text-zinc-500 dark:text-zinc-400 leading-snug mt-0.5">
                            {item.description}
                          </p>
                        </div>
                      </label>
                    )
                  })}
                </div>
              </div>

              {/* Right Sidebar Widgets Checklist */}
              <div className="pt-2 border-t border-zinc-100 dark:border-zinc-800">
                <p className="text-[11px] font-extrabold uppercase tracking-wider text-zinc-500 dark:text-zinc-400 mb-2">
                  Right Sidebar Modules (Checked = Visible to All Users)
                </p>
                <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-1.5">
                  {sidebarSections.map((item) => {
                    const checked = config.sections[item.key]
                    return (
                      <label
                        key={item.key}
                        data-testid={`home-checklist-${item.key}`}
                        className={`flex items-start gap-2 rounded-lg border p-2 cursor-pointer transition-colors ${
                          checked
                            ? "border-emerald-500/40 bg-emerald-50/40 dark:bg-emerald-950/20 dark:border-emerald-800/60"
                            : "border-zinc-200 dark:border-zinc-800 bg-zinc-50/60 dark:bg-zinc-900/50 opacity-75 hover:opacity-100"
                        }`}
                      >
                        <input
                          type="checkbox"
                          checked={checked}
                          onChange={() => toggleSection(item.key)}
                          className="mt-0.5 h-4 w-4 rounded border-zinc-300 text-emerald-600 focus:ring-emerald-600 cursor-pointer shrink-0"
                        />
                        <div className="min-w-0 flex-1">
                          <p className="text-xs font-bold text-zinc-900 dark:text-zinc-100 leading-tight flex items-center gap-1">
                            <span>{item.icon}</span>
                            <span className="truncate">{item.label}</span>
                          </p>
                          <p className="text-[10px] text-zinc-500 dark:text-zinc-400 leading-snug mt-0.5">
                            {item.description}
                          </p>
                        </div>
                      </label>
                    )
                  })}
                </div>
              </div>
            </div>
          )}

          {/* TAB 2: ALLOWED VIDEO SOURCES & LANGUAGE POLICY */}
          {activeDashboardTab === "sources" && (
            <div className="space-y-3">
              <div>
                <div className="flex items-center justify-between gap-2 mb-2">
                  <p className="text-[11px] font-extrabold uppercase tracking-wider text-zinc-500 dark:text-zinc-400">
                    Allowed Global Video Sources on Home Page
                  </p>
                  <button
                    type="button"
                    onClick={() =>
                      onChangeConfig({
                        ...config,
                        allowedVideoSources: [...ALL_HOME_VIDEO_SOURCES],
                      })
                    }
                    className="text-[11px] font-bold text-[#0A66C2] hover:underline cursor-pointer"
                  >
                    Enable All 7 Sources
                  </button>
                </div>
                <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-1.5">
                  {VIDEO_SOURCE_META.map((src) => {
                    const checked = config.allowedVideoSources.includes(src.id)
                    const count = globalVideoMeta?.sourceBreakdown?.[src.id] || 0
                    return (
                      <label
                        key={src.id}
                        data-testid={`home-source-check-${src.id}`}
                        className={`flex items-start gap-2 rounded-lg border p-2 cursor-pointer transition-colors ${
                          checked
                            ? "border-[#0A66C2]/40 bg-sky-50/50 dark:bg-sky-950/25"
                            : "border-zinc-200 dark:border-zinc-800 bg-zinc-50/60 dark:bg-zinc-900/50 opacity-70"
                        }`}
                      >
                        <input
                          type="checkbox"
                          checked={checked}
                          onChange={() => toggleVideoSource(src.id)}
                          className="mt-0.5 h-4 w-4 rounded border-zinc-300 text-[#0A66C2] focus:ring-[#0A66C2] cursor-pointer shrink-0"
                        />
                        <div className="min-w-0 flex-1">
                          <p className="text-xs font-bold text-zinc-900 dark:text-zinc-100 flex items-center justify-between gap-1">
                            <span>
                              {src.icon} {src.label}
                            </span>
                            {count > 0 && (
                              <span className="rounded-full bg-zinc-200/80 dark:bg-zinc-800 px-1.5 py-0.5 text-[10px] font-semibold text-zinc-700 dark:text-zinc-300">
                                {count}
                              </span>
                            )}
                          </p>
                          <p className="text-[10px] text-zinc-500 dark:text-zinc-400 mt-0.5">
                            {src.note}
                          </p>
                        </div>
                      </label>
                    )
                  })}
                </div>
              </div>

              {/* Language Policy */}
              <div className="pt-2 border-t border-zinc-100 dark:border-zinc-800 space-y-2">
                <p className="text-[11px] font-extrabold uppercase tracking-wider text-zinc-500 dark:text-zinc-400">
                  Global Video Language Policy for All Users
                </p>
                <div className="flex flex-wrap gap-1.5">
                  {(
                    [
                      {
                        id: "all_languages",
                        label: "🌍 All 21 Major Languages",
                      },
                      {
                        id: "match_user_language",
                        label: "🗣️ Match Each User's Site Language",
                      },
                      {
                        id: "selected",
                        label: "🎯 Only Selected Languages Below",
                      },
                    ] as Array<{ id: HomeDisplayLanguageMode; label: string }>
                  ).map((opt) => (
                    <button
                      key={opt.id}
                      type="button"
                      onClick={() => setLanguageMode(opt.id)}
                      className={`rounded-full px-3 py-1 text-xs font-bold border transition-colors cursor-pointer ${
                        config.languageMode === opt.id
                          ? "bg-[#0A66C2] text-white border-[#0A66C2]"
                          : "bg-zinc-50 dark:bg-zinc-800 text-zinc-700 dark:text-zinc-200 border-zinc-200 dark:border-zinc-700 hover:bg-sky-50"
                      }`}
                    >
                      {opt.label}
                    </button>
                  ))}
                </div>

                {config.languageMode === "selected" && (
                  <div className="flex flex-wrap gap-1.5 pt-1">
                    {GLOBAL_MAJOR_LANGUAGES.map((lang) => {
                      const active = config.allowedLanguages.includes(lang.code.toLowerCase())
                      return (
                        <button
                          key={lang.code}
                          type="button"
                          onClick={() => toggleAllowedLanguage(lang.code)}
                          className={`rounded-full px-2.5 py-0.5 text-[11px] font-semibold border transition-colors cursor-pointer ${
                            active
                              ? "bg-emerald-600 text-white border-emerald-600"
                              : "bg-white dark:bg-zinc-900 text-zinc-600 dark:text-zinc-300 border-zinc-200 dark:border-zinc-700 hover:bg-zinc-100"
                          }`}
                        >
                          {active ? "✓ " : ""}
                          {lang.label}
                        </button>
                      )
                    })}
                  </div>
                )}
              </div>
            </div>
          )}

          {/* TAB 3: ADMIN PROFESSION PREVIEW, SYNC & WORLD SOURCE TESTER */}
          {activeDashboardTab === "preview" && (
            <div className="space-y-2.5">
              <div className="flex flex-col sm:flex-row sm:items-center sm:justify-between gap-2">
                <div className="flex items-center gap-2 min-w-0 flex-1">
                  <span className="inline-flex h-2.5 w-2.5 rounded-full bg-emerald-500 shrink-0" />
                  <span className="text-[12.5px] font-extrabold text-zinc-900 dark:text-zinc-100 truncate">
                    Admin Profession Preview:{" "}
                    <span className="text-[#0A66C2] dark:text-sky-400">
                      {activeProfTitle}
                    </span>
                  </span>
                </div>
                <select
                  value={activeProfId || "carpenter"}
                  onChange={(e) => onSwitchActiveProfession(e.target.value)}
                  className="rounded-lg border border-zinc-300 dark:border-zinc-700 bg-zinc-50 dark:bg-zinc-800 px-2.5 py-1 text-xs font-semibold text-zinc-800 dark:text-zinc-100 focus:outline-none focus:ring-2 focus:ring-[#0A66C2] w-full sm:w-[245px] shrink-0 cursor-pointer"
                  title="Admin preview switcher across 20 Trade Folders & all platform professions"
                >
                  {HANDYMAN_250_FOLDERS.map((folder) => (
                    <optgroup
                      key={folder.folderId}
                      label={`📂 Folder ${folder.folderNumber}: ${folder.folderName} (${folder.roles.length})`}
                    >
                      {folder.roles.map((r) => (
                        <option key={r.id} value={r.id}>
                          #{r.num} {r.title}
                        </option>
                      ))}
                    </optgroup>
                  ))}
                  <optgroup label="🌐 All Other Platform Professions">
                    {ALL_PROFESSIONS.filter(
                      (p) => !HANDYMAN_250_PROFESSIONS.some((h) => h.id === p.id)
                    ).map((p) => (
                      <option key={p.id} value={p.id}>
                        {p.title}
                      </option>
                    ))}
                  </optgroup>
                </select>
              </div>

              {/* Quick View Profession Pills */}
              <div
                data-testid="quick-view-profession-pills"
                className="flex flex-wrap items-center gap-1.5 overflow-hidden"
              >
                <span className="text-[11px] font-bold uppercase tracking-wider text-zinc-500 shrink-0 mr-1">
                  Quick Preview:
                </span>
                <button
                  type="button"
                  onClick={() => setShowHomeTradeFolders((prev) => !prev)}
                  className={`px-2.5 py-1 rounded-full text-xs font-bold whitespace-nowrap transition-colors cursor-pointer shrink-0 border ${
                    showHomeTradeFolders
                      ? "bg-[#0A66C2] text-white border-[#0A66C2] shadow-xs"
                      : "bg-sky-50 dark:bg-sky-950/50 text-[#0A66C2] dark:text-sky-300 border-sky-200 dark:border-sky-800 hover:bg-sky-100"
                  }`}
                >
                  📂 20 Trade Folders (250) {showHomeTradeFolders ? "▴" : "▾"}
                </button>
                {[
                  { id: "carpenter", icon: "🔨", label: "Carpenter" },
                  { id: "plumber", icon: "🔧", label: "Plumber" },
                  { id: "electrician", icon: "⚡", label: "Electrician" },
                  { id: "welder", icon: "🔥", label: "Welder" },
                  { id: "hvac_refrigeration_tech", icon: "❄️", label: "HVAC" },
                  { id: "mechanic", icon: "🚗", label: "Auto Mechanic" },
                  { id: "painter", icon: "🎨", label: "Painter" },
                  { id: "registered_nurse", icon: "🩺", label: "Nurse (RN)" },
                  { id: "physician", icon: "⚕️", label: "Physician" },
                  { id: "cybersecurity_architect", icon: "🛡️", label: "Cybersecurity" },
                  { id: "software_engineer", icon: "💻", label: "Software Eng" },
                  { id: "veteran_mos_civilian_operations_leader", icon: "🎖️", label: "Veterans" },
                ].map((item) => {
                  const isActive = activeProfId === item.id
                  return (
                    <button
                      key={item.id}
                      type="button"
                      onClick={() => onSwitchActiveProfession(item.id)}
                      className={`inline-flex items-center gap-1 px-2.5 py-1 rounded-full text-xs font-semibold whitespace-nowrap transition-colors cursor-pointer shrink-0 ${
                        isActive
                          ? "bg-[#0A66C2] text-white shadow-xs"
                          : "bg-zinc-100 dark:bg-zinc-800 text-zinc-700 dark:text-zinc-300 hover:bg-zinc-200 dark:hover:bg-zinc-700"
                      }`}
                    >
                      <span aria-hidden="true" data-no-translate="true">
                        {item.icon}
                      </span>
                      <span>{item.label}</span>
                    </button>
                  )
                })}
              </div>

              {/* Expandable 20 Trade Folders Explorer */}
              {showHomeTradeFolders && (
                <div className="rounded-xl border border-sky-200/80 dark:border-sky-800/60 bg-sky-50/40 dark:bg-sky-950/20 p-3 space-y-2.5">
                  <div className="flex flex-wrap items-center justify-between gap-2">
                    <span className="text-[11px] font-extrabold text-[#0A66C2] dark:text-sky-300">
                      📂 Synced 20 Trade &amp; Service Folders (250 Roles) — Preview feed or open in Jobs:
                    </span>
                    <button
                      type="button"
                      onClick={() => onOpenJobsTabWithFolder(selectedHomeTradeFolder)}
                      className="rounded-lg bg-[#0A66C2] hover:bg-[#004182] text-white px-2.5 py-1 text-[10.5px] font-bold cursor-pointer"
                    >
                      Open Folder #{selectedHomeTradeFolder} in Jobs Tab →
                    </button>
                  </div>
                  <div className="flex flex-wrap gap-1">
                    {HANDYMAN_250_FOLDERS.map((folder) => {
                      const active = selectedHomeTradeFolder === folder.folderNumber
                      return (
                        <button
                          key={folder.folderId}
                          type="button"
                          onClick={() => setSelectedHomeTradeFolder(folder.folderNumber)}
                          className={`rounded-lg px-2 py-1 text-[10.5px] font-bold border transition-colors cursor-pointer ${
                            active
                              ? "bg-[#0A66C2] text-white border-[#0A66C2]"
                              : "bg-white dark:bg-zinc-900 text-zinc-700 dark:text-zinc-200 border-zinc-200 dark:border-zinc-700 hover:bg-sky-50"
                          }`}
                        >
                          {folder.icon} {folder.folderNumber}. {folder.folderName} ({folder.roles.length})
                        </button>
                      )
                    })}
                  </div>
                  {(() => {
                    const activeFolder = HANDYMAN_250_FOLDERS.find(
                      (f) => f.folderNumber === selectedHomeTradeFolder
                    )
                    if (!activeFolder) return null
                    return (
                      <div className="flex flex-wrap gap-1 pt-1.5 border-t border-sky-200/60 dark:border-sky-800/50">
                        {activeFolder.roles.map((r) => (
                          <button
                            key={r.id}
                            type="button"
                            onClick={() => {
                              onSwitchActiveProfession(r.id)
                              setShowHomeTradeFolders(false)
                            }}
                            className={`rounded-md px-2 py-0.5 text-[10.5px] font-semibold cursor-pointer ${
                              activeProfId === r.id
                                ? "bg-amber-600 text-white font-bold"
                                : "bg-white dark:bg-zinc-900 text-zinc-700 dark:text-zinc-300 border border-zinc-200 dark:border-zinc-700 hover:bg-amber-50"
                            }`}
                          >
                            #{r.num} {r.title}
                          </button>
                        ))}
                      </div>
                    )
                  })()}
                </div>
              )}

              {/* Live Sync & Pull Controls */}
              <div className="pt-2 border-t border-zinc-100 dark:border-zinc-800 flex flex-wrap items-center justify-between gap-2 text-xs">
                <div className="flex items-center gap-2 flex-wrap">
                  <button
                    type="button"
                    onClick={onSyncFreshFeedVideos}
                    disabled={isSyncingFeedVideos}
                    className="inline-flex items-center gap-1.5 rounded-full border border-zinc-300 dark:border-zinc-700 bg-zinc-50 hover:bg-zinc-100 dark:bg-zinc-800 dark:hover:bg-zinc-700 px-3 py-1 text-xs font-semibold text-[#191919] dark:text-zinc-100 transition-colors cursor-pointer disabled:opacity-60"
                  >
                    <RefreshCw
                      className={`h-3 w-3 ${
                        isSyncingFeedVideos ? "animate-spin text-[#0A66C2]" : "text-zinc-600 dark:text-zinc-300"
                      }`}
                    />
                    <span>{isSyncingFeedVideos ? "Syncing..." : "Sync New Videos"}</span>
                  </button>
                  <button
                    type="button"
                    data-testid="pull-global-videos-btn"
                    onClick={() => onPullGlobalVideos()}
                    disabled={isPullingGlobalVideos}
                    className="inline-flex items-center gap-1.5 rounded-full border border-[#0A66C2]/35 bg-[#0A66C2]/10 hover:bg-[#0A66C2]/15 dark:bg-sky-950/50 dark:border-sky-700/60 px-3 py-1 text-xs font-bold text-[#0A66C2] dark:text-sky-300 transition-colors cursor-pointer disabled:opacity-60"
                  >
                    <Globe className={`h-3 w-3 ${isPullingGlobalVideos ? "animate-spin" : ""}`} />
                    <span>{isPullingGlobalVideos ? "Pulling Global..." : "Pull Global Videos"}</span>
                  </button>
                  <button
                    type="button"
                    data-testid="home-open-noctis-frontiers-btn"
                    onClick={onOpenNoctisFrontiers}
                    className="inline-flex items-center gap-1.5 rounded-full border border-emerald-600/40 bg-emerald-950 hover:bg-emerald-900 px-3 py-1 text-xs font-bold text-amber-300 transition-colors cursor-pointer"
                  >
                    <Sparkles className="h-3 w-3 text-amber-300" />
                    <span>Noctis Frontiers (18)</span>
                  </button>
                  <span className="text-[11px] text-[#666666] dark:text-zinc-400">
                    {syncStatusNote}
                  </span>
                </div>
                <div className="flex items-center gap-3">
                  <button
                    type="button"
                    onClick={onJumpToTradeLessons}
                    className="font-semibold text-zinc-700 dark:text-zinc-300 hover:text-[#0A66C2] transition-colors cursor-pointer"
                  >
                    Trade Lessons ↓
                  </button>
                  <button
                    type="button"
                    onClick={onOpenLearningTab}
                    className="font-semibold text-[#0A66C2] dark:text-sky-400 hover:underline transition-colors cursor-pointer"
                  >
                    Learning Tab →
                  </button>
                </div>
              </div>

              {/* Admin Live Source / Language Filter Tester */}
              <div
                data-testid="global-video-filter-bar"
                className="pt-2 border-t border-zinc-100 dark:border-zinc-800 flex flex-wrap items-center gap-1.5 text-[11px]"
              >
                <span className="font-bold text-zinc-500 dark:text-zinc-400 uppercase tracking-wide text-[10px] mr-0.5">
                  Admin Test Filter:
                </span>
                <select
                  aria-label="Admin filter videos by language"
                  data-testid="global-video-lang-select"
                  value={globalVideoLangFilter}
                  onChange={(e) => {
                    const nextLang = e.target.value
                    setGlobalVideoLangFilter(nextLang)
                    if (nextLang !== "all" && !hasGlobalVideosForLang(nextLang)) {
                      onPullGlobalVideos({ language: nextLang })
                    }
                  }}
                  className="rounded-full border border-zinc-300 dark:border-zinc-700 bg-white dark:bg-zinc-900 px-2.5 py-0.5 text-[11px] font-semibold text-zinc-800 dark:text-zinc-100 cursor-pointer"
                >
                  <option value="all">
                    🌍 All Languages ({GLOBAL_MAJOR_LANGUAGES.length})
                  </option>
                  {GLOBAL_MAJOR_LANGUAGES.map((lang) => {
                    const cnt = globalVideoMeta?.languageBreakdown?.[lang.code] || 0
                    return (
                      <option key={lang.code} value={lang.code}>
                        {lang.label}
                        {cnt > 0 ? ` (${cnt})` : ""}
                      </option>
                    )
                  })}
                </select>
                {(
                  [
                    { id: "all", label: "All Sources", icon: "✨" },
                    ...VIDEO_SOURCE_META.map((s) => ({ id: s.id, label: s.label, icon: s.icon })),
                  ] as Array<{ id: "all" | GlobalVideoSourceProvider; label: string; icon: string }>
                ).map((src) => {
                  const active = globalVideoSourceFilter === src.id
                  const count =
                    src.id === "all"
                      ? globalVideoMeta?.totalVideos || 0
                      : globalVideoMeta?.sourceBreakdown?.[src.id] || 0
                  return (
                    <button
                      key={src.id}
                      type="button"
                      data-testid={`global-source-pill-${src.id}`}
                      onClick={() => {
                        setGlobalVideoSourceFilter(src.id)
                        if (src.id !== "all" && !hasGlobalVideosForSource(src.id)) {
                          onPullGlobalVideos({ source: src.id })
                        }
                      }}
                      className={`inline-flex items-center gap-1 rounded-full px-2.5 py-0.5 text-[11px] font-semibold border transition-colors cursor-pointer ${
                        active
                          ? "bg-[#0A66C2] text-white border-[#0A66C2]"
                          : "bg-zinc-50 dark:bg-zinc-800/80 text-zinc-700 dark:text-zinc-200 border-zinc-200 dark:border-zinc-700 hover:bg-sky-50 dark:hover:bg-sky-950/40"
                      }`}
                    >
                      <span>{src.icon}</span>
                      <span>{src.label}</span>
                      {count > 0 && (
                        <span className={active ? "text-sky-100" : "text-zinc-500 dark:text-zinc-400"}>
                          ({count})
                        </span>
                      )}
                    </button>
                  )
                })}
                {(globalVideoSourceFilter !== "all" || globalVideoLangFilter !== "all") && (
                  <button
                    type="button"
                    onClick={() => {
                      setGlobalVideoSourceFilter("all")
                      setGlobalVideoLangFilter("all")
                    }}
                    className="rounded-full px-2 py-0.5 text-[10.5px] font-bold text-rose-600 dark:text-rose-400 hover:underline cursor-pointer"
                  >
                    Clear
                  </button>
                )}
              </div>
            </div>
          )}
        </div>
      )}
    </div>
  )
}
