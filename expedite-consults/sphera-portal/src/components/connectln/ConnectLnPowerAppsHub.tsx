"use client"

import React, { useEffect, useMemo, useState } from "react"
import {
  Activity,
  ArrowLeft,
  Bot,
  Briefcase,
  Building2,
  Car,
  ChevronDown,
  ChevronRight,
  ClipboardList,
  Code2,
  Cpu,
  Database,
  Download,
  Dumbbell,
  ExternalLink,
  FileSignature,
  FileText,
  Folder,
  FolderOpen,
  GitBranch,
  Globe,
  Kanban,
  LayoutGrid,
  MailCheck,
  Plane,
  Plug,
  Presentation,
  Receipt,
  Rocket,
  Search,
  ShieldCheck,
  Star,
  Table2,
  Target,
  TrendingUp,
  Workflow,
  Wrench,
  X,
} from "lucide-react"
import {
  CONNECTLN_POWER_APPS,
  ConnectLnPowerApp,
  loadPinnedPowerAppIds,
  POWER_APP_CATEGORIES,
  POWER_APP_FOLDERS,
  PowerAppCategory,
  PowerAppFolderMeta,
  PowerAppIconKey,
  PowerAppStudioTabId,
  savePinnedPowerAppIds,
} from "@/lib/connectln-power-apps"
import { filterAndRankMembers } from "@/lib/connectin-search-match"

const ICON_MAP: Record<PowerAppIconKey, React.ComponentType<{ className?: string }>> = {
  pdfstudio: FileSignature,
  docs: FileText,
  sheets: Table2,
  slides: Presentation,
  sign: FileSignature,
  invoice: Receipt,
  boards: Kanban,
  forms: ClipboardList,
  fetch: Download,
  services: Wrench,
  studio: Rocket,
  shield: ShieldCheck,
  leadgen: Target,
  mobility: Plane,
  venues: Building2,
  talent: Briefcase,
  cards: MailCheck,
  fitness: Dumbbell,
  markets: TrendingUp,
  openindex: Database,
  motors: Car,
  pulse: Activity,
  social: Globe,
  devhub: Code2,
}

interface ForgeCorePillar {
  id: string
  name: string
  description: string
  icon: React.ComponentType<{ className?: string }>
  targetAppId: string
}

const CONNECTLN_FORGE_CORE_PILLARS: ForgeCorePillar[] = [
  {
    id: "forge_apps",
    name: "Forge Apps",
    description: "Low-code and no-code application development",
    icon: LayoutGrid,
    targetAppId: "build-studio",
  },
  {
    id: "forge_automate",
    name: "Forge Automate",
    description: "Business process and workflow automation",
    icon: Workflow,
    targetAppId: "boards",
  },
  {
    id: "forge_analytics",
    name: "Forge Analytics",
    description: "Business intelligence and reporting",
    icon: TrendingUp,
    targetAppId: "sheets",
  },
  {
    id: "forge_agents",
    name: "Forge Agents",
    description: "AI agent development powered by Noctis",
    icon: Bot,
    targetAppId: "noctisclinic",
  },
  {
    id: "forge_pages",
    name: "Forge Pages",
    description: "Website and portal development",
    icon: Globe,
    targetAppId: "docs",
  },
  {
    id: "forge_data",
    name: "Forge Data",
    description: "Database and enterprise data management",
    icon: Database,
    targetAppId: "openindex",
  },
  {
    id: "forge_sign",
    name: "Forge Sign",
    description: "Electronic signatures and document approvals",
    icon: FileSignature,
    targetAppId: "pdfstudio",
  },
  {
    id: "forge_connect",
    name: "Forge Connect",
    description: "API connectors and third-party integrations",
    icon: Plug,
    targetAppId: "devhub",
  },
  {
    id: "forge_forms",
    name: "Forge Forms",
    description: "Intelligent forms and surveys",
    icon: ClipboardList,
    targetAppId: "forms",
  },
  {
    id: "forge_process",
    name: "Forge Process",
    description: "Business process modeling and optimization",
    icon: GitBranch,
    targetAppId: "threat-modeling",
  },
  {
    id: "forge_rpa",
    name: "Forge RPA",
    description: "Robotic process automation",
    icon: Cpu,
    targetAppId: "leadgen",
  },
  {
    id: "forge_governance",
    name: "Forge Governance",
    description: "Security, compliance and administration",
    icon: ShieldCheck,
    targetAppId: "shield",
  },
]

interface ConnectLnPowerAppsHubProps {
  initialAppId?: string | null
  onOpenStudioTab: (tab: PowerAppStudioTabId) => void
  onReturnHome: () => void
}

