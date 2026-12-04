"use client"

import React, { useMemo, useState } from "react"
import {
  Check,
  Compass,
  ExternalLink,
  Search,
  Sparkles,
  Star,
  X,
} from "lucide-react"
import {
  CONNECTLN_CONTENT_CATEGORIES,
  CONNECTLN_CONTENT_PILLARS,
  type ConnectLnPersonalizationPrefs,
  type ContentPillarId,
} from "@/lib/connectln-content-taxonomy"

interface ConnectLnTopicsModalProps {
  open: boolean
  onClose: () => void
  selectedTopicId: string | null
  onSelectTopic: (categoryId: string | null) => void
  personalization: ConnectLnPersonalizationPrefs
  onUpdatePersonalization: (next: ConnectLnPersonalizationPrefs) => void
  onNavigateTab?: (tab: string) => void
}

export function ConnectLnTopicsModal({
  open,
  onClose,
  selectedTopicId,
  onSelectTopic,
  personalization,
  onUpdatePersonalization,
  onNavigateTab,
}: ConnectLnTopicsModalProps) {
  const [query, setQuery] = useState("")
  const [activePillar, setActivePillar] = useState<ContentPillarId | "all">("all")
  const [goalDraft, setGoalDraft] = useState(personalization.careerGoal || "")

  const followedSet = useMemo(
    () => new Set(personalization.followedCategoryIds),
    [personalization.followedCategoryIds]
  )

  const filteredCategories = useMemo(() => {
    const q = query.trim().toLowerCase()
    return CONNECTLN_CONTENT_CATEGORIES.filter((cat) => {
      if (activePillar !== "all" && cat.pillar !== activePillar) return false
      if (!q) return true
      return (
        cat.label.toLowerCase().includes(q) ||
        cat.keywords.some((k) => k.toLowerCase().includes(q)) ||
        cat.hashtags.some((h) => h.toLowerCase().includes(q))
      )
    })
  }, [query, activePillar])

  const groupedByPillar = useMemo(() => {
    return CONNECTLN_CONTENT_PILLARS.map((pillar) => ({
      pillar,
      items: filteredCategories.filter((c) => c.pillar === pillar.id),
    })).filter((g) => g.items.length > 0)
  }, [filteredCategories])

  if (!open) return null

  const toggleFollow = (categoryId: string, e: React.MouseEvent) => {
    e.stopPropagation()
    const nextIds = followedSet.has(categoryId)
      ? personalization.followedCategoryIds.filter((id) => id !== categoryId)
      : [...personalization.followedCategoryIds, categoryId]
    onUpdatePersonalization({
      ...personalization,
      followedCategoryIds: nextIds,
      updatedAt: new Date().toISOString(),
    })
  }

  const handleSaveGoal = () => {
    onUpdatePersonalization({
      ...personalization,
      careerGoal: goalDraft.trim(),
      updatedAt: new Date().toISOString(),
    })
  }

  return (
    <div
      data-testid="connectln-topics-modal"
      className="fixed inset-0 z-[120] flex items-center justify-center bg-black/55 backdrop-blur-xs p-3 sm:p-5"
      onClick={onClose}
    >
      <div
        className="w-full max-w-3xl max-h-[86vh] flex flex-col rounded-2xl border border-zinc-200 dark:border-zinc-800 bg-white dark:bg-zinc-950 shadow-2xl overflow-hidden"
        onClick={(e) => e.stopPropagation()}
      >
        {/* Clean Header */}
        <div className="flex items-center justify-between gap-3 px-5 py-4 border-b border-zinc-200 dark:border-zinc-800">
          <div className="flex items-center gap-2.5 min-w-0">
            <div className="h-9 w-9 rounded-xl bg-[#0A66C2]/10 text-[#0A66C2] dark:text-sky-400 flex items-center justify-center shrink-0">
              <Compass className="h-5 w-5" />
            </div>
            <div className="min-w-0">
              <h2 className="text-base font-bold text-zinc-900 dark:text-zinc-100 truncate">
                Explore Topics &amp; Personalize Feed
              </h2>
              <p className="text-xs text-zinc-500 dark:text-zinc-400">
                59 professional categories · Click a topic to filter, or star to personalize your For You feed
              </p>
            </div>
          </div>
          <button
            type="button"
            onClick={onClose}
            aria-label="Close topics directory"
            className="rounded-full p-1.5 text-zinc-500 hover:bg-zinc-100 dark:hover:bg-zinc-800 cursor-pointer"
          >
            <X className="h-5 w-5" />
          </button>
        </div>

        {/* Search + Pillar Filter Strip */}
        <div className="px-5 py-3 border-b border-zinc-100 dark:border-zinc-800/80 space-y-2.5 bg-zinc-50/60 dark:bg-zinc-900/40">
          <div className="flex flex-col sm:flex-row items-stretch sm:items-center gap-2">
            <div className="relative flex-1">
              <Search className="h-4 w-4 text-zinc-400 absolute left-3 top-1/2 -translate-y-1/2" />
              <input
                type="text"
                value={query}
                onChange={(e) => setQuery(e.target.value)}
                data-testid="topics-search-input"
                placeholder="Search 59 topics (e.g. Remote Work, GovCon, Salary Negotiation, Hidden Talent)..."
                className="w-full rounded-xl border border-zinc-200 dark:border-zinc-700 bg-white dark:bg-zinc-900 pl-9 pr-3 py-2 text-xs text-zinc-900 dark:text-zinc-100 focus:outline-none focus:border-[#0A66C2]"
              />
            </div>
            {selectedTopicId && (
              <button
                type="button"
                onClick={() => {
                  onSelectTopic(null)
                  onClose()
                }}
                className="rounded-xl border border-zinc-300 dark:border-zinc-700 px-3 py-2 text-xs font-semibold text-zinc-700 dark:text-zinc-200 hover:bg-zinc-100 dark:hover:bg-zinc-800 cursor-pointer shrink-0"
              >
                Clear Topic Filter
              </button>
            )}
          </div>

          <div className="flex items-center gap-1.5 overflow-x-auto pb-0.5 [scrollbar-width:none] [&::-webkit-scrollbar]:hidden">
            <button
              type="button"
              onClick={() => setActivePillar("all")}
              className={`rounded-full px-3 py-1 text-[11px] font-semibold whitespace-nowrap transition-colors cursor-pointer ${
                activePillar === "all"
                  ? "bg-zinc-900 text-white dark:bg-zinc-100 dark:text-zinc-900"
                  : "bg-white dark:bg-zinc-900 border border-zinc-200 dark:border-zinc-700 text-zinc-600 dark:text-zinc-300 hover:bg-zinc-100"
              }`}
            >
              All 59
            </button>
            {CONNECTLN_CONTENT_PILLARS.map((p) => (
              <button
                key={p.id}
                type="button"
                onClick={() => setActivePillar(p.id)}
                className={`rounded-full px-3 py-1 text-[11px] font-semibold whitespace-nowrap transition-colors cursor-pointer ${
                  activePillar === p.id
                    ? "bg-[#0A66C2] text-white"
                    : "bg-white dark:bg-zinc-900 border border-zinc-200 dark:border-zinc-700 text-zinc-600 dark:text-zinc-300 hover:bg-zinc-100"
                }`}
              >
                {p.emoji} {p.shortLabel}
              </button>
            ))}
          </div>
        </div>

        {/* Scrollable 7-Pillar Categories Grid */}
        <div className="flex-1 overflow-y-auto px-5 py-4 space-y-5">
          {groupedByPillar.length === 0 ? (
            <div className="py-10 text-center text-xs text-zinc-500">
              No matching topics found for &ldquo;{query}&rdquo;.
            </div>
          ) : (
            groupedByPillar.map(({ pillar, items }) => (
              <div key={pillar.id} className="space-y-2">
                <div className="flex items-baseline justify-between gap-2">
                  <h3 className="text-xs font-bold uppercase tracking-wider text-zinc-700 dark:text-zinc-300 flex items-center gap-1.5">
                    <span>{pillar.emoji}</span>
                    <span>{pillar.label}</span>
                    <span className="text-[10px] font-normal text-zinc-400">({items.length})</span>
                  </h3>
                  <span className="text-[11px] text-zinc-400 hidden sm:inline truncate">
                    {pillar.description}
                  </span>
                </div>

                <div className="flex flex-wrap gap-1.5">
                  {items.map((cat) => {
                    const isSelected = selectedTopicId === cat.id
                    const isFollowed = followedSet.has(cat.id)
                    return (
                      <div
                        key={cat.id}
                        className={`inline-flex items-center rounded-full border text-xs transition-all ${
                          isSelected
                            ? "border-[#0A66C2] bg-[#0A66C2] text-white shadow-xs"
                            : isFollowed
                            ? "border-sky-300 dark:border-sky-800 bg-sky-50/80 dark:bg-sky-950/30 text-zinc-800 dark:text-zinc-100"
                            : "border-zinc-200 dark:border-zinc-800 bg-white dark:bg-zinc-900 text-zinc-700 dark:text-zinc-200 hover:border-zinc-300 dark:hover:border-zinc-700"
                        }`}
                      >
                        <button
                          type="button"
                          data-testid={`topic-pill-${cat.id}`}
                          onClick={() => {
                            onSelectTopic(isSelected ? null : cat.id)
                            onClose()
                          }}
                          className="pl-3 pr-1.5 py-1.5 font-medium cursor-pointer flex items-center gap-1.5"
                        >
                          {isSelected && <Check className="h-3 w-3 shrink-0" />}
                          <span>{cat.label}</span>
                        </button>
                        <button
                          type="button"
                          onClick={(e) => toggleFollow(cat.id, e)}
                          title={isFollowed ? "Unfollow topic" : "Follow topic to personalize For You feed"}
                          aria-label={isFollowed ? `Unfollow ${cat.label}` : `Follow ${cat.label}`}
                          className={`pr-2 pl-1 py-1.5 cursor-pointer transition-colors ${
                            isSelected
                              ? "text-white/80 hover:text-white"
                              : isFollowed
                              ? "text-amber-500"
                              : "text-zinc-300 hover:text-amber-500 dark:text-zinc-600"
                          }`}
                        >
                          <Star className={`h-3 w-3 ${isFollowed ? "fill-current" : ""}`} />
                        </button>
                        {cat.workspaceTab && onNavigateTab && (
                          <button
                            type="button"
                            onClick={(e) => {
                              e.stopPropagation()
                              onNavigateTab(cat.workspaceTab!)
                              onClose()
                            }}
                            title={`Open ${cat.workspaceLabel || cat.label}`}
                            className={`pr-2.5 pl-0.5 py-1.5 cursor-pointer border-l ${
                              isSelected
                                ? "border-white/25 text-white/85 hover:text-white"
                                : "border-zinc-200/80 dark:border-zinc-800 text-zinc-400 hover:text-[#0A66C2]"
                            }`}
                          >
                            <ExternalLink className="h-3 w-3" />
                          </button>
                        )}
                      </div>
                    )
                  })}
                </div>
              </div>
            ))
          )}
        </div>

        {/* Compact Personalization Engine Footer */}
        <div className="px-5 py-3 border-t border-zinc-200 dark:border-zinc-800 bg-zinc-50/80 dark:bg-zinc-900/60 flex flex-col sm:flex-row sm:items-center justify-between gap-2.5">
          <div className="flex items-center gap-2 flex-1 min-w-0">
            <Sparkles className="h-4 w-4 text-[#0A66C2] shrink-0" />
            <input
              type="text"
              value={goalDraft}
              onChange={(e) => setGoalDraft(e.target.value)}
              onBlur={handleSaveGoal}
              onKeyDown={(e) => {
                if (e.key === "Enter") handleSaveGoal()
              }}
              placeholder="Career goal (e.g. Cleared Cloud Architect, Remote RN, SBA GovCon)..."
              className="flex-1 min-w-0 rounded-lg border border-zinc-200 dark:border-zinc-700 bg-white dark:bg-zinc-950 px-2.5 py-1.5 text-xs text-zinc-800 dark:text-zinc-200 focus:outline-none focus:border-[#0A66C2]"
            />
          </div>
          <div className="flex items-center justify-between sm:justify-end gap-2 shrink-0">
            <span className="text-[11px] font-medium text-zinc-500 dark:text-zinc-400">
              {personalization.followedCategoryIds.length} followed
            </span>
            <button
              type="button"
              onClick={() => {
                handleSaveGoal()
                onClose()
              }}
              className="rounded-lg bg-[#0A66C2] hover:bg-[#004182] px-3.5 py-1.5 text-xs font-semibold text-white cursor-pointer"
            >
              Done
            </button>
          </div>
        </div>
      </div>
    </div>
  )
}
