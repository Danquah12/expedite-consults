"use client"

import React, { useState, useRef, useEffect, useMemo } from "react"
import {
  Play,
  Pause,
  ChevronLeft,
  ChevronRight,
  ExternalLink,
  BookOpen,
  X,
  Sparkles,
  Share2,
  CheckCircle2,
  Tv,
  GraduationCap,
  ShieldCheck,
  RotateCcw,
  Plus,
  Video,
  Film,
  Check,
  AlertCircle,
  Copy,
  Mail,
  Send,
  Box
} from "lucide-react"
import {
  EDUCATIONAL_WHEEL_TALKS,
  WheelVideoTalk,
  extractYouTubeId,
  getStoredCustomVideos,
  saveStoredCustomVideo,
  getMatchedWheelVideoForUser,
  getTieredVideosForUser,
  getStrictProfessionVideosForUser,
  resolveProfessionForUser
} from "@/lib/connectin-videos"
import { PROFESSION_ENCLAVES, ALL_PROFESSIONS, findEnclaveById } from "@/lib/connectin-professions"
import { Dialog, DialogContent, DialogHeader, DialogTitle, DialogDescription } from "@/components/ui/dialog"
import { UserProfile } from "@/lib/connectln-data"
import { resolveUserProfilePicture, isKwesiAccount } from "@/lib/connectin-storage"
import { buildSharePreviewUrl } from "@/lib/connectin-share"
import { resolveGeminiOriginalForYoutubeId } from "@/lib/connectln-gemini-originals"
import { VideoShareBanner } from "./VideoShareBanner"
import { ConnectLnStudioPlayer, CONNECTLN_VIDEO_PLAY_EVENT, notifyExclusiveVideoPlay } from "./ConnectLnStudioPlayer"
import { ConnectLnProfessionAnimatedVideo } from "./ConnectLnProfessionAnimatedVideo"
import { ConnectLnVideoTo3DStudio } from "./ConnectLnVideoTo3DStudio"
import { AutoPlayInViewVideo } from "./AutoPlayInViewVideo"
import {
  PROFESSION_KLING_VIDEO_FEED_SHOWCASE,
  PROFESSION_3D_FEED_SHOWCASE,
} from "@/lib/connectln-profession-photos"
import { REAL_HUMAN_PROFESSION_VIDEOS } from "@/lib/connectln-real-human-originals"
import { stageConnectLnVideo } from "@/lib/connectln-video-stage"

type MixedWheelTalk = WheelVideoTalk & {
  mediaKind?: "real" | "ai_film" | "model3d"
  mp4Url?: string
  preset3dId?: string
}
import {
  useAutoplayVideosPref,
  registerViewportVideoSlot,
  notifyManualVideoOverride,
} from "@/lib/connectln-settings"

interface ConnectInVideoWheelProps {
  className?: string
  defaultCategory?: string
  activeEnclaveId?: string
  user?: UserProfile
  title?: string
  subtitle?: string
  onOpenVideoGuide?: () => void
  onShareVideoToFeed?: (video: WheelVideoTalk) => void
  embedded?: boolean
}

