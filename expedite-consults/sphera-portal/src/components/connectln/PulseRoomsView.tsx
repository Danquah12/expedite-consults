"use client"

import React, { useState, useEffect } from "react"
import {
  Radio,
  Mic,
  MicOff,
  Hand,
  Users,
  MessageSquare,
  Sparkles,
  Share2,
  X,
  Send,
  Volume2,
  Play,
  Pause,
  CheckCircle2,
  Plus,
  Newspaper,
  Shield,
  Clock,
  ExternalLink,
  ThumbsUp,
  Bookmark,
  TrendingUp,
  Award,
  BookOpen,
  Filter,
  Check,
  AlertTriangle,
  Zap,
  Target,
  FileText,
  Search,
  Globe,
  SlidersHorizontal,
  ChevronRight,
  ShieldCheck,
  RefreshCw,
  Copy,
  Mail
} from "lucide-react"
import {
  PulseArticle,
  PULSE_CATEGORIES,
  PULSE_ARTICLES_DATA,
  TODAY_AI_BRIEF,
  TODAY_CYBER_ADVISORIES,
  getEnclaveDomainAdvisories,
  getEnclavePulseArticles,
  getEnclavePulseCategories,
  getEnclaveAIBrief,
  getEnclavePulseRooms,
  getFormattedTodayDate,
  getLiveProfessionPulseArticles,
  AIDailyBriefItem,
  CyberThreatAdvisory
} from "@/lib/pulse-news-data"
import { pulseRoomsData, PulseRoom } from "@/lib/nextgen-data"
import { UserProfile } from "@/lib/connectln-data"
import { resolveUserProfilePicture, generatePersonalSignatureAvatar } from "@/lib/connectin-storage"
import { buildSharePreviewUrl, useSharePic } from "@/lib/connectin-share"
import {
  CveIntelStreamBanner,
  CveIntelDossierModal,
  ZeroDayAnnouncementPopup,
  buildCveIntelRecord,
  dispatchZeroDayAnnouncementEvent,
  CveIntelRecord,
} from "./CveIntelStreamModal"
import {
  Dialog,
  DialogContent,
  DialogHeader,
  DialogTitle,
} from "@/components/ui/dialog"

interface PulseRoomsViewProps {
  currentUser: UserProfile
  onNavigateTab?: (tab: string) => void
}

