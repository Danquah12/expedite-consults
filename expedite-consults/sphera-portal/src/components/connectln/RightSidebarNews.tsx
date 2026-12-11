"use client"

import React, { useState, useEffect } from "react"
import {
  Info,
  ChevronDown,
  ChevronUp,
  Plus,
  Check,
  UserPlus,
  ExternalLink,
  Shield,
  ArrowUpRight,
  Sparkles,
  ShoppingBag,
  Calendar,
  Briefcase,
  ShieldCheck,
  Newspaper,
  Share2
} from "lucide-react"
import { NewsItem, SuggestedConnection, UserProfile } from "@/lib/connectln-data"
import {
  loadUserFollowBundle,
  syncUserFollowBundleFromCloud,
  getFollowRelationshipState,
  followMember,
  unfollowMember,
  normalizeFollowKey
} from "@/lib/connectin-follow"
import { useLanguage } from "@/context/LanguageContext"
import { SUPPORTED_LANGUAGES } from "@/lib/translations"
import {
  parseNoctisLanguageCommand,
  dispatchNoctisLanguageCommand
} from "./NoctisVideoInterpreterPopup"
import { CveIntelStreamBanner } from "./CveIntelStreamModal"
import {
  getRecommendedEnginesForEnclave,
  NOCTIS_FRONTIER_WEB_URL,
  type NoctisLiveTelemetryItem,
} from "@/lib/noctis-frontiers-bridge"
import { NOCTIS_FRONTIERS_VIDEOS } from "@/lib/noctis-frontiers-videos"
import type { HomeDisplayConfig } from "@/lib/connectln-home-display-config"

interface RightSidebarNewsProps {
  news: NewsItem[]
  suggestedPeople: SuggestedConnection[]
  onToggleConnect: (personId: string) => void
  onToggleFollow?: (person: SuggestedConnection) => void
  currentUser?: UserProfile
  onNewsClick?: (headline: string) => void
  onNavigateTab?: (tab: string) => void
  onOpenNetworkSubTab?: (subTab: 'followers' | 'following' | 'connections') => void
  onOpenAIAssistant?: (initialQuery?: string) => void
  onOpenNoctisFrontiers?: (opts?: {
    tab?: 'all' | 'cyber' | 'crypto' | 'epistemic' | 'governance' | 'frontiers' | 'telemetry' | 'videos'
    engineId?: string
  }) => void
  onSelectMember?: (member: any) => void
  homeDisplayConfig?: HomeDisplayConfig
}

