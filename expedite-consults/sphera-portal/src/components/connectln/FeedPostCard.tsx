"use client"

import React, { useState, useMemo } from "react"
import {
  ThumbsUp,
  MessageSquare,
  Repeat2,
  Send,
  MoreHorizontal,
  Bookmark,
  Share2,
  Check,
  UserPlus,
  UserCheck,
  Globe,
  Lock,
  ChevronLeft,
  ChevronRight,
  FileText,
  Vote,
  Sparkles,
  Award,
  Calendar,
  ShieldCheck,
  CornerDownRight,
  ExternalLink,
  ShoppingBag,
  Star,
  Play,
  BookOpen,
  DollarSign,
  Key,
  Copy,
  Zap,
  Info,
  Eye,
  X
} from "lucide-react"
import { Post, ReactionType, Comment, UserProfile, PollData } from "@/lib/connectln-data"
import { NoctisVideoHelperPanel } from "@/components/connectln/NoctisVideoHelperPanel"
import {
  Dialog,
  DialogContent,
  DialogHeader,
  DialogTitle,
} from "@/components/ui/dialog"
import { useLanguage } from "@/context/LanguageContext"
import { translatePostText } from "@/lib/translations/post-translator"
import { detectNonEnglishLanguageFromText } from "@/lib/video-source-language"

const autoEnglishPostTextCache = new Map<string, string>()
import { resolveUserProfilePicture, generatePersonalSignatureAvatar, trackUserActivity } from "@/lib/connectin-storage"
import { buildSharePreviewUrl, useSharePic } from "@/lib/connectin-share"
import { VideoShareBanner } from "./VideoShareBanner"
import { ConnectLnStudioPlayer } from "./ConnectLnStudioPlayer"
import { ConnectLnVideoTo3DStudio, matchProfession3DPresetId } from "./ConnectLnVideoTo3DStudio"
import { AutoPlayInViewVideo } from "./AutoPlayInViewVideo"
import { resolveGeminiOriginalForMedia } from "@/lib/connectln-gemini-originals"
import {
  loadMembers,
  sendSharedItemToConnectLnMember,
  DEFAULT_CONNECTLN_SHARE_MEMBERS,
  type ShareTarget,
} from "./MessageActionBar"
import { triggerReactionSplash } from "@/lib/reaction-splash"
import { useAutoplayVideosPref } from "@/lib/connectln-settings"

interface FeedPostCardProps {
  post: Post
  currentUser: UserProfile
  onToggleReaction: (postId: string, reaction: ReactionType | null) => void
  onAddComment: (postId: string, commentText: string, parentCommentId?: string) => void
  onLikeComment?: (postId: string, commentId: string) => void
  onToggleSave: (postId: string) => void
  onFollowToggle?: (authorId: string) => void
  onVotePoll?: (postId: string, optionId: string) => void
  onSelectMember?: (member: any) => void
  onDeletePost?: (postId: string) => void
  onRepost?: (post: Post, quoteText?: string) => void
}

const reactionIcons: Record<ReactionType, { label: string; icon: string; color: string }> = {
  like: { label: 'Like', icon: '👍', color: 'text-[#0A66C2]' },
  celebrate: { label: 'Celebrate', icon: '👏', color: 'text-emerald-600' },
  support: { label: 'Support', icon: '🤝', color: 'text-teal-600' },
  love: { label: 'Love', icon: '❤️', color: 'text-red-500' },
  insightful: { label: 'Insightful', icon: '💡', color: 'text-amber-500' },
  funny: { label: 'Funny', icon: '😂', color: 'text-orange-500' }
}