export function PulseRoomsView({ currentUser, onNavigateTab }: PulseRoomsViewProps) {
  const enclaveId = currentUser?.professionEnclave
  const rawUserRole = (currentUser?.role || "").trim()
  const isGenericSystemRole = /^(admin|superadmin|user|member|guest|demo|staff|moderator)$/i.test(rawUserRole)
  const professionTitle =
    String((currentUser as any)?.professionTitle || (currentUser as any)?.profession || "").trim() ||
    (!isGenericSystemRole ? rawUserRole : "") ||
    currentUser?.headline?.split("|")[0]?.split("·")[0]?.trim() ||
    "Enterprise Operations & Security"
  const categories = getEnclavePulseCategories(enclaveId)
  const [aiBrief, setAiBrief] = useState<AIDailyBriefItem>(() => getEnclaveAIBrief(enclaveId))
  const [domainAdvisories, setDomainAdvisories] = useState<CyberThreatAdvisory[]>(() =>
    getEnclaveDomainAdvisories(enclaveId)
  )

  // Master View Mode
  const [pulseMode, setPulseMode] = useState<'news' | 'ai_brief' | 'cyber_threats' | 'audio_rooms'>('news')

  // News Filtering & Live Sync State
  const [selectedCategory, setSelectedCategory] = useState<string>('All')
  const [searchQuery, setSearchQuery] = useState<string>('')
  const [articles, setArticles] = useState<PulseArticle[]>(() => [
    ...getLiveProfessionPulseArticles(professionTitle, enclaveId),
    ...getEnclavePulseArticles(enclaveId),
  ])
  const [selectedArticle, setSelectedArticle] = useState<PulseArticle | null>(null)
  const [isSyncing, setIsSyncing] = useState<boolean>(false)
  const [lastSyncedAt, setLastSyncedAt] = useState<string>('Just now')
  const [liveDateLabel, setLiveDateLabel] = useState<string>(() => getFormattedTodayDate())
  const [liveExternalCount, setLiveExternalCount] = useState<number>(12)
  const [nextSyncSeconds, setNextSyncSeconds] = useState<number>(45)
  const [tickerIndex, setTickerIndex] = useState<number>(0)
  const [zeroDayCount, setZeroDayCount] = useState<number>(10)
  const [zeroDayQuery, setZeroDayQuery] = useState<string>('')
  const [isHuntingZeroDay, setIsHuntingZeroDay] = useState<boolean>(false)
  const [lastHuntedArticle, setLastHuntedArticle] = useState<PulseArticle | null>(null)
  const [activeCveDossier, setActiveCveDossier] = useState<CveIntelRecord | null>(null)
  const [popupZeroDayRecord, setPopupZeroDayRecord] = useState<CveIntelRecord | null>(null)

  // Publish Live Pulse Report Modal State
  const [showPublishModal, setShowPublishModal] = useState<boolean>(false)
  const [newReportTitle, setNewReportTitle] = useState<string>('')
  const [newReportSummary, setNewReportSummary] = useState<string>('')
  const [newReportCategory, setNewReportCategory] = useState<string>('Cybersecurity')
  const [newReportSourceUrl, setNewReportSourceUrl] = useState<string>('')
  const [isPublishingReport, setIsPublishingReport] = useState<boolean>(false)

  // Audio Playback Simulation for AI Brief
  const [isPlayingAudio, setIsPlayingAudio] = useState<boolean>(false)

  // Upvotes & Bookmark state
  const [upvotedIds, setUpvotedIds] = useState<string[]>([])
  const [savedArticleIds, setSavedArticleIds] = useState<string[]>([])

  // Share Pulse Card Modal State (ConnectLn Logo + User Profile Picture Card)
  const [articleToShare, setArticleToShare] = useState<PulseArticle | null>(null)
  const [shareFeedback, setShareFeedback] = useState<string | null>(null)
  const [copyFeedback, setCopyFeedback] = useState<boolean>(false)

  const sharerName = currentUser?.name || "Kwesi Asiedu"
  const sharerRole = professionTitle || currentUser?.headline || currentUser?.role || "Verified Professional · ConnectLn"
  const userProfilePic = resolveUserProfilePicture(currentUser)
  const sharePic = useSharePic(userProfilePic)

  const getPulseSharePayload = (art: PulseArticle) => {
    const deepParams = new URLSearchParams({
      tab: "pulserooms",
      pulseId: art.id,
      pulseTitle: art.title.slice(0, 140),
      pulseCat: art.category || "Cybersecurity",
      pulseSum: (art.summary || "").slice(0, 220),
    })
    if (art.coverImage && art.coverImage.startsWith("http")) {
      deepParams.set("pulseImg", art.coverImage)
    }
    if (art.sourceLinks?.[0]?.url) {
      deepParams.set("pulseSrc", art.sourceLinks[0].url)
    }
    const shareUrl = buildSharePreviewUrl({
      to: `/connectin?${deepParams.toString()}`,
      title: art.title,
      sharerName,
      pic: sharePic,
      subtitle: `Pulse Intelligence · ${art.category}`,
    })
    const takeawayLine =
      art.aiKeyTakeaways && art.aiKeyTakeaways.length > 0
        ? `\n• ${art.aiKeyTakeaways.slice(0, 2).join("\n• ")}`
        : ""
    const shareText = `${art.title} — Shared by ${sharerName} via ConnectLn Pulse (${art.category})${takeawayLine}`
    return { shareUrl, shareText }
  }

  const handleShareWhatsApp = (art: PulseArticle) => {
    const { shareUrl, shareText } = getPulseSharePayload(art)
    window.open(
      `https://api.whatsapp.com/send?text=${encodeURIComponent(`${shareText}\n\n${shareUrl}`)}`,
      "_blank",
      "noopener,noreferrer"
    )
    setShareFeedback("Opening WhatsApp with your ConnectLn Logo & Profile Picture card...")
    setTimeout(() => setShareFeedback(null), 4000)
  }

  const handleShareLinkedIn = (art: PulseArticle) => {
    const { shareUrl, shareText } = getPulseSharePayload(art)
    if (navigator.clipboard) {
      navigator.clipboard.writeText(`${shareText}\n\n${shareUrl}`).catch(() => {})
    }
    window.open(
      `https://www.linkedin.com/sharing/share-offsite/?url=${encodeURIComponent(shareUrl)}`,
      "_blank",
      "noopener,noreferrer"
    )
    setShareFeedback("Opening LinkedIn Share (caption also copied to clipboard)...")
    setTimeout(() => setShareFeedback(null), 4000)
  }

  const handleShareFacebook = (art: PulseArticle) => {
    const { shareUrl, shareText } = getPulseSharePayload(art)
    window.open(
      `https://www.facebook.com/sharer/sharer.php?u=${encodeURIComponent(shareUrl)}&quote=${encodeURIComponent(shareText)}`,
      "_blank",
      "noopener,noreferrer"
    )
    setShareFeedback("Opening Facebook Share with your ConnectLn Logo & Profile Picture card...")
    setTimeout(() => setShareFeedback(null), 4000)
  }

  const handleShareInstagram = (art: PulseArticle) => {
    const { shareUrl, shareText } = getPulseSharePayload(art)
    if (navigator.clipboard) {
      navigator.clipboard.writeText(`${shareText}\n\n${shareUrl}`).catch(() => {})
    }
    setShareFeedback("Copied ConnectLn Pulse caption & link! Paste into your Instagram Story, Bio, or Direct Message.")
    window.open("https://www.instagram.com/", "_blank", "noopener,noreferrer")
    setTimeout(() => setShareFeedback(null), 5000)
  }

  const handleShareTwitter = (art: PulseArticle) => {
    const { shareUrl, shareText } = getPulseSharePayload(art)
    window.open(
      `https://twitter.com/intent/tweet?text=${encodeURIComponent(shareText)}&url=${encodeURIComponent(shareUrl)}`,
      "_blank",
      "noopener,noreferrer"
    )
    setShareFeedback("Opening X (Twitter) with your ConnectLn Logo & Profile Picture card...")
    setTimeout(() => setShareFeedback(null), 4000)
  }

  const handleShareEmail = (art: PulseArticle) => {
    const { shareUrl, shareText } = getPulseSharePayload(art)
    const subject = encodeURIComponent(`[ConnectLn Pulse] ${art.title} — Shared by ${sharerName}`)
    const body = encodeURIComponent(`${shareText}\n\nRead full analysis on ConnectLn:\n${shareUrl}`)
    window.location.href = `mailto:?subject=${subject}&body=${body}`
    setShareFeedback("Opening your email client with the ConnectLn Pulse intelligence link...")
    setTimeout(() => setShareFeedback(null), 4000)
  }

  const handleCopyShareLink = (art: PulseArticle) => {
    const { shareUrl, shareText } = getPulseSharePayload(art)
    if (navigator.clipboard) {
      navigator.clipboard.writeText(`${shareText}\n\n${shareUrl}`).catch(() => {})
    }
    setCopyFeedback(true)
    setShareFeedback("Copied ConnectLn Pulse share card link & summary to clipboard!")
    setTimeout(() => {
      setCopyFeedback(false)
      setShareFeedback(null)
    }, 3500)
  }

  const openShareForAdvisory = (adv: CyberThreatAdvisory) => {
    setArticleToShare({
      id: `adv-share-${adv.id}`,
      title: `🚨 [${adv.cveId}] ${adv.title}`,
      summary: adv.summary,
      fullContent: `${adv.summary}\n\nRecommended Mitigation: ${adv.mitigationAction}`,
      category: "Cybersecurity",
      publishedAt: adv.publishedAt,
      readTime: "3 min read",
      author: {
        name: sharerName,
        role: sharerRole,
        avatar: userProfilePic,
        source: "ConnectLn Threat Radar",
      },
      coverImage: "https://images.unsplash.com/photo-1550751827-4bd374c3f58b?w=900&auto=format&fit=crop&q=80",
      aiKeyTakeaways: [
        `Advisory ID: ${adv.cveId} (${adv.severity})`,
        `Recommended Protocol: ${adv.mitigationAction}`,
      ],
      sourceLinks: [
        { title: `${adv.cveId} Official Record`, url: adv.sourceUrl, domain: "cisa.gov / nist.gov" },
      ],
      tags: [adv.cveId, "ZeroDay", "ThreatRadar", "ConnectLnPulse"],
      upvotesCount: 128,
      commentsCount: 24,
      isBreaking: true,
    })
  }

  const openShareForAIBrief = (pillarTitle?: string, pillarSummary?: string, pillarUrl?: string) => {
    setArticleToShare({
      id: `aibrief-share-${Date.now()}`,
      title: pillarTitle ? `${pillarTitle} — ${aiBrief.headline}` : aiBrief.headline,
      summary: pillarSummary || aiBrief.executiveSummary,
      fullContent: pillarSummary || aiBrief.executiveSummary,
      category: "AI Daily Brief",
      publishedAt: aiBrief.date,
      readTime: aiBrief.audioDuration,
      author: {
        name: sharerName,
        role: sharerRole,
        avatar: userProfilePic,
        source: "ConnectLn AI Daily Brief",
      },
      coverImage: "https://images.unsplash.com/photo-1620712943543-bcc4688e7485?w=900&auto=format&fit=crop&q=80",
      aiKeyTakeaways: aiBrief.keyPillars.map((p) => `${p.emoji} ${p.pillar}: ${p.summary}`),
      sourceLinks: [
        { title: "Grounded Source", url: pillarUrl || "https://www.conectln.com/connectin", domain: "conectln.com" },
      ],
      tags: ["AIDailyBrief", "ConnectLnPulse", "ExecutiveIntelligence"],
      upvotesCount: 310,
      commentsCount: 42,
      isBreaking: true,
    })
  }

  const openShareForAudioRoom = (room: PulseRoom) => {
    setArticleToShare({
      id: `room-share-${room.id}`,
      title: `🎙️ Live Pulse Audio Stage: ${room.title}`,
      summary: `Join ${room.listenersCount} professionals listening live in the ${room.category} stage hosted by ${room.speakers.map((s) => s.name).join(", ")}.`,
      fullContent: `Live Pulse Audio Stage (${room.category}) started ${room.startedAt}.`,
      category: room.category,
      publishedAt: `LIVE NOW · ${room.listenersCount} listening`,
      readTime: "Live Audio Stage",
      author: {
        name: sharerName,
        role: sharerRole,
        avatar: userProfilePic,
        source: "ConnectLn Live Audio Stage",
      },
      coverImage: "https://images.unsplash.com/photo-1590602847861-f357a9332bbc?w=900&auto=format&fit=crop&q=80",
      aiKeyTakeaways: [
        `Hosted by ${room.speakers.map((s) => `${s.name} (${s.role})`).join(", ")}`,
        `${room.listenersCount} verified practitioners currently in the room`,
      ],
      sourceLinks: [
        { title: "Join ConnectLn Pulse Stage", url: "https://www.conectln.com/connectin?tab=pulse", domain: "conectln.com" },
      ],
      tags: ["LiveAudioStage", "ConnectLnPulse", room.category.replace(/\s+/g, "")],
      upvotesCount: room.listenersCount,
      commentsCount: 19,
      isBreaking: true,
    })
  }

  // Audio Stage / Room State
  const [rooms, setRooms] = useState<PulseRoom[]>(() => getEnclavePulseRooms(enclaveId))
  const [activeRoom, setActiveRoom] = useState<PulseRoom | null>(null)
  const [isMuted, setIsMuted] = useState(false)
  const [handRaised, setHandRaised] = useState(false)
  const [chatMessages, setChatMessages] = useState<{ sender: string; text: string }[]>([
    { sender: "Samantha Wei", text: "Great point regarding vector index isolation Elena!" },
    { sender: "Devon Hughes", text: "Are you benchmarking on AWS Graviton4 or x86?" }
  ])
  const [chatInput, setChatInput] = useState("")

  const fetchLivePulseFeed = React.useCallback(async () => {
    setIsSyncing(true)
    try {
      const params = new URLSearchParams()
      if (enclaveId) params.set('enclave', enclaveId)
      if (professionTitle) params.set('profession', professionTitle)
      const res = await fetch(`/api/connectin/pulse?${params.toString()}`, {
        cache: 'no-store',
      })
      if (res.ok) {
        const data = await res.json()
        if (Array.isArray(data.articles) && data.articles.length > 0) {
          setArticles(data.articles)
        }
        if (Array.isArray(data.advisories) && data.advisories.length > 0) {
          setDomainAdvisories(data.advisories)
        }
        if (data.aiBrief) {
          setAiBrief(data.aiBrief)
        }
        if (data.formattedDate) {
          setLiveDateLabel(data.formattedDate)
        }
        if (typeof data.liveExternalCount === 'number') {
          setLiveExternalCount(data.liveExternalCount)
        }
        if (typeof data.zeroDayCount === 'number') {
          setZeroDayCount(data.zeroDayCount)
        }
        const nowTime = new Date().toLocaleTimeString('en-US', {
          hour: 'numeric',
          minute: '2-digit',
          second: '2-digit',
        })
        setLastSyncedAt(nowTime)
        setNextSyncSeconds(45)
      }
    } catch {
      // Keep local fallback articles on network error
    } finally {
      setIsSyncing(false)
    }
  }, [enclaveId, professionTitle])

  useEffect(() => {
    setArticles([
      ...getLiveProfessionPulseArticles(professionTitle, enclaveId),
      ...getEnclavePulseArticles(enclaveId),
    ])
    setDomainAdvisories(getEnclaveDomainAdvisories(enclaveId))
    setAiBrief(getEnclaveAIBrief(enclaveId))
    setRooms(getEnclavePulseRooms(enclaveId))
    setSelectedCategory('All')
    fetchLivePulseFeed()

    // 1-second countdown heartbeat that triggers a live fetch every 45 seconds
    const countdownTimer = setInterval(() => {
      setNextSyncSeconds((prev) => {
        if (prev <= 1) {
          fetchLivePulseFeed()
          return 45
        }
        return prev - 1
      })
    }, 1000)

    // Rotate live breaking wire ticker every 10 seconds for comfortable reading
    const tickerTimer = setInterval(() => {
      setTickerIndex((prev) => prev + 1)
    }, 10000)

    // Re-sync immediately when user returns to browser tab
    const handleVisibilityOrFocus = () => {
      if (document.visibilityState === 'visible') {
        fetchLivePulseFeed()
      }
    }
    window.addEventListener('focus', handleVisibilityOrFocus)
    document.addEventListener('visibilitychange', handleVisibilityOrFocus)

    return () => {
      clearInterval(countdownTimer)
      clearInterval(tickerTimer)
      window.removeEventListener('focus', handleVisibilityOrFocus)
      document.removeEventListener('visibilitychange', handleVisibilityOrFocus)
    }
  }, [enclaveId, professionTitle, fetchLivePulseFeed])

  // Direct Deep-Link Handler: When anyone opens a shared Pulse link (or re-shared link), direct them straight to that exact Pulse content!
  const hasAutoOpenedSharedRef = React.useRef<string | null>(null)
  useEffect(() => {
    if (typeof window === 'undefined') return
    const params = new URLSearchParams(window.location.search)
    const sharedPulseId = (params.get('pulseId') || '').trim()
    const sharedPulseTitle = (params.get('pulseTitle') || '').trim()
    const sharedPulseCat = (params.get('pulseCat') || 'Cybersecurity').trim()
    const sharedPulseSum = (params.get('pulseSum') || '').trim()
    const sharedPulseImg = (params.get('pulseImg') || '').trim()
    const sharedPulseSrc = (params.get('pulseSrc') || '').trim()

    if (!sharedPulseId && !sharedPulseTitle) return
    const key = `${sharedPulseId}|${sharedPulseTitle}`
    if (hasAutoOpenedSharedRef.current === key) return

    // 1. Check if the article already exists in current articles list
    const normTitle = sharedPulseTitle.toLowerCase()
    let matched = articles.find(
      (a) =>
        (sharedPulseId && a.id === sharedPulseId) ||
        (normTitle && a.title.toLowerCase() === normTitle) ||
        (normTitle && a.title.toLowerCase().includes(normTitle.slice(0, 36)))
    )

    // 2. If not in articles yet (e.g. dynamically hunted Zero-Day, Threat Advisory, AI Brief, or Audio Room shared by another user), reconstruct it immediately so the viewer sees the full content right away!
    if (!matched && sharedPulseTitle) {
      const reconstructed: PulseArticle = {
        id: sharedPulseId || `shared-pulse-${Date.now()}`,
        title: sharedPulseTitle,
        summary:
          sharedPulseSum ||
          `Live intelligence briefing shared on ConnectLn Pulse (${sharedPulseCat}).`,
        fullContent: `${
          sharedPulseSum || sharedPulseTitle
        }\n\nThis intelligence report was shared directly via ConnectLn Pulse. Use the "Share Pulse Card" button above to share this dossier with your network on LinkedIn, WhatsApp, Facebook, Instagram, X, or Email with your ConnectLn Logo & Profile Picture card.`,
        category: (sharedPulseCat as any) || 'Cybersecurity',
        publishedAt: 'Just happened · Shared Live',
        readTime: '3 min read',
        author: {
          name: 'ConnectLn Pulse Intelligence',
          role: 'Verified Live Intelligence Wire',
          avatar: '/brand/connectln-icon-256.png',
          source: 'ConnectLn Pulse',
        },
        coverImage:
          sharedPulseImg ||
          'https://images.unsplash.com/photo-1550751827-4bd374c3f58b?w=900&auto=format&fit=crop&q=80',
        aiKeyTakeaways: [
          sharedPulseSum || sharedPulseTitle,
          `Verified under ConnectLn Pulse (${sharedPulseCat}) — ready for immediate review and team sharing.`,
        ],
        sourceLinks: [
          {
            title: 'Official Grounded Source Reference',
            url: sharedPulseSrc || 'https://www.conectln.com/connectin?tab=pulserooms',
            domain: 'conectln.com',
          },
        ],
        tags: [sharedPulseCat.replace(/\s+/g, ''), 'ConnectLnPulse', 'SharedIntelligence'],
        upvotesCount: 184,
        commentsCount: 29,
        isBreaking: true,
        biasRating: {
          factCheckStatus: 'Statutorily Verified ✓',
          credibilityScore: 99,
        },
      }
      matched = reconstructed
      setArticles((prev) =>
        prev.some((p) => p.id === reconstructed.id) ? prev : [reconstructed, ...prev]
      )
    } else if (matched) {
      // Move the shared article to the #1 spot at the top of the Pulse feed
      const target = matched
      setArticles((prev) => [target, ...prev.filter((p) => p.id !== target.id)])
    }

    if (matched) {
      hasAutoOpenedSharedRef.current = key
      setPulseMode('news')
      setSelectedCategory('All')
      setSelectedArticle(matched)
      setTimeout(() => {
        const el = document.getElementById(`pulse-card-${matched!.id}`)
        if (el) {
          el.scrollIntoView({ behavior: 'smooth', block: 'center' })
        }
      }, 300)
    }
  }, [articles])

  const handlePublishPulseReport = async (e: React.FormEvent) => {
    e.preventDefault()
    if (!newReportTitle.trim() || !newReportSummary.trim()) return
    setIsPublishingReport(true)
    try {
      const res = await fetch('/api/connectin/pulse', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          title: newReportTitle.trim(),
          summary: newReportSummary.trim(),
          category: newReportCategory,
          sourceUrl: newReportSourceUrl.trim() || 'https://conectln.com/connectin',
          authorName: currentUser?.name || 'Verified ConnectLn Member',
          authorRole: professionTitle || currentUser?.role || 'Verified Practitioner',
          authorAvatar: currentUser?.avatar || '',
        }),
      })
      if (res.ok) {
        const data = await res.json()
        if (data.article) {
          setArticles((prev) => [data.article, ...prev])
        }
        setNewReportTitle('')
        setNewReportSummary('')
        setNewReportSourceUrl('')
        setShowPublishModal(false)
      }
    } finally {
      setIsPublishingReport(false)
    }
  }

  const openCveFromAdvisory = (adv: CyberThreatAdvisory): CveIntelRecord => {
    const rec = buildCveIntelRecord(adv.cveId, {
      title: adv.title,
      severity: adv.severity,
      cvssVector: adv.vector,
      affectedSystems: adv.affectedSystems,
      whatItIs: adv.summary,
      remediation: adv.mitigationAction,
      publishedAt: adv.publishedAt,
      cisaStatus: adv.cisaEmergencyStatus,
      isZeroDay: /0-day|zero-day|kev|critical|emergency|ransomware/i.test(
        `${adv.severity} ${adv.title} ${adv.cisaEmergencyStatus || ""}`
      ),
    })
    setActiveCveDossier(rec)
    return rec
  }

  const handleHuntZeroDay = async (overrideQuery?: string) => {
    const target = (overrideQuery !== undefined ? overrideQuery : zeroDayQuery).trim()
    setIsHuntingZeroDay(true)
    try {
      const res = await fetch('/api/connectin/pulse', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          action: 'hunt_zeroday',
          targetQuery: target,
        }),
      })
      if (res.ok) {
        const data = await res.json()
        if (data.article) {
          setArticles((prev) => [data.article, ...prev.filter((a) => a.id !== data.article.id)])
          setLastHuntedArticle(data.article)
          setSelectedCategory('All')
        }
        if (data.advisory) {
          setDomainAdvisories((prev) => [data.advisory, ...prev])
          setZeroDayCount((prev) => prev + 1)
          const rec = buildCveIntelRecord(data.advisory.cveId, {
            title: data.advisory.title,
            severity: data.advisory.severity,
            cvssVector: data.advisory.vector,
            affectedSystems: data.advisory.affectedSystems,
            whatItIs: data.advisory.summary,
            remediation: data.advisory.mitigationAction,
            publishedAt: data.advisory.publishedAt,
            cisaStatus: data.advisory.cisaEmergencyStatus,
            isZeroDay: true,
          })
          dispatchZeroDayAnnouncementEvent(rec)
          setPopupZeroDayRecord(rec)
        }
      }
    } finally {
      setIsHuntingZeroDay(false)
    }
  }

  const handleAnnounceAdvisoryToFeed = async (adv: CyberThreatAdvisory) => {
    const res = await fetch('/api/connectin/pulse', {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({
        title: `🚨 [FIRST TO ANNOUNCE · ${adv.cveId}] ${adv.title}`,
        summary: `${adv.summary} Mandatory Mitigation: ${adv.mitigationAction}`,
        category: 'Cybersecurity',
        sourceUrl: adv.sourceUrl,
        authorName: 'CISA & NVD Threat Radar',
        authorRole: 'First-to-Announce Security Advisory',
      }),
    })
    if (res.ok) {
      const data = await res.json()
      if (data.article) {
        setArticles((prev) => [data.article, ...prev])
        setLastHuntedArticle(data.article)
        setPulseMode('news')
        const rec = buildCveIntelRecord(adv.cveId, {
          title: adv.title,
          severity: adv.severity,
          cvssVector: adv.vector,
          affectedSystems: adv.affectedSystems,
          whatItIs: adv.summary,
          remediation: adv.mitigationAction,
          publishedAt: '🚨 Zero-Day Announced on Pulse',
          cisaStatus: adv.cisaEmergencyStatus,
          isZeroDay: true,
        })
        dispatchZeroDayAnnouncementEvent(rec)
        setPopupZeroDayRecord(rec)
      }
    }
  }

  const handleSendChat = (e: React.FormEvent) => {
    e.preventDefault()
    if (!chatInput.trim()) return
    setChatMessages(prev => [...prev, { sender: currentUser.name, text: chatInput.trim() }])
    setChatInput("")
  }

  const toggleUpvote = (id: string) => {
    setUpvotedIds(prev =>
      prev.includes(id) ? prev.filter(item => item !== id) : [...prev, id]
    )
    setArticles(prev =>
      prev.map(art => {
        if (art.id !== id) return art
        const isUpvoted = upvotedIds.includes(id)
        return {
          ...art,
          upvotesCount: isUpvoted ? art.upvotesCount - 1 : art.upvotesCount + 1
        }
      })
    )
  }

  const toggleSaveArticle = (id: string) => {
    setSavedArticleIds(prev =>
      prev.includes(id) ? prev.filter(item => item !== id) : [...prev, id]
    )
  }

  // Filtered Articles
  const filteredArticles = articles.filter(art => {
    const matchCategory = selectedCategory === 'All' || art.category === selectedCategory
    const matchSearch = !searchQuery || (
      art.title.toLowerCase().includes(searchQuery.toLowerCase()) ||
      art.summary.toLowerCase().includes(searchQuery.toLowerCase()) ||
      art.tags.some(t => t.toLowerCase().includes(searchQuery.toLowerCase()))
    )
    return matchCategory && matchSearch
  })

  return (
    <div className="mx-auto max-w-7xl space-y-6 pb-28">
      {/* 1. TOP PULSE BANNER */}
      <div className="rounded-2xl border border-zinc-200/90 dark:border-zinc-800 bg-white dark:bg-zinc-900 p-5 sm:p-6 text-zinc-900 dark:text-zinc-100 shadow-xs relative overflow-hidden">
        <div className="flex flex-col lg:flex-row lg:items-center justify-between gap-5">
          <div className="space-y-1.5">
            <div className="flex items-center gap-2 flex-wrap">
              <span className="rounded-full bg-blue-50 dark:bg-blue-950/50 px-3 py-0.5 text-xs font-semibold text-[#0A66C2] dark:text-sky-300 border border-blue-200/60 dark:border-blue-800/60 flex items-center gap-1.5">
                <Newspaper className="h-3.5 w-3.5" />
                {enclaveId === 'trades_construction'
                  ? "ConnectLn Pulse · Construction & Skilled Trades"
                  : enclaveId === 'healthcare_medicine'
                  ? "ConnectLn Pulse · Healthcare & Medicine"
                  : enclaveId === 'automotive_mechanics'
                  ? "ConnectLn Pulse · Automotive & Diagnostics"
                  : "ConnectLn Pulse · Industry Insights"}
              </span>
              <span className="rounded-full bg-emerald-50 dark:bg-emerald-950/50 px-2.5 py-0.5 text-xs font-semibold text-emerald-700 dark:text-emerald-300 border border-emerald-200/60 dark:border-emerald-800/60 flex items-center gap-1.5">
                <span className="h-2 w-2 rounded-full bg-emerald-500 animate-ping" />
                <span>LIVE WIRE · {liveDateLabel} · Synced {lastSyncedAt}</span>
              </span>
              <span className="rounded-full bg-amber-50 dark:bg-amber-950/50 px-2.5 py-0.5 text-[11px] font-semibold text-amber-800 dark:text-amber-300 border border-amber-200/60 dark:border-amber-800/60">
                ⚡ {liveExternalCount} Live External Feeds Active (CISA KEV · HN Wire · Enclave Telemetry)
              </span>
            </div>

            <h1 className="text-xl sm:text-2xl font-bold tracking-tight text-zinc-900 dark:text-zinc-100">
              {enclaveId === 'trades_construction'
                ? "Trade News, Daily Safety Briefings & Standards"
                : enclaveId === 'healthcare_medicine'
                ? "Clinical News, Daily Medical Briefings & Alerts"
                : enclaveId === 'automotive_mechanics'
                ? "Automotive News, Shop Briefings & Safety Bulletins"
                : "Professional News, Daily Briefings & Industry Signals"}
            </h1>
            <p className="text-xs sm:text-sm text-zinc-600 dark:text-zinc-400 max-w-2xl leading-relaxed">
              {enclaveId === 'trades_construction'
                ? "Verified mass timber breakthroughs, OSHA job-site safety directives, commercial framing standards, and heavy tooling reviews."
                : enclaveId === 'healthcare_medicine'
                ? "Peer-reviewed clinical trials, FDA alerts, emergency surgery protocols, and trauma resuscitation standards."
                : enclaveId === 'automotive_mechanics'
                ? "EV powertrain breakthroughs, NHTSA safety bulletins, oscilloscope diagnostic guides, and commercial fleet standards."
                : "Key industry breakthroughs, verified whitepapers, architecture guides, and professional milestones with grounded citations."}
            </p>
          </div>

          {/* Mode Switcher */}
          <div className="flex items-center gap-1 bg-zinc-100 dark:bg-zinc-800 p-1 rounded-full border border-zinc-200 dark:border-zinc-700 shrink-0 flex-wrap">
            <button
              type="button"
              onClick={() => setPulseMode('news')}
              className={`px-3.5 py-1.5 text-xs font-semibold rounded-full transition-all flex items-center gap-1.5 cursor-pointer ${
                pulseMode === 'news'
                  ? "bg-[#0A66C2] text-white shadow-xs"
                  : "text-zinc-600 dark:text-zinc-300 hover:text-zinc-900 dark:hover:text-white"
              }`}
            >
              <Newspaper className="h-3.5 w-3.5" />
              <span>Articles Feed</span>
            </button>

            <button
              type="button"
              onClick={() => setPulseMode('ai_brief')}
              className={`px-3.5 py-1.5 text-xs font-semibold rounded-full transition-all flex items-center gap-1.5 cursor-pointer ${
                pulseMode === 'ai_brief'
                  ? "bg-purple-600 text-white shadow-xs"
                  : "text-zinc-600 dark:text-zinc-300 hover:text-zinc-900 dark:hover:text-white"
              }`}
            >
              <Sparkles className="h-3.5 w-3.5" />
              <span>AI Daily Brief</span>
            </button>

            <button
              type="button"
              onClick={() => setPulseMode('cyber_threats')}
              className={`px-3.5 py-1.5 text-xs font-semibold rounded-full transition-all flex items-center gap-1.5 cursor-pointer ${
                pulseMode === 'cyber_threats'
                  ? "bg-amber-600 text-white shadow-xs"
                  : "text-zinc-600 dark:text-zinc-300 hover:text-zinc-900 dark:hover:text-white"
              }`}
            >
              {enclaveId === 'trades_construction' ? (
                <>
                  <AlertTriangle className="h-3.5 w-3.5" />
                  <span>Safety Radar</span>
                </>
              ) : enclaveId === 'healthcare_medicine' ? (
                <>
                  <ShieldCheck className="h-3.5 w-3.5" />
                  <span>Clinical Radar</span>
                </>
              ) : enclaveId === 'automotive_mechanics' ? (
                <>
                  <Zap className="h-3.5 w-3.5" />
                  <span>Safety Bulletins</span>
                </>
              ) : (
                <>
                  <Shield className="h-3.5 w-3.5" />
                  <span>Threat Radar</span>
                </>
              )}
            </button>

            <button
              type="button"
              onClick={() => setPulseMode('audio_rooms')}
              className={`px-3.5 py-1.5 text-xs font-semibold rounded-full transition-all flex items-center gap-1.5 cursor-pointer ${
                pulseMode === 'audio_rooms'
                  ? "bg-emerald-600 text-white shadow-xs"
                  : "text-zinc-600 dark:text-zinc-300 hover:text-zinc-900 dark:hover:text-white"
              }`}
            >
              <Radio className="h-3.5 w-3.5 text-red-500 animate-pulse" />
              <span>Audio Rooms ({rooms.length})</span>
            </button>
          </div>
        </div>

        {/* Dynamic Category Filter Ribbon (Visible in News Feed) */}
        {pulseMode === 'news' && (
          <div className="mt-3 sm:mt-4 pt-3 border-t border-zinc-100 dark:border-zinc-800 flex md:flex-wrap items-center gap-1.5 overflow-x-auto md:overflow-visible no-scrollbar pb-1 text-xs">
            <span className="text-[11px] font-bold uppercase tracking-wider text-zinc-500 dark:text-zinc-400 shrink-0 mr-1 flex items-center gap-1">
              <Filter className="h-3.5 w-3.5 text-[#0A66C2]" /> Topics:
            </span>
            {categories.map((cat) => {
              const isSelected = selectedCategory === cat.id
              return (
                <button
                  key={cat.id}
                  type="button"
                  onClick={() => setSelectedCategory(cat.id)}
                  className={`rounded-full px-3 py-1 text-xs font-medium transition-all shrink-0 flex items-center gap-1.5 cursor-pointer ${
                    isSelected
                      ? "bg-[#0A66C2] text-white font-semibold shadow-xs"
                      : "bg-zinc-100 dark:bg-zinc-800 text-zinc-700 dark:text-zinc-300 hover:bg-zinc-200/80 dark:hover:bg-zinc-700 border border-zinc-200/70 dark:border-zinc-700/70"
                  }`}
                >
                  {cat.icon && !cat.label.startsWith(cat.icon) && <span>{cat.icon}</span>}
                  <span>{cat.label}</span>
                </button>
              )
            })}
          </div>
        )}
      </div>

      {/* LIVE NVD / EXPLOIT-DB / METASPLOIT / SEARCHSPLOIT CVE STREAM (Turns RED on Active Zero-Day + Popup) */}
      <CveIntelStreamBanner />

      {/* ========================================================================= */}
      {/* MODE 1: PROFESSIONAL NEWS & RESEARCH FEED */}
      {/* ========================================================================= */}
      {pulseMode === 'news' && (
        <div className="space-y-5">
          {/* Continuous Live Breaking Wire Ticker (Turns RED when Zero-Day CVEs are announced/active) */}
          {articles.length > 0 && (() => {
            const spotlightArt = articles[tickerIndex % articles.length]
            const isZeroDaySpotlight =
              zeroDayCount > 0 ||
              /0-day|zero-day|cve-|breach|kev|critical/i.test(spotlightArt?.title || "")
            return (
              <div
                className={`rounded-xl border px-3.5 sm:px-4 py-2.5 text-white shadow-xs flex flex-col sm:flex-row sm:items-center justify-between gap-1.5 sm:gap-3 transition-colors ${
                  isZeroDaySpotlight
                    ? "border-red-500/70 bg-gradient-to-r from-red-950 via-red-900/90 to-slate-950 ring-1 ring-red-500/35"
                    : "border-emerald-500/30 bg-gradient-to-r from-slate-900 via-zinc-900 to-slate-900"
                }`}
              >
                <div className="flex items-center gap-2 min-w-0 w-full sm:flex-1">
                  <span
                    className={`inline-flex items-center gap-1.5 rounded-full border px-2.5 py-0.5 text-[10px] font-extrabold uppercase tracking-wider shrink-0 ${
                      isZeroDaySpotlight
                        ? "bg-red-600/80 border-red-300/60 text-white"
                        : "bg-emerald-500/20 border-emerald-400/40 text-emerald-300"
                    }`}
                  >
                    <span
                      className={`h-2 w-2 rounded-full animate-ping ${
                        isZeroDaySpotlight ? "bg-white" : "bg-emerald-400"
                      }`}
                    />
                    {isZeroDaySpotlight ? "🔴 ZERO-DAY LIVE WIRE" : "LIVE WIRE STREAM"}
                  </span>
                  <button
                    type="button"
                    onClick={() => setSelectedArticle(spotlightArt)}
                    className="text-xs sm:text-sm font-bold text-zinc-100 hover:text-sky-300 truncate text-left cursor-pointer transition-colors"
                  >
                    [{spotlightArt?.category}]{" "}
                    {spotlightArt?.title}
                  </button>
                </div>
                <div className="flex items-center gap-2 text-[11px] text-zinc-300 font-mono shrink-0">
                  <span className={isZeroDaySpotlight ? "text-red-200 font-bold" : "text-emerald-300"}>
                    {spotlightArt?.publishedAt}
                  </span>
                  <span>·</span>
                  <span>Auto-sync in {nextSyncSeconds}s</span>
                </div>
              </div>
            )
          })()}

          {/* AUTONOMOUS ZERO-DAY, CISA KEV & NIST NVD BREACH HUNTER COMMAND BAR */}
          <div className="rounded-2xl border-2 border-red-500/40 bg-gradient-to-r from-slate-950 via-red-950/90 to-slate-950 p-4 sm:p-5 text-white shadow-lg space-y-3.5">
            <div className="flex flex-col lg:flex-row lg:items-center justify-between gap-3">
              <div className="space-y-1">
                <div className="flex items-center gap-2 flex-wrap">
                  <span className="inline-flex items-center gap-1.5 rounded-full bg-red-500/25 border border-red-400/50 px-2.5 py-0.5 text-[10px] font-extrabold uppercase tracking-wider text-red-200">
                    <span className="h-2 w-2 rounded-full bg-red-400 animate-ping" />
                    FIRST TO ANNOUNCE · AUTONOMOUS ZERO-DAY &amp; BREACH HUNTER
                  </span>
                  <span className="rounded-full bg-amber-500/20 border border-amber-400/40 px-2.5 py-0.5 text-[10px] font-bold text-amber-200">
                    {`🔴 ${zeroDayCount} Active Zero-Days & Compromises Synced (CISA KEV · NIST NVD · Global Breach Wire)`}
                  </span>
                </div>
                <h3 className="text-sm sm:text-base font-black text-white">
                  Real-Time Zero-Day Vulnerability Discovery, CISA/NVD Compromise Correlation &amp; First-to-Announce Dispatch
                </h3>
              </div>

              <div className="flex items-center gap-1.5 flex-wrap shrink-0">
                {[
                  { label: "🔥 Global 0-Day Sweep", q: "" },
                  { label: "🔴 CISA Ransomware", q: "ransomware" },
                  { label: "🛡️ Fortinet / Ivanti", q: "Fortinet" },
                  { label: "☁️ Kubernetes / Linux", q: "Linux" },
                ].map((preset) => (
                  <button
                    key={preset.label}
                    type="button"
                    onClick={() => {
                      setZeroDayQuery(preset.q)
                      handleHuntZeroDay(preset.q)
                    }}
                    disabled={isHuntingZeroDay}
                    className="rounded-full bg-white/10 hover:bg-white/20 border border-white/15 px-2.5 py-1 text-[11px] font-bold text-red-100 transition-colors cursor-pointer disabled:opacity-50"
                  >
                    {preset.label}
                  </button>
                ))}
              </div>
            </div>

            <form
              onSubmit={(e) => {
                e.preventDefault()
                handleHuntZeroDay()
              }}
              className="flex flex-col sm:flex-row items-stretch sm:items-center gap-2"
            >
              <div className="relative flex-1 flex items-center rounded-xl bg-black/50 px-3.5 py-2 border border-red-400/30">
                <Target className="h-4 w-4 text-red-400 mr-2 shrink-0" />
                <input
                  type="text"
                  placeholder="Enter CVE, vendor, or compromise to research & announce first (e.g., CVE-2026, Cisco, Ivanti, Microsoft, OpenSSH)..."
                  value={zeroDayQuery}
                  onChange={(e) => setZeroDayQuery(e.target.value)}
                  className="w-full bg-transparent text-xs sm:text-sm text-white placeholder:text-zinc-400 focus:outline-none"
                />
              </div>
              <button
                type="submit"
                disabled={isHuntingZeroDay}
                className="rounded-xl bg-red-600 hover:bg-red-500 px-4 py-2.5 text-xs font-black text-white flex items-center justify-center gap-1.5 shadow-md transition-all cursor-pointer shrink-0 disabled:opacity-60"
              >
                <Zap className={`h-4 w-4 ${isHuntingZeroDay ? "animate-bounce" : ""}`} />
                <span>
                  {isHuntingZeroDay
                    ? "Scanning CISA KEV, NVD & Breach Feeds..."
                    : "🚨 Research & Announce First on Pulse"}
                </span>
              </button>
            </form>

            {lastHuntedArticle && (
              <div className="rounded-xl bg-emerald-950/80 border border-emerald-400/40 px-3.5 py-2.5 flex flex-wrap items-center justify-between gap-2 text-xs">
                <div className="flex items-center gap-2 min-w-0 flex-1">
                  <CheckCircle2 className="h-4 w-4 text-emerald-400 shrink-0" />
                  <span className="font-bold text-emerald-200 truncate">
                    Announced First on Pulse: {lastHuntedArticle.title}
                  </span>
                </div>
                <button
                  type="button"
                  onClick={() => setSelectedArticle(lastHuntedArticle)}
                  className="rounded-lg bg-emerald-500 hover:bg-emerald-400 px-3 py-1 text-[11px] font-black text-slate-950 shrink-0 cursor-pointer"
                >
                  Open Zero-Day Dossier →
                </button>
              </div>
            )}
          </div>

          {/* Search & Live Sync Header */}
          <div className="rounded-xl border border-zinc-200 bg-white p-3 sm:p-3.5 shadow-xs dark:border-zinc-800 dark:bg-zinc-900 flex flex-wrap items-center justify-between gap-2.5 sm:gap-3 max-w-full min-w-0">
            <div className="relative flex-1 min-w-0 w-full sm:min-w-[220px] flex items-center rounded-lg bg-zinc-50 px-3 py-2 border border-zinc-200 dark:border-zinc-700 dark:bg-zinc-800/80">
              <Search className="h-4 w-4 text-zinc-400 mr-2 shrink-0" />
              <input
                type="text"
                placeholder="Search live CISA advisories, AI models, cloud benchmarks, FedRAMP, trades, and venture..."
                value={searchQuery}
                onChange={(e) => setSearchQuery(e.target.value)}
                className="w-full min-w-0 bg-transparent text-base sm:text-sm text-zinc-900 placeholder:text-zinc-500 focus:outline-none dark:text-zinc-100"
              />
            </div>
            <div className="flex items-center gap-2 flex-wrap w-full sm:w-auto max-w-full min-w-0">
              <span className="text-xs text-emerald-700 dark:text-emerald-300 bg-emerald-50 dark:bg-emerald-950/50 border border-emerald-200 dark:border-emerald-800/60 px-2.5 py-1 rounded-full font-bold shrink-0">
                ● {filteredArticles.length} live intelligence reports
              </span>
              <button
                type="button"
                onClick={fetchLivePulseFeed}
                disabled={isSyncing}
                className="rounded-full border border-zinc-200 dark:border-zinc-700 bg-zinc-50 hover:bg-zinc-100 dark:bg-zinc-800 dark:hover:bg-zinc-700 px-3 py-1.5 text-xs font-bold text-zinc-700 dark:text-zinc-200 flex items-center gap-1.5 transition-all cursor-pointer disabled:opacity-60"
              >
                <RefreshCw className={`h-3.5 w-3.5 text-[#0A66C2] ${isSyncing ? "animate-spin" : ""}`} />
                <span>{isSyncing ? "Syncing Live..." : "Refresh Live Feed"}</span>
              </button>
              <button
                type="button"
                onClick={() => setShowPublishModal(true)}
                className="rounded-full bg-[#0A66C2] hover:bg-[#004182] px-3.5 py-1.5 text-xs font-bold text-white flex items-center gap-1.5 shadow-xs transition-all cursor-pointer"
              >
                <Plus className="h-3.5 w-3.5" />
                <span>Publish Report</span>
              </button>
            </div>
          </div>

          {/* Articles Grid */}
          <div className="grid grid-cols-1 md:grid-cols-2 gap-5">
            {filteredArticles.map((article) => {
              const isUpvoted = upvotedIds.includes(article.id)
              const isSaved = savedArticleIds.includes(article.id)

              return (
                <div
                  key={article.id}
                  id={`pulse-card-${article.id}`}
                  className="rounded-2xl border border-zinc-200 bg-white shadow-xs hover:border-[#0A66C2] hover:shadow-lg transition-all dark:border-zinc-800 dark:bg-zinc-900 flex flex-col justify-between overflow-hidden group"
                >
                  <div>
                    {/* Article Image Banner */}
                    <div className="relative h-44 w-full overflow-hidden bg-slate-950">
                      <img
                        src={article.coverImage}
                        alt=""
                        className="h-full w-full object-cover group-hover:scale-105 transition-transform duration-500 opacity-90"
                      />
                      <div className="absolute top-3 left-3 flex items-center gap-1.5">
                        <span className="rounded-full bg-black/70 backdrop-blur-md px-2.5 py-0.5 text-[10px] font-bold text-white border border-white/20">
                          {article.category}
                        </span>
                        {article.isBreaking && (
                          <span className="rounded-full bg-red-600 px-2 py-0.5 text-[10px] font-bold text-white shadow-md animate-pulse">
                            🔥 BREAKING
                          </span>
                        )}
                      </div>

                      {/* Top-Right Share Pill Button on Card */}
                      <button
                        type="button"
                        onClick={(e) => {
                          e.stopPropagation()
                          setArticleToShare(article)
                        }}
                        className="absolute top-3 right-3 rounded-full bg-[#0066FF] hover:bg-[#0052CC] px-3 py-1 text-[11px] font-extrabold text-white flex items-center gap-1 shadow-lg border border-white/25 transition-all cursor-pointer z-10"
                        title="Share Pulse Intelligence with your ConnectLn Logo & Profile Picture Card"
                      >
                        <Share2 className="h-3 w-3" />
                        <span>Share</span>
                      </button>

                      {/* Bottom-Left User Profile Picture + ConnectLn Logo Badge on Card */}
                      <button
                        type="button"
                        onClick={(e) => {
                          e.stopPropagation()
                          setArticleToShare(article)
                        }}
                        className="absolute bottom-2.5 left-3 rounded-full bg-[#171513]/90 hover:bg-[#171513] backdrop-blur-md pl-1 pr-3 py-1 flex items-center gap-2 border border-white/20 shadow-lg transition-all cursor-pointer z-10"
                        title="Click to share with your Profile Picture & ConnectLn Logo Card"
                      >
                        <img
                          src={userProfilePic}
                          alt={sharerName}
                          onError={(e) => {
                            e.currentTarget.onerror = null
                            e.currentTarget.src = generatePersonalSignatureAvatar(sharerName)
                          }}
                          className="h-7 w-7 rounded-full object-cover border-2 border-[#0066FF] shrink-0"
                        />
                        <img
                          src="/brand/connectln-icon-256.png"
                          alt="ConnectLn"
                          className="h-4 w-4 rounded-xs object-contain shrink-0"
                        />
                        <span className="text-[11px] font-black text-white tracking-tight">
                          ConnectLn
                        </span>
                      </button>

                      {article.biasRating && (
                        <div className="absolute bottom-3 right-3 rounded-full bg-black/75 backdrop-blur-md px-2.5 py-0.5 text-[10px] font-bold text-emerald-300 border border-emerald-500/40">
                          {article.biasRating.factCheckStatus}
                        </div>
                      )}
                    </div>

                    {/* Article Content */}
                    <div className="p-5 space-y-3">
                      <div className="flex items-center gap-2 text-xs text-zinc-500">
                        <img
                          src={article.author.avatar}
                          alt=""
                          className="h-5 w-5 rounded-full object-cover"
                        />
                        <span className="font-semibold text-zinc-800 dark:text-zinc-200">
                          {article.author.name}
                        </span>
                        <span>·</span>
                        <span>{article.publishedAt}</span>
                        <span>·</span>
                        <span>{article.readTime}</span>
                      </div>

                      <h3
                        onClick={() => setSelectedArticle(article)}
                        className="font-black text-base sm:text-lg text-zinc-900 dark:text-zinc-100 group-hover:text-[#0A66C2] cursor-pointer leading-snug"
                      >
                        {article.title}
                      </h3>

                      <p className="text-xs text-zinc-600 dark:text-zinc-400 line-clamp-3 leading-relaxed">
                        {article.summary}
                      </p>

                      {/* AI Key Takeaways Box */}
                      <div className="rounded-xl bg-purple-50/70 border border-purple-200/80 p-3 dark:bg-purple-950/20 dark:border-purple-900/40 space-y-1.5">
                        <span className="text-[10px] font-bold uppercase tracking-wider text-purple-900 dark:text-purple-300 flex items-center gap-1">
                          <Sparkles className="h-3 w-3 text-amber-500" />
                          AI Key Takeaways:
                        </span>
                        <ul className="space-y-1 text-xs text-zinc-700 dark:text-zinc-300">
                          {article.aiKeyTakeaways.slice(0, 2).map((takeaway, idx) => (
                            <li key={idx} className="flex items-start gap-1.5">
                              <span className="text-purple-600 font-bold">•</span>
                              <span className="line-clamp-1">{takeaway}</span>
                            </li>
                          ))}
                        </ul>
                      </div>

                      {/* Tags (CVE tags are interactive and open the NVD / Exploit-DB / Metasploit / SearchSploit dossier) */}
                      <div className="flex flex-wrap gap-1 pt-1">
                        {article.tags.map((tag) => {
                          const isCveTag = /^CVE-\d{4}-\d+/i.test(tag)
                          if (isCveTag) {
                            return (
                              <button
                                key={tag}
                                type="button"
                                onClick={(e) => {
                                  e.stopPropagation()
                                  setActiveCveDossier(
                                    buildCveIntelRecord(tag, {
                                      title: article.title,
                                      whatItIs: article.summary,
                                      publishedAt: article.publishedAt,
                                    })
                                  )
                                }}
                                className="rounded-md bg-red-600 hover:bg-red-500 px-2 py-0.5 font-mono text-[10px] font-black text-white shadow-2xs cursor-pointer transition-colors"
                                title={`Click to inspect ${tag} on NVD, Exploit-DB, Metasploit & SearchSploit`}
                              >
                                🔍 {tag}
                              </button>
                            )
                          }
                          return (
                            <span
                              key={tag}
                              className="rounded-md bg-zinc-100 px-2 py-0.5 text-[10px] font-medium text-zinc-600 dark:bg-zinc-800 dark:text-zinc-300"
                            >
                              #{tag}
                            </span>
                          )
                        })}
                      </div>
                    </div>
                  </div>

                  {/* Bottom Interaction Bar */}
                  <div className="p-5 pt-3 border-t border-zinc-100 dark:border-zinc-800 bg-zinc-50/50 dark:bg-zinc-900/50 flex items-center justify-between text-xs gap-2 flex-wrap">
                    <div className="flex items-center gap-3">
                      <button
                        onClick={() => toggleUpvote(article.id)}
                        className={`flex items-center gap-1.5 font-bold transition-colors cursor-pointer ${
                          isUpvoted
                            ? "text-[#0A66C2]"
                            : "text-zinc-500 hover:text-zinc-900 dark:hover:text-zinc-100"
                        }`}
                      >
                        <ThumbsUp className={`h-4 w-4 ${isUpvoted ? "fill-[#0A66C2]" : ""}`} />
                        <span>{article.upvotesCount}</span>
                      </button>

                      <button
                        onClick={() => setSelectedArticle(article)}
                        className="flex items-center gap-1.5 text-zinc-500 hover:text-zinc-900 dark:hover:text-zinc-100 font-semibold cursor-pointer"
                      >
                        <MessageSquare className="h-4 w-4" />
                        <span>{article.commentsCount} comments</span>
                      </button>

                      <button
                        type="button"
                        onClick={() => setArticleToShare(article)}
                        className="flex items-center gap-1.5 text-[#0066FF] hover:text-[#004182] font-extrabold transition-colors cursor-pointer"
                      >
                        <Share2 className="h-3.5 w-3.5" />
                        <span>Share</span>
                      </button>
                    </div>

                    <div className="flex items-center gap-2">
                      <button
                        onClick={() => toggleSaveArticle(article.id)}
                        className={`p-1.5 rounded-full transition-colors cursor-pointer ${
                          isSaved
                            ? "text-[#0A66C2] bg-sky-50 dark:bg-sky-950"
                            : "text-zinc-400 hover:bg-zinc-100 hover:text-zinc-700"
                        }`}
                      >
                        <Bookmark className={`h-4 w-4 ${isSaved ? "fill-[#0A66C2]" : ""}`} />
                      </button>

                      <button
                        onClick={() => setSelectedArticle(article)}
                        className="rounded-full bg-[#0A66C2] px-3.5 py-1.5 text-xs font-bold text-white hover:bg-[#004182] transition-colors cursor-pointer"
                      >
                        Read Full Analysis →
                      </button>
                    </div>
                  </div>
                </div>
              )
            })}
          </div>
        </div>
      )}

      {/* ========================================================================= */}
      {/* MODE 2: AI DAILY BRIEF */}
      {/* ========================================================================= */}
      {pulseMode === 'ai_brief' && (
        <div className="space-y-6">
          <div className="rounded-2xl border border-purple-500/30 bg-gradient-to-br from-slate-900 via-indigo-950 to-purple-950 p-6 text-white shadow-xl space-y-4">
            <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4">
              <div>
                <span className="rounded-full bg-purple-500/30 px-3 py-0.5 text-xs font-bold text-purple-200 border border-purple-400/40 flex items-center gap-1.5 w-fit">
                  <Sparkles className="h-3.5 w-3.5 text-amber-300" />
                  ConnectLn AI Daily Briefing
                </span>
                <p className="text-xs text-purple-300 font-mono mt-1">{aiBrief.date}</p>
                <h2 className="text-xl sm:text-2xl font-black text-white mt-1">
                  {aiBrief.headline}
                </h2>
              </div>

              {/* Audio Playback Simulator & Share AI Brief */}
              <div className="flex items-center gap-2 flex-wrap shrink-0">
                <button
                  type="button"
                  onClick={() => openShareForAIBrief()}
                  className="rounded-xl bg-[#0066FF] hover:bg-[#0052CC] px-3.5 py-2.5 text-xs font-extrabold text-white transition-all flex items-center gap-1.5 shadow-md cursor-pointer"
                >
                  <Share2 className="h-3.5 w-3.5" />
                  <span>Share AI Brief</span>
                </button>
                <button
                  onClick={() => setIsPlayingAudio(!isPlayingAudio)}
                  className="rounded-xl bg-white/15 hover:bg-white/25 border border-white/20 px-4 py-2.5 text-xs font-bold text-white transition-all flex items-center gap-2 shadow-md shrink-0 cursor-pointer"
                >
                  {isPlayingAudio ? (
                    <>
                      <Pause className="h-4 w-4 text-amber-300" />
                      <span>Pause Audio Brief ({aiBrief.audioDuration})</span>
                    </>
                  ) : (
                    <>
                      <Play className="h-4 w-4 text-emerald-300 fill-emerald-300" />
                      <span>🎧 Listen to Brief ({aiBrief.audioDuration})</span>
                    </>
                  )}
                </button>
              </div>
            </div>

            <p className="text-xs sm:text-sm text-purple-100 leading-relaxed max-w-3xl pt-1">
              {aiBrief.executiveSummary}
            </p>
          </div>

          {/* The 3 Core Pillars with Grounded Source Links */}
          <div className="grid grid-cols-1 md:grid-cols-3 gap-5">
            {aiBrief.keyPillars.map((pillar, idx) => (
              <div
                key={idx}
                className="rounded-2xl border border-zinc-200 bg-white p-5 shadow-xs hover:border-purple-400 hover:shadow-lg transition-all dark:border-zinc-800 dark:bg-zinc-900 flex flex-col justify-between space-y-4"
              >
                <div className="space-y-2">
                  <div className="flex items-center justify-between gap-2">
                    <div className="flex items-center gap-2">
                      <span className="text-2xl">{pillar.emoji}</span>
                      <h3 className="font-bold text-sm text-zinc-900 dark:text-zinc-100">
                        {pillar.pillar}
                      </h3>
                    </div>
                    <button
                      type="button"
                      onClick={() => openShareForAIBrief(pillar.pillar, pillar.summary, pillar.sourceUrl)}
                      className="rounded-full bg-[#0066FF] hover:bg-[#0052CC] px-2.5 py-1 text-[10px] font-extrabold text-white flex items-center gap-1 shrink-0 cursor-pointer"
                    >
                      <Share2 className="h-3 w-3" />
                      <span>Share</span>
                    </button>
                  </div>

                  <p className="text-xs text-zinc-600 dark:text-zinc-300 leading-relaxed">
                    {pillar.summary}
                  </p>
                </div>

                <div className="pt-3 border-t border-zinc-100 dark:border-zinc-800 flex items-center justify-between gap-2">
                  <div>
                    <span className="text-[10px] font-bold uppercase text-zinc-400 block mb-1">
                      Grounded Source:
                    </span>
                    <a
                      href={pillar.sourceUrl}
                      target="_blank"
                      rel="noreferrer"
                      className="text-xs font-bold text-[#0A66C2] hover:underline flex items-center gap-1"
                    >
                      <span>{pillar.primarySource}</span>
                      <ExternalLink className="h-3 w-3" />
                    </a>
                  </div>
                  <div className="flex items-center gap-1.5 rounded-full bg-zinc-100 dark:bg-zinc-800 pl-1 pr-2.5 py-0.5 border border-zinc-200 dark:border-zinc-700">
                    <img
                      src={userProfilePic}
                      alt={sharerName}
                      onError={(e) => {
                        e.currentTarget.onerror = null
                        e.currentTarget.src = generatePersonalSignatureAvatar(sharerName)
                      }}
                      className="h-5 w-5 rounded-full object-cover border border-[#0066FF]"
                    />
                    <img
                      src="/brand/connectln-icon-256.png"
                      alt="ConnectLn"
                      className="h-3.5 w-3.5 rounded-xs"
                    />
                    <span className="text-[10px] font-black text-zinc-800 dark:text-zinc-200">
                      ConnectLn
                    </span>
                  </div>
                </div>
              </div>
            ))}
          </div>
        </div>
      )}

      {/* ========================================================================= */}
      {/* MODE 3: TODAY'S ENCLAVE DIRECTIVES & SAFETY ADVISORIES */}
      {/* ========================================================================= */}
      {pulseMode === 'cyber_threats' && (
        <div className="space-y-5">
          <div className={`rounded-2xl border p-6 text-white shadow-xl space-y-2 ${
            enclaveId === 'trades_construction'
              ? "border-amber-500/30 bg-gradient-to-r from-stone-900 via-amber-950 to-neutral-900"
              : enclaveId === 'healthcare_medicine'
              ? "border-rose-500/30 bg-gradient-to-r from-slate-900 via-rose-950 to-slate-950"
              : enclaveId === 'automotive_mechanics'
              ? "border-blue-500/30 bg-gradient-to-r from-zinc-900 via-blue-950 to-slate-900"
              : "border-red-500/30 bg-gradient-to-r from-slate-900 via-red-950 to-indigo-950"
          }`}>
            <div className="flex items-center gap-2">
              <span className={`rounded-full px-3 py-0.5 text-xs font-bold border flex items-center gap-1.5 ${
                enclaveId === 'trades_construction'
                  ? "bg-amber-500/30 text-amber-200 border-amber-400/40"
                  : enclaveId === 'healthcare_medicine'
                  ? "bg-rose-500/30 text-rose-200 border-rose-400/40"
                  : enclaveId === 'automotive_mechanics'
                  ? "bg-blue-500/30 text-blue-200 border-blue-400/40"
                  : "bg-red-500/30 text-red-200 border-red-400/40"
              }`}>
                <Shield className="h-3.5 w-3.5" />
                {enclaveId === 'trades_construction'
                  ? "OSHA & Structural Engineering Radar"
                  : enclaveId === 'healthcare_medicine'
                  ? "Clinical Directives & FDA Safety Radar"
                  : enclaveId === 'automotive_mechanics'
                  ? "NHTSA Recalls & Master OEM Bulletins"
                  : "Live Cyber Threat Intelligence Radar"}
              </span>
              <span className="rounded-full bg-amber-500/20 px-2 py-0.5 text-[10px] font-bold text-amber-300">
                {enclaveId === 'trades_construction'
                  ? "Direct OSHA / ANSI Regulatory Sync"
                  : enclaveId === 'healthcare_medicine'
                  ? "Direct FDA / CDC Clinical Feed Sync"
                  : enclaveId === 'automotive_mechanics'
                  ? "Direct NHTSA / SAE Standards Sync"
                  : "Direct CISA / NIST Feed Sync"}
              </span>
            </div>
            <h2 className="text-xl sm:text-2xl font-black text-white">
              {enclaveId === 'trades_construction'
                ? "Today's Job-Site Safety Directives & Structural Code Advisories"
                : enclaveId === 'healthcare_medicine'
                ? "Today's Critical Clinical Directives & Emergency Safety Alerts"
                : enclaveId === 'automotive_mechanics'
                ? "Today's Critical Safety Recalls & Master OEM Bulletins"
                : "Today's Critical Vulnerabilities & Zero-Day Threat Advisories"}
            </h2>
            <p className="text-xs sm:text-sm text-zinc-200 max-w-2xl leading-relaxed">
              {enclaveId === 'trades_construction'
                ? "Actionable fall-protection advisories, heavy timber engineering guidelines, and OSHA tie-off mandates for commercial superintendents and craftsmen."
                : enclaveId === 'healthcare_medicine'
                ? "Actionable clinical guidelines, massive transfusion protocol thresholds, and pharmacological alerts for surgeons, emergency nurses, and critical care units."
                : enclaveId === 'automotive_mechanics'
                ? "Actionable high-voltage de-energization guidelines, contactor recalls, and CAN-FD oscilloscope diagnostic procedures for master technicians."
                : "Actionable threat briefs for Security Architects, CISOs, and DevSecOps squads with immediate remediation playbooks and affected component breakdowns."}
            </p>
          </div>

          <div className="space-y-4">
            {domainAdvisories.map((adv) => {
              const cveIntel = buildCveIntelRecord(adv.cveId, {
                title: adv.title,
                severity: adv.severity,
                cvssVector: adv.vector,
                affectedSystems: adv.affectedSystems,
                whatItIs: adv.summary,
                remediation: adv.mitigationAction,
                publishedAt: adv.publishedAt,
                cisaStatus: adv.cisaEmergencyStatus,
              })
              const isCveItem = /^CVE-\d{4}-\d+/i.test(String(adv.cveId || ""))
              const isZeroDayCard =
                isCveItem &&
                /0-day|zero-day|kev|critical|emergency|ransomware/i.test(
                  `${adv.severity} ${adv.title} ${adv.cisaEmergencyStatus || ""}`
                )

              return (
              <div
                key={adv.id}
                className={`rounded-2xl border p-5 shadow-xs space-y-3 transition-colors ${
                  isZeroDayCard
                    ? "border-red-500/70 bg-red-50/70 dark:bg-red-950/35 ring-1 ring-red-500/30"
                    : "border-zinc-200 bg-white dark:border-zinc-800 dark:bg-zinc-900"
                }`}
              >
                <div className="flex flex-col sm:flex-row sm:items-start justify-between gap-2">
                  <div className="space-y-1">
                    <div className="flex items-center gap-2 flex-wrap">
                      <button
                        type="button"
                        onClick={() => openCveFromAdvisory(adv)}
                        className={`font-mono text-xs font-extrabold px-2.5 py-0.5 rounded border cursor-pointer transition-all hover:scale-105 ${
                          isZeroDayCard
                            ? "text-white bg-red-600 hover:bg-red-500 border-red-400 shadow-xs"
                            : "text-red-600 bg-red-50 hover:bg-red-100 border-red-200 dark:bg-red-950 dark:text-red-400"
                        }`}
                        title={`Click to inspect ${adv.cveId} across NVD, Exploit-DB, Metasploit & SearchSploit`}
                      >
                        🔍 {adv.cveId}
                      </button>
                      <span className="rounded-full bg-zinc-100 px-2.5 py-0.5 text-[10px] font-bold text-zinc-700 dark:bg-zinc-800 dark:text-zinc-300">
                        {adv.severity}
                      </span>
                      <span className="text-xs text-zinc-400">{adv.publishedAt}</span>
                      <button
                        type="button"
                        onClick={() => openShareForAdvisory(adv)}
                        className="inline-flex items-center gap-1.5 rounded-full bg-[#171513] pl-1 pr-2.5 py-0.5 border border-zinc-700 cursor-pointer"
                        title="Share with your Profile Picture & ConnectLn Logo Card"
                      >
                        <img
                          src={userProfilePic}
                          alt={sharerName}
                          onError={(e) => {
                            e.currentTarget.onerror = null
                            e.currentTarget.src = generatePersonalSignatureAvatar(sharerName)
                          }}
                          className="h-4 w-4 rounded-full object-cover border border-[#0066FF]"
                        />
                        <img
                          src="/brand/connectln-icon-256.png"
                          alt="ConnectLn"
                          className="h-3.5 w-3.5 rounded-xs"
                        />
                        <span className="text-[10px] font-black text-white">ConnectLn</span>
                      </button>
                    </div>

                    <h3 className="font-bold text-base text-zinc-900 dark:text-zinc-100 pt-1">
                      {adv.title}
                    </h3>
                  </div>

                  <div className="flex items-center gap-2 flex-wrap shrink-0">
                    <button
                      type="button"
                      onClick={() => openShareForAdvisory(adv)}
                      className="rounded-full bg-[#0066FF] hover:bg-[#0052CC] px-3 py-1 text-xs font-extrabold text-white flex items-center gap-1 shrink-0 cursor-pointer shadow-xs"
                    >
                      <Share2 className="h-3 w-3" />
                      <span>Share</span>
                    </button>
                    <button
                      type="button"
                      onClick={() => handleAnnounceAdvisoryToFeed(adv)}
                      className="rounded-full bg-red-600 hover:bg-red-500 px-3 py-1 text-xs font-bold text-white flex items-center gap-1 shrink-0 cursor-pointer shadow-xs"
                    >
                      <Zap className="h-3 w-3" />
                      <span>Announce First on Pulse</span>
                    </button>
                    <a
                      href={adv.sourceUrl}
                      target="_blank"
                      rel="noreferrer"
                      className="rounded-full bg-zinc-100 hover:bg-zinc-200 px-3 py-1 text-xs font-bold text-zinc-700 dark:bg-zinc-800 dark:text-zinc-200 flex items-center gap-1 shrink-0"
                    >
                      <span>
                        {enclaveId === 'trades_construction'
                          ? "OSHA Standards"
                          : enclaveId === 'healthcare_medicine'
                          ? "FDA / CDC Guideline"
                          : enclaveId === 'automotive_mechanics'
                          ? "NHTSA Bulletin"
                          : "CISA / NVD Record"}
                      </span>
                      <ExternalLink className="h-3 w-3" />
                    </a>
                  </div>
                </div>

                {isCveItem && (
                  <div className="flex items-center gap-1.5 flex-wrap text-[11px]">
                    <span className="font-bold text-zinc-600 dark:text-zinc-300">Linked Exploit &amp; CVE Feeds:</span>
                    <a
                      href={cveIntel.nvdUrl}
                      target="_blank"
                      rel="noopener noreferrer"
                      className="rounded-md bg-sky-100 hover:bg-sky-200 text-sky-900 dark:bg-sky-950/60 dark:text-sky-200 border border-sky-300/70 px-2 py-0.5 font-bold"
                    >
                      🔬 NVD ↗
                    </a>
                    <a
                      href={cveIntel.exploitDbUrl}
                      target="_blank"
                      rel="noopener noreferrer"
                      className="rounded-md bg-orange-100 hover:bg-orange-200 text-orange-900 dark:bg-orange-950/60 dark:text-orange-200 border border-orange-300/70 px-2 py-0.5 font-bold"
                    >
                      💥 Exploit-DB ({cveIntel.edbId}) ↗
                    </a>
                    <a
                      href={cveIntel.metasploitUrl}
                      target="_blank"
                      rel="noopener noreferrer"
                      className="rounded-md bg-indigo-100 hover:bg-indigo-200 text-indigo-900 dark:bg-indigo-950/60 dark:text-indigo-200 border border-indigo-300/70 px-2 py-0.5 font-bold"
                    >
                      🎯 Metasploit ↗
                    </a>
                    <button
                      type="button"
                      onClick={() => openCveFromAdvisory(adv)}
                      className="rounded-md bg-emerald-100 hover:bg-emerald-200 text-emerald-900 dark:bg-emerald-950/60 dark:text-emerald-200 border border-emerald-300/70 px-2 py-0.5 font-mono font-bold cursor-pointer"
                    >
                      ⌨️ {cveIntel.searchsploitCommand} (Open Dossier)
                    </button>
                  </div>
                )}

                <p className="text-xs text-zinc-600 dark:text-zinc-400 leading-relaxed">
                  {adv.summary}
                </p>

                {adv.cisaEmergencyStatus && (
                  <p className="text-xs font-bold text-red-600 dark:text-red-400">
                    {adv.cisaEmergencyStatus}
                  </p>
                )}

                <div className="rounded-xl bg-zinc-50 p-3 text-xs dark:bg-zinc-800/60 space-y-1.5">
                  <p className="font-bold text-zinc-900 dark:text-zinc-100 flex items-center gap-1.5">
                    <Zap className="h-3.5 w-3.5 text-amber-500" />
                    Recommended Protocol:
                  </p>
                  <p className="text-zinc-600 dark:text-zinc-300">
                    {adv.mitigationAction}
                  </p>
                </div>
              </div>
              )
            })}
          </div>
        </div>
      )}

      {/* ========================================================================= */}
      {/* MODE 4: LIVE AUDIO ROOMS (DROP-IN PODCAST STAGES) */}
      {/* ========================================================================= */}
      {pulseMode === 'audio_rooms' && (
        <div className="space-y-5">
          <div className="rounded-2xl border border-emerald-500/30 bg-gradient-to-r from-slate-900 via-emerald-950 to-indigo-950 p-6 text-white shadow-xl flex flex-col md:flex-row md:items-center justify-between gap-4">
            <div>
              <span className="rounded-full bg-emerald-500/30 px-3 py-0.5 text-xs font-bold text-emerald-200 border border-emerald-400/40 flex items-center gap-1.5 w-fit">
                <Radio className="h-3.5 w-3.5 text-red-400 animate-pulse" />
                ConnectLn Live Audio Stages
              </span>
              <h2 className="text-xl sm:text-2xl font-black text-white mt-1">
                Drop-In Architecture Teardowns & Debate Rooms
              </h2>
              <p className="text-xs sm:text-sm text-emerald-100 max-w-xl mt-0.5">
                Join live audio discussions with Principal Architects, CISOs, and fellow engineers with real-time AI transcript summaries.
              </p>
            </div>

            <button
              onClick={() => setActiveRoom(rooms[0])}
              className="rounded-full bg-gradient-to-r from-emerald-500 to-teal-600 px-6 py-2.5 text-xs font-bold text-white shadow-lg hover:from-emerald-600 hover:to-teal-700 transition-all flex items-center gap-2 shrink-0"
            >
              <Plus className="h-4 w-4" /> Start a Pulse Stage
            </button>
          </div>

          <div className="grid grid-cols-1 md:grid-cols-2 gap-5">
            {rooms.map((room) => (
              <div
                key={room.id}
                onClick={() => setActiveRoom(room)}
                className="rounded-2xl border border-zinc-200 bg-white p-5 shadow-xs hover:border-[#0A66C2] hover:shadow-lg transition-all cursor-pointer dark:border-zinc-800 dark:bg-zinc-900 space-y-4"
              >
                <div className="flex items-center justify-between gap-2">
                  <span className="inline-flex items-center gap-1.5 rounded-full bg-red-100 px-2.5 py-0.5 text-[11px] font-bold text-red-600 dark:bg-red-950 dark:text-red-400">
                    <span className="h-2 w-2 rounded-full bg-red-600 animate-ping" />
                    LIVE NOW · {room.listenersCount} listening
                  </span>
                  <div className="flex items-center gap-2">
                    <span className="text-xs text-zinc-400 font-semibold">{room.category}</span>
                    <button
                      type="button"
                      onClick={(e) => {
                        e.stopPropagation()
                        openShareForAudioRoom(room)
                      }}
                      className="rounded-full bg-[#0066FF] hover:bg-[#0052CC] px-2.5 py-1 text-[10px] font-extrabold text-white flex items-center gap-1 cursor-pointer"
                    >
                      <Share2 className="h-3 w-3" />
                      <span>Share</span>
                    </button>
                  </div>
                </div>

                <h3 className="font-bold text-base text-zinc-900 leading-snug dark:text-zinc-100">
                  {room.title}
                </h3>

                {/* Speakers Cluster */}
                <div className="flex items-center justify-between gap-3 pt-1">
                  <div className="flex items-center gap-3">
                    <div className="flex -space-x-3">
                      {room.speakers.map((spk) => (
                        <img
                          key={spk.id}
                          src={spk.avatar}
                          alt={spk.name}
                          className="h-10 w-10 rounded-full border-2 border-white object-cover dark:border-zinc-900"
                          title={spk.name}
                        />
                      ))}
                    </div>
                    <div className="text-xs">
                      <p className="font-bold text-zinc-800 dark:text-zinc-200">
                        {room.speakers.map(s => s.name.split(' ')[0]).join(', ')}
                      </p>
                      <p className="text-zinc-400 text-[11px]">Hosting Stage</p>
                    </div>
                  </div>

                  <div className="flex items-center gap-1.5 rounded-full bg-[#171513] pl-1 pr-2.5 py-0.5 border border-zinc-700">
                    <img
                      src={userProfilePic}
                      alt={sharerName}
                      onError={(e) => {
                        e.currentTarget.onerror = null
                        e.currentTarget.src = generatePersonalSignatureAvatar(sharerName)
                      }}
                      className="h-5 w-5 rounded-full object-cover border border-[#0066FF]"
                    />
                    <img
                      src="/brand/connectln-icon-256.png"
                      alt="ConnectLn"
                      className="h-3.5 w-3.5 rounded-xs"
                    />
                    <span className="text-[10px] font-black text-white">ConnectLn</span>
                  </div>
                </div>

                <div className="pt-2 border-t border-zinc-100 dark:border-zinc-800 flex items-center justify-between text-xs">
                  <span className="text-zinc-400">Started {room.startedAt}</span>
                  <span className="font-bold text-[#0A66C2] flex items-center gap-1">
                    <span>Join Stage</span>
                    <ChevronRight className="h-3.5 w-3.5" />
                  </span>
                </div>
              </div>
            ))}
          </div>
        </div>
      )}

      {/* FULL ARTICLE DETAIL MODAL */}
      <Dialog
        open={!!selectedArticle}
        onOpenChange={(open) => {
          if (!open) setSelectedArticle(null)
        }}
      >
        <DialogContent className="max-w-3xl max-h-[90vh] overflow-y-auto p-0 rounded-2xl">
          {selectedArticle && (
            <div>
              <div className="relative h-48 w-full bg-slate-950">
                <img
                  src={selectedArticle.coverImage}
                  alt=""
                  className="h-full w-full object-cover opacity-80"
                />
                <div className="absolute top-4 left-4 flex items-center gap-2">
                  <span className="rounded-full bg-black/75 backdrop-blur-md px-3 py-1 text-xs font-bold text-white border border-white/20">
                    {selectedArticle.category}
                  </span>
                  {selectedArticle.biasRating && (
                    <span className="rounded-full bg-emerald-950/80 px-3 py-1 text-xs font-bold text-emerald-300 border border-emerald-500/40">
                      {selectedArticle.biasRating.factCheckStatus} (Score: {selectedArticle.biasRating.credibilityScore}/100)
                    </span>
                  )}
                </div>
                <div className="absolute bottom-3 left-4 flex items-center gap-2">
                  <div className="rounded-full bg-[#171513]/90 backdrop-blur-md pl-1 pr-3 py-1 flex items-center gap-2 border border-white/20 shadow-lg">
                    <img
                      src={userProfilePic}
                      alt={sharerName}
                      onError={(e) => {
                        e.currentTarget.onerror = null
                        e.currentTarget.src = generatePersonalSignatureAvatar(sharerName)
                      }}
                      className="h-7 w-7 rounded-full object-cover border-2 border-[#0066FF]"
                    />
                    <img
                      src="/brand/connectln-icon-256.png"
                      alt="ConnectLn"
                      className="h-4 w-4 rounded-xs"
                    />
                    <span className="text-xs font-black text-white">ConnectLn</span>
                  </div>
                  <button
                    type="button"
                    onClick={() => setArticleToShare(selectedArticle)}
                    className="rounded-full bg-[#0066FF] hover:bg-[#0052CC] px-3.5 py-1.5 text-xs font-extrabold text-white flex items-center gap-1.5 shadow-lg border border-white/20 cursor-pointer"
                  >
                    <Share2 className="h-3.5 w-3.5" />
                    <span>Share Pulse Card</span>
                  </button>
                </div>
              </div>

              <div className="p-6 space-y-5">
                <div className="flex items-center gap-3">
                  <img
                    src={selectedArticle.author.avatar}
                    alt=""
                    className="h-10 w-10 rounded-full object-cover"
                  />
                  <div>
                    <h4 className="font-bold text-sm text-zinc-900 dark:text-zinc-100">
                      {selectedArticle.author.name}
                    </h4>
                    <p className="text-xs text-zinc-500">
                      {selectedArticle.author.role} · {selectedArticle.author.source}
                    </p>
                  </div>
                </div>

                <h1 className="text-xl sm:text-2xl font-black text-zinc-900 dark:text-zinc-100 leading-tight">
                  {selectedArticle.title}
                </h1>

                {/* AI Executive Takeaways */}
                <div className="rounded-xl bg-purple-50 p-4 dark:bg-purple-950/30 border border-purple-200 dark:border-purple-900/40 space-y-2">
                  <h4 className="font-bold text-xs uppercase tracking-wider text-purple-900 dark:text-purple-300 flex items-center gap-1.5">
                    <Sparkles className="h-4 w-4 text-amber-500" />
                    AI Executive Key Takeaways:
                  </h4>
                  <ul className="space-y-1 text-xs text-zinc-700 dark:text-zinc-300">
                    {selectedArticle.aiKeyTakeaways.map((takeaway, i) => (
                      <li key={i} className="flex items-start gap-2">
                        <Check className="h-3.5 w-3.5 text-emerald-500 shrink-0 mt-0.5" />
                        <span>{takeaway}</span>
                      </li>
                    ))}
                  </ul>
                </div>

                {/* Full Text Content */}
                <div className="prose prose-sm dark:prose-invert max-w-none text-zinc-800 dark:text-zinc-200 leading-relaxed whitespace-pre-line text-xs sm:text-sm">
                  {selectedArticle.fullContent}
                </div>

                {/* Grounded Source Citations */}
                <div className="rounded-xl bg-zinc-50 p-4 dark:bg-zinc-800/60 border border-zinc-200 dark:border-zinc-700 space-y-2">
                  <h4 className="font-bold text-xs text-zinc-900 dark:text-zinc-100">
                    Grounded Source References & Statutory Citations:
                  </h4>
                  <div className="space-y-1.5">
                    {selectedArticle.sourceLinks.map((link, i) => (
                      <a
                        key={i}
                        href={link.url}
                        target="_blank"
                        rel="noreferrer"
                        className="flex items-center justify-between text-xs font-semibold text-[#0A66C2] hover:underline p-1.5 rounded bg-white dark:bg-zinc-900 border border-zinc-100 dark:border-zinc-800"
                      >
                        <span className="truncate">{link.title}</span>
                        <span className="text-[10px] text-zinc-400 font-mono ml-2 shrink-0">{link.domain}</span>
                      </a>
                    ))}
                  </div>
                </div>

                {/* THE MASTER INTERCONNECTED FLYWHEEL (CONTENT -> PROBLEM -> SOLUTION -> PRODUCT -> DEMO -> TRIAL -> PURCHASE -> SUPPORT -> REVIEW) */}
                <div className="rounded-2xl border border-sky-500/40 bg-gradient-to-br from-slate-900 via-sky-950/90 to-indigo-950 p-5 text-white shadow-xl space-y-4">
                  <div className="flex items-center justify-between">
                    <div className="flex items-center gap-2">
                      <span className="rounded-full bg-sky-500/20 px-2.5 py-0.5 text-[11px] font-bold text-sky-300 border border-sky-400/30 flex items-center gap-1">
                        <Sparkles className="h-3.5 w-3.5 text-amber-300" />
                        ConnectLn Interconnected Flywheel
                      </span>
                      <span className="text-[11px] text-zinc-400 hidden sm:inline">
                        Content → Problem → Solution → Product
                      </span>
                    </div>
                    <span className="text-[10px] uppercase font-mono text-emerald-400 font-bold">
                      ● Contextual Action Match
                    </span>
                  </div>

                  <div>
                    <h4 className="text-sm sm:text-base font-black text-white">
                      Identified Professional Context: Cloud Security &amp; AppSec Threat
                    </h4>
                    <p className="text-xs text-zinc-300 leading-relaxed mt-0.5">
                      Since you are researching this vulnerability, ConnectLn has mapped solutions, training labs, peer reviews, and open roles:
                    </p>
                  </div>

                  <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-2.5 text-xs">
                    {/* 1. Marketplace & Solutions */}
                    <div className="rounded-xl bg-white/10 p-3 border border-white/10 space-y-2 flex flex-col justify-between">
                      <div className="space-y-1">
                        <span className="text-[10px] font-bold text-purple-300 uppercase tracking-wider block">
                          🛍️ Marketplace &amp; Solutions
                        </span>
                        <h5 className="font-bold text-white text-xs">AXIOM &amp; Expedite Strike</h5>
                        <p className="text-[11px] text-zinc-300">Automated zero-trust scanner &amp; cATO pipeline defense.</p>
                      </div>
                      <button
                        onClick={() => {
                          setSelectedArticle(null)
                          if (onNavigateTab) onNavigateTab('marketplace')
                        }}
                        className="rounded-lg bg-purple-600 hover:bg-purple-700 py-1.5 px-2 text-center font-bold text-white text-[11px] transition-colors"
                      >
                        Try Free Trial →
                      </button>
                    </div>

                    {/* 2. Hands-On Learning */}
                    <div className="rounded-xl bg-white/10 p-3 border border-white/10 space-y-2 flex flex-col justify-between">
                      <div className="space-y-1">
                        <span className="text-[10px] font-bold text-sky-300 uppercase tracking-wider block">
                          🎓 Interactive Learning
                        </span>
                        <h5 className="font-bold text-white text-xs">Zero Trust Sandbox Lab</h5>
                        <p className="text-[11px] text-zinc-300">Hands-on interactive lab: "Defending Multi-Cloud Ingress".</p>
                      </div>
                      <button
                        onClick={() => {
                          setSelectedArticle(null)
                          if (onNavigateTab) onNavigateTab('learning')
                        }}
                        className="rounded-lg bg-[#0A66C2] hover:bg-[#004182] py-1.5 px-2 text-center font-bold text-white text-[11px] transition-colors"
                      >
                        Launch Lab →
                      </button>
                    </div>

                    {/* 3. Peer Review */}
                    <div className="rounded-xl bg-white/10 p-3 border border-white/10 space-y-2 flex flex-col justify-between">
                      <div className="space-y-1">
                        <span className="text-[10px] font-bold text-amber-300 uppercase tracking-wider block">
                          ⭐ Peer Validation
                        </span>
                        <h5 className="font-bold text-white text-xs">Expert Architecture Review</h5>
                        <p className="text-[11px] text-zinc-300">127 verified architects discussing this remediation patch.</p>
                      </div>
                      <button
                        onClick={() => {
                          setSelectedArticle(null)
                          if (onNavigateTab) onNavigateTab('peerreview')
                        }}
                        className="rounded-lg bg-amber-600 hover:bg-amber-700 py-1.5 px-2 text-center font-bold text-white text-[11px] transition-colors"
                      >
                        Explore Reviews →
                      </button>
                    </div>

                    {/* 4. Active Job Openings */}
                    <div className="rounded-xl bg-white/10 p-3 border border-white/10 space-y-2 flex flex-col justify-between">
                      <div className="space-y-1">
                        <span className="text-[10px] font-bold text-emerald-300 uppercase tracking-wider block">
                          💼 Active Hiring Matches
                        </span>
                        <h5 className="font-bold text-white text-xs">Lead Cloud Security Architect</h5>
                        <p className="text-[11px] text-zinc-300">$195K - $225K TC · 14 Open Defense Positions.</p>
                      </div>
                      <button
                        onClick={() => {
                          setSelectedArticle(null)
                          if (onNavigateTab) onNavigateTab('jobs')
                        }}
                        className="rounded-lg bg-emerald-600 hover:bg-emerald-700 py-1.5 px-2 text-center font-bold text-white text-[11px] transition-colors"
                      >
                        View Jobs →
                      </button>
                    </div>
                  </div>
                </div>
              </div>
            </div>
          )}
        </DialogContent>
      </Dialog>

      {/* LIVE AUDIO STAGE ACTIVE MODAL */}
      <Dialog
        open={!!activeRoom}
        onOpenChange={(open) => {
          if (!open) setActiveRoom(null)
        }}
      >
        <DialogContent className="max-w-2xl">
          {activeRoom && (
            <div className="space-y-4">
              <DialogHeader>
                <div className="flex items-center gap-2">
                  <span className="h-2 w-2 rounded-full bg-red-600 animate-ping" />
                  <span className="text-xs font-bold text-red-600 uppercase tracking-wider">
                    Pulse Live Audio Stage
                  </span>
                </div>
                <DialogTitle className="text-lg font-bold text-zinc-900 dark:text-zinc-100">
                  {activeRoom.title}
                </DialogTitle>
              </DialogHeader>

              {/* Stage Speakers Grid */}
              <div className="grid grid-cols-2 sm:grid-cols-4 gap-3 py-3">
                {activeRoom.speakers.map((spk) => (
                  <div
                    key={spk.id}
                    className="flex flex-col items-center justify-center p-3 rounded-xl border border-zinc-200 dark:border-zinc-800 text-center space-y-1 relative"
                  >
                    <div className="relative">
                      <img
                        src={spk.avatar}
                        alt=""
                        className={`h-12 w-12 rounded-full object-cover border-2 ${
                          spk.isSpeaking ? "border-emerald-500 ring-4 ring-emerald-500/20 animate-pulse" : "border-zinc-200"
                        }`}
                      />
                      {spk.isSpeaking && (
                        <span className="absolute bottom-0 right-0 h-3.5 w-3.5 rounded-full flex items-center justify-center">
                          <span className="absolute inset-0 rounded-full bg-emerald-400 animate-ping opacity-75" />
                          <span className="relative h-3.5 w-3.5 rounded-full bg-emerald-500 border-2 border-white online-dot-blink" />
                        </span>
                      )}
                    </div>
                    <p className="font-bold text-xs text-zinc-900 dark:text-zinc-100 truncate w-full">
                      {spk.name}
                    </p>
                    <p className="text-[10px] text-zinc-400 truncate w-full">{spk.role}</p>
                  </div>
                ))}
              </div>

              {/* Live Chat Box */}
              <div className="rounded-xl border border-zinc-200 dark:border-zinc-800 p-3 space-y-2 bg-zinc-50 dark:bg-zinc-900/50">
                <p className="font-bold text-xs text-zinc-700 dark:text-zinc-300">Stage Chat:</p>
                <div className="max-h-28 overflow-y-auto space-y-1.5 text-xs">
                  {chatMessages.map((msg, i) => (
                    <div key={i} className="flex items-start gap-1.5">
                      <strong className="font-bold text-zinc-900 dark:text-zinc-100">{msg.sender}:</strong>
                      <span className="text-zinc-600 dark:text-zinc-300">{msg.text}</span>
                    </div>
                  ))}
                </div>

                <form onSubmit={handleSendChat} className="flex gap-2 pt-1">
                  <input
                    type="text"
                    placeholder="Ask a speaker or share insights..."
                    value={chatInput}
                    onChange={(e) => setChatInput(e.target.value)}
                    className="flex-1 rounded-lg border border-zinc-300 px-3 py-1.5 text-xs dark:bg-zinc-800 dark:border-zinc-700"
                  />
                  <button type="submit" className="rounded-lg bg-[#0A66C2] px-4 py-1.5 text-xs font-bold text-white">
                    Send
                  </button>
                </form>
              </div>

              {/* Stage Controls */}
              <div className="flex items-center justify-between pt-2 border-t border-zinc-100 dark:border-zinc-800">
                <div className="flex items-center gap-2">
                  <button
                    onClick={() => setIsMuted(!isMuted)}
                    className={`rounded-full p-2.5 text-xs font-bold transition-colors ${
                      isMuted ? "bg-red-100 text-red-600" : "bg-zinc-100 text-zinc-700"
                    }`}
                  >
                    {isMuted ? <MicOff className="h-4 w-4" /> : <Mic className="h-4 w-4" />}
                  </button>

                  <button
                    onClick={() => setHandRaised(!handRaised)}
                    className={`rounded-full p-2.5 text-xs font-bold transition-colors ${
                      handRaised ? "bg-amber-100 text-amber-700" : "bg-zinc-100 text-zinc-700"
                    }`}
                  >
                    <Hand className="h-4 w-4" />
                  </button>
                </div>

                <button
                  onClick={() => setActiveRoom(null)}
                  className="rounded-full bg-red-600 px-5 py-2 text-xs font-bold text-white hover:bg-red-700"
                >
                  Leave Stage Quietly
                </button>
              </div>
            </div>
          )}
        </DialogContent>
      </Dialog>

      {/* PUBLISH LIVE PULSE REPORT MODAL */}
      <Dialog open={showPublishModal} onOpenChange={setShowPublishModal}>
        <DialogContent className="max-w-lg">
          <DialogHeader>
            <DialogTitle className="text-base font-bold text-zinc-900 dark:text-zinc-100 flex items-center gap-2">
              <Sparkles className="h-4 w-4 text-[#0A66C2]" />
              Publish Live Pulse Intelligence Report
            </DialogTitle>
          </DialogHeader>
          <form onSubmit={handlePublishPulseReport} className="space-y-3.5 pt-1">
            <div>
              <label className="block text-xs font-bold text-zinc-700 dark:text-zinc-300 mb-1">
                Report Headline *
              </label>
              <input
                type="text"
                required
                placeholder="e.g., Zero-Day Mitigation Playbook or Field Safety Advisory..."
                value={newReportTitle}
                onChange={(e) => setNewReportTitle(e.target.value)}
                className="w-full rounded-lg border border-zinc-300 dark:border-zinc-700 bg-white dark:bg-zinc-800 px-3 py-2 text-xs sm:text-sm text-zinc-900 dark:text-zinc-100"
              />
            </div>
            <div>
              <label className="block text-xs font-bold text-zinc-700 dark:text-zinc-300 mb-1">
                Intelligence Category
              </label>
              <select
                value={newReportCategory}
                onChange={(e) => setNewReportCategory(e.target.value)}
                className="w-full rounded-lg border border-zinc-300 dark:border-zinc-700 bg-white dark:bg-zinc-800 px-3 py-2 text-xs sm:text-sm text-zinc-900 dark:text-zinc-100"
              >
                {categories
                  .filter((c) => c.id !== 'All')
                  .map((c) => (
                    <option key={c.id} value={c.id}>
                      {c.label}
                    </option>
                  ))}
              </select>
            </div>
            <div>
              <label className="block text-xs font-bold text-zinc-700 dark:text-zinc-300 mb-1">
                Executive Analysis & Key Takeaways *
              </label>
              <textarea
                rows={4}
                required
                placeholder="Summarize the technical finding, regulatory directive, or field benchmark..."
                value={newReportSummary}
                onChange={(e) => setNewReportSummary(e.target.value)}
                className="w-full rounded-lg border border-zinc-300 dark:border-zinc-700 bg-white dark:bg-zinc-800 px-3 py-2 text-xs sm:text-sm text-zinc-900 dark:text-zinc-100"
              />
            </div>
            <div>
              <label className="block text-xs font-bold text-zinc-700 dark:text-zinc-300 mb-1">
                Primary Source URL (Optional)
              </label>
              <input
                type="url"
                placeholder="https://cisa.gov/..."
                value={newReportSourceUrl}
                onChange={(e) => setNewReportSourceUrl(e.target.value)}
                className="w-full rounded-lg border border-zinc-300 dark:border-zinc-700 bg-white dark:bg-zinc-800 px-3 py-2 text-xs sm:text-sm text-zinc-900 dark:text-zinc-100"
              />
            </div>
            <div className="flex items-center justify-end gap-2 pt-2">
              <button
                type="button"
                onClick={() => setShowPublishModal(false)}
                className="rounded-lg border border-zinc-300 dark:border-zinc-700 px-4 py-2 text-xs font-semibold text-zinc-700 dark:text-zinc-300"
              >
                Cancel
              </button>
              <button
                type="submit"
                disabled={isPublishingReport}
                className="rounded-lg bg-[#0A66C2] hover:bg-[#004182] px-4 py-2 text-xs font-bold text-white disabled:opacity-60"
              >
                {isPublishingReport ? "Publishing..." : "Publish to Live Stream"}
              </button>
            </div>
          </form>
        </DialogContent>
      </Dialog>

      {/* SHARE PULSE INTELLIGENCE CARD MODAL (CONNECTLN LOGO + USER PROFILE PICTURE CARD) */}
      <Dialog
        open={!!articleToShare}
        onOpenChange={(open) => {
          if (!open) {
            setArticleToShare(null)
            setShareFeedback(null)
          }
        }}
      >
        <DialogContent className="max-w-xl bg-[#181615] text-[#F5F0EB] border border-white/15 p-0 overflow-hidden rounded-3xl">
          {articleToShare && (
            <div className="p-6 space-y-5">
              <DialogHeader>
                <div className="flex items-center justify-between">
                  <span className="inline-flex items-center gap-1.5 rounded-full bg-[#0066FF]/20 border border-[#0066FF]/50 px-3 py-1 text-[11px] font-extrabold text-[#66B2FF]">
                    <Share2 className="h-3.5 w-3.5" />
                    Share Pulse Intelligence · ConnectLn Logo Card
                  </span>
                </div>
                <DialogTitle className="text-lg font-black text-white pt-1">
                  Share Pulse Information with Your Profile Picture &amp; ConnectLn Logo
                </DialogTitle>
              </DialogHeader>

              {/* OFFICIAL CONNECTLN LOGO CARD WITH USER PROFILE PICTURE + PULSE INFORMATION */}
              <div
                className="rounded-2xl overflow-hidden border border-[#2E2A27] shadow-2xl relative p-5"
                style={{
                  background: "radial-gradient(circle at 25% 20%, #231F1C 0%, #171513 75%)",
                }}
              >
                <div className="flex flex-col sm:flex-row items-center gap-5">
                  {/* LEFT COLUMN: User Profile Picture + Name + Role */}
                  <div className="flex flex-col items-center text-center sm:w-44 shrink-0">
                    <div className="relative">
                      <img
                        src={userProfilePic}
                        alt={sharerName}
                        onError={(e) => {
                          e.currentTarget.onerror = null
                          e.currentTarget.src = generatePersonalSignatureAvatar(sharerName)
                        }}
                        className="h-24 w-24 rounded-full object-cover border-[3px] border-[#0066FF] shadow-xl bg-[#0D1E3A]"
                      />
                      <span
                        className="absolute -bottom-1 -right-1 h-7 w-7 rounded-full bg-[#0066FF] border-2 border-[#171513] flex items-center justify-center shadow-md"
                        title="Verified ConnectLn Professional"
                      >
                        <ShieldCheck className="h-4 w-4 text-white" />
                      </span>
                    </div>
                    <p className="text-sm font-black text-white mt-2.5 leading-tight">
                      {sharerName}
                    </p>
                    <p className="text-[11px] font-semibold text-[#A09A90] mt-0.5 line-clamp-2">
                      {sharerRole}
                    </p>
                  </div>

                  {/* RIGHT COLUMN: Official ConnectLn Logo + Pulse Intelligence Card Preview */}
                  <div className="flex-1 flex flex-col items-center sm:items-start text-center sm:text-left border-t sm:border-t-0 sm:border-l border-white/10 pt-4 sm:pt-0 sm:pl-5 min-w-0">
                    <div className="flex items-center gap-2.5">
                      <img
                        src="/brand/connectln-icon-256.png"
                        alt="ConnectLn Emblem"
                        className="h-10 w-10 rounded-xl shadow-lg object-contain border border-white/10"
                      />
                      <div>
                        <div className="text-2xl font-black tracking-tight text-[#F5F0EB] leading-none">
                          ConnectLn
                        </div>
                        <div className="w-28 h-1 rounded-full bg-[#A64532] mt-1" />
                      </div>
                    </div>

                    {/* Shared Pulse Information Box */}
                    <div className="mt-3 w-full rounded-xl bg-black/45 border border-white/15 p-3 space-y-1.5 text-left">
                      <div className="flex items-center justify-between gap-2">
                        <span className="rounded-full bg-[#A64532]/30 border border-[#E07A5F]/40 px-2 py-0.5 text-[10px] font-extrabold text-[#F2A68D]">
                          📡 Pulse · {articleToShare.category}
                        </span>
                        <span className="text-[10px] font-mono text-[#9A948C]">
                          {articleToShare.publishedAt}
                        </span>
                      </div>
                      <p className="text-xs sm:text-sm font-black text-white line-clamp-2 leading-snug">
                        {articleToShare.title}
                      </p>
                      <p className="text-[11px] text-[#C8C2B8] line-clamp-2 leading-relaxed">
                        {articleToShare.summary}
                      </p>
                      {articleToShare.aiKeyTakeaways && articleToShare.aiKeyTakeaways.length > 0 && (
                        <div className="pt-1 border-t border-white/10 text-[10px] text-emerald-300 font-semibold truncate">
                          ✓ {articleToShare.aiKeyTakeaways[0]}
                        </div>
                      )}
                    </div>
                  </div>
                </div>
              </div>

              {/* Feedback Toast inside Modal */}
              {shareFeedback && (
                <div className="rounded-xl bg-emerald-500/15 border border-emerald-500/40 px-3.5 py-2.5 text-xs font-bold text-emerald-300 flex items-center gap-2">
                  <CheckCircle2 className="h-4 w-4 shrink-0 text-emerald-400" />
                  <span>{shareFeedback}</span>
                </div>
              )}

              {/* SOCIAL MEDIA SHARE BUTTONS */}
              <div className="space-y-2">
                <p className="text-[11px] font-extrabold uppercase tracking-wider text-[#9A948C]">
                  Share Pulse Card Instantly Across Platforms
                </p>
                <div className="grid grid-cols-2 sm:grid-cols-3 gap-2.5">
                  <button
                    type="button"
                    onClick={() => handleShareWhatsApp(articleToShare)}
                    className="flex items-center justify-center gap-2 rounded-xl bg-[#25D366] hover:bg-[#1EBE5D] text-white font-extrabold text-xs py-2.5 px-3 shadow-md transition-all cursor-pointer"
                  >
                    <MessageSquare className="h-4 w-4 fill-white" />
                    <span>WhatsApp</span>
                  </button>

                  <button
                    type="button"
                    onClick={() => handleShareLinkedIn(articleToShare)}
                    className="flex items-center justify-center gap-2 rounded-xl bg-[#0A66C2] hover:bg-[#004182] text-white font-extrabold text-xs py-2.5 px-3 shadow-md transition-all cursor-pointer"
                  >
                    <Share2 className="h-4 w-4" />
                    <span>LinkedIn</span>
                  </button>

                  <button
                    type="button"
                    onClick={() => handleShareFacebook(articleToShare)}
                    className="flex items-center justify-center gap-2 rounded-xl bg-[#1877F2] hover:bg-[#1464CC] text-white font-extrabold text-xs py-2.5 px-3 shadow-md transition-all cursor-pointer"
                  >
                    <Globe className="h-4 w-4" />
                    <span>Facebook</span>
                  </button>

                  <button
                    type="button"
                    onClick={() => handleShareInstagram(articleToShare)}
                    className="flex items-center justify-center gap-2 rounded-xl bg-gradient-to-r from-[#F58529] via-[#DD2A7B] to-[#8134AF] hover:opacity-95 text-white font-extrabold text-xs py-2.5 px-3 shadow-md transition-all cursor-pointer"
                  >
                    <Sparkles className="h-4 w-4" />
                    <span>Instagram</span>
                  </button>

                  <button
                    type="button"
                    onClick={() => handleShareTwitter(articleToShare)}
                    className="flex items-center justify-center gap-2 rounded-xl bg-zinc-900 hover:bg-black border border-white/20 text-white font-extrabold text-xs py-2.5 px-3 shadow-md transition-all cursor-pointer"
                  >
                    <ExternalLink className="h-4 w-4" />
                    <span>X (Twitter)</span>
                  </button>

                  <button
                    type="button"
                    onClick={() => handleShareEmail(articleToShare)}
                    className="flex items-center justify-center gap-2 rounded-xl bg-[#A8432B] hover:bg-[#8E3622] text-white font-extrabold text-xs py-2.5 px-3 shadow-md transition-all cursor-pointer"
                  >
                    <Mail className="h-4 w-4" />
                    <span>Email</span>
                  </button>
                </div>
              </div>

              {/* COPY SHARE LINK BAR */}
              <div className="pt-2 border-t border-white/10 flex items-center gap-2">
                <input
                  type="text"
                  readOnly
                  value={getPulseSharePayload(articleToShare).shareUrl}
                  className="flex-1 rounded-xl bg-black/50 border border-white/15 px-3 py-2 text-[11px] text-[#C8C2B8] font-mono focus:outline-none"
                />
                <button
                  type="button"
                  onClick={() => handleCopyShareLink(articleToShare)}
                  className="rounded-xl bg-white/10 hover:bg-white/20 border border-white/20 px-4 py-2 text-xs font-extrabold text-white flex items-center gap-1.5 shrink-0 transition-all cursor-pointer"
                >
                  {copyFeedback ? (
                    <>
                      <Check className="h-3.5 w-3.5 text-emerald-400" />
                      <span className="text-emerald-300">Copied!</span>
                    </>
                  ) : (
                    <>
                      <Copy className="h-3.5 w-3.5" />
                      <span>Copy Link</span>
                    </>
                  )}
                </button>
              </div>
            </div>
          )}
        </DialogContent>
      </Dialog>

      {/* Clickable CVE Details Dossier Modal */}
      <CveIntelDossierModal
        record={activeCveDossier}
        onClose={() => setActiveCveDossier(null)}
      />

      {/* Explicit Zero-Day Announcement Popup on Hunt / First-to-Announce */}
      <ZeroDayAnnouncementPopup
        record={popupZeroDayRecord}
        open={Boolean(popupZeroDayRecord)}
        onInspectCve={(rec) => setActiveCveDossier(rec)}
        onDismiss={() => setPopupZeroDayRecord(null)}
      />
    </div>
  )
}