export function ConnectLnPowerAppsHub({
  initialAppId,
  onOpenStudioTab,
  onReturnHome,
}: ConnectLnPowerAppsHubProps) {
  const [searchQuery, setSearchQuery] = useState("")
  const [activeCategory, setActiveCategory] = useState<PowerAppCategory>("All")
  const [showForgeEcosystemMatrix, setShowForgeEcosystemMatrix] = useState(true)
  const [noctisForgePrompt, setNoctisForgePrompt] = useState("")
  const [noctisGeneratedBanner, setNoctisGeneratedBanner] = useState<string | null>(null)
  const [openFolderIds, setOpenFolderIds] = useState<string[]>([
    "folder_studio_document_cloud",
    "folder_360_universe_social_clinic",
    "folder_cybersecurity_ops",
  ])
  const [pinnedIds, setPinnedIds] = useState<string[]>([])
  const [activeExternalApp, setActiveExternalApp] = useState<ConnectLnPowerApp | null>(() =>
    initialAppId
      ? CONNECTLN_POWER_APPS.find((a) => a.id === initialAppId && a.kind === "external") || null
      : null
  )

  useEffect(() => {
    setPinnedIds(loadPinnedPowerAppIds())
    const syncPins = () => setPinnedIds(loadPinnedPowerAppIds())
    window.addEventListener("connectln_pinned_power_apps_change", syncPins)
    return () => window.removeEventListener("connectln_pinned_power_apps_change", syncPins)
  }, [])

  useEffect(() => {
    if (!initialAppId) return
    const target = CONNECTLN_POWER_APPS.find((a) => a.id === initialAppId)
    if (!target) return
    if (target.kind === "studio" && target.studioTab) {
      onOpenStudioTab(target.studioTab)
    } else if (target.kind === "external") {
      setActiveExternalApp(target)
    }
  }, [initialAppId, onOpenStudioTab])

  useEffect(() => {
    const handleOpenEvent = (ev: Event) => {
      const appId = (ev as CustomEvent<{ appId?: string }>)?.detail?.appId
      if (!appId) return
      const target = CONNECTLN_POWER_APPS.find((a) => a.id === appId)
      if (!target) return
      if (target.kind === "studio" && target.studioTab) {
        onOpenStudioTab(target.studioTab)
      } else if (target.kind === "external") {
        setActiveExternalApp(target)
      }
    }
    window.addEventListener("connectln_open_power_app", handleOpenEvent)
    return () => window.removeEventListener("connectln_open_power_app", handleOpenEvent)
  }, [onOpenStudioTab])

  const togglePin = (appId: string) => {
    const next = pinnedIds.includes(appId)
      ? pinnedIds.filter((id) => id !== appId)
      : [appId, ...pinnedIds.filter((id) => id !== appId)]
    setPinnedIds(next)
    savePinnedPowerAppIds(next)
  }

  const toggleFolder = (folderId: string) => {
    setOpenFolderIds((prev) =>
      prev.includes(folderId) ? prev.filter((id) => id !== folderId) : [...prev, folderId]
    )
  }

  const scrollPowerHubToTop = () => {
    if (typeof window === "undefined") return
    const snap = () => {
      window.scrollTo({ top: 0, left: 0, behavior: "auto" })
      if (document.documentElement) document.documentElement.scrollTop = 0
      if (document.body) document.body.scrollTop = 0
    }
    snap()
    requestAnimationFrame(snap)
    setTimeout(snap, 50)
    setTimeout(snap, 180)
    setTimeout(snap, 450)
  }

  useEffect(() => {
    if (activeExternalApp) {
      scrollPowerHubToTop()
    }
  }, [activeExternalApp])

  const handleLaunchApp = (app: ConnectLnPowerApp) => {
    scrollPowerHubToTop()
    if (app.kind === "studio" && app.studioTab) {
      onOpenStudioTab(app.studioTab)
      return
    }
    setActiveExternalApp(app)
  }

  const handleClickForgePillar = (pillar: ForgeCorePillar) => {
    const target = CONNECTLN_POWER_APPS.find((a) => a.id === pillar.targetAppId)
    if (target) {
      handleLaunchApp(target)
    }
  }

  const studioAndUniverseApps = useMemo(
    () =>
      CONNECTLN_POWER_APPS.filter(
        (a) =>
          a.folderId === "folder_studio_document_cloud" ||
          a.id === "noctisclinic" ||
          a.id === "noctissocial"
      ),
    []
  )

  const filteredApps = useMemo(() => {
    const byCat =
      activeCategory === "All"
        ? CONNECTLN_POWER_APPS
        : CONNECTLN_POWER_APPS.filter((a) => a.category === activeCategory)
    return filterAndRankMembers(byCat, searchQuery, (a) => [
      a.name,
      a.category,
      a.tagline,
      ...a.keywords,
    ])
  }, [activeCategory, searchQuery])

  const visibleFolders = useMemo(() => {
    if (activeCategory === "All") return POWER_APP_FOLDERS
    return POWER_APP_FOLDERS.filter((f) => f.category === activeCategory)
  }, [activeCategory])

  // Embedded Active Forge App View
  if (activeExternalApp && activeExternalApp.liveUrl) {
    const ActiveIcon = ICON_MAP[activeExternalApp.iconKey] || LayoutGrid
    const isPinned = pinnedIds.includes(activeExternalApp.id)

    return (
      <div className="bg-white dark:bg-zinc-900 rounded-2xl border border-[#E7E2DA] dark:border-zinc-800 shadow-sm overflow-hidden">
        <div className="flex flex-wrap items-center justify-between gap-3 px-4 py-3 border-b border-[#EFECE6] dark:border-zinc-800 bg-[#FAF7F2] dark:bg-zinc-950/60">
          <div className="flex items-center gap-3 min-w-0">
            <button
              type="button"
              onClick={() => {
                scrollPowerHubToTop()
                setActiveExternalApp(null)
              }}
              className="inline-flex items-center gap-1.5 rounded-lg border border-slate-300 dark:border-zinc-700 bg-white dark:bg-zinc-900 px-3 py-1.5 text-xs font-bold text-[#0B1F3A] dark:text-zinc-100 hover:bg-slate-50 cursor-pointer shrink-0"
            >
              <ArrowLeft className="h-3.5 w-3.5" />
              <span>All {CONNECTLN_POWER_APPS.length} ConnectLn Forge Apps</span>
            </button>
            <div className="flex items-center gap-2 min-w-0">
              <span
                className={`h-8 w-8 rounded-lg border flex items-center justify-center shrink-0 ${activeExternalApp.tintClass}`}
              >
                <ActiveIcon className="h-4 w-4" />
              </span>
              <div className="min-w-0">
                <h2 className="text-sm font-extrabold text-[#0B1F3A] dark:text-zinc-100 truncate">
                  {activeExternalApp.name}
                </h2>
                <p className="text-[11px] text-slate-500 dark:text-zinc-400 truncate">
                  {activeExternalApp.tagline}
                </p>
              </div>
            </div>
          </div>

          <div className="flex items-center gap-2 shrink-0">
            <button
              type="button"
              onClick={() => togglePin(activeExternalApp.id)}
              className={`inline-flex items-center gap-1 rounded-lg border px-2.5 py-1.5 text-xs font-semibold transition-colors cursor-pointer ${
                isPinned
                  ? "border-amber-300 bg-amber-50 text-amber-800"
                  : "border-slate-300 dark:border-zinc-700 bg-white dark:bg-zinc-900 text-slate-700 dark:text-zinc-200 hover:bg-slate-50"
              }`}
              title={isPinned ? "Unpin from 9-Dot Launcher" : "Pin to 9-Dot Launcher"}
            >
              <Star className={`h-3.5 w-3.5 ${isPinned ? "fill-amber-500 text-amber-500" : ""}`} />
              <span>{isPinned ? "Pinned" : "Pin"}</span>
            </button>

            <a
              href={activeExternalApp.liveUrl}
              target="_blank"
              rel="noopener noreferrer"
              className="inline-flex items-center gap-1.5 rounded-lg bg-[#6D28D9] hover:bg-[#5B21B6] text-white px-3 py-1.5 text-xs font-bold transition-colors"
            >
              <span>Open Full Screen</span>
              <ExternalLink className="h-3.5 w-3.5" />
            </a>
          </div>
        </div>

        <iframe
          src={activeExternalApp.liveUrl}
          title={activeExternalApp.name}
          onLoad={scrollPowerHubToTop}
          className="w-full h-[calc(100vh-185px)] min-h-[680px] border-0 bg-white"
          allow="clipboard-read; clipboard-write; microphone; camera; geolocation"
        />
      </div>
    )
  }

  return (
    <div data-testid="connectln-power-apps-hub" className="space-y-5">
      {/* 1. CONNECTLN FORGE BRAND HEADER + 12 FORGE ECOSYSTEM PILLARS + 1-CLICK 360 STUDIO & CLINIC/SOCIAL BAR */}
      <div className="bg-white dark:bg-zinc-900 rounded-2xl border border-[#E7E2DA] dark:border-zinc-800 p-5 shadow-2xs space-y-4">
        <div className="flex flex-wrap items-center justify-between gap-3">
          <div className="flex items-center gap-3.5">
            <span className="h-12 w-12 rounded-2xl bg-[#6D28D9] text-white shadow-sm flex items-center justify-center shrink-0">
              <LayoutGrid className="h-6 w-6" />
            </span>
            <div>
              <div className="flex items-center gap-2 flex-wrap">
                <h1 className="text-lg sm:text-xl font-black text-[#0B1F3A] dark:text-zinc-100 tracking-tight">
                  ConnectLn Forge
                </h1>
                <span className="rounded-full bg-violet-50 dark:bg-violet-950/60 border border-violet-200 dark:border-violet-800 px-2.5 py-0.5 text-[11px] font-extrabold text-[#6D28D9] dark:text-violet-300">
                  {POWER_APP_FOLDERS.length} Categorized Folders · {CONNECTLN_POWER_APPS.length} Apps
                </span>
              </div>
              <p className="text-xs font-semibold text-slate-500 dark:text-zinc-400">
                Build. Automate. Analyze. Innovate. — Unified 360 Studio, Noctis Clinic, Noctis Social &amp; Enterprise Forge Ecosystem.
              </p>
            </div>
          </div>

          <div className="flex items-center gap-2 w-full sm:w-auto flex-wrap">
            <div className="relative flex-1 sm:w-68">
              <Search className="h-4 w-4 text-slate-400 absolute left-3 top-1/2 -translate-y-1/2" />
              <input
                type="text"
                data-testid="power-hub-search-input"
                value={searchQuery}
                onChange={(e) => setSearchQuery(e.target.value)}
                placeholder={`Search all ${CONNECTLN_POWER_APPS.length} ConnectLn Forge apps...`}
                className="w-full rounded-xl bg-slate-100 dark:bg-zinc-800 border border-slate-200 dark:border-zinc-700 focus:bg-white focus:border-[#6D28D9] pl-9 pr-8 py-2 text-xs font-medium text-slate-900 dark:text-zinc-100 focus:outline-none"
              />
              {searchQuery && (
                <button
                  type="button"
                  onClick={() => setSearchQuery("")}
                  className="absolute right-2.5 top-1/2 -translate-y-1/2 text-slate-400 hover:text-slate-700 cursor-pointer"
                  aria-label="Clear Forge search"
                >
                  <X className="h-3.5 w-3.5" />
                </button>
              )}
            </div>
            <button
              type="button"
              onClick={() => setShowForgeEcosystemMatrix((prev) => !prev)}
              className="inline-flex items-center gap-1 rounded-xl border border-violet-200 dark:border-violet-800 bg-violet-50/80 dark:bg-violet-950/40 px-3 py-2 text-xs font-extrabold text-[#6D28D9] dark:text-violet-300 hover:bg-violet-100 cursor-pointer whitespace-nowrap"
            >
              {showForgeEcosystemMatrix ? "Hide 12 Forge Pillars" : "Show 12 Forge Pillars"}
            </button>
            <button
              type="button"
              onClick={() =>
                setOpenFolderIds((prev) =>
                  prev.length === POWER_APP_FOLDERS.length
                    ? ["folder_studio_document_cloud", "folder_360_universe_social_clinic"]
                    : POWER_APP_FOLDERS.map((f) => f.id)
                )
              }
              data-testid="power-hub-toggle-all-folders-btn"
              className="inline-flex items-center gap-1 rounded-xl border border-slate-200 dark:border-zinc-700 bg-slate-50 dark:bg-zinc-800 px-3 py-2 text-xs font-extrabold text-[#0B1F3A] dark:text-zinc-200 hover:bg-slate-100 cursor-pointer whitespace-nowrap"
            >
              {openFolderIds.length === POWER_APP_FOLDERS.length ? "Collapse Folders" : "Open All Folders"}
            </button>
            <button
              type="button"
              onClick={onReturnHome}
              className="hidden sm:inline-flex items-center gap-1 rounded-xl border border-slate-200 dark:border-zinc-700 px-3 py-2 text-xs font-semibold text-slate-600 dark:text-zinc-300 hover:bg-slate-50 cursor-pointer"
            >
              Feed
            </button>
          </div>
        </div>

        {/* SECTION 4 & 5 SPEC: WELCOME TO CONNECTLN FORGE — 6 QUICK ACTIONS + POWERED BY NOCTIS AI BUILDER */}
        {!searchQuery.trim() && (
          <div
            data-testid="welcome-connectln-forge-hero"
            className="rounded-2xl border border-violet-200/90 dark:border-violet-900/60 bg-gradient-to-br from-white via-violet-50/40 to-indigo-50/30 dark:from-zinc-900 dark:to-zinc-950 p-5 space-y-4 shadow-2xs"
          >
            <div className="flex flex-wrap items-center justify-between gap-2">
              <div>
                <div className="flex items-center gap-2 flex-wrap">
                  <h2 className="text-base sm:text-lg font-black text-[#0B1F3A] dark:text-white">
                    Welcome to ConnectLn Forge
                  </h2>
                  <span className="rounded-full bg-[#6D28D9] text-white px-2.5 py-0.5 text-[10.5px] font-extrabold">
                    Build Anything. Automate Everything.
                  </span>
                </div>
                <p className="text-xs text-slate-600 dark:text-zinc-400 mt-0.5">
                  Your intelligent business development platform — build applications, automate business processes, analyze data, and deploy AI-powered solutions.
                </p>
              </div>
            </div>

            {/* 6 Quick Action Cards from Section 4 Screenshot */}
            <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-2.5">
              {[
                {
                  id: "create_app",
                  label: "Create an app",
                  sub: "Forge Apps · Low-code & no-code builder",
                  icon: LayoutGrid,
                  action: () => {
                    const app = CONNECTLN_POWER_APPS.find((a) => a.id === "build-studio")
                    if (app) handleLaunchApp(app)
                  },
                },
                {
                  id: "automate_workflow",
                  label: "Automate a workflow",
                  sub: "Forge Automate · Ticketing, RFC & Kanban Boards",
                  icon: Workflow,
                  action: () => onOpenStudioTab("boards"),
                },
                {
                  id: "build_ai_agent",
                  label: "Build an AI agent",
                  sub: "Forge Agents · Powered by Noctis AI",
                  icon: Bot,
                  action: () => onOpenStudioTab("noctisclinic"),
                },
                {
                  id: "analyze_data",
                  label: "Analyze data",
                  sub: "Forge Analytics · Formula Sheets & BI",
                  icon: TrendingUp,
                  action: () => onOpenStudioTab("sheets"),
                },
                {
                  id: "create_website",
                  label: "Create a website",
                  sub: "Forge Pages · Rich Portals & Docs",
                  icon: Globe,
                  action: () => onOpenStudioTab("docs"),
                },
                {
                  id: "request_signatures",
                  label: "Request signatures",
                  sub: "Forge Sign · PDF Studio & Adobe-grade E-Sign",
                  icon: FileSignature,
                  action: () => onOpenStudioTab("pdfstudio"),
                },
              ].map((card) => {
                const CIcon = card.icon
                return (
                  <button
                    key={card.id}
                    type="button"
                    data-testid={`forge-welcome-action-${card.id}`}
                    onClick={card.action}
                    className="group rounded-xl border border-slate-200 dark:border-zinc-800 bg-white dark:bg-zinc-900 hover:border-[#6D28D9] hover:shadow-sm p-3.5 text-left transition-all cursor-pointer flex items-start gap-3"
                  >
                    <span className="h-9 w-9 rounded-xl bg-violet-50 dark:bg-violet-950/60 text-[#6D28D9] dark:text-violet-300 group-hover:bg-[#6D28D9] group-hover:text-white flex items-center justify-center shrink-0 transition-colors">
                      <CIcon className="h-4.5 w-4.5" />
                    </span>
                    <div>
                      <p className="text-xs sm:text-sm font-extrabold text-[#0B1F3A] dark:text-white">
                        {card.label}
                      </p>
                      <p className="text-[11px] text-slate-500 dark:text-zinc-400 mt-0.5">
                        {card.sub}
                      </p>
                    </div>
                  </button>
                )
              })}
            </div>

            {/* Powered by Noctis AI Natural Language Prompt Box from Section 4 Screenshot */}
            <div className="rounded-xl border border-violet-200 dark:border-violet-800 bg-white dark:bg-zinc-900 p-3.5 space-y-2.5">
              <div className="flex items-center justify-between gap-2 flex-wrap">
                <div>
                  <p className="text-xs font-black text-[#6D28D9] dark:text-violet-300 flex items-center gap-1.5">
                    <span>✨ Powered by Noctis AI</span>
                  </p>
                  <p className="text-[11px] text-slate-500 dark:text-zinc-400">
                    Describe what you want to build using natural language.
                  </p>
                </div>
                <div className="flex items-center gap-1.5 flex-wrap">
                  {[
                    {
                      label: "Incident Ticket & Change Request Board",
                      prompt: "Build an IT incident ticketing and CAB change request resolution workflow",
                      target: "boards" as const,
                    },
                    {
                      label: "Employee Onboarding App",
                      prompt: "Build an employee onboarding application with e-signature offer letter",
                      target: "pdfstudio" as const,
                    },
                  ].map((preset) => (
                    <button
                      key={preset.label}
                      type="button"
                      onClick={() => {
                        setNoctisForgePrompt(preset.prompt)
                        setNoctisGeneratedBanner(
                          `✨ Noctis AI provisioned "${preset.prompt}" — launching workspace...`
                        )
                        setTimeout(() => onOpenStudioTab(preset.target), 450)
                      }}
                      className="rounded-full bg-violet-50 hover:bg-violet-100 border border-violet-200 px-2.5 py-0.5 text-[10.5px] font-bold text-[#6D28D9] cursor-pointer"
                    >
                      + {preset.label}
                    </button>
                  ))}
                </div>
              </div>

              <div className="flex flex-col sm:flex-row items-stretch sm:items-center gap-2">
                <input
                  type="text"
                  data-testid="forge-noctis-nl-input"
                  value={noctisForgePrompt}
                  onChange={(e) => setNoctisForgePrompt(e.target.value)}
                  placeholder="Build an employee onboarding application..."
                  className="flex-1 rounded-xl border border-slate-200 dark:border-zinc-700 bg-slate-50/70 dark:bg-zinc-800 px-3.5 py-2 text-xs font-medium text-[#0B1F3A] dark:text-white outline-none focus:border-[#6D28D9] focus:bg-white"
                />
                <button
                  type="button"
                  data-testid="forge-noctis-nl-submit-btn"
                  onClick={() => {
                    const q = (noctisForgePrompt || "Build an employee onboarding application").toLowerCase()
                    if (/ticket|change|rfc|incident|workflow|board|kanban/.test(q)) {
                      onOpenStudioTab("boards")
                    } else if (/sign|offer|pdf|contract/.test(q)) {
                      onOpenStudioTab("pdfstudio")
                    } else if (/sheet|data|analytics|bi/.test(q)) {
                      onOpenStudioTab("sheets")
                    } else if (/form|survey|intake/.test(q)) {
                      onOpenStudioTab("forms")
                    } else {
                      onOpenStudioTab("boards")
                    }
                  }}
                  className="rounded-xl bg-[#6D28D9] hover:bg-[#5B21B6] text-white px-4 py-2 text-xs font-extrabold cursor-pointer whitespace-nowrap"
                >
                  ✨ Build with Noctis AI →
                </button>
              </div>
              {noctisGeneratedBanner && (
                <p className="text-xs font-bold text-emerald-700">{noctisGeneratedBanner}</p>
              )}
            </div>
          </div>
        )}

        {/* CONNECTLN FORGE 12-PILLAR ARCHITECTURE MATRIX (Matches Uploaded ConnectLn Forge Design!) */}
        {showForgeEcosystemMatrix && !searchQuery.trim() && (
          <div
            data-testid="connectln-forge-12-pillars-matrix"
            className="rounded-2xl border border-violet-200/80 dark:border-violet-900/60 bg-gradient-to-br from-violet-50/60 via-white to-slate-50/60 dark:from-violet-950/30 dark:to-zinc-900 p-4 space-y-3"
          >
            <div className="flex flex-wrap items-center justify-between gap-2">
              <div className="flex items-center gap-2">
                <span className="text-[11px] font-black uppercase tracking-wider text-[#6D28D9] dark:text-violet-400">
                  ⚡ ConnectLn Forge Platform Pillars (12 Core Capabilities)
                </span>
                <span className="text-[11px] text-slate-500 dark:text-zinc-400">
                  Click any Forge capability to launch its active workspace:
                </span>
              </div>
            </div>
            <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-2.5">
              {CONNECTLN_FORGE_CORE_PILLARS.map((pillar) => {
                const PIcon = pillar.icon
                return (
                  <button
                    key={pillar.id}
                    type="button"
                    data-testid={`forge-pillar-${pillar.id}`}
                    onClick={() => handleClickForgePillar(pillar)}
                    className="group rounded-xl border border-slate-200/90 dark:border-zinc-800 bg-white dark:bg-zinc-900 hover:border-[#6D28D9] hover:shadow-sm p-3 text-left transition-all cursor-pointer flex items-start gap-2.5"
                  >
                    <span className="h-8 w-8 rounded-lg bg-violet-50 dark:bg-violet-950/60 text-[#6D28D9] dark:text-violet-300 flex items-center justify-center shrink-0 mt-0.5 group-hover:bg-[#6D28D9] group-hover:text-white transition-colors">
                      <PIcon className="h-4 w-4" />
                    </span>
                    <div className="min-w-0">
                      <p className="text-xs font-extrabold text-[#0B1F3A] dark:text-zinc-100">
                        {pillar.name}
                      </p>
                      <p className="text-[11px] text-slate-500 dark:text-zinc-400 leading-snug mt-0.5">
                        {pillar.description}
                      </p>
                    </div>
                  </button>
                )
              })}
            </div>
          </div>
        )}

        {/* 1-Click ConnectLn 360 Studio + Noctis Clinic & Noctis Social Quick Bar inside ConnectLn Forge */}
        <div
          data-testid="power-hub-studio-quick-bar"
          className="rounded-xl border border-blue-200/80 dark:border-blue-900/60 bg-gradient-to-r from-blue-50/80 via-indigo-50/50 to-fuchsia-50/40 dark:from-blue-950/40 dark:to-zinc-900 p-3 space-y-2"
        >
          <div className="flex flex-wrap items-center justify-between gap-2">
            <div className="flex items-center gap-2">
              <span className="text-[11px] font-black uppercase tracking-wider text-[#0B5CAD] dark:text-sky-400">
                📁 360 Studio + Noctis Clinic &amp; Social (Unified in ConnectLn Forge)
              </span>
              <span className="text-[11px] text-slate-500 dark:text-zinc-400">
                1-click access to PDF, Docs, Sheets, Slides, Sign, Invoice, Boards, Forms, Noctis Clinic &amp; Noctis Social:
              </span>
            </div>
          </div>
          <div className="grid grid-cols-2 sm:grid-cols-5 lg:grid-cols-10 gap-2">
            {studioAndUniverseApps.map((sApp) => {
              const Icon = ICON_MAP[sApp.iconKey] || FileText
              const isUniverse = sApp.id === "noctisclinic" || sApp.id === "noctissocial"
              return (
                <button
                  key={`quick_studio_${sApp.id}`}
                  type="button"
                  data-testid={`power-studio-quick-${sApp.id}`}
                  onClick={() => handleLaunchApp(sApp)}
                  className="flex items-center gap-2 rounded-xl border border-slate-200/90 dark:border-zinc-700 bg-white dark:bg-zinc-900 hover:border-[#6D28D9] hover:shadow-xs px-2.5 py-2 text-left transition-all cursor-pointer"
                >
                  <span
                    className={`h-7 w-7 rounded-lg flex items-center justify-center text-white shrink-0 ${sApp.solidBgClass}`}
                  >
                    <Icon className="h-3.5 w-3.5" />
                  </span>
                  <div className="min-w-0">
                    <p className="text-xs font-extrabold text-[#0B1F3A] dark:text-zinc-100 truncate">
                      {sApp.name.replace("ConnectLn ", "")}
                    </p>
                    <p className="text-[9.5px] text-slate-500 truncate">
                      {isUniverse ? "360 Universe" : "360 Studio"}
                    </p>
                  </div>
                </button>
              )
            })}
          </div>
        </div>

        {/* Folder Category Filter Pills */}
        <div className="flex items-center gap-1.5 overflow-x-auto no-scrollbar pb-0.5">
          {POWER_APP_CATEGORIES.map((cat) => {
            const active = activeCategory === cat
            const count =
              cat === "All"
                ? CONNECTLN_POWER_APPS.length
                : CONNECTLN_POWER_APPS.filter((a) => a.category === cat).length
            return (
              <button
                key={cat}
                type="button"
                onClick={() => {
                  setActiveCategory(cat)
                  if (cat !== "All") {
                    const matchedFolder = POWER_APP_FOLDERS.find((f) => f.category === cat)
                    if (matchedFolder && !openFolderIds.includes(matchedFolder.id)) {
                      setOpenFolderIds((prev) => [matchedFolder.id, ...prev])
                    }
                  }
                }}
                className={`px-3 py-1.5 rounded-full text-xs font-semibold whitespace-nowrap border transition-colors cursor-pointer shrink-0 ${
                  active
                    ? "bg-[#6D28D9] border-[#6D28D9] text-white"
                    : "bg-slate-50 dark:bg-zinc-800 border-slate-200 dark:border-zinc-700 text-slate-700 dark:text-zinc-300 hover:bg-slate-100"
                }`}
              >
                {cat} ({count})
              </button>
            )
          })}
        </div>
      </div>

      {/* Categorized Area Folders (Click any Folder / Group to Open or Collapse its Apps) */}
      <div className="space-y-4">
        {visibleFolders.map((folder) => {
          const folderApps = filteredApps.filter((a) => a.folderId === folder.id)
          if (searchQuery.trim() && folderApps.length === 0) return null
          const isOpen =
            Boolean(searchQuery.trim()) ||
            activeCategory === folder.category ||
            openFolderIds.includes(folder.id)

          return (
            <div
              key={folder.id}
              data-testid={`power-folder-${folder.id}`}
              className={`bg-white dark:bg-zinc-900 rounded-2xl border-2 transition-all overflow-hidden shadow-2xs ${folder.folderBorderClass}`}
            >
              {/* Clickable Folder Header */}
              <button
                type="button"
                data-testid={`power-folder-toggle-${folder.id}`}
                onClick={() => toggleFolder(folder.id)}
                className={`w-full text-left px-5 py-4 bg-gradient-to-r ${folder.folderHeaderBgClass} flex flex-wrap items-center justify-between gap-3 cursor-pointer transition-colors`}
              >
                <div className="flex items-start sm:items-center gap-3.5 min-w-0 flex-1">
                  <span className="h-11 w-11 rounded-2xl bg-white dark:bg-zinc-800 border border-slate-200 dark:border-zinc-700 shadow-2xs flex items-center justify-center text-xl shrink-0">
                    {isOpen ? (
                      <FolderOpen className="h-5 w-5 text-[#6D28D9]" />
                    ) : (
                      <Folder className="h-5 w-5 text-slate-600" />
                    )}
                  </span>
                  <div className="min-w-0 flex-1">
                    <div className="flex items-center gap-2 flex-wrap">
                      <span className="text-base">{folder.emoji}</span>
                      <h2 className="text-sm sm:text-base font-black text-[#0B1F3A] dark:text-zinc-100">
                        {folder.title}
                      </h2>
                      <span
                        className={`rounded-full border px-2.5 py-0.5 text-[10.5px] font-extrabold ${folder.accentBadgeClass}`}
                      >
                        {folderApps.length} {folderApps.length === 1 ? "App" : "Apps"}
                      </span>
                    </div>
                    <p className="text-xs text-slate-600 dark:text-zinc-400 mt-0.5 line-clamp-2">
                      {folder.subtitle}
                    </p>
                  </div>
                </div>

                {/* Folder App Mini-Pills Preview + Open/Close Chevron */}
                <div className="flex items-center gap-2 shrink-0">
                  <div className="hidden md:flex items-center -space-x-1.5">
                    {folderApps.slice(0, 6).map((app) => (
                      <span
                        key={`preview_${folder.id}_${app.id}`}
                        title={app.name}
                        className={`h-7 w-7 rounded-full border-2 border-white dark:border-zinc-900 flex items-center justify-center text-xs text-white shadow-2xs ${app.solidBgClass}`}
                      >
                        {app.emoji}
                      </span>
                    ))}
                  </div>
                  <span className="inline-flex items-center gap-1 rounded-xl bg-white dark:bg-zinc-800 border border-slate-200 dark:border-zinc-700 px-3 py-1.5 text-xs font-extrabold text-[#0B1F3A] dark:text-zinc-200 shadow-2xs">
                    <span>{isOpen ? "Open" : "Click to Open Folder"}</span>
                    {isOpen ? (
                      <ChevronDown className="h-4 w-4 text-[#6D28D9]" />
                    ) : (
                      <ChevronRight className="h-4 w-4 text-slate-500" />
                    )}
                  </span>
                </div>
              </button>

              {/* Expanded Folder App Grid */}
              {isOpen && (
                <div
                  data-testid={`power-folder-content-${folder.id}`}
                  className="p-4 sm:p-5 border-t border-slate-100 dark:border-zinc-800 bg-white dark:bg-zinc-900"
                >
                  <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 xl:grid-cols-4 gap-3.5">
                    {folderApps.map((app) => {
                      const Icon = ICON_MAP[app.iconKey] || LayoutGrid
                      const isPinned = pinnedIds.includes(app.id)
                      return (
                        <div
                          key={app.id}
                          data-testid={`power-app-card-${app.id}`}
                          className="group bg-[#FAF7F2]/60 dark:bg-zinc-950/50 rounded-2xl border border-[#E7E2DA] dark:border-zinc-800 hover:border-[#6D28D9] hover:bg-white dark:hover:bg-zinc-900 p-4 flex flex-col justify-between gap-3.5 shadow-2xs hover:shadow-md transition-all"
                        >
                          <div className="space-y-2.5">
                            <div className="flex items-start justify-between gap-2">
                              <div className="flex items-center gap-2.5 min-w-0">
                                <span
                                  className={`h-10 w-10 rounded-xl border flex items-center justify-center shrink-0 ${app.tintClass}`}
                                >
                                  <Icon className="h-5 w-5" />
                                </span>
                                <div className="min-w-0">
                                  <h3 className="text-sm font-extrabold text-[#0B1F3A] dark:text-zinc-100 truncate">
                                    {app.name}
                                  </h3>
                                  <p className="text-[10.5px] font-semibold text-slate-500 truncate">
                                    {folder.shortTitle}
                                  </p>
                                </div>
                              </div>

                              <button
                                type="button"
                                onClick={() => togglePin(app.id)}
                                title={isPinned ? "Unpin app" : "Pin to shortcuts"}
                                className="h-7 w-7 rounded-lg hover:bg-slate-100 dark:hover:bg-zinc-800 flex items-center justify-center text-slate-400 cursor-pointer shrink-0"
                              >
                                <Star
                                  className={`h-3.5 w-3.5 ${
                                    isPinned
                                      ? "fill-amber-500 text-amber-500"
                                      : "hover:text-slate-600"
                                  }`}
                                />
                              </button>
                            </div>

                            <p className="text-xs text-slate-600 dark:text-zinc-400 leading-relaxed line-clamp-2">
                              {app.tagline}
                            </p>
                          </div>

                          <div className="flex items-center justify-between gap-2 pt-2 border-t border-slate-200/70 dark:border-zinc-800">
                            <button
                              type="button"
                              onClick={() => handleLaunchApp(app)}
                              className="flex-1 rounded-xl bg-[#0B1F3A] hover:bg-[#6D28D9] text-white py-1.5 px-3 text-xs font-bold transition-colors cursor-pointer"
                            >
                              {app.kind === "studio" ? "Open in ConnectLn Forge" : "Launch Forge App"}
                            </button>
                            {app.liveUrl && (
                              <a
                                href={app.liveUrl}
                                target="_blank"
                                rel="noopener noreferrer"
                                title={`Open ${app.name} in new tab`}
                                className="h-8 w-8 rounded-xl border border-slate-200 dark:border-zinc-700 hover:bg-slate-100 dark:hover:bg-zinc-800 flex items-center justify-center text-slate-500 hover:text-slate-800 shrink-0"
                              >
                                <ExternalLink className="h-3.5 w-3.5" />
                              </a>
                            )}
                          </div>
                        </div>
                      )
                    })}
                  </div>
                </div>
              )}
            </div>
          )
        })}
      </div>
    </div>
  )
}