export function FeedPostCard({
  post,
  currentUser,
  onToggleReaction,
  onAddComment,
  onLikeComment,
  onToggleSave,
  onFollowToggle,
  onVotePoll,
  onSelectMember,
  onDeletePost,
  onRepost
}: FeedPostCardProps) {
  const { t, language } = useLanguage()
  const [isExpanded, setIsExpanded] = useState(false)
  const [showTranslation, setShowTranslation] = useState(true)
  const [showComments, setShowComments] = useState(false)
  const [newCommentText, setNewCommentText] = useState("")
  const [replyToId, setReplyToId] = useState<string | null>(null)
  const [replyText, setReplyText] = useState("")
  const [showReactionPicker, setShowReactionPicker] = useState(false)
  const [showMenu, setShowMenu] = useState(false)
  const [isDismissed, setIsDismissed] = useState(false)
  const [copiedLink, setCopiedLink] = useState(false)
  const [isFollowing, setIsFollowing] = useState(post.author.isFollowing ?? false)
  const [isReposted, setIsReposted] = useState(false)
  const [localRepostBonus, setLocalRepostBonus] = useState(0)
  const [showRepostPopover, setShowRepostPopover] = useState(false)
  const [repostQuoteDraft, setRepostQuoteDraft] = useState("")
  const [likedCommentIds, setLikedCommentIds] = useState<Record<string, boolean>>({})
  const [shareMemberQuery, setShareMemberQuery] = useState("")
  const [shareMembers, setShareMembers] = useState<ShareTarget[]>(DEFAULT_CONNECTLN_SHARE_MEMBERS)
  const [sharedFeedback, setSharedFeedback] = useState<string | null>(null)

  // Product Discovery Modal State
  const [activeProductModal, setActiveProductModal] = useState<'view' | 'demo' | 'docs' | 'pricing' | 'trial' | 'buy' | null>(null)
  const [trialKey, setTrialKey] = useState("")
  const [copiedTrialKey, setCopiedTrialKey] = useState(false)

  // Document Carousel State
  const [currentSlideIndex, setCurrentSlideIndex] = useState(0)

  // Poll state
  const [localPoll, setLocalPoll] = useState<PollData | undefined>(post.poll)
  React.useEffect(() => {
    setLocalPoll(post.poll)
  }, [post.poll])

  // Automatic translation support (local dictionary + live /api/connectin/translate for foreign PeerTube/YouTube titles & captions)
  const [autoTranslatedContent, setAutoTranslatedContent] = useState<string | null>(null)
  const detectedForeignLang = useMemo(
    () => detectNonEnglishLanguageFromText(`${post.media?.title || ""} ${post.content || ""}`),
    [post.media?.title, post.content]
  )

  React.useEffect(() => {
    const targetLang = (language || "en").toLowerCase().split("-")[0]
    if (targetLang !== "en" || !detectedForeignLang || !post.content) {
      setAutoTranslatedContent(null)
      return
    }
    const cacheKey = `en::${post.content}`
    const cached = autoEnglishPostTextCache.get(cacheKey)
    if (cached) {
      setAutoTranslatedContent(cached)
      return
    }
    let cancelled = false
    fetch("/api/connectin/translate", {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ text: post.content, targetLang: "en" }),
    })
      .then((r) => (r.ok ? r.json() : null))
      .then((data) => {
        const translated = typeof data?.translatedText === "string" ? data.translatedText.trim() : ""
        if (!cancelled && translated && translated !== post.content.trim()) {
          autoEnglishPostTextCache.set(cacheKey, translated)
          setAutoTranslatedContent(translated)
        }
      })
      .catch(() => {})
    return () => {
      cancelled = true
    }
  }, [post.content, detectedForeignLang, language])

  const translationResult = useMemo(() => {
    return translatePostText(post.content, language)
  }, [post.content, language])

  const rawActiveContent =
    showTranslation && autoTranslatedContent
      ? autoTranslatedContent
      : showTranslation && translationResult.isTranslated
        ? translationResult.text
        : post.content
  // Strip legacy robotic sync tags & syndicated boilerplate so all feed posts read like clean WSJ editorial copy
  const activeContent = useMemo(() => {
    let cleaned = rawActiveContent
      .replace(/^⚡\s*\[[^\]]+\]\s*/u, "")
      .replace(/\n*Syndicated live across Home, Jobs, Market, Media & Pulse[^.\n]*\.?/gi, "")
      .replace(/(?:^|\n)\s*🎬?\s*Watch Official VibeLoop[^\n]*https?:\/\/\S+[^\n]*/gi, "")
      .trim()
    if (post.media?.type === "video") {
      cleaned = cleaned
        .replace(/https?:\/\/(?:vibeloop[^\s]*\/v\/\S+|[^\s]*blob\.vercel-storage\.com\S+|[^\s]*\/uploads\/\S+\.(?:mp4|mov|webm)\S*)/gi, "")
        .replace(/^🎬\s*Shared a video briefing:\s*$/i, "")
        .replace(/\n{3,}/g, "\n\n")
        .trim()
    }
    // If the first line duplicates media.title verbatim followed by double newline, show the clean summary prose
    if (post.media?.title && cleaned.startsWith(post.media.title)) {
      const rest = cleaned.slice(post.media.title.length).trim()
      if (rest.length > 35) cleaned = rest
    }
    return cleaned
  }, [rawActiveContent, post.media?.title])
  const isLongText = activeContent.length > 205
  const displayedContent = isExpanded || !isLongText ? activeContent : activeContent.slice(0, 205).trimEnd() + "..."

  const [showShareModal, setShowShareModal] = useState(false)
  const [downloadedGuide, setDownloadedGuide] = useState(false)
  const [watchCompanionVideo, setWatchCompanionVideo] = useState(false)
  const [companion3DMode, setCompanion3DMode] = useState(false)
  const [video3DMode, setVideo3DMode] = useState(false)
  const [showNoctisVideoHelper, setShowNoctisVideoHelper] = useState(false)
  const isCurrentUserPost = post.author.connectionDegree === 'You'
  const resolvedAuthorName = isCurrentUserPost
    ? (currentUser.name || post.author.name)
    : post.author.name
  const resolvedAuthorHeadline = isCurrentUserPost
    ? (currentUser.headline || post.author.headline)
    : post.author.headline
  const resolvedUserPic = resolveUserProfilePicture(currentUser)
  const resolvedPostAuthorPic = isCurrentUserPost
    ? resolvedUserPic
    : (post.author.avatar || generatePersonalSignatureAvatar({ name: post.author.name }))

  const handleDownloadGuide = () => {
    const guide = post.media?.downloadGuide
    const title = guide?.title || post.media?.title || `${resolvedAuthorName} Field Guide`
    const checklist = guide?.checklist || [
      `1. Primary Field Standard & Verification`,
      `2. Safety & Quality Compliance Sign-Off`,
      `3. Operational Execution & Peer Review`
    ]
    const content = [
      `====================================================================`,
      `CONNECTLN OFFICIAL PROFESSION FIELD GUIDE`,
      `${title}`,
      `====================================================================`,
      `Author: ${resolvedAuthorName} (${resolvedAuthorHeadline})`,
      `Prepared for: ${currentUser.name || 'ConnectLn Practitioner'} (${currentUser.profession || currentUser.headline || 'Verified Member'})`,
      ``,
      `SUMMARY:`,
      post.content,
      ``,
      `KEY FIELD STANDARDS & CHECKLIST:`,
      ...checklist.map(item => `  [x] ${item}`),
      ``,
      `Generated via ConnectLn Profession Directorate`
    ].join('\n')

    if (typeof window !== 'undefined') {
      const blob = new Blob([content], { type: 'text/plain;charset=utf-8' })
      const url = URL.createObjectURL(blob)
      const link = document.createElement('a')
      link.href = url
      link.download = guide?.fileName || 'ConnectLn_Profession_Field_Guide.txt'
      document.body.appendChild(link)
      link.click()
      document.body.removeChild(link)
      URL.revokeObjectURL(url)
    }
    setDownloadedGuide(true)
  }

  const postSnippet = (post.content || post.media?.title || "").slice(0, 90).replace(/\n/g, " ").trim()

  const handleReactionSelect = (
    type: ReactionType,
    clickEvent?: { clientX?: number; clientY?: number } | null
  ) => {
    triggerReactionSplash(type, clickEvent)
    if (post.userReaction === type) {
      onToggleReaction(post.id, null)
      trackUserActivity({
        actionType: 'POST_UNLIKED',
        actionLabel: `Removed Reaction (${reactionIcons[type].icon} ${reactionIcons[type].label})`,
        category: 'engagement',
        targetId: post.id,
        targetTitle: `Post by ${resolvedAuthorName}`,
        details: `Removed reaction on "${postSnippet}..."`,
        user: currentUser
      })
    } else {
      onToggleReaction(post.id, type)
      trackUserActivity({
        actionType: 'POST_LIKED',
        actionLabel: `Reacted ${reactionIcons[type].icon} ${reactionIcons[type].label} to Post`,
        category: 'engagement',
        targetId: post.id,
        targetTitle: `Post by ${resolvedAuthorName}`,
        details: `Reacted ${reactionIcons[type].icon} ${reactionIcons[type].label} on "${postSnippet}..."`,
        user: currentUser
      })
    }
    setShowReactionPicker(false)
  }

  const handlePostComment = (e: React.FormEvent) => {
    e.preventDefault()
    if (!newCommentText.trim()) return
    const text = newCommentText.trim()
    onAddComment(post.id, text)
    trackUserActivity({
      actionType: 'POST_COMMENTED',
      actionLabel: 'Commented on Post',
      category: 'engagement',
      targetId: post.id,
      targetTitle: `Post by ${resolvedAuthorName}`,
      details: `Comment: "${text}" (on post: "${postSnippet}...")`,
      user: currentUser
    })
    setNewCommentText("")
  }

  const handlePostReply = (parentCommentId: string) => {
    if (!replyText.trim()) return
    const text = replyText.trim()
    onAddComment(post.id, text, parentCommentId)
    trackUserActivity({
      actionType: 'COMMENT_REPLIED',
      actionLabel: 'Replied to a Comment',
      category: 'engagement',
      targetId: post.id,
      targetTitle: `Post by ${resolvedAuthorName}`,
      details: `Reply: "${text}"`,
      user: currentUser
    })
    setReplyText("")
    setReplyToId(null)
  }

  React.useEffect(() => {
    if (showShareModal || showMenu) {
      loadMembers().then(setShareMembers).catch(() => {})
    }
  }, [showShareModal, showMenu])

  const filteredShareMembers = useMemo(() => {
    const q = shareMemberQuery.trim().toLowerCase()
    const myNorm = (currentUser?.name || "").toLowerCase().trim()
    const list = shareMembers.filter(m => m.name.toLowerCase().trim() !== myNorm)
    if (!q) return list.slice(0, 6)
    return list.filter(m =>
      m.name.toLowerCase().includes(q) ||
      (m.subtitle || "").toLowerCase().includes(q)
    ).slice(0, 6)
  }, [shareMembers, shareMemberQuery, currentUser?.name])

  const flashSharedFeedback = (msg: string) => {
    setSharedFeedback(msg)
    setTimeout(() => setSharedFeedback(null), 3200)
  }

  const handleRepostClick = (quoteText?: string) => {
    setIsReposted(true)
    setLocalRepostBonus(prev => prev + 1)
    if (onRepost) {
      onRepost(post, quoteText)
    }
    setShowRepostPopover(false)
    setRepostQuoteDraft("")
    flashSharedFeedback(quoteText ? "✓ Published Quote Repost to your Feed" : "✓ Reposted to your ConnectLn Feed")
    trackUserActivity({
      actionType: 'POST_REPOSTED',
      actionLabel: quoteText ? 'Quote-Reposted to Network Feed' : 'Reposted to Network Feed',
      category: 'engagement',
      targetId: post.id,
      targetTitle: `Post by ${resolvedAuthorName}`,
      details: `Reposted "${postSnippet}..." to network feed`,
      user: currentUser
    })
  }

  const handleShareToConnectLnMember = async (target: ShareTarget) => {
    const { postUrl, snippet } = getPostShareData()
    await sendSharedItemToConnectLnMember({
      senderName: currentUser?.name || "Kwesi Asiedu",
      senderAvatar: resolvedUserPic,
      senderHeadline: currentUser?.headline || "Verified ConnectLn Professional",
      target,
      itemTitle: post.media?.title || `Post by ${resolvedAuthorName}`,
      itemText: snippet || post.content || "",
      shareUrl: postUrl,
      itemKindLabel: post.media?.type === "video" ? "ConnectLn Video" : "ConnectLn Post",
    })
    flashSharedFeedback(`✓ Shared with ${target.name} on ConnectLn`)
    trackUserActivity({
      actionType: 'POST_SHARED',
      actionLabel: `Shared Post with ${target.name} on ConnectLn`,
      category: 'engagement',
      targetId: post.id,
      targetTitle: `Post by ${resolvedAuthorName}`,
      details: `Sent "${postSnippet}..." to ${target.name}'s ConnectLn Inbox`,
      user: currentUser
    })
    setShowShareModal(false)
    setShowMenu(false)
  }

  const sharerPic = useSharePic(resolveUserProfilePicture(currentUser))
  const getPostShareData = () => {
    const origin = "https://www.conectln.com"
    const snippet = (post.content || "").slice(0, 100).replace(/\n/g, ' ').trim()
    const postParams = new URLSearchParams({
      tab: "home",
      postId: post.id,
      postTitle: snippet || `Post by ${resolvedAuthorName}`,
      postAuthor: resolvedAuthorName,
    })
    if (post.media?.youtubeId) {
      postParams.set("video", post.media.youtubeId)
      postParams.set("vtitle", (post.media.title || snippet || "").slice(0, 120))
    }
    const postUrl = buildSharePreviewUrl({
      to: `/connectin?${postParams.toString()}`,
      title: snippet || `Post by ${resolvedAuthorName}`,
      sharerName: currentUser?.name || "",
      pic: sharerPic,
      subtitle: `Post by ${resolvedAuthorName}`,
    })
    const text = `ConnectLn · Shared by ${currentUser?.name || resolvedAuthorName}:\n\n"${snippet}..."\n\n${postUrl}`
    return { origin, postUrl, snippet, text }
  }

  const handleCopyLink = () => {
    const { postUrl } = getPostShareData()
    navigator.clipboard?.writeText(postUrl)
    setCopiedLink(true)
    setTimeout(() => setCopiedLink(false), 2000)
    trackUserActivity({
      actionType: 'POST_SHARED',
      actionLabel: 'Shared Post (Copied Link)',
      category: 'engagement',
      targetId: post.id,
      targetTitle: `Post by ${resolvedAuthorName}`,
      details: `Copied share link for "${postSnippet}..."`,
      user: currentUser
    })
    setShowMenu(false)
    setShowShareModal(false)
  }

  const handleShareWhatsApp = () => {
    const { text } = getPostShareData()
    window.open(`https://api.whatsapp.com/send?text=${encodeURIComponent(text)}`, "_blank")
    trackUserActivity({
      actionType: 'POST_SHARED',
      actionLabel: 'Shared Post via WhatsApp',
      category: 'engagement',
      targetId: post.id,
      targetTitle: `Post by ${resolvedAuthorName}`,
      details: `Shared "${postSnippet}..." to WhatsApp`,
      user: currentUser
    })
    setShowMenu(false)
    setShowShareModal(false)
  }

  const handleShareFacebook = () => {
    const { postUrl, text } = getPostShareData()
    window.open(`https://www.facebook.com/sharer/sharer.php?u=${encodeURIComponent(postUrl)}&quote=${encodeURIComponent(text)}`, "_blank")
    trackUserActivity({
      actionType: 'POST_SHARED',
      actionLabel: 'Shared Post via Facebook',
      category: 'engagement',
      targetId: post.id,
      targetTitle: `Post by ${resolvedAuthorName}`,
      details: `Shared "${postSnippet}..." to Facebook`,
      user: currentUser
    })
    setShowMenu(false)
    setShowShareModal(false)
  }

  const handleShareTwitter = () => {
    const { postUrl, snippet } = getPostShareData()
    const text = `Post by ${resolvedAuthorName} on ConnectLn: "${snippet}..."`
    window.open(`https://twitter.com/intent/tweet?text=${encodeURIComponent(text)}&url=${encodeURIComponent(postUrl)}`, "_blank")
    trackUserActivity({
      actionType: 'POST_SHARED',
      actionLabel: 'Shared Post via 𝕏 (Twitter)',
      category: 'engagement',
      targetId: post.id,
      targetTitle: `Post by ${resolvedAuthorName}`,
      details: `Shared "${postSnippet}..." to 𝕏`,
      user: currentUser
    })
    setShowMenu(false)
    setShowShareModal(false)
  }

  const handleShareInstagram = async () => {
    const { text } = getPostShareData()
    try {
      if (typeof navigator !== "undefined" && navigator.clipboard) {
        await navigator.clipboard.writeText(text)
      }
    } catch {}
    window.open("https://www.instagram.com/", "_blank")
    trackUserActivity({
      actionType: 'POST_SHARED',
      actionLabel: 'Shared Post via Instagram',
      category: 'engagement',
      targetId: post.id,
      targetTitle: `Post by ${resolvedAuthorName}`,
      details: `Shared "${postSnippet}..." to Instagram`,
      user: currentUser
    })
    setShowMenu(false)
    setShowShareModal(false)
  }

  const handleShareLinkedIn = () => {
    const { postUrl } = getPostShareData()
    window.open(`https://www.linkedin.com/sharing/share-offsite/?url=${encodeURIComponent(postUrl)}`, "_blank")
    trackUserActivity({
      actionType: 'POST_SHARED',
      actionLabel: 'Shared Post via LinkedIn',
      category: 'engagement',
      targetId: post.id,
      targetTitle: `Post by ${resolvedAuthorName}`,
      details: `Shared "${postSnippet}..." to LinkedIn`,
      user: currentUser
    })
    setShowMenu(false)
    setShowShareModal(false)
  }

  const handleVote = (optionId: string) => {
    if (!localPoll || localPoll.userVotedOptionId) return
    const votedOpt = localPoll.options.find(o => o.id === optionId)
    const updatedOptions = localPoll.options.map(opt =>
      opt.id === optionId ? { ...opt, votes: opt.votes + 1 } : opt
    )
    const updatedPoll: PollData = {
      ...localPoll,
      totalVotes: localPoll.totalVotes + 1,
      userVotedOptionId: optionId,
      options: updatedOptions
    }
    setLocalPoll(updatedPoll)
    trackUserActivity({
      actionType: 'POLL_VOTED',
      actionLabel: 'Voted in Poll',
      category: 'engagement',
      targetId: post.id,
      targetTitle: `Poll by ${resolvedAuthorName}`,
      details: `Voted "${votedOpt?.text || optionId}" on poll "${localPoll.question}"`,
      user: currentUser
    })
    if (onVotePoll) onVotePoll(post.id, optionId)
  }

  if (isDismissed) return null

  return (
    <article
      id={`connectln-post-${post.id}`}
      style={{ overflowAnchor: "none" }}
      className="overflow-visible rounded-none sm:rounded-xl border-y sm:border border-zinc-200/85 bg-white shadow-none sm:shadow-xs dark:border-zinc-800 dark:bg-zinc-900 transition-shadow"
    >
      {/* Celebration Banner Header if milestone */}
      {post.celebration && (() => {
        const rawBadge = String(post.celebration.badge || "").trim()
        const isShortEmojiBadge = rawBadge.length > 0 && rawBadge.length <= 4 && !/[a-zA-Z0-9]{2,}/.test(rawBadge)
        const fallbackIcon =
          post.celebration.type === "certificate"
            ? "🏅"
            : post.celebration.type === "new_job"
            ? "🎖️"
            : post.celebration.type === "anniversary"
            ? "✨"
            : "🎉"
        return (
          <div className="flex flex-wrap items-center gap-2 border-b border-amber-100 bg-gradient-to-r from-amber-50/85 to-emerald-50/75 px-3 sm:px-4 py-2 text-xs font-semibold text-amber-950 dark:border-amber-900/40 dark:from-amber-950/25 dark:to-emerald-950/20 dark:text-amber-200">
            <span className="text-sm leading-none shrink-0">{isShortEmojiBadge ? rawBadge : fallbackIcon}</span>
            {!isShortEmojiBadge && rawBadge && (
              <span className="inline-flex items-center rounded-full bg-amber-900/10 dark:bg-amber-400/15 px-2 py-0.5 text-[10px] font-bold tracking-tight text-amber-950 dark:text-amber-200 shrink-0">
                {rawBadge}
              </span>
            )}
            <span className="min-w-0 truncate">{post.celebration.headline}</span>
          </div>
        )
      })()}

      {/* Post Header — Clean WSJ / LinkedIn Editorial Header */}
      <div className="flex items-start justify-between px-3 sm:px-4 pt-3 sm:pt-3.5 pb-1.5">
        <div className="flex items-start gap-2.5 min-w-0">
          <div
            onClick={() =>
              onSelectMember?.({
                id: post.author.id,
                name: resolvedAuthorName,
                headline: resolvedAuthorHeadline,
                avatar: resolvedPostAuthorPic
              })
            }
            className="relative h-11 w-11 shrink-0 cursor-pointer group"
            title={`Open ${resolvedAuthorName}'s Workspace`}
          >
            <img
              src={resolvedPostAuthorPic}
              alt={resolvedAuthorName}
              onError={(e) => {
                e.currentTarget.src = generatePersonalSignatureAvatar({ name: resolvedAuthorName })
              }}
              className="h-11 w-11 rounded-full object-cover object-top border border-zinc-200 dark:border-zinc-700 transition-opacity group-hover:opacity-90"
            />
          </div>
          <div className="min-w-0">
            <div className="flex items-center gap-1.5 flex-wrap">
              <span
                onClick={() =>
                  onSelectMember?.({
                    id: post.author.id,
                    name: resolvedAuthorName,
                    headline: resolvedAuthorHeadline,
                    avatar: resolvedPostAuthorPic
                  })
                }
                className="font-semibold text-[14.5px] leading-[1.3] text-[#191919] hover:underline hover:text-[#0A66C2] cursor-pointer dark:text-zinc-100 inline-flex items-center gap-1"
                title={`Open ${resolvedAuthorName}'s Workspace`}
              >
                <span>{resolvedAuthorName}</span>
                <ShieldCheck className="h-3.5 w-3.5 text-[#666666] dark:text-zinc-300 shrink-0" />
              </span>
              {post.author.connectionDegree !== 'You' && onFollowToggle && (
                <button
                  onClick={() => {
                    setIsFollowing(!isFollowing)
                    onFollowToggle(post.author.id)
                  }}
                  className="flex items-center gap-1 text-[13px] font-semibold text-[#0A66C2] hover:bg-sky-50 px-2 py-0.5 rounded-full dark:hover:bg-sky-950/30 ml-0.5 cursor-pointer"
                >
                  {isFollowing ? (
                    <>
                      <UserCheck className="h-3.5 w-3.5" /> Following
                    </>
                  ) : (
                    <>
                      + Follow
                    </>
                  )}
                </button>
              )}
            </div>
            {resolvedAuthorHeadline && (
              <p style={{ fontWeight: 400 }} className="text-[12px] leading-[1.3] text-[#666666] truncate dark:text-zinc-400">
                {resolvedAuthorHeadline}
              </p>
            )}
            <div style={{ fontWeight: 400 }} className="flex items-center gap-1.5 flex-wrap text-[12px] leading-[1.3] text-[#666666] dark:text-zinc-400 mt-0.5">
              <span>{post.timestamp.replace(/\s*·\s*🌐\s*$/u, "").replace(/^Pulled\s+/i, "")}</span>
              <span>•</span>
              {post.visibility === 'Connections' ? (
                <Lock className="h-3 w-3 text-[#666666] dark:text-zinc-400" />
              ) : (
                <Globe className="h-3 w-3 text-[#666666] dark:text-zinc-400" />
              )}
              {(post.contentProvenance === 'ai_educational' ||
                post.id?.startsWith('gemini_original_post_') ||
                post.id?.startsWith('post_kling_')) && (
                <span
                  data-testid="studio-original-label"
                  className="inline-flex items-center gap-1 rounded-full bg-amber-50 dark:bg-amber-950/40 border border-amber-200/80 dark:border-amber-800/70 px-1.5 py-0.2 text-[10px] font-semibold text-amber-800 dark:text-amber-300"
                >
                  <ShieldCheck className="h-2.5 w-2.5" />
                  <span>ConnectLn Masterclass</span>
                </span>
              )}
              {(post.contentProvenance === 'public_api' || post.contentProvenance === 'authorized_rss') && (
                <span
                  data-testid="verified-source-label"
                  className="inline-flex items-center gap-1 rounded-full bg-sky-50 dark:bg-sky-950/40 border border-sky-200/80 dark:border-sky-800/70 px-1.5 py-0.2 text-[10px] font-semibold text-[#0A66C2] dark:text-sky-300"
                >
                  <span>{post.sourceLabel || 'Verified Source'}</span>
                </span>
              )}
            </div>
          </div>
        </div>

        {/* Right Controls: 3-Dots Action Menu + Dismiss (✕) */}
        <div className="relative flex items-center gap-0.5 shrink-0">
          <button
            onClick={() => setShowMenu(!showMenu)}
            className="rounded-full p-1.5 text-[#666666] hover:bg-zinc-100 dark:text-zinc-400 dark:hover:bg-zinc-800 cursor-pointer"
            title="More options"
          >
            <MoreHorizontal className="h-4 w-4" />
          </button>
          <button
            type="button"
            onClick={() => {
              if (isCurrentUserPost && onDeletePost) {
                setIsDismissed(true)
              } else {
                setIsDismissed(true)
              }
            }}
            className="rounded-full p-1.5 text-[#666666] hover:bg-zinc-100 dark:text-zinc-400 dark:hover:bg-zinc-800 cursor-pointer"
            title="Hide post"
          >
            <X className="h-4 w-4" />
          </button>

          {showMenu && (
            <>
              <div className="fixed inset-0 z-20" onClick={() => setShowMenu(false)} />
              <div className="absolute right-0 top-8 z-30 w-48 rounded-lg border border-zinc-200 bg-white p-1 shadow-lg dark:border-zinc-800 dark:bg-zinc-900 text-xs">
                <button
                  onClick={() => {
                    onToggleSave(post.id)
                    setShowMenu(false)
                  }}
                  className="flex w-full items-center gap-2 rounded-md px-3 py-2 text-zinc-700 hover:bg-zinc-100 dark:text-zinc-200 dark:hover:bg-zinc-800 cursor-pointer"
                >
                  <Bookmark className={`h-4 w-4 ${post.isSaved ? "fill-zinc-700 dark:fill-zinc-200 text-transparent" : ""}`} />
                  <span>{post.isSaved ? t("unsave_post", "Unsave post") : t("save_post", "Save post")}</span>
                </button>
                {isCurrentUserPost && onDeletePost && (
                  <button
                    onClick={() => {
                      onDeletePost(post.id)
                      setShowMenu(false)
                    }}
                    className="flex w-full items-center gap-2 rounded-md px-3 py-2 text-red-600 hover:bg-red-50 dark:text-red-400 dark:hover:bg-red-950/30 font-semibold cursor-pointer"
                  >
                    <span>🗑️ Delete post</span>
                  </button>
                )}
                <div className="my-1 border-t border-zinc-100 dark:border-zinc-800 pt-1">
                  <span className="px-3 py-0.5 text-[10px] uppercase font-bold text-zinc-400 block">Share Post</span>
                  <button
                    onClick={handleShareWhatsApp}
                    className="flex w-full items-center gap-2 rounded-md px-3 py-1.5 text-zinc-700 hover:bg-zinc-100 dark:text-zinc-200 dark:hover:bg-zinc-800"
                  >
                    <svg className="h-3.5 w-3.5 fill-current text-[#25D366] shrink-0" viewBox="0 0 24 24">
                      <path d="M12.031 6.172c-3.181 0-5.767 2.586-5.768 5.766-.001 1.298.38 2.27 1.019 3.287l-.582 2.128 2.182-.573c.978.58 1.911.928 3.145.929 3.178 0 5.767-2.587 5.768-5.766.001-3.187-2.575-5.77-5.764-5.771zm3.392 8.244c-.144.405-.837.774-1.17.824-.299.045-.677.063-1.092-.069-.252-.08-.575-.187-.988-.365-1.739-.751-2.874-2.502-2.961-2.617-.087-.116-.708-.94-.708-1.793s.448-1.273.607-1.446c.159-.173.346-.217.462-.217l.332.006c.106.005.249-.04.39.298.144.347.491 1.2.534 1.287.043.087.072.188.014.303-.058.116-.087.188-.173.289l-.26.303c-.087.087-.177.181-.076.354.101.173.449.741.964 1.201.662.591 1.221.774 1.394.86.173.086.275.072.376-.043.101-.116.433-.506.549-.68.116-.173.231-.145.39-.087s1.011.477 1.184.564.289.13.332.202c.043.072.043.419-.101.824z" />
                      <path d="M12 2C6.477 2 2 6.477 2 12c0 1.89.525 3.66 1.438 5.168L2.348 21.652l4.636-1.04A9.957 9.957 0 0012 22c5.523 0 10-4.477 10-10S17.523 2 12 2zm0 18.25c-1.63 0-3.14-.492-4.404-1.336l-.315-.21-2.753.618.63-2.683-.231-.328A8.212 8.212 0 013.75 12c0-4.549 3.701-8.25 8.25-8.25s8.25 3.701 8.25 8.25-3.701 8.25-8.25 8.25z" />
                    </svg>
                    <span>WhatsApp</span>
                  </button>
                  <button
                    onClick={handleShareFacebook}
                    className="flex w-full items-center gap-2 rounded-md px-3 py-1.5 text-zinc-700 hover:bg-zinc-100 dark:text-zinc-200 dark:hover:bg-zinc-800"
                  >
                    <svg className="h-3.5 w-3.5 fill-current text-[#1877F2] shrink-0" viewBox="0 0 24 24">
                      <path d="M24 12.073c0-6.627-5.373-12-12-12s-12 5.373-12 12c0 5.99 4.388 10.954 10.125 11.854v-8.385H7.078v-3.47h3.047V9.43c0-3.007 1.792-4.669 4.533-4.669 1.312 0 2.686.235 2.686.235v2.953H15.83c-1.491 0-1.956.925-1.956 1.874v2.25h3.328l-.532 3.47h-2.796v8.385C19.612 23.027 24 18.062 24 12.073z" />
                    </svg>
                    <span>Facebook</span>
                  </button>
                  <button
                    onClick={handleShareTwitter}
                    className="flex w-full items-center gap-2 rounded-md px-3 py-1.5 text-zinc-700 hover:bg-zinc-100 dark:text-zinc-200 dark:hover:bg-zinc-800"
                  >
                    <span className="font-black text-xs">𝕏</span>
                    <span>Post on 𝕏</span>
                  </button>
                  <button
                    onClick={handleShareInstagram}
                    className="flex w-full items-center gap-2 rounded-md px-3 py-1.5 text-zinc-700 hover:bg-zinc-100 dark:text-zinc-200 dark:hover:bg-zinc-800"
                  >
                    <svg className="h-3.5 w-3.5 fill-current text-[#E1306C] shrink-0" viewBox="0 0 24 24">
                      <path d="M12 2.163c3.204 0 3.584.012 4.85.07 3.252.148 4.771 1.691 4.919 4.919.058 1.265.069 1.645.069 4.849 0 3.205-.012 3.584-.069 4.849-.149 3.225-1.664 4.771-4.919 4.919-1.266.058-1.644.07-4.85.07-3.204 0-3.584-.012-4.849-.07-3.26-.149-4.771-1.699-4.919-4.92-.058-1.265-.07-1.644-.07-4.849 0-3.204.013-3.583.07-4.849.149-3.227 1.664-4.771 4.919-4.919 1.266-.057 1.645-.069 4.849-.069zm0-2.163c-3.259 0-3.667.014-4.947.072-4.358.2-6.78 2.618-6.98 6.98-.059 1.281-.073 1.689-.073 4.948 0 3.259.014 3.668.072 4.948.2 4.358 2.618 6.78 6.98 6.98 1.281.058 1.689.072 4.948.072 3.259 0 3.668-.014 4.948-.072 4.354-.2 6.782-2.618 6.979-6.98.059-1.28.073-1.689.073-4.948 0-3.259-.014-3.667-.072-4.947-.196-4.354-2.617-6.78-6.979-6.98-1.281-.059-1.69-.073-4.949-.073zm0 5.838c-3.403 0-6.162 2.759-6.162 6.162s2.759 6.163 6.162 6.163 6.162-2.759 6.162-6.163c0-3.403-2.759-6.162-6.162-6.162zm0 10.162c-2.209 0-4-1.79-4-4 0-2.209 1.791-4 4-4s4 1.791 4 4c0 2.21-1.791 4-4 4zm6.406-11.845c-.796 0-1.441.645-1.441 1.44s.645 1.44 1.441 1.44c.795 0 1.439-.645 1.439-1.44s-.644-1.44-1.439-1.44z" />
                    </svg>
                    <span>Instagram</span>
                  </button>
                  <button
                    onClick={handleShareLinkedIn}
                    className="flex w-full items-center gap-2 rounded-md px-3 py-1.5 text-zinc-700 hover:bg-zinc-100 dark:text-zinc-200 dark:hover:bg-zinc-800"
                  >
                    <span className="text-[#0A66C2] font-black text-xs">in</span>
                    <span>LinkedIn</span>
                  </button>
                  <button
                    onClick={handleCopyLink}
                    className="flex w-full items-center gap-2 rounded-md px-3 py-1.5 text-zinc-700 hover:bg-zinc-100 dark:text-zinc-200 dark:hover:bg-zinc-800"
                  >
                    <Share2 className="h-3.5 w-3.5" />
                    <span>{copiedLink ? t("link_copied", "Link copied!") : t("copy_link", "Copy link")}</span>
                  </button>
                  <button
                    onClick={() => {
                      setShowMenu(false)
                      setShowShareModal(true)
                    }}
                    className="flex w-full items-center gap-2 rounded-md px-3 py-1.5 font-semibold text-[#0A66C2] hover:bg-sky-50 dark:text-sky-300 dark:hover:bg-sky-950/30 cursor-pointer"
                  >
                    <Send className="h-3.5 w-3.5" />
                    <span>Send to ConnectLn Member</span>
                  </button>
                </div>
              </div>
            </>
          )}
        </div>
      </div>

      {/* Post Text Content — LinkedIn 14px Regular #191919 (hidden when rendering full Keepsake Stationery Card or link-only Desk Note PNG Card below) */}
      {(() => {
        const isKeepsakeHidden =
          post.media?.type === "image" &&
          (post.hashtags?.some((h) => /keepsake/i.test(String(h))) ||
            post.media?.url?.includes("connectln-cards") ||
            post.media?.url?.includes("/cards/") ||
            post.author?.headline?.toLowerCase().includes("keepsake") ||
            post.content?.includes("#ConnectLnKeepsake"))
        if (isKeepsakeHidden) return null

        const isDeskNoteCardPost =
          post.media?.type === "image" &&
          Boolean(post.media?.url?.includes("desk-note.app/api/share/card"))

        // For Desk Note PNG cards, strip raw desk-note.app URLs / boilerplate so ONLY the user's own thoughts (if any) appear above the PNG card
        const cleanedDeskNoteText = isDeskNoteCardPost
          ? (displayedContent || "")
              .replace(/Read inside Desk Note My News:\s*https?:\/\/\S+/gi, "")
              .replace(/https?:\/\/(?:www\.)?desk-note\.app\S*/gi, "")
              .replace(/\n{3,}/g, "\n\n")
              .trim()
          : displayedContent

        if (!cleanedDeskNoteText.trim()) return null

        return (
      <div
        style={{ fontWeight: 400 }}
        className="px-4 py-2 text-[14px] leading-[1.42857] text-[#191919] dark:text-zinc-100 whitespace-pre-line"
      >
        {cleanedDeskNoteText}
        {!isDeskNoteCardPost && isLongText && !isExpanded && (
          <button
            onClick={() => setIsExpanded(true)}
            style={{ fontWeight: 400 }}
            className="ml-1 text-[#666666] hover:text-[#0A66C2] hover:underline focus:outline-none cursor-pointer"
          >
            {t("see_more", "...more")}
          </button>
        )}

        {/* ConnectLn-style Translation Toggle */}
        {language !== "en" && translationResult.isTranslated && (
          <div className="pt-1.5 flex items-center gap-1.5 text-[11px]">
            <Globe className="h-3 w-3 text-[#0A66C2] dark:text-sky-400 shrink-0" />
            <button
              type="button"
              onClick={() => setShowTranslation(!showTranslation)}
              className="font-bold text-[#0A66C2] dark:text-sky-400 hover:underline cursor-pointer"
            >
              {showTranslation
                ? t("see_original", "See original")
                : t("see_translation", "See translation")}
            </button>
            <span className="text-zinc-400">·</span>
            <span className="text-[10px] text-zinc-500 dark:text-zinc-400">
              {showTranslation ? `${t("translated_by", "Translated")} (${language.toUpperCase()})` : "English"}
            </span>
          </div>
        )}
      </div>
        )
      })()}

      {/* Hashtags (Shown cleanly when expanded or on text-only posts so video posts stay clean like WSJ) */}
      {post.hashtags && post.hashtags.length > 0 && (isExpanded || !post.media) && (
        <div className="flex flex-wrap gap-1.5 px-4 pb-2 text-xs font-semibold text-[#0A66C2]">
          {post.hashtags
            .filter((tag) => tag.toLowerCase() !== "#adminmediasync")
            .map((tag, idx) => (
              <span key={idx} className="hover:underline cursor-pointer">
                {tag}
              </span>
            ))}
        </div>
      )}

      {/* 0. CELEBRATION MILESTONE HERO BANNER (When post is a Celebration without separate media) */}
      {post.celebration && !post.media && (() => {
        const rawBadge = String(post.celebration.badge || "").trim()
        const isShortEmojiBadge = rawBadge.length > 0 && rawBadge.length <= 4 && !/[a-zA-Z0-9]{2,}/.test(rawBadge)
        const emblemIcon = isShortEmojiBadge
          ? rawBadge
          : post.celebration.type === "certificate"
          ? "🏅"
          : post.celebration.type === "new_job"
          ? "🎖️"
          : post.celebration.type === "anniversary"
          ? "✨"
          : "🎉"
        return (
          <div className="mx-4 my-2 overflow-hidden rounded-xl border border-emerald-200/90 dark:border-emerald-800/70 bg-gradient-to-br from-emerald-50 via-teal-50/60 to-amber-50/60 dark:from-emerald-950/40 dark:via-zinc-900 dark:to-amber-950/20 px-5 py-6 text-center shadow-2xs">
            <div className="mx-auto mb-3 flex h-14 w-14 items-center justify-center rounded-2xl bg-white dark:bg-zinc-800 border border-emerald-200 dark:border-emerald-700 text-2xl leading-none shadow-xs">
              {emblemIcon}
            </div>
            <div className="flex flex-col items-center gap-2">
              <div className="flex flex-wrap items-center justify-center gap-1.5">
                <span className="inline-block rounded-full bg-emerald-600/10 dark:bg-emerald-500/20 border border-emerald-500/30 px-2.5 py-0.5 text-[10px] font-extrabold uppercase tracking-wider text-emerald-800 dark:text-emerald-300">
                  Verified Milestone Celebration
                </span>
                {!isShortEmojiBadge && rawBadge && (
                  <span className="inline-block rounded-full bg-white/95 dark:bg-zinc-800/90 border border-emerald-300/70 dark:border-emerald-700/60 px-2.5 py-0.5 text-[10px] font-bold text-zinc-800 dark:text-zinc-200 shadow-2xs">
                    {rawBadge}
                  </span>
                )}
              </div>
              <h3 className="text-sm sm:text-base font-extrabold text-zinc-900 dark:text-zinc-100 leading-snug max-w-lg mx-auto">
                {post.celebration.headline}
              </h3>
              <p className="text-[11px] font-medium text-zinc-600 dark:text-zinc-400 max-w-lg mx-auto">
                {resolvedAuthorName} · {resolvedAuthorHeadline}
              </p>
            </div>
          </div>
        )
      })()}

      {/* 1. INTERACTIVE POLL BLOCK (If post has poll) */}
      {localPoll && (
        <div className="mx-4 my-2 rounded-xl border border-zinc-200 bg-zinc-50/60 p-4 dark:border-zinc-800 dark:bg-zinc-800/40">
          <div className="mb-3 flex items-center justify-between">
            <h4 className="font-bold text-xs sm:text-sm text-zinc-900 dark:text-zinc-100">
              {localPoll.question}
            </h4>
            <span className="text-[11px] font-semibold text-zinc-500 dark:text-zinc-400">
              {localPoll.timeRemaining}
            </span>
          </div>

          <div className="space-y-2.5">
            {localPoll.options.map((option) => {
              const hasVoted = Boolean(localPoll.userVotedOptionId)
              const isSelected = localPoll.userVotedOptionId === option.id
              const percentage = localPoll.totalVotes > 0
                ? Math.round((option.votes / localPoll.totalVotes) * 100)
                : 0

              return (
                <div key={option.id} className="relative">
                  {hasVoted ? (
                    <div className="relative overflow-hidden rounded-lg border border-zinc-300 bg-white py-2.5 px-3 dark:border-zinc-700 dark:bg-zinc-800">
                      {/* Percentage Bar */}
                      <div
                        className={`absolute left-0 top-0 bottom-0 transition-all duration-500 ${
                          isSelected ? "bg-sky-100 dark:bg-sky-950/60" : "bg-zinc-100 dark:bg-zinc-700/40"
                        }`}
                        style={{ width: `${percentage}%` }}
                      />
                      <div className="relative z-10 flex items-center justify-between text-xs font-medium text-zinc-900 dark:text-zinc-100">
                        <span className="flex items-center gap-1.5 truncate">
                          {isSelected && <Check className="h-3.5 w-3.5 text-[#0A66C2] shrink-0" />}
                          <span className={isSelected ? "font-bold text-[#0A66C2]" : ""}>{option.text}</span>
                        </span>
                        <span className="font-bold ml-2 shrink-0">{percentage}%</span>
                      </div>
                    </div>
                  ) : (
                    <button
                      onClick={() => handleVote(option.id)}
                      className="w-full rounded-lg border border-zinc-300 bg-white py-2 px-3 text-left text-xs font-semibold text-zinc-700 hover:border-[#0A66C2] hover:bg-sky-50/50 hover:text-[#0A66C2] transition-all dark:border-zinc-700 dark:bg-zinc-800 dark:text-zinc-200 dark:hover:border-sky-500"
                    >
                      {option.text}
                    </button>
                  )}
                </div>
              )
            })}
          </div>

          <div className="mt-3 flex items-center justify-between text-[11px] text-zinc-400">
            <span>{localPoll.totalVotes.toLocaleString()} votes cast</span>
            {localPoll.userVotedOptionId && (
              <span className="font-semibold text-emerald-600">✓ Vote recorded</span>
            )}
          </div>
        </div>
      )}

      {/* 2. DOCUMENT / MULTI-PAGE SLIDER (If post is document) */}
      {post.document && (
        <div className="relative mx-4 my-2 overflow-hidden rounded-xl border border-zinc-200 bg-zinc-900 text-white shadow-md dark:border-zinc-800">
          <div className="flex items-center justify-between gap-2 bg-zinc-950 px-4 py-2 text-xs border-b border-zinc-800">
            <span className="flex items-center gap-1.5 font-semibold text-zinc-300 truncate">
              <FileText className="h-4 w-4 text-[#0A66C2] shrink-0" />
              <span className="truncate">{post.document.title}</span>
              {post.document.fileSize && (
                <span className="rounded bg-zinc-800 px-1.5 py-0.5 text-[10px] text-zinc-400 shrink-0">
                  {post.document.fileSize}
                </span>
              )}
            </span>
            <div className="flex items-center gap-2 shrink-0">
              <button
                type="button"
                onClick={() => {
                  if (typeof window === "undefined" || !post.document) return
                  if (post.document.fileUrl) {
                    const a = document.createElement("a")
                    a.href = post.document.fileUrl
                    a.download = post.document.title || "ConnectLn_Document"
                    document.body.appendChild(a)
                    a.click()
                    document.body.removeChild(a)
                    return
                  }
                  const docText = [
                    `====================================================================`,
                    `CONNECTLN SPECIFICATION DOCUMENT: ${post.document.title}`,
                    `Author: ${resolvedAuthorName} (${resolvedAuthorHeadline})`,
                    `====================================================================`,
                    ``,
                    ...post.document.slides.map(
                      (s) => `[Slide ${s.slideNumber} — ${s.visualTag || "SECTION"}]\n${s.title}\n${s.content}\n`
                    )
                  ].join("\n")
                  const blob = new Blob([docText], { type: "text/plain;charset=utf-8" })
                  const url = URL.createObjectURL(blob)
                  const a = document.createElement("a")
                  a.href = url
                  a.download = (post.document.title || "ConnectLn_Document").replace(/\.pdf$/i, "") + ".txt"
                  document.body.appendChild(a)
                  a.click()
                  document.body.removeChild(a)
                  URL.revokeObjectURL(url)
                }}
                className="rounded-full bg-[#0A66C2] hover:bg-[#004182] px-2.5 py-0.5 text-[10px] font-bold text-white transition-colors cursor-pointer"
              >
                ⬇ Download
              </button>
              <span className="text-zinc-400 font-mono">
                {currentSlideIndex + 1} / {post.document.totalPages}
              </span>
            </div>
          </div>

          {/* Slide Content Box */}
          <div className={`p-8 min-h-[220px] flex flex-col justify-between bg-gradient-to-br ${
            post.document.slides[currentSlideIndex]?.bgColor || "from-blue-600 to-indigo-900"
          }`}>
            <div>
              <span className="inline-block rounded-full bg-black/40 px-2.5 py-0.5 text-[10px] font-bold tracking-wider text-sky-200 backdrop-blur-xs">
                {post.document.slides[currentSlideIndex]?.visualTag || "SLIDE"}
              </span>
              <h3 className="mt-3 text-lg font-bold text-white leading-snug">
                {post.document.slides[currentSlideIndex]?.title}
              </h3>
              <p className="mt-2 text-xs sm:text-sm text-zinc-100 leading-relaxed max-w-lg">
                {post.document.slides[currentSlideIndex]?.content}
              </p>
            </div>

            {/* Slide Navigation Buttons */}
            <div className="mt-6 flex items-center justify-between pt-4 border-t border-white/10">
              <button
                onClick={() => setCurrentSlideIndex(Math.max(0, currentSlideIndex - 1))}
                disabled={currentSlideIndex === 0}
                className="flex items-center gap-1 rounded-full bg-black/40 px-3 py-1 text-xs font-semibold text-white backdrop-blur-xs hover:bg-black/70 disabled:opacity-30 disabled:cursor-not-allowed"
              >
                <ChevronLeft className="h-3.5 w-3.5" /> Previous
              </button>
              <div className="flex gap-1.5">
                {post.document.slides.map((_, sIdx) => (
                  <span
                    key={sIdx}
                    onClick={() => setCurrentSlideIndex(sIdx)}
                    className={`h-1.5 rounded-full cursor-pointer transition-all ${
                      sIdx === currentSlideIndex ? "w-6 bg-white" : "w-1.5 bg-white/40"
                    }`}
                  />
                ))}
              </div>
              <button
                onClick={() => setCurrentSlideIndex(Math.min(post.document!.totalPages - 1, currentSlideIndex + 1))}
                disabled={currentSlideIndex === post.document.totalPages - 1}
                className="flex items-center gap-1 rounded-full bg-black/40 px-3 py-1 text-xs font-semibold text-white backdrop-blur-xs hover:bg-black/70 disabled:opacity-30 disabled:cursor-not-allowed"
              >
                Next <ChevronRight className="h-3.5 w-3.5" />
              </button>
            </div>
          </div>
        </div>
      )}

      {/* 3. QUOTE REPOST EMBED BLOCK */}
      {post.quotedPost && (
        <div className="mx-4 my-2 rounded-xl border border-zinc-200 bg-zinc-50 p-3.5 dark:border-zinc-800 dark:bg-zinc-800/40">
          <div className="flex items-start gap-2.5">
            <img
              src={post.quotedPost.authorAvatar}
              alt={post.quotedPost.authorName}
              className="h-8 w-8 rounded-full object-cover shrink-0"
            />
            <div className="min-w-0">
              <p className="font-bold text-xs text-zinc-900 dark:text-zinc-100">
                {post.quotedPost.authorName}
              </p>
              <p className="text-[11px] text-zinc-500 truncate dark:text-zinc-400">
                {post.quotedPost.authorHeadline}
              </p>
              <p className="text-[10px] text-zinc-400">{post.quotedPost.timestamp}</p>
            </div>
          </div>
          <p className="mt-2 text-xs text-zinc-700 dark:text-zinc-300 leading-normal line-clamp-3">
            {post.quotedPost.content}
          </p>
        </div>
      )}

      {/* 4. EMBEDDED PRODUCT DISCOVERY CARD */}
      {post.embeddedProduct && (
        <div className="mx-4 my-3 overflow-hidden rounded-2xl border border-zinc-200 dark:border-zinc-800 bg-zinc-50/80 dark:bg-zinc-800/40 p-4 sm:p-5 text-zinc-900 dark:text-zinc-100 shadow-xs">
          <div className="flex flex-col sm:flex-row sm:items-start justify-between gap-3">
            <div className="flex items-start gap-3">
              <div className="flex h-12 w-12 items-center justify-center rounded-xl bg-blue-100 dark:bg-blue-950/60 text-[#0A66C2] dark:text-sky-300 text-2xl shadow-xs shrink-0 border border-blue-200 dark:border-blue-800">
                {post.embeddedProduct.icon}
              </div>
              <div className="space-y-1">
                <div className="flex items-center gap-2 flex-wrap">
                  <h4 className="font-bold text-sm sm:text-base text-zinc-900 dark:text-zinc-100">
                    {post.embeddedProduct.name}
                  </h4>
                  <span className="rounded-full bg-blue-50 dark:bg-blue-950/60 px-2 py-0.5 text-[10px] font-semibold text-[#0A66C2] dark:text-sky-300 border border-blue-200 dark:border-blue-800">
                    {post.embeddedProduct.badge}
                  </span>
                </div>
                <p className="text-xs font-medium text-zinc-600 dark:text-zinc-400">
                  {post.embeddedProduct.tagline}
                </p>
                <div className="flex items-center gap-3 text-xs text-zinc-500 dark:text-zinc-400 pt-0.5">
                  <span className="font-bold text-emerald-600 dark:text-emerald-400">
                    {post.embeddedProduct.pricing}
                  </span>
                  {post.embeddedProduct.rating && (
                    <span className="flex items-center gap-1 text-amber-600 dark:text-amber-400 font-semibold">
                      <Star className="h-3 w-3 fill-amber-500 text-amber-500" />
                      {post.embeddedProduct.rating} ({post.embeddedProduct.reviewsCount} reviews)
                    </span>
                  )}
                </div>
              </div>
            </div>
          </div>

          <p className="text-xs text-zinc-600 dark:text-zinc-400 leading-relaxed mt-3">
            {post.embeddedProduct.description}
          </p>

          {/* Key Features Checklist */}
          {post.embeddedProduct.keyFeatures && (
            <div className="grid grid-cols-1 sm:grid-cols-2 gap-1.5 pt-3 pb-1 border-t border-zinc-200 dark:border-zinc-700/60 mt-3">
              {post.embeddedProduct.keyFeatures.map((feat, idx) => (
                <div key={idx} className="flex items-center gap-1.5 text-[11px] text-zinc-700 dark:text-zinc-300">
                  <Check className="h-3 w-3 text-emerald-600 dark:text-emerald-400 shrink-0" />
                  <span className="truncate">{feat}</span>
                </div>
              ))}
            </div>
          )}

          {/* 6-ACTION PRODUCT DISCOVERY ENGINE BAR */}
          <div className="mt-4 pt-3 border-t border-zinc-200 dark:border-zinc-700/60 grid grid-cols-2 sm:grid-cols-3 lg:grid-cols-6 gap-1.5">
            {/* 1. View Product */}
            <button
              type="button"
              onClick={() => setActiveProductModal('view')}
              className="rounded-lg bg-white dark:bg-zinc-800 hover:bg-zinc-100 dark:hover:bg-zinc-700 py-1.5 px-2 text-[11px] font-semibold text-zinc-800 dark:text-zinc-200 transition-colors flex items-center justify-center gap-1 border border-zinc-200 dark:border-zinc-700 shadow-2xs cursor-pointer"
              title="View Product Overview"
            >
              <Eye className="h-3.5 w-3.5 text-[#0A66C2]" />
              <span>View</span>
            </button>

            {/* 2. Demo */}
            {post.embeddedProduct.demoUrl ? (
              <a
                href={post.embeddedProduct.demoUrl}
                target="_blank"
                rel="noreferrer"
                className="rounded-lg bg-white dark:bg-zinc-800 hover:bg-zinc-100 dark:hover:bg-zinc-700 py-1.5 px-2 text-[11px] font-semibold text-zinc-800 dark:text-zinc-200 transition-colors flex items-center justify-center gap-1 border border-zinc-200 dark:border-zinc-700 shadow-2xs"
                title="Live Sandbox Demo"
              >
                <Play className="h-3.5 w-3.5 text-emerald-600" />
                <span>Demo</span>
              </a>
            ) : (
              <button
                type="button"
                onClick={() => setActiveProductModal('demo')}
                className="rounded-lg bg-white dark:bg-zinc-800 hover:bg-zinc-100 dark:hover:bg-zinc-700 py-1.5 px-2 text-[11px] font-semibold text-zinc-800 dark:text-zinc-200 transition-colors flex items-center justify-center gap-1 border border-zinc-200 dark:border-zinc-700 shadow-2xs cursor-pointer"
              >
                <Play className="h-3.5 w-3.5 text-emerald-600" />
                <span>Demo</span>
              </button>
            )}

            {/* 3. Documentation */}
            <a
              href={post.embeddedProduct.docsUrl || "https://portal.expediteconsults.com"}
              target="_blank"
              rel="noreferrer"
              className="rounded-lg bg-white dark:bg-zinc-800 hover:bg-zinc-100 dark:hover:bg-zinc-700 py-1.5 px-2 text-[11px] font-semibold text-zinc-800 dark:text-zinc-200 transition-colors flex items-center justify-center gap-1 border border-zinc-200 dark:border-zinc-700 shadow-2xs"
              title="Technical Docs & Architecture"
            >
              <BookOpen className="h-3.5 w-3.5 text-amber-600" />
              <span>Docs</span>
            </a>

            {/* 4. Pricing */}
            <button
              type="button"
              onClick={() => setActiveProductModal('pricing')}
              className="rounded-lg bg-white dark:bg-zinc-800 hover:bg-zinc-100 dark:hover:bg-zinc-700 py-1.5 px-2 text-[11px] font-semibold text-zinc-800 dark:text-zinc-200 transition-colors flex items-center justify-center gap-1 border border-zinc-200 dark:border-zinc-700 shadow-2xs cursor-pointer"
              title="View Pricing & Plans"
            >
              <DollarSign className="h-3.5 w-3.5 text-teal-600" />
              <span>Pricing</span>
            </button>

            {/* 5. Start Trial */}
            <button
              type="button"
              onClick={() => {
                const key = 'TRIAL-EXP-' + Math.random().toString(36).substring(2, 6).toUpperCase() + '-2026'
                setTrialKey(key)
                setActiveProductModal('trial')
              }}
              className="rounded-lg bg-[#0A66C2] hover:bg-[#004182] py-1.5 px-2 text-[11px] font-semibold text-white transition-colors flex items-center justify-center gap-1 shadow-2xs cursor-pointer"
              title="Generate Instant 14-Day Trial License"
            >
              <Zap className="h-3.5 w-3.5" />
              <span>Trial</span>
            </button>

            {/* 6. Buy / License */}
            <a
              href={post.embeddedProduct.buyUrl || "https://portal.expediteconsults.com"}
              target="_blank"
              rel="noreferrer"
              className="rounded-lg bg-emerald-600 hover:bg-emerald-700 py-1.5 px-2 text-[11px] font-semibold text-white transition-colors flex items-center justify-center gap-1 shadow-2xs"
              title="Buy Commercial License"
            >
              <ShoppingBag className="h-3.5 w-3.5" />
              <span>Buy</span>
            </a>
          </div>
        </div>
      )}

      {/* LinkedIn-Style Full-Width Edge-to-Edge Image, Framed Poster, WSJ Podium, News Portrait & Companion Video Card */}
      {post.media && post.media.type === 'image' && (
        <div className="my-2 w-full overflow-hidden border-y border-zinc-200 dark:border-zinc-800 bg-zinc-50 dark:bg-zinc-900">
          {/* Optional Photo / Companion Video / Live 3D (.3DS) Switcher Pill Bar */}
          {post.media.youtubeId && (
            <div className="flex flex-wrap items-center justify-between gap-2 px-4 py-2 bg-zinc-100/90 dark:bg-zinc-800/90 border-b border-zinc-200 dark:border-zinc-700 text-xs">
              <span className="font-semibold text-zinc-600 dark:text-zinc-300 flex items-center gap-1.5">
                <Play className="h-3.5 w-3.5 text-[#0A66C2]" />
                <span>Photo Card · Live Video · 3D (.3DS)</span>
              </span>
              <div className="flex items-center gap-1.5">
                <button
                  type="button"
                  onClick={() => {
                    setCompanion3DMode((prev) => !prev)
                    setWatchCompanionVideo(false)
                  }}
                  className={`rounded-full px-3 py-1 text-[11px] font-bold transition-colors cursor-pointer ${
                    companion3DMode
                      ? "bg-violet-600 text-white"
                      : "bg-zinc-900 hover:bg-zinc-800 text-sky-300"
                  }`}
                >
                  {companion3DMode ? "📷 Photo Card" : "🧊 3D (.3DS)"}
                </button>
                <button
                  type="button"
                  onClick={() => {
                    setWatchCompanionVideo((prev) => !prev)
                    setCompanion3DMode(false)
                  }}
                  className="rounded-full bg-[#0A66C2] hover:bg-[#004182] px-3 py-1 text-[11px] font-bold text-white transition-colors cursor-pointer"
                >
                  {watchCompanionVideo ? "📷 View Photo Card" : `🎬 Watch Video (${post.media.duration || "3:45"})`}
                </button>
              </div>
            </div>
          )}

          {companion3DMode && post.media.youtubeId ? (
            <div className="w-full bg-[#070B14]">
              <ConnectLnVideoTo3DStudio
                compactInline={true}
                initialPresetId={matchProfession3DPresetId(
                  `${post.media.title || ""} ${resolvedAuthorHeadline || ""} ${post.content || ""}`
                )}
                sourceVideoTitle={post.media.title || "ConnectLn Briefing"}
                sourceVideoSubtitle={resolvedAuthorHeadline}
                onSwitchTo2DVideo={() => {
                  setCompanion3DMode(false)
                  setWatchCompanionVideo(true)
                }}
              />
            </div>
          ) : watchCompanionVideo && post.media.youtubeId ? (
            <div className="w-full bg-black">
              <ConnectLnStudioPlayer
                youtubeId={post.media.youtubeId}
                title={post.media.title || "ConnectLn Video Briefing"}
                serialPlate={post.media.serialPlate || "CLN-FEED"}
                speaker={resolvedAuthorName}
                durationLabel={post.media.duration || "3:45"}
                sourceLanguage={post.media.sourceLanguage}
                sourceLanguageLabel={post.media.sourceLanguageLabel}
                onExclusiveStop={() => setWatchCompanionVideo(false)}
                className="w-full"
              />
            </div>
          ) : post.media.visualStyle === 'poster_frame' ? (
            /* 1. FISHER INVESTMENTS RED-FRAMED POSTER FORMAT (Matches Screenshot 1: "7 Income Streams") */
            <div className="w-full bg-white p-3 sm:p-4 border-[10px] border-[#E10600]">
              <div className="rounded-sm bg-gradient-to-b from-sky-50/70 via-white to-white p-4 sm:p-6 space-y-4">
                <div className="flex items-start justify-between gap-3">
                  <div className="flex items-center gap-2">
                    <span className="text-3xl sm:text-4xl leading-none select-none">🇺🇸</span>
                    <span className="rounded bg-red-50 border border-red-200 px-2 py-0.5 text-[10px] font-extrabold uppercase tracking-wider text-[#E10600]">
                      {post.media.mastheadText || "2026 EXECUTIVE GUIDE"}
                    </span>
                  </div>
                  {post.media.sealText && (
                    <span className="rounded-full bg-zinc-900 px-2.5 py-1 text-[10px] font-black text-white uppercase tracking-wider">
                      {post.media.sealText}
                    </span>
                  )}
                </div>

                <div className="space-y-1">
                  <h3 className="text-2xl sm:text-3xl font-black tracking-tight text-zinc-950 leading-tight">
                    {post.media.overlayTitle || "7 Income & Contract Streams"}
                  </h3>
                  <p className="text-sm sm:text-base font-medium text-zinc-700 leading-snug">
                    {post.media.overlaySubtitle || "to Help Verified Professionals & Practice Owners Build $1,000,000+ Portfolios"}
                  </p>
                </div>

                <div className="relative w-full h-64 sm:h-80 rounded-md overflow-hidden border border-zinc-200 shadow-xs">
                  <img
                    src={post.media.url}
                    alt={post.media.title || "Poster visual"}
                    className="w-full h-full object-cover"
                  />
                </div>

                <div className="pt-1 text-center">
                  <span className="font-serif text-sm sm:text-base font-bold tracking-[0.2em] uppercase text-emerald-900">
                    {post.media.brandName || "EXPEDITE & CONNECTLN ADVISORY®"}
                  </span>
                </div>
              </div>
            </div>
          ) : post.media.visualStyle === 'editorial_podium' ? (
            /* 2. FORBES / LINKEDIN SIGNATURE EDITORIAL PHOTO CARD (Full-bleed portrait + bold white serif headline + solid black category/brand footer) */
            <div data-testid="feed-forbes-editorial-card" className="group/editorial w-full overflow-hidden bg-[#090B10]">
              <div className="relative w-full aspect-[4/4.1] sm:aspect-[16/10.5] max-h-[560px] overflow-hidden bg-zinc-950">
                <img
                  src={post.media.url}
                  alt={post.media.overlayTitle || post.media.title || "Editorial briefing"}
                  onError={(e) => {
                    const img = e.currentTarget
                    if (!img.dataset.fallbackApplied) {
                      img.dataset.fallbackApplied = "1"
                      img.src = "https://images.unsplash.com/photo-1504307651254-35680f356dfd?w=1200&auto=format&fit=crop&q=85"
                    }
                  }}
                  className="w-full h-full object-cover object-center block transition-transform duration-700 ease-out group-hover/editorial:scale-[1.02]"
                />
                <div className="absolute inset-x-0 bottom-0 h-[56%] bg-gradient-to-t from-[#090B10] via-black/55 via-45% to-transparent pointer-events-none" />
                <div className="absolute inset-x-0 bottom-0 px-4 sm:px-6 pb-4 pt-12 space-y-2">
                  <div className="h-[2.5px] w-10 rounded-full bg-amber-400/95 shadow-xs" />
                  <h3
                    style={{
                      fontFamily: "Georgia, 'Times New Roman', Times, serif",
                      color: "#FFFFFF",
                    }}
                    className="text-[22px] sm:text-[29px] font-bold leading-[1.14] tracking-[-0.015em] line-clamp-3 drop-shadow-[0_2px_10px_rgba(0,0,0,0.65)]"
                  >
                    {post.media.overlayTitle || post.media.title}
                  </h3>
                </div>
              </div>
              <div className="bg-[#090B10] px-4 sm:px-6 py-2.5 flex items-center justify-between gap-3 border-t border-white/10">
                <span className="text-[12px] sm:text-[13px] font-medium text-zinc-300 tracking-wide truncate">
                  {post.feedSubCategory || post.media.overlaySubtitle || "Editorial"}
                </span>
                <span className="inline-flex items-center gap-1.5 shrink-0">
                  <img
                    src="/brand/connectln-icon-256.png"
                    alt="ConnectLn"
                    className="h-4.5 w-4.5 rounded-xs object-cover shrink-0"
                  />
                  <span
                    style={{
                      fontFamily: "Georgia, 'Times New Roman', Times, serif",
                      color: "#FFFFFF",
                    }}
                    className="text-[16px] sm:text-[19px] font-bold tracking-tight leading-none"
                  >
                    {post.media.brandName || "ConnectLn"}
                  </span>
                </span>
              </div>
            </div>
          ) : post.media.visualStyle === 'news_portrait' ? (
            /* 3. KENYA TIMES / ICJ JUDGE PORTRAIT NEWS CARD (Matches Screenshot 3: "NEWS" Red Pill + Dark Box) */
            <div className="relative w-full aspect-[16/10] sm:aspect-[16/9] max-h-[560px] overflow-hidden bg-zinc-950 border-b-[6px] border-[#E10600]">
              <img
                src={post.media.url}
                alt={post.media.title || "Featured portrait"}
                className="w-full h-full object-cover"
              />
              <div className="absolute inset-0 bg-gradient-to-t from-black/85 via-black/15 to-black/35" />

              {/* Top Left Emblem & Top Right Masthead + Date */}
              <div className="absolute top-4 left-4 right-4 flex items-start justify-between gap-3">
                <div className="h-12 w-12 rounded-full bg-black/85 border-2 border-[#E10600] flex items-center justify-center text-white font-serif font-black text-lg shadow-lg">
                  {post.media.brandName?.slice(0, 1) || "C"}
                </div>
                <div className="text-right text-white drop-shadow-sm">
                  <p className="font-serif text-base sm:text-xl font-black tracking-wide">
                    {post.media.mastheadText || "The ConnectLn Times"}
                  </p>
                  <p className="text-[11px] sm:text-xs font-extrabold uppercase tracking-widest text-zinc-200">
                    {post.media.overlaySubtitle || "NOV 04, 2026"}
                  </p>
                </div>
              </div>

              {/* Middle-Right Official Seal Badge */}
              {post.media.sealText && (
                <div className="absolute right-5 top-1/3 h-16 w-16 sm:h-20 sm:w-20 rounded-full bg-white/95 text-[#0A66C2] border-2 border-sky-200 shadow-xl flex flex-col items-center justify-center p-1 text-center">
                  <span className="text-xs sm:text-sm font-black leading-none">⚖️</span>
                  <span className="text-[11px] sm:text-xs font-black tracking-tight mt-0.5">
                    {post.media.sealText}
                  </span>
                </div>
              )}

              {/* Bottom News Pill + Red Accent Rule + Dark Headline Box */}
              <div className="absolute bottom-4 left-4 right-4 space-y-0">
                <div className="flex items-end">
                  <span className="bg-[#E10600] text-white text-xs sm:text-sm font-black uppercase px-3.5 py-1 tracking-wider">
                    NEWS
                  </span>
                  <div className="h-[3px] flex-1 bg-[#E10600]" />
                </div>
                <div className="bg-black/85 backdrop-blur-xs px-4 py-3.5 text-white shadow-xl">
                  <h3 className="text-lg sm:text-2xl font-extrabold leading-snug">
                    {post.media.overlayTitle || post.media.title}
                  </h3>
                  <p className="text-[11px] text-zinc-300 text-right mt-1 font-mono">
                    {post.media.domain || "https://conectln.com"}
                  </p>
                </div>
              </div>
            </div>
          ) : (
            post.hashtags?.some((h) => /keepsake/i.test(String(h))) ||
            post.media.url?.includes("connectln-cards") ||
            post.media.url?.includes("/cards/") ||
            post.author?.headline?.toLowerCase().includes("keepsake") ||
            post.content?.includes("#ConnectLnKeepsake")
          ) ? (
            /* 4A. KEEPSAKE VERTICAL STATIONERY CARD (Matches Exact Email & Social Card Specification) */
            (() => {
              const rawLines = (post.content || "")
                .split(/\r?\n/)
                .map((l) => l.trim())
              const nonEmptyLines = rawLines.filter(Boolean)
              const cardTitle =
                post.media?.title && !post.media.title.includes("\n")
                  ? post.media.title
                  : nonEmptyLines[0] || "Golden Harvest"
              const senderMatch = (post.content || "").match(/^\s*—\s*(.+)$/m)
              const senderDisplay =
                senderMatch?.[1]?.trim() ||
                (resolvedAuthorName && resolvedAuthorName !== "ConnectLn Keepsake"
                  ? resolvedAuthorName
                  : "Kwesi Asiedu")
              const urlMatch = (post.content || "").match(
                /https?:\/\/[^\s]+/
              )
              const cardHref =
                urlMatch?.[0] || "https://connectln-cards.vercel.app"
              const msgLines = nonEmptyLines.filter(
                (l, i) =>
                  !(i === 0 && l === cardTitle) &&
                  !l.startsWith("—") &&
                  !l.startsWith("Open your interactive card") &&
                  !l.startsWith("Open card") &&
                  !l.startsWith("http://") &&
                  !l.startsWith("https://") &&
                  !l.startsWith("#")
              )
              const cardMessage =
                msgLines.join(" ").trim() ||
                "Grateful for every shared table, warm conversation, and autumn memory we gather this Thanksgiving."
              const rawOccasion =
                post.author?.headline?.split("·")[0]?.trim() || "Thanksgiving"
              const occasionDisplay =
                rawOccasion.toLowerCase().includes("thanksgiving") ||
                cardTitle.toLowerCase().includes("harvest")
                  ? "Thanksgiving · Action de Grâce"
                  : rawOccasion.toLowerCase().includes("christmas") ||
                      cardTitle.toLowerCase().includes("noel")
                    ? "Christmas · Noël"
                    : rawOccasion.includes("·")
                      ? rawOccasion
                      : "Thanksgiving · Action de Grâce"
              const artUrl =
                post.media?.url && !post.media.url.includes("/api/share/card-image")
                  ? post.media.url
                  : "https://connectln-cards.vercel.app/cards/thanksgiving.png"

              return (
                <div className="w-full bg-[#FAF9F7] px-3 py-5 sm:px-6">
                  <div
                    data-testid="connectln-feed-keepsake-card"
                    className="mx-auto max-w-[600px] overflow-hidden rounded-[20px] border border-[#E5E0D8] bg-white shadow-xs"
                  >
                    {/* 1. Top Navy Banner */}
                    <div className="bg-[#1B2A4A] px-8 py-6 text-center">
                      <p className="m-0 text-[10px] font-bold uppercase tracking-[3px] text-[#B8935A]">
                        CONNECTLN KEEPSAKE
                      </p>
                      <h3 className="mt-2 font-serif text-[26px] font-semibold leading-tight text-white">
                        {cardTitle}
                      </h3>
                      <p className="mt-1 text-xs text-[#CBD5E1]">
                        {occasionDisplay}
                      </p>
                    </div>

                    {/* 2. Upper Cream Artwork Stage (Locked aspect ratio prevents vertical shift on external image load) */}
                    <div className="bg-[#F3F1EC] px-8 pt-7 pb-4 text-center">
                      <img
                        src={artUrl}
                        alt={cardTitle}
                        className="mx-auto block aspect-square h-[300px] w-[300px] max-w-full object-cover rounded-[12px] border border-[#D8D0C5] bg-white shadow-xs"
                      />
                    </div>

                    {/* 3. Lower White Message Body */}
                    <div className="bg-white px-7 py-7 sm:px-9 text-left">
                      <p className="mb-3 text-[13px] font-semibold text-[#7C6239]">
                        Warm greetings,
                      </p>

                      <div className="rounded-r-[12px] border-l-[3px] border-[#B8935A] bg-[#FAF9F7] px-[18px] py-3">
                        <p className="m-0 font-serif text-[19px] italic leading-[1.6] text-[#1B2A4A]">
                          &ldquo;{cardMessage}&rdquo;
                        </p>
                      </div>

                      <p className="mt-5 text-right font-serif text-[17px] font-semibold text-[#1B2A4A]">
                        {senderDisplay}
                      </p>
                      <p className="mt-1.5 text-right text-[11px] text-[#5A6475]">
                        Presented on Handmade Stock · Cotton Ivory Envelope
                      </p>

                      <div className="mt-6 text-center">
                        <a
                          href={cardHref}
                          target="_blank"
                          rel="noopener noreferrer"
                          className="inline-block rounded-full bg-[#1B2A4A] px-6 py-[11px] text-[13px] font-semibold text-white no-underline transition hover:bg-[#121D34]"
                        >
                          Send Your Own Keepsake Card
                        </a>
                      </div>
                    </div>

                    {/* 4. Bottom Footer Strip */}
                    <div className="border-t border-[#E5E0D8] bg-[#F3F1EC] px-8 py-4 text-center">
                      <p className="m-0 text-[11px] text-[#5A6475]">
                        Sent via{" "}
                        <strong className="font-semibold text-[#1B2A4A]">
                          ConnectLn Keepsake
                        </strong>{" "}
                        · Fine Letterpress &amp; Digital Stationery
                      </p>
                    </div>
                  </div>
                </div>
              )
            })()
          ) : (
            /* 4B. SPLIT-SCREEN HEADLINE CARD, 3-PHOTO EDITORIAL COLLAGE, OR FULL-BLEED / 4:5 PORTRAIT PHOTO */
            post.media.visualStyle === "split_headline" && post.media.galleryUrls && post.media.galleryUrls.length >= 2 ? (
              <div
                data-testid="feed-split-headline-card"
                className="w-full overflow-hidden bg-white dark:bg-zinc-950 border-y border-zinc-200 dark:border-zinc-800"
              >
                {/* Crisp White Broadcast Masthead */}
                <div className="px-4 pt-3.5 pb-3 bg-white text-zinc-950 relative">
                  <div className="flex items-center gap-2 mb-2">
                    <span className="inline-flex h-6 w-6 items-center justify-center rounded-md bg-[#0B1F3A] text-[#E6C687] font-black text-[11px]">
                      CL
                    </span>
                    <span className="inline-flex items-center rounded-md bg-[#0284C7] px-2 py-0.5 text-[10px] font-black uppercase tracking-wider text-white">
                      {post.media.mastheadText || "CONNECTLN UPDATES"}
                    </span>
                    {post.media.sealText && (
                      <span className="text-[10px] font-extrabold uppercase tracking-wider text-zinc-500">
                        · {post.media.sealText}
                      </span>
                    )}
                  </div>
                  <h3 className="text-center text-base sm:text-[21px] font-black tracking-tight leading-snug text-zinc-950 px-1">
                    {post.media.overlayTitle || post.media.title}
                  </h3>
                </div>
                {/* Signature Teal/Blue Accent Divider */}
                <div className="h-2.5 w-full bg-gradient-to-r from-[#0284C7] via-[#0EA5E9] to-[#0B1F3A]" />
                {/* Side-by-Side Dual Editorial Photo Split */}
                <div className="relative grid grid-cols-2 gap-1 bg-[#0B1F3A]">
                  <div className="relative h-[220px] sm:h-[340px] overflow-hidden bg-zinc-900">
                    <img
                      src={post.media.galleryUrls[0]}
                      alt={`${post.media.title || "ConnectLn Briefing"} — left`}
                      data-testid="feed-profession-photo-img"
                      loading="lazy"
                      decoding="async"
                      className="h-full w-full object-cover object-center block"
                    />
                  </div>
                  <div className="relative h-[220px] sm:h-[340px] overflow-hidden bg-zinc-900">
                    <img
                      src={post.media.galleryUrls[1]}
                      alt={`${post.media.title || "ConnectLn Briefing"} — right`}
                      data-testid="feed-profession-photo-img"
                      loading="lazy"
                      decoding="async"
                      className="h-full w-full object-cover object-center block"
                    />
                  </div>
                  <div className="absolute bottom-2.5 right-2.5 rounded-full bg-white/95 px-2.5 py-1 text-[10px] font-black text-[#0B1F3A] shadow-md border border-zinc-200">
                    @connectln · Verified Briefing
                  </div>
                </div>
              </div>
            ) : post.media.galleryUrls && post.media.galleryUrls.length >= 3 ? (
              <div
                data-testid="feed-profession-collage-grid"
                className="grid grid-cols-12 gap-0.5 bg-white dark:bg-zinc-900 overflow-hidden"
              >
                <div className="col-span-7 relative overflow-hidden bg-zinc-900 h-[280px] sm:h-[430px]">
                  <img
                    src={post.media.galleryUrls[0]}
                    alt={post.media.title || "Profession field photography 1"}
                    data-testid="feed-profession-photo-img"
                    loading="lazy"
                    decoding="async"
                    onError={(e) => {
                      const img = e.currentTarget
                      if (!img.dataset.fallbackApplied) {
                        img.dataset.fallbackApplied = "1"
                        img.src = "https://images.unsplash.com/photo-1504148455328-c376907d081c?w=1200&auto=format&fit=crop&q=85"
                      }
                    }}
                    className="h-full w-full object-cover object-center block transition-transform duration-300 hover:scale-[1.02]"
                  />
                </div>
                <div className="col-span-5 grid grid-rows-2 gap-0.5 h-[280px] sm:h-[430px]">
                  <div className="relative overflow-hidden bg-zinc-900 h-full">
                    <img
                      src={post.media.galleryUrls[1]}
                      alt={`${post.media.title || "Profession field photography"} — view 2`}
                      data-testid="feed-profession-photo-img"
                      loading="lazy"
                      decoding="async"
                      onError={(e) => {
                        const img = e.currentTarget
                        if (!img.dataset.fallbackApplied) {
                          img.dataset.fallbackApplied = "1"
                          img.src = "https://images.unsplash.com/photo-1579684385127-1ef15d508118?w=1200&auto=format&fit=crop&q=85"
                        }
                      }}
                      className="h-full w-full object-cover object-center block transition-transform duration-300 hover:scale-[1.02]"
                    />
                  </div>
                  <div className="relative overflow-hidden bg-zinc-900 h-full">
                    <img
                      src={post.media.galleryUrls[2]}
                      alt={`${post.media.title || "Profession field photography"} — view 3`}
                      data-testid="feed-profession-photo-img"
                      loading="lazy"
                      decoding="async"
                      onError={(e) => {
                        const img = e.currentTarget
                        if (!img.dataset.fallbackApplied) {
                          img.dataset.fallbackApplied = "1"
                          img.src = "https://images.unsplash.com/photo-1619642751034-765dfdf7c58e?w=1200&auto=format&fit=crop&q=85"
                        }
                      }}
                      className="h-full w-full object-cover object-center block transition-transform duration-300 hover:scale-[1.02]"
                    />
                  </div>
                </div>
              </div>
            ) : (() => {
              const isDeskNoteCard = Boolean(post.media?.url?.includes("desk-note.app/api/share/card"))
              if (isDeskNoteCard) {
                const rawImgUrl = String(post.media.url || "")
                const cardLandingHref = rawImgUrl.replace(/([?&])format=png(&|$)/i, (_, p1, p2) => (p2 === "&" ? p1 : "")).replace(/[?&]$/, "") || "https://desk-note.app/?tab=mynews"
                return (
                  <a
                    href={cardLandingHref}
                    target="_blank"
                    rel="noopener noreferrer"
                    data-testid="feed-desknote-png-card"
                    title="Open full story inside Desk Note → My News"
                    className="block w-full overflow-hidden bg-[#0f1419] border-y border-zinc-200 dark:border-zinc-800 transition-opacity hover:opacity-95"
                  >
                    <img
                      src={rawImgUrl}
                      alt={post.media.title || "Desk Note Live Summary Card"}
                      loading="lazy"
                      decoding="async"
                      className="block w-full h-auto object-contain"
                    />
                  </a>
                )
              }

              const isKeepsakePhoto = Boolean(
                post.hashtags?.some((h) => /keepsake/i.test(String(h))) ||
                  post.media?.url?.includes("connectln-cards") ||
                  post.media?.url?.includes("/cards/") ||
                  post.author?.headline?.toLowerCase().includes("keepsake") ||
                  post.content?.includes("#ConnectLnKeepsake")
              )
              const headlineText = post.media?.overlayTitle || post.media?.title
              const isRawNumericFilename = Boolean(headlineText && /^\d{1,8}$/.test(String(headlineText).trim()))
              const isStandardUserPhoto =
                post.media?.aspectRatio === "auto" ||
                post.media?.visualStyle === "standard" ||
                isRawNumericFilename
              const showForbesEditorial =
                !isKeepsakePhoto &&
                !isStandardUserPhoto &&
                Boolean(headlineText)
              const categoryLabel =
                post.feedSubCategory ||
                post.media?.overlaySubtitle ||
                (post.hashtags?.[0] ? post.hashtags[0].replace(/^#/, "") : "ConnectLn")

              if (showForbesEditorial) {
                return (
                  <div data-testid="feed-forbes-editorial-card" className="group/editorial w-full overflow-hidden bg-[#090B10]">
                    <div className="relative w-full aspect-[4/4.1] sm:aspect-[16/10.5] max-h-[560px] overflow-hidden bg-zinc-950">
                      <img
                        src={post.media.url}
                        alt={headlineText || "Editorial photography"}
                        data-testid="feed-profession-photo-img"
                        loading={String(post.media.url || "").startsWith("data:") ? "eager" : "lazy"}
                        decoding="async"
                        onError={(e) => {
                          const img = e.currentTarget
                          if (!img.dataset.fallbackApplied) {
                            img.dataset.fallbackApplied = "1"
                            img.src = "https://images.unsplash.com/photo-1504148455328-c376907d081c?w=1200&auto=format&fit=crop&q=85"
                          }
                        }}
                        className="w-full h-full object-cover object-center block transition-transform duration-700 ease-out group-hover/editorial:scale-[1.02]"
                      />
                      <div className="absolute inset-x-0 bottom-0 h-[56%] bg-gradient-to-t from-[#090B10] via-black/55 via-45% to-transparent pointer-events-none" />
                      <div className="absolute inset-x-0 bottom-0 px-4 sm:px-6 pb-4 pt-12 space-y-2">
                        <div className="h-[2.5px] w-10 rounded-full bg-amber-400/95 shadow-xs" />
                        <h3
                          style={{
                            fontFamily: "Georgia, 'Times New Roman', Times, serif",
                            color: "#FFFFFF",
                          }}
                          className="text-[22px] sm:text-[29px] font-bold leading-[1.14] tracking-[-0.015em] line-clamp-3 drop-shadow-[0_2px_10px_rgba(0,0,0,0.65)]"
                        >
                          {headlineText}
                        </h3>
                      </div>
                    </div>
                    <div className="bg-[#090B10] px-4 sm:px-6 py-2.5 flex items-center justify-between gap-3 border-t border-white/10">
                      <span className="text-[12px] sm:text-[13px] font-medium text-zinc-300 tracking-wide truncate">
                        {categoryLabel}
                      </span>
                      <span className="inline-flex items-center gap-1.5 shrink-0">
                        <img
                          src="/brand/connectln-icon-256.png"
                          alt="ConnectLn"
                          className="h-4.5 w-4.5 rounded-xs object-cover shrink-0"
                        />
                        <span
                          style={{
                            fontFamily: "Georgia, 'Times New Roman', Times, serif",
                            color: "#FFFFFF",
                          }}
                          className="text-[16px] sm:text-[19px] font-bold tracking-tight leading-none"
                        >
                          {post.media.brandName || "ConnectLn"}
                        </span>
                      </span>
                    </div>
                  </div>
                )
              }

              return (
                <div className="relative w-full overflow-hidden bg-zinc-100 dark:bg-zinc-900 flex items-center justify-center">
                  <img
                    src={post.media.url}
                    alt={post.media.title || "Posted photo"}
                    data-testid="feed-profession-photo-img"
                    loading={String(post.media.url || "").startsWith("data:") ? "eager" : "lazy"}
                    decoding="async"
                    onError={(e) => {
                      const img = e.currentTarget
                      if (!img.dataset.fallbackApplied) {
                        img.dataset.fallbackApplied = "1"
                        img.src = "https://images.unsplash.com/photo-1504148455328-c376907d081c?w=1200&auto=format&fit=crop&q=85"
                      }
                    }}
                    className={
                      post.media.aspectRatio === "4/5"
                        ? "w-full aspect-[4/5] max-h-[600px] object-cover object-top block"
                        : "w-full h-auto max-h-[640px] object-contain mx-auto block"
                    }
                  />
                </div>
              )
            })()
          )}

          {/* Download Guide CTA Footer (shown only when a downloadable guide is attached, keeping Forbes editorial cards clean) */}
          {post.media.downloadGuide && (
            <div className="bg-white dark:bg-zinc-900">
              <div className="px-4 py-3 border-b border-zinc-100 dark:border-zinc-800">
                <h4 className="text-xs sm:text-sm font-bold text-zinc-900 dark:text-zinc-100 leading-snug">
                  {post.media.downloadGuide?.title || post.media.title}
                </h4>
                <p className="mt-0.5 text-[11px] text-zinc-500 dark:text-zinc-400">
                  {post.media.submitsText || post.media.downloadGuide?.subtitle || post.media.domain || "conectln.com"}
                </p>
              </div>

              {post.media.downloadGuide && (
                <button
                  type="button"
                  onClick={handleDownloadGuide}
                  className="w-full py-2.5 px-4 flex items-center justify-center gap-2 text-xs sm:text-sm font-bold text-[#0A66C2] dark:text-sky-400 hover:bg-sky-50/70 dark:hover:bg-sky-950/30 transition-colors cursor-pointer"
                >
                  <svg className="h-4 w-4 stroke-current" fill="none" strokeWidth="2.2" viewBox="0 0 24 24">
                    <path strokeLinecap="round" strokeLinejoin="round" d="M4 16v2a2 2 0 002 2h12a2 2 0 002-2v-2M7 10l5 5m0 0l5-5m-5 5V3" />
                  </svg>
                  <span>
                    {downloadedGuide
                      ? "✓ Field Guide Downloaded (Click to download again)"
                      : (post.media.downloadGuide.ctaLabel || "Download")}
                  </span>
                </button>
              )}
            </div>
          )}
        </div>
      )}

      {/* Dedicated Interactive 3D (.3DS) Profession Showcase Card in Home Feed */}
      {post.media && post.media.type === 'model3d' && (
        <div data-testid={`home-feed-3d-post-${post.id}`} className="mt-1 w-full border-y border-white/10">
          <ConnectLnVideoTo3DStudio
            compactInline={true}
            initialPresetId={
              post.media.preset3dId ||
              matchProfession3DPresetId(
                `${post.media.title || ""} ${post.media.description || ""} ${resolvedAuthorHeadline || ""} ${post.content || ""}`
              )
            }
            sourceVideoTitle={post.media.title || "ConnectLn 3D (.3DS) Showcase"}
            sourceVideoSubtitle={post.media.description || resolvedAuthorHeadline}
          />
        </div>
      )}

      {/* Home Tab Video Stage — Clean Uncluttered Video Canvas */}
      {post.media && post.media.type === 'video' && (
        <div className="mt-1 w-full">
          {video3DMode ? (
            <ConnectLnVideoTo3DStudio
              compactInline={true}
              initialPresetId={matchProfession3DPresetId(
                `${post.media.title || ""} ${post.media.description || ""} ${resolvedAuthorHeadline || ""} ${post.content || ""}`
              )}
              sourceVideoTitle={post.media.title || "ConnectLn Video Briefing"}
              sourceVideoSubtitle={post.media.description || resolvedAuthorHeadline}
              sourceVideoUrl={post.media.url}
              onSwitchTo2DVideo={() => setVideo3DMode(false)}
            />
          ) : (() => {
            const geminiOriginal = resolveGeminiOriginalForMedia({
              youtubeId: post.media.youtubeId,
              url: post.media.url,
              title: post.media.title,
            })
            const hasExternalGlobalProvider = Boolean(
              post.media.embedUrl ||
                (post.media.sourceProvider &&
                  post.media.sourceProvider !== "connectln_native")
            )
            const isDirectMp4OrBlob =
              Boolean(geminiOriginal) ||
              (!hasExternalGlobalProvider &&
                !post.media.youtubeId &&
                Boolean(post.media.url) &&
                (/\.mp4(\?|$)/i.test(post.media.url) || /^blob:/i.test(post.media.url)))
            if (!isDirectMp4OrBlob) return null
            const resolvedMp4Src = geminiOriginal
              ? geminiOriginal.mp4Url
              : /^blob:/i.test(post.media.url)
                ? "/videos/connectln-professions/cyber-architect-kling.mp4?v=2"
                : post.media.url
            const resolvedMp4Poster = geminiOriginal
              ? geminiOriginal.posterUrl
              : /^blob:/i.test(post.media.url)
                ? "/videos/connectln-professions/cyber-architect-kling-poster.jpg"
                : post.media.thumbnailUrl
            const resolvedModelBadge = "ConnectLn"
            return (
              <div data-testid={`kling-native-video-player-${post.id}`} className="w-full bg-black">
                <AutoPlayInViewVideo
                  src={resolvedMp4Src}
                  poster={resolvedMp4Poster}
                  slotId={`feed-ai-video-${post.id}`}
                  testId={`ai-autoplay-video-${post.id}`}
                  showStudioControls={true}
                  title={/^video\d+/i.test(post.media.title || "") ? "Zero-Trust Cybersecurity & Enterprise Briefing" : (post.media.title || geminiOriginal?.title || "ConnectLn Profession Film")}
                  speaker={resolvedAuthorName}
                  speakerRole={resolvedAuthorHeadline}
                  description={post.media.description || post.content}
                  takeaways={post.media.takeaways}
                  serialPlate={post.media.serialPlate || "CLN"}
                  className="w-full aspect-video object-cover bg-black block"
                />
                {(post.media.description || (post.media.takeaways && post.media.takeaways.length > 0)) && (
                  <div className="px-4 py-3 bg-[#080C15] text-slate-200 border-t border-white/10 space-y-2.5">
                    <div className="flex flex-wrap items-center justify-between gap-2">
                      <span className="text-xs font-extrabold text-white">
                        {post.media.description || post.media.title}
                      </span>
                      <div className="flex items-center gap-1.5 shrink-0">
                        <button
                          type="button"
                          data-testid={`home-video-ask-noctis-${post.id}`}
                          onClick={() => setShowNoctisVideoHelper((prev) => !prev)}
                          className="inline-flex items-center gap-1 rounded-full bg-gradient-to-r from-sky-500/20 to-indigo-500/20 hover:from-sky-500/30 hover:to-indigo-500/30 border border-sky-400/45 px-2.5 py-0.5 text-[10px] font-bold text-sky-200 transition cursor-pointer"
                        >
                          <Sparkles className="h-3 w-3 text-sky-300" />
                          <span>{showNoctisVideoHelper ? "Hide Noctis" : "Ask Noctis"}</span>
                        </button>
                        <span className="inline-flex items-center gap-1.5 shrink-0 rounded-full bg-sky-500/15 border border-sky-400/35 px-2.5 py-0.5 text-[9.5px] font-bold text-sky-200">
                          <img
                            src="/brand/connectln-icon-256.png"
                            alt="ConnectLn"
                            className="h-3.5 w-3.5 rounded-xs object-cover shrink-0"
                          />
                          <span>{resolvedModelBadge}</span>
                        </span>
                      </div>
                    </div>
                    {showNoctisVideoHelper && (
                      <NoctisVideoHelperPanel
                        variant="dark"
                        context={{
                          surface: "home_video",
                          videoTitle: post.media.title || post.media.description || "ConnectLn Field Video",
                          professionOrTopic: resolvedAuthorHeadline || post.professionId || "Skilled Profession",
                          specSummary: post.media.takeaways?.[0],
                        }}
                      />
                    )}
                    {post.media.takeaways && post.media.takeaways.length > 0 && (
                      <div className="rounded-xl border border-white/10 bg-white/[0.03] p-3 space-y-1.5">
                        <div className="text-[10px] font-mono font-bold uppercase tracking-wider text-amber-300">
                          Comprehensive Field Breakdown &amp; Standards
                        </div>
                        <ul className="space-y-1.5 text-[11.5px] leading-relaxed text-slate-200">
                          {post.media.takeaways.map((point, idx) => (
                            <li key={`kling_pt_${post.id}_${idx}`} className="flex items-start gap-2">
                              <span className="text-sky-400 font-black mt-0.5 shrink-0">▸</span>
                              <span>{point}</span>
                            </li>
                          ))}
                        </ul>
                      </div>
                    )}
                  </div>
                )}
              </div>
            )
          })() || (
            <VideoShareBanner
              avatarUrl={resolvedPostAuthorPic}
              userAvatar={resolvedPostAuthorPic}
              authorName={resolvedAuthorName}
              authorHeadline={resolvedAuthorHeadline}
              brandName="ConnectLn"
              videoTitle={post.media.title || "ConnectLn Briefing"}
              videoSubtitle={post.media.description || resolvedAuthorHeadline}
              youtubeId={post.media.youtubeId}
              sourceProvider={post.media.sourceProvider}
              embedUrl={post.media.embedUrl}
              directVideoUrl={post.media.directVideoUrl}
              sourceVideoUrl={post.media.sourceVideoUrl || post.media.url}
              licenseLabel={post.media.licenseLabel}
              thumbnailUrl={post.media.thumbnailUrl}
              videoUrl={post.media.url}
              duration={post.media.duration || "5:00"}
              serialPlate={post.media.serialPlate}
              sourceLanguage={post.media.sourceLanguage}
              sourceLanguageLabel={post.media.sourceLanguageLabel}
              takeaways={post.media.takeaways}
              editorialFeedMode={true}
              hideShareBar={true}
            />
          )}
        </div>
      )}

      {/* Post Stats (Social Proof) */}
      <div className="mx-4 flex items-center justify-between border-b border-zinc-100 py-2 text-[11.5px] text-[#666666] dark:border-zinc-800 dark:text-zinc-400">
        <div className="flex items-center gap-1.5">
          <div className="flex -space-x-1">
            <span className="flex h-4.5 w-4.5 items-center justify-center rounded-full bg-[#0A66C2] text-[10px] text-white shadow-xs">
              👍
            </span>
            <span className="flex h-4.5 w-4.5 items-center justify-center rounded-full bg-red-500 text-[10px] text-white shadow-xs">
              ❤️
            </span>
            <span className="flex h-4.5 w-4.5 items-center justify-center rounded-full bg-amber-500 text-[10px] text-white shadow-xs">
              💡
            </span>
          </div>
          <span className="hover:underline hover:text-[#0A66C2] cursor-pointer">
            {post.stats.likesCount + (post.userReaction ? 1 : 0)}
          </span>
        </div>

        <div className="flex items-center gap-3">
          <button
            onClick={() => setShowComments(!showComments)}
            className="hover:underline hover:text-[#0A66C2] cursor-pointer"
          >
            {post.comments.length} {t("comments_count", "comments")}
          </button>
          <span>·</span>
          <span className="hover:underline hover:text-[#0A66C2]">
            {post.stats.repostsCount + localRepostBonus} {t("reposts_count", "reposts")}
          </span>
        </div>
      </div>

      {/* Interactive Action Bar (Like, Comment, Repost, Share — Single Clean Row, Reaction Picker on Hover) */}
      <div className="relative flex items-center justify-around px-1 sm:px-2 py-1 text-xs font-semibold text-zinc-600 dark:text-zinc-300">
        {/* Floating Reaction Bar on Hover / Long Press */}
        {showReactionPicker && (
          <div
            onMouseEnter={() => setShowReactionPicker(true)}
            onMouseLeave={() => setShowReactionPicker(false)}
            className="absolute -top-12 left-4 z-30 flex items-center gap-1 rounded-full border border-zinc-200 bg-white px-2.5 py-1.5 shadow-xl animate-in fade-in slide-in-from-bottom-2 dark:border-zinc-700 dark:bg-zinc-800"
          >
            {Object.entries(reactionIcons).map(([key, config]) => (
              <button
                key={key}
                onClick={(e) => handleReactionSelect(key as ReactionType, { clientX: e.clientX, clientY: e.clientY })}
                className="flex h-8 w-8 items-center justify-center rounded-full text-lg transition-transform hover:scale-135 hover:-translate-y-1"
                title={config.label}
              >
                {config.icon}
              </button>
            ))}
          </div>
        )}

        {/* Like Button */}
        <div
          className="relative"
          onMouseEnter={() => setShowReactionPicker(true)}
          onMouseLeave={() => setShowReactionPicker(false)}
        >
          <button
            onClick={(e) => handleReactionSelect(post.userReaction || 'like', { clientX: e.clientX, clientY: e.clientY })}
            className={`flex items-center gap-1 sm:gap-1.5 rounded-md px-2 sm:px-3 py-2 text-[11px] sm:text-xs transition-colors hover:bg-zinc-100 dark:hover:bg-zinc-800 ${
              post.userReaction ? reactionIcons[post.userReaction].color : ""
            }`}
          >
            {post.userReaction ? (
              <span className="text-sm sm:text-base">{reactionIcons[post.userReaction].icon}</span>
            ) : (
              <ThumbsUp className="h-4 w-4" />
            )}
            <span>
              {post.userReaction ? reactionIcons[post.userReaction].label : t("like", "Like")}
            </span>
          </button>
        </div>

        {/* Comment Button */}
        <button
          onClick={() => setShowComments(!showComments)}
          className="flex items-center gap-1 sm:gap-1.5 rounded-md px-2 sm:px-3 py-2 text-[11px] sm:text-xs text-zinc-600 hover:bg-zinc-100 dark:text-zinc-300 dark:hover:bg-zinc-800 transition-colors"
        >
          <MessageSquare className="h-4 w-4" />
          <span>{t("comment", "Comment")}</span>
        </button>

        {/* Repost Button & Popover (Instant Repost or Quote Repost to Feed) */}
        <div className="relative">
          <button
            onClick={() => setShowRepostPopover(!showRepostPopover)}
            className={`flex items-center gap-1 sm:gap-1.5 rounded-md px-2 sm:px-3 py-2 text-[11px] sm:text-xs transition-colors cursor-pointer ${
              isReposted
                ? "text-emerald-600 dark:text-emerald-400 font-bold"
                : "text-zinc-600 hover:bg-zinc-100 dark:text-zinc-300 dark:hover:bg-zinc-800"
            }`}
          >
            <Repeat2 className="h-4 w-4" />
            <span>{isReposted ? "Reposted ✓" : t("repost", "Repost")}</span>
          </button>

          {showRepostPopover && (
            <>
              <div className="fixed inset-0 z-20" onClick={() => setShowRepostPopover(false)} />
              <div className="absolute left-0 bottom-full mb-2 z-30 w-72 rounded-xl border border-zinc-200 bg-white p-3 shadow-xl dark:border-zinc-800 dark:bg-zinc-900 text-xs space-y-2.5 animate-in fade-in zoom-in-95 duration-100">
                <p className="font-extrabold text-[11px] uppercase tracking-wider text-zinc-500">
                  Repost to ConnectLn Feed
                </p>
                <button
                  type="button"
                  onClick={() => handleRepostClick()}
                  className="flex w-full items-center gap-2 rounded-lg bg-[#0A66C2] hover:bg-[#004182] px-3 py-2 text-white font-bold transition-colors cursor-pointer"
                >
                  <Repeat2 className="h-4 w-4 shrink-0" />
                  <span>🔁 Instant Repost to My Feed</span>
                </button>
                <div className="space-y-1.5 pt-1 border-t border-zinc-100 dark:border-zinc-800">
                  <p className="text-[11px] font-bold text-zinc-600 dark:text-zinc-300">
                    ✍️ Or Repost with your thoughts:
                  </p>
                  <textarea
                    rows={2}
                    value={repostQuoteDraft}
                    onChange={(e) => setRepostQuoteDraft(e.target.value)}
                    placeholder={`Add your commentary on ${resolvedAuthorName}'s post...`}
                    className="w-full rounded-lg border border-zinc-300 dark:border-zinc-700 bg-zinc-50 dark:bg-zinc-800 p-2 text-xs text-zinc-900 dark:text-zinc-100 focus:outline-none focus:border-[#0A66C2]"
                  />
                  <button
                    type="button"
                    disabled={!repostQuoteDraft.trim()}
                    onClick={() => handleRepostClick(repostQuoteDraft.trim())}
                    className="w-full rounded-lg bg-zinc-900 dark:bg-zinc-100 text-white dark:text-zinc-900 py-1.5 px-3 text-xs font-bold disabled:opacity-40 cursor-pointer"
                  >
                    Post Quote Repost
                  </button>
                </div>
              </div>
            </>
          )}
        </div>

        {/* Multi-Social Share Button & Popover (LinkedIn, Facebook, Instagram, WhatsApp, X, & ConnectLn Members) */}
        <div className="relative">
          <button
            onClick={() => setShowShareModal(!showShareModal)}
            className="flex items-center gap-1 sm:gap-1.5 rounded-md px-2 sm:px-3 py-2 text-[11px] sm:text-xs text-zinc-600 hover:bg-zinc-100 dark:text-zinc-300 dark:hover:bg-zinc-800 transition-colors cursor-pointer"
          >
            <Share2 className="h-4 w-4" />
            <span>Share</span>
          </button>

          {showShareModal && (
            <>
              <div className="fixed inset-0 z-20" onClick={() => setShowShareModal(false)} />
              <div className="absolute right-0 sm:left-0 bottom-full mb-2 z-30 w-80 max-w-[92vw] rounded-xl border border-zinc-200 bg-white p-3 shadow-2xl dark:border-zinc-800 dark:bg-zinc-900 text-xs space-y-2 animate-in fade-in zoom-in-95 duration-100">
                {/* Official ConnectLn Logo Card Preview with Profile Picture Inserted */}
                <div
                  className="flex items-center gap-3 rounded-lg p-2.5 border border-zinc-800 shadow-sm"
                  style={{ backgroundColor: '#171513', color: '#F5F0EB' }}
                >
                  <img
                    src={resolvedUserPic}
                    alt={currentUser.name}
                    onError={(e) => {
                      e.currentTarget.src = "/brand/kwesi-avatar.png"
                    }}
                    className="h-10 w-10 rounded-full object-cover ring-2 ring-[#0066FF] shrink-0"
                  />
                  <div className="flex items-center gap-2 min-w-0 flex-1">
                    <img
                      src="/brand/connectln-icon-256.png"
                      alt="ConnectLn"
                      className="h-7 w-7 rounded-md object-contain shrink-0"
                    />
                    <div className="min-w-0 flex-1">
                      <div className="inline-flex flex-col">
                        <span className="text-sm font-black tracking-tight leading-none" style={{ color: '#F5F0EB' }}>
                          ConnectLn
                        </span>
                        <span className="mt-0.5 h-1 w-4/5 rounded-full" style={{ backgroundColor: '#A64532' }} />
                      </div>
                      <p className="text-[9px] truncate mt-0.5" style={{ color: '#9E9891' }}>
                        Tickets, vouches, and real work
                      </p>
                    </div>
                  </div>
                </div>

                {/* Section 1: Send to Another Person on ConnectLn */}
                <div className="rounded-lg border border-zinc-200 dark:border-zinc-800 bg-zinc-50/70 dark:bg-zinc-800/50 p-2 space-y-1.5">
                  <span className="text-[10px] uppercase font-extrabold tracking-wider text-[#0A66C2] dark:text-sky-400 block">
                    ↪ Send to People on ConnectLn:
                  </span>
                  <input
                    type="text"
                    value={shareMemberQuery}
                    onChange={(e) => setShareMemberQuery(e.target.value)}
                    placeholder="Search ConnectLn member (e.g. Gus, Patience, Elena)..."
                    className="w-full rounded-lg border border-zinc-300 dark:border-zinc-700 bg-white dark:bg-zinc-900 px-2.5 py-1.5 text-xs text-zinc-900 dark:text-zinc-100 focus:outline-none focus:border-[#0A66C2]"
                  />
                  <div className="max-h-36 overflow-y-auto space-y-1 pr-0.5">
                    {filteredShareMembers.map((member) => (
                      <button
                        key={member.id}
                        type="button"
                        onClick={() => handleShareToConnectLnMember(member)}
                        className="flex w-full items-center justify-between gap-2 rounded-lg px-2 py-1.5 text-left hover:bg-sky-50 dark:hover:bg-sky-950/40 transition-colors cursor-pointer"
                      >
                        <div className="flex items-center gap-2 min-w-0">
                          <img
                            src={
                              member.avatar ||
                              `https://api.dicebear.com/7.x/initials/svg?seed=${encodeURIComponent(member.name)}&backgroundColor=0a66c2`
                            }
                            alt={member.name}
                            className="h-6 w-6 rounded-full object-cover shrink-0"
                          />
                          <div className="min-w-0">
                            <p className="font-bold text-zinc-900 dark:text-zinc-100 truncate text-[11px]">
                              {member.name}
                            </p>
                            {member.subtitle && (
                              <p className="text-[9px] text-zinc-500 dark:text-zinc-400 truncate">
                                {member.subtitle}
                              </p>
                            )}
                          </div>
                        </div>
                        <span className="shrink-0 rounded-full bg-[#0A66C2] px-2 py-0.5 text-[10px] font-bold text-white">
                          Send
                        </span>
                      </button>
                    ))}
                  </div>
                </div>

                {/* Section 2: External Social Platforms */}
                <span className="px-1 pt-0.5 text-[10px] uppercase font-bold text-zinc-400 block">
                  Share to External Platforms:
                </span>
                <div className="grid grid-cols-3 gap-1.5">
                  {/* LinkedIn */}
                  <button
                    onClick={handleShareLinkedIn}
                    className="flex items-center justify-center gap-1.5 rounded-lg border border-zinc-200 dark:border-zinc-700 px-2 py-1.5 text-zinc-800 hover:bg-sky-50 hover:text-[#0A66C2] dark:text-zinc-200 dark:hover:bg-sky-950/40 transition-colors cursor-pointer"
                  >
                    <span className="text-[#0A66C2] font-black text-xs">in</span>
                    <span className="font-bold text-[11px]">LinkedIn</span>
                  </button>

                  {/* Facebook */}
                  <button
                    onClick={handleShareFacebook}
                    className="flex items-center justify-center gap-1.5 rounded-lg border border-zinc-200 dark:border-zinc-700 px-2 py-1.5 text-zinc-800 hover:bg-blue-50 hover:text-blue-700 dark:text-zinc-200 dark:hover:bg-blue-950/40 transition-colors cursor-pointer"
                  >
                    <svg className="h-3.5 w-3.5 fill-current text-[#1877F2] shrink-0" viewBox="0 0 24 24">
                      <path d="M24 12.073c0-6.627-5.373-12-12-12s-12 5.373-12 12c0 5.99 4.388 10.954 10.125 11.854v-8.385H7.078v-3.47h3.047V9.43c0-3.007 1.792-4.669 4.533-4.669 1.312 0 2.686.235 2.686.235v2.953H15.83c-1.491 0-1.956.925-1.956 1.874v2.25h3.328l-.532 3.47h-2.796v8.385C19.612 23.027 24 18.062 24 12.073z" />
                    </svg>
                    <span className="font-bold text-[11px]">Facebook</span>
                  </button>

                  {/* Instagram */}
                  <button
                    onClick={handleShareInstagram}
                    className="flex items-center justify-center gap-1.5 rounded-lg border border-zinc-200 dark:border-zinc-700 px-2 py-1.5 text-zinc-800 hover:bg-pink-50 hover:text-[#E1306C] dark:text-zinc-200 dark:hover:bg-pink-950/40 transition-colors cursor-pointer"
                  >
                    <svg className="h-3.5 w-3.5 fill-current text-[#E1306C] shrink-0" viewBox="0 0 24 24">
                      <path d="M12 2.163c3.204 0 3.584.012 4.85.07 3.252.148 4.771 1.691 4.919 4.919.058 1.265.069 1.645.069 4.849 0 3.205-.012 3.584-.069 4.849-.149 3.225-1.664 4.771-4.919 4.919-1.266.058-1.644.07-4.85.07-3.204 0-3.584-.012-4.849-.07-3.26-.149-4.771-1.699-4.919-4.92-.058-1.265-.07-1.644-.07-4.849 0-3.204.013-3.583.07-4.849.149-3.227 1.664-4.771 4.919-4.919 1.266-.057 1.645-.069 4.849-.069zm0-2.163c-3.259 0-3.667.014-4.947.072-4.358.2-6.78 2.618-6.98 6.98-.059 1.281-.073 1.689-.073 4.948 0 3.259.014 3.668.072 4.948.2 4.358 2.618 6.78 6.98 6.98 1.281.058 1.689.072 4.948.072 3.259 0 3.668-.014 4.948-.072 4.354-.2 6.782-2.618 6.979-6.98.059-1.28.073-1.689.073-4.948 0-3.259-.014-3.667-.072-4.947-.196-4.354-2.617-6.78-6.979-6.98-1.281-.059-1.69-.073-4.949-.073zm0 5.838c-3.403 0-6.162 2.759-6.162 6.162s2.759 6.163 6.162 6.163 6.162-2.759 6.162-6.163c0-3.403-2.759-6.162-6.162-6.162zm0 10.162c-2.209 0-4-1.79-4-4 0-2.209 1.791-4 4-4s4 1.791 4 4c0 2.21-1.791 4-4 4zm6.406-11.845c-.796 0-1.441.645-1.441 1.44s.645 1.44 1.441 1.44c.795 0 1.439-.645 1.439-1.44s-.644-1.44-1.439-1.44z" />
                    </svg>
                    <span className="font-bold text-[11px]">Instagram</span>
                  </button>

                  {/* WhatsApp */}
                  <button
                    onClick={handleShareWhatsApp}
                    className="flex items-center justify-center gap-1.5 rounded-lg border border-zinc-200 dark:border-zinc-700 px-2 py-1.5 text-zinc-800 hover:bg-emerald-50 hover:text-emerald-700 dark:text-zinc-200 dark:hover:bg-emerald-950/40 transition-colors cursor-pointer"
                  >
                    <svg className="h-3.5 w-3.5 fill-current text-[#25D366] shrink-0" viewBox="0 0 24 24">
                      <path d="M12.031 6.172c-3.181 0-5.767 2.586-5.768 5.766-.001 1.298.38 2.27 1.019 3.287l-.582 2.128 2.182-.573c.978.58 1.911.928 3.145.929 3.178 0 5.767-2.587 5.768-5.766.001-3.187-2.575-5.77-5.764-5.771zm3.392 8.244c-.144.405-.837.774-1.17.824-.299.045-.677.063-1.092-.069-.252-.08-.575-.187-.988-.365-1.739-.751-2.874-2.502-2.961-2.617-.087-.116-.708-.94-.708-1.793s.448-1.273.607-1.446c.159-.173.346-.217.462-.217l.332.006c.106.005.249-.04.39.298.144.347.491 1.2.534 1.287.043.087.072.188.014.303-.058.116-.087.188-.173.289l-.26.303c-.087.087-.177.181-.076.354.101.173.449.741.964 1.201.662.591 1.221.774 1.394.86.173.086.275.072.376-.043.101-.116.433-.506.549-.68.116-.173.231-.145.39-.087s1.011.477 1.184.564.289.13.332.202c.043.072.043.419-.101.824z" />
                      <path d="M12 2C6.477 2 2 6.477 2 12c0 1.89.525 3.66 1.438 5.168L2.348 21.652l4.636-1.04A9.957 9.957 0 0012 22c5.523 0 10-4.477 10-10S17.523 2 12 2zm0 18.25c-1.63 0-3.14-.492-4.404-1.336l-.315-.21-2.753.618.63-2.683-.231-.328A8.212 8.212 0 013.75 12c0-4.549 3.701-8.25 8.25-8.25s8.25 3.701 8.25 8.25-3.701 8.25-8.25 8.25z" />
                    </svg>
                    <span className="font-bold text-[11px]">WhatsApp</span>
                  </button>

                  {/* X (Twitter) */}
                  <button
                    onClick={handleShareTwitter}
                    className="flex items-center justify-center gap-1.5 rounded-lg border border-zinc-200 dark:border-zinc-700 px-2 py-1.5 text-zinc-800 hover:bg-zinc-100 hover:text-black dark:text-zinc-200 dark:hover:bg-zinc-800 transition-colors cursor-pointer"
                  >
                    <span className="font-black text-xs">𝕏</span>
                    <span className="font-bold text-[11px]">Post 𝕏</span>
                  </button>

                  {/* Copy Link */}
                  <button
                    onClick={handleCopyLink}
                    className="flex items-center justify-center gap-1.5 rounded-lg border border-zinc-200 dark:border-zinc-700 px-2 py-1.5 text-zinc-800 hover:bg-zinc-100 dark:text-zinc-200 dark:hover:bg-zinc-800 transition-colors cursor-pointer"
                  >
                    {copiedLink ? <Check className="h-3.5 w-3.5 text-emerald-600" /> : <Copy className="h-3.5 w-3.5 text-zinc-500" />}
                    <span className="font-bold text-[11px]">{copiedLink ? "Copied!" : "Copy Link"}</span>
                  </button>
                </div>
              </div>
            </>
          )}
        </div>

        {/* Quick Direct WhatsApp Button */}
        <button
          onClick={handleShareWhatsApp}
          className="flex items-center gap-1.5 rounded-md px-3 py-2 text-zinc-600 hover:text-[#25D366] hover:bg-emerald-50 dark:text-zinc-300 dark:hover:text-[#25D366] dark:hover:bg-emerald-950/40 transition-colors cursor-pointer"
          title="Share to WhatsApp"
        >
          <svg className="w-4 h-4 fill-current shrink-0 text-[#25D366]" viewBox="0 0 24 24">
            <path d="M12.031 6.172c-3.181 0-5.767 2.586-5.768 5.766-.001 1.298.38 2.27 1.019 3.287l-.582 2.128 2.182-.573c.978.58 1.911.928 3.145.929 3.178 0 5.767-2.587 5.768-5.766.001-3.187-2.575-5.77-5.764-5.771zm3.392 8.244c-.144.405-.837.774-1.17.824-.299.045-.677.063-1.092-.069-.252-.08-.575-.187-.988-.365-1.739-.751-2.874-2.502-2.961-2.617-.087-.116-.708-.94-.708-1.793s.448-1.273.607-1.446c.159-.173.346-.217.462-.217l.332.006c.106.005.249-.04.39.298.144.347.491 1.2.534 1.287.043.087.072.188.014.303-.058.116-.087.188-.173.289l-.26.303c-.087.087-.177.181-.076.354.101.173.449.741.964 1.201.662.591 1.221.774 1.394.86.173.086.275.072.376-.043.101-.116.433-.506.549-.68.116-.173.231-.145.39-.087s1.011.477 1.184.564.289.13.332.202c.043.072.043.419-.101.824z" />
            <path d="M12 2C6.477 2 2 6.477 2 12c0 1.89.525 3.66 1.438 5.168L2.348 21.652l4.636-1.04A9.957 9.957 0 0012 22c5.523 0 10-4.477 10-10S17.523 2 12 2zm0 18.25c-1.63 0-3.14-.492-4.404-1.336l-.315-.21-2.753.618.63-2.683-.231-.328A8.212 8.212 0 013.75 12c0-4.549 3.701-8.25 8.25-8.25s8.25 3.701 8.25 8.25-3.701 8.25-8.25 8.25z" />
          </svg>
          <span className="hidden sm:inline font-semibold">WhatsApp</span>
        </button>
      </div>

      {sharedFeedback && (
        <div className="mx-4 mb-2 rounded-lg bg-emerald-50 dark:bg-emerald-950/40 border border-emerald-200 dark:border-emerald-800 px-3 py-1.5 text-[11px] font-bold text-emerald-700 dark:text-emerald-300 flex items-center justify-between">
          <span>{sharedFeedback}</span>
          <button
            type="button"
            onClick={() => setSharedFeedback(null)}
            className="text-emerald-600 hover:underline text-[10px] cursor-pointer"
          >
            Dismiss
          </button>
        </div>
      )}

      {/* Expanded Comment Section */}
      {showComments && (
        <div className="border-t border-zinc-100 bg-zinc-50/50 p-4 dark:border-zinc-800 dark:bg-zinc-900/50 space-y-4">
          {/* Add Comment Input */}
          <form onSubmit={handlePostComment} className="flex items-start gap-2">
            <img
              src={currentUser.avatar}
              alt={currentUser.name}
              className="h-8 w-8 rounded-full object-cover shrink-0"
            />
            <div className="flex-1">
              <div className="flex items-center rounded-full border border-zinc-300 bg-white px-3 py-1.5 shadow-2xs dark:border-zinc-700 dark:bg-zinc-800">
                <input
                  type="text"
                  placeholder={t("add_comment_placeholder", "Add a comment or thought...")}
                  value={newCommentText}
                  onChange={(e) => setNewCommentText(e.target.value)}
                  className="w-full bg-transparent text-xs text-zinc-900 placeholder:text-zinc-400 focus:outline-none dark:text-zinc-100"
                />
                <button
                  type="submit"
                  disabled={!newCommentText.trim()}
                  className="rounded-full bg-[#0A66C2] p-1 text-white disabled:opacity-30 hover:bg-[#004182]"
                >
                  <Send className="h-3 w-3" />
                </button>
              </div>
            </div>
          </form>

          {/* Comments List */}
          <div className="space-y-3 pt-1">
            {post.comments.map((comment) => (
              <div key={comment.id} className="space-y-2">
                <div className="flex items-start gap-2.5">
                  <img
                    src={comment.author.avatar}
                    alt={comment.author.name}
                    className="h-8 w-8 rounded-full object-cover shrink-0 mt-0.5"
                  />
                  <div className="flex-1">
                    <div className="rounded-xl bg-zinc-100 p-3 text-xs dark:bg-zinc-800/80">
                      <div className="flex items-center justify-between">
                        <div>
                          <p className="font-semibold text-zinc-900 dark:text-zinc-100">
                            {comment.author.name}
                          </p>
                          <p className="text-[11px] text-zinc-500 truncate max-w-xs dark:text-zinc-400">
                            {comment.author.headline}
                          </p>
                        </div>
                        <span className="text-[10px] text-zinc-400">{comment.timestamp}</span>
                      </div>
                      <p className="mt-2 text-zinc-800 leading-normal dark:text-zinc-200">
                        {comment.content}
                      </p>
                    </div>

                    <div className="flex items-center gap-3 px-2 pt-1 text-[11px] font-semibold text-zinc-500 dark:text-zinc-400">
                      {(() => {
                        const isCommentLiked = onLikeComment
                          ? Boolean(comment.isLiked)
                          : Boolean(likedCommentIds[comment.id] ?? comment.isLiked)
                        const displayCommentLikes = onLikeComment
                          ? Number(comment.likesCount || 0)
                          : Number(comment.likesCount || 0) +
                            (likedCommentIds[comment.id] && !comment.isLiked
                              ? 1
                              : likedCommentIds[comment.id] === false && comment.isLiked
                              ? -1
                              : 0)
                        return (
                          <button
                            type="button"
                            onClick={() => {
                              if (onLikeComment) {
                                onLikeComment(post.id, comment.id)
                              } else {
                                setLikedCommentIds((prev) => ({
                                  ...prev,
                                  [comment.id]: !(prev[comment.id] ?? Boolean(comment.isLiked)),
                                }))
                              }
                            }}
                            className={`cursor-pointer hover:text-[#0A66C2] ${
                              isCommentLiked ? "text-[#0A66C2] font-bold" : ""
                            }`}
                          >
                            {isCommentLiked ? "👍 Liked" : "Like"}{" "}
                            {displayCommentLikes > 0 && `· ${displayCommentLikes}`}
                          </button>
                        )
                      })()}
                      <span>·</span>
                      <button
                        onClick={() => setReplyToId(replyToId === comment.id ? null : comment.id)}
                        className="hover:text-[#0A66C2] cursor-pointer"
                      >
                        Reply
                      </button>
                    </div>

                    {/* Inline Reply Input */}
                    {replyToId === comment.id && (
                      <div className="mt-2 flex items-center gap-2 pl-4">
                        <CornerDownRight className="h-4 w-4 text-zinc-400 shrink-0" />
                        <input
                          type="text"
                          placeholder={`Reply to ${comment.author.name}...`}
                          value={replyText}
                          onChange={(e) => setReplyText(e.target.value)}
                          onKeyDown={(e) => {
                            if (e.key === 'Enter') handlePostReply(comment.id)
                          }}
                          className="flex-1 rounded-full border border-zinc-300 bg-white px-3 py-1 text-xs text-zinc-900 focus:outline-none dark:border-zinc-700 dark:bg-zinc-800 dark:text-zinc-100"
                          autoFocus
                        />
                        <button
                          onClick={() => handlePostReply(comment.id)}
                          disabled={!replyText.trim()}
                          className="rounded-full bg-[#0A66C2] px-2.5 py-1 text-[11px] font-semibold text-white disabled:opacity-40"
                        >
                          Reply
                        </button>
                      </div>
                    )}

                    {/* Nested Replies */}
                    {comment.replies && comment.replies.length > 0 && (
                      <div className="mt-2 space-y-2 pl-6 border-l-2 border-zinc-200 dark:border-zinc-700">
                        {comment.replies.map((reply) => (
                          <div key={reply.id} className="flex items-start gap-2">
                            <img
                              src={reply.author.avatar}
                              alt={reply.author.name}
                              className="h-6 w-6 rounded-full object-cover shrink-0"
                            />
                            <div className="flex-1 rounded-lg bg-zinc-100/70 p-2.5 text-xs dark:bg-zinc-800/50">
                              <p className="font-semibold text-zinc-900 dark:text-zinc-100">
                                {reply.author.name}
                              </p>
                              <p className="text-zinc-800 dark:text-zinc-200 mt-1">
                                {reply.content}
                              </p>
                            </div>
                          </div>
                        ))}
                      </div>
                    )}
                  </div>
                </div>
              </div>
            ))}
          </div>
        </div>
      )}

      {/* 5. PRODUCT ACTION MODALS (View Product, Pricing, Trial License) */}
      {post.embeddedProduct && (
        <Dialog open={Boolean(activeProductModal)} onOpenChange={() => setActiveProductModal(null)}>
          <DialogContent className="max-w-lg">
            {/* VIEW PRODUCT MODAL */}
            {activeProductModal === 'view' && (
              <div className="space-y-4">
                <DialogHeader>
                  <div className="flex items-center gap-2">
                    <span className="text-3xl">{post.embeddedProduct.icon}</span>
                    <div>
                      <DialogTitle className="text-lg font-bold text-zinc-900 dark:text-zinc-100">
                        {post.embeddedProduct.name}
                      </DialogTitle>
                      <span className="text-xs text-purple-600 font-semibold">{post.embeddedProduct.category}</span>
                    </div>
                  </div>
                </DialogHeader>

                <p className="text-xs font-semibold text-zinc-800 dark:text-zinc-200">
                  {post.embeddedProduct.tagline}
                </p>
                <p className="text-xs text-zinc-600 dark:text-zinc-400 leading-relaxed">
                  {post.embeddedProduct.description}
                </p>

                {post.embeddedProduct.keyFeatures && (
                  <div className="space-y-1.5 pt-2">
                    <h5 className="font-bold text-xs text-zinc-800 dark:text-zinc-200">Capabilities Included:</h5>
                    {post.embeddedProduct.keyFeatures.map((f, i) => (
                      <div key={i} className="flex items-center gap-2 text-xs text-zinc-600 dark:text-zinc-400">
                        <Check className="h-3.5 w-3.5 text-emerald-500 shrink-0" />
                        <span>{f}</span>
                      </div>
                    ))}
                  </div>
                )}

                <div className="flex items-center justify-between pt-3 border-t border-zinc-100 dark:border-zinc-800">
                  <span className="font-bold text-sm text-emerald-600 dark:text-emerald-400">
                    {post.embeddedProduct.pricing}
                  </span>
                  <div className="flex gap-2">
                    <button
                      onClick={() => setActiveProductModal('trial')}
                      className="rounded-full bg-gradient-to-r from-purple-600 to-indigo-600 px-4 py-1.5 text-xs font-bold text-white shadow-xs"
                    >
                      Start Free Trial
                    </button>
                    {post.embeddedProduct.demoUrl && (
                      <a
                        href={post.embeddedProduct.demoUrl}
                        target="_blank"
                        rel="noreferrer"
                        className="rounded-full bg-[#0A66C2] px-4 py-1.5 text-xs font-bold text-white hover:bg-[#004182]"
                      >
                        Open Sandbox →
                      </a>
                    )}
                  </div>
                </div>
              </div>
            )}

            {/* PRICING MODAL */}
            {activeProductModal === 'pricing' && (
              <div className="space-y-4">
                <DialogHeader>
                  <DialogTitle className="text-lg font-bold text-zinc-900 dark:text-zinc-100 flex items-center gap-2">
                    <DollarSign className="h-5 w-5 text-emerald-600" />
                    <span>Pricing & Subscription Tiers</span>
                  </DialogTitle>
                </DialogHeader>

                <div className="grid grid-cols-2 gap-3 pt-1">
                  <div className="rounded-xl border border-zinc-200 p-4 dark:border-zinc-800 space-y-2">
                    <span className="text-xs font-bold text-zinc-500 uppercase">Standard Enterprise</span>
                    <p className="text-xl font-black text-zinc-900 dark:text-zinc-100">$499 <span className="text-xs font-normal text-zinc-400">/ mo</span></p>
                    <ul className="text-[11px] text-zinc-600 dark:text-zinc-400 space-y-1">
                      <li>✓ Continuous AppSec scanning</li>
                      <li>✓ AI-BOM & LLM analyzer</li>
                      <li>✓ Standard SLAs</li>
                    </ul>
                  </div>
                  <div className="rounded-xl border border-purple-400 bg-purple-50/50 p-4 dark:border-purple-800 dark:bg-purple-950/20 space-y-2">
                    <span className="text-xs font-bold text-purple-600 uppercase">Defense Enclave</span>
                    <p className="text-xl font-black text-zinc-900 dark:text-zinc-100">$1,499 <span className="text-xs font-normal text-zinc-400">/ mo</span></p>
                    <ul className="text-[11px] text-zinc-600 dark:text-zinc-400 space-y-1">
                      <li>✓ Autonomous pentest queue</li>
                      <li>✓ XM Cyber Choke Point graph</li>
                      <li>✓ 24/7 Red Team support</li>
                    </ul>
                  </div>
                </div>

                <div className="flex justify-end pt-2">
                  <button
                    onClick={() => setActiveProductModal('trial')}
                    className="rounded-full bg-[#0A66C2] px-5 py-2 text-xs font-bold text-white hover:bg-[#004182]"
                  >
                    Activate 14-Day Trial
                  </button>
                </div>
              </div>
            )}

            {/* TRIAL KEY ACTIVATION MODAL */}
            {activeProductModal === 'trial' && (
              <div className="space-y-4">
                <DialogHeader>
                  <DialogTitle className="text-lg font-bold text-zinc-900 dark:text-zinc-100 flex items-center gap-2">
                    <Zap className="h-5 w-5 text-amber-500" />
                    <span>Instant 14-Day Trial Activation</span>
                  </DialogTitle>
                </DialogHeader>

                <div className="space-y-3 pt-1 text-xs">
                  <p className="text-zinc-600 dark:text-zinc-400">
                    Your sandbox trial key for <strong>{post.embeddedProduct.name}</strong> has been generated and provisioned. No credit card required.
                  </p>

                  <div className="space-y-1">
                    <label className="font-bold text-zinc-700 dark:text-zinc-300">
                      License Key
                    </label>
                    <div className="flex items-center justify-between rounded-lg border border-zinc-300 bg-zinc-100 p-2.5 font-mono text-xs dark:border-zinc-700 dark:bg-zinc-800">
                      <span className="font-bold text-purple-600 dark:text-purple-400">
                        {trialKey || 'TRIAL-EXP-9X42-2026'}
                      </span>
                      <button
                        onClick={() => {
                          navigator.clipboard?.writeText(trialKey || 'TRIAL-EXP-9X42-2026')
                          setCopiedTrialKey(true)
                          setTimeout(() => setCopiedTrialKey(false), 2000)
                        }}
                        className="rounded-md bg-white px-2 py-1 text-[11px] font-bold text-zinc-700 shadow-2xs dark:bg-zinc-700 dark:text-zinc-200"
                      >
                        {copiedTrialKey ? "Copied!" : "Copy"}
                      </button>
                    </div>
                  </div>
                </div>

                <div className="flex justify-between items-center pt-3 border-t border-zinc-100 dark:border-zinc-800">
                  <button
                    onClick={() => setActiveProductModal(null)}
                    className="rounded-full px-4 py-1.5 text-xs font-bold text-zinc-600"
                  >
                    Done
                  </button>
                  <a
                    href={post.embeddedProduct.demoUrl || "https://portal.expediteconsults.com"}
                    target="_blank"
                    rel="noreferrer"
                    className="rounded-full bg-[#0A66C2] px-5 py-2 text-xs font-bold text-white hover:bg-[#004182] flex items-center gap-1"
                  >
                    <span>Launch Trial Environment</span>
                    <ExternalLink className="h-3.5 w-3.5" />
                  </a>
                </div>
              </div>
            )}
          </DialogContent>
        </Dialog>
      )}
    </article>
  )
}
