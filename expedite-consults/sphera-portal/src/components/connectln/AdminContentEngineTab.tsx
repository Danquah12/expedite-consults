"use client"

import React, { useCallback, useEffect, useState } from "react"
import {
  ArrowDown,
  CheckCircle2,
  Database,
  ExternalLink,
  Filter,
  Globe,
  Layers,
  RefreshCw,
  Send,
  ShieldCheck,
  Sparkles,
} from "lucide-react"
import {
  CATEGORY_BY_ID,
  CONNECTLN_CONTENT_CATEGORIES,
} from "@/lib/connectln-content-taxonomy"
import type { Post } from "@/lib/connectln-data"

interface PipelineStage {
  id: string
  stage: string
  detail: string
  status: "ACTIVE" | "VERIFIED" | "FALLBACK"
  itemsProcessed: number
  latencyMs: number
}

interface ValidatedItem {
  id: string
  title: string
  summary: string
  url?: string
  format: "article" | "video" | "job" | "discussion"
  sourceType: "authorized_rss" | "public_api" | "original_creator" | "ai_educational"
  sourceName: string
  categoryIds: string[]
  validation: {
    copyrightAuthorized: boolean
    accuracyChecked: boolean
    dedupPassed: boolean
    safetyPassed: boolean
    dedupHash: string
  }
  publishedAt: string
}

export const CONTENT_ENGINE_FEED_STORAGE_KEY = "connectln_content_engine_posts_v1"

interface AdminContentEngineTabProps {
  onShowNotice?: (msg: string) => void
  onNavigateTab?: (tab: string) => void
}

