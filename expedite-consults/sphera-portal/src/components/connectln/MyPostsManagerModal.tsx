"use client"

import React, { useMemo, useState } from "react"
import {
  X,
  Eye,
  EyeOff,
  Pencil,
  Trash2,
  Search,
  Check,
  Heart,
  MessageCircle,
  Repeat2,
  FileText,
  Image as ImageIcon,
  Video as VideoIcon,
} from "lucide-react"
import { FeedPost, UserProfile } from "@/lib/connectln-data"

interface MyPostsManagerModalProps {
  open: boolean
  onClose: () => void
  user: UserProfile
  posts: FeedPost[]
  isAdminUser?: boolean
  onUpdatePost: (postId: string, updates: { content?: string; hidden?: boolean }) => void
  onDeletePost: (postId: string) => void
}

export function MyPostsManagerModal({
  open,
  onClose,
  user,
  posts,
  isAdminUser = false,
  onUpdatePost,
  onDeletePost,
}: MyPostsManagerModalProps) {
  const [filterStatus, setFilterStatus] = useState<"all" | "visible" | "hidden">("all")
  const [scope, setScope] = useState<"mine" | "all_feed">("mine")
  const [searchQuery, setSearchQuery] = useState("")
  const [editingPostId, setEditingPostId] = useState<string | null>(null)
  const [editingDraft, setEditingDraft] = useState("")

  const myPosts = useMemo(() => {
    const myName = (user.name || "").trim().toLowerCase()
    const myId = (user.id || "").trim().toLowerCase()
    return posts.filter((p) => {
      if (scope === "all_feed" && isAdminUser) return true
      const pName = (p.author?.name || "").trim().toLowerCase()
      const pId = (p.author?.id || "").trim().toLowerCase()
      return (
        p.author?.connectionDegree === "You" ||
        (myId && pId === myId) ||
        (myName && pName === myName)
      )
    })
  }, [posts, user.id, user.name, scope, isAdminUser])

  const filteredPosts = useMemo(() => {
    const q = searchQuery.trim().toLowerCase()
    return myPosts.filter((p) => {
      const isHidden = Boolean((p as any).hidden)
      if (filterStatus === "visible" && isHidden) return false
      if (filterStatus === "hidden" && !isHidden) return false
      if (!q) return true
      return (
        (p.content || "").toLowerCase().includes(q) ||
        (p.media?.title || "").toLowerCase().includes(q) ||
        (p.author?.name || "").toLowerCase().includes(q)
      )
    })
  }, [myPosts, filterStatus, searchQuery])

  const stats = useMemo(() => {
    let visibleCount = 0
    let hiddenCount = 0
    let totalLikes = 0
    let totalComments = 0
    let totalReposts = 0
    for (const p of myPosts) {
      if ((p as any).hidden) hiddenCount += 1
      else visibleCount += 1
      totalLikes += Number(p.likes || 0)
      totalComments += Array.isArray(p.comments) ? p.comments.length : 0
      totalReposts += Number(p.reposts || 0)
    }
    return {
      total: myPosts.length,
      visible: visibleCount,
      hidden: hiddenCount,
      totalLikes,
      totalComments,
      totalReposts,
    }
  }, [myPosts])

  if (!open) return null

  return (
    <div
      data-testid="my-posts-manager-modal"
      className="fixed inset-0 z-[10000] flex items-center justify-center bg-black/55 backdrop-blur-xs p-3 sm:p-5"
      onClick={onClose}
    >
      <div
        onClick={(e) => e.stopPropagation()}
        className="w-full max-w-3xl max-h-[88vh] rounded-2xl border border-zinc-200 dark:border-zinc-800 bg-white dark:bg-zinc-950 shadow-2xl flex flex-col overflow-hidden animate-in fade-in zoom-in-95 duration-150"
      >
        {/* Header */}
        <div className="flex items-center justify-between gap-3 px-4 sm:px-6 py-4 border-b border-zinc-200 dark:border-zinc-800 bg-zinc-50/70 dark:bg-zinc-900/60">
          <div className="min-w-0">
            <h2 className="text-base sm:text-lg font-extrabold text-zinc-900 dark:text-zinc-100 truncate">
              My Posts &amp; Activity
            </h2>
            <p className="text-xs text-zinc-500 dark:text-zinc-400">
              Track engagement, update captions, hide from feed, or remove your posts anytime.
            </p>
          </div>
          <button
            type="button"
            onClick={onClose}
            aria-label="Close My Posts Manager"
            className="rounded-full p-1.5 text-zinc-500 hover:text-zinc-900 dark:hover:text-zinc-100 hover:bg-zinc-200/70 dark:hover:bg-zinc-800 cursor-pointer"
          >
            <X className="h-5 w-5" />
          </button>
        </div>

        {/* Tracking Summary Bar */}
        <div className="grid grid-cols-2 sm:grid-cols-5 gap-2 px-4 sm:px-6 py-3 border-b border-zinc-100 dark:border-zinc-800 bg-white dark:bg-zinc-950">
          <div className="rounded-xl border border-zinc-200 dark:border-zinc-800 px-3 py-2">
            <p className="text-[10px] font-bold uppercase tracking-wider text-zinc-400">Total Posts</p>
            <p className="text-base font-extrabold text-zinc-900 dark:text-zinc-100">{stats.total}</p>
          </div>
          <div className="rounded-xl border border-emerald-200/80 dark:border-emerald-900/50 bg-emerald-50/50 dark:bg-emerald-950/20 px-3 py-2">
            <p className="text-[10px] font-bold uppercase tracking-wider text-emerald-700 dark:text-emerald-400">Visible</p>
            <p className="text-base font-extrabold text-emerald-700 dark:text-emerald-300">{stats.visible}</p>
          </div>
          <div className="rounded-xl border border-amber-200/80 dark:border-amber-900/50 bg-amber-50/50 dark:bg-amber-950/20 px-3 py-2">
            <p className="text-[10px] font-bold uppercase tracking-wider text-amber-700 dark:text-amber-400">Hidden</p>
            <p className="text-base font-extrabold text-amber-700 dark:text-amber-300">{stats.hidden}</p>
          </div>
          <div className="rounded-xl border border-zinc-200 dark:border-zinc-800 px-3 py-2">
            <p className="text-[10px] font-bold uppercase tracking-wider text-zinc-400">Reactions</p>
            <p className="text-base font-extrabold text-zinc-900 dark:text-zinc-100">{stats.totalLikes}</p>
          </div>
          <div className="col-span-2 sm:col-span-1 rounded-xl border border-zinc-200 dark:border-zinc-800 px-3 py-2">
            <p className="text-[10px] font-bold uppercase tracking-wider text-zinc-400">Comments / Reposts</p>
            <p className="text-base font-extrabold text-zinc-900 dark:text-zinc-100">
              {stats.totalComments} / {stats.totalReposts}
            </p>
          </div>
        </div>

        {/* Filters & Search */}
        <div className="flex flex-wrap items-center justify-between gap-2 px-4 sm:px-6 py-2.5 border-b border-zinc-100 dark:border-zinc-800">
          <div className="flex items-center gap-1.5 flex-wrap">
            {(["all", "visible", "hidden"] as const).map((tab) => (
              <button
                key={tab}
                type="button"
                onClick={() => setFilterStatus(tab)}
                className={`px-3 py-1 rounded-full text-xs font-bold capitalize cursor-pointer transition-colors ${
                  filterStatus === tab
                    ? "bg-[#0A66C2] text-white"
                    : "bg-zinc-100 dark:bg-zinc-800 text-zinc-700 dark:text-zinc-300 hover:bg-zinc-200 dark:hover:bg-zinc-700"
                }`}
              >
                {tab}
              </button>
            ))}
            {isAdminUser && (
              <button
                type="button"
                onClick={() => setScope((prev) => (prev === "mine" ? "all_feed" : "mine"))}
                className={`ml-1 px-3 py-1 rounded-full text-xs font-bold cursor-pointer border transition-colors ${
                  scope === "all_feed"
                    ? "bg-amber-50 border-amber-300 text-amber-800"
                    : "bg-white dark:bg-zinc-900 border-zinc-200 dark:border-zinc-700 text-zinc-600 dark:text-zinc-300"
                }`}
              >
                {scope === "all_feed" ? "Scope: All Feed Posts" : "Scope: My Posts"}
              </button>
            )}
          </div>

          <div className="relative flex-1 min-w-[180px] max-w-xs">
            <Search className="h-3.5 w-3.5 text-zinc-400 absolute left-3 top-1/2 -translate-y-1/2" />
            <input
              type="text"
              value={searchQuery}
              onChange={(e) => setSearchQuery(e.target.value)}
              placeholder="Search posts..."
              className="w-full rounded-full bg-zinc-100 dark:bg-zinc-900 border border-zinc-200 dark:border-zinc-800 pl-8 pr-3 py-1.5 text-xs text-zinc-900 dark:text-zinc-100 focus:outline-none focus:ring-2 focus:ring-[#0A66C2]/30"
            />
          </div>
        </div>

        {/* Post List */}
        <div className="flex-1 overflow-y-auto p-4 sm:p-6 space-y-3">
          {filteredPosts.length === 0 ? (
            <div className="rounded-xl border border-dashed border-zinc-200 dark:border-zinc-800 p-8 text-center">
              <p className="text-sm font-semibold text-zinc-700 dark:text-zinc-300">
                No posts match this filter yet.
              </p>
              <p className="text-xs text-zinc-500 mt-1">
                Posts you publish from Home Feed appear here for tracking, editing, hiding, or removal.
              </p>
            </div>
          ) : (
            filteredPosts.map((p) => {
              const isHidden = Boolean((p as any).hidden)
              const isEditing = editingPostId === p.id
              const mediaKind = p.media?.type

              return (
                <div
                  key={p.id}
                  data-testid={`my-post-row-${p.id}`}
                  className={`rounded-xl border p-3.5 transition-colors ${
                    isHidden
                      ? "border-amber-200 dark:border-amber-900/50 bg-amber-50/35 dark:bg-amber-950/15"
                      : "border-zinc-200 dark:border-zinc-800 bg-white dark:bg-zinc-900/60"
                  }`}
                >
                  <div className="flex items-start justify-between gap-3">
                    <div className="flex items-center gap-2.5 min-w-0">
                      <img
                        src={p.author?.avatar || user.avatar}
                        alt={p.author?.name || user.name}
                        className="h-9 w-9 rounded-full object-cover shrink-0 border border-zinc-200 dark:border-zinc-700"
                      />
                      <div className="min-w-0">
                        <div className="flex items-center gap-2 flex-wrap">
                          <span className="text-xs font-bold text-zinc-900 dark:text-zinc-100 truncate">
                            {p.author?.name || user.name}
                          </span>
                          <span className="text-[11px] text-zinc-400">· {p.timestamp || "Recent"}</span>
                          <span
                            className={`inline-flex items-center gap-1 rounded-full px-2 py-0.5 text-[10px] font-bold ${
                              isHidden
                                ? "bg-amber-100 text-amber-800 dark:bg-amber-950 dark:text-amber-300"
                                : "bg-emerald-100 text-emerald-800 dark:bg-emerald-950 dark:text-emerald-300"
                            }`}
                          >
                            {isHidden ? <EyeOff className="h-2.5 w-2.5" /> : <Eye className="h-2.5 w-2.5" />}
                            {isHidden ? "Hidden" : "Visible"}
                          </span>
                          {mediaKind && (
                            <span className="inline-flex items-center gap-1 rounded-full bg-zinc-100 dark:bg-zinc-800 px-2 py-0.5 text-[10px] font-semibold text-zinc-600 dark:text-zinc-300">
                              {mediaKind === "video" ? (
                                <VideoIcon className="h-2.5 w-2.5" />
                              ) : mediaKind === "image" ? (
                                <ImageIcon className="h-2.5 w-2.5" />
                              ) : (
                                <FileText className="h-2.5 w-2.5" />
                              )}
                              {mediaKind}
                            </span>
                          )}
                        </div>
                        <div className="flex items-center gap-3 mt-0.5 text-[11px] text-zinc-500">
                          <span className="inline-flex items-center gap-1">
                            <Heart className="h-3 w-3 text-rose-500" /> {p.likes || 0}
                          </span>
                          <span className="inline-flex items-center gap-1">
                            <MessageCircle className="h-3 w-3 text-sky-600" />{" "}
                            {Array.isArray(p.comments) ? p.comments.length : 0}
                          </span>
                          <span className="inline-flex items-center gap-1">
                            <Repeat2 className="h-3 w-3 text-emerald-600" /> {p.reposts || 0}
                          </span>
                        </div>
                      </div>
                    </div>

                    {/* Row Actions */}
                    <div className="flex items-center gap-1 shrink-0">
                      <button
                        type="button"
                        data-testid={`edit-my-post-${p.id}`}
                        onClick={() => {
                          setEditingPostId(p.id)
                          setEditingDraft(p.content || "")
                        }}
                        className="inline-flex items-center gap-1 rounded-lg border border-zinc-200 dark:border-zinc-700 px-2 py-1 text-[11px] font-semibold text-zinc-700 dark:text-zinc-200 hover:bg-zinc-100 dark:hover:bg-zinc-800 cursor-pointer"
                        title="Update post text"
                      >
                        <Pencil className="h-3 w-3" />
                        <span className="hidden sm:inline">Update</span>
                      </button>
                      <button
                        type="button"
                        data-testid={`toggle-hide-my-post-${p.id}`}
                        onClick={() => onUpdatePost(p.id, { hidden: !isHidden })}
                        className="inline-flex items-center gap-1 rounded-lg border border-zinc-200 dark:border-zinc-700 px-2 py-1 text-[11px] font-semibold text-zinc-700 dark:text-zinc-200 hover:bg-amber-50 dark:hover:bg-zinc-800 cursor-pointer"
                        title={isHidden ? "Unhide post on feed" : "Hide post from feed"}
                      >
                        {isHidden ? <Eye className="h-3 w-3" /> : <EyeOff className="h-3 w-3" />}
                        <span className="hidden sm:inline">{isHidden ? "Unhide" : "Hide"}</span>
                      </button>
                      <button
                        type="button"
                        data-testid={`remove-my-post-${p.id}`}
                        onClick={() => onDeletePost(p.id)}
                        className="inline-flex items-center gap-1 rounded-lg border border-rose-200 dark:border-rose-900/50 px-2 py-1 text-[11px] font-semibold text-rose-600 dark:text-rose-400 hover:bg-rose-50 dark:hover:bg-rose-950/30 cursor-pointer"
                        title="Remove post permanently"
                      >
                        <Trash2 className="h-3 w-3" />
                        <span className="hidden sm:inline">Remove</span>
                      </button>
                    </div>
                  </div>

                  {/* Content / Inline Update Editor */}
                  {isEditing ? (
                    <div className="mt-3 space-y-2">
                      <textarea
                        value={editingDraft}
                        onChange={(e) => setEditingDraft(e.target.value)}
                        rows={3}
                        className="w-full rounded-xl border border-[#0A66C2]/40 bg-white dark:bg-zinc-950 px-3 py-2 text-xs text-zinc-900 dark:text-zinc-100 focus:outline-none focus:ring-2 focus:ring-[#0A66C2]/30"
                      />
                      <div className="flex items-center justify-end gap-2">
                        <button
                          type="button"
                          onClick={() => setEditingPostId(null)}
                          className="rounded-lg px-3 py-1 text-xs font-semibold text-zinc-600 hover:bg-zinc-100 dark:hover:bg-zinc-800 cursor-pointer"
                        >
                          Cancel
                        </button>
                        <button
                          type="button"
                          data-testid={`save-my-post-${p.id}`}
                          onClick={() => {
                            onUpdatePost(p.id, { content: editingDraft.trim() })
                            setEditingPostId(null)
                          }}
                          className="inline-flex items-center gap-1 rounded-lg bg-[#0A66C2] hover:bg-[#004182] px-3 py-1 text-xs font-bold text-white cursor-pointer"
                        >
                          <Check className="h-3.5 w-3.5" /> Save Update
                        </button>
                      </div>
                    </div>
                  ) : (
                    <p className="mt-2 text-xs text-zinc-700 dark:text-zinc-300 line-clamp-3 whitespace-pre-line">
                      {p.content || p.media?.title || "Media post"}
                    </p>
                  )}
                </div>
              )
            })
          )}
        </div>
      </div>
    </div>
  )
}