export function RightSidebarNews({
  news,
  suggestedPeople,
  onToggleConnect,
  onToggleFollow,
  currentUser,
  onNewsClick,
  onNavigateTab,
  onOpenNetworkSubTab,
  onOpenAIAssistant,
  onOpenNoctisFrontiers,
  onSelectMember,
  homeDisplayConfig
}: RightSidebarNewsProps) {
  const [showAllNews, setShowAllNews] = useState(false)
  const [sidebarQuery, setSidebarQuery] = useState("")
  const [noctisAudioToast, setNoctisAudioToast] = useState<string | null>(null)
  const [followTick, setFollowTick] = useState(0)
  const [followFeedback, setFollowFeedback] = useState<string | null>(null)
  const [topFrontierDispatch, setTopFrontierDispatch] = useState<NoctisLiveTelemetryItem | null>(null)
  const { t, setLanguage } = useLanguage()
  const displayedNews = showAllNews ? news : news.slice(0, 3)

  useEffect(() => {
    let cancelled = false
    const q = currentUser?.professionEnclave
      ? `?enclave=${encodeURIComponent(currentUser.professionEnclave)}`
      : ""
    fetch(`/api/connectin/noctis-frontiers${q}`, { cache: "no-store" })
      .then((r) => (r.ok ? r.json() : null))
      .then((data) => {
        if (cancelled || !data?.ok || !Array.isArray(data.liveTelemetry) || data.liveTelemetry.length === 0) return
        setTopFrontierDispatch(data.liveTelemetry[0])
      })
      .catch(() => {})
    return () => {
      cancelled = true
    }
  }, [currentUser?.professionEnclave])

  const recommendedFrontierEngines = React.useMemo(
    () => getRecommendedEnginesForEnclave(currentUser?.professionEnclave),
    [currentUser?.professionEnclave]
  )

  const handleSidebarAskNoctis = (rawText: string) => {
    const trimmed = rawText.trim()
    if (!trimmed) {
      if (onOpenAIAssistant) onOpenAIAssistant()
      return
    }
    const isVideoAudioRequest =
      /\b(play|video|interpret|translate|speak|listen|hear|audio|voice|dub|sound|en\s+|in\s+|po\s+|auf\s+|bằng\s+|用)\b/i.test(
        trimmed
      )
    const matchedLang = isVideoAudioRequest ? parseNoctisLanguageCommand(trimmed) : null
    if (matchedLang) {
      dispatchNoctisLanguageCommand(matchedLang)
      setLanguage(matchedLang)
      const langMeta = SUPPORTED_LANGUAGES.find(l => l.code === matchedLang)
      setNoctisAudioToast(
        `🎙️ Noctis translating & playing video audio in ${langMeta ? `${langMeta.flag} ${langMeta.localName} (${langMeta.name})` : matchedLang.toUpperCase()}`
      )
      setSidebarQuery("")
      setTimeout(() => setNoctisAudioToast(null), 5000)
      return
    }
    if (onOpenAIAssistant) {
      onOpenAIAssistant(trimmed)
      setSidebarQuery("")
    }
  }

  useEffect(() => {
    if (typeof window === "undefined") return
    const handleRefresh = () => setFollowTick(v => v + 1)
    window.addEventListener("connectln-follow-updated", handleRefresh)
    if (currentUser?.name) {
      syncUserFollowBundleFromCloud(currentUser.name).then(() => setFollowTick(v => v + 1)).catch(() => {})
    }
    return () => window.removeEventListener("connectln-follow-updated", handleRefresh)
  }, [currentUser?.name])

  const userFollowBundle = React.useMemo(
    () => loadUserFollowBundle(currentUser?.name),
    [currentUser?.name, followTick]
  )

  // Exclude self and blocked accounts; verified badge is strictly independent of follow relationship
  const eligibleFellows = React.useMemo(() => {
    const myNorm = normalizeFollowKey(currentUser?.name)
    const blockedSet = new Set(userFollowBundle.blockedUsers.map(b => normalizeFollowKey(b.name)))
    return suggestedPeople.filter(p => {
      const pNorm = normalizeFollowKey(p.name)
      if (!pNorm || pNorm === myNorm) return false
      if (blockedSet.has(pNorm)) return false
      return true
    })
  }, [suggestedPeople, currentUser?.name, userFollowBundle.blockedUsers])

  const showAskNoctis = homeDisplayConfig?.sections?.showRightAskNoctis !== false
  const showNoctisFrontiers = homeDisplayConfig?.sections?.showNoctisFrontiersCard !== false
  const showZeroDayCve = homeDisplayConfig?.sections?.showZeroDayCveBanner !== false
  const showConnectLnNews = homeDisplayConfig?.sections?.showConnectLnNews !== false
  const showVerifiedFellows = homeDisplayConfig?.sections?.showVerifiedFellows !== false

  return (
    <aside className="space-y-3">
      {/* 1. COMPACT NOCTIS AI ASSISTANT BAR */}
      {showAskNoctis && (
      <div className="rounded-xl border border-zinc-200 dark:border-zinc-800 bg-white dark:bg-zinc-900 p-3.5 shadow-xs space-y-2.5">
        <div className="flex items-center justify-between gap-2">
          <button
            type="button"
            onClick={() => onOpenAIAssistant && onOpenAIAssistant()}
            className="flex items-center gap-2.5 group min-w-0 text-left cursor-pointer"
          >
            <div className="h-8 w-8 rounded-lg bg-[#0A66C2]/10 dark:bg-[#0A66C2]/20 flex items-center justify-center text-[#0A66C2] dark:text-[#70B5F9] shrink-0 group-hover:bg-[#0A66C2] group-hover:text-white transition-colors">
              <Sparkles className="h-4 w-4" />
            </div>
            <div className="min-w-0">
              <h3 className="font-semibold text-[16px] leading-[1.35] text-[#191919] dark:text-zinc-100 group-hover:text-[#0A66C2] flex items-center gap-1.5 transition-colors">
                <span>{t("ask_vibe_ai", "Ask Noctis")}</span>
              </h3>
              <p
                style={{ fontWeight: 400 }}
                className="text-[12px] leading-[1.33333] text-[#666666] dark:text-zinc-400 truncate mt-0.5"
              >
                {t("vibe_ai_desc", "AI Career & Trade Assistant")}
              </p>
            </div>
          </button>
          <span className="rounded-full bg-emerald-50 dark:bg-emerald-950/40 px-2 py-0.5 text-[11px] font-semibold text-emerald-700 dark:text-emerald-400 border border-emerald-200/70 dark:border-emerald-800/70 flex items-center gap-1 shrink-0">
            <span className="h-1.5 w-1.5 rounded-full bg-emerald-500" />
            <span>{t("vibe_online", "Online")}</span>
          </span>
        </div>

        {/* Query Input */}
        <div className="flex items-center gap-1.5 bg-zinc-50 dark:bg-zinc-800/80 rounded-lg p-1 border border-zinc-200/90 dark:border-zinc-700/80 focus-within:border-[#0A66C2] transition-all">
          <input
            type="text"
            placeholder={t("ask_noctis_placeholder", 'Ask Noctis or "Play in Spanish"...')}
            value={sidebarQuery}
            onChange={(e) => setSidebarQuery(e.target.value)}
            onKeyDown={(e) => {
              if (e.key === 'Enter') {
                handleSidebarAskNoctis(sidebarQuery)
              }
            }}
            style={{ fontWeight: 400 }}
            className="flex-1 min-w-0 bg-transparent px-2 py-1 text-[12px] text-[#191919] dark:text-zinc-100 placeholder:text-[#666666] focus:outline-none truncate"
          />
          <button
            type="button"
            onClick={() => handleSidebarAskNoctis(sidebarQuery)}
            style={{ color: "#FFFFFF" }}
            className="rounded-md bg-[#0A66C2] hover:bg-[#004182] px-3 py-1 text-[12px] font-semibold text-white transition-colors shrink-0 cursor-pointer"
          >
            {t("search_button", "Search")}
          </button>
        </div>

        {noctisAudioToast && (
          <div className="rounded-lg bg-emerald-50 dark:bg-emerald-950/60 border border-emerald-300 dark:border-emerald-700 px-2.5 py-1.5 text-xs font-semibold text-emerald-800 dark:text-emerald-200">
            {noctisAudioToast}
          </div>
        )}

        {/* Subtle 2-chip quick sparks */}
        <div className="flex items-center gap-1.5">
          {[
            { label: "✨ Resume Tips", q: "Resume optimization tips" },
            { label: "🎯 Pay Guide", q: "Top roles and compensation guide" },
          ].map((chip, idx) => (
            <button
              key={idx}
              type="button"
              onClick={() => onOpenAIAssistant && onOpenAIAssistant(chip.q)}
              className="flex-1 min-w-0 text-[10.5px] font-semibold rounded-lg bg-zinc-50 hover:bg-zinc-100 dark:bg-zinc-800/60 dark:hover:bg-zinc-800 text-[#404040] dark:text-zinc-300 px-1.5 py-1.5 transition-colors border border-zinc-200/70 dark:border-zinc-700/60 whitespace-nowrap cursor-pointer text-center"
            >
              {chip.label}
            </button>
          ))}
        </div>
      </div>
      )}

      {/* NOCTIS FRONTIERS & SOVEREIGN CAPABILITY MATRIX CHANNEL (dstrike.app/noctis -> ConnectLn) */}
      {showNoctisFrontiers && (
      <div
        data-testid="noctis-frontiers-sidebar-card"
        className="rounded-xl border border-emerald-500/35 bg-gradient-to-br from-[#061813] via-[#09211a] to-[#05120e] p-3.5 text-emerald-50 shadow-sm space-y-2.5"
      >
        <div className="flex items-start justify-between gap-2">
          <div className="min-w-0">
            <div className="flex items-center gap-1.5 flex-wrap">
              <span className="h-2 w-2 rounded-full bg-emerald-400 animate-pulse shrink-0" />
              <h3 className="text-[13.5px] font-extrabold tracking-tight text-white">
                Noctis Frontiers
              </h3>
              <span className="rounded-full bg-amber-400/15 border border-amber-400/40 px-1.5 py-0.5 text-[9.5px] font-bold text-amber-300">
                18 Engines
              </span>
            </div>
            <p className="text-[11px] text-emerald-200/75 mt-0.5">
              Sovereign defense, PQC, clinical, SCADA &amp; engineering intel channeled live.
            </p>
          </div>
          <a
            href={NOCTIS_FRONTIER_WEB_URL}
            target="_blank"
            rel="noreferrer"
            title="Open Full Noctis Desk on dstrike.app/noctis"
            className="rounded-md p-1 text-amber-300/85 hover:text-amber-200 hover:bg-white/10 shrink-0"
          >
            <ExternalLink className="h-3.5 w-3.5" />
          </a>
        </div>

        {topFrontierDispatch && (
          <button
            type="button"
            onClick={() => onOpenNoctisFrontiers?.({ tab: "telemetry" })}
            className="w-full text-left rounded-lg border border-emerald-500/25 bg-black/30 hover:bg-black/45 px-2.5 py-2 transition-colors cursor-pointer"
          >
            <div className="flex items-center justify-between gap-1.5 text-[9.5px] font-bold uppercase tracking-wider">
              <span className="text-amber-300">{topFrontierDispatch.source}</span>
              <span className="text-emerald-300/80 font-mono">{topFrontierDispatch.dateLabel}</span>
            </div>
            <p className="text-[11px] font-semibold text-white line-clamp-2 mt-0.5 leading-snug">
              {topFrontierDispatch.title}
            </p>
          </button>
        )}

        <div className="grid grid-cols-2 gap-1.5">
          {recommendedFrontierEngines.slice(0, 4).map((eng) => (
            <button
              key={eng.id}
              type="button"
              onClick={() => onOpenNoctisFrontiers?.({ tab: eng.category, engineId: eng.id })}
              className="text-left rounded-lg border border-emerald-500/20 bg-white/[0.04] hover:bg-emerald-500/15 hover:border-amber-400/45 px-2 py-1.5 transition-colors cursor-pointer"
            >
              <span className="block font-mono text-[9px] text-amber-300/90 truncate">
                {eng.badge}
              </span>
              <span className="block text-[11px] font-bold text-white truncate mt-0.5">
                {eng.name}
              </span>
            </button>
          ))}
        </div>

        <div className="space-y-1.5 pt-0.5">
          <button
            type="button"
            data-testid="open-noctis-frontiers-videos-btn"
            onClick={() => onOpenNoctisFrontiers?.({ tab: "videos" })}
            className="w-full rounded-lg bg-emerald-500 hover:bg-emerald-400 text-zinc-950 py-1.5 px-2.5 text-[11.5px] font-extrabold transition-colors cursor-pointer text-center flex items-center justify-center gap-1.5 shadow-xs"
          >
            <span>🎬</span>
            <span>Watch Frontiers Videos ({NOCTIS_FRONTIERS_VIDEOS.length} HD)</span>
          </button>
          <div className="flex items-center gap-1.5">
            <button
              type="button"
              data-testid="open-noctis-frontiers-btn"
              onClick={() => onOpenNoctisFrontiers?.({ tab: "all" })}
              className="flex-1 rounded-lg bg-amber-400 hover:bg-amber-300 text-zinc-950 py-1.5 px-2.5 text-[11.5px] font-extrabold transition-colors cursor-pointer text-center"
            >
              Open Matrix (18)
            </button>
            <button
              type="button"
              onClick={() => onOpenNoctisFrontiers?.({ tab: "frontiers" })}
              className="rounded-lg border border-emerald-400/35 bg-emerald-500/15 hover:bg-emerald-500/25 text-emerald-100 py-1.5 px-2.5 text-[11px] font-bold transition-colors cursor-pointer"
            >
              🚀 68 Studios
            </button>
          </div>
        </div>
      </div>
      )}

      {/* LIVE NVD / EXPLOIT-DB / METASPLOIT / SEARCHSPLOIT CVE STREAM */}
      {showZeroDayCve && <CveIntelStreamBanner compact />}

      {/* DESK NOTE — NATIVE SUBSCRIBE & INVITE CARD */}
      <div
        data-testid="desknote-subscribe-card"
        className="rounded-xl border border-amber-500/35 bg-gradient-to-br from-amber-50/90 via-white to-stone-50 dark:from-amber-950/30 dark:via-zinc-900 dark:to-zinc-900 p-3.5 shadow-xs space-y-2.5"
      >
        <div className="flex items-center justify-between gap-2">
          <span className="inline-flex items-center gap-1.5 rounded-full bg-[#0A66C2] px-2.5 py-0.5 text-[10px] font-extrabold uppercase tracking-wider text-white">
            <Newspaper className="h-3 w-3" />
            Desk Note Brief
          </span>
          <span className="text-[10px] font-bold text-emerald-700 dark:text-emerald-400">
            Free Daily
          </span>
        </div>
        <div>
          <h3 className="text-[15px] font-bold leading-snug text-zinc-900 dark:text-zinc-100">
            Subscribe to Desk Note
          </h3>
          <p className="mt-0.5 text-[12px] leading-relaxed text-zinc-600 dark:text-zinc-400">
            Live fact-scored headlines, Markets &amp; Economy pulse, and breaking news alerts — free for ConnectLn members.
          </p>
        </div>
        <div className="flex items-center gap-1.5">
          <a
            href="https://desk-note.app/?subscribe=1&utm_source=connectln&utm_medium=connectin_sidebar&utm_campaign=desknote_subscribe"
            target="_blank"
            rel="noopener noreferrer"
            className="flex-1 inline-flex items-center justify-center gap-1.5 rounded-lg bg-[#0A66C2] hover:bg-[#004182] text-white py-1.5 px-3 text-[12px] font-bold transition-colors"
          >
            Subscribe Free
            <ExternalLink className="h-3 w-3" />
          </a>
          <button
            type="button"
            onClick={() => {
              if (typeof window !== "undefined") {
                window.dispatchEvent(
                  new CustomEvent("connectln-open-composer-draft", {
                    detail: {
                      text: "I'm inviting my ConnectLn network to subscribe free to Desk Note — live fact-scored headlines, Markets & Economy pulse, and breaking alerts without clickbait:\n\nhttps://desk-note.app/?subscribe=1&utm_source=connectln&utm_medium=invite&utm_campaign=desknote_subscribe",
                      tags: ["#DeskNote", "#ConnectLn", "#Markets"],
                    },
                  })
                )
              }
            }}
            className="inline-flex items-center justify-center gap-1 rounded-lg border border-zinc-300 dark:border-zinc-700 bg-white dark:bg-zinc-800 hover:border-[#0A66C2] hover:text-[#0A66C2] text-zinc-800 dark:text-zinc-200 py-1.5 px-2.5 text-[12px] font-semibold transition-colors cursor-pointer"
          >
            <Share2 className="h-3 w-3" />
            Invite
          </button>
        </div>
      </div>

      {/* 2. CONNECTLN NEWS — Matching LinkedIn News Typography (20px Semibold Title, 14px Semibold Headlines, 12px Regular Readers) */}
      {showConnectLnNews && (
      <div className="rounded-xl border border-zinc-200 bg-white p-4 shadow-xs dark:border-zinc-800 dark:bg-zinc-900">
        <div className="flex items-center justify-between pb-1">
          <h3 className="font-semibold text-[18px] leading-[1.3] text-[#191919] dark:text-zinc-100">
            {t("news_and_pulse", "ConnectLn News")}
          </h3>
          <Info className="h-4 w-4 text-[#191919] dark:text-zinc-400 cursor-pointer" />
        </div>

        <p className="text-[14px] font-semibold text-[#666666] mb-2.5 dark:text-zinc-400">
          {t("top_stories", "Top stories")}
        </p>

        <div className="space-y-3">
          {displayedNews.map((item) => (
            <div
              key={item.id}
              onClick={() => onNewsClick && onNewsClick(item.headline)}
              className="group cursor-pointer -mx-2 px-2 py-1 rounded-md hover:bg-zinc-100/80 dark:hover:bg-zinc-800/60 transition-colors"
            >
              <h4 className="text-[14px] font-semibold text-[#191919] group-hover:text-[#0A66C2] dark:text-zinc-100 leading-[1.4]">
                {item.headline}
              </h4>
              <p
                style={{ fontWeight: 400 }}
                className="mt-0.5 text-[12px] leading-[1.33333] text-[#666666] dark:text-zinc-400"
              >
                {item.timeAgo} · {item.readersCount}
              </p>
            </div>
          ))}
        </div>

        <button
          onClick={() => setShowAllNews(!showAllNews)}
          className="mt-2.5 flex items-center gap-1 text-[14px] font-semibold text-[#404040] hover:text-[#191919] dark:text-zinc-300 dark:hover:text-white focus:outline-none cursor-pointer"
        >
          <span>{showAllNews ? t("show_less", "Show less") : t("show_more", "Show all news")}</span>
          {showAllNews ? <ChevronUp className="h-4 w-4" /> : <ChevronDown className="h-4 w-4" />}
        </button>
      </div>
      )}

      {/* 3. VERIFIED FELLOWS & PEOPLE TO FOLLOW */}
      {showVerifiedFellows && (
      <div className="rounded-xl border border-zinc-200 bg-white p-4 shadow-xs dark:border-zinc-800 dark:bg-zinc-900 space-y-2.5">
        <div className="flex items-center justify-between pb-1">
          <h3 className="font-semibold text-[16px] leading-[1.35] text-[#191919] dark:text-zinc-100">
            {t("verified_fellows", "Verified Fellows to Follow")}
          </h3>
          <span title="Following is one-way: receive public updates in your feed without sending a connection invitation.">
            <Info className="h-4 w-4 text-[#666666] dark:text-zinc-400" />
          </span>
        </div>

        {/* Live Followers & Following Counter Strip */}
        <div className="grid grid-cols-2 gap-1.5 rounded-lg bg-zinc-50 dark:bg-zinc-800/70 p-2 border border-zinc-200/70 dark:border-zinc-700/70 text-center">
          <button
            type="button"
            onClick={() => {
              if (onOpenNetworkSubTab) onOpenNetworkSubTab('following')
              else if (onNavigateTab) onNavigateTab('network')
            }}
            className="hover:bg-white dark:hover:bg-zinc-900 rounded-md py-1 transition-colors cursor-pointer"
            title="View people you follow"
          >
            <p className="text-sm font-extrabold text-[#0A66C2] dark:text-sky-400">
              {userFollowBundle.following.length}
            </p>
            <p className="text-[11px] font-semibold text-zinc-600 dark:text-zinc-400">Following</p>
          </button>
          <button
            type="button"
            onClick={() => {
              if (onOpenNetworkSubTab) onOpenNetworkSubTab('followers')
              else if (onNavigateTab) onNavigateTab('network')
            }}
            className="hover:bg-white dark:hover:bg-zinc-900 rounded-md py-1 transition-colors cursor-pointer"
            title="View people following you"
          >
            <p className="text-sm font-extrabold text-emerald-700 dark:text-emerald-400">
              {userFollowBundle.followers.length}
            </p>
            <p className="text-[11px] font-semibold text-zinc-600 dark:text-zinc-400">Followers</p>
          </button>
        </div>

        {followFeedback && (
          <div className="rounded-lg bg-blue-50 dark:bg-blue-950/50 border border-blue-200 dark:border-blue-800 px-2.5 py-1.5 text-xs font-semibold text-[#0A66C2] dark:text-sky-300">
            {followFeedback}
          </div>
        )}

        <div className="space-y-3 mt-1">
          {eligibleFellows.slice(0, 3).map((person) => {
            const rel = getFollowRelationshipState(currentUser?.name, person.name)
            const targetFollowBundle = loadUserFollowBundle(person.name)
            return (
              <div key={person.id} className="flex items-start gap-2.5">
                <img
                  src={person.avatar}
                  alt={person.name}
                  onClick={() => onSelectMember?.(person)}
                  className="h-10 w-10 rounded-full object-cover shrink-0 ring-1 ring-zinc-200 dark:ring-zinc-800 cursor-pointer hover:ring-2 hover:ring-[#0A66C2] transition-all"
                  title={`Open ${person.name}'s Workspace`}
                />
                <div className="min-w-0 flex-1">
                  <div className="flex items-center gap-1">
                    <p
                      onClick={() => onSelectMember?.(person)}
                      className="font-semibold text-[14px] leading-[1.4] text-[#191919] hover:underline hover:text-[#0A66C2] cursor-pointer truncate dark:text-zinc-100"
                      title={`Open ${person.name}'s Workspace`}
                    >
                      {person.name}
                    </p>
                    <span className="shrink-0 inline-flex" title="Verified identity badge (independent of follow status)">
                      <ShieldCheck className="h-3.5 w-3.5 text-[#0A66C2]" />
                    </span>
                  </div>
                  <p
                    onClick={() => onSelectMember?.(person)}
                    style={{ fontWeight: 400 }}
                    className="text-[12px] leading-[1.33333] text-[#666666] line-clamp-2 dark:text-zinc-400 cursor-pointer hover:text-[#191919] dark:hover:text-zinc-300"
                  >
                    {person.headline}
                  </p>
                  {targetFollowBundle.followers.length > 0 && (
                    <p
                      style={{ fontWeight: 400 }}
                      className="text-[12px] leading-[1.33333] text-[#666666] dark:text-zinc-400 mt-0.5"
                    >
                      {targetFollowBundle.followers.length} {targetFollowBundle.followers.length === 1 ? 'follower' : 'followers'}
                      {rel.followsYou ? ' · Follows you' : ''}
                    </p>
                  )}
                  <div className="mt-1.5 flex items-center gap-1.5 flex-wrap">
                    <button
                      type="button"
                      onClick={() => {
                        if (onToggleFollow) {
                          onToggleFollow(person)
                          return
                        }
                        if (!currentUser?.name) return
                        if (rel.isFollowing) {
                          unfollowMember({
                            actorName: currentUser.name,
                            targetName: person.name
                          })
                          setFollowFeedback(`Unfollowed ${person.name}.`)
                        } else {
                          const res = followMember({
                            actorId: currentUser.id,
                            actorName: currentUser.name,
                            actorHeadline: currentUser.headline,
                            actorAvatar: currentUser.avatar,
                            actorProfession: currentUser.profession,
                            actorLocation: currentUser.location,
                            targetId: person.id,
                            targetName: person.name,
                            targetHeadline: person.headline,
                            targetAvatar: person.avatar,
                            isConnectedWithTarget: Boolean(person.isConnected)
                          })
                          if (!res.ok && res.error) {
                            setFollowFeedback(res.error)
                          } else {
                            setFollowFeedback(`Following ${person.name}. Their public updates now appear in your feed.`)
                          }
                        }
                        setTimeout(() => setFollowFeedback(null), 3500)
                      }}
                      className={`flex items-center gap-1 rounded-full border px-3.5 py-1 text-[14px] font-semibold leading-5 transition-all cursor-pointer ${
                        rel.isFollowing
                          ? "border-emerald-600 bg-emerald-50 text-emerald-700 hover:bg-red-50 hover:border-red-300 hover:text-red-700 dark:bg-emerald-950/40 dark:text-emerald-300"
                          : rel.followsYou
                          ? "border-[#0A66C2] bg-blue-50 text-[#0A66C2] hover:bg-[#0A66C2] hover:text-white dark:bg-blue-950/40 dark:text-sky-300"
                          : "border-[#191919]/70 text-[#191919] hover:bg-zinc-100 hover:border-[#191919] dark:border-zinc-500 dark:text-zinc-200 dark:hover:bg-zinc-800"
                      }`}
                      title={rel.isFollowing ? `Click to unfollow ${person.name}` : `Follow ${person.name} to receive their public updates in your feed`}
                    >
                      {rel.isFollowing ? <Check className="h-4 w-4" /> : <Plus className="h-4 w-4" />}
                      <span>
                        {rel.isFollowing
                          ? t("following", "Following")
                          : rel.followsYou
                          ? "Follow back"
                          : t("follow", "Follow")}
                      </span>
                    </button>
                  </div>
                </div>
              </div>
            )
          })}
        </div>

        <button
          type="button"
          onClick={() => {
            if (onOpenNetworkSubTab) onOpenNetworkSubTab('following')
            else if (onNavigateTab) onNavigateTab('network')
          }}
          className="w-full pt-2 border-t border-zinc-100 dark:border-zinc-800 text-left text-[11px] font-bold text-[#0A66C2] dark:text-sky-400 hover:underline flex items-center justify-between cursor-pointer"
        >
          <span>Manage Followers &amp; Following</span>
          <span>→</span>
        </button>
      </div>
      )}
    </aside>
  )
}