export function AdminContentEngineTab({
  onShowNotice,
  onNavigateTab,
}: AdminContentEngineTabProps) {
  const [loading, setLoading] = useState(false)
  const [stages, setStages] = useState<PipelineStage[]>([])
  const [items, setItems] = useState<ValidatedItem[]>([])
  const [liveExternalCount, setLiveExternalCount] = useState(0)
  const [rejectedDuplicates, setRejectedDuplicates] = useState(0)
  const [rejectedSafety, setRejectedSafety] = useState(0)
  const [sourceFilter, setSourceFilter] = useState<string>("all")
  const [lastSyncedAt, setLastSyncedAt] = useState<string>("")
  const [publishedCount, setPublishedCount] = useState<number>(0)

  const runPipeline = useCallback(
    async (manual = false) => {
      setLoading(true)
      try {
        const res = await fetch("/api/connectin/content-engine", { cache: "no-store" })
        if (!res.ok) throw new Error("Pipeline fetch failed")
        const data = await res.json()
        setStages(Array.isArray(data.pipelineStages) ? data.pipelineStages : [])
        setItems(Array.isArray(data.items) ? data.items : [])
        setLiveExternalCount(Number(data.activeLiveExternalCount || 0))
        setRejectedDuplicates(Number(data.rejectedDuplicates || 0))
        setRejectedSafety(Number(data.rejectedSafety || 0))
        setLastSyncedAt(
          new Date().toLocaleTimeString("en-US", {
            hour: "numeric",
            minute: "2-digit",
            second: "2-digit",
          })
        )
        if (manual && onShowNotice) {
          onShowNotice(
            `✓ Content Engine validated ${data.validatedCount || 0} items across ${
              data.taxonomyTotal || 59
            } categories (${data.activeLiveExternalCount || 0} live external API/RSS).`
          )
        }
      } catch {
        if (manual && onShowNotice) {
          onShowNotice("Content Engine sync hit a transient network issue — cached baseline active.")
        }
      } finally {
        setLoading(false)
      }
    },
    [onShowNotice]
  )

  useEffect(() => {
    runPipeline(false)
  }, [runPipeline])

  const handlePublishToHomeFeed = () => {
    if (items.length === 0) return
    const converted: Post[] = items.map((item) => ({
      id: `ce_feed_${item.id}`,
      author: {
        id: `ce_src_${item.sourceType}`,
        name: item.sourceName,
        headline:
          item.sourceType === "ai_educational"
            ? "Noctis AI Content Engine · Labeled Educational Brief"
            : item.sourceType === "authorized_rss"
            ? "Authorized RSS Publication · Validated by ConnectLn"
            : item.sourceType === "public_api"
            ? "Public API Open-Data Feed · Validated by ConnectLn"
            : "ConnectLn Original Creator",
        avatar: "/brand/connectln-icon-256.png",
        connectionDegree: "Following",
        isFollowing: true,
      },
      timestamp: "Just now",
      visibility: "Public",
      feedCategory:
        item.format === "article" ? "research" : "for_you",
      feedSubCategory:
        CATEGORY_BY_ID[item.categoryIds[0]]?.label || "Industry Trends",
      contentCategoryIds: item.categoryIds,
      contentProvenance: item.sourceType,
      sourceLabel: item.sourceName,
      content: `${item.title}\n\n${item.summary}${item.url ? `\n\nSource: ${item.url}` : ""}`,
      hashtags: item.categoryIds
        .slice(0, 4)
        .map((cid) => CATEGORY_BY_ID[cid]?.hashtags?.[0] || `#${cid.replace(/-/g, "")}`),
      stats: {
        likesCount: 22,
        commentsCount: 0,
        repostsCount: 1,
        reactionsBreakdown: { like: 12, celebrate: 2, support: 1, love: 1, insightful: 6, funny: 0 },
      },
      comments: [],
    }))

    try {
      localStorage.setItem(CONTENT_ENGINE_FEED_STORAGE_KEY, JSON.stringify(converted))
      window.dispatchEvent(new Event("connectln:content-engine-synced"))
      setPublishedCount(converted.length)
      onShowNotice?.(
        `✓ Published ${converted.length} validated items to the ConnectLn Home Feed with transparent provenance labels.`
      )
    } catch {}
  }

  const visibleItems = items.filter(
    (it) => sourceFilter === "all" || it.sourceType === sourceFilter
  )

  const sourceBadge = (st: ValidatedItem["sourceType"]) => {
    if (st === "ai_educational")
      return {
        label: "AI-Generated Educational",
        cls: "bg-violet-50 text-violet-700 border-violet-200 dark:bg-violet-950/40 dark:text-violet-300 dark:border-violet-800",
      }
    if (st === "public_api")
      return {
        label: "Public API",
        cls: "bg-sky-50 text-[#0A66C2] border-sky-200 dark:bg-sky-950/40 dark:text-sky-300 dark:border-sky-800",
      }
    if (st === "authorized_rss")
      return {
        label: "Authorized RSS",
        cls: "bg-emerald-50 text-emerald-700 border-emerald-200 dark:bg-emerald-950/40 dark:text-emerald-300 dark:border-emerald-800",
      }
    return {
      label: "Original Creator",
      cls: "bg-amber-50 text-amber-800 border-amber-200 dark:bg-amber-950/40 dark:text-amber-300 dark:border-amber-800",
    }
  }

  return (
    <div data-testid="admin-content-engine-tab" className="space-y-5">
      {/* Header Card */}
      <div className="rounded-2xl border border-zinc-200 dark:border-zinc-800 bg-white dark:bg-zinc-900 p-5 shadow-xs space-y-4">
        <div className="flex flex-wrap items-start justify-between gap-3">
          <div>
            <div className="flex items-center gap-2 flex-wrap">
              <span className="inline-flex items-center gap-1 rounded-full bg-blue-50 dark:bg-blue-950/50 border border-blue-200 dark:border-blue-800 px-2.5 py-0.5 text-[11px] font-bold text-[#0A66C2] dark:text-sky-300">
                <Sparkles className="h-3 w-3" />
                Automated Content Sourcing Engine
              </span>
              <span className="rounded-full bg-emerald-50 dark:bg-emerald-950/40 border border-emerald-200 dark:border-emerald-800 px-2.5 py-0.5 text-[11px] font-semibold text-emerald-700 dark:text-emerald-300">
                {CONNECTLN_CONTENT_CATEGORIES.length} Official Categories Active
              </span>
              {lastSyncedAt && (
                <span className="text-[11px] text-zinc-500">Last run: {lastSyncedAt}</span>
              )}
            </div>
            <h2 className="text-xl font-bold text-zinc-900 dark:text-zinc-100 mt-1.5">
              Ingestion → Noctis AI Classification → Validation → Personalization
            </h2>
            <p className="text-xs text-zinc-600 dark:text-zinc-400 mt-1 max-w-2xl">
              Collects authorized RSS feeds, public APIs (USAJOBS, SAM.gov, CISA, arXiv, Dev.to), original creator posts, and transparently labeled AI-generated educational briefs without scraping unauthorized third-party user posts.
            </p>
          </div>

          <div className="flex items-center gap-2 flex-wrap">
            <button
              type="button"
              disabled={loading}
              onClick={() => runPipeline(true)}
              className="inline-flex items-center gap-1.5 rounded-xl border border-zinc-200 dark:border-zinc-700 bg-zinc-50 dark:bg-zinc-800 hover:bg-zinc-100 px-3.5 py-2 text-xs font-bold text-zinc-800 dark:text-zinc-200 cursor-pointer disabled:opacity-50"
            >
              <RefreshCw className={`h-3.5 w-3.5 ${loading ? "animate-spin" : ""}`} />
              <span>Run Ingestion Pipeline</span>
            </button>
            <button
              type="button"
              onClick={handlePublishToHomeFeed}
              className="inline-flex items-center gap-1.5 rounded-xl bg-[#0A66C2] hover:bg-[#004182] px-4 py-2 text-xs font-bold text-white shadow-xs cursor-pointer"
            >
              <Send className="h-3.5 w-3.5" />
              <span>
                {publishedCount > 0 ? `Synced (${publishedCount}) to Feed` : "Push Validated Items to Feed"}
              </span>
            </button>
            {onNavigateTab && (
              <button
                type="button"
                onClick={() => onNavigateTab("home")}
                className="inline-flex items-center gap-1 rounded-xl border border-zinc-200 dark:border-zinc-700 px-3 py-2 text-xs font-semibold text-zinc-700 dark:text-zinc-300 hover:bg-zinc-100 cursor-pointer"
              >
                <span>View Feed</span>
                <ExternalLink className="h-3 w-3" />
              </button>
            )}
          </div>
        </div>

        {/* Visual 5-Stage Pipeline Architecture Flow */}
        <div className="rounded-xl border border-zinc-200/80 dark:border-zinc-800 bg-zinc-50/70 dark:bg-zinc-950/60 p-4 space-y-2.5">
          <div className="grid grid-cols-3 gap-2">
            {[
              { label: "RSS feeds", sub: "arXiv · Authorized Industry Feeds", icon: Globe },
              { label: "Public APIs", sub: "USAJOBS · SAM.gov · CISA · Dev.to", icon: Database },
              { label: "User content", sub: "Original Creators & AI Briefs", icon: Layers },
            ].map((src) => {
              const Icon = src.icon
              return (
                <div
                  key={src.label}
                  className="rounded-xl border border-slate-200 dark:border-zinc-700 bg-white dark:bg-zinc-900 px-3 py-2.5 text-center"
                >
                  <div className="inline-flex items-center gap-1.5 text-xs font-bold text-zinc-900 dark:text-zinc-100">
                    <Icon className="h-3.5 w-3.5 text-[#0A66C2]" />
                    <span>{src.label}</span>
                  </div>
                  <p className="text-[10px] text-zinc-500 mt-0.5 truncate">{src.sub}</p>
                </div>
              )
            })}
          </div>

          <div className="flex justify-center">
            <ArrowDown className="h-4 w-4 text-zinc-400" />
          </div>

          <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-4 gap-2.5">
            {stages.map((st) => (
              <div
                key={st.id}
                className="rounded-xl border border-zinc-200 dark:border-zinc-800 bg-white dark:bg-zinc-900 p-3 space-y-1"
              >
                <div className="flex items-center justify-between gap-1">
                  <span className="text-xs font-bold text-zinc-900 dark:text-zinc-100">
                    {st.stage}
                  </span>
                  <span className="rounded-full bg-emerald-50 dark:bg-emerald-950/50 px-1.5 py-0.5 text-[9.5px] font-bold text-emerald-700 dark:text-emerald-300">
                    {st.status}
                  </span>
                </div>
                <p className="text-[11px] text-zinc-500 dark:text-zinc-400 leading-snug">
                  {st.detail}
                </p>
                <div className="pt-1 flex items-center justify-between text-[10px] font-mono text-zinc-400">
                  <span>{st.itemsProcessed} items</span>
                  <span>{st.latencyMs}ms</span>
                </div>
              </div>
            ))}
          </div>

          <div className="rounded-xl border border-emerald-300/70 dark:border-emerald-800/60 bg-emerald-50/70 dark:bg-emerald-950/25 px-4 py-2.5 flex flex-wrap items-center justify-between gap-2">
            <div className="flex items-center gap-2 text-xs font-bold text-emerald-900 dark:text-emerald-200">
              <ShieldCheck className="h-4 w-4 text-emerald-600" />
              <span>ConnectLn Professional Feed · Articles · Videos · Jobs · Discussions</span>
            </div>
            <div className="flex items-center gap-3 text-[11px] font-semibold text-emerald-800 dark:text-emerald-300">
              <span>Live External: {liveExternalCount}</span>
              <span>Dupes Blocked: {rejectedDuplicates}</span>
              <span>Safety Filtered: {rejectedSafety}</span>
            </div>
          </div>
        </div>
      </div>

      {/* Validated Content Queue Table */}
      <div className="rounded-2xl border border-zinc-200 dark:border-zinc-800 bg-white dark:bg-zinc-900 p-5 shadow-xs space-y-3">
        <div className="flex flex-wrap items-center justify-between gap-2">
          <h3 className="text-sm font-bold text-zinc-900 dark:text-zinc-100 flex items-center gap-1.5">
            <Filter className="h-4 w-4 text-[#0A66C2]" />
            <span>Validated Sourcing Queue ({visibleItems.length})</span>
          </h3>
          <div className="flex items-center gap-1.5 flex-wrap">
            {(
              [
                { id: "all", label: "All Sources" },
                { id: "public_api", label: "Public APIs" },
                { id: "authorized_rss", label: "Authorized RSS" },
                { id: "ai_educational", label: "AI Educational" },
                { id: "original_creator", label: "Original Creator" },
              ] as const
            ).map((f) => (
              <button
                key={f.id}
                type="button"
                onClick={() => setSourceFilter(f.id)}
                className={`rounded-full px-2.5 py-1 text-[11px] font-semibold cursor-pointer ${
                  sourceFilter === f.id
                    ? "bg-zinc-900 text-white dark:bg-zinc-100 dark:text-zinc-900"
                    : "bg-zinc-100 dark:bg-zinc-800 text-zinc-600 dark:text-zinc-300"
                }`}
              >
                {f.label}
              </button>
            ))}
          </div>
        </div>

        <div className="divide-y divide-zinc-100 dark:divide-zinc-800">
          {visibleItems.map((it) => {
            const badge = sourceBadge(it.sourceType)
            return (
              <div key={it.id} className="py-3 flex flex-col sm:flex-row sm:items-start justify-between gap-3">
                <div className="space-y-1 min-w-0">
                  <div className="flex items-center gap-2 flex-wrap">
                    <span className={`rounded-full border px-2 py-0.5 text-[10px] font-bold ${badge.cls}`}>
                      {badge.label}
                    </span>
                    <span className="text-[11px] font-semibold text-zinc-500">
                      {it.sourceName}
                    </span>
                    <span className="text-[10px] font-mono text-zinc-400">
                      #{it.validation.dedupHash}
                    </span>
                  </div>
                  <p className="text-xs font-bold text-zinc-900 dark:text-zinc-100">{it.title}</p>
                  <p className="text-[11.5px] text-zinc-600 dark:text-zinc-400 line-clamp-2">
                    {it.summary}
                  </p>
                  <div className="flex flex-wrap gap-1 pt-0.5">
                    {it.categoryIds.map((cid) => (
                      <span
                        key={cid}
                        className="rounded-md bg-zinc-100 dark:bg-zinc-800 px-2 py-0.5 text-[10px] font-medium text-zinc-700 dark:text-zinc-300"
                      >
                        {CATEGORY_BY_ID[cid]?.label || cid}
                      </span>
                    ))}
                  </div>
                </div>

                <div className="flex items-center gap-1.5 shrink-0 text-[10px] font-semibold text-emerald-700 dark:text-emerald-400">
                  <CheckCircle2 className="h-3.5 w-3.5" />
                  <span>Validated</span>
                </div>
              </div>
            )
          })}
        </div>
      </div>
    </div>
  )
}