export function ConnectInVideoWheel({
  className = "",
  defaultCategory = "my_profession",
  activeEnclaveId,
  user,
  title = "The Wheel — Multi-Profession Masterclasses & Briefings",
  subtitle = "Expedite Consults educational talks, trade apprenticeship standards, and verified professional briefings across every profession.",
  onOpenVideoGuide,
  onShareVideoToFeed,
  embedded = false,
}: ConnectInVideoWheelProps) {
  const [allTalks, setAllTalks] = useState<WheelVideoTalk[]>(EDUCATIONAL_WHEEL_TALKS)
  const userProfilePic = resolveUserProfilePicture(user)
  // Reverted auto-play from shared link

  useEffect(() => {
    try {
      const custom = getStoredCustomVideos()
      const combined = custom && custom.length > 0 ? [...custom, ...EDUCATIONAL_WHEEL_TALKS] : EDUCATIONAL_WHEEL_TALKS
      if (custom && custom.length > 0) {
        setAllTalks(combined)
      }
      if (typeof window !== "undefined") {
        const params = new URLSearchParams(window.location.search)
        const sharedVideoId = params.get("video")
        const sharedPlate = params.get("plate")
        if (sharedVideoId || sharedPlate) {
          params.delete("video")
          params.delete("plate")
          const cleanSearch = params.toString()
          const cleanUrl = window.location.pathname + (cleanSearch ? `?${cleanSearch}` : "") + window.location.hash
          const sharedVTitle = params.get("vtitle") || "ConnectLn Shared Masterclass"
          const found = combined.find(
            t => (sharedVideoId && t.youtubeId === sharedVideoId) || (sharedPlate && t.serialPlate === sharedPlate)
          )
          if (found) {
            setSelectedStageVideo(found); setActiveVideo(found); setTimeout(() => { heroStageRef.current?.scrollIntoView({ behavior: "smooth", block: "center" }) }, 250)
          } else if (sharedVideoId && /^[a-zA-Z0-9_-]{11}$/.test(sharedVideoId)) {
            const fallbackTalk: WheelVideoTalk = { id: `shared-vid-${sharedVideoId}`, serialPlate: sharedPlate || "CLN-SHARED", title: sharedVTitle, speaker: "ConnectLn Verified Member", speakerTitle: "Direct Shared Masterclass", category: "all", categoryLabel: "Shared Masterclass", enclaveId: user?.professionEnclave || "trades_construction", duration: "5:00", youtubeId: sharedVideoId, thumbnailUrl: `https://i.ytimg.com/vi/${sharedVideoId}/hqdefault.jpg`, summary: sharedVTitle, takeaways: ["Shared directly via ConnectLn — click Share to pass this masterclass on with your Profile Picture & ConnectLn Logo Card."], tags: ["#ConnectLn", "#Masterclass"] };
            setSelectedStageVideo(fallbackTalk); setActiveVideo(fallbackTalk); setTimeout(() => { heroStageRef.current?.scrollIntoView({ behavior: "smooth", block: "center" }) }, 250)
          }
        }
      }
    } catch (e) {
      console.error("Failed to load custom wheel videos:", e)
    }
  }, [])

  const effectiveEnclaveId = activeEnclaveId || user?.professionEnclave || 'trades_construction'
  const activeEnclave = findEnclaveById(effectiveEnclaveId)

  const [selectedFilter, setSelectedFilter] = useState<string>(defaultCategory)
  const [selectedProfessionId, setSelectedProfessionId] = useState<string>("all")
  const [professionSearchQuery, setProfessionSearchQuery] = useState<string>("")
  const [activeVideo, setActiveVideo] = useState<WheelVideoTalk | null>(null)
  const [isPlayingAuto, setIsPlayingAuto] = useState<boolean>(false)
  const [copyFeedback, setCopyFeedback] = useState<boolean>(false)
  const trackRef = useRef<HTMLDivElement>(null)
  const modalScrollRef = useRef<HTMLDivElement>(null)
  const modalPlayerRef = useRef<HTMLDivElement>(null)
  const disciplinesRef = useRef<HTMLDivElement>(null)
  const disciplinesPausedRef = useRef<boolean>(false)
  const disciplinesResumeTimer = useRef<ReturnType<typeof setTimeout> | null>(null)

  // Multi-Social Sharing State
  const [videoToShare, setVideoToShare] = useState<WheelVideoTalk | null>(null)
  const [isShareModalOpen, setIsShareModalOpen] = useState<boolean>(false)
  const [shareFeedback, setShareFeedback] = useState<string | null>(null)

  // Submit Video Modal State
  const [isSubmitModalOpen, setIsSubmitModalOpen] = useState(false)
  const [submitEnclaveId, setSubmitEnclaveId] = useState(effectiveEnclaveId)
  const [submitUrl, setSubmitUrl] = useState("")
  const [submitTitle, setSubmitTitle] = useState("")
  const [submitSpeaker, setSubmitSpeaker] = useState(user?.name || "")
  const [submitSpeakerTitle, setSubmitSpeakerTitle] = useState(user?.headline || "Verified Guild Master")
  const [submitDuration, setSubmitDuration] = useState("5:00")
  const [submitSummary, setSubmitSummary] = useState("")
  const [takeaway1, setTakeaway1] = useState("")
  const [takeaway2, setTakeaway2] = useState("")
  const [takeaway3, setTakeaway3] = useState("")
  const [submitTags, setSubmitTags] = useState("#Masterclass #Training")
  const [submitSuccessMsg, setSubmitSuccessMsg] = useState<string | null>(null)
  const [submitError, setSubmitError] = useState<string | null>(null)

  const extractedVideoId = useMemo(() => extractYouTubeId(submitUrl), [submitUrl])

  // Videos strictly tied to the logged-in user's claimed profession
  const resolvedUserProf = useMemo(
    () => resolveProfessionForUser(user),
    [user?.professionId, user?.profession, user?.professionEnclave, user?.headline, user?.name]
  )
  const tieredUserVideos = useMemo(
    () => getStrictProfessionVideosForUser(user),
    [user?.professionId, user?.profession, user?.professionEnclave, user?.headline, user?.name]
  )
  const [selectedStageVideo, setSelectedStageVideo] = useState<MixedWheelTalk | null>(null)
  const [wheelMediaMix, setWheelMediaMix] = useState<"all" | "real" | "ai_film" | "model3d">("all")
  const heroStageRef = useRef<HTMLDivElement>(null)
  const defaultAssignedUserVideo = useMemo(
    () => tieredUserVideos[0] || getMatchedWheelVideoForUser(user),
    [tieredUserVideos, user]
  )
  const [isPlayingHeroInline, setIsPlayingHeroInline] = useState(false)
  const [heroStartedByScroll, setHeroStartedByScroll] = useState(false)
  const [autoplayPref] = useAutoplayVideosPref()
  const autoplayPrefRef = useRef(autoplayPref)
  autoplayPrefRef.current = autoplayPref
  const [visibleWheelCardsLimit, setVisibleWheelCardsLimit] = useState(12)
  const [showAnimatedProfessionStudio, setShowAnimatedProfessionStudio] = useState(false)
  const [showWheelFilters, setShowWheelFilters] = useState(false)
  const heroUserManuallyStoppedRef = useRef<boolean>(false)
  const wheelHeroPlayerIdRef = useRef<string>(`wheel-hero-${Math.random().toString(36).slice(2, 10)}`)
  const wheelModalPlayerIdRef = useRef<string>(`wheel-modal-${Math.random().toString(36).slice(2, 10)}`)

  // Stop hero inline video whenever any other video starts playing across the app
  useEffect(() => {
    const handleExclusivePlay = (e: Event) => {
      const customEvent = e as CustomEvent<{ playerId?: string }>
      const activeId = customEvent.detail?.playerId
      if (activeId && activeId !== wheelHeroPlayerIdRef.current) {
        setIsPlayingHeroInline(false)
      }
      if (activeId && activeId !== wheelModalPlayerIdRef.current && activeId !== wheelHeroPlayerIdRef.current) {
        setActiveVideo(null)
      }
    }
    window.addEventListener(CONNECTLN_VIDEO_PLAY_EVENT, handleExclusivePlay)
    return () => {
      window.removeEventListener(CONNECTLN_VIDEO_PLAY_EVENT, handleExclusivePlay)
    }
  }, [])

  // Keep filter synced when user logs in or switches profession — default strictly to their profession!
  useEffect(() => {
    setSelectedFilter("my_profession")
    setSelectedStageVideo(null)
    setSelectedProfessionId("all")
    setIsPlayingHeroInline(false)
  }, [user?.professionId, user?.profession, user?.headline, activeEnclaveId])

  // Professions available in current selected enclave filter
  const availableProfessions = useMemo(() => {
    if (selectedFilter === "all") return ALL_PROFESSIONS
    const targetEnclaveId = (selectedFilter === "my_enclave" || selectedFilter === "my_profession") ? effectiveEnclaveId : selectedFilter
    return ALL_PROFESSIONS.filter(p => p.enclaveId === targetEnclaveId)
  }, [selectedFilter, effectiveEnclaveId])

  // Filter talks based on selected profession, enclave, and search query — defaulting strictly to the logged-in user's profession videos!
  const filteredTalks = useMemo(() => {
    const q = professionSearchQuery.trim().toLowerCase()

    // Strict Profession-Only View (Default when user logs in: Carpenter sees ONLY Carpenter videos, Nurse sees ONLY Nursing/Medical videos)
    if (selectedFilter === "my_profession" && selectedProfessionId === "all" && !q) {
      return tieredUserVideos
    }

    let list = allTalks.filter(t => !!t.thumbnailUrl) // hide cards with no verified, playable video
    if (selectedFilter === "my_enclave" || selectedFilter === "my_profession") {
      list = list.filter(t => t.enclaveId === effectiveEnclaveId)
    } else if (selectedFilter !== "all") {
      list = list.filter(t => t.enclaveId === selectedFilter || t.category === selectedFilter)
    }
    if (selectedProfessionId !== "all") {
      list = list.filter(t => t.professionId === selectedProfessionId)
    }
    if (q) {
      list = list.filter(
        t =>
          t.title.toLowerCase().includes(q) ||
          t.speakerTitle.toLowerCase().includes(q) ||
          t.categoryLabel.toLowerCase().includes(q) ||
          t.summary.toLowerCase().includes(q) ||
          (t.tags || []).some(tag => tag.toLowerCase().includes(q))
      )
    }

    // Place all of the user's tiered profession videos at the very front when in enclave/all view
    if (
      tieredUserVideos.length > 0 &&
      !q &&
      selectedProfessionId === "all" &&
      (selectedFilter === "all" || selectedFilter === "my_enclave" || selectedFilter === defaultAssignedUserVideo?.enclaveId)
    ) {
      const tieredIds = new Set(tieredUserVideos.map(v => v.id))
      const rest = list.filter(t => !tieredIds.has(t.id))
      return [...tieredUserVideos, ...rest]
    }

    return list
  }, [allTalks, selectedFilter, effectiveEnclaveId, selectedProfessionId, professionSearchQuery, tieredUserVideos, defaultAssignedUserVideo])

  // Blend Real Videos + AI Films (Gemini Originals + Kling Docs) + Interactive 3D (.3DS) Models together inside The Wheel!
  const mixedWheelTalks = useMemo<MixedWheelTalk[]>(() => {
    const q = professionSearchQuery.trim().toLowerCase()
    const realItems: MixedWheelTalk[] = []
    const geminiAiItems: MixedWheelTalk[] = []
    for (const t of filteredTalks) {
      const gem = resolveGeminiOriginalForYoutubeId(t.youtubeId)
      if (gem) {
        geminiAiItems.push({
          ...t,
          title: gem.title,
          speaker: gem.speaker,
          speakerTitle: gem.speakerHeadline,
          thumbnailUrl: gem.posterUrl,
          duration: gem.durationLabel,
          categoryLabel: "ConnectLn Original",
          mediaKind: "ai_film",
          mp4Url: gem.mp4Url,
        })
      } else {
        realItems.push({ ...t, mediaKind: "real" })
      }
    }

    const klingAiPool: MixedWheelTalk[] = PROFESSION_KLING_VIDEO_FEED_SHOWCASE.map((item, idx) => ({
      id: `wheel_ai_${item.id}`,
      serialPlate: `AI-${String(idx + 1).padStart(2, "0")}`,
      title: item.title.replace(/^[^\w]+/, "").trim(),
      speaker: item.authorName,
      speakerTitle: item.authorHeadline,
      category: item.enclaveId,
      categoryLabel: "ConnectLn Original",
      enclaveId: item.enclaveId,
      professionId: item.profId,
      duration: item.duration,
      youtubeId: "",
      thumbnailUrl: item.posterUrl,
      summary: item.subtitle,
      takeaways: item.takeaways,
      tags: item.hashtags,
      mediaKind: "ai_film",
      mp4Url: item.videoUrl,
    }))

    const model3DPool: MixedWheelTalk[] = PROFESSION_3D_FEED_SHOWCASE.map((item, idx) => ({
      id: `wheel_3d_${item.id}`,
      serialPlate: `3DS-${String(idx + 1).padStart(2, "0")}`,
      title: item.title.replace(/^[^\w]+/, "").replace(/^Interactive 3D \(\.3DS\):\s*/i, "").trim(),
      speaker: item.authorName,
      speakerTitle: item.authorHeadline,
      category: item.enclaveId,
      categoryLabel: "Interactive 3D (.3DS)",
      enclaveId: item.enclaveId,
      professionId: item.profId,
      duration: "360° 3D",
      youtubeId: "",
      thumbnailUrl: item.authorAvatar,
      summary: item.subtitle,
      takeaways: [item.content],
      tags: item.hashtags,
      mediaKind: "model3d",
      preset3dId: item.preset3dId,
    }))

    const matchesQuery = (t: MixedWheelTalk) =>
      !q ||
      t.title.toLowerCase().includes(q) ||
      t.speakerTitle.toLowerCase().includes(q) ||
      t.categoryLabel.toLowerCase().includes(q) ||
      t.summary.toLowerCase().includes(q)

    const prioritizeEnclave = (arr: MixedWheelTalk[]) => {
      const matched = arr.filter(matchesQuery)
      const inEnc = matched.filter((x) => x.enclaveId === effectiveEnclaveId || x.enclaveId === "all")
      const rest = matched.filter((x) => x.enclaveId !== effectiveEnclaveId && x.enclaveId !== "all")
      return [...inEnc, ...rest]
    }

    const realHumanDirectPool: MixedWheelTalk[] = REAL_HUMAN_PROFESSION_VIDEOS
      .filter((v) => Boolean(v.directVideoUrl))
      .map((item) => ({
        id: `wheel_rh_${item.id}`,
        serialPlate: item.serialPlate,
        title: item.title,
        speaker: item.creatorName,
        speakerTitle: item.creatorHeadline,
        category: item.enclaveId,
        categoryLabel: `${item.categoryLabel} · Real Practitioner`,
        enclaveId: item.enclaveId,
        professionId: item.professionId,
        duration: item.duration,
        youtubeId: "",
        thumbnailUrl: item.thumbnailUrl,
        summary: item.caption,
        takeaways: item.takeaways,
        tags: item.hashtags,
        mediaKind: "ai_film",
        mp4Url: item.directVideoUrl,
      }))

    const realHumanDirectItems = prioritizeEnclave(realHumanDirectPool)
    const klingItems = prioritizeEnclave(klingAiPool)
    const gemItems = prioritizeEnclave(geminiAiItems)
    const aiItems: MixedWheelTalk[] = []
    let gi = 0
    let ki = 0
    while (gi < gemItems.length || ki < klingItems.length) {
      if (gi < gemItems.length) aiItems.push(gemItems[gi++])
      if (ki < klingItems.length) aiItems.push(klingItems[ki++])
    }
    const d3Items = prioritizeEnclave(model3DPool)

    if (wheelMediaMix === "real") return [...realHumanDirectItems, ...realItems]
    if (wheelMediaMix === "ai_film") return aiItems
    if (wheelMediaMix === "model3d") return d3Items

    // Real-Human-First round-robin mix: Real-Human Direct MP4 -> Real-Human Video -> Interactive 3D -> Studio Original
    const out: MixedWheelTalk[] = []
    let rh = 0
    let r = 0
    let a = 0
    let d = 0
    while (rh < realHumanDirectItems.length || r < realItems.length || a < aiItems.length || d < d3Items.length) {
      if (rh < realHumanDirectItems.length) out.push(realHumanDirectItems[rh++])
      if (r < realItems.length) out.push(realItems[r++])
      if (rh < realHumanDirectItems.length) out.push(realHumanDirectItems[rh++])
      if (d < d3Items.length) out.push(d3Items[d++])
      if (a < aiItems.length) out.push(aiItems[a++])
    }
    return out
  }, [filteredTalks, professionSearchQuery, effectiveEnclaveId, wheelMediaMix])

  const lockedPlayingHeroRef = useRef<MixedWheelTalk | undefined>(undefined)
  const assignedUserVideo = useMemo<MixedWheelTalk | undefined>(() => {
    const candidate = selectedStageVideo || mixedWheelTalks[0] || defaultAssignedUserVideo
    if (isPlayingHeroInline && !selectedStageVideo && lockedPlayingHeroRef.current) {
      return lockedPlayingHeroRef.current
    }
    lockedPlayingHeroRef.current = candidate
    return candidate
  }, [selectedStageVideo, mixedWheelTalks, defaultAssignedUserVideo, isPlayingHeroInline])

  // Register Hero Stage video with the global Viewport Autoplay Coordinator & unmute speaker when in view
  useEffect(() => {
    if (!assignedUserVideo?.youtubeId) return
    return registerViewportVideoSlot({
      id: wheelHeroPlayerIdRef.current,
      getElement: () => heroStageRef.current,
      startAutoplay: () => {
        if (!autoplayPrefRef.current || heroUserManuallyStoppedRef.current || activeVideo) return
        setHeroStartedByScroll(true)
        setIsPlayingHeroInline(true)
      },
      stopAutoplay: () => {
        heroUserManuallyStoppedRef.current = false
        setIsPlayingHeroInline(false)
      },
    })
  }, [assignedUserVideo?.youtubeId, activeVideo])

  useEffect(() => {
    setVisibleWheelCardsLimit(12)
  }, [selectedFilter, selectedProfessionId, professionSearchQuery])

  // Smooth scroll left / right
  const scrollWheel = (direction: 'left' | 'right') => {
    if (!trackRef.current) return
    const offset = direction === 'left' ? -320 : 320
    trackRef.current.scrollBy({ left: offset, behavior: 'smooth' })
  }

  // Slow, continuous left-to-right auto-scroll for the Disciplines filter strip
  useEffect(() => {
    const el = disciplinesRef.current
    if (!el) return

    let rafId: number
    let pos = el.scrollWidth / 2
    el.scrollLeft = pos

    const step = () => {
      const node = disciplinesRef.current
      if (node && !disciplinesPausedRef.current) {
        const half = node.scrollWidth / 2
        if (half > 0) {
          pos -= 0.35 // Decrement scrollLeft so pills move visually from left to right slowly
          if (pos <= 0) {
            pos += half
          }
          node.scrollLeft = pos
        }
      } else if (node) {
        pos = node.scrollLeft
      }
      rafId = requestAnimationFrame(step)
    }

    rafId = requestAnimationFrame(step)
    return () => {
      cancelAnimationFrame(rafId)
      if (disciplinesResumeTimer.current) clearTimeout(disciplinesResumeTimer.current)
    }
  }, [])

  // Auto-scroll loop when auto-play is enabled
  useEffect(() => {
    if (!isPlayingAuto) return
    const interval = setInterval(() => {
      if (trackRef.current) {
        const { scrollLeft, scrollWidth, clientWidth } = trackRef.current
        if (scrollLeft + clientWidth >= scrollWidth - 10) {
          trackRef.current.scrollTo({ left: 0, behavior: 'smooth' })
        } else {
          trackRef.current.scrollBy({ left: 240, behavior: 'smooth' })
        }
      }
    }, 6000)

    return () => clearInterval(interval)
  }, [isPlayingAuto])

  // Sharer's own photo for the link-preview card. Compressed to a tiny JPEG so it can ride in the link.
  // No picture (or only a placeholder) => empty string => the card shows a blank circle, never someone else's face.
  const [sharePic, setSharePic] = useState("")
  useEffect(() => {
    let cancelled = false
    const src = userProfilePic || ""
    const usable =
      !!src &&
      !src.includes("dicebear") &&
      !src.startsWith("data:image/svg") &&
      (isKwesiAccount(user) || !src.includes("kwesi-avatar"))
    if (!usable) { setSharePic(""); return }
    if (/^https:\/\//i.test(src)) { setSharePic(src.length < 400 ? src : ""); return }
    const img = new Image()
    img.onload = () => {
      try {
        const size = 72
        const c = document.createElement("canvas")
        c.width = size; c.height = size
        const ctx = c.getContext("2d")
        if (!ctx) throw new Error("no ctx")
        const side = Math.min(img.width, img.height)
        ctx.drawImage(img, (img.width - side) / 2, (img.height - side) / 2, side, side, 0, 0, size, size)
        const b64 = c.toDataURL("image/jpeg", 0.55).split(",")[1] || ""
        if (!cancelled) setSharePic("")
      } catch { if (!cancelled) setSharePic("") }
    }
    img.onerror = () => { if (!cancelled) setSharePic("") }
    img.src = src
    return () => { cancelled = true }
  }, [userProfilePic, user])

  const buildShareUrl = (video: WheelVideoTalk) => {
    return buildSharePreviewUrl({
      to: `/connectin?video=${encodeURIComponent(video.youtubeId)}&plate=${encodeURIComponent(video.serialPlate)}&vtitle=${encodeURIComponent((video.title || "").slice(0, 120))}`,
      title: video.title,
      sharerName: user?.name || "",
      pic: sharePic,
      subtitle: video.serialPlate,
    })
  }
  // Social Share Payload Generator — uses ConnectLn OpenGraph Card URL so WhatsApp, LinkedIn, Facebook, and X render the Profile Picture + ConnectLn Logo Card
  const getVideoSharePayload = (video: WheelVideoTalk) => {
    const connectInUrl = buildShareUrl(video)
    const ytUrl = video.searchUrl || `https://www.youtube.com/watch?v=${video.youtubeId}`
    const takeaways = video.takeaways.map(t => `• ${t}`).join('\n')
    const hashtags = (video.tags || []).join(' ')
    const sharerName = user?.name || "A ConnectLn member"
    const durSuffix = video.duration ? ` · ⏱ ${video.duration}` : ''
    const shareText = `🎬 ConnectLn Masterclass: "${video.title}" (${video.serialPlate})\n👤 Shared by: ${sharerName} · Speaker: ${video.speaker} (${video.speakerTitle})\n🔨 Discipline: ${video.categoryLabel}${durSuffix}\n\n💡 Key Takeaways:\n${takeaways}\n\n🔗 Watch Masterclass on ConnectLn:\n${connectInUrl}\n\n${hashtags}`

    return { connectInUrl, ytUrl, shareText }
  }

  const handleShareToWhatsApp = (video: WheelVideoTalk) => {
    const { shareText } = getVideoSharePayload(video)
    if (typeof navigator !== "undefined" && navigator.clipboard) {
      navigator.clipboard.writeText(shareText).catch(() => {})
    }
    const whatsappUrl = `https://api.whatsapp.com/send?text=${encodeURIComponent(shareText)}`
    window.open(whatsappUrl, "_blank")
    setShareFeedback("Opening WhatsApp with your Profile Picture + ConnectLn Logo Card preview!")
    setTimeout(() => setShareFeedback(null), 3500)
  }

  const handleShareToLinkedIn = (video: WheelVideoTalk) => {
    const { connectInUrl } = getVideoSharePayload(video)
    const linkedinUrl = `https://www.linkedin.com/sharing/share-offsite/?url=${encodeURIComponent(connectInUrl)}`
    window.open(linkedinUrl, "_blank", "width=600,height=500")
  }

  const handleShareToFacebook = (video: WheelVideoTalk) => {
    const { connectInUrl, shareText } = getVideoSharePayload(video)
    const fbUrl = `https://www.facebook.com/sharer/sharer.php?u=${encodeURIComponent(connectInUrl)}&quote=${encodeURIComponent(shareText)}`
    window.open(fbUrl, "_blank", "width=600,height=500")
  }

  const handleShareToTwitter = (video: WheelVideoTalk) => {
    const { connectInUrl } = getVideoSharePayload(video)
    const tweetText = `🎬 ConnectLn Masterclass on The Wheel: "${video.title}" (${video.serialPlate}) — Shared by ${user?.name || "a ConnectLn member"}`
    const twitterUrl = `https://twitter.com/intent/tweet?text=${encodeURIComponent(tweetText)}&url=${encodeURIComponent(connectInUrl)}`
    window.open(twitterUrl, "_blank", "width=600,height=500")
  }

  const handleShareToInstagram = async (video: WheelVideoTalk) => {
    const { shareText } = getVideoSharePayload(video)
    try {
      if (typeof navigator !== "undefined" && navigator.clipboard) {
        await navigator.clipboard.writeText(shareText)
        setShareFeedback("Caption & takeaways copied! Paste into Instagram Story or DM.")
        setTimeout(() => setShareFeedback(null), 3500)
      }
    } catch (e) {
      // ignore
    }
    window.open("https://www.instagram.com", "_blank")
  }

  const handleShareToEmail = (video: WheelVideoTalk) => {
    const { shareText } = getVideoSharePayload(video)
    const subject = `[ConnectLn Masterclass] ${video.title} (${video.serialPlate})`
    window.open(`mailto:?subject=${encodeURIComponent(subject)}&body=${encodeURIComponent(shareText)}`, "_blank")
  }

  const handleCopyLink = async (video: WheelVideoTalk) => {
    const { connectInUrl } = getVideoSharePayload(video)
    if (typeof navigator !== "undefined" && navigator.clipboard) {
      await navigator.clipboard.writeText(connectInUrl)
      setCopyFeedback(true)
      setShareFeedback("ConnectLn Video Card link copied to clipboard!")
      setTimeout(() => {
        setCopyFeedback(false)
        setShareFeedback(null)
      }, 2500)
    }
  }

  const handlePlayNext = () => {
    if (!activeVideo || filteredTalks.length === 0) return
    const currentIndex = filteredTalks.findIndex(t => t.id === activeVideo.id)
    const nextIndex = (currentIndex + 1) % filteredTalks.length
    setActiveVideo(filteredTalks[nextIndex])
    if (modalScrollRef.current) {
      modalScrollRef.current.scrollTo({ top: 0, behavior: "smooth" })
      modalScrollRef.current.scrollTop = 0
    }
    setTimeout(() => {
      if (modalScrollRef.current) {
        modalScrollRef.current.scrollTo({ top: 0, behavior: "smooth" })
      }
      modalPlayerRef.current?.scrollIntoView({ behavior: "smooth", block: "start" })
    }, 40)
  }

  const handleAddVideoSubmit = (e: React.FormEvent) => {
    e.preventDefault()
    setSubmitError(null)

    if (!extractedVideoId) {
      setSubmitError("Please enter a valid video link or 11-character stream ID.")
      return
    }

    if (!submitTitle.trim()) {
      setSubmitError("Please enter a title for the masterclass briefing.")
      return
    }

    const enclaveObj = findEnclaveById(submitEnclaveId)
    const newTalk: WheelVideoTalk = {
      id: `wheel-user-${Date.now()}`,
      serialPlate: `CLN-USR${Math.floor(100 + Math.random() * 900)}`,
      title: submitTitle.trim(),
      speaker: submitSpeaker.trim() || user?.name || "Verified Member",
      speakerTitle: submitSpeakerTitle.trim() || enclaveObj?.shortName || "Professional",
      youtubeId: extractedVideoId,
      duration: submitDuration.trim() || "5:00",
      category: submitEnclaveId,
      categoryLabel: enclaveObj?.shortName || "Peer Masterclass",
      enclaveId: submitEnclaveId,
      thumbnailUrl: `https://i.ytimg.com/vi/${extractedVideoId}/hqdefault.jpg`,
      summary: submitSummary.trim() || `Professional peer walkthrough for ${enclaveObj?.name || 'verified specialists'}.`,
      takeaways: [
        takeaway1.trim() || "Key practical methodology and operational standard",
        takeaway2.trim() || "Safety, code compliance, and precision guidelines",
        takeaway3.trim() || "Peer field recommendations and best practices"
      ].filter(Boolean),
      tags: submitTags.split(/\s+/).filter(t => t.startsWith("#") || t.length > 2),
      isCommunitySubmission: true,
      submittedBy: user?.name || "Verified Member"
    }

    const updated = saveStoredCustomVideo(newTalk)
    setAllTalks(updated)
    if (onShareVideoToFeed) {
      onShareVideoToFeed(newTalk)
    }
    setSubmitSuccessMsg(`Successfully added "${newTalk.title}" to The Wheel & shared to your Feed with your Profile Picture!`)
    setActiveVideo(newTalk)

    setTimeout(() => {
      setIsSubmitModalOpen(false)
      setSubmitSuccessMsg(null)
      setSubmitUrl("")
      setSubmitTitle("")
      setSubmitSummary("")
      setTakeaway1("")
      setTakeaway2("")
      setTakeaway3("")
    }, 1500)
  }

  // Filter Categories with Counts across ALL Profession Enclaves — My Profession first!
  const shortProfLabel = (resolvedUserProf?.title || user?.profession || "My Profession").split("(")[0].split("-")[0].trim()
  const filterChips = [
    {
      id: "my_profession",
      label: `My Profession: ${shortProfLabel} (${tieredUserVideos.length})`,
      icon: "🎯"
    },
    {
      id: "my_enclave",
      label: `My Enclave: ${activeEnclave?.shortName || 'Current'} (${allTalks.filter(t => !!t.thumbnailUrl && t.enclaveId === effectiveEnclaveId).length})`,
      icon: activeEnclave?.icon || "🔨"
    },
    { id: "all", label: `All Briefings (${allTalks.length})`, icon: "🎡" },
    ...PROFESSION_ENCLAVES.map(enc => ({
      id: enc.id,
      label: `${enc.shortName} (${allTalks.filter(t => !!t.thumbnailUrl && t.enclaveId === enc.id).length})`,
      icon: enc.icon
    }))
  ]

  return (
    <section
      data-testid="connectln-clean-video-wheel"
      style={{ overflowAnchor: "none", contain: "layout style" }}
      className={
        embedded
          ? `overflow-hidden text-zinc-900 dark:text-zinc-100 relative ${className}`
          : `overflow-hidden rounded-2xl border border-zinc-200/90 dark:border-zinc-800 bg-white dark:bg-zinc-900 text-zinc-900 dark:text-zinc-100 p-4 shadow-xs relative ${className}`
      }
    >
      {/* Clean Single-Row Editorial Header & Minimal Toolbar */}
      <div
        className={`flex flex-wrap items-center justify-between gap-2 ${
          embedded ? "pb-2.5" : "pb-3 border-b border-zinc-100 dark:border-zinc-800"
        }`}
      >
        {!embedded ? (
          <div className="min-w-0">
            <div className="flex items-center gap-2 flex-wrap">
              <h2 className="font-bold text-sm sm:text-base text-zinc-900 dark:text-zinc-100 truncate">
                {title}
              </h2>
              <span className="rounded-full bg-zinc-100 dark:bg-zinc-800 px-2 py-0.5 text-[10.5px] font-semibold text-zinc-600 dark:text-zinc-300">
                {allTalks.length} videos · {ALL_PROFESSIONS.length} professions
              </span>
            </div>
            <p className="text-xs text-zinc-500 dark:text-zinc-400 mt-0.5 line-clamp-1">
              {subtitle}
            </p>
          </div>
        ) : (
          <span className="rounded-full bg-zinc-100 dark:bg-zinc-800 px-2.5 py-1 text-[10.5px] font-semibold text-zinc-600 dark:text-zinc-300">
            {allTalks.length} briefings · {ALL_PROFESSIONS.length} professions
          </span>
        )}

        {/* Streamlined Single-Row Controls */}
        <div className="flex items-center gap-1.5 shrink-0 flex-wrap">
          <div className="inline-flex items-center rounded-full bg-zinc-100 dark:bg-zinc-800 p-0.5 border border-zinc-200 dark:border-zinc-700">
            {([
              { id: "all", label: "All" },
              { id: "ai_film", label: "ConnectLn" },
              { id: "real", label: "Real" },
              { id: "model3d", label: "3D" },
            ] as const).map((tab) => (
              <button
                key={tab.id}
                type="button"
                onClick={() => {
                  setWheelMediaMix(tab.id)
                  setSelectedStageVideo(null)
                  setIsPlayingHeroInline(false)
                }}
                className={`rounded-full px-2.5 py-1 text-[11px] font-semibold transition cursor-pointer ${
                  wheelMediaMix === tab.id
                    ? "bg-white dark:bg-zinc-900 text-zinc-900 dark:text-white shadow-2xs"
                    : "text-zinc-600 dark:text-zinc-400 hover:text-zinc-900 dark:hover:text-zinc-100"
                }`}
              >
                {tab.label}
              </button>
            ))}
          </div>

          <button
            type="button"
            data-testid="wheel-toggle-filters-btn"
            onClick={() => setShowWheelFilters((prev) => !prev)}
            className={`inline-flex items-center gap-1 rounded-full px-2.5 py-1 text-[11px] font-semibold border transition cursor-pointer ${
              showWheelFilters
                ? "border-[#0A66C2] bg-blue-50 text-[#0A66C2] dark:bg-blue-950/40 dark:text-sky-300"
                : "border-zinc-200 dark:border-zinc-700 bg-zinc-50 dark:bg-zinc-800 text-zinc-700 dark:text-zinc-200 hover:border-[#0A66C2]"
            }`}
          >
            <span>{showWheelFilters ? "Hide Filter" : "Filter"}</span>
          </button>

          <button
            type="button"
            onClick={() => setIsSubmitModalOpen(true)}
            className="inline-flex items-center gap-1 rounded-full bg-zinc-900 dark:bg-zinc-100 hover:bg-zinc-800 dark:hover:bg-white px-2.5 py-1 text-[11px] font-semibold text-white dark:text-zinc-900 transition cursor-pointer"
            title="Submit a masterclass video for any profession"
          >
            <Plus className="h-3 w-3" />
            <span className="hidden sm:inline">Add Video</span>
          </button>

          <button
            type="button"
            onClick={() => scrollWheel('left')}
            className="h-7 w-7 rounded-full border border-zinc-200 dark:border-zinc-700 bg-white dark:bg-zinc-800 hover:bg-zinc-100 dark:hover:bg-zinc-700 text-zinc-700 dark:text-zinc-200 flex items-center justify-center transition cursor-pointer"
            aria-label="Previous plate"
          >
            <ChevronLeft className="h-3.5 w-3.5" />
          </button>
          <button
            type="button"
            onClick={() => scrollWheel('right')}
            className="h-7 w-7 rounded-full border border-zinc-200 dark:border-zinc-700 bg-white dark:bg-zinc-800 hover:bg-zinc-100 dark:hover:bg-zinc-700 text-zinc-700 dark:text-zinc-200 flex items-center justify-center transition cursor-pointer"
            aria-label="Next plate"
          >
            <ChevronRight className="h-3.5 w-3.5" />
          </button>
        </div>
      </div>

      {/* Collapsible Disciplines & Profession Search Drawer (Hidden by Default for Clean Home Feed) */}
      {showWheelFilters && (
      <div className="pt-2.5 pb-3 mb-2 border-b border-zinc-100 dark:border-zinc-800 space-y-2.5 bg-zinc-50/70 dark:bg-zinc-950/40 -mx-4 px-4">
      <div className="flex items-center gap-1.5 text-xs">
        <span className="text-[10.5px] font-semibold text-zinc-500 shrink-0">
          Disciplines:
        </span>
        <div
          ref={disciplinesRef}
          onMouseEnter={() => {
            disciplinesPausedRef.current = true
            if (disciplinesResumeTimer.current) clearTimeout(disciplinesResumeTimer.current)
          }}
          onMouseLeave={() => {
            if (disciplinesResumeTimer.current) clearTimeout(disciplinesResumeTimer.current)
            disciplinesResumeTimer.current = setTimeout(() => {
              disciplinesPausedRef.current = false
            }, 600)
          }}
          className="flex-1 min-w-0 flex items-center gap-1.5 overflow-x-auto whitespace-nowrap [scrollbar-width:none] [&::-webkit-scrollbar]:hidden"
        >
          {filterChips.map(chip => (
            <button
              key={chip.id}
              type="button"
              onClick={() => {
                setSelectedFilter(chip.id)
                setSelectedProfessionId("all")
                setSelectedStageVideo(null)
                heroUserManuallyStoppedRef.current = false
                setIsPlayingHeroInline(false)
              }}
              className={`px-3 py-1 rounded-full text-[11px] font-semibold transition shrink-0 cursor-pointer flex items-center gap-1.5 border ${
                selectedFilter === chip.id
                  ? "bg-[#0A66C2] text-white border-[#0A66C2]"
                  : "bg-white dark:bg-zinc-900 text-zinc-700 dark:text-zinc-300 border-zinc-200 dark:border-zinc-700 hover:border-[#0A66C2]"
              }`}
            >
              <span>{chip.icon}</span>
              <span>{chip.label}</span>
            </button>
          ))}
        </div>
      </div>

      {/* Profession Selector & Search Bar */}
      <div className="flex flex-wrap items-center justify-between gap-2 text-xs">
        <div className="flex flex-wrap items-center gap-2 flex-1 min-w-[220px]">
          <select
            value={selectedProfessionId}
            onChange={(e) => {
              setSelectedProfessionId(e.target.value)
              setSelectedStageVideo(null)
              heroUserManuallyStoppedRef.current = false
              setIsPlayingHeroInline(false)
            }}
            className="rounded-lg bg-white dark:bg-zinc-900 border border-zinc-200 dark:border-zinc-700 px-3 py-1.5 text-xs font-medium text-zinc-800 dark:text-zinc-100 focus:border-[#0A66C2] focus:outline-none max-w-xs cursor-pointer"
          >
            <option value="all">
              All Professions ({availableProfessions.length})
            </option>
            {availableProfessions.map((prof) => (
              <option key={prof.id} value={prof.id}>
                {prof.title}
              </option>
            ))}
          </select>

          <input
            type="text"
            value={professionSearchQuery}
            onChange={(e) => setProfessionSearchQuery(e.target.value)}
            placeholder="Search profession, trade, or skill..."
            className="flex-1 min-w-[160px] rounded-lg bg-white dark:bg-zinc-900 border border-zinc-200 dark:border-zinc-700 px-3 py-1.5 text-xs text-zinc-900 dark:text-zinc-100 placeholder:text-zinc-400 focus:border-[#0A66C2] focus:outline-none"
          />

          <button
            type="button"
            onClick={() => setIsPlayingAuto(!isPlayingAuto)}
            className="rounded-lg border border-zinc-200 dark:border-zinc-700 bg-white dark:bg-zinc-900 px-2.5 py-1.5 text-[11px] font-medium text-zinc-700 dark:text-zinc-300 flex items-center gap-1 cursor-pointer"
          >
            {isPlayingAuto ? <Pause className="h-3 w-3" /> : <Play className="h-3 w-3" />}
            <span>{isPlayingAuto ? "Auto-Scroll On" : "Paused"}</span>
          </button>

          {onOpenVideoGuide && (
            <button
              type="button"
              onClick={onOpenVideoGuide}
              className="rounded-lg border border-zinc-200 dark:border-zinc-700 bg-white dark:bg-zinc-900 px-2.5 py-1.5 text-[11px] font-medium text-zinc-700 dark:text-zinc-300 flex items-center gap-1 cursor-pointer"
            >
              <GraduationCap className="h-3.5 w-3.5 text-[#0A66C2]" />
              <span>Guide</span>
            </button>
          )}

          {(selectedFilter !== "all" || selectedProfessionId !== "all" || professionSearchQuery) && (
            <button
              type="button"
              onClick={() => {
                setSelectedFilter("all")
                setSelectedProfessionId("all")
                setProfessionSearchQuery("")
                setSelectedStageVideo(null)
                setIsPlayingHeroInline(false)
              }}
              className="px-2.5 py-1.5 rounded-lg text-[11px] font-semibold text-[#0A66C2] hover:underline cursor-pointer"
            >
              Reset
            </button>
          )}
        </div>
        <span className="text-[11px] text-zinc-500 shrink-0">
          {filteredTalks.length} masterclass{filteredTalks.length === 1 ? "" : "es"}
        </span>
      </div>
      </div>
      )}

      {/* Clean Toggle: Only Show Deep Briefings OR Active Inline Player When Requested (No Stacked Clutter!) */}
      {showAnimatedProfessionStudio ? (
        <div className="my-3">
          <ConnectLnProfessionAnimatedVideo
            mode="home_compact"
            userName={user?.name || "Kwesi"}
            enclaveId={
              selectedFilter !== "all" && selectedFilter !== "my_enclave" && selectedFilter !== "my_profession"
                ? selectedFilter
                : assignedUserVideo?.enclaveId || effectiveEnclaveId
            }
            professionId={
              selectedProfessionId !== "all"
                ? selectedProfessionId
                : assignedUserVideo?.professionId || resolvedUserProf?.id
            }
            professionTitle={
              selectedProfessionId !== "all"
                ? availableProfessions.find(p => p.id === selectedProfessionId)?.title
                : resolvedUserProf?.title || shortProfLabel
            }
          />
        </div>
      ) : (isPlayingHeroInline || selectedStageVideo) && assignedUserVideo && (
        <div ref={heroStageRef} className="mb-3 rounded-2xl border border-amber-500/50 bg-[#141210] overflow-hidden shadow-lg">
          <div className="p-2.5 sm:px-3.5 sm:py-2.5 bg-gradient-to-r from-[#26201A] via-[#2B241D] to-[#1F1B18] border-b border-amber-500/30 flex flex-wrap items-center justify-between gap-2.5">
            <div className="flex items-center gap-2.5 min-w-0 flex-1">
              <div className="relative h-9 w-9 rounded-full overflow-hidden border-2 border-[#0066FF] shrink-0 bg-zinc-900">
                <img
                  src={userProfilePic}
                  alt={user?.name || "Member"}
                  onError={(e) => {
                    e.currentTarget.src = "/brand/kwesi-avatar.png"
                  }}
                  className="h-full w-full object-cover"
                />
              </div>
              <div className="min-w-0 flex-1">
                <div className="flex items-center gap-1.5 flex-wrap">
                  <span className="inline-flex items-center gap-1 rounded-full bg-amber-500 text-zinc-950 px-2 py-0.5 text-[9px] font-black uppercase tracking-wider">
                    ConnectLn Studio · Curated Stream
                  </span>
                  <span className="inline-flex items-center gap-1 rounded-full bg-amber-500/20 border border-amber-400/40 px-2 py-0.5 text-[10px] font-extrabold text-amber-300">
                    🎯 Showing Video for Your Logged-In Profession: {shortProfLabel}
                  </span>
                  <span className="rounded bg-[#A64532] px-1.5 py-0.5 font-mono text-[10px] font-bold text-white">
                    {assignedUserVideo.serialPlate}
                  </span>
                </div>
                <p className="text-xs sm:text-sm font-extrabold text-white leading-snug break-words mt-0.5">
                  {assignedUserVideo.title}
                </p>
              </div>
            </div>

            <div className="flex items-center gap-1.5 shrink-0">
              <button
                type="button"
                onClick={() => {
                  if (isPlayingHeroInline) {
                    setIsPlayingHeroInline(false)
                  } else {
                    setActiveVideo(null)
                    setHeroStartedByScroll(false)
                    notifyExclusiveVideoPlay(wheelHeroPlayerIdRef.current)
                    setIsPlayingHeroInline(true)
                  }
                }}
                style={{ backgroundColor: "#A64532", color: "#FFFFFF" }}
                className="inline-flex items-center gap-1.5 rounded-full px-3.5 py-1.5 text-[11px] font-bold shadow-xs hover:opacity-95 transition-opacity cursor-pointer"
              >
                <Play className="h-3 w-3 fill-current" />
                <span>{isPlayingHeroInline ? "Playing Inline" : "Play Video Now"}</span>
              </button>
              <button
                type="button"
                onClick={() => {
                  setIsPlayingHeroInline(false)
                  notifyExclusiveVideoPlay(wheelModalPlayerIdRef.current)
                  setActiveVideo(assignedUserVideo)
                }}
                className="inline-flex items-center gap-1 rounded-full bg-white/10 hover:bg-white/20 border border-white/15 px-3 py-1.5 text-[11px] font-semibold text-white cursor-pointer"
              >
                <span>Full Screen</span>
              </button>
            </div>
          </div>

          {/* 860x496 Ultra-Wide Studio Stage Supporting Real Videos, AI Films & Interactive 3D (.3DS) — Locked height (0px jump on play/pause!) */}
          <div className="relative w-full max-w-[860px] mx-auto bg-black overflow-hidden">
            {assignedUserVideo.mediaKind === "model3d" && assignedUserVideo.preset3dId ? (
              <div className="bg-zinc-950 p-2">
                <ConnectLnVideoTo3DStudio
                  key={`wheel-3d-${assignedUserVideo.id}-${assignedUserVideo.preset3dId}`}
                  compactInline={true}
                  initialPresetId={assignedUserVideo.preset3dId}
                  sourceVideoTitle={assignedUserVideo.title}
                  sourceVideoSubtitle={assignedUserVideo.summary}
                />
              </div>
            ) : assignedUserVideo.mediaKind === "ai_film" && assignedUserVideo.mp4Url ? (
              <AutoPlayInViewVideo
                key={`wheel-ai-${assignedUserVideo.id}`}
                slotId={`wheel-ai-film-${assignedUserVideo.id}`}
                testId={`wheel-ai-autoplay-${assignedUserVideo.id}`}
                src={assignedUserVideo.mp4Url}
                poster={assignedUserVideo.thumbnailUrl}
                showStudioControls={true}
                title={assignedUserVideo.title}
                speaker={assignedUserVideo.speaker}
                speakerRole={assignedUserVideo.speakerTitle}
                description={assignedUserVideo.summary}
                takeaways={assignedUserVideo.takeaways}
                serialPlate={assignedUserVideo.serialPlate}
                className="w-full aspect-video bg-black object-contain block"
              />
            ) : (
              <ConnectLnStudioPlayer
                key={`${assignedUserVideo.id}-${assignedUserVideo.youtubeId}`}
                youtubeId={assignedUserVideo.youtubeId}
                title={assignedUserVideo.title}
                serialPlate={assignedUserVideo.serialPlate}
                speaker={assignedUserVideo.speaker}
                speakerRole={assignedUserVideo.speakerTitle}
                posterImageUrl={assignedUserVideo.thumbnailUrl}
                description={assignedUserVideo.summary}
                takeaways={assignedUserVideo.takeaways}
                durationLabel={assignedUserVideo.duration || ""}
                initialMuted={false}
                playerId={wheelHeroPlayerIdRef.current}
                isExternallyPaused={!isPlayingHeroInline}
                onRequestExternalPlay={() => {
                  setActiveVideo(null)
                  setHeroStartedByScroll(false)
                  heroUserManuallyStoppedRef.current = false
                  notifyManualVideoOverride(wheelHeroPlayerIdRef.current, heroStageRef.current)
                  notifyExclusiveVideoPlay(wheelHeroPlayerIdRef.current)
                  setIsPlayingHeroInline(true)
                }}
                onExclusiveStop={() => setIsPlayingHeroInline(false)}
                className="w-full"
              />
            )}
          </div>
        </div>
      )}

      {/* The Wheel Horizontal Scrolling Track */}
      <div
        ref={trackRef}
        style={{ overflowAnchor: "none" }}
        className="flex gap-3.5 overflow-x-auto pb-2 pt-1 [scrollbar-width:none] [&::-webkit-scrollbar]:hidden"
      >
        {mixedWheelTalks.length === 0 ? (
          <div className="w-full py-10 text-center space-y-3 bg-zinc-50 dark:bg-zinc-900 rounded-xl border border-zinc-200 dark:border-zinc-800">
            <Film className="h-7 w-7 text-amber-600 mx-auto opacity-80" />
            <p className="text-sm font-bold text-zinc-900 dark:text-zinc-100">No items found for this filter yet.</p>
            <p className="text-xs text-zinc-500 max-w-sm mx-auto">
              Switch back to All Mixed or submit a verified video for this discipline!
            </p>
            <button
              type="button"
              onClick={() => {
                setWheelMediaMix("all")
                setSelectedFilter("all")
                setProfessionSearchQuery("")
              }}
              className="px-4 py-1.5 rounded-full bg-zinc-900 text-white font-semibold text-xs inline-flex items-center gap-1.5 cursor-pointer"
            >
              <span>Reset to All Mixed</span>
            </button>
          </div>
        ) : (
          <>
          {mixedWheelTalks.slice(0, visibleWheelCardsLimit).map((talk) => {
            const talkEnclave = talk.enclaveId ? findEnclaveById(talk.enclaveId) : null
            const isAssignedToUser = assignedUserVideo?.id === talk.id
            const is3D = talk.mediaKind === "model3d"
            const isAiFilm = talk.mediaKind === "ai_film"
            return (
              <div
                key={talk.id}
                onClick={() => {
                  setActiveVideo(null)
                  setSelectedStageVideo(talk)
                  setHeroStartedByScroll(false)
                  notifyExclusiveVideoPlay(wheelHeroPlayerIdRef.current)
                  setIsPlayingHeroInline(true)
                  heroStageRef.current?.scrollIntoView({ behavior: "smooth", block: "nearest" })
                }}
                className={`group relative w-[16rem] sm:w-[17.5rem] shrink-0 snap-center rounded-xl overflow-hidden border bg-zinc-50/70 dark:bg-zinc-950/60 hover:border-[#0A66C2] transition-all duration-200 cursor-pointer flex flex-col justify-between shadow-2xs hover:shadow-md ${
                  isAssignedToUser ? "border-[#0A66C2]/60" : "border-zinc-200 dark:border-zinc-800"
                }`}
              >
                {/* Clean 16:9 Thumbnail supporting Real Videos, AI Films, and Interactive 3D (.3DS) */}
                <div className="relative aspect-video overflow-hidden bg-zinc-900">
                  {is3D ? (
                    <div className="h-full w-full relative bg-gradient-to-br from-slate-950 via-sky-950 to-indigo-950 flex flex-col items-center justify-center p-3 text-center">
                      <div
                        className="absolute inset-0 opacity-25"
                        style={{
                          backgroundImage:
                            "linear-gradient(to right, rgba(56,189,248,0.28) 1px, transparent 1px), linear-gradient(to bottom, rgba(56,189,248,0.28) 1px, transparent 1px)",
                          backgroundSize: "18px 18px",
                        }}
                      />
                      <div className="relative z-10 h-11 w-11 rounded-2xl bg-sky-500/20 border border-sky-400/50 text-sky-300 flex items-center justify-center shadow-lg group-hover:scale-110 transition-transform">
                        <Box className="h-5 w-5" />
                      </div>
                      <span className="relative z-10 mt-2 text-[10.5px] font-bold text-sky-200 tracking-wide">
                        Interactive 360° .3DS Model
                      </span>
                    </div>
                  ) : talk.thumbnailUrl ? (
                    <img
                      src={talk.thumbnailUrl}
                      alt={talk.title}
                      className="h-full w-full object-cover object-center group-hover:scale-105 transition-transform duration-300"
                      loading="lazy"
                    />
                  ) : (
                    <div className="h-full w-full flex flex-col items-center justify-center gap-1 bg-zinc-900 text-zinc-400">
                      <span className="text-3xl">{talkEnclave?.icon || "🎓"}</span>
                    </div>
                  )}
                  {!is3D && (
                    <div className="absolute inset-0 bg-black/25 group-hover:bg-black/15 transition flex items-center justify-center">
                      <span className="h-10 w-10 rounded-full bg-white/95 text-zinc-900 flex items-center justify-center shadow-md group-hover:scale-105 transition-transform">
                        {talk.searchUrl ? <span className="text-sm">🔎</span> : <Play className="h-4 w-4 fill-current ml-0.5" />}
                      </span>
                    </div>
                  )}
                  <span
                    className={`absolute top-2 left-2 inline-flex items-center gap-1 rounded-md px-1.5 py-0.5 text-[9.5px] font-bold tracking-wide text-white shadow-xs ${
                      is3D
                        ? "bg-sky-600/95"
                        : isAiFilm
                        ? "bg-black/80 border border-white/20 backdrop-blur-xs"
                        : "bg-zinc-900/80"
                    }`}
                  >
                    {isAiFilm && (
                      <img
                        src="/brand/connectln-icon-256.png"
                        alt="ConnectLn"
                        className="h-3.5 w-3.5 rounded-xs object-cover shrink-0"
                      />
                    )}
                    <span>{is3D ? "3D Blueprint" : isAiFilm ? "ConnectLn" : "Real Video"}</span>
                  </span>
                  {talk.duration && (
                    <span className="absolute bottom-2 right-2 rounded-md bg-black/80 px-1.5 py-0.5 text-[10px] font-semibold text-white">
                      {talk.duration}
                    </span>
                  )}
                </div>

                {/* Clean Light Card Meta Footer */}
                <div className="p-3 bg-white dark:bg-zinc-900 flex-1 flex flex-col justify-between gap-2">
                  <div>
                    <h3 className="font-bold text-xs text-zinc-900 dark:text-zinc-100 group-hover:text-[#0A66C2] transition-colors line-clamp-2 leading-snug">
                      {talk.title}
                    </h3>
                    <p className="text-[11px] text-zinc-500 dark:text-zinc-400 truncate mt-0.5">
                      {talk.speaker}
                    </p>
                  </div>
                  <div className="flex items-center justify-between pt-1 border-t border-zinc-100 dark:border-zinc-800">
                    <span className="text-[10px] font-semibold text-zinc-500 truncate">
                      {talk.categoryLabel}
                    </span>
                    <button
                      type="button"
                      onClick={(e) => {
                        e.stopPropagation()
                        setVideoToShare(talk)
                        setIsShareModalOpen(true)
                      }}
                      className="inline-flex items-center gap-1 text-[10.5px] font-semibold text-[#0A66C2] hover:underline cursor-pointer shrink-0"
                    >
                      <Share2 className="h-3 w-3" />
                      <span>Share</span>
                    </button>
                  </div>
                </div>
              </div>
            )
          })}
          {mixedWheelTalks.length > visibleWheelCardsLimit && (
            <button
              type="button"
              onClick={() => setVisibleWheelCardsLimit((prev) => prev + 24)}
              className="h-[15.5rem] w-[12rem] shrink-0 snap-center rounded-xl border border-dashed border-zinc-300 dark:border-zinc-700 bg-zinc-50 hover:bg-zinc-100 dark:bg-zinc-800/70 dark:hover:bg-zinc-800 p-4 flex flex-col items-center justify-center gap-2 text-center transition-all cursor-pointer"
            >
              <span className="h-9 w-9 rounded-full bg-zinc-200 dark:bg-zinc-700 text-zinc-800 dark:text-zinc-100 flex items-center justify-center font-bold text-lg">
                +
              </span>
              <span className="text-xs font-bold text-zinc-900 dark:text-zinc-100">
                Load More Mixed
              </span>
              <span className="text-[11px] text-zinc-500 dark:text-zinc-400">
                {mixedWheelTalks.length - visibleWheelCardsLimit} more in mix
              </span>
            </button>
          )}
          </>
        )}
      </div>

      {/* Bottom Footer Callout */}
      <div className="mt-3 pt-3 border-t border-zinc-100 dark:border-zinc-800 flex flex-col sm:flex-row sm:items-center justify-between gap-2 text-xs text-zinc-500 dark:text-zinc-400">
        <p className="text-[11px] flex items-center gap-1.5">
          <span>🎓</span>
          <span>
            {allTalks.length} verified videos across 20 professional enclaves — click any card to watch inline.
          </span>
        </p>
        <button
          type="button"
          onClick={() => setIsSubmitModalOpen(true)}
          className="text-[11px] font-semibold text-[#8D4E28] dark:text-amber-400 hover:underline flex items-center gap-1 self-start sm:self-auto cursor-pointer shrink-0"
        >
          <span>Submit a trade video →</span>
        </button>
      </div>

      {/* ────────────────────────────────────────────────────────── */}
      {/* 1. VIDEO MODAL PLAYER DIALOG                                */}
      {/* ────────────────────────────────────────────────────────── */}
      <Dialog open={!!activeVideo} onOpenChange={(open) => {
        if (!open) {
          setActiveVideo(null)
          if (typeof window !== "undefined" && (window.location.search.includes("video=") || window.location.search.includes("plate="))) {
            const p = new URLSearchParams(window.location.search)
            p.delete("video")
            p.delete("plate")
            const s = p.toString()
            window.history.replaceState({}, "", window.location.pathname + (s ? `?${s}` : "") + window.location.hash)
          }
        }
      }}>
        <DialogContent
          className="max-w-3xl max-h-[92vh] flex flex-col p-0 border rounded-2xl sm:rounded-3xl overflow-hidden shadow-2xl"
          style={{ backgroundColor: '#FFFFFF', color: '#0F172A', borderColor: '#CBD5E1' }}
        >
          {activeVideo && (
            <div className="flex flex-col max-h-[92vh] overflow-hidden">
              {/* Header: Top Title Row + Post to ConnectLn Feed + Close X */}
              <div
                className="shrink-0 p-3 sm:p-3.5 border-b"
                style={{ backgroundColor: '#F8FAFC', borderColor: '#E2E8F0' }}
              >
                <div className="flex items-center justify-between gap-2.5 pr-6 flex-wrap">
                  <div className="flex items-center gap-2.5 min-w-0 flex-1">
                    <img
                      src={userProfilePic}
                      alt={user?.name || "Kwesi Asiedu"}
                      onError={(e) => {
                        e.currentTarget.src = "/brand/kwesi-avatar.png"
                      }}
                      className="h-9 w-9 sm:h-10 sm:w-10 rounded-full object-cover ring-2 ring-[#0066FF] shrink-0"
                    />
                    <span
                      className="font-mono text-xs font-extrabold px-2 py-0.5 rounded-md border shrink-0 shadow-2xs"
                      style={{ backgroundColor: '#0F172A', color: '#FBBF24', borderColor: '#F59E0B' }}
                    >
                      {activeVideo.serialPlate}
                    </span>
                    <div className="min-w-0 flex-1">
                      <h2
                        className="font-extrabold text-xs sm:text-sm leading-snug break-words"
                        style={{ color: '#0F172A' }}
                      >
                        {activeVideo.title}
                      </h2>
                      <p className="text-[11px] font-medium leading-snug break-words" style={{ color: '#475569' }}>
                        {activeVideo.speaker} · {activeVideo.speakerTitle}
                      </p>
                    </div>
                  </div>

                  <div className="flex items-center gap-2 shrink-0">
                    {onShareVideoToFeed && (
                      <button
                        type="button"
                        onClick={() => {
                          onShareVideoToFeed(activeVideo)
                          setShareFeedback("✓ Posted to your ConnectLn Feed with your Profile Picture + ConnectLn Card!")
                          setTimeout(() => setShareFeedback(null), 3500)
                          setActiveVideo(null)
                        }}
                        style={{ backgroundColor: '#0066FF', color: '#FFFFFF' }}
                        className="flex items-center gap-1.5 px-3 py-1.5 rounded-full text-xs font-bold shadow-sm transition-all cursor-pointer hover:opacity-95"
                        title="Share video to ConnectLn Feed with your profile picture banner"
                      >
                        <Send className="h-3 w-3" />
                        <span>Post to ConnectLn Feed</span>
                      </button>
                    )}
                  </div>
                </div>
              </div>

              {/* Scrollable Modal Body */}
              <div
                ref={modalScrollRef}
                className="flex-1 overflow-y-auto"
                style={{ backgroundColor: '#FFFFFF', color: '#0F172A' }}
              >
                {/* Balanced YouTube Video Player */}
                <div ref={modalPlayerRef} className="relative h-[220px] sm:h-[260px] w-full bg-black">
                  {activeVideo.searchUrl ? (
                    <div className="h-full w-full flex flex-col items-center justify-center gap-3 p-4 text-center bg-linear-to-br from-[#1C1916] to-[#3a1f19]">
                      <p className="text-sm font-bold text-[#EFE8DC]">Staging a verified ConnectLn video inside this portal</p>
                      <p className="text-xs text-[#EFE8DC]/70 max-w-xs">Watch verified career masterclasses directly inside ConnectLn without leaving the platform.</p>
                      <button
                        type="button"
                        onClick={() => {
                          const fallbackTalk =
                            filteredTalks.find((t) => !t.searchUrl && Boolean(t.youtubeId)) ||
                            allTalks.find((t) => !t.searchUrl && Boolean(t.youtubeId)) ||
                            EDUCATIONAL_WHEEL_TALKS[0]
                          if (!fallbackTalk) return
                          setActiveVideo(null)
                          stageConnectLnVideo(
                            {
                              youtubeId: fallbackTalk.youtubeId,
                              sourceProvider: "youtube",
                              title: fallbackTalk.title,
                              speaker: fallbackTalk.speaker,
                              speakerRole: fallbackTalk.speakerTitle,
                              serialPlate: fallbackTalk.serialPlate,
                              durationLabel: fallbackTalk.duration,
                              description: fallbackTalk.summary,
                              takeaways: fallbackTalk.takeaways,
                              thumbnailUrl: fallbackTalk.thumbnailUrl,
                              categoryLabel: fallbackTalk.categoryLabel,
                              enclaveId: fallbackTalk.enclaveId,
                            },
                            { openMoreVideos: true }
                          )
                        }}
                        className="rounded-full bg-[#A64532] hover:bg-[#8c3a2a] text-white px-4 py-2 text-xs font-bold cursor-pointer"
                      >
                        ▶ Watch Video Inside ConnectLn
                      </button>
                    </div>
                  ) : (
                    <ConnectLnStudioPlayer
                      youtubeId={activeVideo.youtubeId}
                      title={activeVideo.title}

                      serialPlate={activeVideo.serialPlate}
                      speaker={activeVideo.speaker}
                      durationLabel={activeVideo.duration}
                      playerId={wheelModalPlayerIdRef.current}
                      className="h-full w-full"
                    />






                  )}
                </div>

                {/* Immediate Action Bar Right Below Video Player (Always Visible Without Scrolling) */}
                <div
                  className="px-4 py-2.5 border-b flex flex-wrap items-center justify-between gap-2"
                  style={{ backgroundColor: '#F8FAFC', borderColor: '#E2E8F0' }}
                >
                  <div className="flex items-center gap-1.5 flex-wrap">
                    {activeVideo.tags.slice(0, 3).map(tag => (
                      <span
                        key={tag}
                        style={{ backgroundColor: '#DBEAFE', color: '#1E3A8A', border: '1px solid #93C5FD' }}
                        className="text-[11px] font-mono font-bold px-2.5 py-0.5 rounded-full"
                      >
                        {tag}
                      </span>
                    ))}
                  </div>

                  <div className="flex items-center gap-2 shrink-0 ml-auto">
                    <button
                      type="button"
                      onClick={() => handleCopyLink(activeVideo)}
                      style={{ backgroundColor: '#1E293B', color: '#FFFFFF' }}
                      className="px-3 py-1.5 rounded-xl text-xs font-bold flex items-center gap-1.5 hover:opacity-90 transition-opacity cursor-pointer shadow-2xs"
                    >
                      {copyFeedback ? <Check className="h-3.5 w-3.5 text-emerald-400" /> : <Copy className="h-3.5 w-3.5" />}
                      <span style={{ color: '#FFFFFF' }}>{copyFeedback ? "Copied!" : "Copy Link"}</span>
                    </button>

                    <button
                      type="button"
                      onClick={handlePlayNext}
                      style={{ backgroundColor: '#0066FF', color: '#FFFFFF' }}
                      className="px-4 py-1.5 rounded-xl text-xs font-extrabold flex items-center gap-1.5 hover:opacity-90 transition-opacity cursor-pointer shadow-sm"
                    >
                      <span style={{ color: '#FFFFFF' }}>Next Talk in Wheel</span>
                      <ChevronRight className="h-4 w-4" />
                    </button>
                  </div>
                </div>

                {/* Video Notes, Signature Profile Picture + ConnectLn Card, Takeaways & Single Bottom Share Bar */}
                <div
                  className="p-3.5 sm:p-5 space-y-4"
                  style={{ backgroundColor: '#FFFFFF', color: '#0F172A' }}
                >
                  {/* Signature Profile Picture + ConnectLn Video Share Card (Middle duplicate share bar hidden) */}
                  {!activeVideo.searchUrl && (
                  <VideoShareBanner
                    compact
                    hideShareBar
                    avatarUrl={userProfilePic}
                    authorName={user?.name || "Kwesi Asiedu"}
                    authorHeadline={user?.headline || activeVideo.speakerTitle}
                    brandName="ConnectLn"
                    videoTitle={activeVideo.title}
                    videoSubtitle={`${activeVideo.speaker} · ${activeVideo.categoryLabel}`}
                    youtubeId={activeVideo.youtubeId}
                    thumbnailUrl={activeVideo.thumbnailUrl}
                    videoUrl={`https://www.youtube.com/watch?v=${activeVideo.youtubeId}`}
                    onPlayClick={() => modalPlayerRef.current?.scrollIntoView({ behavior: "smooth", block: "start" })}
                    duration={activeVideo.duration}
                    serialPlate={activeVideo.serialPlate}
                    takeaways={activeVideo.takeaways}
                  />
                  )}

                <div>
                  <h3
                    className="text-xs font-mono font-extrabold uppercase tracking-wider"
                    style={{ color: '#0066FF' }}
                  >
                    Executive Briefing Summary
                  </h3>
                  <p className="text-xs sm:text-sm font-medium leading-relaxed mt-1" style={{ color: '#1E293B' }}>
                    {activeVideo.summary}
                  </p>
                </div>

                {/* Key Takeaways */}
                <div
                  className="rounded-2xl p-3.5 sm:p-4 border space-y-2"
                  style={{ backgroundColor: '#F8FAFC', borderColor: '#CBD5E1' }}
                >
                  <h4 className="text-xs font-extrabold flex items-center gap-1.5" style={{ color: '#0F172A' }}>
                    <CheckCircle2 className="h-4 w-4 text-emerald-600" />
                    <span>Masterclass Key Takeaways</span>
                  </h4>
                  <ul className="space-y-1.5 text-xs font-medium" style={{ color: '#1E293B' }}>
                    {activeVideo.takeaways.map((takeaway, i) => (
                      <li key={i} className="flex items-start gap-2">
                        <span className="font-extrabold shrink-0 mt-0.5" style={{ color: '#0066FF' }}>•</span>
                        <span>{takeaway}</span>
                      </li>
                    ))}
                  </ul>
                </div>

                {/* BOTTOM SECTION: High-Contrast Hashtags + Single Clean Multi-Platform Sharing Bar + Action Buttons */}
                <div
                  className="pt-3 border-t space-y-3"
                  style={{ borderColor: '#CBD5E1' }}
                >
                  {/* 1. High-Contrast Hashtags Row + Action Buttons (Copy Link, YouTube, Next Talk) */}
                  <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3">
                    <div className="flex items-center gap-1.5 flex-wrap">
                      {activeVideo.tags.map(tag => (
                        <span
                          key={tag}
                          style={{ backgroundColor: '#DBEAFE', color: '#1E3A8A', border: '1px solid #93C5FD' }}
                          className="text-[11px] font-mono font-bold px-2.5 py-1 rounded-full shadow-2xs"
                        >
                          {tag}
                        </span>
                      ))}
                    </div>

                    <div className="flex items-center gap-2 shrink-0 flex-wrap">
                      <button
                        type="button"
                        onClick={() => handleCopyLink(activeVideo)}
                        style={{ backgroundColor: '#1E293B', color: '#FFFFFF', border: '1px solid #0F172A' }}
                        className="px-3.5 py-2 rounded-xl text-xs font-bold flex items-center gap-1.5 hover:opacity-90 transition-opacity cursor-pointer shadow-xs"
                      >
                        {copyFeedback ? <Check className="h-3.5 w-3.5 text-emerald-400" /> : <Copy className="h-3.5 w-3.5" />}
                        <span style={{ color: '#FFFFFF' }}>{copyFeedback ? "Copied!" : "Copy Link"}</span>
                      </button>
                      <button
                        type="button"
                        onClick={handlePlayNext}
                        style={{ backgroundColor: '#0066FF', color: '#FFFFFF' }}
                        className="px-4 py-2 rounded-xl text-xs font-extrabold flex items-center gap-1.5 hover:opacity-90 transition-opacity cursor-pointer shadow-sm"
                      >
                        <span style={{ color: '#FFFFFF' }}>Next Talk in Wheel</span>
                        <ChevronRight className="h-4 w-4" />
                      </button>
                    </div>
                  </div>

                  {/* 2. Single Dedicated Bottom Multi-Platform Sharing Strip (WhatsApp, LinkedIn, X, Facebook, Instagram, Email) */}
                  <div
                    className="p-3 rounded-2xl border flex flex-wrap items-center justify-between gap-2"
                    style={{ backgroundColor: '#F1F5F9', borderColor: '#CBD5E1' }}
                  >
                    <span className="text-xs font-extrabold flex items-center gap-1.5" style={{ color: '#0F172A' }}>
                      <Share2 className="h-3.5 w-3.5" style={{ color: '#0066FF' }} />
                      <span>Share to Other Platforms:</span>
                    </span>

                    <div className="flex items-center gap-1.5 flex-wrap">
                      {/* WhatsApp */}
                      <button
                        type="button"
                        onClick={() => handleShareToWhatsApp(activeVideo)}
                        style={{ backgroundColor: '#25D366', color: '#FFFFFF' }}
                        className="px-3 py-1.5 rounded-xl text-xs font-bold flex items-center gap-1.5 shadow-xs hover:opacity-90 transition-opacity cursor-pointer"
                      >
                        <svg className="w-3.5 h-3.5 fill-current shrink-0" viewBox="0 0 24 24">
                          <path d="M12.031 6.172c-3.181 0-5.767 2.586-5.768 5.766-.001 1.298.38 2.27 1.019 3.287l-.582 2.128 2.182-.573c.978.58 1.911.928 3.145.929 3.178 0 5.767-2.587 5.768-5.766.001-3.187-2.575-5.77-5.764-5.771zm3.392 8.244c-.144.405-.837.774-1.17.824-.299.045-.677.063-1.092-.069-.252-.08-.575-.187-.988-.365-1.739-.751-2.874-2.502-2.961-2.617-.087-.116-.708-.94-.708-1.793s.448-1.273.607-1.446c.159-.173.346-.217.462-.217l.332.006c.106.005.249-.04.39.298.144.347.491 1.2.534 1.287.043.087.072.188.014.303-.058.116-.087.188-.173.289l-.26.303c-.087.087-.177.181-.076.354.101.173.449.741.964 1.201.662.591 1.221.774 1.394.86.173.086.275.072.376-.043.101-.116.433-.506.549-.68.116-.173.231-.145.39-.087s1.011.477 1.184.564.289.13.332.202c.043.072.043.419-.101.824z" />
                          <path d="M12 2C6.477 2 2 6.477 2 12c0 1.89.525 3.66 1.438 5.168L2.348 21.652l4.636-1.04A9.957 9.957 0 0012 22c5.523 0 10-4.477 10-10S17.523 2 12 2zm0 18.25c-1.63 0-3.14-.492-4.404-1.336l-.315-.21-2.753.618.63-2.683-.231-.328A8.212 8.212 0 013.75 12c0-4.549 3.701-8.25 8.25-8.25s8.25 3.701 8.25 8.25-3.701 8.25-8.25 8.25z" />
                        </svg>
                        <span style={{ color: '#FFFFFF' }}>WhatsApp</span>
                      </button>

                      {/* LinkedIn */}
                      <button
                        type="button"
                        onClick={() => handleShareToLinkedIn(activeVideo)}
                        style={{ backgroundColor: '#0A66C2', color: '#FFFFFF' }}
                        className="px-3 py-1.5 rounded-xl text-xs font-bold flex items-center gap-1.5 shadow-xs hover:opacity-90 transition-opacity cursor-pointer"
                      >
                        <span style={{ color: '#FFFFFF' }}>LinkedIn</span>
                      </button>

                      {/* X (Twitter) */}
                      <button
                        type="button"
                        onClick={() => handleShareToTwitter(activeVideo)}
                        style={{ backgroundColor: '#0F172A', color: '#FFFFFF' }}
                        className="px-3 py-1.5 rounded-xl text-xs font-bold flex items-center gap-1.5 shadow-xs hover:opacity-90 transition-opacity cursor-pointer"
                      >
                        <span style={{ color: '#FFFFFF' }}>X (Twitter)</span>
                      </button>

                      {/* Facebook */}
                      <button
                        type="button"
                        onClick={() => handleShareToFacebook(activeVideo)}
                        style={{ backgroundColor: '#1877F2', color: '#FFFFFF' }}
                        className="px-3 py-1.5 rounded-xl text-xs font-bold flex items-center gap-1.5 shadow-xs hover:opacity-90 transition-opacity cursor-pointer"
                      >
                        <span style={{ color: '#FFFFFF' }}>Facebook</span>
                      </button>

                      {/* Instagram */}
                      <button
                        type="button"
                        onClick={() => handleShareToInstagram(activeVideo)}
                        style={{ backgroundColor: '#E1306C', color: '#FFFFFF' }}
                        className="px-3 py-1.5 rounded-xl text-xs font-bold flex items-center gap-1.5 shadow-xs hover:opacity-90 transition-opacity cursor-pointer"
                      >
                        <span style={{ color: '#FFFFFF' }}>Instagram</span>
                      </button>

                      {/* Email */}
                      <button
                        type="button"
                        onClick={() => handleShareToEmail(activeVideo)}
                        style={{ backgroundColor: '#4F46E5', color: '#FFFFFF' }}
                        className="px-3 py-1.5 rounded-xl text-xs font-bold flex items-center gap-1.5 shadow-xs hover:opacity-90 transition-opacity cursor-pointer"
                      >
                        <Mail className="h-3.5 w-3.5" />
                        <span style={{ color: '#FFFFFF' }}>Email</span>
                      </button>
                    </div>
                  </div>
                </div>
              </div>
              </div>
            </div>
          )}
        </DialogContent>
      </Dialog>

      {/* ────────────────────────────────────────────────────────── */}
      {/* 2. MULTI-SOCIAL SHARE MODAL (WHATSAPP, LINKEDIN, FB, X...) */}
      {/* ────────────────────────────────────────────────────────── */}
      <Dialog open={isShareModalOpen} onOpenChange={setIsShareModalOpen}>
        <DialogContent
          className="max-w-2xl max-h-[92vh] flex flex-col p-0 border rounded-3xl overflow-hidden shadow-2xl"
          style={{ backgroundColor: '#FFFFFF', color: '#0F172A', borderColor: '#CBD5E1' }}
        >
          <DialogHeader
            className="shrink-0 p-4 sm:p-5 border-b"
            style={{ backgroundColor: '#F8FAFC', borderColor: '#E2E8F0' }}
          >
            <div className="flex items-center gap-2.5">
              <span
                className="p-2 rounded-xl border text-sm"
                style={{ backgroundColor: '#EFF6FF', borderColor: '#BFDBFE' }}
              >
                📢
              </span>
              <div>
                <DialogTitle className="text-base font-extrabold flex items-center gap-2" style={{ color: '#0F172A' }}>
                  <span>Share Masterclass Video with Your ConnectLn Profile Card</span>
                </DialogTitle>
                <DialogDescription className="text-xs font-medium mt-0.5" style={{ color: '#475569' }}>
                  Your shared video automatically inserts your circular profile picture into the official ConnectLn logo card.
                </DialogDescription>
              </div>
            </div>
          </DialogHeader>

          {videoToShare && (
            <div className="p-5 space-y-4 max-h-[80vh] overflow-y-auto" style={{ backgroundColor: '#FFFFFF' }}>
              {/* Signature Profile Picture + ConnectLn Video Share Banner Preview */}
              <VideoShareBanner
                compact
                hideShareBar
                avatarUrl={userProfilePic}
                authorName={user?.name || "Kwesi Asiedu"}
                authorHeadline={user?.headline || videoToShare.speakerTitle}
                brandName="ConnectLn"
                videoTitle={videoToShare.title}
                videoSubtitle={`${videoToShare.speaker} · ${videoToShare.categoryLabel}`}
                youtubeId={videoToShare.youtubeId}
                thumbnailUrl={videoToShare.thumbnailUrl}
                videoUrl={`https://www.youtube.com/watch?v=${videoToShare.youtubeId}`}
                duration={videoToShare.duration}
                serialPlate={videoToShare.serialPlate}
                takeaways={videoToShare.takeaways}
              />

              {/* Primary 1-Click Share to ConnectIn Feed Button */}
              {onShareVideoToFeed && (
                <button
                  type="button"
                  onClick={() => {
                    onShareVideoToFeed(videoToShare)
                    setShareFeedback("✓ Shared to your ConnectLn Feed with your Profile Picture + Video Banner!")
                    setTimeout(() => {
                      setShareFeedback(null)
                      setIsShareModalOpen(false)
                    }, 1800)
                  }}
                  style={{ backgroundColor: '#0066FF', color: '#FFFFFF' }}
                  className="w-full py-3 px-4 rounded-2xl hover:opacity-95 font-extrabold text-xs sm:text-sm flex items-center justify-center gap-2 shadow-lg transition-opacity cursor-pointer"
                >
                  <Send className="h-4 w-4" />
                  <span style={{ color: '#FFFFFF' }}>Post Video Card to My ConnectLn Feed Now</span>
                </button>
              )}

              {/* Feedback Alert Toast */}
              {shareFeedback && (
                <div
                  className="p-3 rounded-xl border text-xs font-bold flex items-center gap-2 animate-in fade-in"
                  style={{ backgroundColor: '#ECFDF5', borderColor: '#6EE7B7', color: '#065F46' }}
                >
                  <Check className="h-4 w-4 text-emerald-600 shrink-0" />
                  <span>{shareFeedback}</span>
                </div>
              )}

              {/* 6 Social Channels Grid with High-Contrast Explicit Colors */}
              <div className="grid grid-cols-2 sm:grid-cols-3 gap-2.5">
                {/* 1. WhatsApp */}
                <button
                  type="button"
                  onClick={() => handleShareToWhatsApp(videoToShare)}
                  style={{ backgroundColor: '#25D366', color: '#FFFFFF' }}
                  className="p-3 rounded-xl flex items-center gap-2.5 transition-transform hover:scale-[1.02] cursor-pointer shadow-sm text-left"
                >
                  <div className="h-8 w-8 rounded-full bg-white/20 text-white flex items-center justify-center shrink-0">
                    <svg className="w-4 h-4 fill-current" viewBox="0 0 24 24">
                      <path d="M12.031 6.172c-3.181 0-5.767 2.586-5.768 5.766-.001 1.298.38 2.27 1.019 3.287l-.582 2.128 2.182-.573c.978.58 1.911.928 3.145.929 3.178 0 5.767-2.587 5.768-5.766.001-3.187-2.575-5.77-5.764-5.771zm3.392 8.244c-.144.405-.837.774-1.17.824-.299.045-.677.063-1.092-.069-.252-.08-.575-.187-.988-.365-1.739-.751-2.874-2.502-2.961-2.617-.087-.116-.708-.94-.708-1.793s.448-1.273.607-1.446c.159-.173.346-.217.462-.217l.332.006c.106.005.249-.04.39.298.144.347.491 1.2.534 1.287.043.087.072.188.014.303-.058.116-.087.188-.173.289l-.26.303c-.087.087-.177.181-.076.354.101.173.449.741.964 1.201.662.591 1.221.774 1.394.86.173.086.275.072.376-.043.101-.116.433-.506.549-.68.116-.173.231-.145.39-.087s1.011.477 1.184.564.289.13.332.202c.043.072.043.419-.101.824z" />
                      <path d="M12 2C6.477 2 2 6.477 2 12c0 1.89.525 3.66 1.438 5.168L2.348 21.652l4.636-1.04A9.957 9.957 0 0012 22c5.523 0 10-4.477 10-10S17.523 2 12 2zm0 18.25c-1.63 0-3.14-.492-4.404-1.336l-.315-.21-2.753.618.63-2.683-.231-.328A8.212 8.212 0 013.75 12c0-4.549 3.701-8.25 8.25-8.25s8.25 3.701 8.25 8.25-3.701 8.25-8.25 8.25z" />
                    </svg>
                  </div>
                  <div className="min-w-0">
                    <p className="text-xs font-extrabold" style={{ color: '#FFFFFF' }}>WhatsApp</p>
                    <p className="text-[10px] font-medium" style={{ color: '#ECFDF5' }}>Share to crew / chat</p>
                  </div>
                </button>

                {/* 2. LinkedIn */}
                <button
                  type="button"
                  onClick={() => handleShareToLinkedIn(videoToShare)}
                  style={{ backgroundColor: '#0A66C2', color: '#FFFFFF' }}
                  className="p-3 rounded-xl flex items-center gap-2.5 transition-transform hover:scale-[1.02] cursor-pointer shadow-sm text-left"
                >
                  <div className="h-8 w-8 rounded-full bg-white/20 text-white flex items-center justify-center shrink-0">
                    <svg className="w-4 h-4 fill-current" viewBox="0 0 24 24">
                      <path d="M19 3a2 2 0 0 1 2 2v14a2 2 0 0 1-2 2H5a2 2 0 0 1-2-2V5a2 2 0 0 1 2-2h14m-.5 15.5v-5.3a3.26 3.26 0 0 0-3.26-3.26c-.85 0-1.84.52-2.28 1.3v-1.11h-2.79v8.37h2.79v-4.93c0-.77.62-1.4 1.39-1.4a1.4 1.4 0 0 1 1.4 1.4v4.93h2.75M6.46 8.76a1.64 1.64 0 1 0 0-3.28 1.64 1.64 0 0 0 0 3.28m1.39 9.74v-8.37H5.07v8.37h2.78z" />
                    </svg>
                  </div>
                  <div className="min-w-0">
                    <p className="text-xs font-extrabold" style={{ color: '#FFFFFF' }}>LinkedIn</p>
                    <p className="text-[10px] font-medium" style={{ color: '#E0F2FE' }}>Post to network</p>
                  </div>
                </button>

                {/* 3. X (Twitter) */}
                <button
                  type="button"
                  onClick={() => handleShareToTwitter(videoToShare)}
                  style={{ backgroundColor: '#0F172A', color: '#FFFFFF' }}
                  className="p-3 rounded-xl flex items-center gap-2.5 transition-transform hover:scale-[1.02] cursor-pointer shadow-sm text-left"
                >
                  <div className="h-8 w-8 rounded-full bg-white/15 text-white flex items-center justify-center shrink-0">
                    <svg className="w-4 h-4 fill-current" viewBox="0 0 24 24">
                      <path d="M18.244 2.25h3.308l-7.227 8.26 8.502 11.24H16.17l-5.214-6.817L4.99 21.75H1.68l7.73-8.835L1.254 2.25H8.08l4.713 6.231zm-1.161 17.52h1.833L7.084 4.126H5.117z" />
                    </svg>
                  </div>
                  <div className="min-w-0">
                    <p className="text-xs font-extrabold" style={{ color: '#FFFFFF' }}>X (Twitter)</p>
                    <p className="text-[10px] font-medium" style={{ color: '#CBD5E1' }}>Tweet briefing</p>
                  </div>
                </button>

                {/* 4. Facebook */}
                <button
                  type="button"
                  onClick={() => handleShareToFacebook(videoToShare)}
                  style={{ backgroundColor: '#1877F2', color: '#FFFFFF' }}
                  className="p-3 rounded-xl flex items-center gap-2.5 transition-transform hover:scale-[1.02] cursor-pointer shadow-sm text-left"
                >
                  <div className="h-8 w-8 rounded-full bg-white/20 text-white flex items-center justify-center shrink-0">
                    <svg className="w-4 h-4 fill-current" viewBox="0 0 24 24">
                      <path d="M24 12.073c0-6.627-5.373-12-12-12s-12 5.373-12 12c0 5.99 4.388 10.954 10.125 11.854v-8.385H7.078v-3.47h3.047V9.43c0-3.007 1.792-4.669 4.533-4.669 1.312 0 2.686.235 2.686.235v2.953H15.83c-1.491 0-1.956.925-1.956 1.874v2.25h3.328l-.532 3.47h-2.796v8.385C19.612 23.027 24 18.062 24 12.073z" />
                    </svg>
                  </div>
                  <div className="min-w-0">
                    <p className="text-xs font-extrabold" style={{ color: '#FFFFFF' }}>Facebook</p>
                    <p className="text-[10px] font-medium" style={{ color: '#DBEAFE' }}>Share to timeline</p>
                  </div>
                </button>

                {/* 5. Instagram */}
                <button
                  type="button"
                  onClick={() => handleShareToInstagram(videoToShare)}
                  style={{ backgroundColor: '#E1306C', color: '#FFFFFF' }}
                  className="p-3 rounded-xl flex items-center gap-2.5 transition-transform hover:scale-[1.02] cursor-pointer shadow-sm text-left"
                >
                  <div className="h-8 w-8 rounded-full bg-white/20 text-white flex items-center justify-center shrink-0">
                    <svg className="w-4 h-4 fill-current" viewBox="0 0 24 24">
                      <path d="M12 2.163c3.204 0 3.584.012 4.85.07 3.252.148 4.771 1.691 4.919 4.919.058 1.265.069 1.645.069 4.849 0 3.205-.012 3.584-.069 4.849-.149 3.225-1.664 4.771-4.919 4.919-1.266.058-1.644.07-4.85.07-3.204 0-3.584-.012-4.849-.07-3.26-.149-4.771-1.699-4.919-4.92-.058-1.265-.07-1.644-.07-4.849 0-3.204.013-3.583.07-4.849.149-3.227 1.664-4.771 4.919-4.919 1.266-.057 1.645-.069 4.849-.069zm0-2.163c-3.259 0-3.667.014-4.947.072-4.358.2-6.78 2.618-6.98 6.98-.059 1.281-.073 1.689-.073 4.948 0 3.259.014 3.668.072 4.948.2 4.358 2.618 6.78 6.98 6.98 1.281.058 1.689.072 4.948.072 3.259 0 3.668-.014 4.948-.072 4.354-.2 6.782-2.618 6.979-6.98.059-1.28.073-1.689.073-4.948 0-3.259-.014-3.667-.072-4.947-.196-4.354-2.617-6.78-6.979-6.98-1.281-.059-1.69-.073-4.949-.073zm0 5.838c-3.403 0-6.162 2.759-6.162 6.162s2.759 6.163 6.162 6.163 6.162-2.759 6.162-6.163c0-3.403-2.759-6.162-6.162-6.162zm0 10.162c-2.209 0-4-1.79-4-4 0-2.209 1.791-4 4-4s4 1.791 4 4c0 2.21-1.791 4-4 4zm6.406-11.845c-.796 0-1.441.645-1.441 1.44s.645 1.44 1.441 1.44c.795 0 1.439-.645 1.439-1.44s-.644-1.44-1.439-1.44z" />
                    </svg>
                  </div>
                  <div className="min-w-0">
                    <p className="text-xs font-extrabold" style={{ color: '#FFFFFF' }}>Instagram</p>
                    <p className="text-[10px] font-medium" style={{ color: '#FCE7F3' }}>Copy caption &amp; open</p>
                  </div>
                </button>

                {/* 6. Email */}
                <button
                  type="button"
                  onClick={() => handleShareToEmail(videoToShare)}
                  style={{ backgroundColor: '#4F46E5', color: '#FFFFFF' }}
                  className="p-3 rounded-xl flex items-center gap-2.5 transition-transform hover:scale-[1.02] cursor-pointer shadow-sm text-left"
                >
                  <div className="h-8 w-8 rounded-full bg-white/20 text-white flex items-center justify-center shrink-0">
                    <Mail className="w-4 h-4" />
                  </div>
                  <div className="min-w-0">
                    <p className="text-xs font-extrabold" style={{ color: '#FFFFFF' }}>Email</p>
                    <p className="text-[10px] font-medium" style={{ color: '#E0E7FF' }}>Send notes &amp; link</p>
                  </div>
                </button>
              </div>

              {/* Direct Copy Video Share Card Link Bar */}
              <div className="pt-3 border-t space-y-1.5" style={{ borderColor: '#E2E8F0' }}>
                <label className="text-[11px] font-extrabold" style={{ color: '#0F172A' }}>
                  Direct Share Card Link (Includes Profile Picture + ConnectLn Logo Card Preview)
                </label>
                <div className="flex items-center gap-2">
                  <input
                    type="text"
                    readOnly
                    value={buildShareUrl(videoToShare)}
                    style={{ backgroundColor: '#F8FAFC', color: '#0F172A', borderColor: '#CBD5E1' }}
                    className="flex-1 rounded-xl border px-3 py-2 text-xs font-mono font-semibold focus:outline-none"
                  />
                  <button
                    type="button"
                    onClick={() => handleCopyLink(videoToShare)}
                    style={{ backgroundColor: '#0F172A', color: '#FFFFFF' }}
                    className="px-4 py-2 rounded-xl hover:opacity-90 font-bold text-xs flex items-center gap-1.5 cursor-pointer shrink-0 shadow-sm"
                  >
                    {copyFeedback ? <Check className="h-3.5 w-3.5 text-emerald-400" /> : <Copy className="h-3.5 w-3.5" />}
                    <span style={{ color: '#FFFFFF' }}>{copyFeedback ? "Copied" : "Copy"}</span>
                  </button>
                </div>
              </div>
            </div>
          )}
        </DialogContent>
      </Dialog>

      {/* ────────────────────────────────────────────────────────── */}
      {/* 3. SUBMIT / ADD VIDEO TO THE WHEEL MODAL                    */}
      {/* ────────────────────────────────────────────────────────── */}
      <Dialog open={isSubmitModalOpen} onOpenChange={setIsSubmitModalOpen}>
        <DialogContent
          className="max-w-xl p-0 border rounded-3xl overflow-hidden shadow-2xl"
          style={{ backgroundColor: '#FFFFFF', color: '#0F172A', borderColor: '#CBD5E1' }}
        >
          <DialogHeader
            className="p-5 border-b"
            style={{ backgroundColor: '#F8FAFC', borderColor: '#E2E8F0' }}
          >
            <div className="flex items-center gap-2.5">
              <span
                className="p-2 rounded-xl border text-sm"
                style={{ backgroundColor: '#EFF6FF', borderColor: '#BFDBFE' }}
              >
                🎡
              </span>
              <div>
                <DialogTitle className="text-base font-extrabold flex items-center gap-2" style={{ color: '#0F172A' }}>
                  <span>Add Masterclass Video to The Wheel</span>
                  <span
                    className="text-[9px] font-mono font-bold px-2 py-0.5 rounded border"
                    style={{ backgroundColor: '#0F172A', color: '#FBBF24', borderColor: '#F59E0B' }}
                  >
                    All Disciplines
                  </span>
                </DialogTitle>
                <DialogDescription className="text-xs font-medium mt-0.5" style={{ color: '#475569' }}>
                  Paste any tutorial, trade seminar, code briefing, or guild lecture video link to make it part of The Wheel rotation.
                </DialogDescription>
              </div>
            </div>
          </DialogHeader>

          <form
            onSubmit={handleAddVideoSubmit}
            className="p-5 space-y-4 max-h-[75vh] overflow-y-auto"
            style={{ backgroundColor: '#FFFFFF', color: '#0F172A' }}
          >
            {submitSuccessMsg && (
              <div
                className="p-3 rounded-xl border text-xs font-bold flex items-center gap-2"
                style={{ backgroundColor: '#ECFDF5', borderColor: '#6EE7B7', color: '#065F46' }}
              >
                <Check className="h-4 w-4 text-emerald-600 shrink-0" />
                <span>{submitSuccessMsg}</span>
              </div>
            )}

            {submitError && (
              <div
                className="p-3 rounded-xl border text-xs font-bold flex items-center gap-2"
                style={{ backgroundColor: '#FEF2F2', borderColor: '#FCA5A5', color: '#991B1B' }}
              >
                <AlertCircle className="h-4 w-4 text-rose-600 shrink-0" />
                <span>{submitError}</span>
              </div>
            )}

            {/* Discipline / Enclave Target */}
            <div className="space-y-1">
              <label className="text-xs font-extrabold flex items-center justify-between" style={{ color: '#0F172A' }}>
                <span>1. Select Profession / Enclave Discipline</span>
                <span className="text-[10px] font-mono" style={{ color: '#475569' }}>15 Enclaves Available</span>
              </label>
              <select
                value={submitEnclaveId}
                onChange={(e) => setSubmitEnclaveId(e.target.value)}
                style={{ backgroundColor: '#F8FAFC', color: '#0F172A', borderColor: '#CBD5E1' }}
                className="w-full rounded-xl border px-3 py-2 text-xs font-semibold focus:outline-none focus:border-[#0066FF]"
              >
                {PROFESSION_ENCLAVES.map(enc => (
                  <option key={enc.id} value={enc.id}>
                    {enc.icon} {enc.name} ({enc.shortName})
                  </option>
                ))}
              </select>
            </div>

            {/* YouTube Link / Video ID */}
            <div className="space-y-1.5">
              <label className="text-xs font-extrabold flex items-center justify-between" style={{ color: '#0F172A' }}>
                <span>2. Video Stream URL or 11-Digit Video ID *</span>
                <span className="text-[10px]" style={{ color: '#475569' }}>Paste stream URL or video ID</span>
              </label>
              <input
                type="text"
                placeholder="Paste video stream URL or 11-character ID"
                value={submitUrl}
                onChange={(e) => setSubmitUrl(e.target.value)}
                required
                style={{ backgroundColor: '#F8FAFC', color: '#0F172A', borderColor: '#CBD5E1' }}
                className="w-full rounded-xl border px-3 py-2 text-xs font-mono font-semibold focus:outline-none focus:border-[#0066FF]"
              />

              {/* Instant Signature Profile Picture + ConnectLn Video Banner Live Preview */}
              {extractedVideoId && (
                <div className="pt-1 space-y-1.5">
                  <p className="text-[11px] font-extrabold flex items-center gap-1" style={{ color: '#059669' }}>
                    <CheckCircle2 className="h-3.5 w-3.5" />
                    <span>Valid Video Identified — Your Signature Profile + ConnectLn Video Share Card Preview:</span>
                  </p>
                  <VideoShareBanner
                    compact
                    avatarUrl={userProfilePic}
                    authorName={submitSpeaker.trim() || user?.name || "Kwesi Asiedu"}
                    authorHeadline={submitSpeakerTitle.trim() || user?.headline || "Verified Guild Master"}
                    brandName="ConnectLn"
                    videoTitle={submitTitle.trim() || "Masterclass Technical Briefing"}
                    videoSubtitle={submitSummary.trim() || "ConnectLn Original · ConnectLn Studio"}
                    youtubeId={extractedVideoId}
                    thumbnailUrl={`https://i.ytimg.com/vi/${extractedVideoId}/hqdefault.jpg`}
                    videoUrl={`https://www.youtube.com/watch?v=${extractedVideoId}`}
                    duration={submitDuration.trim() || "5:00"}
                    serialPlate="CLN-NEW"
                    takeaways={[takeaway1, takeaway2, takeaway3].filter(Boolean)}
                  />
                </div>
              )}
            </div>

            {/* Masterclass Title */}
            <div className="space-y-1">
              <label className="text-xs font-extrabold" style={{ color: '#0F172A' }}>
                3. Masterclass / Briefing Title *
              </label>
              <input
                type="text"
                placeholder="e.g. Field Pipe Radiography & Welding Inspection"
                value={submitTitle}
                onChange={(e) => setSubmitTitle(e.target.value)}
                required
                style={{ backgroundColor: '#F8FAFC', color: '#0F172A', borderColor: '#CBD5E1' }}
                className="w-full rounded-xl border px-3 py-2 text-xs font-semibold focus:outline-none focus:border-[#0066FF]"
              />
            </div>

            {/* Speaker & Guild / Organization */}
            <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
              <div className="space-y-1">
                <label className="text-xs font-extrabold" style={{ color: '#0F172A' }}>
                  4. Instructor / Speaker Name
                </label>
                <input
                  type="text"
                  placeholder="e.g. Elena Rostova or IBEW Master Trainer"
                  value={submitSpeaker}
                  onChange={(e) => setSubmitSpeaker(e.target.value)}
                  style={{ backgroundColor: '#F8FAFC', color: '#0F172A', borderColor: '#CBD5E1' }}
                  className="w-full rounded-xl border px-3 py-2 text-xs font-semibold focus:outline-none focus:border-[#0066FF]"
                />
              </div>

              <div className="space-y-1">
                <label className="text-xs font-extrabold" style={{ color: '#0F172A' }}>
                  Duration (approx)
                </label>
                <input
                  type="text"
                  placeholder="5:15"
                  value={submitDuration}
                  onChange={(e) => setSubmitDuration(e.target.value)}
                  style={{ backgroundColor: '#F8FAFC', color: '#0F172A', borderColor: '#CBD5E1' }}
                  className="w-full rounded-xl border px-3 py-2 text-xs font-mono font-semibold focus:outline-none focus:border-[#0066FF]"
                />
              </div>
            </div>

            {/* Brief Summary */}
            <div className="space-y-1">
              <label className="text-xs font-extrabold" style={{ color: '#0F172A' }}>
                5. Executive Briefing Summary
              </label>
              <textarea
                rows={2}
                placeholder="High-level overview of what the craftsman or practitioner will learn..."
                value={submitSummary}
                onChange={(e) => setSubmitSummary(e.target.value)}
                style={{ backgroundColor: '#F8FAFC', color: '#0F172A', borderColor: '#CBD5E1' }}
                className="w-full rounded-xl border px-3 py-2 text-xs font-medium focus:outline-none focus:border-[#0066FF] leading-relaxed resize-none"
              />
            </div>

            {/* 3 Key Takeaways */}
            <div className="space-y-1.5">
              <label className="text-xs font-extrabold flex items-center justify-between" style={{ color: '#0F172A' }}>
                <span>6. Key Takeaways (Bullet points)</span>
                <span className="text-[10px]" style={{ color: '#475569' }}>Core operational takeaways</span>
              </label>
              <input
                type="text"
                placeholder="• Takeaway 1 (e.g. Critical safety step or code requirement)"
                value={takeaway1}
                onChange={(e) => setTakeaway1(e.target.value)}
                style={{ backgroundColor: '#F8FAFC', color: '#0F172A', borderColor: '#CBD5E1' }}
                className="w-full rounded-lg border px-3 py-1.5 text-xs font-medium focus:outline-none focus:border-[#0066FF]"
              />
              <input
                type="text"
                placeholder="• Takeaway 2 (e.g. Equipment calibration or tool usage)"
                value={takeaway2}
                onChange={(e) => setTakeaway2(e.target.value)}
                style={{ backgroundColor: '#F8FAFC', color: '#0F172A', borderColor: '#CBD5E1' }}
                className="w-full rounded-lg border px-3 py-1.5 text-xs font-medium focus:outline-none focus:border-[#0066FF]"
              />
              <input
                type="text"
                placeholder="• Takeaway 3 (e.g. Best field practice or documentation checklist)"
                value={takeaway3}
                onChange={(e) => setTakeaway3(e.target.value)}
                style={{ backgroundColor: '#F8FAFC', color: '#0F172A', borderColor: '#CBD5E1' }}
                className="w-full rounded-lg border px-3 py-1.5 text-xs font-medium focus:outline-none focus:border-[#0066FF]"
              />
            </div>

            {/* Tags */}
            <div className="space-y-1">
              <label className="text-xs font-extrabold" style={{ color: '#0F172A' }}>
                7. Hashtags
              </label>
              <input
                type="text"
                placeholder="#TradeTech #Masterclass #SafetyStandards"
                value={submitTags}
                onChange={(e) => setSubmitTags(e.target.value)}
                style={{ backgroundColor: '#F8FAFC', color: '#0F172A', borderColor: '#CBD5E1' }}
                className="w-full rounded-xl border px-3 py-2 text-xs font-mono font-semibold focus:outline-none focus:border-[#0066FF]"
              />
            </div>

            {/* Submit & Cancel Buttons */}
            <div className="pt-3 flex items-center justify-end gap-2 border-t" style={{ borderColor: '#E2E8F0' }}>
              <button
                type="button"
                onClick={() => setIsSubmitModalOpen(false)}
                style={{ backgroundColor: '#F1F5F9', color: '#0F172A', border: '1px solid #CBD5E1' }}
                className="px-4 py-2 rounded-xl text-xs font-bold hover:opacity-90 transition-opacity cursor-pointer"
              >
                Cancel
              </button>
              <button
                type="submit"
                disabled={!extractedVideoId || !submitTitle.trim()}
                style={{ backgroundColor: '#0066FF', color: '#FFFFFF' }}
                className="px-5 py-2 rounded-xl hover:opacity-90 font-extrabold text-xs shadow-md transition-opacity flex items-center gap-1.5 cursor-pointer disabled:opacity-50 disabled:cursor-not-allowed"
              >
                <Plus className="h-3.5 w-3.5" />
                <span style={{ color: '#FFFFFF' }}>Add to The Wheel Rotation</span>
              </button>
            </div>
          </form>
        </DialogContent>
      </Dialog>
    </section>
  )
}
