"use client"

import React, { useState, useEffect, useRef } from "react"
import dynamic from "next/dynamic"
import { useRouter } from "next/navigation"
import { ConnectInLogo, ConnectLnSymbol } from "@/components/brand/ConnectInLogo"
import { ConnectLnNavbar } from "@/components/connectln/ConnectLnNavbar"
import { ConnectLn360LeftRail } from "@/components/connectln/ConnectLn360LeftRail"
import { MeetingReminders } from "@/components/connectln/MeetingReminders"
import { ConnectLnIncomingCallBanner } from "@/components/connectln/ConnectLnIncomingCallBanner"
const ConnectLnPhoneVerificationGate = dynamic(() => import("@/components/connectln/ConnectLnPhoneVerificationGate").then((m) => m.ConnectLnPhoneVerificationGate), { ssr: false })
import {
  ConnectLnWhatsAppCallModal,
  getMyLinkedConnectLnPhone,
} from "@/components/connectln/ConnectLnWhatsAppCallModal"
import { LeftSidebarProfile } from "@/components/connectln/LeftSidebarProfile"
import { PostCreator } from "@/components/connectln/PostCreator"
import { FeedPostCard } from "@/components/connectln/FeedPostCard"
import { LinkedInStoriesStrip } from "@/components/connectln/LinkedInStoriesStrip"
import { RightSidebarNews } from "@/components/connectln/RightSidebarNews"
import { FloatingMessagingDock, DirectMessageRecipient } from "@/components/connectln/FloatingMessagingDock"
import {
  CONNECTLN_OS_FILE_OPENED_EVENT,
  CONNECTLN_OS_SHEET_OPENED_EVENT,
  CONNECTLN_OS_SLIDE_OPENED_EVENT,
  initConnectLnFileHandler,
} from "@/lib/connectln-file-handler"

const tabLoadingFallback = (label: string) => () => (
  <div className="mx-auto max-w-7xl min-h-[75vh] rounded-2xl border border-zinc-200 dark:border-zinc-800 bg-white dark:bg-zinc-900 p-10 text-center text-sm font-bold text-zinc-500">
    Loading {label}...
  </div>
)

const ConnectLn360UniverseAppView = dynamic(() => import("@/components/connectln/ConnectLn360UniverseAppView").then((m) => m.ConnectLn360UniverseAppView), { ssr: false, loading: tabLoadingFallback("ConnectLn 360 Universe") })
const ConnectLnSovereignSuiteHub = dynamic(() => import("@/components/connectln/ConnectLnSovereignSuiteHub").then((m) => m.ConnectLnSovereignSuiteHub), { ssr: false })
const ConnectLnPortalRequestSection = dynamic(() => import("@/components/connectln/ConnectLnPortalRequestSection").then((m) => m.ConnectLnPortalRequestSection), { ssr: false })
const ConnectLnStagedVideoModal = dynamic(() => import("@/components/connectln/ConnectLnStagedVideoModal").then((m) => m.ConnectLnStagedVideoModal), { ssr: false })
const ConnectLnStudioSuiteView = dynamic(() => import("@/components/connectln/studio/ConnectLnStudioSuiteView").then((m) => m.ConnectLnStudioSuiteView), { ssr: false, loading: tabLoadingFallback("ConnectLn Docs, Sheets & Slides") })
const ConnectLnPdfStudioApp = dynamic(() => import("@/components/connectln/ConnectLnPdfStudioApp").then((m) => m.ConnectLnPdfStudioApp), { ssr: false, loading: tabLoadingFallback("ConnectLn PDF Studio") })
const ConnectLnPowerAppsHub = dynamic(() => import("@/components/connectln/ConnectLnPowerAppsHub").then((m) => m.ConnectLnPowerAppsHub), { ssr: false, loading: tabLoadingFallback("ConnectLn Power Apps") })
const ConnectLnMepSwarmStudio = dynamic(() => import("@/components/connectln/ConnectLnMepSwarmStudio").then((m) => m.ConnectLnMepSwarmStudio), { ssr: false, loading: tabLoadingFallback("ConnectLn 3D MEP Swarm Studio") })
const ConnectLnAnthemVideoShowcase = dynamic(() => import("@/components/connectln/ConnectLnAnthemVideoShowcase").then((m) => m.ConnectLnAnthemVideoShowcase), { ssr: false })
const ConnectLnCommercialFactory = dynamic(() => import("@/components/connectln/ConnectLnCommercialFactory").then((m) => m.ConnectLnCommercialFactory), { ssr: false, loading: tabLoadingFallback("ConnectLn InVideo Commercial Factory") })
const ConnectLnTopicsModal = dynamic(() => import("@/components/connectln/ConnectLnTopicsModal").then((m) => m.ConnectLnTopicsModal), { ssr: false })
const NoctisFrontiersChannelModal = dynamic(() => import("@/components/connectln/NoctisFrontiersChannelModal").then((m) => m.NoctisFrontiersChannelModal), { ssr: false })
const HomeVeteransActivityCard = dynamic(() => import("@/components/connectln/HomeVeteransActivityCard").then((m) => m.HomeVeteransActivityCard), { ssr: false })
const VibeLoopSponsoredCard = dynamic(() => import("@/components/connectln/VibeLoopSponsoredCard").then((m) => m.VibeLoopSponsoredCard), { ssr: false })
const LiveHarvestedMediaShowcase = dynamic(() => import("@/components/connectln/LiveHarvestedMediaShowcase").then((m) => m.LiveHarvestedMediaShowcase), { ssr: false })
const ConnectLnProfessionAnimatedVideo = dynamic(() => import("@/components/connectln/ConnectLnProfessionAnimatedVideo").then((m) => m.ConnectLnProfessionAnimatedVideo), { ssr: false })
import {
  applyProfessionRatioMix,
  DEFAULT_HOME_DISPLAY_CONFIG,
  HOME_DISPLAY_CONFIG_EVENT,
  isPostInUserProfessionArea,
  loadCachedHomeDisplayConfig,
  normalizeHomeDisplayConfig,
  saveCachedHomeDisplayConfig,
  type HomeDisplayConfig,
} from "@/lib/connectln-home-display-config"
import { VETERANS_HOME_FEED_POSTS } from "@/lib/connectln-veterans-home-feed"
import { CONNECTLN_EDITORIAL_HOME_POSTS } from "@/lib/connectln-editorial-feed"
import {
  CONNECTLN_ALL_ENCLAVES_ORIGINALS,
  buildProfessionTailoredOriginalPosts,
} from "@/lib/connectln-all-enclaves-originals"
import { buildRealHumanProfessionVideoPosts } from "@/lib/connectln-real-human-originals"
import { buildMultiProfessionPhotoFeedPosts } from "@/lib/connectln-profession-photos"
import { useShowFeedVideosPref } from "@/lib/connectln-settings"
import {
  CATEGORY_BY_ID,
  CURATED_ECOSYSTEM_CATEGORY_POSTS,
  loadPersonalizationPrefs,
  savePersonalizationPrefs,
  postMatchesTopicCategory,
  scorePostForPersonalization,
  type ConnectLnPersonalizationPrefs,
} from "@/lib/connectln-content-taxonomy"
import { CONTENT_ENGINE_FEED_STORAGE_KEY } from "@/components/connectln/AdminContentEngineTab"

const ProfileView = dynamic(() => import("@/components/connectln/ProfileView").then((m) => m.ProfileView), { ssr: false, loading: tabLoadingFallback("Profile Workspace") })
const NetworkView = dynamic(() => import("@/components/connectln/NetworkView").then((m) => m.NetworkView), { ssr: false, loading: tabLoadingFallback("My Network") })
const JobsView = dynamic(() => import("@/components/connectln/JobsView").then((m) => m.JobsView), { ssr: false, loading: tabLoadingFallback("Verified Jobs & Opportunities") })
const MessagingView = dynamic(() => import("@/components/connectln/MessagingView").then((m) => m.MessagingView), { ssr: false, loading: tabLoadingFallback("Direct Messaging") })
const NotificationsView = dynamic(() => import("@/components/connectln/NotificationsView").then((m) => m.NotificationsView), { ssr: false, loading: tabLoadingFallback("Live Alerts") })
const LearningView = dynamic(() => import("@/components/connectln/LearningView").then((m) => m.LearningView), { ssr: false, loading: tabLoadingFallback("ConnectLn Learning & Career Mastery Academy") })
const VibeUnifiedCommunicationsView = dynamic(() => import("@/components/connectln/VibeUnifiedCommunicationsView").then((m) => m.VibeUnifiedCommunicationsView), { ssr: false, loading: tabLoadingFallback("Noctis Unified Communications") })
const PulseRoomsView = dynamic(() => import("@/components/connectln/PulseRoomsView").then((m) => m.PulseRoomsView), { ssr: false, loading: tabLoadingFallback("Pulse Audio Rooms") })
const PeerReviewView = dynamic(() => import("@/components/connectln/PeerReviewView").then((m) => m.PeerReviewView), { ssr: false, loading: tabLoadingFallback("Peer Review Exchange") })
const CompensationCalculator = dynamic(() => import("@/components/connectln/CompensationCalculator").then((m) => m.CompensationCalculator), { ssr: false, loading: tabLoadingFallback("Compensation Intelligence") })
const ProductLaunchLeaderboard = dynamic(() => import("@/components/connectln/ProductLaunchLeaderboard").then((m) => m.ProductLaunchLeaderboard), { ssr: false, loading: tabLoadingFallback("Launchpad") })
const WatercoolerBlindView = dynamic(() => import("@/components/connectln/WatercoolerBlindView").then((m) => m.WatercoolerBlindView), { ssr: false, loading: tabLoadingFallback("Watercooler") })
const AdvisoryMarketplaceView = dynamic(() => import("@/components/connectln/AdvisoryMarketplaceView").then((m) => m.AdvisoryMarketplaceView), { ssr: false, loading: tabLoadingFallback("Advisory Marketplace") })
const StartupVentureView = dynamic(() => import("@/components/connectln/StartupVentureView").then((m) => m.StartupVentureView), { ssr: false, loading: tabLoadingFallback("Venture Hub") })
const CareerSuiteView = dynamic(() => import("@/components/connectln/CareerSuiteView").then((m) => m.CareerSuiteView), { ssr: false, loading: tabLoadingFallback("Resume Prep & CareerSuite") })
const MarketplaceView = dynamic(() => import("@/components/connectln/MarketplaceView").then((m) => m.MarketplaceView), { ssr: false, loading: tabLoadingFallback("Marketplace") })
const EcosystemView = dynamic(() => import("@/components/connectln/EcosystemView").then((m) => m.EcosystemView), { ssr: false, loading: tabLoadingFallback("Ecosystem") })
const CompanyPageView = dynamic(() => import("@/components/connectln/CompanyPageView").then((m) => m.CompanyPageView), { ssr: false, loading: tabLoadingFallback("Company Directory") })
const SellerCenterView = dynamic(() => import("@/components/connectln/SellerCenterView").then((m) => m.SellerCenterView), { ssr: false, loading: tabLoadingFallback("Seller Center") })
const TrustCenterView = dynamic(() => import("@/components/connectln/TrustCenterView").then((m) => m.TrustCenterView), { ssr: false, loading: tabLoadingFallback("Trust Center") })
const EventsView = dynamic(() => import("@/components/connectln/EventsView").then((m) => m.EventsView), { ssr: false, loading: tabLoadingFallback("Events & Live Demos") })
const ConnectInAIAssistant = dynamic(() => import("@/components/connectln/ConnectInAIAssistant").then((m) => m.ConnectInAIAssistant), { ssr: false })
const ProfessionalMissionsView = dynamic(() => import("@/components/connectln/ProfessionalMissionsView").then((m) => m.ProfessionalMissionsView), { ssr: false, loading: tabLoadingFallback("Career Missions") })
const ProcurementRFPView = dynamic(() => import("@/components/connectln/ProcurementRFPView").then((m) => m.ProcurementRFPView), { ssr: false, loading: tabLoadingFallback("Procurement & RFPs") })
const CollaborationIdeasView = dynamic(() => import("@/components/connectln/CollaborationIdeasView").then((m) => m.CollaborationIdeasView), { ssr: false, loading: tabLoadingFallback("Collaboration Hub") })
const MentorshipCreatorView = dynamic(() => import("@/components/connectln/MentorshipCreatorView").then((m) => m.MentorshipCreatorView), { ssr: false, loading: tabLoadingFallback("Mentorship") })
const LabsView = dynamic(() => import("@/components/connectln/LabsView").then((m) => m.LabsView), { ssr: false, loading: tabLoadingFallback("Labs") })
const UniversalSearchModal = dynamic(() => import("@/components/connectln/UniversalSearchModal").then((m) => m.UniversalSearchModal), { ssr: false })
const MediaView = dynamic(() => import("@/components/connectln/MediaView").then((m) => m.MediaView), { ssr: false, loading: tabLoadingFallback("Media Studio") })
const AIAgentsStorefrontView = dynamic(() => import("@/components/connectln/AIAgentsStorefrontView").then((m) => m.AIAgentsStorefrontView), { ssr: false, loading: tabLoadingFallback("AI Agents Storefront") })
const DeveloperCodeView = dynamic(() => import("@/components/connectln/DeveloperCodeView").then((m) => m.DeveloperCodeView), { ssr: false, loading: tabLoadingFallback("Developer Code") })
const WalletInvoicingView = dynamic(() => import("@/components/connectln/WalletInvoicingView").then((m) => m.WalletInvoicingView), { ssr: false, loading: tabLoadingFallback("Wallet & Escrow") })
const ProfessionalIDModal = dynamic(() => import("@/components/connectln/ProfessionalIDModal").then((m) => m.ProfessionalIDModal), { ssr: false })
const GatedGuildsView = dynamic(() => import("@/components/connectln/GatedGuildsView").then((m) => m.GatedGuildsView), { ssr: false, loading: tabLoadingFallback("Guilds & Enclaves") })
const BountiesHackathonsView = dynamic(() => import("@/components/connectln/BountiesHackathonsView").then((m) => m.BountiesHackathonsView), { ssr: false, loading: tabLoadingFallback("Bounties") })
const InboundBountiesModal = dynamic(() => import("@/components/connectln/InboundBountiesModal").then((m) => m.InboundBountiesModal), { ssr: false })
const AccountSecurityView = dynamic(() => import("@/components/connectln/AccountSecurityView").then((m) => m.AccountSecurityView), { ssr: false, loading: tabLoadingFallback("Account & Security") })
const ConnectLnPlansBillingView = dynamic(() => import("@/components/connectln/ConnectLnPlansBillingView").then((m) => m.ConnectLnPlansBillingView), { ssr: false, loading: tabLoadingFallback("Plans & Billing") })
const AdminIAMConsoleView = dynamic(() => import("@/components/connectln/AdminIAMConsoleView").then((m) => m.AdminIAMConsoleView), { ssr: false, loading: tabLoadingFallback("Admin & Media Console") })
const ConnectInAuthModal = dynamic(() => import("@/components/connectln/ConnectInAuthModal").then((m) => m.ConnectInAuthModal), { ssr: false })
const ConnectInAnalyticsModal = dynamic(() => import("@/components/connectln/ConnectInAnalyticsModal").then((m) => m.ConnectInAnalyticsModal), { ssr: false })
import { ConnectInVideoWheel } from "@/components/connectln/ConnectInVideoWheel"
const ConnectInVideoGuideModal = dynamic(() => import("@/components/connectln/ConnectInVideoGuideModal").then((m) => m.ConnectInVideoGuideModal), { ssr: false })
const VeteransAndFranchiseNetworksView = dynamic(() => import("@/components/connectln/VeteransAndFranchiseNetworksView").then((m) => m.VeteransAndFranchiseNetworksView), { ssr: false, loading: tabLoadingFallback("Veterans & Franchise Network") })
const WorkAndBusinessHubView = dynamic(() => import("@/components/connectln/WorkAndBusinessHubView").then((m) => m.WorkAndBusinessHubView), { ssr: false, loading: tabLoadingFallback("Work & Business Hub") })
import { WorkBusinessItemId } from "@/lib/work-business-data"
import {
  currentUser as initialCurrentUser,
  initialPosts,
  trendingNews,
  suggestedConnections,
  Post,
  ReactionType,
  SuggestedConnection,
  UserProfile,
  CourseItem
} from "@/lib/connectln-data"
import {
  loadStoredPosts,
  saveStoredPosts,
  loadStoredUser,
  getExplicitStoredUser,
  saveStoredUser,
  loadStoredConnections,
  saveStoredConnections,
  loadStoredSessionRoute,
  loadPersistentAvatar,
  resolveUserProfilePicture,
  trackUserActivity,
  loadStoredAdminUsers,
  loadStoredUserActivityLogs
} from "@/lib/connectin-storage"
import { isSuperAdminUser, createUniqueUserProfile, createFreshInvitedUserProfile, generatePersonalSignatureAvatar, isForeignPersonaAvatar } from "@/lib/connectin-profile"
import {
  compressAvatarForCallSignal,
  isPlaceholderCallAvatar,
  resolveAndCompressLocalCallerAvatar,
} from "@/lib/connectin-avatar-signal"
import {
  recordLiveProfileView,
  recordLiveContentReach,
  recordLiveDirectoryDiscovery
} from "@/lib/connectin-analytics"
import {
  loadUserFollowBundle,
  syncUserFollowBundleFromCloud,
  buildFollowedMemberPosts,
  normalizeFollowKey,
  UserFollowBundle
} from "@/lib/connectin-follow"
import {
  PROFESSION_ENCLAVES,
  ALL_PROFESSIONS,
  findEnclaveById,
  findProfessionById
} from "@/lib/connectin-professions"
import {
  HANDYMAN_250_FOLDERS,
  HANDYMAN_250_PROFESSIONS
} from "@/lib/connectin-handyman-250-professions"
import {
  getMatchedWheelVideoForUser,
  mapHandyman250IdToProfessionVideoKey,
  resolveProfessionForUser
} from "@/lib/connectin-videos"
import {
  buildProfessionTieredFeedPosts,
  buildInfiniteCategoryRotationQueue,
  buildInfiniteProfessionVideoBatch,
  InfiniteCategoryCandidate
} from "@/lib/connectin-profession-feed"
import { stopAllConnectLnMedia } from "@/components/connectln/ConnectLnStudioPlayer"
import { buildGeminiOriginalFeedPosts, resolveGeminiOriginalForMedia } from "@/lib/connectln-gemini-originals"
import {
  getOrCreateConnectLnSession,
  mintFreshConnectLnSession,
  clearConnectLnSession,
  shuffleArrayForSession,
  getRecentSessionOpeners,
  recordSessionOpener,
  prioritizeFreshSessionVideos,
} from "@/lib/connectln-session"
import {
  ensureActiveClientSession,
  issueFreshClientSession,
  clearActiveClientSession,
  loadRecentLeadVideoIds,
  type ConnectLnClientSession,
} from "@/lib/connectln-session-feed"
import { buildAllProfessionsRealVideoFeedPosts } from "@/lib/connectln-real-profession-feed"
import {
  GLOBAL_MAJOR_LANGUAGES,
  GLOBAL_VIDEO_SOURCE_META,
  buildFeedPostFromGlobalVideo,
  type GlobalProfessionVideo,
  type GlobalVideoSourceProvider,
} from "@/lib/connectln-global-video-types"
import { recordLocalBilateralDirectMessage } from "@/lib/direct-mailbox-sync"
import {
  loadStoredHarvestedItems,
  saveStoredHarvestedItems,
  HARVESTER_EVENT_NAME,
  HarvestedMediaItem
} from "@/lib/connectin-media-harvester"
import { SlidersHorizontal, Sparkles, Bell, CheckCircle2, ShieldCheck, Filter, Bookmark, Vote, BookOpen, ExternalLink, ChevronDown, ChevronUp, RefreshCw, Globe } from "lucide-react"
import { useLanguage } from "@/context/LanguageContext"
import {
  applyInteractionToPost,
  getCurrentUserReactionKey,
  mergeCloudPostsAndInteractions,
  type PostBaselineSnapshot,
} from "@/lib/connectln-post-sync"
import type { PersistedPostInteractionDoc } from "@/lib/connectln-mongodb"

const NEUTRAL_UNAUTHENTICATED_USER = {
  ...initialCurrentUser,
  id: "guest_unauthenticated",
  userId: undefined,
  email: undefined,
  phone: undefined,
  role: "member",
  roles: ["member"],
  profession: undefined,
  professionId: undefined,
  professionCategory: undefined,
  professionEnclave: undefined,
  name: "ConnectLn Member",
  headline: "Sign in to connect and collaborate",
  avatar: "",
  coverImage: "",
  location: "",
  connectionsCount: 0,
  followersCount: 0,
  profileViews: 0,
  postImpressions: 0,
  searchAppearances: 0,
  profileStrength: 0,
  about: "",
  openToWork: {
    isOpen: false,
    roles: [],
    jobTypes: [],
    locations: [],
  },
  featured: [],
  experience: [],
  education: [],
  certifications: [],
  skills: [],
  recommendations: [],
}

export default function ConnectLnPage() {
  const { t, language } = useLanguage()
  const [activeTab, setActiveTab] = useState<
    | 'home'
    | 'network'
    | 'jobs'
    | 'veterans'
    | 'franchises'
    | 'learning'
    | 'pulserooms'
    | 'peerreview'
    | 'compensation'
    | 'marketplace'
    | 'aiagents'
    | 'code'
    | 'wallet'
    | 'vibecomms'
    | 'guilds'
    | 'bounties'
    | 'accountsecurity'
    | 'adminiam'
    | 'media'
    | 'ecosystem'
    | 'company'
    | 'sellercenter'
    | 'trustcenter'
    | 'events'
    | 'missions'
    | 'procurement'
    | 'collaboration'
    | 'mentorship'
    | 'labs'
    | 'launchpad'
    | 'watercooler'
    | 'advisory'
    | 'startups'
    | 'careersuite'
    | 'messaging'
    | 'notifications'
    | 'profile'
    | 'vibe'
    | 'workbusiness'
    | 'noctissocial'
    | 'noctisclinic'
    | 'docs'
    | 'sheets'
    | 'slides'
    | 'sign'
    | 'invoice'
    | 'boards'
    | 'forms'
    | 'servicedesk'
    | 'blueprint3d'
    | 'commercialfactory'
    | 'powerapps'
    | 'plans'
    | 'pdfstudio'
  >('home')
  // Only the visible tab may play video: stop every player + Noctis dub voice when the tab changes
  // or when the browser tab is hidden, so a Home video never keeps talking on another tab.
  // Also always scroll to the very top of the page when switching tabs so the user never lands on the bottom footer.
  const prevActiveTabRef = useRef(activeTab)
  useEffect(() => {
    if (prevActiveTabRef.current !== activeTab) {
      prevActiveTabRef.current = activeTab
      stopAllConnectLnMedia()
      if (typeof window !== "undefined") {
        const scrollTopNow = () => {
          window.scrollTo({ top: 0, left: 0, behavior: "auto" })
          document.documentElement.scrollTop = 0
          document.body.scrollTop = 0
        }
        scrollTopNow()
        requestAnimationFrame(scrollTopNow)
        setTimeout(scrollTopNow, 90)
      }
    }
  }, [activeTab])
  useEffect(() => {
    const onVisibility = () => {
      if (document.visibilityState === "hidden") stopAllConnectLnMedia()
    }
    document.addEventListener("visibilitychange", onVisibility)
    return () => document.removeEventListener("visibilitychange", onVisibility)
  }, [])
  const [initialPowerAppId, setInitialPowerAppId] = useState<string | null>(null)
  useEffect(() => {
    const handleOpenPowerApp = (ev: Event) => {
      const appId = (ev as CustomEvent<{ appId?: string }>)?.detail?.appId || null
      setInitialPowerAppId(appId)
      setActiveTab('powerapps')
    }
    window.addEventListener('connectln_open_power_app', handleOpenPowerApp)
    return () => window.removeEventListener('connectln_open_power_app', handleOpenPowerApp)
  }, [])
  const [workBusinessSection, setWorkBusinessSection] = useState<WorkBusinessItemId>('find_work')

  const router = useRouter()
  const [isAuthenticated, setIsAuthenticated] = useState<boolean | null>(null)
  const [isAIAssistantOpen, setIsAIAssistantOpen] = useState(false)
  const [aiInitialQuery, setAiInitialQuery] = useState<string>("")
  const [plansInitialParams, setPlansInitialParams] = useState<{
    planId?: string
    cycle?: "yearly" | "monthly"
    seats?: number
  }>({})
  const [isUniversalSearchOpen, setIsUniversalSearchOpen] = useState(false)
  const [isIDModalOpen, setIsIDModalOpen] = useState(false)
  const [isInboundBountiesModalOpen, setIsInboundBountiesModalOpen] = useState(false)
  const [isAuthModalOpen, setIsAuthModalOpen] = useState(false)
  const [isAnalyticsModalOpen, setIsAnalyticsModalOpen] = useState(false)
  const [analyticsModalTab, setAnalyticsModalTab] = useState<'viewers' | 'reach' | 'discoveries'>('viewers')
  const [networkInitialSubTab, setNetworkInitialSubTab] = useState<'connections' | 'invitations' | 'sent' | 'profile_viewers' | 'followers' | 'following' | 'pymk'>('connections')
  const [networkResetTrigger, setNetworkResetTrigger] = useState(0)
  const [activeWorkspace, setActiveWorkspace] = useState<'personal' | 'enterprise' | 'creator' | 'seller'>('personal')
  const [activeGlobalWhatsAppCall, setActiveGlobalWhatsAppCall] = useState<{
    callId: string
    callerName: string
    callerPhone?: string
    callerAvatar?: string
    mode: 'audio' | 'video'
  } | null>(null)
  const [studioHandoff, setStudioHandoff] = useState<{
    callId: string
    conversationId: string
    conversationName: string
    mode: 'audio' | 'video' | 'screenshare'
    avatar?: string
    subtitle?: string
    returnToMessaging?: boolean
  } | null>(null)
  const [messagingResumeCall, setMessagingResumeCall] = useState<{
    threadId: string
    mode: 'audio' | 'video'
    isScreenSharing?: boolean
    nonce: number
  } | null>(null)
  const [messagingInitialMode, setMessagingInitialMode] = useState<'chats' | 'calendar' | undefined>(undefined)

  const handleReturnFromStudioToMessaging = (opts?: {
    keepCallActive?: boolean
    mode?: 'audio' | 'video' | 'screenshare'
  }) => {
    let resolvedHandoff = studioHandoff
    if (typeof window !== 'undefined') {
      if (!resolvedHandoff) {
        try {
          const raw = sessionStorage.getItem('connectln_studio_handoff_v1')
          if (raw) resolvedHandoff = JSON.parse(raw)
        } catch {}
      }
      sessionStorage.removeItem('connectln_studio_handoff_v1')
      window.history.replaceState(null, '', '/connectin')
    }
    if (opts?.keepCallActive && resolvedHandoff) {
      setMessagingResumeCall({
        threadId: resolvedHandoff.conversationId || resolvedHandoff.callId,
        mode: opts.mode === 'audio' ? 'audio' : 'video',
        isScreenSharing: opts.mode === 'screenshare',
        nonce: Date.now(),
      })
    }
    setStudioHandoff(null)
    setActiveTab('messaging')
  }

  const COMMON_SURNAMES_LIST = [
    "asiedu", "mensah", "appiah", "owusu", "boateng", "osei", "amoah", "agyemang", "acheampong", "opoku",
    "koomson", "addo", "tetteh", "quaye", "baah", "nyarko", "frimpong", "ansah", "gyamfi", "baffour",
    "smith", "johnson", "williams", "brown", "jones", "miller", "davis", "wilson", "taylor", "anderson",
    "thomas", "jackson", "white", "harris", "martin", "thompson", "garcia", "martinez", "robinson", "clark"
  ]

  const deriveHumanNameFromEmailClient = (rawInput?: string): string => {
    const trimmed = (rawInput || "").trim()
    if (!trimmed) return ""
    const angleMatch = trimmed.match(/^([^<@]+)<([^>]+)>$/)
    if (angleMatch && angleMatch[1].trim()) {
      return angleMatch[1]
        .trim()
        .replace(/["']/g, "")
        .split(/\s+/)
        .filter(Boolean)
        .map(part => part.charAt(0).toUpperCase() + part.slice(1).toLowerCase())
        .join(" ")
    }
    const local = (trimmed.split("@")[0] || "").trim()
    if (!local) return ""
    const cleaned = local.replace(/[._-]+/g, " ").replace(/\d+/g, "").trim()
    if (!cleaned) return ""
    if (!cleaned.includes(" ")) {
      const lower = cleaned.toLowerCase()
      for (const surname of COMMON_SURNAMES_LIST) {
        if (lower.length > surname.length + 1 && lower.endsWith(surname)) {
          const first = lower.slice(0, lower.length - surname.length)
          return `${first.charAt(0).toUpperCase() + first.slice(1)} ${surname.charAt(0).toUpperCase() + surname.slice(1)}`
        }
        if (lower.length > surname.length + 1 && lower.startsWith(surname)) {
          const rest = lower.slice(surname.length)
          return `${rest.charAt(0).toUpperCase() + rest.slice(1)} ${surname.charAt(0).toUpperCase() + surname.slice(1)}`
        }
      }
    }
    return cleaned
      .split(/\s+/)
      .filter(Boolean)
      .map(part => part.charAt(0).toUpperCase() + part.slice(1).toLowerCase())
      .join(" ")
  }

  const isGenericInvitedPlaceholder = (nameStr?: string): boolean => {
    const n = (nameStr || "").trim().toLowerCase()
    if (!n) return true
    return (
      n === "invited member" ||
      n === "invited colleague" ||
      n === "invited friend" ||
      n === "invited guest" ||
      n.startsWith("invited colleague") ||
      n.startsWith("invited member") ||
      n.startsWith("invited friend")
    )
  }

  const resolveOutboundInviteRecord = (
    cidParam: string,
    emailParam: string,
    phoneParam: string,
    inviterName: string
  ): { name: string; email: string } => {
    if (typeof window === "undefined") return { name: "", email: "" }
    try {
      const rawOutbound = localStorage.getItem("connectin_my_outbound_invites_v2")
      if (!rawOutbound) return { name: "", email: "" }
      const parsedOutbound = JSON.parse(rawOutbound)
      if (!Array.isArray(parsedOutbound) || parsedOutbound.length === 0) return { name: "", email: "" }

      const normInviter = (inviterName || "").toLowerCase().trim()
      const normEmail = (emailParam || "").toLowerCase().trim()
      const normPhone = (phoneParam || "").replace(/[^\d+]/g, "")

      const cleanCandidateName = (rawName?: string) => {
        const cleaned = String(rawName || "")
          .replace(/^Invited Colleague\s*\(.*\)$/i, "")
          .trim()
        if (!cleaned || isGenericInvitedPlaceholder(cleaned)) return ""
        if (normInviter && cleaned.toLowerCase().trim() === normInviter) return ""
        if (/^[\d+\-\s()]+$/.test(cleaned)) return ""
        return cleaned
      }

      // 1. Match by cid, email, or phone
      for (const item of parsedOutbound) {
        if (!item) continue
        const matchCid = cidParam && cidParam !== "live" && item.cid === cidParam
        const matchEmail = normEmail && String(item.email || "").toLowerCase().trim() === normEmail
        const matchPhone = normPhone && normPhone.length >= 7 && String(item.phone || "").replace(/[^\d+]/g, "") === normPhone
        if (matchCid || matchEmail || matchPhone) {
          const candidate = cleanCandidateName(item.name) || deriveHumanNameFromEmailClient(item.email)
          if (candidate) {
            return { name: candidate, email: String(item.email || emailParam || "").trim() }
          }
        }
      }

      // 2. Match most recent user-sent outbound invite (excluding static seed items out_init_*)
      for (const item of parsedOutbound) {
        if (!item || String(item.id || "").startsWith("out_init_")) continue
        const candidate = cleanCandidateName(item.name) || deriveHumanNameFromEmailClient(item.email)
        if (candidate) {
          return { name: candidate, email: String(item.email || emailParam || "").trim() }
        }
      }
    } catch {
      // ignore
    }
    return { name: "", email: "" }
  }

  const [userData, setUserData] = useState<UserProfile>(() => {
    if (typeof window === "undefined") return initialCurrentUser
    try {
      const urlParams = new URLSearchParams(window.location.search)
      const inviteParam = urlParams.get("invite")
      const invitedEmailParam = (urlParams.get("invitedEmail") || "").trim()
      const invitedNameParam = (urlParams.get("invitedName") || "").trim()
      const invitedPhoneParam = (urlParams.get("invitedPhone") || "").trim()
      const inviterParam = (urlParams.get("inviter") || "").trim()
      const refParam = (urlParams.get("ref") || "").trim()
      const cidParam = (urlParams.get("cid") || "").trim()
      const joinCallParam = urlParams.get("joinCall") || urlParams.get("call") || urlParams.get("waCall")

      const isInviteUrl = Boolean(
        !joinCallParam &&
        (inviteParam === "accept" ||
        invitedEmailParam ||
        invitedNameParam ||
        invitedPhoneParam ||
        inviterParam ||
        refParam ||
        cidParam)
      )

      if (isInviteUrl) {
        return createFreshInvitedUserProfile({
          name: invitedNameParam || "ConnectLn Member",
          email: ""
        })
      }

      const explicitStored = getExplicitStoredUser()
      if (explicitStored && !isGenericInvitedPlaceholder(explicitStored.name)) {
        return explicitStored
      }

      if (joinCallParam) {
        const guestName = invitedNameParam || deriveHumanNameFromEmailClient(invitedEmailParam) || "Live Call Participant"
        return {
          ...createFreshInvitedUserProfile({ name: guestName, email: "" }),
          id: `guest-${Date.now().toString().slice(-5)}`,
          name: guestName,
          avatar: generatePersonalSignatureAvatar({ name: guestName, email: "" }),
          headline: "Live Meeting Participant · NoctisChat E2EE"
        }
      }
    } catch {
      // ignore
    }
    return NEUTRAL_UNAUTHENTICATED_USER
  })
  const [inspectedMember, setInspectedMember] = useState<UserProfile | null>(null)
  const [composeRecipient, setComposeRecipient] = useState<DirectMessageRecipient | null>(null)

  const handleOpenDirectMessage = (personInput?: any) => {
    if (!personInput) {
      setActiveTab('messaging')
      return
    }
    if (typeof personInput === 'object' && personInput.name) {
      setComposeRecipient({
        id: personInput.id,
        name: personInput.name,
        headline: personInput.headline || 'Verified ConnectLn Professional · Championing Culture, Compliance & Connection',
        avatar: personInput.avatar
      })
      return
    }
    const nameStr = String(personInput).trim()
    const matchedSuggested = suggestedPeople.find(p => p.name.toLowerCase() === nameStr.toLowerCase())
    const matchedAdmin = loadStoredAdminUsers().find(u => u.name.toLowerCase() === nameStr.toLowerCase())
    if (inspectedMember && inspectedMember.name.toLowerCase() === nameStr.toLowerCase()) {
      setComposeRecipient({
        id: inspectedMember.id,
        name: inspectedMember.name,
        headline: inspectedMember.headline,
        avatar: inspectedMember.avatar
      })
    } else if (matchedSuggested) {
      setComposeRecipient({
        id: matchedSuggested.id,
        name: matchedSuggested.name,
        headline: matchedSuggested.headline,
        avatar: matchedSuggested.avatar
      })
    } else if (matchedAdmin) {
      setComposeRecipient({
        id: matchedAdmin.id,
        name: matchedAdmin.name,
        headline: matchedAdmin.headline || `${matchedAdmin.role} at ${matchedAdmin.company}`,
        avatar: matchedAdmin.avatar
      })
    } else {
      setComposeRecipient({
        name: nameStr,
        headline: 'Senior Talent & Clinical Operations Specialist, Championing Culture, Compliance & Connection'
      })
    }
  }
  const [posts, setPosts] = useState<Post[]>(initialPosts)
  const [suggestedPeople, setSuggestedPeople] = useState<SuggestedConnection[]>(suggestedConnections)
  const [feedSort, setFeedSort] = useState<'top' | 'recent'>('top')
  const [homeStudioTab, setHomeStudioTab] = useState<'films' | 'commercials' | 'studio3d'>('films')
  const [homeBriefingsTab, setHomeBriefingsTab] = useState<'jobs' | 'market' | 'pulse'>('jobs')
  const [homeDiscoverTab, setHomeDiscoverTab] = useState<'stories' | 'wheel'>('stories')
  const [showDiscoverHub, setShowDiscoverHub] = useState<boolean>(true)
  const [showFeedVideos, setShowFeedVideos] = useShowFeedVideosPref()
  const [feedTypeFilter, setFeedTypeFilter] = useState<'all' | 'saved' | 'polls' | 'documents'>('all')
  const [activeFeedCategory, setActiveFeedCategory] = useState<'for_you' | 'products' | 'research' | 'following'>('for_you')
  const [activeFeedSubCategory, setActiveFeedSubCategory] = useState<string>('All')
  const [searchQuery, setSearchQuery] = useState("")
  const [selectedTagFilter, setSelectedTagFilter] = useState<string | null>(null)
  const [selectedTopicId, setSelectedTopicId] = useState<string | null>(null)
  const [showTopicsModal, setShowTopicsModal] = useState(false)
  const [noctisFrontiersModal, setNoctisFrontiersModal] = useState<{
    open: boolean
    tab: "all" | "cyber" | "crypto" | "epistemic" | "governance" | "frontiers" | "telemetry" | "videos"
    engineId?: string
  }>({ open: false, tab: "all" })
  const [personalizationPrefs, setPersonalizationPrefs] = useState<ConnectLnPersonalizationPrefs>(() =>
    loadPersonalizationPrefs()
  )
  const [activeSession, setActiveSession] = useState<ConnectLnClientSession | null>(null)
  const [recentLeadVideoIds, setRecentLeadVideoIds] = useState<string[]>([])
  const recordedLeadForSessionRef = React.useRef<string>("")

  useEffect(() => {
    const sess = ensureActiveClientSession()
    setActiveSession(sess)
    setRecentLeadVideoIds(loadRecentLeadVideoIds())
    if (typeof document !== "undefined" && sess?.sessionId) {
      document.documentElement.setAttribute("data-connectln-session-id", sess.sessionId)
    }
  }, [])

  useEffect(() => {
    if (typeof document !== "undefined" && activeSession?.sessionId) {
      document.documentElement.setAttribute("data-connectln-session-id", activeSession.sessionId)
    }
  }, [activeSession?.sessionId])
  const [contentEnginePosts, setContentEnginePosts] = useState<Post[]>([])
  const [globalMultiSourceVideos, setGlobalMultiSourceVideos] = useState<GlobalProfessionVideo[]>([])
  const [globalVideoSourceFilter, setGlobalVideoSourceFilter] = useState<"all" | GlobalVideoSourceProvider>("all")
  const [globalVideoLangFilter, setGlobalVideoLangFilter] = useState<string>("all")
  const [globalVideoMeta, setGlobalVideoMeta] = useState<{
    totalVideos: number
    sourceBreakdown: Record<string, number>
    languageBreakdown: Record<string, number>
  } | null>(null)
  const [isPullingGlobalVideos, setIsPullingGlobalVideos] = useState(false)
  const [globalPullNote, setGlobalPullNote] = useState<string>("")
  const [homeDisplayConfig, setHomeDisplayConfig] = useState<HomeDisplayConfig>(
    DEFAULT_HOME_DISPLAY_CONFIG
  )

  useEffect(() => {
    const cached = loadCachedHomeDisplayConfig()
    setHomeDisplayConfig(cached)

    let cancelled = false
    fetch("/api/connectin/home-config", { cache: "no-store" })
      .then((r) => (r.ok ? r.json() : null))
      .then((data) => {
        if (cancelled || !data?.ok || !data.config) return
        const norm = normalizeHomeDisplayConfig(data.config)
        setHomeDisplayConfig(norm)
        saveCachedHomeDisplayConfig(norm)
      })
      .catch(() => {})

    const handleConfigEvent = (evt: Event) => {
      const detail = (evt as CustomEvent).detail
      if (!detail) return
      const norm = normalizeHomeDisplayConfig(detail)
      setHomeDisplayConfig(norm)
    }
    window.addEventListener(HOME_DISPLAY_CONFIG_EVENT, handleConfigEvent)
    return () => {
      cancelled = true
      window.removeEventListener(HOME_DISPLAY_CONFIG_EVENT, handleConfigEvent)
    }
  }, [])

  useEffect(() => {
    let cancelled = false
    const qs = new URLSearchParams()
    if (activeSession?.sessionId) qs.set("sessionId", activeSession.sessionId)
    if (activeSession?.feedSeed) qs.set("feedSeed", activeSession.feedSeed)
    if (userData?.id && userData.id !== "guest_unauthenticated") qs.set("userId", userData.id)
    const url = qs.toString() ? `/api/connectin/global-videos?${qs.toString()}` : "/api/connectin/global-videos"
    fetch(url, { cache: "no-store" })
      .then((r) => (r.ok ? r.json() : null))
      .then((data) => {
        if (cancelled || !data?.ok) return
        if (Array.isArray(data.videos)) {
          setGlobalMultiSourceVideos(data.videos)
        }
        if (data.meta) {
          setGlobalVideoMeta({
            totalVideos: Number(data.meta.totalVideos || data.videos?.length || 0),
            sourceBreakdown: data.meta.sourceBreakdown || {},
            languageBreakdown: data.meta.languageBreakdown || {},
          })
        }
      })
      .catch(() => {})
    return () => {
      cancelled = true
    }
  }, [activeSession?.sessionId, activeSession?.feedSeed, userData?.id])

  useEffect(() => {
    const syncEnginePosts = () => {
      try {
        const raw = localStorage.getItem(CONTENT_ENGINE_FEED_STORAGE_KEY)
        if (!raw) return
        const parsed = JSON.parse(raw)
        if (Array.isArray(parsed)) setContentEnginePosts(parsed)
      } catch {}
    }
    syncEnginePosts()
    const syncPrefs = () => setPersonalizationPrefs(loadPersonalizationPrefs())
    window.addEventListener("connectln:content-engine-synced", syncEnginePosts)
    window.addEventListener("connectln:personalization-updated", syncPrefs)
    return () => {
      window.removeEventListener("connectln:content-engine-synced", syncEnginePosts)
      window.removeEventListener("connectln:personalization-updated", syncPrefs)
    }
  }, [])
  const [selectedEnclaves, setSelectedEnclaves] = useState<string[]>(['trades_construction'])
  const [isMultiEnclaveMode, setIsMultiEnclaveMode] = useState<boolean>(true)
  const [isVideoGuideOpen, setIsVideoGuideOpen] = useState(false)
  const [showFeedWheel, setShowFeedWheel] = useState(true)
  const [showHomeTradeFolders, setShowHomeTradeFolders] = useState(false)
  const [selectedHomeTradeFolder, setSelectedHomeTradeFolder] = useState<number>(1)
  const [visibleMyPostsCount, setVisibleMyPostsCount] = useState(4)
  const [visibleStreamCount, setVisibleStreamCount] = useState(12)
  const visibleStreamCountRef = React.useRef(12)
  visibleStreamCountRef.current = visibleStreamCount
  const feedLoadMoreRef = React.useRef<HTMLDivElement | null>(null)
  const [infiniteCategoryBatches, setInfiniteCategoryBatches] = useState<
    {
      batchId: string
      batchIndex: number
      candidate: InfiniteCategoryCandidate
      posts: Post[]
    }[]
  >([])
  const infiniteRotationCursorRef = React.useRef<number>(0)
  const infiniteBatchCounterRef = React.useRef<number>(0)
  const infiniteSeenYoutubeIdsRef = React.useRef<Set<string>>(new Set())
  const lastInfiniteAppendMsRef = React.useRef<number>(0)
  const infiniteEndSentinelRef = React.useRef<HTMLDivElement | null>(null)
  const [showMobileCommunityDrawer, setShowMobileCommunityDrawer] = useState(false)
  const [showMobileSubFilters, setShowMobileSubFilters] = useState(true)
  const [hasHydrated, setHasHydrated] = useState(false)
  const [activeSessionId, setActiveSessionId] = useState<string>("")
  const [recentSessionOpeners, setRecentSessionOpeners] = useState<string[]>([])
  const [harvestedHomeItems, setHarvestedHomeItems] = useState<HarvestedMediaItem[]>(() =>
    loadStoredHarvestedItems().filter(
      (i) => i.kind === "video" && Array.isArray(i.destinations) && i.destinations.includes("home")
    )
  )
  const [isSyncingFeedVideos, setIsSyncingFeedVideos] = useState(false)
  const [lastFeedVideoSyncNote, setLastFeedVideoSyncNote] = useState<string>("Auto-syncs every 15m")
  const lastLiveVideoSyncMsRef = React.useRef<number>(0)

  const getPostMediaDedupeSignature = (p: Post): string => {
    const yt = (p.media?.youtubeId || "").trim().toLowerCase()
    if (yt) return `yt:${yt}`
    const ext = (p.media?.embedUrl || p.media?.directVideoUrl || "").trim().toLowerCase()
    if (ext) return `ext:${ext}`
    const mTitle = (p.media?.title || "")
      .toLowerCase()
      .replace(/[^a-z0-9]+/g, " ")
      .trim()
    if (mTitle && mTitle.length >= 12) return `mtitle:${mTitle}`
    const mUrl = (p.media?.url || "").trim().toLowerCase()
    if (mUrl && !mUrl.includes("agentic_flywheel.mp4")) return `murl:${mUrl}`
    const bodyNorm = (p.content || "")
      .replace(/^⚡\s*\[[^\]]+\]\s*/u, "")
      .toLowerCase()
      .replace(/[^a-z0-9]+/g, " ")
      .trim()
      .slice(0, 90)
    return bodyNorm ? `body:${bodyNorm}` : `id:${p.id}`
  }

  const buildFeedPostFromHarvestedItem = (item: HarvestedMediaItem): Post => {
    const postId = `harvest_post_${item.id}`
    const parsedSyncMs = Date.parse(item.publishedAtIso || item.harvestedAtIso || "")
    const syncedAtMs =
      Number.isFinite(parsedSyncMs) && parsedSyncMs > 0
        ? parsedSyncMs
        : (Number(item.minuteSlot) || 0) * 60_000
    return {
      id: postId,
      isUserCreated: false,
      feedCategory: "for_you",
      feedSubCategory: item.category,
      createdAtIso: item.publishedAtIso || item.harvestedAtIso || new Date().toISOString(),
      author: {
        id: `hv_${item.minuteSlot}`,
        name: item.organization || item.authorName,
        headline: `${item.authorName} · ${item.authorRole}`,
        avatar: item.authorAvatar,
        connectionDegree: "1st",
      },
      timestamp: item.pulledAtLabel ? item.pulledAtLabel.replace(/^Pulled\s+/i, "") : "1h",
      visibility: "Public",
      postType: "standard",
      professionEnclave: item.enclaveId,
      content: item.summary,
      hashtags: [`#${item.category.replace(/[^a-zA-Z0-9]/g, "")}`],
      media:
        item.kind === "video"
          ? {
              type: "video",
              url:
                item.directVideoUrl ||
                item.embedUrl ||
                item.videoUrl ||
                (item.youtubeId ? `https://www.youtube.com/watch?v=${item.youtubeId}` : "/status-videos/agentic_flywheel.mp4"),
              youtubeId: item.youtubeId,
              sourceProvider: item.sourceProvider,
              embedUrl: item.embedUrl,
              directVideoUrl: item.directVideoUrl,
              sourceVideoUrl: item.sourceVideoUrl || item.videoUrl,
              licenseLabel: item.licenseLabel,
              sourceLanguage: item.sourceLanguage,
              sourceLanguageLabel: item.sourceLanguageLabel,
              countryOrRegion: item.countryOrRegion,
              thumbnailUrl: item.imageUrl,
              title: item.title,
              description: item.summary,
              duration: item.duration || "03:20",
              serialPlate: item.serialNumber,
            }
          : {
              type: "image",
              url: item.imageUrl,
              visualStyle: "editorial_podium",
              overlayTitle: item.title,
              overlaySubtitle: item.category,
              mastheadText: "CLN",
              title: item.title,
              description: item.summary,
            },
      stats: {
        likesCount: item.likesCount || 48,
        commentsCount: 6,
        repostsCount: 4,
        reactionsBreakdown: { like: 36, celebrate: 6, support: 2, love: 2, insightful: 2, funny: 0 },
      },
      userReaction: null,
      isSaved: false,
      comments: [],
      ...(syncedAtMs ? ({ syncedAtMs } as Record<string, any>) : {}),
    }
  }

  const handleSyncFreshFeedVideos = async () => {
    if (isSyncingFeedVideos) return
    setIsSyncingFeedVideos(true)
    try {
      const currentTopYtIds = harvestedHomeItems
        .slice(0, 4)
        .map((i) => i.youtubeId)
        .filter(Boolean)
      const res = await fetch("/api/connectin/media-harvester", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          action: "pull_now",
          count: 6,
          destinations: ["home"],
          excludeYoutubeIds: currentTopYtIds,
        }),
      })
      if (res.ok) {
        const data = await res.json()
        const pulled: HarvestedMediaItem[] = Array.isArray(data?.pulledItems) ? data.pulledItems : []
        const allServer: HarvestedMediaItem[] = Array.isArray(data?.telemetry?.items) ? data.telemetry.items : []
        const merged = saveStoredHarvestedItems([...pulled, ...allServer])
        const homeOnly = merged.filter(
          (i) => i.kind === "video" && Array.isArray(i.destinations) && i.destinations.includes("home")
        )
        setHarvestedHomeItems(homeOnly)
        lastLiveVideoSyncMsRef.current = Date.now()
        const timeLabel = new Date().toLocaleTimeString([], { hour: "numeric", minute: "2-digit" })
        setLastFeedVideoSyncNote(`✓ Added ${pulled.length || homeOnly.slice(0, 5).length} new videos (${timeLabel}) · All videos kept`)
        setVisibleMyPostsCount((prev) => Math.max(prev, 5))
      }
    } catch {
      setLastFeedVideoSyncNote("Scheduled every 24h · All videos preserved")
    } finally {
      setIsSyncingFeedVideos(false)
    }
  }

  const handlePullGlobalVideos = async (opts?: {
    language?: string
    source?: "all" | GlobalVideoSourceProvider
    enclave?: string
  }) => {
    if (isPullingGlobalVideos) return
    setIsPullingGlobalVideos(true)
    const reqLang = opts?.language ?? globalVideoLangFilter
    const reqSource = opts?.source ?? globalVideoSourceFilter
    const reqEnclave = opts?.enclave
    try {
      const res = await fetch("/api/connectin/global-videos", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          language: reqLang && reqLang !== "all" ? reqLang : undefined,
          source: reqSource && reqSource !== "all" ? reqSource : undefined,
          enclave: reqEnclave && reqEnclave !== "all" ? reqEnclave : undefined,
          triggeredBy: "home-global-video-pull",
        }),
      })
      if (res.ok) {
        const data = await res.json()
        if (Array.isArray(data?.videos)) {
          setGlobalMultiSourceVideos(data.videos)
        }
        if (data?.meta) {
          setGlobalVideoMeta({
            totalVideos: Number(data.meta.totalVideos || data.videos?.length || 0),
            sourceBreakdown: data.meta.sourceBreakdown || {},
            languageBreakdown: data.meta.languageBreakdown || {},
          })
        }
        const added = Number(data?.addedCount || 0)
        const total = Number(data?.totalCatalogCount || data?.videos?.length || 0)
        const srcCount = Object.keys(data?.meta?.sourceBreakdown || {}).length
        const langCount = Object.keys(data?.meta?.languageBreakdown || {}).length
        setGlobalPullNote(
          added > 0
            ? `✓ Pulled +${added} new global videos (${total} total · ${srcCount} sources · ${langCount} languages)`
            : `✓ Global catalog synced (${total} videos · ${srcCount} sources · ${langCount} languages)`
        )
      }
    } catch {
      setGlobalPullNote("Global multi-source sync ready")
    } finally {
      setIsPullingGlobalVideos(false)
    }
  }

  const baselinePostStatsRef = useRef<Map<string, PostBaselineSnapshot>>(new Map())
  const latestInteractionsRef = useRef<Record<string, PersistedPostInteractionDoc>>({})
  const lastPostInteractionWriteMsRef = useRef<Record<string, number>>({})

  // Cross-User Cloud Feed Sync (Posts, Comments, Replies, Reactions & Comment Likes) via MongoDB Atlas
  useEffect(() => {
    if (typeof window === "undefined") return
    let cancelled = false

    const syncFeedPostsFromCloud = async () => {
      try {
        const res = await fetch("/api/connectin/posts", { cache: "no-store" })
        if (!res.ok || cancelled) return
        const data = await res.json()
        const cloudPosts: Record<string, any>[] = Array.isArray(data?.posts) ? data.posts : []
        const interactions: Record<string, PersistedPostInteractionDoc> =
          data?.interactions && typeof data.interactions === "object" ? data.interactions : {}
        latestInteractionsRef.current = interactions

        const nowMs = Date.now()
        const skipPostIds = new Set<string>()
        for (const [pid, lastWriteMs] of Object.entries(lastPostInteractionWriteMsRef.current)) {
          const srvUpdated = Number(interactions[pid]?.updatedAtMs || 0)
          if (nowMs - lastWriteMs <= 4000 && srvUpdated < lastWriteMs) {
            skipPostIds.add(pid)
          }
        }

        if (cloudPosts.length === 0 && Object.keys(interactions).length === 0) return

        // If user has scrolled down OR is currently watching ANY video, NEVER prepend new cloud cards above their viewport!
        const isVideoPlayingNow =
          typeof window !== "undefined" &&
          (Boolean(
            (window as any).__connectlnActiveVideoPlayerId &&
              (window as any).__connectlnActiveVideoPlayerId !== "__connectln_stop_all_media__"
          ) ||
            Array.from(document.querySelectorAll("video")).some(
              (v) => !v.paused && !v.ended && !v.srcObject
            ))
        const keepOrderLocked =
          (typeof window !== "undefined" && window.scrollY > 120) || isVideoPlayingNow
        setPosts((prev) => {
          const existingIds = new Set(prev.map((p) => p?.id).filter(Boolean))
          const filteredCloudPosts = keepOrderLocked
            ? cloudPosts.filter((cp) => cp?.id && existingIds.has(String(cp.id)))
            : cloudPosts
          const merged = mergeCloudPostsAndInteractions({
            localPosts: prev,
            cloudPosts: filteredCloudPosts,
            interactions,
            baselineMap: baselinePostStatsRef.current,
            currentUser: userData,
            skipPostIds,
          })
          return merged
        })
      } catch {
        // ignore transient offline/network errors
      }
    }

    const initCloudSyncTimer = window.setTimeout(() => {
      void syncFeedPostsFromCloud()
    }, 250)
    const handleVisibilityOrFocus = () => {
      if (document.visibilityState === "visible" && window.scrollY <= 120) {
        void syncFeedPostsFromCloud()
      }
    }
    window.addEventListener("focus", handleVisibilityOrFocus)
    const intervalId = window.setInterval(() => {
      if (
        (typeof document === "undefined" || document.visibilityState === "visible") &&
        (typeof window === "undefined" || window.scrollY <= 120)
      ) {
        void syncFeedPostsFromCloud()
      }
    }, 35000)

    return () => {
      cancelled = true
      window.clearTimeout(initCloudSyncTimer)
      window.removeEventListener("focus", handleVisibilityOrFocus)
      window.clearInterval(intervalId)
    }
  }, [userData.email, userData.id, userData.name])

  // Global 24-Hour Additive Media Scheduler — adds new videos every 24 hours and preserves all existing videos
  useEffect(() => {
    if (typeof window === "undefined") return

    const injectHarvestedHomeItemsIntoFeed = (allItems: HarvestedMediaItem[], appendQuietly = false) => {
      const homeItems = allItems.filter(
        (i) => i.kind === "video" && Array.isArray(i.destinations) && i.destinations.includes("home")
      )
      // Never mutate or re-sort the Home feed while the user has scrolled down or is actively watching a video
      const isVideoPlayingNow =
        typeof window !== "undefined" &&
        (Boolean(
          (window as any).__connectlnActiveVideoPlayerId &&
            (window as any).__connectlnActiveVideoPlayerId !== "__connectln_stop_all_media__"
        ) ||
          Array.from(document.querySelectorAll("video")).some(
            (v) => !v.paused && !v.ended && !v.srcObject
          ))
      if (appendQuietly && ((typeof window !== "undefined" && window.scrollY > 120) || isVideoPlayingNow)) {
        return
      }
      setHarvestedHomeItems(homeItems)
      if (homeItems.length === 0) return

      const candidates = homeItems.slice(0, 260)
      const freshById = new Map<string, Post>()
      for (const item of candidates) {
        const built = buildFeedPostFromHarvestedItem(item)
        freshById.set(built.id, built)
      }

      setPosts((prev) => {
        // Strictly preserve existing visible post order during background syncs so videos NEVER jump up & down mid-scroll!
        const seenSigs = new Set<string>()
        const seenIds = new Set<string>()
        const freshAdditivePosts: Post[] = []
        const preservedPrev: Post[] = []

        if (appendQuietly && prev.length > 0) {
          for (const p of prev) {
            if (!p || !p.id || seenIds.has(p.id)) continue
            const sig = getPostMediaDedupeSignature(p)
            seenIds.add(p.id)
            seenSigs.add(sig)
            preservedPrev.push(freshById.get(p.id) || p)
          }
          for (const item of candidates) {
            const candidatePost = buildFeedPostFromHarvestedItem(item)
            const sig = getPostMediaDedupeSignature(candidatePost)
            if (!seenIds.has(candidatePost.id) && !seenSigs.has(sig)) {
              freshAdditivePosts.push(candidatePost)
              seenIds.add(candidatePost.id)
              seenSigs.add(sig)
            }
          }
          return [...preservedPrev, ...freshAdditivePosts].slice(0, 420)
        }

        for (const item of candidates) {
          const candidatePost = buildFeedPostFromHarvestedItem(item)
          const sig = getPostMediaDedupeSignature(candidatePost)
          if (!seenIds.has(candidatePost.id) && !seenSigs.has(sig)) {
            freshAdditivePosts.push(candidatePost)
            seenIds.add(candidatePost.id)
            seenSigs.add(sig)
          }
        }

        for (const p of prev) {
          if (!p || !p.id || seenIds.has(p.id)) continue
          const sig = getPostMediaDedupeSignature(p)
          if (p.id.startsWith("harvest_post_") && seenSigs.has(sig)) continue
          seenIds.add(p.id)
          seenSigs.add(sig)
          preservedPrev.push(freshById.get(p.id) || p)
        }

        return [...freshAdditivePosts, ...preservedPrev].slice(0, 420)
      })
    }

    // Immediately inject local & foundational professional videos into the Home Feed on mount
    const initialLocalHarvest = loadStoredHarvestedItems()
    injectHarvestedHomeItemsIntoFeed(initialLocalHarvest, true)

    const LAST_SYNC_KEY = "connectln_last_15m_sync_ms"
    const CONTINUOUS_SYNC_CADENCE_MS = 15 * 60 * 1000

    const syncHarvestedMediaTick = async (forceRefresh: boolean) => {
      try {
        const url = forceRefresh
          ? "/api/connectin/media-harvester?force=1"
          : "/api/connectin/media-harvester"
        const res = await fetch(url, forceRefresh ? { cache: "no-store" } : undefined)
        if (!res.ok) return
        const data = await res.json()
        const incoming: HarvestedMediaItem[] = Array.isArray(data?.items) ? data.items : []
        if (incoming.length === 0) return

        // Append quietly on automatic background ticks so currently viewed videos never shift vertically
        const currentLocal = loadStoredHarvestedItems()
        const merged = saveStoredHarvestedItems([...incoming, ...currentLocal])
        injectHarvestedHomeItemsIntoFeed(merged, !forceRefresh)
        const nowMs = Date.now()
        lastLiveVideoSyncMsRef.current = nowMs
        try {
          window.localStorage.setItem(LAST_SYNC_KEY, String(nowMs))
        } catch {}
        const timeLabel = new Date().toLocaleTimeString([], { hour: "numeric", minute: "2-digit" })
        setLastFeedVideoSyncNote(`Live synced (${timeLabel}) · ${merged.length} professional videos · 15m auto-sync`)

        // Quietly refresh global multi-source videos alongside the 15-minute cadence (non-blocking, pinned head stays locked)
        fetch("/api/connectin/global-videos")
          .then((r) => (r.ok ? r.json() : null))
          .then((gData) => {
            if (Array.isArray(gData?.videos) && gData.videos.length > 0) {
              setGlobalMultiSourceVideos(gData.videos)
              if (gData?.meta) {
                setGlobalVideoMeta({
                  totalVideos: Number(gData.meta.totalVideos || gData.videos.length),
                  sourceBreakdown: gData.meta.sourceBreakdown || {},
                  languageBreakdown: gData.meta.languageBreakdown || {},
                })
              }
            }
          })
          .catch(() => {})
      } catch {
        // ignore transient network errors
      }
    }

    const handleHarvesterUpdatedEvent = () => {
      const latest = loadStoredHarvestedItems()
      injectHarvestedHomeItemsIntoFeed(latest, true)
    }

    const handleCrossTabStorage = (e: StorageEvent) => {
      if (!e.key || e.key.includes("connectln_harvested_media")) {
        const latest = loadStoredHarvestedItems()
        injectHarvestedHomeItemsIntoFeed(latest, true)
      }
    }

    const handleWindowFocus = () => {
      const lastStored = Number(window.localStorage.getItem(LAST_SYNC_KEY) || "0")
      if (Date.now() - Math.max(lastLiveVideoSyncMsRef.current, lastStored) >= CONTINUOUS_SYNC_CADENCE_MS) {
        syncHarvestedMediaTick(false)
      }
    }

    // Fetch fresh videos if 15 minutes have elapsed or local harvest cache has fewer than 220 videos (deferred so initial load is instant)
    const lastStoredInit = Number(window.localStorage.getItem(LAST_SYNC_KEY) || "0")
    const initHarvesterTimer = window.setTimeout(() => {
      if (initialLocalHarvest.length < 220 || Date.now() - lastStoredInit >= CONTINUOUS_SYNC_CADENCE_MS) {
        void syncHarvestedMediaTick(false)
      }
    }, 2200)

    window.addEventListener(HARVESTER_EVENT_NAME, handleHarvesterUpdatedEvent)
    window.addEventListener("storage", handleCrossTabStorage)
    window.addEventListener("focus", handleWindowFocus)

    // Continuous additive video sync check every 15 minutes (900,000 ms) — appends quietly without shifting playing videos
    const intervalId = window.setInterval(() => {
      syncHarvestedMediaTick(false)
    }, CONTINUOUS_SYNC_CADENCE_MS)

    return () => {
      window.clearTimeout(initHarvesterTimer)
      window.clearInterval(intervalId)
      window.removeEventListener(HARVESTER_EVENT_NAME, handleHarvesterUpdatedEvent)
      window.removeEventListener("storage", handleCrossTabStorage)
      window.removeEventListener("focus", handleWindowFocus)
    }
  }, [])

  // Ensure mobile and desktop browsers immediately run the latest ConnectLn release (2026.11.03.v5) without stale Service Workers or Cache Storage
  useEffect(() => {
    if (typeof window === "undefined") return
    try {
      const iconHref = "/brand/connectln-icon-256.png?v=5"
      const existingIcons = document.querySelectorAll<HTMLLinkElement>("link[rel*='icon']")
      if (existingIcons.length > 0) {
        existingIcons.forEach(link => {
          link.type = "image/png"
          link.href = iconHref
        })
      } else {
        const link = document.createElement("link")
        link.rel = "icon"
        link.type = "image/png"
        link.href = iconHref
        document.head.appendChild(link)
      }
    } catch {
      // ignore DOM icon errors
    }
    const CURRENT_RELEASE_VERSION = "2026.11.11.gold-standard-5"
    try {
      const prevVersion = localStorage.getItem("connectln_release_version_v5")
      if (prevVersion !== CURRENT_RELEASE_VERSION) {
        localStorage.setItem("connectln_release_version_v5", CURRENT_RELEASE_VERSION)
        if ("serviceWorker" in navigator) {
          navigator.serviceWorker.getRegistrations().then(regs => {
            regs.forEach(r => r.unregister())
          }).catch(() => {})
        }
        if ("caches" in window) {
          caches.keys().then(keys => {
            keys.forEach(k => caches.delete(k))
          }).catch(() => {})
        }
        const mergedPosts = loadStoredPosts()
        if (mergedPosts && mergedPosts.length > 0) {
          setPosts(mergedPosts)
          saveStoredPosts(mergedPosts)
        }
      }
    } catch {
      // ignore storage errors
    }
    initConnectLnFileHandler()
    const onOsFileOpened = () => {
      setActiveTab("docs")
    }
    const onOsSheetOpened = () => {
      setActiveTab("sheets")
    }
    const onOsSlideOpened = () => {
      setActiveTab("slides")
    }
    window.addEventListener(CONNECTLN_OS_FILE_OPENED_EVENT, onOsFileOpened)
    window.addEventListener(CONNECTLN_OS_SHEET_OPENED_EVENT, onOsSheetOpened)
    window.addEventListener(CONNECTLN_OS_SLIDE_OPENED_EVENT, onOsSlideOpened)
    return () => {
      window.removeEventListener(CONNECTLN_OS_FILE_OPENED_EVENT, onOsFileOpened)
      window.removeEventListener(CONNECTLN_OS_SHEET_OPENED_EVENT, onOsSheetOpened)
      window.removeEventListener(CONNECTLN_OS_SLIDE_OPENED_EVENT, onOsSlideOpened)
    }
  }, [])
  const [inviteClaimModal, setInviteClaimModal] = useState<{
    isOpen: boolean
    inviterName: string
    inviterHeadline: string
    recipientName: string
    recipientEmail: string
    recipientPhone: string
    professionId: string
  } | null>(null)

  const connectWithInviterInStorage = (_inviterName: string, _inviterHeadline?: string) => {
    // New users start with 0 connections, 0 sent invitations, and 0 received invitations until explicitly accepted
  }

  // Authentication Lifecycle — instant localStorage hydration + bounded fast /auth/me check + hard failsafe
  useEffect(() => {
    let isMounted = true

    // Hard 4-second failsafe: guarantees the loading card can NEVER hang indefinitely under any browser or network state
    const hydrationFailsafeTimer = window.setTimeout(() => {
      if (!isMounted) return
      try {
        const storedFallback = getExplicitStoredUser()
        if (storedFallback && localStorage.getItem("connectin_is_signed_out") !== "true") {
          setUserData(storedFallback)
          setIsAuthenticated(true)
          setHasHydrated(true)
          return
        }
      } catch {}
      setIsAuthenticated((prev) => {
        if (prev === true) return prev
        setHasHydrated(true)
        if (typeof window !== "undefined") {
          window.location.replace("/connectin-login")
        }
        return false
      })
    }, 4000)

    const initializeAuth = async () => {
      if (typeof window === "undefined") return
      try {

      const urlParams = new URLSearchParams(window.location.search)
      const tabParam = urlParams.get("tab")
      const pulseIdParam = (urlParams.get("pulseId") || "").trim()
      const pulseTitleParam = (urlParams.get("pulseTitle") || "").trim()
      const videoParam = (urlParams.get("video") || "").trim()
      const plateParam = (urlParams.get("plate") || "").trim()
      const postIdParam = (urlParams.get("postId") || "").trim()
      const postTitleParam = (urlParams.get("postTitle") || "").trim()
      const postAuthorParam = (urlParams.get("postAuthor") || "").trim()
      const waCallParam = (urlParams.get("waCall") || "").trim()
      const waCallModeParam = urlParams.get("mode") === "audio" ? "audio" : "video"
      const waCallerNameParam = (urlParams.get("callerName") || "ConnectLn Caller").trim()
      const waCallerPhoneParam = (urlParams.get("callerPhone") || "").trim()
      const rawWaCallerAvatar = (urlParams.get("callerAvatar") || "").trim()
      const waCallerAvatarParam =
        rawWaCallerAvatar &&
        (rawWaCallerAvatar.startsWith("https://") ||
          rawWaCallerAvatar.startsWith("http://") ||
          rawWaCallerAvatar.startsWith("/"))
          ? rawWaCallerAvatar
          : undefined
      const joinCallParam = urlParams.get("joinCall") || urlParams.get("call")
      const inviteParam = urlParams.get("invite")
      const invitedEmailParam = (urlParams.get("invitedEmail") || "").trim()
      const invitedNameParam = (urlParams.get("invitedName") || "").trim()
      const invitedPhoneParam = (urlParams.get("invitedPhone") || "").trim()
      const inviterParam = (urlParams.get("inviter") || "").trim()
      const inviterHeadlineParam = (urlParams.get("inviterHeadline") || "").trim()
      const refParam = (urlParams.get("ref") || "").trim()
      const cidParam = (urlParams.get("cid") || "").trim()

      const hasSharedContentLink = Boolean(
        pulseIdParam ||
        pulseTitleParam ||
        tabParam === "pulse" ||
        tabParam === "pulserooms" ||
        videoParam ||
        plateParam ||
        postIdParam
      )

      const resolvedUrlTab =
        joinCallParam || tabParam === "vibecomms"
          ? "vibecomms"
          : tabParam === "noctissocial" || tabParam === "noctis-social" || tabParam === "noctis.social"
          ? "noctissocial"
          : tabParam === "noctisclinic" || tabParam === "noctis-clinic" || tabParam === "noctis"
          ? "noctisclinic"
          : tabParam === "docs" || tabParam === "document" || tabParam === "documents" || tabParam === "studio"
          ? "docs"
          : tabParam === "sheets" || tabParam === "sheet" || tabParam === "spreadsheet" || tabParam === "spreadsheets"
          ? "sheets"
          : tabParam === "slides" || tabParam === "slide" || tabParam === "presentation" || tabParam === "presentations" || tabParam === "decks"
          ? "slides"
          : tabParam === "sign" || tabParam === "esign" || tabParam === "esignature" || tabParam === "signature" || tabParam === "power"
          ? "sign"
          : tabParam === "invoice" || tabParam === "invoices" || tabParam === "billing" || tabParam === "ledger" || tabParam === "estimates"
          ? "invoice"
          : tabParam === "boards" || tabParam === "board" || tabParam === "kanban" || tabParam === "tasks" || tabParam === "projects"
          ? "boards"
          : tabParam === "forms" || tabParam === "form" || tabParam === "survey" || tabParam === "surveys" || tabParam === "intake"
          ? "forms"
          : tabParam === "servicedesk" || tabParam === "itsm" || tabParam === "servicenow" || tabParam === "tickets" || tabParam === "incidents"
          ? "servicedesk"
          : tabParam === "powerapps" || tabParam === "power"
          ? "powerapps"
          : pulseIdParam || pulseTitleParam || tabParam === "pulse" || tabParam === "pulserooms"
          ? "pulserooms"
          : videoParam || plateParam || postIdParam || tabParam === "home"
          ? "home"
          : tabParam === "workbusiness" || tabParam === "business" || tabParam === "rfps"
          ? "workbusiness"
          : tabParam === "accountsecurity" || tabParam === "security" || tabParam === "passkeys"
          ? "accountsecurity"
          : tabParam === "trustcenter" || tabParam === "trust"
          ? "trustcenter"
          : tabParam === "plans" || tabParam === "pricing" || tabParam === "subscription"
          ? "plans"
          : tabParam === "procurement"
          ? "procurement"
          : tabParam === "sellercenter"
          ? "sellercenter"
          : tabParam === "wallet"
          ? "wallet"
          : tabParam === "events"
          ? "events"
          : tabParam === "profile"
          ? "profile"
          : tabParam === "notifications"
          ? "notifications"
          : tabParam === "media"
          ? "media"
          : tabParam === "learning"
          ? "learning"
          : tabParam === "marketplace"
          ? "marketplace"
          : tabParam === "network"
          ? "network"
          : tabParam === "careersuite" || tabParam === "resume"
          ? "careersuite"
          : tabParam === "jobs"
          ? "jobs"
          : tabParam === "veterans"
          ? "veterans"
          : tabParam === "franchises"
          ? "franchises"
          : tabParam === "pdfstudio" || tabParam === "pdf"
          ? "pdfstudio"
          : tabParam === "messaging" || tabParam === "calendar"
          ? "messaging"
          : null

      // If a recipient opens an E-Signature request link (?tab=pdfstudio&mode=esign), route them to the isolated
      // standalone Recipient E-Sign Envelope (/connectin/pdf-studio) so they NEVER see the sender's ConnectLn sidebar or account navbar.
      const modeParam = (urlParams.get("mode") || "").trim().toLowerCase()
      const scopedParam = (urlParams.get("scoped") || "").trim()
      if (
        typeof window !== "undefined" &&
        (tabParam === "pdfstudio" || tabParam === "pdf") &&
        (modeParam === "esign" || scopedParam === "1")
      ) {
        window.location.replace(`/connectin/pdf-studio${window.location.search}`)
        return
      }

      const isInvitationLink = Boolean(
        inviteParam === "accept" ||
        invitedEmailParam ||
        invitedNameParam ||
        invitedPhoneParam ||
        inviterParam ||
        refParam ||
        cidParam
      )

      // When a user clicks an invitation link from an email/SMS, force them to authenticate on /connectin-login with a fresh profile!
      // NEVER log them in using the inviter's credentials or session.
      if (isInvitationLink && !joinCallParam && !waCallParam && !hasSharedContentLink) {
        try {
          localStorage.removeItem("connectin_user_profile")
          localStorage.removeItem("connectin_user_v1")
          localStorage.removeItem("connectin_verified")
          localStorage.removeItem("connectin_persistent_avatar_v1")
          localStorage.setItem("connectin_is_signed_out", "true")
          sessionStorage.removeItem("connectin_authenticated")
        } catch {}
        fetch("/api/connectin/auth/logout", { method: "POST" }).catch(() => {})
        window.location.replace(`/connectin-login${window.location.search}`)
        return
      }

      if (waCallParam && isMounted) {
        setActiveGlobalWhatsAppCall({
          callId: waCallParam,
          callerName: waCallerNameParam,
          callerPhone: waCallerPhoneParam || undefined,
          callerAvatar: waCallerAvatarParam,
          mode: waCallModeParam,
        })
      }

      const isBrowserReload = (() => {
        try {
          const navEntries = performance.getEntriesByType("navigation") as PerformanceNavigationTiming[]
          if (navEntries && navEntries[0]?.type === "reload") return true
          if ((performance as any)?.navigation?.type === 1) return true
        } catch {}
        return false
      })()

      if (isBrowserReload && !joinCallParam && !waCallParam && !hasSharedContentLink) {
        try {
          const cleanUrl = new URL(window.location.href)
          if (cleanUrl.searchParams.has("tab")) {
            cleanUrl.searchParams.delete("tab")
            window.history.replaceState(null, "", `${cleanUrl.pathname}${cleanUrl.search}`)
          }
          localStorage.removeItem("connectin_active_tab_v1")
        } catch {}
      }

      if (resolvedUrlTab && !isBrowserReload) {
        setActiveTab(resolvedUrlTab as any)
        if (tabParam === "calendar" && isMounted) {
          setMessagingInitialMode("calendar")
        }
      }

      const askNoctisParam = (urlParams.get("askNoctis") || "").trim()
      if (askNoctisParam && isMounted) {
        setAiInitialQuery(askNoctisParam)
        setIsAIAssistantOpen(true)
      }

      const planParam = (urlParams.get("plan") || "").trim().toLowerCase()
      const cycleParam =
        urlParams.get("cycle") === "monthly"
          ? "monthly"
          : urlParams.get("cycle") === "yearly"
          ? "yearly"
          : undefined
      const seatsRaw = Number(urlParams.get("seats"))
      const seatsParam =
        Number.isFinite(seatsRaw) && seatsRaw >= 1 ? Math.min(500, Math.round(seatsRaw)) : undefined
      if ((planParam || cycleParam || seatsParam) && isMounted) {
        setPlansInitialParams({
          planId: planParam || undefined,
          cycle: cycleParam,
          seats: seatsParam,
        })
      }

      const isSignedOut = localStorage.getItem("connectin_is_signed_out") === "true"

      // Try to get stored user profile
      const explicitUser = getExplicitStoredUser()
      // Check if user has previously verified (persistent across sessions)
      const hasVerified = localStorage.getItem("connectin_verified") === "true"

      // If an invited friend clicks a live meeting or WhatsApp call link (?joinCall=... or ?waCall=...) and has no stored account yet,
      // admit them directly into the call without blocking with a login modal!
      if ((joinCallParam || waCallParam) && (!explicitUser || isSignedOut)) {
        if (isMounted) {
          const guestName = invitedNameParam || deriveHumanNameFromEmailClient(invitedEmailParam) || "Live Call Participant"
          const guestUser = {
            ...initialCurrentUser,
            id: `guest-${Date.now().toString().slice(-5)}`,
            name: guestName,
            avatar: `https://api.dicebear.com/7.x/initials/svg?seed=${encodeURIComponent(guestName)}&backgroundColor=0a66c2`,
            headline: "Live Call Participant · ConnectLn E2EE",
          }
          setUserData(guestUser)
          setIsAuthenticated(true)
          setIsAuthModalOpen(false)
          if (joinCallParam && !waCallParam) {
            setActiveTab("vibecomms")
          }
          setHasHydrated(true)
        }
        return
      }

      // If someone opens a shared content link (Pulse card, video, or feed post), direct them straight to the content without blocking on login!
      if (hasSharedContentLink && (!explicitUser || isSignedOut)) {
        if (isMounted) {
          setUserData(NEUTRAL_UNAUTHENTICATED_USER)
          setIsAuthenticated(true)
          setIsAuthModalOpen(false)
          if (resolvedUrlTab) {
            setActiveTab(resolvedUrlTab as any)
          }
          setHasHydrated(true)
        }
        return
      }

      // If explicitly signed out, ensure neutral identity and redirect cleanly to the ConnectLn 360 Portal
      if (isSignedOut) {
        if (isMounted) {
          setUserData(NEUTRAL_UNAUTHENTICATED_USER)
          setIsAuthenticated(false)
          setHasHydrated(true)
          if (typeof window !== "undefined") {
            window.location.replace("/connectin-portal")
          }
        }
        return
      }

      if (explicitUser) {
        // Full profile in localStorage — hydrate immediately and lock Home enclave to the user's registered profession
        if (isMounted) {
          setIsAuthenticated(true)
          setUserData(explicitUser)
          if (explicitUser.professionEnclave) {
            setSelectedEnclaves([explicitUser.professionEnclave])
          }
          const savedPosts = loadStoredPosts(explicitUser)
          const savedConnections = loadStoredConnections()
          const savedRoute = loadStoredSessionRoute()
          if (savedPosts && savedPosts.length > 0) setPosts(savedPosts)
          if (savedConnections && savedConnections.length > 0) setSuggestedPeople(savedConnections)
          if (!isBrowserReload && resolvedUrlTab && (resolvedUrlTab !== 'adminiam' || isSuperAdminUser(explicitUser))) {
            setActiveTab(resolvedUrlTab as any)
          } else {
            setActiveTab('home')
          }
          if (savedRoute.workspace) setActiveWorkspace(savedRoute.workspace)
          setHasHydrated(true)
        }
        // Silently refresh from server — match by email, userId, or name so 2FA name/profession commits from /connectin/profile-settings sync immediately!
        try {
          const bgCtrl = new AbortController()
          const bgTid = window.setTimeout(() => bgCtrl.abort(), 3000)
          const meRes = await fetch("/api/connectin/auth/me", { cache: "no-store", signal: bgCtrl.signal })
          window.clearTimeout(bgTid)
          if (meRes.ok && isMounted) {
            const meData = await meRes.json()
            if (meData.authenticated && meData.profile) {
              if (meData.session?.sessionId) {
                setActiveSession(
                  ensureActiveClientSession({
                    sessionId: meData.session.sessionId,
                    feedSeed: meData.session.feedSeed,
                    userId: meData.user?.id || meData.profile?.userId,
                    email: meData.user?.email || meData.profile?.email,
                    createdAt: meData.session.createdAt,
                  })
                )
              }
              const latestExplicit = getExplicitStoredUser() || explicitUser
              const explicitEmail = ((latestExplicit as any)?.email || "").toLowerCase().trim()
              const serverEmail = (meData.profile.email || meData.user?.email || "").toLowerCase().trim()
              const explicitId = String((latestExplicit as any)?.id || (latestExplicit as any)?.userId || "").trim()
              const serverId = String(meData.profile.userId || meData.user?.id || "").trim()
              const explicitName = (latestExplicit.name || "").toLowerCase().trim()
              const serverName = (meData.profile.name || "").toLowerCase().trim()
              const isSameAccount = Boolean(
                (explicitEmail && serverEmail && explicitEmail === serverEmail) ||
                (explicitId && serverId && explicitId === serverId) ||
                (explicitName && serverName && explicitName === serverName)
              )
              if (isSameAccount) {
                const resolvedName = (meData.profile.name && meData.profile.name.trim()) || latestExplicit.name
                const isAdmin = isSuperAdminUser({ name: resolvedName, email: serverEmail || explicitEmail })
                const persistentCustomAvatar = loadPersistentAvatar({
                  id: serverId || explicitId || explicitUser.id,
                  email: serverEmail || explicitEmail,
                  name: resolvedName,
                })
                const preferredAvatar =
                  persistentCustomAvatar ||
                  (latestExplicit.avatar && !latestExplicit.avatar.includes("api.dicebear.com") ? latestExplicit.avatar : "") ||
                  (meData.profile.avatar && !meData.profile.avatar.includes("api.dicebear.com") ? meData.profile.avatar : "") ||
                  latestExplicit.avatar ||
                  meData.profile.avatar
                const refreshed: UserProfile = {
                  ...latestExplicit,
                  ...meData.profile,
                  name: resolvedName,
                  email: serverEmail || explicitEmail,
                  id: serverId || explicitId || explicitUser.id,
                  headline: meData.profile.headline || latestExplicit.headline,
                  location: meData.profile.location || latestExplicit.location,
                  about: meData.profile.about || latestExplicit.about,
                  professionId: meData.profile.professionId || latestExplicit.professionId,
                  profession: meData.profile.profession || latestExplicit.profession,
                  professionCategory: meData.profile.professionCategory || latestExplicit.professionCategory,
                  professionEnclave: meData.profile.professionEnclave || latestExplicit.professionEnclave,
                  role: isAdmin ? "admin" : "personal",
                  roles: isAdmin ? ["SUPER_ADMIN"] : ["NORMAL_USER"],
                  avatar: preferredAvatar,
                  coverImage:
                    latestExplicit.coverImage && !latestExplicit.coverImage.includes("photo-1550751827-4bd374c3f58b")
                      ? latestExplicit.coverImage
                      : meData.profile.coverImage || latestExplicit.coverImage,
                }
                const profSwitched = Boolean(
                  (meData.profile.professionId && meData.profile.professionId !== latestExplicit.professionId) ||
                  (meData.profile.professionEnclave && meData.profile.professionEnclave !== latestExplicit.professionEnclave)
                )
                saveStoredUser(refreshed)
                setUserData(refreshed)
                if (profSwitched) {
                  try {
                    localStorage.removeItem("connectin_posts_v1")
                    localStorage.removeItem("connectln_harvested_media_v1")
                  } catch {}
                  if (refreshed.professionEnclave) {
                    setSelectedEnclaves([refreshed.professionEnclave])
                  }
                  setPosts(loadStoredPosts(refreshed))
                }
              }
            }
          }
        } catch (e) { /* silent */ }
        return
      }

      if (hasVerified) {
        // User has signed in before but localStorage profile is missing — hydrate real credentials from /api/connectin/auth/me with strict 2.2s timeout
        try {
          const verifiedCtrl = new AbortController()
          const verifiedTid = window.setTimeout(() => verifiedCtrl.abort(), 2200)
          const meRes = await fetch("/api/connectin/auth/me", {
            cache: "no-store",
            signal: verifiedCtrl.signal,
          })
          window.clearTimeout(verifiedTid)
          if (meRes.ok && isMounted) {
            const meData = await meRes.json()
            if (meData.authenticated && meData.profile) {
              if (meData.session?.sessionId) {
                setActiveSession(
                  ensureActiveClientSession({
                    sessionId: meData.session.sessionId,
                    feedSeed: meData.session.feedSeed,
                    userId: meData.user?.id || meData.profile?.userId,
                    email: meData.user?.email || meData.profile?.email,
                    createdAt: meData.session.createdAt,
                  })
                )
              }
              const latestExplicit = getExplicitStoredUser()
              const resolvedName =
                latestExplicit?.name ||
                meData.profile.name ||
                (meData.user?.email ? String(meData.user.email).split("@")[0] : "Verified Member")
              const resolvedEmail =
                (latestExplicit as any)?.email || meData.profile.email || meData.user?.email || ""
              const resolvedEnclave =
                latestExplicit?.professionEnclave || meData.profile.professionEnclave || "trades_construction"
              const persistentCustomAvatar = loadPersistentAvatar({
                id: meData.profile.userId || meData.user?.id,
                email: resolvedEmail,
                name: resolvedName,
              })
              const profile: UserProfile = {
                ...meData.profile,
                ...(latestExplicit || {}),
                name: resolvedName,
                email: resolvedEmail,
                phone: (latestExplicit as any)?.phone || meData.profile.phone || meData.user?.phone || "",
                id: meData.profile.userId || meData.user?.id || latestExplicit?.id || `USR-${Date.now()}`,
                headline:
                  latestExplicit?.headline ||
                  meData.profile.headline ||
                  `${meData.profile.profession || "Verified Professional"} · ConnectLn Member`,
                avatar:
                  persistentCustomAvatar ||
                  (latestExplicit?.avatar && !latestExplicit.avatar.includes("api.dicebear.com")
                    ? latestExplicit.avatar
                    : "") ||
                  (meData.profile.avatar && !meData.profile.avatar.includes("api.dicebear.com")
                    ? meData.profile.avatar
                    : "") ||
                  generatePersonalSignatureAvatar({
                    name: resolvedName,
                    email: resolvedEmail,
                    professionEnclave: resolvedEnclave,
                  }),
                coverImage:
                  latestExplicit?.coverImage ||
                  meData.profile.coverImage ||
                  "https://images.unsplash.com/photo-1513694203232-719a280e022f?w=1200&auto=format&fit=crop&q=80",
              }
              saveStoredUser(profile)
              setUserData(getExplicitStoredUser() || profile)
              setIsAuthenticated(true)
              if (!isBrowserReload && resolvedUrlTab) {
                setActiveTab(resolvedUrlTab as any)
              } else {
                setActiveTab('home')
              }
              setHasHydrated(true)
              return
            }
          }
          // Server session not found and no localStorage user profile — clear stale verified flag and redirect to login
          if (isMounted) {
            localStorage.removeItem("connectin_verified")
            setUserData(NEUTRAL_UNAUTHENTICATED_USER)
            setIsAuthenticated(false)
            setHasHydrated(true)
            if (typeof window !== "undefined") {
              window.location.replace("/connectin-login")
            }
          }
        } catch {
          if (isMounted) {
            localStorage.removeItem("connectin_verified")
            setUserData(NEUTRAL_UNAUTHENTICATED_USER)
            setIsAuthenticated(false)
            setHasHydrated(true)
            if (typeof window !== "undefined") {
              window.location.replace("/connectin-login")
            }
          }
        }
        return
      }

      // Check server session cleanly with a fast 2.2s cap so fresh visits never stall on the loading screen
      try {
        const controller = new AbortController()
        const timeoutId = setTimeout(() => controller.abort(), 2200)
        const meRes = await fetch("/api/connectin/auth/me", {
          cache: "no-store",
          signal: controller.signal,
        })
        clearTimeout(timeoutId)
        if (meRes.ok && isMounted) {
          const meData = await meRes.json()
          if (meData.authenticated && meData.profile) {
            if (meData.session?.sessionId) {
              setActiveSession(
                ensureActiveClientSession({
                  sessionId: meData.session.sessionId,
                  feedSeed: meData.session.feedSeed,
                  userId: meData.user?.id || meData.profile?.userId,
                  email: meData.user?.email || meData.profile?.email,
                  createdAt: meData.session.createdAt,
                })
              )
            }
            localStorage.removeItem("connectin_is_signed_out")
            const latestExplicit = getExplicitStoredUser()
            const resolvedName =
              latestExplicit?.name ||
              meData.profile.name ||
              (meData.user?.email ? String(meData.user.email).split("@")[0] : "Verified Member")
            const resolvedEmail =
              (latestExplicit as any)?.email || meData.profile.email || meData.user?.email || ""
            const resolvedEnclave =
              latestExplicit?.professionEnclave || meData.profile.professionEnclave || "trades_construction"
            const persistentCustomAvatar = loadPersistentAvatar({
              id: meData.profile.userId || meData.user?.id,
              email: resolvedEmail,
              name: resolvedName,
            })
            const profile: UserProfile = {
              ...meData.profile,
              ...(latestExplicit || {}),
              name: resolvedName,
              email: resolvedEmail,
              phone: (latestExplicit as any)?.phone || meData.profile.phone || meData.user?.phone || "",
              id: meData.profile.userId || meData.user?.id || latestExplicit?.id || `USR-${Date.now()}`,
              headline:
                latestExplicit?.headline ||
                meData.profile.headline ||
                `${meData.profile.profession || "Verified Professional"} · ConnectLn Member`,
              avatar:
                persistentCustomAvatar ||
                (latestExplicit?.avatar && !latestExplicit.avatar.includes("api.dicebear.com")
                  ? latestExplicit.avatar
                  : "") ||
                (meData.profile.avatar && !meData.profile.avatar.includes("api.dicebear.com")
                  ? meData.profile.avatar
                  : "") ||
                generatePersonalSignatureAvatar({
                  name: resolvedName,
                  email: resolvedEmail,
                  professionEnclave: resolvedEnclave,
                }),
              coverImage:
                latestExplicit?.coverImage ||
                meData.profile.coverImage ||
                "https://images.unsplash.com/photo-1513694203232-719a280e022f?w=1200&auto=format&fit=crop&q=80",
            }
            saveStoredUser(profile)
            const storedAfterSave = getExplicitStoredUser() || profile
            setUserData(storedAfterSave)
            if (storedAfterSave.professionEnclave) {
              setSelectedEnclaves([storedAfterSave.professionEnclave])
            }
            setIsAuthenticated(true)
            setHasHydrated(true)
            if (!isBrowserReload && resolvedUrlTab && (resolvedUrlTab !== 'adminiam' || isSuperAdminUser(storedAfterSave))) {
              setActiveTab(resolvedUrlTab as any)
            } else {
              setActiveTab('home')
            }
            const savedPosts = loadStoredPosts(storedAfterSave)
            const savedConnections = loadStoredConnections()
            if (savedPosts && savedPosts.length > 0) setPosts(savedPosts)
            if (savedConnections && savedConnections.length > 0) setSuggestedPeople(savedConnections)
            return
          }
        }
      } catch (e) {
        console.warn("[Auth] /me check:", e)
      }

      // Require sign-in on fresh APK/device/browser visits without an active session
      if (isMounted) {
        setUserData(NEUTRAL_UNAUTHENTICATED_USER)
        setIsAuthenticated(false)
        setHasHydrated(true)
        if (typeof window !== "undefined") {
          window.location.replace("/connectin-login")
        }
      }
      } catch (fatalAuthErr) {
        console.warn("[Auth] Hydration recovery triggered:", fatalAuthErr)
        if (isMounted) {
          const fallbackUser = getExplicitStoredUser()
          if (fallbackUser && localStorage.getItem("connectin_is_signed_out") !== "true") {
            setUserData(fallbackUser)
            setIsAuthenticated(true)
            setHasHydrated(true)
          } else {
            setUserData(NEUTRAL_UNAUTHENTICATED_USER)
            setIsAuthenticated(false)
            setHasHydrated(true)
            if (typeof window !== "undefined") {
              window.location.replace("/connectin-login")
            }
          }
        }
      } finally {
        window.clearTimeout(hydrationFailsafeTimer)
      }
    }

    initializeAuth()
    return () => {
      isMounted = false
      window.clearTimeout(hydrationFailsafeTimer)
    }
  }, [router])

  // Direct Deep-Link Handler for Shared Feed Posts (?postId=...) & Embedded Power Apps Post Bridge
  useEffect(() => {
    if (typeof window === "undefined") return
    const urlParams = new URLSearchParams(window.location.search)
    const sharedPostId = (urlParams.get("postId") || "").trim()
    const sharedPostTitle = (urlParams.get("postTitle") || urlParams.get("compose") || "").trim()
    const sharedPostAuthor = (urlParams.get("postAuthor") || "").trim()
    const sharedVideoId = (urlParams.get("video") || "").trim()
    const sharedImageUrl = (urlParams.get("postImage") || "").trim()

    if (sharedPostId || sharedPostTitle) {
      const effectivePostId = sharedPostId || `user_post_keepsake_${Date.now()}`
      setActiveTab("home")
      setPosts((prev) => {
        const existing = prev.find((p) => p.id === effectivePostId)
        if (existing) {
          return [existing, ...prev.filter((p) => p.id !== effectivePostId)]
        }
        if (!sharedPostTitle) return prev
        const constructedPost: Post = {
          id: effectivePostId,
          isUserCreated: true,
          author: {
            name: sharedPostAuthor || "ConnectLn Keepsake",
            headline: "Shared via ConnectLn Keepsake Studio",
            avatar: generatePersonalSignatureAvatar(sharedPostAuthor || "ConnectLn Keepsake"),
            isVerified: true,
            connectionDegree: "1st",
          },
          timestamp: "Just now · 🌐",
          visibility: "Public",
          content: sharedPostTitle,
          hashtags: ["ConnectLnKeepsake", "Celebration"],
          postType: "standard",
          likes: 1,
          commentsCount: 0,
          reposts: 0,
          stats: {
            likesCount: 1,
            commentsCount: 0,
            repostsCount: 0,
            reactionsBreakdown: {
              like: 1,
              celebrate: 0,
              support: 0,
              love: 0,
              insightful: 0,
              funny: 0,
            },
          },
          userReaction: null,
          isSaved: false,
          comments: [],
          media: sharedVideoId
            ? {
                type: "video",
                url: `https://www.youtube.com/watch?v=${sharedVideoId}`,
                youtubeId: sharedVideoId,
                title: sharedPostTitle,
              }
            : sharedImageUrl
            ? {
                type: "image",
                url: sharedImageUrl,
                title: sharedPostTitle.split("\n")[0] || "ConnectLn Keepsake Card",
              }
            : undefined,
        }
        const updated = [constructedPost, ...prev]
        saveStoredPosts(updated)
        return updated
      })

      setTimeout(() => {
        const el = document.getElementById(`connectln-post-${effectivePostId}`)
        if (el) {
          el.scrollIntoView({ behavior: "smooth", block: "center" })
        } else {
          window.scrollTo({ top: 0, behavior: "smooth" })
        }
      }, 350)
    }

    const handlePowerAppMessage = (event: MessageEvent) => {
      const data = event?.data
      if (!data || typeof data !== "object") return
      if (
        data.type === "CONNECTLN_KEEPSAKE_CARD_PUBLISHED" ||
        data.type === "CONNECTLN_OPEN_FEED"
      ) {
        const card = data.card || {}
        const incomingPost = data.post
        const postId = String(
          incomingPost?.id || card?.id || data.postId || `user_post_keepsake_${Date.now()}`
        ).trim()
        const caption = String(
          incomingPost?.content || card?.caption || card?.message || ""
        ).trim()
        const sender = String(
          incomingPost?.author?.name || card?.senderName || userData?.name || "ConnectLn Keepsake"
        ).trim()
        const imageUrl = String(
          incomingPost?.media?.url || card?.imageUrl || ""
        ).trim()

        if (caption || imageUrl) {
          setPosts((prev) => {
            const existing = prev.find((p) => p.id === postId)
            if (existing) {
              return [existing, ...prev.filter((p) => p.id !== postId)]
            }
            const newCardPost: Post = {
              id: postId,
              isUserCreated: true,
              feedCategory: "for_you",
              feedSubCategory: "All",
              author: {
                id: userData?.id || "USR-KEEPSAKE",
                name: sender,
                headline: card?.occasion
                  ? `${card.occasion} · ConnectLn Keepsake Studio`
                  : "ConnectLn Keepsake Studio",
                avatar:
                  userData?.avatar ||
                  generatePersonalSignatureAvatar(sender),
                isVerified: true,
                connectionDegree: "You",
              },
              timestamp: "Just now · 🌐",
              visibility: "Public",
              content: caption || `${card?.title || "Keepsake Card"}`,
              hashtags: ["ConnectLnKeepsake", "Celebration"],
              postType: "standard",
              media: imageUrl
                ? {
                    type: "image",
                    url: imageUrl,
                    title: String(card?.title || "ConnectLn Keepsake Card"),
                  }
                : undefined,
              stats: {
                likesCount: 1,
                commentsCount: 0,
                repostsCount: 0,
                reactionsBreakdown: {
                  like: 0,
                  celebrate: 1,
                  support: 0,
                  love: 0,
                  insightful: 0,
                  funny: 0,
                },
              },
              userReaction: "celebrate",
              comments: [],
            }
            const next = [newCardPost, ...prev]
            saveStoredPosts(next)
            return next
          })
        }

        if (data.type === "CONNECTLN_OPEN_FEED") {
          setActiveTab("home")
          setActiveFeedCategory("for_you")
          setActiveFeedSubCategory("All")
          setFeedTypeFilter("all")
          setSelectedTagFilter(null)
          setSearchQuery("")
          setTimeout(() => {
            const el = document.getElementById(`connectln-post-${postId}`)
            if (el) {
              el.scrollIntoView({ behavior: "smooth", block: "center" })
            } else {
              window.scrollTo({ top: 0, behavior: "smooth" })
            }
          }, 150)
        }
      }
    }

    window.addEventListener("message", handlePowerAppMessage)
    return () => window.removeEventListener("message", handlePowerAppMessage)
  }, [userData?.avatar, userData?.id, userData?.name])

  // Hard guard: Normal users must never land on the adminiam tab
  const [focusedLearnLessonId, setFocusedLearnLessonId] = useState<string | null>(null)
  const [focusedLearnCategory, setFocusedLearnCategory] = useState<any>(null)

  useEffect(() => {
    if (activeTab === 'adminiam' && !isSuperAdminUser(userData)) {
      setActiveTab('home')
    }
  }, [activeTab, userData])

  // Sign out handler: Completely signs out and redirects to the ConnectLn 360 Portal
  const handleSignOut = async () => {
    trackUserActivity({
      actionType: 'USER_LOGOUT',
      actionLabel: 'Signed Out of Session',
      category: 'auth',
      targetTitle: 'ConnectLn Session',
      details: `Signed out from ${userData?.name || 'ConnectLn'}`
    })
    try {
      await fetch("/api/connectin/auth/logout", { method: "POST" })
    } catch (e) {
      // ignore
    }
    if (typeof window !== "undefined") {
      localStorage.removeItem("connectin_user_profile")
      localStorage.removeItem("connectin_user_v1")
      localStorage.removeItem("connectin_session_route")
      localStorage.removeItem("connectin_active_tab_v1")
      localStorage.removeItem("connectin_verified")
      sessionStorage.removeItem("connectin_authenticated")
      clearConnectLnSession()
      clearActiveClientSession()
      setActiveSession(null)
      setActiveSessionId("")
      localStorage.setItem("connectin_is_signed_out", "true")
      setIsAuthenticated(false)
      window.location.replace("/connectin-portal")
    }
  }

  // Persist state changes
  useEffect(() => {
    if (hasHydrated && isAuthenticated) {
      saveStoredPosts(posts)
    }
  }, [posts, hasHydrated, isAuthenticated])

  useEffect(() => {
    if (hasHydrated && isAuthenticated) {
      saveStoredUser(userData)
    }
  }, [userData, hasHydrated, isAuthenticated])

  // Automatically sync the user's active enclave and profession-tiered videos/stories to the profession selected at login
  useEffect(() => {
    if (!userData) return
    const resolvedProf = resolveProfessionForUser(userData)
    const targetEnclave = resolvedProf?.enclaveId || userData.professionEnclave
    if (targetEnclave) {
      setSelectedEnclaves([targetEnclave])
    }

    const tieredPosts = buildProfessionTieredFeedPosts({
      ...userData,
      professionId: resolvedProf?.id || userData.professionId,
      profession: userData.profession || resolvedProf?.title,
      professionEnclave: targetEnclave
    })
    if (!tieredPosts || tieredPosts.length === 0) return

    setPosts(prev => {
      const firstExisting = prev.find(p => p.id === 'post_dstrike_wheel_masterclass')
      const hasWrongEnclaveCatalog = prev.some(
        p =>
          p.id?.startsWith('post_prof_video_catalog_') &&
          targetEnclave &&
          p.professionEnclave &&
          p.professionEnclave !== targetEnclave
      )
      if (
        !hasWrongEnclaveCatalog &&
        firstExisting &&
        firstExisting.professionId === tieredPosts[0].professionId &&
        firstExisting.media?.youtubeId === tieredPosts[0].media?.youtubeId &&
        prev.some(p => p.id === tieredPosts[1]?.id)
      ) {
        return prev
      }

      const isUserCreatedPost = (p: Post) =>
        Boolean(
          p &&
            (p.isUserCreated ||
              p.id?.startsWith('user_post_') ||
              p.id?.startsWith('post_story_share_') ||
              (p.author?.connectionDegree === 'You' &&
                !p.isProfessionTiered &&
                p.id !== 'post_dstrike_wheel_masterclass' &&
                !p.id?.startsWith('post_prof_') &&
                p.id !== 'post_poll_1'))
        )

      const userCreatedInPrev = prev.filter(isUserCreatedPost)
      const userCreatedIds = new Set(userCreatedInPrev.map(p => p.id))
      const tieredIds = new Set(tieredPosts.map(tp => tp.id))
      const cleanedPrev = prev.filter(p => {
        if (userCreatedIds.has(p.id)) return false
        if (p.id === 'post_dstrike_wheel_masterclass') return false
        if (p.id.startsWith('post_prof_')) return false
        if (p.id.startsWith('post_editorial_photo_')) return false
        if (p.id.startsWith('post_lbd_')) return false
        if (p.media?.serialPlate?.startsWith('CLN-LBD')) return false
        if (tieredIds.has(p.id)) return false
        return true
      })

      return [...userCreatedInPrev, ...tieredPosts, ...cleanedPrev]
    })
  }, [
    userData?.id,
    userData?.name,
    userData?.headline,
    userData?.avatar,
    userData?.professionId,
    userData?.profession,
    userData?.professionEnclave
  ])

  useEffect(() => {
    if (hasHydrated && isAuthenticated) {
      saveStoredConnections(suggestedPeople)
    }
  }, [suggestedPeople, hasHydrated, isAuthenticated])

  // Sync live registered users from database into suggested network & push active user heartbeat globally
  useEffect(() => {
    let isMounted = true

    const syncLiveUsers = async () => {
      try {
        // 1. Fire non-blocking heartbeat push of current user + local accounts (preserving compact real avatars)
        if (
          isAuthenticated === true &&
          userData &&
          userData.name &&
          userData.id !== "guest_unauthenticated" &&
          !String(userData.id || "").startsWith("guest-")
        ) {
          const clientTimezone =
            typeof Intl !== "undefined" ? Intl.DateTimeFormat().resolvedOptions().timeZone : undefined
          const crispAvatar = await resolveAndCompressLocalCallerAvatar(userData, 60000).catch(
            () => undefined
          )
          const cloudCompactAvatar =
            crispAvatar && crispAvatar.startsWith("data:") && crispAvatar.length > 6500
              ? (await compressAvatarForCallSignal(crispAvatar, 6500).catch(() => undefined)) ||
                undefined
              : crispAvatar
          const localDir = loadStoredAdminUsers()
            .slice(0, 8)
            .map((bu) => ({
              ...bu,
              avatar:
                bu.avatar &&
                !isPlaceholderCallAvatar(bu.avatar) &&
                (!bu.avatar.startsWith("data:") || bu.avatar.length <= 6500)
                  ? bu.avatar
                  : undefined,
            }))
          const safeAvatar =
            cloudCompactAvatar ||
            (userData.avatar &&
            !isPlaceholderCallAvatar(userData.avatar) &&
            (!userData.avatar.startsWith("data:") || userData.avatar.length <= 6500)
              ? userData.avatar
              : `https://api.dicebear.com/7.x/initials/svg?seed=${encodeURIComponent(userData.name)}&backgroundColor=0a66c2`)

          const linkedPhone = (userData as any).phone || getMyLinkedConnectLnPhone()
          if (crispAvatar && linkedPhone) {
            fetch("/api/connectin/calls/whatsapp", {
              method: "POST",
              headers: { "Content-Type": "application/json" },
              body: JSON.stringify({
                action: "register",
                phone: linkedPhone,
                name: userData.name,
                email: userData.email,
                avatar: crispAvatar,
                headline: userData.headline,
              }),
            }).catch(() => {})
          }

          const localActs = loadStoredUserActivityLogs()
            .slice(0, 12)
            .map(act => ({
              ...act,
              userAvatar:
                act.userAvatar && !act.userAvatar.startsWith("data:")
                  ? act.userAvatar
                  : safeAvatar
            }))

          fetch("/api/connectin/users", {
            method: "PUT",
            headers: { "Content-Type": "application/json" },
            body: JSON.stringify({
              id: userData.id,
              userId: (userData as any).userId || userData.id,
              email: (userData as any).email,
              name: userData.name,
              role: (userData as any).role || "personal",
              headline: userData.headline,
              avatar: safeAvatar,
              coverImage: userData.coverImage && !userData.coverImage.startsWith("data:") ? userData.coverImage : undefined,
              location: userData.location,
              about: userData.about,
              skills: Array.isArray(userData.skills)
                ? userData.skills.map((s: any) => (typeof s === "string" ? s : s?.name)).filter(Boolean)
                : [],
              profession: userData.profession,
              professionId: userData.professionId,
              professionCategory: userData.professionCategory,
              professionEnclave: userData.professionEnclave,
              authProvider: (userData as any).authProvider || "Active Session",
              clientTimezone,
              batchUsers: localDir,
              batchActivities: localActs
            })
          }).catch(() => {})
        }

        // 2. Immediately pull all globally synced users from Cloud Sync Map
        const res = await fetch("/api/connectin/users", { cache: "no-store" })
        if (res.ok && isMounted) {
          const data = await res.json()
          if (data.success && Array.isArray(data.users)) {
            const seenLiveIds = new Set<string>()
            const seenLiveNames = new Set<string>()
            const liveSuggested: SuggestedConnection[] = []

            for (const u of data.users) {
              if (!u || !u.name) continue
              const normName = String(u.name).toLowerCase().trim()
              if (
                u.id === userData?.id ||
                normName === String(userData?.name || "").toLowerCase().trim() ||
                seenLiveNames.has(normName)
              ) {
                continue
              }
              seenLiveNames.add(normName)
              const uniqueId = seenLiveIds.has(u.id)
                ? `${u.id}_${normName.replace(/[^a-z0-9]/g, "")}`
                : u.id || `USR_${normName.replace(/[^a-z0-9]/g, "")}`
              seenLiveIds.add(uniqueId)

              const prof = u.professionId ? findProfessionById(u.professionId) : undefined
              const enclaveId = u.professionEnclave || prof?.enclaveId
              const enclave = enclaveId ? findEnclaveById(enclaveId) : undefined

              // Normalize skills strictly to string[] so capabilities never contains objects
              const normalizedRawSkills: string[] = Array.isArray(u.skills)
                ? u.skills
                    .map((s: any) => (typeof s === "string" ? s : s?.name ? String(s.name) : ""))
                    .filter(Boolean)
                : []

              const userSkills: string[] =
                normalizedRawSkills.length > 0
                  ? normalizedRawSkills
                  : prof?.typicalSkills && prof.typicalSkills.length > 0
                  ? prof.typicalSkills
                  : enclave?.skills && enclave.skills.length > 0
                  ? enclave.skills.slice(0, 4)
                  : ["Technical Architecture", "Domain Security", "Zero Trust", "Compliance"]

              const enclaveBadge = enclave ? `${enclave.icon} ${enclave.shortName} Enclave` : "✓ Verified Member"
              const cleanAvatar =
                u.avatar &&
                !u.avatar.startsWith("data:image/svg+xml") &&
                !isForeignPersonaAvatar(u.avatar, { name: u.name, email: u.email })
                  ? u.avatar
                  : `https://api.dicebear.com/7.x/initials/svg?seed=${encodeURIComponent(u.name)}&backgroundColor=0a66c2`

              liveSuggested.push({
                id: uniqueId,
                name: u.name,
                email: u.email || "",
                headline: u.headline || `${u.profession || "Specialist"} · ConnectLn Verified Network`,
                avatar: cleanAvatar,
                mutualConnections: 14,
                capabilities: userSkills.slice(0, 4).map(String),
                verifiedBadges: [enclaveBadge, "✓ 2FA Active"],
                circle: enclave ? `${enclave.icon} ${enclave.name}` : "ConnectLn Verified Network",
                matchScore: 96,
                isConnected: false,
                isPending: false
              })
            }

            setSuggestedPeople(prev => {
              const liveMap = new Map(liveSuggested.map(p => [p.id, p]))
              const liveNameMap = new Map(liveSuggested.map(p => [p.name.toLowerCase().trim(), p]))

              // Upgrade any existing connections with fresh profession data & sanitized string capabilities
              const updatedPrev = prev.map(p => {
                const fresh = liveMap.get(p.id) || liveNameMap.get(p.name.toLowerCase().trim())
                const safePrevCaps = Array.isArray(p.capabilities)
                  ? p.capabilities.map((c: any) => (typeof c === "string" ? c : String(c?.name || c || ""))).filter(Boolean)
                  : []
                if (fresh) {
                  return {
                    ...p,
                    headline: fresh.headline,
                    avatar: fresh.avatar || p.avatar,
                    capabilities: fresh.capabilities,
                    verifiedBadges: fresh.verifiedBadges,
                    circle: fresh.circle
                  }
                }
                return {
                  ...p,
                  capabilities: safePrevCaps
                }
              })

              const existingIds = new Set(updatedPrev.map(p => p.id))
              const existingNames = new Set(updatedPrev.map(p => p.name.toLowerCase().trim()))
              const freshUnseen = liveSuggested.filter(
                p => !existingIds.has(p.id) && !existingNames.has(p.name.toLowerCase().trim())
              )
              const merged = [...freshUnseen, ...updatedPrev]
              saveStoredConnections(merged)
              return merged
            })
          }
        }
      } catch (err) {
        console.warn("[Network] Failed to sync live users:", err)
      }
    }

    syncLiveUsers()
    return () => { isMounted = false }
  }, [userData?.id, userData?.email, userData?.name, userData?.avatar])

  // Open any clicked member's full Workspace & Identity
  const handleInspectMember = (memberInput: any) => {
    if (!memberInput) return
    const targetName = String(memberInput.name || "").trim()
    if (!targetName) return

    try {
      // If the user clicked on their own name/card, open their own workspace
      if (
        targetName.toLowerCase() === String(userData.name || "").toLowerCase().trim() ||
        (memberInput.id && memberInput.id === userData.id)
      ) {
        setInspectedMember(null)
        setActiveTab("profile")
        if (typeof window !== "undefined") window.scrollTo({ top: 0, behavior: "smooth" })
        return
      }

      const adminMatches = loadStoredAdminUsers()
      const matchedDir = adminMatches.find(
        a => a.name.toLowerCase().trim() === targetName.toLowerCase()
      )
      const matchedSuggested = suggestedPeople.find(
        s => s.name.toLowerCase().trim() === targetName.toLowerCase() || (memberInput.id && s.id === memberInput.id)
      )

      const rawHeadline = String(
        memberInput.headline ||
        memberInput.role ||
        matchedSuggested?.headline ||
        matchedDir?.headline ||
        "Verified Specialist · ConnectLn Network"
      )

      const rawCapabilities: string[] = (
        memberInput.capabilities ||
        (Array.isArray(memberInput.skills) ? memberInput.skills : matchedSuggested?.capabilities) ||
        []
      )
        .map((s: any) => (typeof s === "string" ? s : s?.name ? String(s.name) : ""))
        .filter(Boolean)

      const rawBadges: string[] = (
        memberInput.verifiedBadges || matchedSuggested?.verifiedBadges || []
      )
        .map((b: any) => String(b || ""))
        .filter(Boolean)

      const safeMemberEmail = `${targetName.toLowerCase().replace(/[^a-z0-9]/g, ".")}@connectin.app`
      const detectionText = `${rawHeadline} ${rawCapabilities.join(" ")} ${rawBadges.join(" ")} ${memberInput.circle || ""} ${matchedDir?.organization || ""}`

      const baseDetected = createUniqueUserProfile({
        id: memberInput.id || matchedSuggested?.id || matchedDir?.id || `member_${targetName.toLowerCase().replace(/[^a-z0-9]/g, "_")}`,
        name: targetName,
        email: safeMemberEmail,
        headline: detectionText,
        profession: memberInput.profession || undefined,
        location: memberInput.location || matchedDir?.location
      })

      const enclaveDef = baseDetected.professionEnclave ? findEnclaveById(baseDetected.professionEnclave) : undefined
      const cleanProfessionTitle =
        memberInput.profession ||
        baseDetected.profession ||
        rawHeadline.split("·")[0]?.split("@")[0]?.trim() ||
        "Verified Specialist"

      const rawSkillsSource =
        rawCapabilities.length > 0
          ? rawCapabilities
          : Array.isArray(baseDetected.skills)
          ? baseDetected.skills
          : ["Domain Architecture", "Verified Execution", "Zero Trust", "Strategic Leadership"]

      const resolvedSkills = rawSkillsSource.map((item: any, idx: number) => {
        const skillName = typeof item === "string" ? item : String(item?.name || "Verified Competency")
        return {
          name: skillName,
          endorsements: typeof item === "object" && item?.endorsements ? Number(item.endorsements) : Math.max(18, 52 - idx * 5),
          endorsers:
            typeof item === "object" && Array.isArray(item?.endorsers)
              ? item.endorsers
              : ["Verified Peer Network", "ConnectLn Guild"]
        }
      })

      const resolvedCompany =
        memberInput.company ||
        memberInput.org ||
        matchedDir?.organization ||
        (rawHeadline.includes("@") ? rawHeadline.split("@")[1]?.split("·")[0]?.trim() : "") ||
        enclaveDef?.name ||
        "ConnectLn Verified Enterprise"

      const resolvedLocation =
        memberInput.location ||
        matchedDir?.location ||
        baseDetected.location ||
        "United States · Verified Enclave"

      const candidateAvatar =
        memberInput.avatar ||
        matchedSuggested?.avatar ||
        matchedDir?.avatar ||
        ""

      const safeAvatar =
        candidateAvatar &&
        !candidateAvatar.startsWith("data:image/svg+xml") &&
        !isForeignPersonaAvatar(candidateAvatar, { name: targetName, email: safeMemberEmail })
          ? candidateAvatar
          : `https://api.dicebear.com/7.x/initials/svg?seed=${encodeURIComponent(targetName)}&backgroundColor=0a66c2`

      const memberProfile: UserProfile = {
        ...baseDetected,
        id: memberInput.id || matchedSuggested?.id || matchedDir?.id || baseDetected.id,
        name: targetName,
        headline: rawHeadline,
        profession: cleanProfessionTitle,
        avatar: safeAvatar,
        coverImage:
          memberInput.coverImage ||
          matchedSuggested?.coverImage ||
          baseDetected.coverImage ||
          "https://images.unsplash.com/photo-1486406146926-c627a92ad1ab?w=1200&auto=format&fit=crop&q=80",
        location: resolvedLocation,
        connectionsCount: memberInput.connectionsCount || matchedDir?.connectionsCount || baseDetected.connectionsCount || 640,
        about:
          memberInput.about ||
          `${targetName} is a verified ${cleanProfessionTitle} operating in the ${enclaveDef?.name || baseDetected.professionCategory || "ConnectLn"} community on ConnectLn. "${rawHeadline}". Specializing in ${resolvedSkills.map((s) => s.name).slice(0, 4).join(", ")}.`,
        skills: resolvedSkills,
        experience:
          Array.isArray(memberInput.experience) && memberInput.experience.length > 0
            ? memberInput.experience
            : [
                {
                  id: `exp_${targetName.replace(/[^a-zA-Z0-9]/g, "_")}_1`,
                  role: rawHeadline.split("·")[0]?.split("@")[0]?.trim() || cleanProfessionTitle,
                  company: resolvedCompany,
                  companyLogo: "https://images.unsplash.com/photo-1541888946425-d0fbb186c5f7?w=100&auto=format&fit=crop&q=80",
                  employmentType: "Full-time",
                  duration: "2022 - Present · 4 yrs",
                  location: resolvedLocation,
                  description: `Leading ${cleanProfessionTitle} operations, field standards, and verified deliverables across ${resolvedSkills.map((s) => s.name).slice(0, 3).join(", ")}.`,
                  skills: resolvedSkills.map((s) => s.name).slice(0, 4)
                },
                ...(Array.isArray(baseDetected.experience) ? baseDetected.experience.slice(1) : [])
              ]
      }

      setInspectedMember(memberProfile)
      setActiveTab("profile")
      if (typeof window !== "undefined") {
        window.scrollTo({ top: 0, behavior: "smooth" })
      }
      // Record cross-user Credential & Dossier Check in Cloud Sync AND Live Telemetry so the target member sees who viewed their profile and the viewer's Content Reach increments live
      if (memberProfile.name && userData.name && memberProfile.name.toLowerCase() !== userData.name.toLowerCase()) {
        recordLiveProfileView({
          targetName: memberProfile.name,
          viewerName: userData.name,
          viewerHeadline: userData.headline || `${userData.profession || 'Verified ConnectLn Professional'} · ConnectLn Member`,
          viewerAvatar: userData.avatar || '',
          viewerCompany: userData.profession || 'ConnectLn Network',
          viewerLocation: userData.location || 'United States',
          viewVector: 'Profile & Dossier Inspection'
        })
      }
    } catch (err) {
      console.error("[ConnectLn] Failed to inspect member workspace:", err)
    }
  }

  // Handle Post Creation
  const handleAddPost = (newPostData: Omit<Post, 'id' | 'timestamp' | 'stats' | 'comments'>) => {
    const resolvedProf = resolveProfessionForUser(userData)
    const currentProfId = resolvedProf?.id || userData.professionId
    const effectiveEnclave = selectedEnclaves[0] && selectedEnclaves[0] !== 'all'
      ? selectedEnclaves[0]
      : (userData.professionEnclave || 'trades_construction')

    const newPostId = 'user_post_' + Date.now()
    const newPost: Post = {
      ...newPostData,
      isUserCreated: true,
      authorEmail: userData.email,
      createdAtMs: Date.now(),
      professionId: newPostData.professionId || currentProfId,
      professionEnclave: newPostData.professionEnclave || effectiveEnclave,
      feedCategory: newPostData.feedCategory || 'for_you',
      feedSubCategory: newPostData.feedSubCategory || 'All',
      id: newPostId,
      author: {
        ...newPostData.author,
        email: userData.email,
      },
      timestamp: 'Just now · 🌐',
      stats: {
        likesCount: 1,
        commentsCount: 0,
        repostsCount: 0,
        reactionsBreakdown: {
          like: newPostData.postType === 'celebration' ? 0 : 1,
          celebrate: newPostData.postType === 'celebration' ? 1 : 0,
          support: 0,
          love: 0,
          insightful: 0,
          funny: 0
        }
      },
      userReaction: newPostData.postType === 'celebration' ? 'celebrate' : newPostData.userReaction ?? null,
      comments: []
    }

    setActiveTab('home')
    setActiveFeedCategory('for_you')
    setActiveFeedSubCategory('All')
    setFeedTypeFilter('all')
    setSelectedTagFilter(null)
    setSearchQuery('')

    setPosts(prev => {
      const updated = [newPost, ...prev.filter(p => p.id !== newPostId)]
      saveStoredPosts(updated)
      return updated
    })

    // Persist newly created post to MongoDB Atlas so every ConnectLn user sees it in their feed
    fetch('/api/connectin/posts', {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({
        post: newPost,
        authorId: userData.id,
        authorName: newPost.author.name,
        authorEmail: userData.email,
        authorHeadline: newPost.author.headline,
        authorAvatar: newPost.author.avatar,
        content: newPost.content,
        feedCategory: newPost.feedCategory,
        feedSubCategory: newPost.feedSubCategory,
        hashtags: newPost.hashtags || [],
      }),
    }).catch(() => {})

    if (typeof window !== 'undefined') {
      setTimeout(() => {
        const el = document.getElementById(`connectln-post-${newPostId}`)
        if (el) {
          el.scrollIntoView({ behavior: 'smooth', block: 'center' })
        }
      }, 120)
    }

    if (userData?.name) {
      recordLiveContentReach({
        userName: userData.name,
        title: `Published ${newPost.media?.type ? newPost.media.type.toUpperCase() : newPost.postType ? newPost.postType.toUpperCase() : 'Feed Post'}: "${(newPost.content || '').slice(0, 60)}"`,
        category: 'Feed Post',
        actorName: userData.name
      })
    }
    trackUserActivity({
      actionType: 'POST_CREATED',
      actionLabel: `Published a New Post (${newPost.media?.type ? newPost.media.type.toUpperCase() : newPost.postType ? newPost.postType.toUpperCase() : 'Feed Post'})`,
      category: 'content',
      targetId: newPost.id,
      targetTitle: `Post by ${userData.name}`,
      details: (newPost.content || '').slice(0, 140),
      user: userData
    })
  }

  const handleDeletePost = (postId: string) => {
    setPosts(prev => {
      const updated = prev.filter(p => p.id !== postId)
      saveStoredPosts(updated)
      return updated
    })
    fetch(`/api/connectin/posts?id=${encodeURIComponent(postId)}`, {
      method: 'DELETE',
    }).catch(() => {})
  }

  // Share any video from The Wheel or Media Hub directly to the ConnectLn Feed with the user's Profile Picture + ConnectLn Logo Card
  const handleShareWheelVideoToFeed = (video: {
    title: string
    speaker?: string
    speakerTitle?: string
    youtubeId?: string
    thumbnailUrl?: string
    duration?: string
    serialPlate?: string
    summary?: string
    takeaways?: string[]
    tags?: string[]
    enclaveId?: string
  }) => {
    const ytUrl = video.youtubeId ? `https://www.youtube.com/watch?v=${video.youtubeId}` : "https://www.connectln.app/connectin"
    const resolvedPic = resolveUserProfilePicture(userData)
    trackUserActivity({
      actionType: 'POST_SHARED',
      actionLabel: 'Shared Video from The Wheel to Feed',
      category: 'engagement',
      targetTitle: video.title,
      details: `Shared video "${video.title}" (${video.speaker || 'ConnectLn Masterclass'}) to Feed`,
      user: userData
    })
    handleAddPost({
      author: {
        id: userData.id,
        name: userData.name || 'Kwesi Asiedu',
        headline: userData.headline,
        avatar: resolvedPic,
        connectionDegree: 'You',
        isFollowing: false
      },
      professionEnclave: 'all',
      visibility: 'Public',
      content: `🎬 Shared a Masterclass Briefing on ConnectLn The Wheel: "${video.title}"${video.summary ? `\n\n${video.summary}` : ""}`,
      hashtags: video.tags && video.tags.length > 0 ? video.tags : ['#ConnectLn', '#Masterclass', '#RealWork'],
      postType: 'standard',
      media: {
        type: 'video',
        url: ytUrl,
        youtubeId: video.youtubeId,
        thumbnailUrl: video.thumbnailUrl || (video.youtubeId ? `https://i.ytimg.com/vi/${video.youtubeId}/hqdefault.jpg` : undefined),
        title: video.title,
        description: video.speaker ? `${video.speaker} · ${video.speakerTitle || ''}` : userData.headline,
        duration: video.duration || '5:00',
        serialPlate: video.serialPlate || 'CLN-VID',
        brandName: 'ConnectLn',
        takeaways: video.takeaways,
        aspectRatio: '16:9'
      },
      userReaction: null,
      isSaved: false
    })
    setActiveTab('home')
  }

  // Handle Reactions (Like, Celebrate, Support, Love, Insightful, Funny)
  const applySingleServerInteraction = (postId: string, interaction?: PersistedPostInteractionDoc | null) => {
    if (!interaction) return
    latestInteractionsRef.current = {
      ...latestInteractionsRef.current,
      [postId]: interaction,
    }
    const myKey = getCurrentUserReactionKey(userData)
    const myEmail = String(userData.email || '').trim().toLowerCase()
    const myName = String(userData.name || '').trim().toLowerCase()
    setPosts(prev => {
      const updated = prev.map(p =>
        p.id === postId
          ? applyInteractionToPost(p, interaction, baselinePostStatsRef.current, myKey, myEmail, myName)
          : p
      )
      saveStoredPosts(updated)
      return updated
    })
  }

  const handleToggleReaction = (postId: string, reaction: ReactionType | null) => {
    const targetPost = posts.find(p => p.id === postId)
    lastPostInteractionWriteMsRef.current[postId] = Date.now()
    if (reaction && userData?.name) {
      recordLiveContentReach({
        userName: userData.name,
        title: `Reacted (${reaction}) to post by ${targetPost?.author?.name || 'Member'}: "${(targetPost?.content || '').slice(0, 50)}"`,
        category: 'Feed Post',
        actorName: userData.name
      })
      if (targetPost?.author?.name && targetPost.author.name.toLowerCase() !== userData.name.toLowerCase()) {
        recordLiveContentReach({
          userName: targetPost.author.name,
          title: `${userData.name} reacted (${reaction}) to your post`,
          category: 'Feed Post',
          actorName: userData.name
        })
      }
    }
    setPosts(prev => {
      const updated = prev.map(p => {
        if (p.id !== postId) return p

        const oldReaction = p.userReaction
        const breakdown = { ...p.stats.reactionsBreakdown }

        if (oldReaction) {
          breakdown[oldReaction] = Math.max(0, breakdown[oldReaction] - 1)
        }

        if (reaction) {
          breakdown[reaction] = (breakdown[reaction] || 0) + 1
        }

        const likesDiff = (reaction ? 1 : 0) - (oldReaction ? 1 : 0)

        return {
          ...p,
          userReaction: reaction,
          stats: {
            ...p.stats,
            likesCount: p.stats.likesCount + likesDiff,
            reactionsBreakdown: breakdown
          }
        }
      })
      saveStoredPosts(updated)
      return updated
    })

    fetch('/api/connectin/posts', {
      method: 'PATCH',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({
        action: 'react',
        postId,
        reaction,
        userId: userData.id,
        userName: userData.name,
        userEmail: userData.email,
      }),
    })
      .then(async (res) => {
        if (!res.ok) return
        const data = await res.json()
        if (data?.interaction) {
          applySingleServerInteraction(postId, data.interaction)
        }
      })
      .catch(() => {})
  }

  // Handle Comments & Replies
  const handleAddComment = (postId: string, commentText: string, parentCommentId?: string) => {
    const targetPost = posts.find(p => p.id === postId)
    lastPostInteractionWriteMsRef.current[postId] = Date.now()
    if (userData?.name) {
      recordLiveContentReach({
        userName: userData.name,
        title: `Commented on post by ${targetPost?.author?.name || 'Member'}: "${commentText.slice(0, 50)}"`,
        category: 'Feed Post',
        actorName: userData.name
      })
      if (targetPost?.author?.name && targetPost.author.name.toLowerCase() !== userData.name.toLowerCase()) {
        recordLiveContentReach({
          userName: targetPost.author.name,
          title: `${userData.name} commented on your post: "${commentText.slice(0, 50)}"`,
          category: 'Feed Post',
          actorName: userData.name
        })
      }
    }
    const clientCommentId = `c_${Date.now()}_${Math.random().toString(36).slice(2, 6)}`
    const resolvedAuthorAvatar = resolveUserProfilePicture(userData)
    const newComment = {
      id: clientCommentId,
      author: {
        name: userData.name,
        headline: userData.headline,
        avatar: resolvedAuthorAvatar,
        email: userData.email,
        connectionDegree: 'You' as const
      },
      content: commentText,
      timestamp: 'Just now',
      createdAtMs: Date.now(),
      likesCount: 0,
      isLiked: false
    }

    setPosts(prev => {
      const updated = prev.map(p => {
        if (p.id !== postId) return p

        if (parentCommentId) {
          return {
            ...p,
            comments: p.comments.map(c => {
              if (c.id === parentCommentId) {
                return {
                  ...c,
                  replies: [...(c.replies || []), newComment]
                }
              }
              return c
            })
          }
        }

        return {
          ...p,
          stats: {
            ...p.stats,
            commentsCount: p.stats.commentsCount + 1
          },
          comments: [newComment, ...p.comments]
        }
      })
      saveStoredPosts(updated)
      return updated
    })

    fetch('/api/connectin/posts', {
      method: 'PATCH',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({
        action: 'comment',
        postId,
        commentId: clientCommentId,
        content: commentText,
        parentCommentId,
        author: {
          name: userData.name,
          headline: userData.headline,
          avatar: resolvedAuthorAvatar,
          email: userData.email,
        },
        userId: userData.id,
        userName: userData.name,
        userEmail: userData.email,
      }),
    })
      .then(async (res) => {
        if (!res.ok) return
        const data = await res.json()
        if (data?.interaction) {
          applySingleServerInteraction(postId, data.interaction)
        }
      })
      .catch(() => {})
  }

  // Handle Persistent Comment Likes across users
  const handleLikeComment = (postId: string, commentId: string) => {
    lastPostInteractionWriteMsRef.current[postId] = Date.now()
    setPosts(prev => {
      const updated = prev.map(p => {
        if (p.id !== postId) return p
        return {
          ...p,
          comments: p.comments.map(c => {
            if (c.id !== commentId) return c
            const nextLiked = !c.isLiked
            return {
              ...c,
              isLiked: nextLiked,
              likesCount: Math.max(0, Number(c.likesCount || 0) + (nextLiked ? 1 : -1)),
            }
          }),
        }
      })
      saveStoredPosts(updated)
      return updated
    })

    fetch('/api/connectin/posts', {
      method: 'PATCH',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({
        action: 'like_comment',
        postId,
        commentId,
        userId: userData.id,
        userName: userData.name,
        userEmail: userData.email,
      }),
    })
      .then(async (res) => {
        if (!res.ok) return
        const data = await res.json()
        if (data?.interaction) {
          applySingleServerInteraction(postId, data.interaction)
        }
      })
      .catch(() => {})
  }

  // Handle Poll Vote in Live Feed
  const handleVotePoll = (postId: string, optionId: string) => {
    setPosts(prev =>
      prev.map(p => {
        if (p.id !== postId || !p.poll) return p
        return {
          ...p,
          poll: {
            ...p.poll,
            totalVotes: p.poll.totalVotes + 1,
            userVotedOptionId: optionId,
            options: p.poll.options.map(opt =>
              opt.id === optionId ? { ...opt, votes: opt.votes + 1 } : opt
            )
          }
        }
      })
    )
  }

  // Handle Post Save
  const handleToggleSave = (postId: string) => {
    const targetPost = posts.find(p => p.id === postId)
    const nextSaved = targetPost ? !targetPost.isSaved : true
    setPosts(prev =>
      prev.map(p => (p.id === postId ? { ...p, isSaved: !p.isSaved } : p))
    )
    if (nextSaved && userData?.name) {
      recordLiveContentReach({
        userName: userData.name,
        title: `Saved & Reached Content by ${targetPost?.author?.name || 'Member'}: "${(targetPost?.content || '').slice(0, 50)}"`,
        category: 'Feed Post',
        actorName: userData.name
      })
    }
    trackUserActivity({
      actionType: 'POST_SAVED',
      actionLabel: nextSaved ? 'Bookmarked / Saved Post' : 'Removed Post Bookmark',
      category: 'engagement',
      targetId: postId,
      targetTitle: targetPost ? `Post by ${targetPost.author.name}` : postId,
      details: targetPost ? `Saved post: "${(targetPost.content || '').slice(0, 90)}..."` : 'Saved post to bookmarks',
      user: userData
    })
  }

  // Handle Repost & Quote Post to ConnectIn Network Feed
  const handleRepostPost = (originalPost: Post, quoteText?: string) => {
    // 1. Increment repost count on target post
    setPosts(prev =>
      prev.map(p => {
        if (p.id !== originalPost.id) return p
        return {
          ...p,
          stats: {
            ...p.stats,
            repostsCount: (p.stats.repostsCount || 0) + 1
          }
        }
      })
    )

    // 2. Create newly reposted post
    const newPostId = 'repost_' + Date.now()
    const newPost: Post = {
      id: newPostId,
      isUserCreated: true,
      professionId: userData.professionId,
      professionEnclave: userData.professionEnclave || 'trades_construction',
      feedCategory: 'for_you',
      feedSubCategory: 'All',
      author: {
        id: 'usr_' + (userData.name || 'me').toLowerCase().replace(/\s+/g, '_'),
        name: userData.name,
        headline: userData.headline,
        avatar: userData.avatar,
        connectionDegree: 'You'
      },
      timestamp: 'Just now · 🌐',
      visibility: 'Public',
      content: quoteText ? quoteText : '',
      postType: 'standard',
      quotedPost: {
        id: originalPost.id,
        authorName: originalPost.author.name,
        authorHeadline: originalPost.author.headline,
        authorAvatar: originalPost.author.avatar,
        timestamp: originalPost.timestamp,
        content: originalPost.content
      },
      repostedBy: quoteText ? undefined : {
        name: userData.name,
        headline: userData.headline,
        avatar: userData.avatar
      },
      stats: {
        likesCount: 1,
        commentsCount: 0,
        repostsCount: 0,
        reactionsBreakdown: { like: 1, celebrate: 0, support: 0, love: 0, insightful: 0, funny: 0 }
      },
      userReaction: 'like',
      comments: []
    }

    setPosts(prev => {
      const updated = [newPost, ...prev]
      saveStoredPosts(updated)
      return updated
    })

    recordLiveContentReach({
      userName: userData.name,
      title: quoteText
        ? `Quoted post by ${originalPost.author.name}: "${quoteText.slice(0, 40)}..."`
        : `Reposted ${originalPost.author.name}'s post to network feed`,
      category: 'Feed Post',
      actorName: userData.name
    })

    if (originalPost.author?.name && originalPost.author.name.toLowerCase() !== userData.name.toLowerCase()) {
      recordLiveContentReach({
        userName: originalPost.author.name,
        title: `${userData.name} reposted your post to their network`,
        category: 'Feed Post',
        actorName: userData.name
      })
    }
  }

  // Handle Connect / Follow Toggles — sends an invitation first (moves to My Connections when Accepted)
  const handleToggleConnect = (personId: string) => {
    const normInput = String(personId || "").toLowerCase().trim()
    const targetPerson =
      suggestedPeople.find(p => p.id === personId || p.name.toLowerCase().trim() === normInput) ||
      (inspectedMember &&
      (inspectedMember.id === personId || String(inspectedMember.name || "").toLowerCase().trim() === normInput)
        ? {
            id: inspectedMember.id || `member_${normInput}`,
            name: inspectedMember.name,
            email: inspectedMember.email || "",
            headline: inspectedMember.headline || "Verified Professional · ConnectLn Member",
            avatar:
              inspectedMember.avatar ||
              `https://api.dicebear.com/7.x/initials/svg?seed=${encodeURIComponent(inspectedMember.name || "M")}&backgroundColor=0a66c2`,
            isConnected: false,
            isPending: false
          }
        : undefined)
    setSuggestedPeople(prev => {
      const updated = prev.map(person => {
        if (person.id !== personId && person.name.toLowerCase().trim() !== normInput) {
          return person
        }
        if (person.isConnected || person.isPending) {
          return { ...person, isConnected: false, isPending: false }
        }
        return { ...person, isConnected: false, isPending: true }
      })
      saveStoredConnections(updated)
      return updated
    })
    if (targetPerson && !targetPerson.isConnected && !targetPerson.isPending) {
      const itemCid = `cin_${Date.now().toString(36)}_${Math.random().toString(36).slice(2, 5)}`
      if (typeof window !== "undefined") {
        try {
          const emailPart = String(userData.email || "")
            .toLowerCase()
            .trim()
            .replace(/[^a-z0-9]/g, "_")
          const namePart = String(userData.name || "guest")
            .toLowerCase()
            .trim()
            .replace(/[^a-z0-9]/g, "_")
          const userScopeKey = `${emailPart}__${namePart}`
          const raw = localStorage.getItem(`connectin_outbound_v6_${userScopeKey}`)
          const existing = raw ? JSON.parse(raw) : []
          const newOut = {
            id: `out_${itemCid}`,
            cid: itemCid,
            name: targetPerson.name,
            headline: targetPerson.headline,
            avatar: targetPerson.avatar,
            sentAt: "Just now",
            status: "pending",
            type: "person"
          }
          const filtered = Array.isArray(existing)
            ? existing.filter((i: any) => i && i.id !== "out_1" && i.id !== "out_2" && String(i.name || "").toLowerCase().trim() !== targetPerson.name.toLowerCase().trim())
            : []
          localStorage.setItem(`connectin_outbound_v6_${userScopeKey}`, JSON.stringify([newOut, ...filtered]))
        } catch {}
      }
      const compactSenderAvatar =
        userData.avatar && !String(userData.avatar).startsWith("data:")
          ? userData.avatar
          : `https://api.dicebear.com/7.x/initials/svg?seed=${encodeURIComponent(userData.name || "M")}&backgroundColor=0a66c2`
      const compactRecipientAvatar =
        targetPerson.avatar && !String(targetPerson.avatar).startsWith("data:")
          ? targetPerson.avatar
          : `https://api.dicebear.com/7.x/initials/svg?seed=${encodeURIComponent(targetPerson.name || "M")}&backgroundColor=0a66c2`

      fetch("/api/connectin/invite", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          channel: "member_connect",
          cid: itemCid,
          recipientName: targetPerson.name,
          recipientEmail: (targetPerson as any).email || "",
          recipientHeadline: targetPerson.headline,
          recipientAvatar: compactRecipientAvatar,
          senderName: userData.name,
          senderEmail: userData.email || "",
          senderHeadline: userData.headline,
          senderAvatar: compactSenderAvatar
        })
      }).catch(() => {})
      if (targetPerson.name && userData.name) {
        recordLiveDirectoryDiscovery({
          userName: targetPerson.name,
          keyword: `Connection Invitation from ${userData.name} (${userData.profession || 'Verified Member'})`,
          searcherName: userData.name,
          searcherRole: userData.headline || userData.profession || 'Verified ConnectLn Member'
        })
        recordLiveContentReach({
          userName: userData.name,
          title: `Expanded Trade Network · Invited ${targetPerson.name}`,
          category: 'Profile',
          actorName: userData.name
        })
      }
      trackUserActivity({
        actionType: 'USER_INVITED',
        actionLabel: 'Sent Connection Invitation',
        category: 'network',
        targetId: personId,
        targetTitle: targetPerson.name,
        details: `Sent connection invitation to ${targetPerson.name} (${targetPerson.headline})`,
        user: userData
      })
    }
  }

  // Add Certificate from Learning View to Profile
  const handleAddCertificateToProfile = (course: any) => {
    const certTitle = typeof course === 'string' ? course : (course?.title || 'Professional Certification');
    const newCert = {
      id: 'cert_' + Date.now(),
      title: certTitle,
      issuer: 'ConnectLn Learning',
      issuerLogo: 'https://images.unsplash.com/photo-1526374965328-7f61d4dc18c5?w=100&auto=format&fit=crop&q=80',
      issueDate: `Issued ${new Date().toLocaleDateString('en-US', { month: 'short', year: 'numeric' })}`,
      credentialId: 'CIN-LEARN-' + Math.floor(100000 + Math.random() * 900000),
      credentialUrl: 'https://connectin.expedite.com/verify'
    }

    setUserData(prev => ({
      ...prev,
      certifications: [newCert, ...(prev.certifications || [])]
    }))
  }

  // Feed Categories Configuration
  const FEED_CATEGORIES = [
    {
      id: 'for_you' as const,
      label: t('stream_for_you', 'For You'),
      icon: '🔥',
      subCategories: ['All', 'AI discussions', 'Cybersecurity', 'Cloud', 'Technology', 'Business', 'Career']
    },
    {
      id: 'products' as const,
      label: t('stream_products', 'Products'),
      icon: '🚀',
      subCategories: ['All', 'Launches', 'Demos', 'Updates', 'Deals', 'New software', 'Recommended solutions']
    },
    {
      id: 'research' as const,
      label: t('stream_research', 'Research'),
      icon: '📑',
      subCategories: ['All', 'Papers', 'Whitepapers', 'Technical reports', 'Case studies']
    },
    {
      id: 'following' as const,
      label: t('stream_following', 'Following'),
      icon: '👥',
      subCategories: ['All', 'People', 'Companies', 'Products', 'Topics']
    }
  ]

  const activeCategoryConfig = FEED_CATEGORIES.find(c => c.id === activeFeedCategory) || FEED_CATEGORIES[0]

  // Filter & Tier Posts based on the User's Claimed Profession, Stream, Sub-category, Search Query, Feed Type, or Tag
  const resolvedUserProf = resolveProfessionForUser(userData)
  const activeProfId = resolvedUserProf?.id || userData?.professionId
  const activeProfTitle = (resolvedUserProf?.title || userData?.profession || "").trim()

  // Keep Home enclave locked to the logged-in user's resolved profession enclave on login / hydration
  const lastSyncedHomeProfKeyRef = useRef<string>("")
  useEffect(() => {
    const targetEnc = resolvedUserProf?.enclaveId || userData?.professionEnclave
    const profKey = `${userData?.id || ""}::${activeProfId || ""}::${targetEnc || ""}`
    if (!targetEnc || profKey === lastSyncedHomeProfKeyRef.current) return
    lastSyncedHomeProfKeyRef.current = profKey
    setSelectedEnclaves([targetEnc])
  }, [userData?.id, activeProfId, resolvedUserProf?.enclaveId, userData?.professionEnclave])

  // Live Exact-Profession Video Fetcher: guarantees that switching the Logged-In Profession Feed
  // to ANY of the 300+ professions (e.g. Pool Cleaning Technician, Veterans, Locksmith, Nurse, etc.)
  // immediately pulls & surfaces real videos specifically about THAT exact profession!
  const [exactProfessionVideos, setExactProfessionVideos] = useState<GlobalProfessionVideo[]>([])
  const [isLoadingExactProfVideos, setIsLoadingExactProfVideos] = useState(false)

  useEffect(() => {
    if (!activeProfTitle) return
    let cancelled = false
    setIsLoadingExactProfVideos(true)
    const params = new URLSearchParams({
      professionQuery: activeProfTitle,
      professionId: activeProfId || "",
      enclave: resolvedUserProf?.enclaveId || userData?.professionEnclave || "",
      lang: (language || "en").toLowerCase(),
    })
    if (activeSession?.sessionId) params.set("sessionId", activeSession.sessionId)
    if (activeSession?.feedSeed) params.set("feedSeed", activeSession.feedSeed)
    fetch(`/api/connectin/global-videos?${params.toString()}`, { cache: "no-store" })
      .then((r) => (r.ok ? r.json() : null))
      .then((data) => {
        if (cancelled) return
        if (data?.ok && Array.isArray(data.videos)) {
          setExactProfessionVideos(data.videos)
        } else {
          setExactProfessionVideos([])
        }
      })
      .catch(() => {
        if (!cancelled) setExactProfessionVideos([])
      })
      .finally(() => {
        if (!cancelled) setIsLoadingExactProfVideos(false)
      })
    return () => {
      cancelled = true
    }
  }, [activeProfTitle, activeProfId, resolvedUserProf?.enclaveId, userData?.professionEnclave, language, activeSession?.sessionId, activeSession?.feedSeed])

  // Live Follow Graph state so followed members' eligible public posts immediately appear in the user's feed
  const [userFollowBundle, setUserFollowBundle] = useState<UserFollowBundle>(() =>
    loadUserFollowBundle(userData?.name)
  )

  useEffect(() => {
    if (!userData?.name) return
    const refreshFollow = () => {
      setUserFollowBundle(loadUserFollowBundle(userData.name))
    }
    refreshFollow()
    syncUserFollowBundleFromCloud(userData.name).then((cloudBundle) => {
      setUserFollowBundle(cloudBundle)
    })
    window.addEventListener('connectln-follow-updated', refreshFollow)
    return () => window.removeEventListener('connectln-follow-updated', refreshFollow)
  }, [userData?.name])

  const followedNamesSet = React.useMemo(() => {
    const s = new Set<string>()
    for (const f of userFollowBundle.following || []) {
      const k = normalizeFollowKey(f.name)
      if (k) s.add(k)
    }
    return s
  }, [userFollowBundle.following])

  const followedMemberSyntheticPosts = React.useMemo(
    () => buildFollowedMemberPosts(userFollowBundle.following || [], posts) as Post[],
    [userFollowBundle.following, posts]
  )

  const combinedFeedPosts = React.useMemo(() => {
    const seenIds = new Set<string>()
    const seenMediaSigs = new Set<string>()
    const merged: Post[] = []
    const activeEnclavePref = userData?.professionEnclave || "trades_construction"
    const isAllEnclavesSelected =
      selectedEnclaves.includes('all') || selectedEnclaves.length >= PROFESSION_ENCLAVES.length
    const enclaveMatchedHarvest = harvestedHomeItems.filter((i) =>
      isAllEnclavesSelected
        ? true
        : selectedEnclaves.length > 0
        ? selectedEnclaves.includes(i.enclaveId)
        : i.enclaveId === activeEnclavePref
    )
    const liveHarvestedPosts = enclaveMatchedHarvest
      .slice(0, 24)
      .map((item) => buildFeedPostFromHarvestedItem(item))
    const userCreatedPosts = posts.filter(
      (p) =>
        p &&
        !p.id?.startsWith('harvest_post_cln_hv_') &&
        !p.id?.startsWith('harvest_post_cln_auto_') &&
        !p.id?.startsWith('harvest_post_cln_pull_') &&
        (p.isUserCreated ||
          p.id?.startsWith('harvest_post_') ||
          (p.author?.connectionDegree === 'You' &&
            !p.isProfessionTiered &&
            p.id !== 'post_dstrike_wheel_masterclass' &&
            !p.id.startsWith('post_prof_')))
    )
    const exactProfessionPosts = exactProfessionVideos.map((v, idx) => {
      const built = buildFeedPostFromGlobalVideo(v, idx)
      return {
        ...built,
        id: `exact_prof_vid_${v.id}`,
        professionId: activeProfId || v.professionId,
        professionEnclave: resolvedUserProf?.enclaveId || userData?.professionEnclave || v.enclaveId,
        sourceLabel: `🎯 ${activeProfTitle.replace(/^#?\d+\s+/, "").slice(0, 36)} · ${built.sourceLabel || "Verified"}`,
      }
    })
    const globalMultiSourcePosts = globalMultiSourceVideos.map((v, idx) =>
      buildFeedPostFromGlobalVideo(v, idx)
    )
    const allProfessionsRealVideoPosts = buildAllProfessionsRealVideoFeedPosts()
    const realHumanOpenWebVideoPosts = buildRealHumanProfessionVideoPosts(
      activeProfId,
      resolvedUserProf?.enclaveId || userData?.professionEnclave
    )
    const professionTailoredOriginals = buildProfessionTailoredOriginalPosts(
      activeProfId,
      resolvedUserProf?.enclaveId || userData?.professionEnclave
    )
    const geminiOriginalPosts = buildGeminiOriginalFeedPosts()
    const multiProfessionPhotoPosts = buildMultiProfessionPhotoFeedPosts(
      activeProfId,
      resolvedUserProf?.enclaveId || userData?.professionEnclave
    )
    for (const p of [
      ...userCreatedPosts,
      ...professionTailoredOriginals,
      ...realHumanOpenWebVideoPosts,
      ...CONNECTLN_ALL_ENCLAVES_ORIGINALS,
      ...CONNECTLN_EDITORIAL_HOME_POSTS,
      ...multiProfessionPhotoPosts,
      ...exactProfessionPosts,
      ...contentEnginePosts,
      ...VETERANS_HOME_FEED_POSTS,
      ...allProfessionsRealVideoPosts,
      ...globalMultiSourcePosts,
      ...liveHarvestedPosts,
      ...posts,
      ...initialPosts,
      ...followedMemberSyntheticPosts,
      ...CURATED_ECOSYSTEM_CATEGORY_POSTS,
      ...geminiOriginalPosts,
    ]) {
      if (!p || !p.id || seenIds.has(p.id)) continue
      const mediaSig = getPostMediaDedupeSignature(p)
      if (seenMediaSigs.has(mediaSig)) continue
      seenIds.add(p.id)
      seenMediaSigs.add(mediaSig)
      const authorKey = normalizeFollowKey(p.author?.name)
      const isFollowed = Boolean(authorKey && followedNamesSet.has(authorKey))
      merged.push(
        isFollowed
          ? {
              ...p,
              author: {
                ...p.author,
                isFollowing: true
              }
            }
          : p
      )
    }
    return merged
  }, [
    harvestedHomeItems,
    exactProfessionVideos,
    globalMultiSourceVideos,
    contentEnginePosts,
    followedMemberSyntheticPosts,
    posts,
    followedNamesSet,
    userData?.professionEnclave,
    resolvedUserProf?.enclaveId,
    activeProfId,
    activeProfTitle,
    selectedEnclaves,
  ])

  const handleSwitchActiveProfession = (profId: string) => {
    // Only Admin can preview/switch professions from the Home tab.
    // Regular logged-in users keep the profession they selected during login permanently locked.
    if (!isSuperAdminUser(userData)) return
    const prof = findProfessionById(profId)
    if (!prof) return
    const updatedUser: UserProfile = {
      ...userData,
      professionId: prof.id,
      profession: prof.title,
      professionCategory: prof.categoryName,
      professionEnclave: prof.enclaveId,
      headline: prof.defaultHeadline || `${prof.title} · Verified ConnectLn Member`
    }
    setUserData(updatedUser)
    saveStoredUser(updatedUser)
    setSelectedEnclaves([prof.enclaveId])
    setPosts(loadStoredPosts(updatedUser))
  }

  const isAllEnclavesSelected =
    selectedEnclaves.includes('all') || selectedEnclaves.length >= PROFESSION_ENCLAVES.length
  const hasEnclaveLiveSyncedVideo = combinedFeedPosts.some(
    (p) =>
      p.id?.startsWith('harvest_post_') &&
      p.media?.type === 'video' &&
      (isAllEnclavesSelected || selectedEnclaves.includes(p.professionEnclave || ''))
  )

  const filteredPosts = React.useMemo(() => combinedFeedPosts
    .filter(post => {
      // Respect post privacy: only public / Anyone posts (or 1st-degree connection posts) are eligible via following
      const isLiveHarvestedPost = Boolean(post.id?.startsWith('harvest_post_'))
      const isUserOwnPost = Boolean(
        !isLiveHarvestedPost &&
          (post.isUserCreated ||
            post.id?.startsWith('user_post_') ||
            post.id?.startsWith('post_story_share_') ||
            post.author?.connectionDegree === 'You')
      )
      const isFollowedAuthor = Boolean(
        post.author?.isFollowing ||
        followedNamesSet.has(normalizeFollowKey(post.author?.name))
      )
      if (!isUserOwnPost && !isLiveHarvestedPost && post.visibility === 'Connections' && post.author?.connectionDegree !== '1st') {
        return false
      }

      // 0. Home Screen houses playable profession & live-synced videos scoped to the logged-in user's profession & active enclave
      const isActiveProfTiered = Boolean(
        activeProfId &&
        (post.professionId === activeProfId || post.targetProfessions?.includes(activeProfId))
      )
      const isPlayableVideoPost = post.media?.type === 'video'
      const postEnclave = post.professionEnclave || 'tech_software'
      const isAllSelected = isAllEnclavesSelected
      const matchesSelectedEnclave = postEnclave === 'all' || selectedEnclaves.includes(postEnclave)
      const isLiveSyncedEligible = Boolean(
        isLiveHarvestedPost &&
          isPlayableVideoPost &&
          (isAllSelected || activeFeedCategory === 'for_you' || matchesSelectedEnclave || !hasEnclaveLiveSyncedVideo)
      )
      const isProfessionCatalogVideo = Boolean(
        post.isProfessionTiered &&
          isPlayableVideoPost &&
          (isAllSelected || activeFeedCategory === 'for_you' || isActiveProfTiered || matchesSelectedEnclave)
      )
      const isProfessionEditorialPhoto = Boolean(
        post.media?.type === 'image' &&
          (post.id?.startsWith('post_editorial_photo_') || post.id?.startsWith('post_infinite_photo_'))
      )
      const isInteractive3DShowcase = Boolean(post.media?.type === 'model3d')
      const isEngineOrTopicPost = Boolean(
        post.id?.startsWith('ce_feed_') ||
          post.id?.startsWith('cln_cat_') ||
          post.id?.startsWith('cln_editorial_') ||
          post.id?.startsWith('vet_home_post_')
      )
      const isLinkedInEditorialPost = Boolean(
        isEngineOrTopicPost ||
          isProfessionEditorialPhoto ||
          isInteractive3DShowcase ||
          post.postType === 'poll' ||
          post.postType === 'document' ||
          post.postType === 'celebration' ||
          post.postType === 'product_announcement' ||
          post.media?.type === 'image' ||
          post.media?.type === 'article' ||
          (!post.media && Boolean(post.content?.trim()))
      )
      if (!isAllSelected && activeFeedCategory === 'for_you' && !searchQuery && !selectedTagFilter && !selectedTopicId) {
        if (
          !isUserOwnPost &&
          !isFollowedAuthor &&
          !isActiveProfTiered &&
          !isProfessionCatalogVideo &&
          !isLiveSyncedEligible &&
          !isLinkedInEditorialPost
        ) {
          return false
        }
      } else if (
        !isAllSelected &&
        !selectedTopicId &&
        !isUserOwnPost &&
        !isFollowedAuthor &&
        !isActiveProfTiered &&
        !isProfessionCatalogVideo &&
        !isLiveSyncedEligible &&
        !isLinkedInEditorialPost
      ) {
        if (!matchesSelectedEnclave) {
          return false
        }
      }

      // On the default Home screen stream, keep a rich LinkedIn-style professional mix:
      // editorial photos, member insights/articles, interactive polls, multi-slide playbooks,
      // celebrations, 3D models, and balanced ConnectLn + multi-source videos.
      if (
        activeFeedCategory === 'for_you' &&
        feedTypeFilter === 'all' &&
        !searchQuery &&
        !selectedTagFilter &&
        !selectedTopicId &&
        !isUserOwnPost &&
        !isPlayableVideoPost &&
        !isLinkedInEditorialPost &&
        !post.id?.startsWith('post_prof_photo_guide_')
      ) {
        return false
      }

      // 0b. 59-Category Topic Directory Filter
      if (selectedTopicId && !postMatchesTopicCategory(post, selectedTopicId)) {
        return false
      }

      // 0b2. Admin Home Display Checklist Enforcement (applies globally to all users)
      if (!homeDisplayConfig.sections.showVeteransFeedPosts && post.id?.startsWith("vet_home_post_")) {
        return false
      }
      if (!homeDisplayConfig.sections.showInteractive3DModels && post.media?.type === "model3d") {
        return false
      }
      if (
        !homeDisplayConfig.sections.showAiStudioVideos &&
        post.media?.type === "video" &&
        (post.id?.startsWith("gemini_original_post_") ||
          post.id?.startsWith("kling_prof_video_") ||
          post.media?.url?.includes("/videos/connectln-gemini/") ||
          post.media?.url?.includes("/videos/connectln-commercials/") ||
          post.media?.url?.includes("/videos/connectln-professions/"))
      ) {
        return false
      }
      if (post.media?.type === "video") {
        const isCuratedRealHuman = Boolean(post.id?.startsWith("real_human_vid_"))
        const resolvedProv =
          isCuratedRealHuman
            ? "connectln_native"
            : post.media.sourceProvider ||
              (post.media.youtubeId ? "youtube" : "connectln_native")
        if (
          resolvedProv !== "connectln_native" &&
          !homeDisplayConfig.allowedVideoSources.includes(resolvedProv as GlobalVideoSourceProvider)
        ) {
          return false
        }
        // Admin Global Language Policy (when Admin is not explicitly testing a single language override)
        if (globalVideoLangFilter === "all" && resolvedProv !== "connectln_native") {
          const postLang = String(post.media.sourceLanguage || "en")
            .toLowerCase()
            .split(/[-_]/)[0]
          if (homeDisplayConfig.languageMode === "match_user_language") {
            const siteLang = String(language || "en").toLowerCase().split(/[-_]/)[0]
            if (postLang !== siteLang) return false
          } else if (homeDisplayConfig.languageMode === "selected") {
            if (!homeDisplayConfig.allowedLanguages.includes(postLang)) return false
          }
        }
      }

      // 0c. Global Multi-Source & Spoken Language Video Filters
      if (globalVideoSourceFilter !== "all") {
        if (post.media?.type !== "video") return false
        const resolvedProv =
          post.media.sourceProvider ||
          (post.media.youtubeId ? "youtube" : "connectln_native")
        if (resolvedProv !== globalVideoSourceFilter) return false
      }
      if (globalVideoLangFilter !== "all") {
        if (post.media?.type !== "video") return false
        const postLang = String(post.media.sourceLanguage || "en")
          .toLowerCase()
          .split(/[-_]/)[0]
        if (postLang !== globalVideoLangFilter.toLowerCase()) return false
      }

      // 1. Feed Stream Category
      if (activeFeedCategory === 'products') {
        if (post.feedCategory !== 'products' && !post.embeddedProduct && post.postType !== 'product_announcement') return false
      } else if (activeFeedCategory === 'research') {
        if (post.feedCategory !== 'research' && !post.hashtags?.some(h => h.toLowerCase().includes('research') || h.toLowerCase().includes('whitepaper'))) return false
      } else if (activeFeedCategory === 'following') {
        if (post.author.connectionDegree === 'You' || (!isFollowedAuthor && post.author.connectionDegree !== '1st')) return false
      }

      // 2. Sub-Category Filtering
      if (activeFeedSubCategory && activeFeedSubCategory !== 'All') {
        const sub = activeFeedSubCategory.toLowerCase()
        const matchPostSub = post.feedSubCategory?.toLowerCase().includes(sub)
        const matchContent = post.content.toLowerCase().includes(sub)
        const matchHashtags = post.hashtags?.some(h => h.toLowerCase().includes(sub.replace(/\s+/g, '')))
        const matchEmbedded = post.embeddedProduct && (
          post.embeddedProduct.category.toLowerCase().includes(sub) ||
          post.embeddedProduct.name.toLowerCase().includes(sub) ||
          post.embeddedProduct.badge.toLowerCase().includes(sub)
        )
        if (!matchPostSub && !matchContent && !matchHashtags && !matchEmbedded) return false
      }

      // 3. Format Scope Filter
      if (feedTypeFilter === 'saved' && !post.isSaved) return false
      if (feedTypeFilter === 'polls' && post.postType !== 'poll') return false
      if (feedTypeFilter === 'documents' && post.postType !== 'document') return false

      // 4. Tag Filtering
      if (selectedTagFilter) {
        const matchTag = post.hashtags?.some(h =>
          h.toLowerCase().includes(selectedTagFilter.toLowerCase().replace('#', ''))
        )
        if (!matchTag) return false
      }

      // 5. Global Search Filter
      if (!searchQuery) return true
      const q = searchQuery.toLowerCase()
      return (
        post.content.toLowerCase().includes(q) ||
        post.author.name.toLowerCase().includes(q) ||
        post.author.headline.toLowerCase().includes(q) ||
        (post.embeddedProduct && (
          post.embeddedProduct.name.toLowerCase().includes(q) ||
          post.embeddedProduct.tagline.toLowerCase().includes(q) ||
          post.embeddedProduct.category.toLowerCase().includes(q)
        ))
      )
    })
    .sort((a, b) => {
      const mappedActiveKey = mapHandyman250IdToProfessionVideoKey(activeProfId)
      const getSyncedTs = (p: Post) => {
        const direct = Number((p as any).syncedAtMs || 0)
        if (direct > 0) return direct
        const iso = Date.parse(String(p.createdAtIso || ''))
        return Number.isFinite(iso) ? iso : 0
      }
      const activeProfKeywords = activeProfTitle
        .toLowerCase()
        .replace(/^#?\d+\s+/i, "")
        .replace(/\([^)]*\)/g, " ")
        .split(/[^a-z0-9]+/)
        .filter(
          (w) =>
            w.length >= 3 &&
            ![
              "master",
              "senior",
              "lead",
              "specialist",
              "technician",
              "contractor",
              "professional",
              "director",
              "manager",
              "operator",
              "engineer",
              "worker",
              "certified",
              "licensed",
              "commercial",
              "residential",
              "general",
              "and",
              "for",
              "the",
              "with",
              "service",
              "services",
              "systems",
              "leader",
            ].includes(w)
        )

      const score = (p: Post) => {
        const personalizationBonus = scorePostForPersonalization(p, personalizationPrefs)
        const isVideoBonus = p.media?.type === 'video' ? 15 : -10
        const isLiveSynced = Boolean(
          p.id?.startsWith('harvest_post_cln_custom_') || p.id?.startsWith('harvest_post_cln_live_')
        )
        const matchesUserEnclave = Boolean(
          p.professionEnclave &&
            (userData?.professionEnclave === p.professionEnclave ||
              selectedEnclaves.includes(p.professionEnclave))
        )
        // 1. Live exact-match videos pulled specifically for the user's selected Logged-In Profession ALWAYS lead slot #1!
        if (p.id?.startsWith('exact_prof_vid_')) {
          return 340 + personalizationBonus
        }
        // 2. Veterans Home Activity posts lead when Veterans is selected, and stay visibly surfaced on Home
        if (p.id?.startsWith('vet_home_post_')) {
          return selectedEnclaves.includes('veterans_military') || userData?.professionEnclave === 'veterans_military'
            ? 260 + personalizationBonus
            : 112 + personalizationBonus
        }
        // 3. Strong exact-keyword match against the logged-in user's exact profession title (e.g. "pool" for Pool Cleaning Technician)
        const postSearchText = `${p.media?.title || ''} ${p.media?.description || ''} ${p.content || ''} ${p.feedSubCategory || ''}`.toLowerCase()
        const primaryProfKeyword = activeProfKeywords[0]
        const matchesExactProfText = Boolean(
          primaryProfKeyword && postSearchText.includes(primaryProfKeyword)
        )
        if (matchesExactProfText && p.media?.type === 'video') {
          return 255 + personalizationBonus
        }
        // ConnectLn 1080p Gemini Omni 1.2 Flash Originals lead the flagship video slots cleanly
        if (p.id?.startsWith('gemini_original_post_')) {
          return 135 + isVideoBonus
        }
        // Keep auto-synced background videos below initial top posts so background fetches never yank the page up/down
        if (isLiveSynced && matchesUserEnclave) {
          return 55 + isVideoBonus
        }
        if (
          p.id?.startsWith('user_post_') ||
          p.id?.startsWith('post_story_share_') ||
          (!p.id?.startsWith('harvest_post_') &&
            (p.isUserCreated ||
              (p.author?.connectionDegree === 'You' &&
                !p.isProfessionTiered &&
                p.id !== 'post_dstrike_wheel_masterclass' &&
                !p.id.startsWith('post_prof_') &&
                p.id !== 'post_poll_1')))
        ) {
          return 125 + isVideoBonus
        }
        if (activeProfId && (p.professionId === activeProfId || p.targetProfessions?.includes(activeProfId))) {
          const primaryBoost =
            p.id === 'post_dstrike_wheel_masterclass' || p.id?.startsWith('post_prof_video_') ? 5 : 0
          return 100 + primaryBoost + isVideoBonus
        }
        if (mappedActiveKey && (p.professionId === mappedActiveKey || p.targetProfessions?.includes(mappedActiveKey))) {
          return 85 + isVideoBonus
        }
        if (isLiveSynced) {
          return 70 + isVideoBonus
        }
        if (matchesUserEnclave) {
          return 45 + isVideoBonus + personalizationBonus
        }
        if (p.id?.startsWith('harvest_post_') || p.isProfessionTiered) {
          return 20 + isVideoBonus + personalizationBonus
        }
        if (p.id?.startsWith('global_vid_post_')) {
          const postLang = String(p.media?.sourceLanguage || 'en').toLowerCase().split(/[-_]/)[0]
          const activeSiteLang = String(language || 'en').toLowerCase().split(/[-_]/)[0]
          const userFilteredGlobal =
            globalVideoSourceFilter !== 'all' || globalVideoLangFilter !== 'all'
          if (userFilteredGlobal) {
            return 145 + (matchesUserEnclave ? 20 : 0) + personalizationBonus
          }
          const matchesSiteLang = postLang === activeSiteLang
          if (!matchesSiteLang) {
            // Keep foreign-language videos available further down the feed or via the World Sources selector,
            // never hijacking the #1 top slot away from the user's active language & profession!
            return 42 + (matchesUserEnclave ? 12 : 0) + personalizationBonus
          }
          const enclaveBoost = matchesUserEnclave ? 24 : 8
          const nonYtBoost = p.media?.sourceProvider && p.media.sourceProvider !== 'youtube' ? 14 : 6
          return 88 + enclaveBoost + nonYtBoost + personalizationBonus
        }
        return isVideoBonus + personalizationBonus
      }
      const diff = score(b) - score(a)
      if (diff !== 0) return diff
      return getSyncedTs(b) - getSyncedTs(a)
    }), [
    combinedFeedPosts,
    followedNamesSet,
    activeProfId,
    activeProfTitle,
    isAllEnclavesSelected,
    selectedEnclaves,
    activeFeedCategory,
    hasEnclaveLiveSyncedVideo,
    searchQuery,
    selectedTagFilter,
    selectedTopicId,
    globalVideoSourceFilter,
    globalVideoLangFilter,
    homeDisplayConfig,
    language,
    personalizationPrefs,
    feedTypeFilter,
    activeFeedSubCategory,
    userData?.professionEnclave,
  ])

  const isUserCreatedFeedPost = (p: Post) =>
    Boolean(
      p &&
        !p.id?.startsWith('harvest_post_') &&
        (p.isUserCreated ||
          p.id?.startsWith('user_post_') ||
          p.id?.startsWith('post_story_share_') ||
          (p.author?.connectionDegree === 'You' &&
            !p.isProfessionTiered &&
            p.id !== 'post_dstrike_wheel_masterclass' &&
            !p.id?.startsWith('post_prof_') &&
            p.id !== 'post_poll_1'))
    )

  // Guarantee every login & user tab receives a cryptographically unique Session ID
  // so 2,000,000+ concurrent logins always see distinct session IDs and distinct video feeds
  useEffect(() => {
    if (typeof window === "undefined") return
    const userKey = (userData as any)?.email || userData?.id || userData?.name || "member"
    const sess = getOrCreateConnectLnSession(userKey, activeSession?.sessionId)
    const unifiedId = activeSession?.sessionId || sess.sessionId
    setActiveSessionId((prev) => (prev === unifiedId ? prev : unifiedId))
    setRecentSessionOpeners((prev) => (prev.length > 0 ? prev : getRecentSessionOpeners()))
  }, [(userData as any)?.email, userData?.id, activeSession?.sessionId])

  const myPublishedPosts = React.useMemo(() => filteredPosts.filter(isUserCreatedFeedPost), [filteredPosts])

  // Freeze already-rendered feed order for the active explicit filter/view so background async fetches
  // (/api/connectin/global-videos, exactProfessionVideos, media-harvester, /api/connectin/auth/me, home-config,
  // cloud follow sync) NEVER re-shuffle index 0 and cut off a playing video 3-6 seconds after page load!
  const pinnedFeedOrderRef = React.useRef<{
    filterKey: string
    pinnedIds: string[]
  }>({ filterKey: "", pinnedIds: [] })

  const explicitFeedFilterKey = [
    activeProfId || "all",
    selectedEnclaves.join(","),
    activeFeedCategory,
    activeFeedSubCategory,
    feedTypeFilter,
    selectedTagFilter || "",
    selectedTopicId || "",
    globalVideoSourceFilter,
    globalVideoLangFilter,
    searchQuery.trim().toLowerCase(),
    feedSort,
    showFeedVideos ? "vid1" : "vid0",
  ].join("|")

  const communityFeedPosts = React.useMemo(() => {
    const rawCommunity = filteredPosts.filter(p => !isUserCreatedFeedPost(p))
    const sessionSeed =
      activeSession?.sessionId && activeSession?.feedSeed
        ? `${activeSession.sessionId}::${activeSession.feedSeed}`
        : activeSessionId || "cln_bootstrap"

    const domainCtx = {
      professionId: activeProfId,
      professionTitle: activeProfTitle,
      enclaveId: resolvedUserProf?.enclaveId || userData?.professionEnclave || selectedEnclaves[0],
      mappedVideoKey: mapHandyman250IdToProfessionVideoKey(activeProfId) || undefined,
    }

    const prioritizeByProfession = (items: Post[], salt: string, isVideoBucket = false): Post[] => {
      if (items.length <= 1) return items
      const shuffleBucket = (list: Post[], bucketSalt: string) => {
        const shuffled = shuffleArrayForSession(list, sessionSeed, bucketSalt)
        return isVideoBucket
          ? prioritizeFreshSessionVideos(shuffled, recentSessionOpeners, (p) => p.id)
          : shuffled
      }
      if (!homeDisplayConfig.autoPrioritizeLoginProfession) {
        return shuffleBucket(items, `${salt}_all`)
      }
      const ownArea: Post[] = []
      const otherArea: Post[] = []
      for (const p of items) {
        if (isPostInUserProfessionArea(p, domainCtx)) ownArea.push(p)
        else otherArea.push(p)
      }
      const ownShuffled = shuffleBucket(ownArea, `${salt}_own`)
      const otherShuffled = shuffleBucket(otherArea, `${salt}_other`)
      if (ownShuffled.length === 0) return otherShuffled
      if (otherShuffled.length === 0) return ownShuffled
      return applyProfessionRatioMix(ownShuffled, otherShuffled, homeDisplayConfig.professionFeedRatio)
    }

    const isAiGeneratedVideo = (p: Post): boolean =>
      Boolean(
        p.media?.type === 'video' &&
          !p.id?.startsWith('real_human_vid_') &&
          (p.id?.startsWith('gemini_original_post_') ||
            p.id?.startsWith('kling_prof_video_') ||
            p.media?.url?.includes('/videos/connectln-gemini/') ||
            p.media?.url?.includes('/connectln-masterclasses-w') ||
            p.media?.url?.includes('/videos/connectln-commercials/') ||
            p.media?.url?.includes('/videos/connectln-professions/') ||
            p.media?.url?.includes('/videos/connectln-anthem/'))
      )

    const isVintageArchivalNoise = (p: Post): boolean => {
      const hay = `${p.id || ""} ${p.author?.name || ""} ${p.media?.title || ""} ${p.content || ""}`
      return /(?:^|[^0-9])19[2-7]\d(?:$|[^0-9])|\b(handy\s*\(jam\)|prelinger|sitcom-style sponsored film|young man'?s fancy)\b/i.test(hay)
    }

    const isDirectModernRealHumanMp4 = (p: Post): boolean =>
      Boolean(
        p.media?.type === 'video' &&
          !isAiGeneratedVideo(p) &&
          !isVintageArchivalNoise(p) &&
          p.id?.startsWith('real_human_vid_') &&
          Boolean(p.media?.directVideoUrl) &&
          !p.media?.embedUrl
      )

    const isRealHumanOpenWebVideo = (p: Post): boolean => {
      if (p.media?.type !== 'video' || isAiGeneratedVideo(p) || isVintageArchivalNoise(p)) return false
      if (p.id?.startsWith('real_human_vid_')) return true
      const prov = String(p.media?.sourceProvider || '').toLowerCase()
      if (prov && prov !== 'youtube' && prov !== 'dailymotion' && prov !== 'archive_org') return true
      if (p.media?.directVideoUrl && !String(p.media.directVideoUrl).includes('archive.org')) return true
      const emb = String(p.media?.embedUrl || '').toLowerCase()
      if (
        emb &&
        !emb.includes('youtube.com') &&
        !emb.includes('youtu.be') &&
        !emb.includes('dailymotion.com') &&
        !emb.includes('archive.org') &&
        !emb.includes('makertube.net')
      ) {
        return true
      }
      return false
    }

    // 1. MODERN REAL-HUMAN VIDEOS FIRST across all 22 enclaves & professions!
    //    Tier A1: Direct HTML5 `.mp4` modern real-human practitioner videos (NASA HD, PeerTube direct MP4s — instant native playback, 0% AI)
    //    Tier A2: Other verified modern open-web real-human practitioner videos (Vimeo, PeerTube, Wikimedia)
    //    Tier B:  Verified real-human practitioner stream videos (0% AI, cropped native ConnectLn Studio frame)
    //    Tier C:  AI-generated studio clips kept intact at the tail (never stealing Slot #0 from real humans!)
    const directModernRealHumanVideos = prioritizeByProfession(
      rawCommunity.filter(isDirectModernRealHumanMp4),
      "vid_real_direct_mp4",
      true
    )
    const directModernIds = new Set(directModernRealHumanVideos.map(p => p.id))

    const realHumanOpenWebVideos = prioritizeByProfession(
      rawCommunity.filter(p => !directModernIds.has(p.id) && isRealHumanOpenWebVideo(p)),
      "vid_real_openweb",
      true
    )
    const realHumanOpenWebIds = new Set([...directModernIds, ...realHumanOpenWebVideos.map(p => p.id)])

    const realHumanStreamVideos = prioritizeByProfession(
      rawCommunity.filter(
        p =>
          p.media?.type === 'video' &&
          !isAiGeneratedVideo(p) &&
          !isVintageArchivalNoise(p) &&
          !realHumanOpenWebIds.has(p.id) &&
          String(p.media?.sourceProvider || '').toLowerCase() !== 'archive_org' &&
          !String(p.media?.directVideoUrl || '').includes('archive.org') &&
          !String(p.media?.embedUrl || '').includes('archive.org') &&
          !/(?:geo\.|www\.)?dailymotion\.com\/(?:player\.html|embed\/)/i.test(String(p.media?.embedUrl || ''))
      ),
      "vid_real_streams",
      true
    )
    const realHumanStreamIds = new Set(realHumanStreamVideos.map(p => p.id))

    const aiStudioVideos = prioritizeByProfession(
      rawCommunity.filter(
        p =>
          p.media?.type === 'video' &&
          isAiGeneratedVideo(p) &&
          !realHumanOpenWebIds.has(p.id) &&
          !realHumanStreamIds.has(p.id)
      ),
      "vid_ai_tail",
      true
    )

    // Lead with Real-Human Practitioner Streams (2) : Direct-MP4 Real-Human Videos (1) : Open-Web Real-Human (1)
    // so ALL 160+ real-human practitioner YouTube videos + 27 direct-MP4 real-human videos appear right at the top!
    const allRealHumanVideos: Post[] = []
    let rhDirIdx = 0
    let rhStreamIdx = 0
    let rhOpenIdx = 0
    while (
      rhDirIdx < directModernRealHumanVideos.length ||
      rhStreamIdx < realHumanStreamVideos.length ||
      rhOpenIdx < realHumanOpenWebVideos.length
    ) {
      if (rhStreamIdx < realHumanStreamVideos.length) allRealHumanVideos.push(realHumanStreamVideos[rhStreamIdx++])
      if (rhDirIdx < directModernRealHumanVideos.length) allRealHumanVideos.push(directModernRealHumanVideos[rhDirIdx++])
      if (rhStreamIdx < realHumanStreamVideos.length) allRealHumanVideos.push(realHumanStreamVideos[rhStreamIdx++])
      if (rhOpenIdx < realHumanOpenWebVideos.length) allRealHumanVideos.push(realHumanOpenWebVideos[rhOpenIdx++])
    }

    // Blend Real-Human videos with AI Studio Originals (1 AI Original after every 2 Real-Human videos)
    // so users see both authentic practitioner streams AND smooth AI Originals throughout the feed.
    const orderedVideos: Post[] = []
    let realIdx = 0
    let aiIdx = 0
    while (realIdx < allRealHumanVideos.length) {
      for (let k = 0; k < 2 && realIdx < allRealHumanVideos.length; k++) {
        orderedVideos.push(allRealHumanVideos[realIdx++])
      }
      if (aiIdx < aiStudioVideos.length) {
        orderedVideos.push(aiStudioVideos[aiIdx++])
      }
    }
    while (aiIdx < aiStudioVideos.length) {
      orderedVideos.push(aiStudioVideos[aiIdx++])
    }

    // 2. Classify Non-Video LinkedIn-Style Posts into diverse sub-buckets
    const allNonVideo = rawCommunity.filter(p => p.media?.type !== 'video')
    const interactivePosts = prioritizeByProfession(
      allNonVideo.filter(
        p =>
          p.postType === 'poll' ||
          p.postType === 'document' ||
          p.postType === 'celebration' ||
          p.media?.type === 'model3d'
      ),
      "nv_interactive"
    )
    const interactiveIds = new Set(interactivePosts.map(p => p.id))

    const photoPosts = prioritizeByProfession(
      allNonVideo.filter(p => !interactiveIds.has(p.id) && p.media?.type === 'image'),
      "nv_photo"
    )
    const photoIds = new Set(photoPosts.map(p => p.id))

    const insightPosts = prioritizeByProfession(
      allNonVideo.filter(p => !interactiveIds.has(p.id) && !photoIds.has(p.id)),
      "nv_insight"
    )

    // Interleave Editorial Photos, Interactive Polls/Playbooks/3D/Celebrations, and Insights/Articles
    const orderedNonVideo: Post[] = []
    let phIdx = 0
    let inIdx = 0
    let arIdx = 0
    while (phIdx < photoPosts.length || inIdx < interactivePosts.length || arIdx < insightPosts.length) {
      if (phIdx < photoPosts.length) orderedNonVideo.push(photoPosts[phIdx++])
      if (inIdx < interactivePosts.length) orderedNonVideo.push(interactivePosts[inIdx++])
      if (arIdx < insightPosts.length) orderedNonVideo.push(insightPosts[arIdx++])
      if (phIdx < photoPosts.length) orderedNonVideo.push(photoPosts[phIdx++])
    }

    const stabilizeFeedOrder = (computed: Post[]): Post[] => {
      if (computed.length === 0) return computed
      // Wait until client hydration & unique session ID are active before pinning the feed head
      if (!hasHydrated || (!activeSession?.sessionId && !activeSessionId)) {
        return computed
      }

      const rawById = new Map<string, Post>()
      for (const p of rawCommunity) {
        if (p?.id && !rawById.has(p.id)) rawById.set(p.id, p)
      }
      for (const p of computed) {
        if (p?.id) rawById.set(p.id, p)
      }

      const pinTargetCount = Math.max(12, visibleStreamCountRef.current + 4)
      const prev = pinnedFeedOrderRef.current

      // Reset pin ONLY when the user explicitly changes filter, search, enclave, sort, or Videos On/Off
      if (prev.filterKey !== explicitFeedFilterKey || prev.pinnedIds.length === 0) {
        pinnedFeedOrderRef.current = {
          filterKey: explicitFeedFilterKey,
          pinnedIds: computed.slice(0, pinTargetCount).map((p) => p.id),
        }
        return computed
      }

      // Preserve every already-rendered/pinned card in its EXACT index so playing videos NEVER cut off or rotate!
      const pinnedPosts: Post[] = []
      const usedIds = new Set<string>()
      for (const id of prev.pinnedIds) {
        const match = rawById.get(id)
        if (match && !usedIds.has(match.id)) {
          if (!showFeedVideos && match.media?.type === 'video') continue
          pinnedPosts.push(match)
          usedIds.add(match.id)
        }
      }

      const remainder: Post[] = []
      for (const p of computed) {
        if (p?.id && !usedIds.has(p.id)) {
          remainder.push(p)
          usedIds.add(p.id)
        }
      }

      const merged = [...pinnedPosts, ...remainder]
      // Expand pinned prefix monotonically as the user scrolls deeper so lower cards never jump either
      if (merged.length > prev.pinnedIds.length && pinTargetCount > prev.pinnedIds.length) {
        pinnedFeedOrderRef.current = {
          filterKey: explicitFeedFilterKey,
          pinnedIds: merged.slice(0, pinTargetCount).map((p) => p.id),
        }
      }
      return merged
    }

    // If user explicitly picked a specific video source filter or language filter, return the filtered videos directly
    if (globalVideoSourceFilter !== 'all' || globalVideoLangFilter !== 'all') {
      return stabilizeFeedOrder(orderedVideos.length > 0 ? orderedVideos : rawCommunity)
    }

    // 3. Enforce Vibrant 50% Real-Human Video / 50% Original Editorial Rhythm
    //    So users immediately see real-human practitioner videos right at the top and continuously as they scroll!
    const maxBalancedVideos =
      orderedNonVideo.length > 0
        ? Math.min(orderedVideos.length, Math.max(12, orderedNonVideo.length))
        : orderedVideos.length
    // If the user turned OFF videos in their feed, show a 100% calm reading feed (articles, photos, polls, playbooks, celebrations)
    if (!showFeedVideos) {
      return stabilizeFeedOrder(orderedNonVideo)
    }

    const balancedVideos = orderedVideos.slice(0, maxBalancedVideos)

    const blended: Post[] = []
    let nvIdx = 0
    let vIdx = 0

    // Top 3 spotlight slots: [Real-Human Video #1, Tailored Original Editorial/Poll/Playbook, Real-Human Video #2]
    if (vIdx < balancedVideos.length) blended.push(balancedVideos[vIdx++])
    if (nvIdx < orderedNonVideo.length) blended.push(orderedNonVideo[nvIdx++])
    if (vIdx < balancedVideos.length) blended.push(balancedVideos[vIdx++])

    // Repeating balanced 1:1 cycle: [Real-Human Video, Original Editorial/Poll/Playbook/Photo]
    while (nvIdx < orderedNonVideo.length || vIdx < balancedVideos.length) {
      if (vIdx < balancedVideos.length) blended.push(balancedVideos[vIdx++])
      if (nvIdx < orderedNonVideo.length) blended.push(orderedNonVideo[nvIdx++])
    }

    return stabilizeFeedOrder(blended.length > 0 ? blended : rawCommunity)
  }, [
    filteredPosts,
    hasHydrated,
    explicitFeedFilterKey,
    activeSessionId,
    activeSession?.sessionId,
    activeSession?.feedSeed,
    recentSessionOpeners,
    homeDisplayConfig.autoPrioritizeLoginProfession,
    homeDisplayConfig.professionFeedRatio,
    activeProfId,
    activeProfTitle,
    resolvedUserProf?.enclaveId,
    userData?.professionEnclave,
    selectedEnclaves,
    globalVideoSourceFilter,
    globalVideoLangFilter,
    searchQuery,
    showFeedVideos,
  ])

  // Remember this session's opening video so subsequent logins always open with a fresh video
  useEffect(() => {
    if (!activeSessionId || communityFeedPosts.length === 0) return
    const firstVideo = communityFeedPosts.find((p) => p.media?.type === "video")
    if (firstVideo?.id) {
      recordSessionOpener(firstVideo.id, activeSessionId)
    }
  }, [activeSessionId, communityFeedPosts])
  const remainingStreamPosts = communityFeedPosts.slice(3)

  useEffect(() => {
    setVisibleStreamCount(8)
  }, [activeFeedCategory, activeFeedSubCategory, feedTypeFilter, selectedTagFilter, searchQuery, selectedEnclaves])

  useEffect(() => {
    if (activeTab !== 'home') return
    const node = feedLoadMoreRef.current
    if (!node || remainingStreamPosts.length <= visibleStreamCount || typeof IntersectionObserver === 'undefined') return
    const observer = new IntersectionObserver(
      (entries) => {
        if (entries[0]?.isIntersecting) {
          setVisibleStreamCount((prev) => Math.min(remainingStreamPosts.length, prev + 16))
        }
      },
      { rootMargin: '400px' }
    )
    observer.observe(node)
    return () => observer.disconnect()
  }, [activeTab, remainingStreamPosts.length, visibleStreamCount])

  const infiniteCategoryQueue = React.useMemo(
    () =>
      shuffleArrayForSession(
        buildInfiniteCategoryRotationQueue(activeProfId),
        activeSession?.sessionId && activeSession?.feedSeed
          ? `${activeSession.sessionId}::${activeSession.feedSeed}`
          : activeSessionId || "cln_bootstrap",
        "infinite_categories"
      ),
    [activeProfId, activeSession?.sessionId, activeSession?.feedSeed, activeSessionId]
  )

  const canAutoContinueCategories = Boolean(
    activeTab === 'home' &&
      !searchQuery.trim() &&
      !selectedTagFilter &&
      feedTypeFilter === 'all' &&
      (activeFeedCategory === 'for_you' || activeFeedCategory === 'following')
  )

  useEffect(() => {
    setInfiniteCategoryBatches([])
    infiniteRotationCursorRef.current = 0
    infiniteBatchCounterRef.current = 0
    infiniteSeenYoutubeIdsRef.current = new Set()
    lastInfiniteAppendMsRef.current = 0
  }, [
    activeProfId,
    activeFeedCategory,
    activeFeedSubCategory,
    feedTypeFilter,
    selectedTagFilter,
    searchQuery,
    selectedEnclaves
  ])

  const appendNextCategoryVideoBatch = React.useCallback(
    (forceImmediate: boolean = false) => {
      if (!infiniteCategoryQueue.length) return
      const now = Date.now()
      if (!forceImmediate && now - lastInfiniteAppendMsRef.current < 320) return
      lastInfiniteAppendMsRef.current = now

      const seen = infiniteSeenYoutubeIdsRef.current
      if (seen.size === 0) {
        for (const p of communityFeedPosts) {
          if (p.media?.youtubeId) seen.add(p.media.youtubeId)
        }
        for (const p of myPublishedPosts) {
          if (p.media?.youtubeId) seen.add(p.media.youtubeId)
        }
      }

      const totalCategories = infiniteCategoryQueue.length
      let chosenCandidate: InfiniteCategoryCandidate | null = null
      let chosenPosts: Post[] = []
      const batchNumber = infiniteBatchCounterRef.current + 1

      let fallbackCandidate: InfiniteCategoryCandidate | null = null
      let fallbackPosts: Post[] = []

      for (let attempt = 0; attempt < Math.min(14, totalCategories); attempt++) {
        const idx = (infiniteRotationCursorRef.current + attempt) % totalCategories
        const candidate = infiniteCategoryQueue[idx]
        const tempSeen = new Set(seen)
        const { posts: batchPosts, unseenCount } = buildInfiniteProfessionVideoBatch({
          candidate,
          seenYoutubeIds: tempSeen,
          batchIndex: batchNumber,
          maxVideos: 4
        })
        if (!fallbackCandidate && batchPosts.length > 0) {
          fallbackCandidate = candidate
          fallbackPosts = batchPosts
        }
        if (unseenCount > 0 && batchPosts.length > 0) {
          chosenCandidate = candidate
          chosenPosts = batchPosts
          infiniteRotationCursorRef.current = (idx + 1) % totalCategories
          for (const p of batchPosts) {
            if (p.media?.youtubeId) seen.add(p.media.youtubeId)
          }
          break
        }
      }

      if (!chosenCandidate && fallbackCandidate && fallbackPosts.length > 0) {
        chosenCandidate = fallbackCandidate
        chosenPosts = fallbackPosts
        infiniteRotationCursorRef.current = (infiniteRotationCursorRef.current + 1) % totalCategories
      }

      if (!chosenCandidate || chosenPosts.length === 0) return

      infiniteBatchCounterRef.current = batchNumber
      setInfiniteCategoryBatches((prev) => [
        ...prev,
        {
          batchId: `inf_batch_${batchNumber}_${chosenCandidate!.profId}`,
          batchIndex: batchNumber,
          candidate: chosenCandidate!,
          posts: chosenPosts
        }
      ])
    },
    [infiniteCategoryQueue, communityFeedPosts, myPublishedPosts]
  )

  useEffect(() => {
    if (!canAutoContinueCategories) return
    if (remainingStreamPosts.length > visibleStreamCount) return
    const node = infiniteEndSentinelRef.current
    if (!node) return

    const checkProximityAndAppend = () => {
      if (!infiniteEndSentinelRef.current) return
      const rect = infiniteEndSentinelRef.current.getBoundingClientRect()
      if (rect.top <= window.innerHeight + 750) {
        appendNextCategoryVideoBatch(false)
      }
    }

    let observer: IntersectionObserver | null = null
    if (typeof IntersectionObserver !== 'undefined') {
      observer = new IntersectionObserver(
        (entries) => {
          if (entries[0]?.isIntersecting) {
            appendNextCategoryVideoBatch(false)
          }
        },
        { rootMargin: '750px 0px' }
      )
      observer.observe(node)
    }

    window.addEventListener('scroll', checkProximityAndAppend, { passive: true })
    // Check once on mount in case the user is already near the bottom of the feed
    const initialTimer = window.setTimeout(checkProximityAndAppend, 120)

    return () => {
      observer?.disconnect()
      window.removeEventListener('scroll', checkProximityAndAppend)
      window.clearTimeout(initialTimer)
    }
  }, [
    canAutoContinueCategories,
    remainingStreamPosts.length,
    visibleStreamCount,
    infiniteCategoryBatches.length,
    appendNextCategoryVideoBatch
  ])

  const handleInfiniteToggleReaction = (postId: string, reaction: ReactionType | null) => {
    setInfiniteCategoryBatches((prev) =>
      prev.map((batch) => ({
        ...batch,
        posts: batch.posts.map((post) => {
          if (post.id !== postId) return post
          const currentReaction = post.userReaction
          const nextReaction = currentReaction === reaction ? null : reaction
          const nextBreakdown = { ...post.stats.reactionsBreakdown }
          let nextLikes = post.stats.likesCount
          if (currentReaction && nextBreakdown[currentReaction] > 0) {
            nextBreakdown[currentReaction] = Math.max(0, nextBreakdown[currentReaction] - 1)
            nextLikes = Math.max(0, nextLikes - 1)
          }
          if (nextReaction) {
            nextBreakdown[nextReaction] = (nextBreakdown[nextReaction] || 0) + 1
            nextLikes += 1
          }
          return {
            ...post,
            userReaction: nextReaction,
            stats: {
              ...post.stats,
              likesCount: nextLikes,
              reactionsBreakdown: nextBreakdown
            }
          }
        })
      }))
    )
  }

  const handleInfiniteToggleSave = (postId: string) => {
    setInfiniteCategoryBatches((prev) =>
      prev.map((batch) => ({
        ...batch,
        posts: batch.posts.map((post) =>
          post.id === postId ? { ...post, isSaved: !post.isSaved } : post
        )
      }))
    )
  }

  const handleInfiniteAddComment = (postId: string, commentText: string) => {
    if (!commentText.trim()) return
    const newComment: Post['comments'][number] = {
      id: `c_inf_${Date.now()}`,
      author: {
        name: userData.name,
        headline: userData.headline,
        avatar: userData.avatar,
        connectionDegree: 'You'
      },
      content: commentText.trim(),
      timestamp: 'Just now',
      createdAtMs: Date.now(),
      likesCount: 0,
      isLiked: false,
      replies: []
    }
    setInfiniteCategoryBatches((prev) =>
      prev.map((batch) => ({
        ...batch,
        posts: batch.posts.map((post) =>
          post.id === postId
            ? {
                ...post,
                comments: [newComment, ...(post.comments || [])],
                stats: { ...post.stats, commentsCount: post.stats.commentsCount + 1 }
              }
            : post
        )
      }))
    )
  }

  if (!hasHydrated || isAuthenticated !== true) {
    const isRedirectingToSignIn = isAuthenticated === false
    return (
      <div className="min-h-screen w-full max-w-full overflow-x-hidden bg-[var(--bg-core,#f3f2f0)] text-[var(--text-pure,#18181b)] antialiased flex flex-col">
        <header
          className="sticky top-0 z-50 w-full border-b border-zinc-200/90 dark:border-[#2a2723] bg-white/95 dark:bg-[#171513] text-zinc-900 dark:text-[#F5F0EB] backdrop-blur-md"
          style={{ paddingTop: "env(safe-area-inset-top, 0px)" }}
        >
          <div className="mx-auto flex h-14 max-w-7xl items-center justify-between px-4 sm:px-6 gap-3">
            <ConnectInLogo size="sm" showSubtitle={true} className="shrink-0" />
            <div className="flex items-center gap-2 text-xs font-semibold text-zinc-600 dark:text-stone-300 min-w-0">
              <span className="h-2 w-2 rounded-full bg-emerald-500 animate-pulse shrink-0" />
              <span className="truncate">
                {isRedirectingToSignIn
                  ? "Redirecting to ConnectLn sign in..."
                  : "Connecting to your ConnectLn profile..."}
              </span>
            </div>
          </div>
        </header>

        {/* Welcoming Center Card — Reassures users while ConnectLn prepares their personalized workspace */}
        <div
          data-testid="connectln-profile-preparing-screen"
          className="flex-1 flex items-center justify-center px-4 py-10 sm:py-16"
        >
          <div className="w-full max-w-md rounded-2xl border border-zinc-200/90 dark:border-zinc-800 bg-white dark:bg-zinc-900 p-6 sm:p-8 shadow-sm text-center space-y-5">
            {/* Animated Brand Emblem Spinner — Official ConnectLn Logo */}
            <div className="relative mx-auto flex h-[72px] w-[72px] items-center justify-center">
              <div className="absolute inset-0 rounded-full border-[3px] border-sky-100 dark:border-zinc-800" />
              <div className="absolute inset-0 rounded-full border-[3px] border-transparent border-t-[#0A66C2] border-r-emerald-500 animate-spin" />
              <div className="flex h-12 w-12 items-center justify-center rounded-full bg-[#1a1917] overflow-hidden shadow-sm border border-zinc-900/10 dark:border-white/15">
                <ConnectLnSymbol className="h-full w-full" />
              </div>
            </div>

            <div className="space-y-2">
              <span className="inline-flex items-center gap-1.5 rounded-full bg-emerald-50 dark:bg-emerald-950/40 border border-emerald-200/80 dark:border-emerald-800/60 px-3 py-0.5 text-[11px] font-bold text-emerald-700 dark:text-emerald-300">
                <span className="h-1.5 w-1.5 rounded-full bg-emerald-500 animate-ping" />
                <span>{isRedirectingToSignIn ? "Opening Sign In" : "Preparing Your Workspace"}</span>
              </span>

              <h1 className="text-lg sm:text-xl font-extrabold tracking-tight text-zinc-900 dark:text-zinc-100 leading-snug">
                {isRedirectingToSignIn
                  ? "Taking you to ConnectLn Sign In..."
                  : "Please be patient — ConnectLn is preparing your profile"}
              </h1>

              <p className="text-xs sm:text-sm text-zinc-600 dark:text-zinc-400 leading-relaxed">
                {isRedirectingToSignIn
                  ? "Hold on for a moment while we bring up your secure sign-in screen."
                  : "We are setting up your personalized Home feed, Jobs, and Learning space for an exciting user experience. You will be in momentarily!"}
              </p>
            </div>

            {/* Live Progress Bar */}
            <div className="h-1.5 w-full overflow-hidden rounded-full bg-zinc-100 dark:bg-zinc-800">
              <div className="h-full w-2/3 rounded-full bg-gradient-to-r from-[#0A66C2] via-sky-400 to-emerald-500 animate-pulse" />
            </div>

            {/* Clear 3-Step Preparation Indicators */}
            {!isRedirectingToSignIn && (
              <div className="rounded-xl bg-zinc-50 dark:bg-zinc-800/50 border border-zinc-200/70 dark:border-zinc-800 p-3 text-left space-y-2 text-[11.5px] font-medium text-zinc-600 dark:text-zinc-300">
                <div className="flex items-center gap-2">
                  <ShieldCheck className="h-3.5 w-3.5 text-emerald-600 dark:text-emerald-400 shrink-0" />
                  <span>Verifying your ConnectLn credentials &amp; profile</span>
                </div>
                <div className="flex items-center gap-2">
                  <Sparkles className="h-3.5 w-3.5 text-[#0A66C2] dark:text-sky-400 shrink-0" />
                  <span>Tailoring Home, Jobs &amp; Learn to your profession</span>
                </div>
                <div className="flex items-center gap-2">
                  <Globe className="h-3.5 w-3.5 text-amber-600 dark:text-amber-400 shrink-0" />
                  <span>Loading your network, messages &amp; live briefings</span>
                </div>
              </div>
            )}
          </div>
        </div>
      </div>
    )
  }

  return (
    <div className="min-h-screen w-full max-w-full overflow-x-hidden bg-[var(--bg-core,#f3f2f0)] text-[var(--text-pure,#18181b)] antialiased transition-colors duration-300 selection:bg-[#0A66C2] selection:text-white">
      {/* Meeting reminders (15 / 30 min before scheduled meetings) */}
      <MeetingReminders
        onOpenMessaging={() => setActiveTab('messaging' as any)}
        onOpenCalendar={() => {
          setMessagingInitialMode('calendar')
          setActiveTab('messaging' as any)
        }}
      />
      {/* Mandatory phone + 2FA for every account (incl. Google / Microsoft Entra ID SSO) */}
      {isAuthenticated === true && !isAuthModalOpen && (
        <ConnectLnPhoneVerificationGate
          viewerName={userData?.name}
          viewerEmail={userData?.email}
          viewerPhone={userData?.phone}
          viewerId={userData?.id}
          onSignOut={handleSignOut}
        />
      )}
      {/* Live Incoming Voice & Video Call Ringing Banner (signed-in users only) */}
      {isAuthenticated === true && !isAuthModalOpen && (
      <ConnectLnIncomingCallBanner
        viewerName={userData?.name}
        viewerEmail={userData?.email}
        viewerPhone={userData?.phone}
        viewerAvatar={userData?.avatar}
        isAlreadyInCallStudio={Boolean(activeGlobalWhatsAppCall)}
        onAcceptIncomingCall={(callId, callerName, mode, callerPhone, callerAvatar) => {
          setActiveGlobalWhatsAppCall({
            callId,
            callerName,
            callerPhone,
            callerAvatar,
            mode,
          })
        }}
      />
      )}
      {/* Global Full-Screen WhatsApp-Style Direct Voice & Video Call Modal */}
      {activeGlobalWhatsAppCall && (
        <ConnectLnWhatsAppCallModal
          key={activeGlobalWhatsAppCall.callId}
          open={true}
          onClose={() => {
            setActiveGlobalWhatsAppCall(null)
            if (typeof window !== 'undefined' && window.location.search.includes('waCall=')) {
              window.history.replaceState(null, '', '/connectin')
            }
          }}
          initialCallId={activeGlobalWhatsAppCall.callId}
          initialMode={activeGlobalWhatsAppCall.mode || 'video'}
          isIncomingAnswer={true}
          targetLabel={activeGlobalWhatsAppCall.callerName || 'ConnectLn Caller'}
          targetPhone={activeGlobalWhatsAppCall.callerPhone}
          targetAvatar={activeGlobalWhatsAppCall.callerAvatar}
          callerName={userData?.name || 'ConnectLn Member'}
          callerEmail={userData?.email}
          callerAvatar={userData?.avatar}
        />
      )}
      {/* Top Sticky Navigation */}
      <ConnectLnNavbar
        activeTab={activeTab}
        activeWorkBusinessItem={workBusinessSection}
        onSelectWorkBusinessItem={(itemId) => {
          setWorkBusinessSection(itemId)
          setActiveTab('workbusiness')
        }}
        onSelectTab={(tab) => {
          if (tab === 'profile') setInspectedMember(null)
          if (tab === 'learning') {
            setFocusedLearnLessonId(null)
            setFocusedLearnCategory(null)
          }
          if (tab === 'network') {
            setNetworkInitialSubTab('connections')
            setNetworkResetTrigger((prev) => prev + 1)
          }
          setActiveTab(tab as any)
          setSelectedTagFilter(null)
          if (typeof window !== 'undefined') {
            window.scrollTo({ top: 0, left: 0, behavior: 'auto' })
            document.documentElement.scrollTop = 0
            document.body.scrollTop = 0
          }
          if (userData?.name) {
            const tabTelemetryMap: Record<string, { title: string; category: 'Learning' | 'Alerts' | 'Media' | 'Feed Post' | 'Jobs' | 'Marketplace' | 'Pulse' | 'Profile' }> = {
              learning: { title: 'Reached ConnectLn Learning & Trade Mastery Academy', category: 'Learning' },
              notifications: { title: 'Checked ConnectLn Live Alerts & Dispatch Signals', category: 'Alerts' },
              media: { title: 'Explored ConnectLn Media & Video Briefings', category: 'Media' },
              jobs: { title: 'Browsed Verified Trade & Career Opportunities (Jobs)', category: 'Jobs' },
              marketplace: { title: 'Visited ConnectLn Marketplace & Equipment Solutions', category: 'Marketplace' },
              pulserooms: { title: 'Joined ConnectLn Live Pulse Audio Rooms', category: 'Pulse' },
              vibe: { title: 'Opened ConnectLn Pulse & Unified Communications', category: 'Pulse' },
              messaging: { title: 'Opened ConnectLn Direct Messaging & Dispatch', category: 'Alerts' }
            }
            const mapped = tabTelemetryMap[String(tab)]
            if (mapped) {
              recordLiveContentReach({
                userName: userData.name,
                title: mapped.title,
                category: mapped.category,
                actorName: userData.name
              })
            }
          }
        }}
        user={userData}
        unreadMessagesCount={1}
        searchQuery={searchQuery}
        onSearchChange={setSearchQuery}
        suggestedPeople={suggestedPeople}
        onToggleConnect={handleToggleConnect}
        onSelectMember={handleInspectMember}
        onOpenAIAssistant={() => setIsAIAssistantOpen(true)}
        onOpenUniversalSearch={() => setIsUniversalSearchOpen(true)}
        onOpenAuthModal={() => setIsAuthModalOpen(true)}
        onOpenVideoGuide={() => setIsVideoGuideOpen(true)}
        onSignOut={handleSignOut}
        activeWorkspace={activeWorkspace}
        onSelectWorkspace={(ws) => {
          setActiveWorkspace(ws)
          if (ws === 'personal') setActiveTab('home')
          else if (ws === 'enterprise') setActiveTab('procurement')
          else if (ws === 'creator') setActiveTab('media')
          else if (ws === 'seller') setActiveTab('sellercenter')
        }}
      />

      {/* Slim ConnectLn 360 Desktop Left App Rail */}
      <ConnectLn360LeftRail
        activeTab={activeTab}
        onSelectTab={(tab) => {
          if (tab === 'profile') setInspectedMember(null)
          if (tab === 'learning') {
            setFocusedLearnLessonId(null)
            setFocusedLearnCategory(null)
          }
          if (tab === 'network') {
            setNetworkInitialSubTab('connections')
            setNetworkResetTrigger((prev) => prev + 1)
          }
          setActiveTab(tab as any)
          setSelectedTagFilter(null)
          if (typeof window !== 'undefined') {
            window.scrollTo({ top: 0, left: 0, behavior: 'auto' })
            document.documentElement.scrollTop = 0
            document.body.scrollTop = 0
          }
        }}
        unreadMessagesCount={1}
        onOpenAIAssistant={() => setIsAIAssistantOpen(true)}
        isAdminUser={isSuperAdminUser(userData)}
      />

      {/* Main Content Area (Shifted beside 68px Desktop Rail on lg+; Mobile Phone Responsive Container) */}
      <div className="lg:pl-[68px] w-full min-w-0 max-w-full overflow-x-clip">
      <main
        className={
          activeTab === 'home'
            ? "mx-auto w-full max-w-[1460px] px-0 sm:px-4 pt-2 sm:pt-5 pb-24 lg:pb-12 min-w-0 overflow-x-clip"
            : activeTab === 'messaging' ||
          activeTab === 'powerapps' ||
          activeTab === 'noctissocial' ||
          activeTab === 'noctisclinic' ||
          activeTab === 'docs' ||
          activeTab === 'sheets' ||
          activeTab === 'slides' ||
          activeTab === 'sign' ||
          activeTab === 'invoice' ||
          activeTab === 'boards' ||
          activeTab === 'forms' ||
          activeTab === 'servicedesk'
            ? "mx-auto w-full max-w-[1480px] px-2 sm:px-4 pt-2 sm:pt-3 pb-24 lg:pb-4 min-w-0 overflow-x-clip"
            : "mx-auto w-full max-w-[1460px] px-2.5 sm:px-4 pt-2.5 sm:pt-5 pb-24 lg:pb-12 min-w-0 overflow-x-clip"
        }
      >
        {/* VIEW 1: HOME FEED */}
        {activeTab === 'home' && (
          <div className="grid grid-cols-1 md:grid-cols-12 lg:grid-cols-[216px_minmax(0,862px)] xl:grid-cols-[210px_minmax(0,862px)_minmax(200px,1fr)] min-[1420px]:grid-cols-[224px_862px_minmax(210px,1fr)] gap-4">
            {/* Left Rail (Profile summary & communities — visible on mobile, tablet & desktop) */}
            <div className="block md:col-span-4 lg:col-span-1 min-w-0">
              <LeftSidebarProfile
                user={userData}
                onViewProfile={() => {
                  setInspectedMember(null)
                  setActiveTab('profile')
                }}
                onSelectTag={(tag) => {
                  setSelectedTagFilter(tag)
                  setActiveFeedCategory('for_you')
                }}
                onNavigateTab={(tab) => {
                  if (tab === 'profile') setInspectedMember(null)
                  if (tab === 'network') {
                    setNetworkInitialSubTab('connections')
                    setNetworkResetTrigger((prev) => prev + 1)
                  }
                  setActiveTab(tab as any)
                }}
                onOpenIDModal={() => setIsIDModalOpen(true)}
                onOpenInboundBountiesModal={() => setIsInboundBountiesModalOpen(true)}
                onOpenAuthModal={() => setIsAuthModalOpen(true)}
                onOpenAnalytics={(tab) => {
                  if (tab === 'viewers') {
                    setNetworkInitialSubTab('profile_viewers')
                    setActiveTab('network')
                  } else {
                    setAnalyticsModalTab(tab)
                    setIsAnalyticsModalOpen(true)
                  }
                }}
              />
            </div>

            {/* Center Rail (Post Creator & Post Feed — 860px Studio Stage; Edge-to-Edge LinkedIn Mobile Flow) */}
            <div style={{ overflowAnchor: "none" }} className="md:col-span-8 lg:col-span-1 min-w-0 space-y-2 sm:space-y-3">
              {/* LinkedIn-Style Top "Start a post" Box (Admin Home Display Controls now live cleanly in Backend) */}
              {homeDisplayConfig.sections.showPostCreator && (
                <PostCreator user={userData} onAddPost={handleAddPost} />
              )}

              {/* Top Videos Tiered Strictly to the Selected Logged-In Profession */}
              {homeDisplayConfig.sections.showTopProfessionVideos && communityFeedPosts.length > 0 && (
                <div className="space-y-2 sm:space-y-3">
                  {/* Subtle LinkedIn-style Profession Feed Status Line + 1-Click Feed Videos On/Off Toggle */}
                  <div className="flex flex-wrap items-center justify-between gap-2 px-3 sm:px-1 py-0.5 text-[11px] text-zinc-500 dark:text-zinc-400">
                    <span className="font-semibold text-zinc-700 dark:text-zinc-300 truncate">
                      {resolvedUserProf?.title || userData.profession || "Master Carpenter"}
                    </span>
                    <div className="hidden sm:block h-[1px] flex-1 bg-zinc-200 dark:bg-zinc-800 mx-2" />
                    <div className="flex items-center gap-2 shrink-0">
                      {activeSessionId ? (
                        <span
                          title={`Unique ConnectLn Session ID: ${activeSessionId}`}
                          data-connectln-session-id={activeSessionId}
                          className="hidden sm:inline-flex items-center rounded-full border border-zinc-200 dark:border-zinc-700 bg-zinc-50 dark:bg-zinc-900 px-2 py-0.5 font-mono text-[10px] font-semibold text-zinc-500 dark:text-zinc-400"
                        >
                          SID: {activeSessionId.replace(/^cln_sess_/i, "").slice(-8).toUpperCase()}
                        </span>
                      ) : null}
                      <span className="font-semibold text-[#0A66C2] dark:text-sky-400">
                        {!showFeedVideos
                          ? "Articles, Photos & Polls"
                          : isLoadingExactProfVideos
                          ? "Matching..."
                          : homeDisplayConfig.autoPrioritizeLoginProfession
                          ? `${homeDisplayConfig.professionFeedRatio}% Own Field · ${100 - homeDisplayConfig.professionFeedRatio}% Other`
                          : exactProfessionVideos.length > 0
                          ? `${exactProfessionVideos.length} Exact Match`
                          : "Live Stream"}
                      </span>
                      <button
                        type="button"
                        data-testid="toggle-feed-videos-btn"
                        onClick={() => setShowFeedVideos(!showFeedVideos)}
                        title={showFeedVideos ? "Hide videos from your Home feed" : "Show videos in your Home feed"}
                        className={`inline-flex items-center gap-1.5 rounded-full border px-2.5 py-0.5 text-[10.5px] font-bold transition-colors cursor-pointer ${
                          showFeedVideos
                            ? "border-zinc-300 bg-white text-zinc-700 hover:bg-zinc-100 dark:border-zinc-700 dark:bg-zinc-900 dark:text-zinc-200 dark:hover:bg-zinc-800"
                            : "border-amber-300 bg-amber-50 text-amber-900 hover:bg-amber-100 dark:border-amber-700/60 dark:bg-amber-950/40 dark:text-amber-200"
                        }`}
                      >
                        <span
                          className={`inline-block h-1.5 w-1.5 rounded-full ${
                            showFeedVideos ? "bg-emerald-500" : "bg-amber-500"
                          }`}
                        />
                        <span>{showFeedVideos ? "Videos: On" : "Videos: Off"}</span>
                      </button>
                    </div>
                  </div>
                  {!showFeedVideos && (
                    <div className="mx-3 sm:mx-0 flex flex-wrap items-center justify-between gap-2 rounded-xl border border-zinc-200/90 dark:border-zinc-800 bg-zinc-50/90 dark:bg-zinc-900/80 px-3.5 py-2 text-[11.5px] text-zinc-600 dark:text-zinc-300">
                      <span>Videos are turned off in your feed — showing articles, editorial photos, polls &amp; playbooks.</span>
                      <button
                        type="button"
                        onClick={() => setShowFeedVideos(true)}
                        className="rounded-full bg-[#0A66C2] hover:bg-[#004182] px-3 py-1 text-[11px] font-bold text-white transition-colors cursor-pointer shrink-0"
                      >
                        Turn Videos On
                      </button>
                    </div>
                  )}
                  {communityFeedPosts.slice(0, 3).map((post) => (
                    <FeedPostCard
                      key={post.id}
                      post={post}
                      currentUser={userData}
                      onToggleReaction={handleToggleReaction}
                      onAddComment={handleAddComment}
                      onLikeComment={handleLikeComment}
                      onToggleSave={handleToggleSave}
                      onVotePoll={handleVotePoll}
                      onSelectMember={handleInspectMember}
                      onDeletePost={handleDeletePost}
                      onRepost={handleRepostPost}
                    />
                  ))}
                </div>
              )}

              {/* Live Veterans, DoD SkillBridge, MOS Translator & SDVOSB Activities Card (Desktop/Tablet — accessible via Menu on mobile) */}
              {homeDisplayConfig.sections.showVeteransHubCard && (
                <div className="hidden md:block">
                  <HomeVeteransActivityCard
                    onOpenVeteransHub={() => setActiveTab('veterans')}
                    onFilterToVeteransFeed={() => {
                      if (isSuperAdminUser(userData)) {
                        handleSwitchActiveProfession('veteran_mos_civilian_operations_leader')
                      } else {
                        setActiveTab('veterans')
                      }
                    }}
                  />
                </div>
              )}

              {/* ConnectLn Sovereign Operator Suite (Desktop/Tablet — accessible via Business Hub on mobile) */}
              {homeDisplayConfig.sections.showSovereignSuiteHub && (
                <div className="hidden md:block">
                  <ConnectLnSovereignSuiteHub
                    userName={userData?.name}
                    userHeadline={userData?.headline}
                    userPhone={userData?.phone}
                  />
                </div>
              )}

              {/* Clean Full-Bleed WSJ-Format Feed Video & Editorial Posts (Zero Duplicate 3-Card Widget Above!) */}
              {myPublishedPosts.length > 0 && (
                <div className="space-y-2 sm:space-y-3">
                  {myPublishedPosts.slice(0, visibleMyPostsCount).map((post) => (
                    <FeedPostCard
                      key={post.id}
                      post={post}
                      currentUser={userData}
                      onToggleReaction={handleToggleReaction}
                      onAddComment={handleAddComment}
                      onLikeComment={handleLikeComment}
                      onToggleSave={handleToggleSave}
                      onVotePoll={handleVotePoll}
                      onSelectMember={handleInspectMember}
                      onDeletePost={handleDeletePost}
                      onRepost={handleRepostPost}
                    />
                  ))}
                  {myPublishedPosts.length > visibleMyPostsCount && (
                    <div className="flex justify-center">
                      <button
                        type="button"
                        onClick={() => setVisibleMyPostsCount((prev) => prev + 6)}
                        className="rounded-full border border-zinc-300 dark:border-zinc-700 bg-white dark:bg-zinc-900 hover:bg-zinc-50 dark:hover:bg-zinc-800 px-4 py-1.5 text-xs font-bold text-zinc-700 dark:text-zinc-200 shadow-2xs cursor-pointer"
                      >
                        Show more synced &amp; published posts ({myPublishedPosts.length - visibleMyPostsCount} more)
                      </button>
                    </div>
                  )}
                </div>
              )}

              {/* Scroll anchor for Trade Lessons quick jump */}
              <div id="home-skilled-trades-learn-by-doing" className="scroll-mt-20" />

              {/* Unified ConnectLn Discover Hub — Merges Stories & Reels + The Wheel into ONE Clean Tabbed Card */}
              {showFeedVideos && (homeDisplayConfig.sections.showStoriesStrip || homeDisplayConfig.sections.showMasterclassWheel) && (
              <div className="hidden md:block rounded-2xl border border-zinc-200/90 bg-white dark:border-zinc-800 dark:bg-zinc-900 shadow-2xs overflow-hidden">
                <div className="flex flex-wrap items-center justify-between gap-2 px-4 py-2.5 border-b border-zinc-100 dark:border-zinc-800 bg-zinc-50/70 dark:bg-zinc-950/40">
                  <div className="min-w-0">
                    <h3 className="text-[13px] font-bold text-zinc-900 dark:text-zinc-100 leading-tight">
                      ConnectLn Discover
                    </h3>
                    <p className="text-[11px] text-zinc-500 dark:text-zinc-400 truncate">
                      {homeDiscoverTab === 'stories'
                        ? 'Professional stories, keynotes & verified field reels'
                        : `Multi-profession masterclasses & 3D blueprints across ${ALL_PROFESSIONS.length} professions`}
                    </p>
                  </div>
                  <div className="flex items-center gap-2 shrink-0">
                    {homeDisplayConfig.sections.showStoriesStrip && homeDisplayConfig.sections.showMasterclassWheel && (
                      <div className="flex items-center gap-1 rounded-xl bg-zinc-100 dark:bg-zinc-800 p-1">
                        <button
                          type="button"
                          onClick={() => {
                            setHomeDiscoverTab('stories')
                            setShowDiscoverHub(true)
                          }}
                          className={`px-2.5 py-1 rounded-lg text-[11px] font-semibold transition-all cursor-pointer ${
                            homeDiscoverTab === 'stories'
                              ? 'bg-white text-zinc-900 shadow-2xs dark:bg-zinc-900 dark:text-zinc-100'
                              : 'text-zinc-600 hover:text-zinc-900 dark:text-zinc-400 dark:hover:text-zinc-200'
                          }`}
                        >
                          Stories &amp; Reels
                        </button>
                        <button
                          type="button"
                          onClick={() => {
                            setHomeDiscoverTab('wheel')
                            setShowDiscoverHub(true)
                          }}
                          className={`px-2.5 py-1 rounded-lg text-[11px] font-semibold transition-all cursor-pointer ${
                            homeDiscoverTab === 'wheel'
                              ? 'bg-white text-zinc-900 shadow-2xs dark:bg-zinc-900 dark:text-zinc-100'
                              : 'text-zinc-600 hover:text-zinc-900 dark:text-zinc-400 dark:hover:text-zinc-200'
                          }`}
                        >
                          The Wheel
                        </button>
                      </div>
                    )}
                    <button
                      type="button"
                      onClick={() => setShowDiscoverHub((prev) => !prev)}
                      className="rounded-lg border border-zinc-200 dark:border-zinc-700 bg-white dark:bg-zinc-800 hover:bg-zinc-100 dark:hover:bg-zinc-700 px-2 py-1 text-[10.5px] font-semibold text-zinc-600 dark:text-zinc-300 cursor-pointer"
                    >
                      {showDiscoverHub ? 'Collapse' : 'Expand'}
                    </button>
                  </div>
                </div>

                {showDiscoverHub && (
                  <div className="p-3">
                    {homeDiscoverTab === 'stories' && homeDisplayConfig.sections.showStoriesStrip ? (
                      <LinkedInStoriesStrip
                        embedded={true}
                        currentUser={userData}
                        onShareStoryToFeed={(story, mode) => {
                          const newPostId = 'post_story_share_' + Date.now()
                          const newPost: Post = {
                            id: newPostId,
                            isUserCreated: true,
                            professionEnclave: selectedEnclaves[0] || userData?.professionEnclave || 'all',
                            author: {
                              id: userData.id,
                              name: userData.name,
                              headline: userData.headline,
                              avatar: userData.avatar,
                              connectionDegree: 'You',
                              isFollowing: false
                            },
                            timestamp: 'Just now · 🌐',
                            visibility: 'Public',
                            postType: 'standard',
                            feedCategory: 'for_you',
                            feedSubCategory: 'All',
                            content: `${story.title} — ${story.subtitle}`,
                            hashtags: ['#ConnectLn', '#ProfessionalStories', '#Leadership'],
                            media:
                              mode === 'video'
                                ? {
                                    type: 'video',
                                    url: `https://www.youtube.com/watch?v=${story.youtubeId}`,
                                    youtubeId: story.youtubeId,
                                    thumbnailUrl: story.imageUrl,
                                    title: story.title,
                                    description: story.subtitle,
                                    duration: story.duration
                                  }
                                : {
                                    type: 'image',
                                    url: story.imageUrl,
                                    visualStyle:
                                      story.cardStyle === 'poster_frame'
                                        ? 'poster_frame'
                                        : story.cardStyle === 'news_portrait'
                                        ? 'news_portrait'
                                        : 'editorial_podium',
                                    youtubeId: story.youtubeId,
                                    duration: story.duration,
                                    overlayTitle: story.title,
                                    overlaySubtitle: story.subtitle,
                                    title: story.title,
                                    submitsText: story.submitsText || 'Shared via ConnectLn Stories'
                                  },
                            stats: {
                              likesCount: 1,
                              commentsCount: 0,
                              repostsCount: 0,
                              reactionsBreakdown: { like: 1, celebrate: 0, support: 0, love: 0, insightful: 0, funny: 0 }
                            },
                            userReaction: null,
                            isSaved: false,
                            comments: []
                          }
                          const updated = [newPost, ...posts]
                          setPosts(updated)
                          saveStoredPosts(updated)
                          if (typeof window !== 'undefined') {
                            setTimeout(() => {
                              const el = document.getElementById(`connectln-post-${newPostId}`)
                              if (el) el.scrollIntoView({ behavior: 'smooth', block: 'center' })
                            }, 120)
                          }
                        }}
                      />
                    ) : homeDisplayConfig.sections.showMasterclassWheel ? (
                      <ConnectInVideoWheel
                        embedded={true}
                        activeEnclaveId={selectedEnclaves[0] || userData?.professionEnclave || 'trades_construction'}
                        user={userData}
                        title="The Wheel — Multi-Profession Masterclasses & Briefings"
                        subtitle="Curated trade apprenticeship standards, software architecture, clinical medicine, and verified field briefings."
                        onOpenVideoGuide={() => setIsVideoGuideOpen(true)}
                        onShareVideoToFeed={handleShareWheelVideoToFeed}
                      />
                    ) : null}
                  </div>
                )}
              </div>
              )}

              {/* Need-to-Know Enclave Segregation Banner (Desktop/Tablet — keeps Mobile Home pure & uncluttered) */}
              {homeDisplayConfig.sections.showCommunityBar && (() => {
                const isAdmin = isSuperAdminUser(userData)
                const isAllSelected = selectedEnclaves.length === 0 || selectedEnclaves.includes('all') || selectedEnclaves.length >= PROFESSION_ENCLAVES.length
                const activeEncs = isAllSelected
                  ? PROFESSION_ENCLAVES
                  : (selectedEnclaves.map(id => findEnclaveById(id)).filter(Boolean) as typeof PROFESSION_ENCLAVES)
                
                const primaryEnc = activeEncs[0] || PROFESSION_ENCLAVES[0]

                // Dynamic banner title and subtitle based on selection
                let bannerTitle = primaryEnc.name
                let bannerSubtitle = (userData.professionEnclave === primaryEnc.id && userData.profession)
                  ? `${userData.profession} · Verified Industry Community`
                  : `Verified Professional Community · ${primaryEnc.shortName}`
                let bannerIcon = primaryEnc.icon

                if (isAllSelected) {
                  bannerTitle = "All Professional Communities (12 Disciplines)"
                  bannerSubtitle = "Viewing verified discussions, standards, and opportunities across all 12 industries"
                  bannerIcon = "🌐"
                } else if (activeEncs.length > 1) {
                  bannerTitle = `${activeEncs.map(e => e.shortName).join(' + ')} (${activeEncs.length} Communities)`
                  bannerSubtitle = `Active Industries: ${activeEncs.map(e => e.name).join(' · ')}`
                  bannerIcon = "🤝"
                }

                // Collect aggregated feed tags across active enclaves
                const aggregatedFeedTags = Array.from(new Set(activeEncs.flatMap(e => e.feedTags))).slice(0, 12)

                const handleToggleEnclave = (encId: string) => {
                  if (encId === 'all') {
                    if (isAllSelected) {
                      // Reset to the user's primary enclave
                      setSelectedEnclaves([userData.professionEnclave || 'trades_construction'])
                    } else {
                      // Select all enclaves
                      setSelectedEnclaves(PROFESSION_ENCLAVES.map(e => e.id))
                    }
                    return
                  }

                  if (isAllSelected) {
                    // Coming from "All", clicking an individual one focuses on just that one
                    setSelectedEnclaves([encId])
                    return
                  }

                  setSelectedEnclaves(prev => {
                    if (prev.includes(encId)) {
                      // Don't deselect if it's the only one selected
                      if (prev.length <= 1) return prev
                      return prev.filter(id => id !== encId)
                    } else {
                      return [...prev, encId]
                    }
                  })
                }

                return (
                  <>
                    {/* Unified Streamlined Community Bar (Desktop/Tablet — keeps mobile feed clean like LinkedIn) */}
                    <div className="hidden md:block rounded-xl border border-zinc-200/90 dark:border-zinc-800 bg-white dark:bg-zinc-900 px-3.5 py-2.5 shadow-xs">
                      <div className="flex items-center justify-between gap-2">
                        <div className="flex items-center gap-2 min-w-0 flex-1">
                          <span className="text-xl p-1.5 rounded-lg bg-blue-50 dark:bg-blue-950/40 text-[#0A66C2] dark:text-sky-300 border border-blue-100 dark:border-blue-900/50 shrink-0">
                            {bannerIcon}
                          </span>
                          <div className="min-w-0 flex-1">
                            <div className="flex items-center gap-1">
                              <h2 className="text-xs font-bold text-zinc-900 dark:text-zinc-100 truncate">
                                {bannerTitle}
                              </h2>
                              <ShieldCheck className="h-3.5 w-3.5 text-[#0A66C2] shrink-0" />
                            </div>
                            <p className="text-[10px] text-zinc-500 dark:text-zinc-400 truncate">
                              {filteredPosts.length} posts · {bannerSubtitle}
                            </p>
                          </div>
                        </div>
                        {isAdmin && (
                          <button
                            type="button"
                            onClick={() => setShowMobileCommunityDrawer(!showMobileCommunityDrawer)}
                            className={`shrink-0 flex items-center gap-1 px-2.5 py-1 text-[11px] font-semibold rounded-lg border transition-all cursor-pointer ${
                              showMobileCommunityDrawer
                                ? "bg-[#0A66C2] text-white border-[#0A66C2]"
                                : "bg-zinc-50 text-zinc-700 dark:bg-zinc-800 dark:text-zinc-300 border-zinc-200 dark:border-zinc-700 hover:bg-zinc-100"
                            }`}
                          >
                            <span>Switch</span>
                            <ChevronDown className={`h-3 w-3 transition-transform ${showMobileCommunityDrawer ? "rotate-180" : ""}`} />
                          </button>
                        )}
                      </div>

                      {/* Mobile Community Collapsible Drawer */}
                      {showMobileCommunityDrawer && (
                        <div className="mt-2.5 pt-2.5 border-t border-zinc-100 dark:border-zinc-800 space-y-2.5">
                          {/* Mobile Feed Tags */}
                          <div>
                            <p className="text-[10px] font-bold uppercase tracking-wider text-zinc-400 mb-1">Focus Topics</p>
                            <div className="flex items-center gap-1.5 overflow-x-auto pb-1">
                              {aggregatedFeedTags.map((tag) => (
                                <button
                                  key={tag}
                                  type="button"
                                  onClick={() => {
                                    setSelectedTagFilter(selectedTagFilter === tag ? null : tag)
                                    setShowMobileCommunityDrawer(false)
                                  }}
                                  className={`text-[11px] font-medium px-2.5 py-0.5 rounded-full border shrink-0 transition-colors cursor-pointer ${
                                    selectedTagFilter === tag
                                      ? "bg-[#0A66C2] text-white border-[#0A66C2] font-semibold"
                                      : "bg-zinc-100 hover:bg-zinc-200 dark:bg-zinc-800 text-zinc-700 dark:text-zinc-300 border-zinc-200/70 dark:border-zinc-700/70"
                                  }`}
                                >
                                  {tag}
                                </button>
                              ))}
                            </div>
                          </div>

                          {/* Mobile Community Switcher */}
                          {isAdmin && (
                            <div>
                              <div className="flex items-center justify-between mb-1.5">
                                <p className="text-[10px] font-bold uppercase tracking-wider text-zinc-400">Switch Industry</p>
                                <div className="flex items-center gap-2 text-[10px]">
                                  <button
                                    type="button"
                                    onClick={() => setSelectedEnclaves(PROFESSION_ENCLAVES.map(e => e.id))}
                                    className="font-bold text-[#0A66C2] hover:underline cursor-pointer"
                                  >
                                    All 12
                                  </button>
                                  <span className="text-zinc-300 dark:text-zinc-700">·</span>
                                  <button
                                    type="button"
                                    onClick={() => setSelectedEnclaves([userData.professionEnclave || 'trades_construction'])}
                                    className="text-zinc-500 hover:underline cursor-pointer"
                                  >
                                    Reset
                                  </button>
                                </div>
                              </div>
                              <div className="grid grid-cols-2 gap-1.5">
                                {PROFESSION_ENCLAVES.map(e => {
                                  const isSelected = isAllSelected || selectedEnclaves.includes(e.id)
                                  return (
                                    <button
                                      key={e.id}
                                      type="button"
                                      onClick={() => handleToggleEnclave(e.id)}
                                      className={`flex items-center gap-1.5 px-2 py-1.5 rounded-lg text-[11px] font-medium transition-all text-left truncate cursor-pointer ${
                                        isSelected
                                          ? "bg-blue-50 text-[#0A66C2] border border-blue-200 dark:bg-blue-950/40 dark:text-sky-300 dark:border-blue-800 font-semibold"
                                          : "bg-zinc-50 text-zinc-700 dark:bg-zinc-800/80 dark:text-zinc-300 border border-zinc-200/60 dark:border-zinc-700/60"
                                      }`}
                                    >
                                      <span className="shrink-0">{e.icon}</span>
                                      <span className="truncate flex-1">{e.shortName}</span>
                                      {isSelected && <span className="text-[#0A66C2] dark:text-sky-300 text-[10px] font-bold">✓</span>}
                                    </button>
                                  )
                                })}
                              </div>
                            </div>
                          )}
                        </div>
                      )}
                    </div>
                  </>
                )
              })()}

              {/* 1. PRIMARY MULTI-STREAM FEED CATEGORY TABS */}
              <div className="rounded-none sm:rounded-xl border-y sm:border border-zinc-200/90 bg-white px-3 py-2 sm:p-2.5 shadow-none sm:shadow-xs dark:border-zinc-800 dark:bg-zinc-900">
                <div className="flex items-center justify-between gap-1">
                  {/* Category stream tabs — locked height with hidden scrollbar so translations never shift height */}
                  <div className="flex items-center gap-1 sm:gap-1.5 overflow-x-auto overflow-y-hidden flex-1 h-[34px] [scrollbar-width:none] [&::-webkit-scrollbar]:hidden">
                    {FEED_CATEGORIES.map((cat) => {
                      const isSelected = activeFeedCategory === cat.id
                      return (
                        <button
                          key={cat.id}
                          onClick={() => {
                            setActiveFeedCategory(cat.id)
                            setActiveFeedSubCategory('All')
                          }}
                          className={`flex items-center gap-1 sm:gap-1.5 px-2.5 sm:px-3 py-1 sm:py-1.5 text-[11px] sm:text-xs font-bold rounded-lg transition-all shrink-0 cursor-pointer ${
                            isSelected
                              ? "bg-[#0A66C2] text-white shadow-2xs"
                              : "text-zinc-600 hover:bg-zinc-100 dark:text-zinc-300 dark:hover:bg-zinc-800"
                          }`}
                        >
                          <span>{cat.icon}</span>
                          <span>{cat.label}</span>
                        </button>
                      )
                    })}
                  </div>

                  {/* Single Compact 59-Topic Directory & Personalization Trigger (Zero Feed Clutter) */}
                  <button
                    type="button"
                    data-testid="open-topics-directory-btn"
                    onClick={() => setShowTopicsModal(true)}
                    className={`shrink-0 ml-1 inline-flex items-center gap-1.5 px-2.5 py-1.5 rounded-lg text-[11px] font-bold border transition-all cursor-pointer ${
                      selectedTopicId
                        ? "bg-[#0A66C2] text-white border-[#0A66C2] shadow-2xs"
                        : personalizationPrefs.followedCategoryIds.length > 0
                        ? "bg-blue-50/80 text-[#0A66C2] border-blue-200 dark:bg-blue-950/40 dark:text-sky-300 dark:border-blue-800 hover:bg-blue-100"
                        : "bg-zinc-50 text-zinc-700 dark:bg-zinc-800 dark:text-zinc-200 border-zinc-200 dark:border-zinc-700 hover:bg-zinc-100 dark:hover:bg-zinc-700"
                    }`}
                    title="Browse all 59 ConnectLn topics and personalize your feed"
                  >
                    <Sparkles className="h-3 w-3 shrink-0" />
                    <span className="truncate max-w-[110px]">
                      {selectedTopicId ? CATEGORY_BY_ID[selectedTopicId]?.label || "Topics" : "Topics (59)"}
                    </span>
                  </button>

                  {/* Mobile Sub-Category Filter Toggle Button */}
                  <div className="sm:hidden shrink-0 ml-1">
                    <button
                      type="button"
                      onClick={() => setShowMobileSubFilters(!showMobileSubFilters)}
                      className={`flex items-center gap-1 px-2 py-1 rounded-lg text-[10px] font-semibold border transition-all cursor-pointer ${
                        activeFeedSubCategory !== 'All'
                          ? "bg-blue-50 text-[#0A66C2] border-blue-200 dark:bg-blue-950/40 dark:text-sky-300 dark:border-blue-800"
                          : showMobileSubFilters
                          ? "bg-zinc-100 text-zinc-900 dark:bg-zinc-800 dark:text-zinc-100 border-zinc-300 dark:border-zinc-700"
                          : "text-zinc-500 hover:text-zinc-800 dark:text-zinc-400 dark:hover:text-zinc-200 border-transparent"
                      }`}
                      title="Filter sub-topics"
                    >
                      <Filter className="h-3 w-3" />
                      {activeFeedSubCategory !== 'All' ? (
                        <span className="truncate max-w-[64px]">{activeFeedSubCategory}</span>
                      ) : (
                        <span>Filter</span>
                      )}
                    </button>
                  </div>
                </div>

                {/* Mobile Sub-Category Ribbon (Collapsible, shown when toggled or active filter) */}
                {(showMobileSubFilters || activeFeedSubCategory !== 'All') && (
                  <div className="sm:hidden pt-2 mt-1.5 border-t border-zinc-100 dark:border-zinc-800 flex items-center gap-1.5 overflow-x-auto text-[11px]">
                    <span className="text-zinc-400 font-semibold text-[10px] uppercase tracking-wider shrink-0 mr-1">
                      {t("filter_label", "Filter:")}
                    </span>
                    {activeCategoryConfig.subCategories.map((sub) => {
                      const isSelected = activeFeedSubCategory === sub
                      return (
                        <button
                          key={sub}
                          onClick={() => setActiveFeedSubCategory(sub)}
                          className={`rounded-full px-2.5 py-0.5 text-[10px] font-semibold transition-colors whitespace-nowrap cursor-pointer ${
                            isSelected
                              ? "bg-zinc-900 text-white dark:bg-zinc-100 dark:text-zinc-900 font-bold"
                              : "bg-zinc-100 text-zinc-600 hover:bg-zinc-200 dark:bg-zinc-800 dark:text-zinc-400"
                          }`}
                        >
                          {sub}
                        </button>
                      )
                    })}
                  </div>
                )}

                {/* Desktop Sub-Category Ribbon (Always visible on sm+) */}
                <div className="hidden sm:flex items-center gap-1.5 overflow-x-auto text-[11px] pt-2 mt-1.5 border-t border-zinc-100 dark:border-zinc-800">
                  <span className="text-zinc-400 font-semibold text-[10px] uppercase tracking-wider shrink-0 mr-1">
                    {t("filter_label", "Filter:")}
                  </span>
                  {activeCategoryConfig.subCategories.map((sub) => {
                    const isSelected = activeFeedSubCategory === sub
                    return (
                      <button
                        key={sub}
                        onClick={() => setActiveFeedSubCategory(sub)}
                        className={`rounded-full px-2.5 py-0.5 font-semibold transition-colors whitespace-nowrap cursor-pointer ${
                          isSelected
                            ? "bg-zinc-900 text-white dark:bg-zinc-100 dark:text-zinc-900 font-bold"
                            : "bg-zinc-100 text-zinc-600 hover:bg-zinc-200 dark:bg-zinc-800 dark:text-zinc-400"
                        }`}
                      >
                        {sub}
                      </button>
                    )
                  })}
                </div>
              </div>

              {/* Filter Active Badge if Tag or 59-Topic Category is selected */}
              {(selectedTagFilter || selectedTopicId) && (
                <div className="flex items-center justify-between gap-2 rounded-xl border border-blue-200 bg-sky-50 px-4 py-2 text-xs font-semibold text-[#0A66C2] dark:border-blue-900/50 dark:bg-sky-950/30">
                  <div className="flex items-center gap-2 flex-wrap">
                    {selectedTopicId && (
                      <span data-testid="active-topic-chip">
                        Topic: {CATEGORY_BY_ID[selectedTopicId]?.label || selectedTopicId}
                      </span>
                    )}
                    {selectedTagFilter && (
                      <span>{t("filtered_by", "Filtered by:")} {selectedTagFilter}</span>
                    )}
                  </div>
                  <div className="flex items-center gap-3 shrink-0">
                    {selectedTopicId && CATEGORY_BY_ID[selectedTopicId]?.workspaceTab && (
                      <button
                        type="button"
                        onClick={() => setActiveTab(CATEGORY_BY_ID[selectedTopicId]!.workspaceTab as any)}
                        className="underline font-bold cursor-pointer"
                      >
                        Open {CATEGORY_BY_ID[selectedTopicId]?.workspaceLabel || "Workspace"} →
                      </button>
                    )}
                    <button
                      type="button"
                      onClick={() => {
                        setSelectedTagFilter(null)
                        setSelectedTopicId(null)
                      }}
                      className="hover:underline text-zinc-600 dark:text-zinc-300 cursor-pointer"
                    >
                      {t("clear_filter", "Clear filter")}
                    </button>
                  </div>
                </div>
              )}

              {/* Feed Sort & Separator */}
              <div className="flex items-center justify-between py-0.5 px-3 sm:px-1 text-xs text-zinc-500 dark:text-zinc-400">
                <div className="h-[1px] flex-1 bg-zinc-300 dark:bg-zinc-800 mr-3" />
                <div className="flex items-center gap-1.5 shrink-0">
                  <span>{t("sort_by", "Sort by:")}</span>
                  <button
                    onClick={() => setFeedSort(feedSort === 'top' ? 'recent' : 'top')}
                    className="font-bold text-zinc-900 hover:text-[#0A66C2] dark:text-zinc-100 flex items-center gap-1"
                  >
                    {feedSort === 'top' ? t("sort_top", "Top") : t("sort_recent", "Recent")}
                    <SlidersHorizontal className="h-3 w-3" />
                  </button>
                </div>
              </div>

              {/* Unified ConnectLn Studio Showcase (Desktop/Tablet — keeps Mobile Home clean like LinkedIn) */}
              <div className="hidden md:block rounded-2xl border border-zinc-200/90 bg-white shadow-sm overflow-hidden dark:border-zinc-800 dark:bg-zinc-900">
                <div className="flex flex-wrap items-center justify-between gap-2 px-4 py-3 border-b border-zinc-100 dark:border-zinc-800 bg-zinc-50/70 dark:bg-zinc-950/40">
                  <div className="flex items-center gap-2 min-w-0">
                    <span className="inline-flex h-6 w-6 items-center justify-center rounded-lg bg-[#8D4E28] text-white text-[11px] font-black shrink-0">
                      C
                    </span>
                    <div className="min-w-0">
                      <h3 className="text-[13px] font-bold text-zinc-900 dark:text-zinc-100 leading-tight truncate">
                        ConnectLn Studio Showcase
                      </h3>
                      <p className="text-[11px] text-zinc-500 dark:text-zinc-400 truncate">
                        Brand films, Commercial Factory &amp; 3D Blueprints — neatly organized in one place.
                      </p>
                    </div>
                  </div>
                  <div className="flex items-center gap-1 rounded-xl bg-zinc-100 dark:bg-zinc-800 p-1 shrink-0">
                    <button
                      type="button"
                      onClick={() => setHomeStudioTab('films')}
                      className={`px-2.5 py-1 rounded-lg text-[11px] font-semibold transition-all cursor-pointer ${
                        homeStudioTab === 'films'
                          ? 'bg-white text-zinc-900 shadow-2xs dark:bg-zinc-900 dark:text-zinc-100'
                          : 'text-zinc-600 hover:text-zinc-900 dark:text-zinc-400 dark:hover:text-zinc-200'
                      }`}
                    >
                      Official Films
                    </button>
                    <button
                      type="button"
                      onClick={() => setHomeStudioTab('commercials')}
                      className={`px-2.5 py-1 rounded-lg text-[11px] font-semibold transition-all cursor-pointer ${
                        homeStudioTab === 'commercials'
                          ? 'bg-white text-zinc-900 shadow-2xs dark:bg-zinc-900 dark:text-zinc-100'
                          : 'text-zinc-600 hover:text-zinc-900 dark:text-zinc-400 dark:hover:text-zinc-200'
                      }`}
                    >
                      Commercial Factory
                    </button>
                    <button
                      type="button"
                      onClick={() => setHomeStudioTab('studio3d')}
                      className={`px-2.5 py-1 rounded-lg text-[11px] font-semibold transition-all cursor-pointer ${
                        homeStudioTab === 'studio3d'
                          ? 'bg-white text-zinc-900 shadow-2xs dark:bg-zinc-900 dark:text-zinc-100'
                          : 'text-zinc-600 hover:text-zinc-900 dark:text-zinc-400 dark:hover:text-zinc-200'
                      }`}
                    >
                      3D Blueprints
                    </button>
                  </div>
                </div>

                <div className="p-2.5 sm:p-3">
                  {homeStudioTab === 'films' && <ConnectLnAnthemVideoShowcase />}

                  {homeStudioTab === 'commercials' && (
                    <ConnectLnCommercialFactory
                      compactPreview={true}
                      onExpandFullScreen={() => {
                        setActiveTab('commercialfactory')
                        if (typeof window !== 'undefined') window.scrollTo({ top: 0, behavior: 'smooth' })
                      }}
                      onPublishCommercialToFeed={(comm) => {
                        handleAddPost({
                          author: {
                            id: userData.id || 'user_self',
                            name: userData.name || 'ConnectLn Member',
                            headline: userData.headline || 'Verified Member on ConnectLn',
                            avatar: userData.avatar || '',
                            email: userData.email,
                            connectionDegree: 'You',
                          },
                          visibility: 'Public',
                          content: `${comm.title}\n\n${comm.summary}\n\n${comm.tags.map((t) => `#${t}`).join(' ')}`,
                          media: {
                            type: 'video',
                            url: comm.videoUrl,
                            thumbnailUrl: comm.posterUrl,
                            title: comm.title,
                            domain: `CONNECTLN INVIDEO COMMERCIAL FACTORY · ${comm.serialPlate}`,
                            takeaways: comm.takeaways,
                          },
                          postType: 'standard',
                        } as Omit<Post, 'id' | 'timestamp' | 'stats' | 'comments'>)
                      }}
                    />
                  )}

                  {homeStudioTab === 'studio3d' && (
                    <ConnectLnMepSwarmStudio
                      compactPreview={true}
                      onExpandFullScreen={() => {
                        setActiveTab('blueprint3d')
                        if (typeof window !== 'undefined') window.scrollTo({ top: 0, behavior: 'smooth' })
                      }}
                      onPublishSnapshotToFeed={(snap) => {
                        handleAddPost({
                          author: {
                            id: userData.id || 'user_self',
                            name: userData.name || 'ConnectLn Member',
                            headline: userData.headline || 'Verified Member on ConnectLn',
                            avatar: userData.avatar || '',
                            email: userData.email,
                            connectionDegree: 'You',
                          },
                          visibility: 'Public',
                          content: `🧊 ${snap.title}\n\n${snap.summary}\n\n#VideoTo3D #ConnectLn3DStudio #SpatialEngineering`,
                          media: {
                            type: 'image',
                            url: snap.imageDataUrl,
                            title: snap.title,
                            domain: 'CONNECTLN 3D STUDIO · VIDEO-TO-3D RECONSTRUCTION',
                            aspectRatio: '16/10',
                          },
                          postType: 'standard',
                        } as Omit<Post, 'id' | 'timestamp' | 'stats' | 'comments'>)
                      }}
                    />
                  )}
                </div>
              </div>

              {/* Feed Posts (Windowed Progressive Stream — Balanced 60% Editorial/Social & 40% Curated Video) */}
              <div className="space-y-2 sm:space-y-3">
                {/* Consolidated Tabbed Briefings Card (All Moved Jobs, Market & Pulse Videos in One Clean Slot) */}
                {showFeedVideos && (
                <div className="rounded-none sm:rounded-xl border-y sm:border border-zinc-200/90 bg-white dark:border-zinc-800 dark:bg-zinc-900 overflow-hidden shadow-none sm:shadow-2xs">
                  <div className="flex flex-wrap items-center justify-between gap-2 px-3.5 py-2.5 border-b border-zinc-100 dark:border-zinc-800 bg-zinc-50/70 dark:bg-zinc-950/40">
                    <div className="min-w-0">
                      <h3 className="text-[12px] sm:text-[13px] font-bold text-zinc-900 dark:text-zinc-100 leading-tight">
                        Featured Briefings &amp; Dispatches
                      </h3>
                      <p className="text-[10px] sm:text-[11px] text-zinc-500 dark:text-zinc-400">
                        Employer briefings, product demos &amp; Pulse dispatches — organized in one compact switcher.
                      </p>
                    </div>
                    <div className="flex items-center gap-1 rounded-xl bg-zinc-100 dark:bg-zinc-800 p-1 shrink-0">
                      <button
                        type="button"
                        onClick={() => setHomeBriefingsTab('jobs')}
                        className={`px-2.5 py-1 rounded-lg text-[11px] font-semibold transition-all cursor-pointer ${
                          homeBriefingsTab === 'jobs'
                            ? 'bg-white text-zinc-900 shadow-2xs dark:bg-zinc-900 dark:text-zinc-100'
                            : 'text-zinc-600 hover:text-zinc-900 dark:text-zinc-400 dark:hover:text-zinc-200'
                        }`}
                      >
                        Jobs
                      </button>
                      <button
                        type="button"
                        onClick={() => setHomeBriefingsTab('market')}
                        className={`px-2.5 py-1 rounded-lg text-[11px] font-semibold transition-all cursor-pointer ${
                          homeBriefingsTab === 'market'
                            ? 'bg-white text-zinc-900 shadow-2xs dark:bg-zinc-900 dark:text-zinc-100'
                            : 'text-zinc-600 hover:text-zinc-900 dark:text-zinc-400 dark:hover:text-zinc-200'
                        }`}
                      >
                        Market
                      </button>
                      <button
                        type="button"
                        onClick={() => setHomeBriefingsTab('pulse')}
                        className={`px-2.5 py-1 rounded-lg text-[11px] font-semibold transition-all cursor-pointer ${
                          homeBriefingsTab === 'pulse'
                            ? 'bg-white text-zinc-900 shadow-2xs dark:bg-zinc-900 dark:text-zinc-100'
                            : 'text-zinc-600 hover:text-zinc-900 dark:text-zinc-400 dark:hover:text-zinc-200'
                        }`}
                      >
                        Pulse
                      </button>
                    </div>
                  </div>
                  <div className="p-2.5 sm:p-3">
                    <LiveHarvestedMediaShowcase
                      key={`home-briefings-${homeBriefingsTab}`}
                      destination={homeBriefingsTab}
                      embedded={true}
                      featuredStageLayout={true}
                      defaultCollapsedOnMobile={false}
                    />
                  </div>
                </div>
                )}

                {/* Responsive Noctis Frontiers Video Channel Bar (visible on phones, tablets & laptops where xl right sidebar is collapsed) */}
                {homeDisplayConfig.sections.showNoctisFrontiersCard !== false && (
                  <div className="xl:hidden rounded-xl border border-emerald-500/35 bg-gradient-to-r from-[#061813] via-[#09211a] to-[#05120e] px-3.5 py-2.5 text-emerald-50 shadow-xs flex flex-wrap items-center justify-between gap-2">
                    <div className="flex items-center gap-2 min-w-0">
                      <span className="h-2 w-2 rounded-full bg-emerald-400 animate-pulse shrink-0" />
                      <span className="text-xs font-extrabold text-white truncate">
                        Noctis Frontiers · 91 HD Video Channel
                      </span>
                    </div>
                    <div className="flex items-center gap-1.5 shrink-0">
                      <button
                        type="button"
                        onClick={() =>
                          setNoctisFrontiersModal({ open: true, tab: "videos", engineId: undefined })
                        }
                        className="rounded-lg bg-emerald-500 hover:bg-emerald-400 text-zinc-950 px-3 py-1.5 text-[11px] font-extrabold cursor-pointer"
                      >
                        🎬 Watch Videos (91 HD)
                      </button>
                      <button
                        type="button"
                        onClick={() =>
                          setNoctisFrontiersModal({ open: true, tab: "all", engineId: undefined })
                        }
                        className="rounded-lg bg-amber-400 hover:bg-amber-300 text-zinc-950 px-2.5 py-1.5 text-[11px] font-extrabold cursor-pointer"
                      >
                        Matrix (18)
                      </button>
                    </div>
                  </div>
                )}

                {homeDisplayConfig.sections.showTopProfessionVideos &&
                  remainingStreamPosts.slice(0, visibleStreamCount).map((post, streamIdx) => (
                    <React.Fragment key={post.id}>
                      <FeedPostCard
                        post={post}
                        currentUser={userData}
                        onToggleReaction={handleToggleReaction}
                        onAddComment={handleAddComment}
                        onLikeComment={handleLikeComment}
                        onToggleSave={handleToggleSave}
                        onVotePoll={handleVotePoll}
                        onSelectMember={handleInspectMember}
                        onDeletePost={handleDeletePost}
                        onRepost={handleRepostPost}
                      />
                      {/* Cross-Enclave Verified Educator Briefings woven cleanly mid-feed instead of stacked at top */}
                      {showFeedVideos && streamIdx === 3 && (
                        <ConnectLnProfessionAnimatedVideo
                          mode="home_compact"
                          compact={true}
                          professionTitle={userData.headline}
                          userName={userData.name}
                        />
                      )}
                      {/* Clean, uncluttered LinkedIn-style Promoted VibeLoop & Bazaar card (1 every 6 posts, never at top) */}
                      {showFeedVideos && (streamIdx + 1) % 6 === 0 && (
                        <VibeLoopSponsoredCard
                          variant="feed"
                          adIndex={Math.floor(streamIdx / 6)}
                        />
                      )}
                    </React.Fragment>
                  ))}

                {homeDisplayConfig.sections.showTopProfessionVideos &&
                  remainingStreamPosts.length > visibleStreamCount && (
                    <div ref={feedLoadMoreRef} className="flex justify-center py-2">
                      <button
                        type="button"
                        onClick={() => setVisibleStreamCount((prev) => prev + 8)}
                        className="rounded-full border border-zinc-300 dark:border-zinc-700 bg-white dark:bg-zinc-900 hover:bg-zinc-50 dark:hover:bg-zinc-800 px-5 py-2 text-xs font-bold text-zinc-700 dark:text-zinc-200 shadow-2xs transition-colors cursor-pointer"
                      >
                        Show more posts ({remainingStreamPosts.length - visibleStreamCount} remaining)
                      </button>
                    </div>
                  )}

                {/* Endless Auto-Selected Category Video Stream Across All 20 Trade Folders & All Platform Roles */}
                {homeDisplayConfig.sections.showEndlessCategoryStream &&
                  canAutoContinueCategories &&
                  remainingStreamPosts.length <= visibleStreamCount &&
                  infiniteCategoryBatches.map((batch) => (
                    <div
                      key={batch.batchId}
                      data-testid={`infinite-category-batch-${batch.batchIndex}`}
                      className="space-y-3 pt-2"
                    >
                      <div className="rounded-none sm:rounded-xl border-y sm:border border-[#0A66C2]/25 bg-white sm:bg-gradient-to-r sm:from-[#0A66C2]/10 sm:via-sky-50 sm:to-amber-50/80 dark:bg-zinc-900 dark:sm:from-sky-950/50 dark:sm:via-zinc-900 dark:sm:to-amber-950/30 px-3.5 py-2.5 shadow-none sm:shadow-2xs flex flex-wrap items-center justify-between gap-2">
                        <div className="flex items-center gap-2 min-w-0 flex-1">
                          <span className="inline-flex h-7 w-7 items-center justify-center rounded-lg bg-[#0A66C2] text-white text-sm shrink-0 shadow-2xs">
                            {batch.candidate.folderIcon}
                          </span>
                          <div className="min-w-0">
                            <p className="text-[10px] font-extrabold uppercase tracking-wider text-[#0A66C2] dark:text-sky-300 truncate">
                              Auto-Selected Next Category · {batch.candidate.folderLabel}
                            </p>
                            <p className="text-xs sm:text-sm font-extrabold text-zinc-900 dark:text-zinc-100 truncate">
                              {batch.candidate.profTitle}{" "}
                              <span className="text-[11px] font-semibold text-zinc-500 dark:text-zinc-400">
                                ({batch.posts.length} videos · {batch.candidate.enclaveName})
                              </span>
                            </p>
                          </div>
                        </div>
                        <div className="flex items-center gap-1.5 shrink-0">
                          {isSuperAdminUser(userData) && (
                            <button
                              type="button"
                              onClick={() => {
                                handleSwitchActiveProfession(batch.candidate.profId)
                                if (typeof window !== "undefined") {
                                  window.scrollTo({ top: 0, behavior: "smooth" })
                                }
                              }}
                              className="rounded-full bg-[#0A66C2] hover:bg-[#004182] text-white px-3 py-1 text-[11px] font-bold shadow-2xs transition-colors cursor-pointer"
                            >
                              Switch Feed Here
                            </button>
                          )}
                          <button
                            type="button"
                            onClick={() => appendNextCategoryVideoBatch(true)}
                            className="rounded-full border border-zinc-300 dark:border-zinc-700 bg-white dark:bg-zinc-900 hover:bg-zinc-100 dark:hover:bg-zinc-800 text-zinc-700 dark:text-zinc-200 px-2.5 py-1 text-[11px] font-bold transition-colors cursor-pointer"
                          >
                            Next Category ↻
                          </button>
                        </div>
                      </div>

                      {batch.posts
                        .filter((p) => showFeedVideos || (p.media?.type !== "video" && !p.media?.youtubeId && !p.media?.directVideoUrl && !p.media?.embedUrl))
                        .map((post) => (
                        <FeedPostCard
                          key={post.id}
                          post={post}
                          currentUser={userData}
                          onToggleReaction={handleInfiniteToggleReaction}
                          onAddComment={handleInfiniteAddComment}
                          onLikeComment={handleLikeComment}
                          onToggleSave={handleInfiniteToggleSave}
                          onVotePoll={handleVotePoll}
                          onSelectMember={handleInspectMember}
                          onDeletePost={handleDeletePost}
                          onRepost={handleRepostPost}
                        />
                      ))}
                    </div>
                  ))}

                {/* Persistent Infinite Scroll Sentinel — Automatically Selects Next Category Across 20 Trade Folders & All Platform Roles */}
                {homeDisplayConfig.sections.showEndlessCategoryStream &&
                  canAutoContinueCategories &&
                  remainingStreamPosts.length <= visibleStreamCount && (
                  <div
                    ref={infiniteEndSentinelRef}
                    data-testid="home-infinite-category-sentinel"
                    className="rounded-xl border border-dashed border-[#0A66C2]/40 bg-white/90 dark:bg-zinc-900/90 px-4 py-3.5 flex flex-wrap items-center justify-between gap-3 text-xs shadow-2xs"
                  >
                    <div className="flex items-center gap-2.5 min-w-0">
                      <span className="h-2.5 w-2.5 rounded-full bg-emerald-500 animate-ping shrink-0" />
                      <div className="min-w-0">
                        <p className="font-bold text-zinc-900 dark:text-zinc-100">
                          ♾️ Endless Profession Stream Active — Auto-Selecting Next Category
                        </p>
                        <p className="text-[11px] text-zinc-500 dark:text-zinc-400">
                          Rotating automatically across all 20 Trade Folders &amp; {ALL_PROFESSIONS.length} platform roles so videos never run out.
                        </p>
                      </div>
                    </div>
                    <button
                      type="button"
                      onClick={() => appendNextCategoryVideoBatch(true)}
                      className="rounded-full bg-[#0A66C2] hover:bg-[#004182] text-white px-4 py-1.5 text-xs font-bold shadow-xs transition-colors cursor-pointer shrink-0"
                    >
                      Load Next Category Videos ↓
                    </button>
                  </div>
                )}

                {filteredPosts.length === 0 && !canAutoContinueCategories && (
                  <div className="rounded-xl border border-zinc-200 bg-white p-8 text-center dark:border-zinc-800 dark:bg-zinc-900">
                    <p className="text-sm font-semibold text-zinc-600 dark:text-zinc-300">
                      {t("no_posts_found", "No posts found in this filter.")}
                    </p>
                    <button
                      onClick={() => {
                        setSearchQuery("")
                        setFeedTypeFilter('all')
                        setSelectedTagFilter(null)
                      }}
                      className="mt-2 text-xs font-semibold text-[#0A66C2] hover:underline"
                    >
                      {t("reset_filters", "Reset filters")}
                    </button>
                  </div>
                )}
              </div>
            </div>

            {/* Right Rail (ConnectIn News & Follow Suggestions) */}
            <div className="hidden xl:block xl:col-span-1 min-w-0">
              <RightSidebarNews
                news={trendingNews}
                suggestedPeople={suggestedPeople}
                currentUser={userData}
                homeDisplayConfig={homeDisplayConfig}
                onToggleConnect={handleToggleConnect}
                onSelectMember={handleInspectMember}
                onNewsClick={(headline) => setSearchQuery(headline.slice(0, 15))}
                onNavigateTab={(tab) => {
                  if (tab === 'network') {
                    setNetworkInitialSubTab('connections')
                    setNetworkResetTrigger((prev) => prev + 1)
                  }
                  setActiveTab(tab as any)
                }}
                onOpenNetworkSubTab={(subTab) => {
                  setNetworkInitialSubTab(subTab)
                  setNetworkResetTrigger((prev) => prev + 1)
                  setActiveTab('network')
                }}
                onOpenAIAssistant={(query) => {
                  if (query) setSearchQuery(query)
                  setIsAIAssistantOpen(true)
                }}
                onOpenNoctisFrontiers={(opts) => {
                  setNoctisFrontiersModal({
                    open: true,
                    tab: opts?.tab || "all",
                    engineId: opts?.engineId,
                  })
                }}
              />
              {/* Subtle Desktop-Only VibeLoop Market Promoted Deal Pick — permuted uniquely per session */}
              <VibeLoopSponsoredCard
                variant="sidebar"
                adIndex={
                  activeSessionId
                    ? Array.from(activeSessionId).reduce((acc, ch) => (acc * 31 + ch.charCodeAt(0)) >>> 0, 7) % 12
                    : 0
                }
              />
            </div>
          </div>
        )}

        {/* VIEW 2: MY WORKSPACE (OR INSPECTED MEMBER WORKSPACE) */}
        {activeTab === 'profile' && (
          <ProfileView
            user={inspectedMember || userData}
            viewerUser={userData}
            isAdminViewer={isSuperAdminUser(userData)}
            isViewingOtherMember={Boolean(inspectedMember)}
            onReturnToOwnWorkspace={() => setInspectedMember(null)}
            onConnectMember={(idOrName) => handleToggleConnect(idOrName)}
            onBackToFeed={() => {
              if (inspectedMember) {
                setInspectedMember(null)
                setActiveTab('network')
              } else {
                setActiveTab('home')
              }
            }}
            onNavigateMarketplace={() => setActiveTab('marketplace')}
            onNavigateJobs={(searchKeyword) => {
              if (searchKeyword) setSearchQuery(searchKeyword)
              setActiveTab('jobs')
            }}
            onUpdateUser={(updated) => {
              if (inspectedMember) {
                setInspectedMember(updated)
                const updatedName = String(updated.name || '').trim().toLowerCase()
                setSuggestedPeople((prev) => {
                  const next = prev.map((p) => {
                    const pName = String(p.name || '').trim().toLowerCase()
                    if (p.id === updated.id || (updatedName && pName === updatedName)) {
                      return {
                        ...p,
                        name: updated.name || p.name,
                        headline: updated.headline || p.headline,
                        avatar: updated.avatar || p.avatar,
                      }
                    }
                    return p
                  })
                  saveStoredConnections(next)
                  return next
                })
              } else {
                saveStoredUser(updated)
                setUserData(updated)
              }
            }}
            onOpenAnalytics={(tab) => {
              setAnalyticsModalTab(tab)
              setIsAnalyticsModalOpen(true)
            }}
            onNavigateMessaging={(person) => handleOpenDirectMessage(person)}
            onHireLaunchPdfStudio={() => setActiveTab('pdfstudio')}
            onHireLaunchWalletEscrow={() => setActiveTab('wallet')}
          />
        )}

        {/* VIEW 3: MY NETWORK */}
        {activeTab === 'network' && (
          <NetworkView
            suggestedPeople={suggestedPeople}
            onToggleConnect={handleToggleConnect}
            currentUser={userData}
            onSelectMember={handleInspectMember}
            onNavigateMessaging={(person) => handleOpenDirectMessage(person)}
            onUpdateConnectionsCount={(newCount) => setUserData(prev => ({ ...prev, connectionsCount: newCount }))}
            initialSubTab={networkInitialSubTab}
            resetTrigger={networkResetTrigger}
            onHireLaunchPdfStudio={() => setActiveTab('pdfstudio')}
            onHireLaunchWalletEscrow={() => setActiveTab('wallet')}
          />
        )}

        {/* VIEW 4: JOBS VIEW */}
        {activeTab === 'jobs' && (
          <JobsView
            currentUser={userData}
            onNavigateCareerSuite={() => setActiveTab('careersuite')}
            onNavigateLearning={() => setActiveTab('learning')}
            onNavigateMarketplace={() => setActiveTab('marketplace')}
            onNavigateMessaging={() => setActiveTab('messaging')}
            onJobPublished={(newJob) => {
              const feedPost: FeedPost = {
                id: 'job_post_' + Date.now(),
                author: {
                  id: userData.id || 'u_employer',
                  name: newJob.company || userData.name,
                  headline: `${newJob.countryName || 'Global'} · Verified Hiring Partner`,
                  avatar: userData.avatar,
                  isVerified: true,
                  connectionDegree: '1st'
                },
                timestamp: 'Just published · Synced live',
                content: `🚨 [Hiring Now — Immediate Sync] We just published a new opening for ${newJob.title} at ${newJob.company} (${newJob.location})!\n\n💰 Compensation: ${newJob.salaryRange || 'Competitive'}\n🏢 Workplace: ${newJob.workplaceType || 'Hybrid'} · ${newJob.employmentType || 'Full-time'}\n🛡️ Key Credentials / Skills: ${(newJob.tags || []).join(', ')}\n\n${newJob.description || ''}\n\nApply directly in the ConnectLn Jobs tab! #Hiring #ConnectLnJobs #${(newJob.professionEnclave || 'Careers').replace(/[^a-zA-Z0-9]/g, '')}`,
                tags: ['Hiring', ...(newJob.tags || []).slice(0, 3)],
                likes: 1,
                comments: 0,
                reposts: 0,
                isLiked: false,
                commentsList: []
              }
              setPosts(prev => {
                const updated = [feedPost, ...prev]
                saveStoredPosts(updated)
                return updated
              })
            }}
          />
        )}

        {/* VIEW 4.5: CONNECTLN VETERANS NETWORK & FRANCHISE NETWORK */}
        {(activeTab === 'veterans' || activeTab === 'franchises') && (
          <VeteransAndFranchiseNetworksView
            currentUser={userData}
            initialSection={activeTab === 'franchises' ? 'franchises' : 'veterans'}
            onNavigateTab={(tab) => setActiveTab(tab as any)}
            onOpenDirectMessage={handleOpenDirectMessage}
          />
        )}

        {/* VIEW 4.8: CONNECTLN WORK & BUSINESS HUB (ALL 14 WORKSPACE & GROW WORKFLOWS) */}
        {activeTab === 'workbusiness' && (
          <WorkAndBusinessHubView
            currentUser={userData}
            initialSection={workBusinessSection}
            onNavigateTab={(tab) => {
              if (tab === 'network') {
                setNetworkInitialSubTab('connections')
                setNetworkResetTrigger((prev) => prev + 1)
              }
              setActiveTab(tab as any)
            }}
            onOpenWhoViewedMyProfile={() => {
              setNetworkInitialSubTab('profile_viewers')
              setNetworkResetTrigger((prev) => prev + 1)
              setActiveTab('network')
            }}
            onOpenAnalyticsModal={(tab) => {
              setAnalyticsModalTab(tab)
              setIsAnalyticsModalOpen(true)
            }}
            onOpenLearnTab={(lessonId, category) => {
              if (lessonId) setFocusedLearnLessonId(lessonId)
              if (category) setFocusedLearnCategory(category)
              setActiveTab('learning')
            }}
          />
        )}

        {/* VIEW 5: LEARNING VIEW */}
        {activeTab === 'learning' && (
          <LearningView
            user={userData}
            initialLearnByDoingLessonId={focusedLearnLessonId}
            initialLearnByDoingCategory={focusedLearnCategory}
            onAddCertificateToProfile={handleAddCertificateToProfile}
            onNavigateMarketplace={() => setActiveTab('marketplace')}
          />
        )}

        {/* VIEW 6: PULSE ROOMS (LIVE AUDIO) */}
        {activeTab === 'pulserooms' && (
          <PulseRoomsView
            currentUser={userData}
            onNavigateTab={(tab) => setActiveTab(tab as any)}
          />
        )}

        {/* VIEW 7: PEER REVIEW EXCHANGE */}
        {activeTab === 'peerreview' && (
          <PeerReviewView currentUser={userData} />
        )}

        {/* VIEW 8: SALARY INSIGHTS & COMPENSATION INTELLIGENCE */}
        {activeTab === 'compensation' && (
          <CompensationCalculator
            onNavigateJobs={(searchKeyword) => {
              if (searchKeyword) setSearchQuery(searchKeyword)
              setActiveTab('jobs')
            }}
          />
        )}

        {/* VIEW 9: APP & SOLUTIONS MARKETPLACE */}
        {activeTab === 'marketplace' && (
          <MarketplaceView
            currentUser={userData}
            onLaunchCareerSuite={() => setActiveTab('careersuite')}
            onNavigateTab={(tab) => setActiveTab(tab as any)}
          />
        )}

        {/* VIEW: AUTONOMOUS AI AGENTS MARKETPLACE */}
        {activeTab === 'aiagents' && (
          <AIAgentsStorefrontView
            currentUser={userData}
            onNavigateTab={(tab) => setActiveTab(tab as any)}
          />
        )}

        {/* VIEW: CONNECTIN CODE & REPOSITORIES */}
        {activeTab === 'code' && (
          <DeveloperCodeView
            currentUser={userData}
            onNavigateTab={(tab) => setActiveTab(tab as any)}
          />
        )}

        {/* VIEW: CONNECTIN PAY, WALLET & INVOICING */}
        {activeTab === 'wallet' && (
          <WalletInvoicingView
            currentUser={userData}
            onNavigateTab={(tab) => setActiveTab(tab as any)}
          />
        )}

        {/* VIEW: VIBE / DESKNOTE NEXT-GEN WHATSAPP+ UNIFIED COMMUNICATIONS */}
        {activeTab === 'vibecomms' && (
          <VibeUnifiedCommunicationsView
            currentUser={userData}
            onNavigateTab={(tab) => setActiveTab(tab as any)}
            onOpenVibeCampus={() => setIsAIAssistantOpen(true)}
            studioHandoff={studioHandoff}
            onReturnToMessaging={handleReturnFromStudioToMessaging}
          />
        )}

        {/* VIEW: GATED GUILDS & PRIVATE ENCLAVES */}
        {activeTab === 'guilds' && (
          <GatedGuildsView
            currentUser={userData}
            onNavigateTab={(tab) => setActiveTab(tab as any)}
          />
        )}

        {/* VIEW: ENTERPRISE BOUNTIES & HACKATHONS */}
        {activeTab === 'bounties' && (
          <BountiesHackathonsView
            currentUser={userData}
            onNavigateTab={(tab) => setActiveTab(tab as any)}
          />
        )}

        {/* VIEW: USER ACCOUNT SECURITY & PASSKEYS CENTER */}
        {activeTab === 'accountsecurity' && (
          <AccountSecurityView
            currentUser={userData}
            onNavigateTab={(tab) => setActiveTab(tab as any)}
          />
        )}

        {/* VIEW: CONNECTLN 360 PLANS & BILLING */}
        {activeTab === 'plans' && (
          <ConnectLnPlansBillingView
            currentUser={userData}
            onNavigateTab={(tab) => setActiveTab(tab as any)}
            initialPlanId={plansInitialParams.planId}
            initialCycle={plansInitialParams.cycle}
            initialSeats={plansInitialParams.seats}
          />
        )}

        {/* VIEW: ADMINISTRATIVE IAM & MODERATION CONSOLE */}
        {activeTab === 'adminiam' && isSuperAdminUser(userData) && (
          <AdminIAMConsoleView
            currentUser={userData}
            onNavigateTab={(tab) => setActiveTab(tab as any)}
          />
        )}

        {/* VIEW: CONNECTIN MEDIA & VIDEO PLATFORM */}
        {activeTab === 'media' && (
          <MediaView
            currentUser={userData}
            onNavigateTab={(tab) => setActiveTab(tab as any)}
            onShareVideoToFeed={handleShareWheelVideoToFeed}
            onOpenNoctisFrontiersVideos={() =>
              setNoctisFrontiersModal({
                open: true,
                tab: "videos",
                engineId: undefined,
              })
            }
          />
        )}

        {/* VIEW 9.5: ENTERPRISE ECOSYSTEM (DEVELOPERS, INTEGRATIONS, PARTNERS, APPS) */}
        {activeTab === 'ecosystem' && (
          <EcosystemView
            currentUser={userData}
            onNavigateMarketplace={() => setActiveTab('marketplace')}
            onNavigateCommunityChat={() => setActiveTab('messaging')}
          />
        )}

        {/* VIEW: COMPANY PAGE (EXPEDITE CONSULTS) */}
        {activeTab === 'company' && (
          <CompanyPageView
            currentUser={userData}
            onNavigateTab={(tab) => setActiveTab(tab as any)}
          />
        )}

        {/* VIEW: SELLER CENTER & REVENUE OPERATIONS */}
        {activeTab === 'sellercenter' && (
          <SellerCenterView
            currentUser={userData}
            onNavigateTab={(tab) => setActiveTab(tab as any)}
          />
        )}

        {/* VIEW: TRUST & COMPLIANCE CENTER */}
        {activeTab === 'trustcenter' && (
          <TrustCenterView
            onNavigateTab={(tab) => setActiveTab(tab as any)}
          />
        )}

        {/* VIEW: EVENTS & LIVE DEMO HUBS */}
        {activeTab === 'events' && (
          <EventsView
            currentUser={userData}
            onNavigateTab={(tab) => setActiveTab(tab as any)}
          />
        )}

        {/* VIEW: CAREER MISSIONS & PROGRESSION */}
        {activeTab === 'missions' && (
          <ProfessionalMissionsView
            currentUser={userData}
            onNavigateTab={(tab) => setActiveTab(tab as any)}
          />
        )}

        {/* VIEW: CORPORATE PROCUREMENT & RFPS */}
        {activeTab === 'procurement' && (
          <ProcurementRFPView
            currentUser={userData}
            onNavigateTab={(tab) => setActiveTab(tab as any)}
          />
        )}

        {/* VIEW: COLLABORATION & IDEAS INCUBATOR */}
        {activeTab === 'collaboration' && (
          <CollaborationIdeasView
            currentUser={userData}
            onNavigateTab={(tab) => setActiveTab(tab as any)}
          />
        )}

        {/* VIEW: MENTORSHIP & CREATOR ECONOMY */}
        {activeTab === 'mentorship' && (
          <MentorshipCreatorView
            currentUser={userData}
            onNavigateTab={(tab) => setActiveTab(tab as any)}
          />
        )}

        {/* VIEW: INTERACTIVE DEFENSE LABS */}
        {activeTab === 'labs' && (
          <LabsView
            currentUser={userData}
            onNavigateTab={(tab) => setActiveTab(tab as any)}
          />
        )}

        {/* VIEW 10: LAUNCHPAD (PRODUCT HUNT STYLE) */}
        {activeTab === 'launchpad' && (
          <ProductLaunchLeaderboard
            currentUser={userData}
            onNavigateMarketplace={() => setActiveTab('marketplace')}
          />
        )}

        {/* VIEW 11: WATERCOOLER (BLIND ANONYMOUS CHANNELS) */}
        {activeTab === 'watercooler' && (
          <WatercoolerBlindView currentUser={userData} />
        )}

        {/* VIEW 12: FRACTIONAL ADVISORY MARKETPLACE */}
        {activeTab === 'advisory' && (
          <AdvisoryMarketplaceView currentUser={userData} />
        )}

        {/* VIEW 13: STARTUP & VENTURE MATCHMAKER */}
        {activeTab === 'startups' && (
          <StartupVentureView currentUser={userData} />
        )}

        {/* VIEW 14: EXPEDITE CAREERSUITE (AI RESUME & PROFILE MAXIMIZER) */}
        {activeTab === 'careersuite' && (
          <CareerSuiteView currentUser={userData} />
        )}

        {/* VIEW 15: B2B MESSAGING PLATFORM */}
        {activeTab === 'messaging' && (
          <MessagingView
            currentUser={userData}
            initialWorkspaceMode={messagingInitialMode}
            onPostToFeed={(content, repostOf) =>
              handleAddPost({
                author: {
                  id: userData.id,
                  name: userData.name,
                  headline: userData.headline,
                  avatar: userData.avatar,
                  connectionDegree: 'You',
                },
                visibility: 'Connections',
                content: repostOf ? `🔁 Reposted from ${repostOf}:\n\n"${content}"` : content,
                postType: 'standard',
              } as Omit<Post, 'id' | 'timestamp' | 'stats' | 'comments'>)
            }
            onNavigateMarketplace={() => setActiveTab('marketplace')}
            onNavigateJobs={() => setActiveTab('jobs')}
            resumeCallSession={messagingResumeCall}
            onConsumeResumeCall={() => setMessagingResumeCall(null)}
            onNavigateVibeComms={(handoff) => {
              if (handoff) {
                const payload = { ...handoff, returnToMessaging: true, ts: Date.now() }
                if (typeof window !== 'undefined') {
                  try {
                    sessionStorage.setItem('connectln_studio_handoff_v1', JSON.stringify(payload))
                    window.history.replaceState(
                      null,
                      '',
                      `/connectin?tab=vibecomms&joinCall=${encodeURIComponent(handoff.callId)}`
                    )
                  } catch {}
                }
                setStudioHandoff(payload)
              }
              setActiveTab('vibecomms')
            }}
          />
        )}

        {/* VIEW 16: CATEGORIZED NOTIFICATIONS HUB */}
        {activeTab === 'notifications' && (
          <NotificationsView
            onNavigateTab={(tab) => setActiveTab(tab as any)}
            currentUserName={userData.name}
            currentUserProfession={userData.headline}
            currentUserAvatar={userData.avatar}
            onPostToFeed={(content, repostOf) =>
              handleAddPost({
                author: {
                  id: userData.id,
                  name: userData.name,
                  headline: userData.headline,
                  avatar: userData.avatar,
                  connectionDegree: 'You',
                },
                visibility: 'Public',
                content: repostOf ? `🔁 Reposted Alert from ${repostOf}:\n\n${content}` : content,
                postType: 'standard',
              } as Omit<Post, 'id' | 'timestamp' | 'stats' | 'comments'>)
            }
          />
        )}

        {/* VIEW 17: NOCTIS UNIFIED AUDIO/VIDEO STUDIO & CAREER HUB */}
        {activeTab === 'vibe' && (
          <VibeUnifiedCommunicationsView
            currentUser={userData}
            onNavigateTab={(tab) => setActiveTab(tab as any)}
            onOpenVibeCampus={() => setIsAIAssistantOpen(true)}
            studioHandoff={studioHandoff}
            onReturnToMessaging={handleReturnFromStudioToMessaging}
          />
        )}

        {/* VIEWS 18 & 19: CONNECTLN 360 UNIVERSE — NOCTIS SOCIAL & NOCTIS CLINIC */}
        {(activeTab === 'noctissocial' || activeTab === 'noctisclinic') && (
          <ConnectLn360UniverseAppView
            appId={activeTab}
            onSwitchApp={(tab) => setActiveTab(tab as any)}
          />
        )}

        {/* VIEWS 20–26: CONNECTLN 360 STUDIO & POWER APPS — ALL 20 APPS HUB + 3D MEP SWARM + DOCS, SHEETS, SLIDES, SIGN, INVOICE, BOARDS & FORMS */}
        {activeTab === 'commercialfactory' && (
          <ConnectLnCommercialFactory
            compactPreview={false}
            onReturnHome={() => setActiveTab('home')}
            onPublishCommercialToFeed={(comm) => {
              handleAddPost({
                author: {
                  id: userData.id || 'user_self',
                  name: userData.name || 'ConnectLn Member',
                  headline: userData.headline || 'Verified Member on ConnectLn',
                  avatar: userData.avatar || '',
                  email: userData.email,
                  connectionDegree: 'You',
                },
                visibility: 'Public',
                content: `${comm.title}\n\n${comm.summary}\n\n${comm.tags.map((t) => `#${t}`).join(' ')}`,
                media: {
                  type: 'video',
                  url: comm.videoUrl,
                  thumbnailUrl: comm.posterUrl,
                  title: comm.title,
                  domain: `CONNECTLN INVIDEO COMMERCIAL FACTORY · ${comm.serialPlate}`,
                  takeaways: comm.takeaways,
                },
                postType: 'standard',
              } as Omit<Post, 'id' | 'timestamp' | 'stats' | 'comments'>)
              setActiveTab('home')
            }}
          />
        )}
        {activeTab === 'blueprint3d' && (
          <ConnectLnMepSwarmStudio
            compactPreview={false}
            onReturnHome={() => setActiveTab('home')}
            onExportToPdfStudio={() => setActiveTab('pdfstudio')}
            onPublishSnapshotToFeed={(snap) => {
              handleAddPost({
                author: {
                  id: userData.id || 'user_self',
                  name: userData.name || 'ConnectLn Member',
                  headline: userData.headline || 'Verified Member on ConnectLn',
                  avatar: userData.avatar || '',
                  email: userData.email,
                  connectionDegree: 'You',
                },
                visibility: 'Public',
                content: `🧊 ${snap.title}\n\n${snap.summary}\n\n#VideoTo3D #ConnectLn3DStudio #SpatialEngineering`,
                media: {
                  type: 'image',
                  url: snap.imageDataUrl,
                  title: snap.title,
                  domain: 'CONNECTLN 3D STUDIO · VIDEO-TO-3D RECONSTRUCTION',
                  aspectRatio: '16/10',
                },
                postType: 'standard',
              } as Omit<Post, 'id' | 'timestamp' | 'stats' | 'comments'>)
              setActiveTab('home')
            }}
          />
        )}
        {activeTab === 'powerapps' && (
          <ConnectLnPowerAppsHub
            initialAppId={initialPowerAppId}
            onOpenStudioTab={(tab) => setActiveTab(tab)}
            onReturnHome={() => setActiveTab('home')}
          />
        )}
        {(activeTab === 'docs' || activeTab === 'sheets' || activeTab === 'slides' || activeTab === 'sign' || activeTab === 'invoice' || activeTab === 'boards' || activeTab === 'forms' || activeTab === 'servicedesk') && (
          <ConnectLnStudioSuiteView
            activeApp={activeTab}
            user={userData}
            onSwitchApp={(app) => setActiveTab(app)}
            onReturnHome={() => setActiveTab('home')}
            onShareToFeed={(payload) => {
              handleAddPost({
                author: {
                  id: userData.id || 'user_self',
                  name: userData.name || 'ConnectLn Member',
                  headline: userData.headline || 'Verified Member on ConnectLn',
                  avatar: userData.avatar || '',
                  email: userData.email,
                  connectionDegree: 'You',
                },
                visibility: 'Public',
                content: `${payload.appLabel}: ${payload.title}\n\n${payload.summary}`,
                hashtags: ['ConnectLnStudio', payload.appLabel.replace(/\s+/g, '')],
                postType: payload.slides && payload.slides.length > 0 ? 'document' : 'standard',
                document:
                  payload.slides && payload.slides.length > 0
                    ? {
                        title: payload.title,
                        totalPages: payload.slides.length,
                        slides: payload.slides,
                        fileType: payload.appLabel,
                      }
                    : undefined,
                feedCategory: 'for_you',
                feedSubCategory: 'All',
              })
            }}
          />
        )}
        {/* VIEW 27: CONNECTLN SOVEREIGN PDF STUDIO & DOCUMENT CLOUD E-SIGN APP */}
        {activeTab === 'pdfstudio' && (
          <div className="max-w-[1440px] mx-auto px-2 sm:px-4 py-2">
            <ConnectLnPdfStudioApp
              currentUser={userData}
              currentUserName={userData.name || 'Kwesi Asiedu'}
              currentUserEmail={userData.email || 'kwesi@expediteconsults.com'}
              onOpenStudioApp={(studioApp) => setActiveTab(studioApp)}
              onSendToConnectLnInbox={({ recipientName, messageText }) => {
                recordLocalBilateralDirectMessage({
                  senderName: userData.name || 'Kwesi Asiedu',
                  senderEmail: userData.email || 'kwesi@expediteconsults.com',
                  senderAvatar: userData.avatar || '/brand/kwesi-avatar.png',
                  senderRole: userData.headline || 'Verified ConnectLn Professional',
                  recipientName,
                  text: messageText,
                })
                if (typeof window !== 'undefined') {
                  window.dispatchEvent(new Event('connectin_dm_updated'))
                }
              }}
              onClose={() => setActiveTab('home')}
            />
          </div>
        )}
      </main>

      {/* Bottom Portal Consultation & Request CTA + Footer (shown on portal views, hidden on full-bleed chat/studio/iframe editors) */}
      {activeTab !== 'messaging' &&
        activeTab !== 'pdfstudio' &&
        activeTab !== 'noctissocial' &&
        activeTab !== 'noctisclinic' &&
        activeTab !== 'docs' &&
        activeTab !== 'sheets' &&
        activeTab !== 'slides' &&
        activeTab !== 'sign' &&
        activeTab !== 'invoice' &&
        activeTab !== 'boards' &&
        activeTab !== 'forms' &&
        activeTab !== 'servicedesk' && (
          <div className="hidden lg:block" style={{ overflowAnchor: "none" }}>
            <ConnectLnPortalRequestSection
              showFooter={true}
              sourcePage="/connectin"
              defaultName={isAuthenticated ? userData?.name : ""}
              defaultEmail={isAuthenticated ? userData?.email : ""}
              onNavigateTab={(tab) => setActiveTab(tab as any)}
            />
          </div>
        )}
      </div>

      {/* Unified Persistent Bottom-Right Dock (Messaging + Job Alerts + Ask Noctis; hidden on full Messaging, Studio & embedded 360 Universe apps) */}
      {activeTab !== 'messaging' &&
        activeTab !== 'noctissocial' &&
        activeTab !== 'noctisclinic' &&
        activeTab !== 'docs' &&
        activeTab !== 'sheets' &&
        activeTab !== 'slides' &&
        activeTab !== 'sign' &&
        activeTab !== 'invoice' &&
        activeTab !== 'boards' &&
        activeTab !== 'forms' &&
        activeTab !== 'servicedesk' && (
        <FloatingMessagingDock
          currentUser={userData}
          onOpenFullMessaging={() => setActiveTab('messaging')}
          onNavigateJobs={() => setActiveTab('jobs')}
          onOpenAIAssistant={() => setIsAIAssistantOpen(true)}
          composeRecipient={composeRecipient}
          onCloseComposeRecipient={() => setComposeRecipient(null)}
          suppressAutoOpen={!!inspectedMember}
        />
      )}

      {/* Clutter-Free 59-Topic Directory & Personalization Modal */}
      {showTopicsModal && (
        <ConnectLnTopicsModal
          open={showTopicsModal}
          onClose={() => setShowTopicsModal(false)}
          selectedTopicId={selectedTopicId}
          onSelectTopic={(cid) => {
            setSelectedTopicId(cid)
            if (cid) {
              setActiveFeedCategory('for_you')
              setActiveFeedSubCategory('All')
            }
          }}
          personalization={personalizationPrefs}
          onUpdatePersonalization={(next) => {
            setPersonalizationPrefs(next)
            savePersonalizationPrefs(next)
          }}
          onNavigateTab={(tab) => setActiveTab(tab as any)}
        />
      )}

      {/* Noctis Frontiers & 18 Sovereign Engines Live Channel Modal (dstrike.app/noctis -> ConnectLn) */}
      {noctisFrontiersModal.open && (
        <NoctisFrontiersChannelModal
          open={noctisFrontiersModal.open}
          onClose={() => setNoctisFrontiersModal((prev) => ({ ...prev, open: false, engineId: undefined }))}
          currentUser={userData}
          initialTab={noctisFrontiersModal.tab}
          initialEngineId={noctisFrontiersModal.engineId}
          onPublishBriefingPost={(newPost) => {
            setPosts((prev) => {
              const next = [newPost, ...prev]
              saveStoredPosts(next)
              return next
            })
            setVisibleMyPostsCount((prev) => Math.max(prev, 6))
          }}
        />
      )}

      {/* ConnectIn AI Global Platform Assistant Modal */}
      {isAIAssistantOpen && (
        <ConnectInAIAssistant
          isOpen={isAIAssistantOpen}
          onClose={() => {
            setIsAIAssistantOpen(false)
            setAiInitialQuery("")
          }}
          currentUser={userData}
          onNavigateTab={(tab) => setActiveTab(tab as any)}
          initialQuery={aiInitialQuery}
        />
      )}

      {/* ConnectIn Universal Omnisearch Modal */}
      {isUniversalSearchOpen && (
        <UniversalSearchModal
          isOpen={isUniversalSearchOpen}
          onClose={() => setIsUniversalSearchOpen(false)}
          initialQuery={searchQuery}
          currentUser={userData}
          onNavigateTab={(tab) => setActiveTab(tab as any)}
          onSelectMember={handleInspectMember}
        />
      )}

      {/* ConnectIn Portable Professional ID Modal */}
      {isIDModalOpen && (
        <ProfessionalIDModal
          isOpen={isIDModalOpen}
          onClose={() => setIsIDModalOpen(false)}
          currentUser={userData}
        />
      )}

      {/* ConnectIn $250 Paid Inbound Recruiter Bounties Modal */}
      {isInboundBountiesModalOpen && (
        <InboundBountiesModal
          isOpen={isInboundBountiesModalOpen}
          onClose={() => setIsInboundBountiesModalOpen(false)}
          currentUser={userData}
          onNavigateTab={(tab) => setActiveTab(tab as any)}
        />
      )}

      {/* ConnectIn Role-Aware Identity & Auth Portal Gate Modal */}
      {isAuthModalOpen && (
        <ConnectInAuthModal
          isOpen={isAuthModalOpen}
          onClose={() => setIsAuthModalOpen(false)}
          onLoginSuccess={(authenticatedUser, targetTab, targetWorkspace) => {
            clearConnectLnSession()
            clearActiveClientSession()
            const loginKey =
              authenticatedUser.email || authenticatedUser.id || authenticatedUser.name || "member"
            const freshTabSess = mintFreshConnectLnSession(loginKey)
            const freshClientSess = issueFreshClientSession({
              sessionId: freshTabSess.sessionId,
              userId: authenticatedUser.id,
              email: authenticatedUser.email,
            })
            setActiveSession(freshClientSess)
            setActiveSessionId(freshTabSess.sessionId)
            setUserData(authenticatedUser)
            if (authenticatedUser.professionEnclave) {
              setSelectedEnclaves([authenticatedUser.professionEnclave])
            }
            setPosts(loadStoredPosts(authenticatedUser))
            setActiveWorkspace(targetWorkspace)
            setActiveTab(targetTab as any)
            setIsAuthenticated(true)
            setIsAuthModalOpen(false)
          }}
        />
      )}

      {/* ConnectIn Analytics & Network Intelligence Modal (Profile Viewers, Content Reach, Directory Discoveries) */}
      {isAnalyticsModalOpen && (
        <ConnectInAnalyticsModal
          isOpen={isAnalyticsModalOpen}
          onClose={() => setIsAnalyticsModalOpen(false)}
          initialTab={analyticsModalTab}
          currentUser={userData}
          onNavigateMessaging={(personName) => {
            setIsAnalyticsModalOpen(false)
            handleOpenDirectMessage(personName)
          }}
          onNavigateTab={(tab) => setActiveTab(tab as any)}
        />
      )}

      {/* Interactive Platform Video Guide & Masterclasses Modal */}
      {isVideoGuideOpen && (
        <ConnectInVideoGuideModal
          isOpen={isVideoGuideOpen}
          onClose={() => setIsVideoGuideOpen(false)}
          onNavigateTab={(tab) => {
            setActiveTab(tab as any)
            setIsVideoGuideOpen(false)
          }}
          onOpenResumeBuilder={() => {
            setIsVideoGuideOpen(false)
            setActiveTab('profile')
          }}
          onOpenAIAssistant={() => {
            setIsVideoGuideOpen(false)
            setIsAIAssistantOpen(true)
          }}
          onSelectWorkspace={(ws) => {
            setActiveWorkspace(ws)
            if (ws === 'personal') setActiveTab('home')
            else if (ws === 'enterprise') setActiveTab('procurement')
            else if (ws === 'creator') setActiveTab('media')
            else if (ws === 'seller') setActiveTab('sellercenter')
            setIsVideoGuideOpen(false)
          }}
        />
      )}

      {/* Invitation Acceptance & Personal Profile Claim Modal (Ensures Invitee Joins as Their Own Identity, Never the Inviter) */}
      {inviteClaimModal?.isOpen && (
        <div className="fixed inset-0 z-[100] flex items-center justify-center bg-black/75 backdrop-blur-xs p-4">
          <div className="w-full max-w-md rounded-3xl border border-zinc-200 dark:border-zinc-800 bg-white dark:bg-zinc-950 shadow-2xl overflow-hidden animate-in fade-in zoom-in-95 duration-200">
            <div className="bg-[#121110] p-6 text-white border-b border-zinc-800">
              <div className="flex items-center justify-between">
                <ConnectInLogo size="sm" showSubtitle={true} className="text-white" />
                <span className="rounded-full bg-emerald-500/20 border border-emerald-500/40 px-3 py-1 text-[11px] font-bold text-emerald-300">
                  🤝 Personal Network Invite
                </span>
              </div>
              <h2 className="mt-4 text-xl font-black text-[#f2ede4]">
                {inviteClaimModal.inviterName} invited you to connect
              </h2>
              <p className="mt-1 text-xs text-zinc-400">
                Confirm your name and profession below so you join ConnectLn under your own profile and connect directly with <strong>{inviteClaimModal.inviterName}</strong>.
              </p>
            </div>

            <form
              onSubmit={(e) => {
                e.preventDefault()
                const finalRecipientName =
                  (inviteClaimModal.recipientName || "").trim() ||
                  deriveHumanNameFromEmailClient(inviteClaimModal.recipientEmail) ||
                  userData.name
                const finalRecipientEmail =
                  (inviteClaimModal.recipientEmail || "").trim() ||
                  `${finalRecipientName.toLowerCase().replace(/\s+/g, ".")}@connectln.app`
                const selectedProf = findProfessionById(inviteClaimModal.professionId)

                const customProfile = createUniqueUserProfile({
                  name: finalRecipientName,
                  email: finalRecipientEmail,
                  role: "personal",
                  professionId: selectedProf?.id || "cybersecurity_architect",
                  professionEnclave: selectedProf?.enclaveId || "tech_cybersecurity"
                })

                const claimedUser: UserProfile = {
                  ...customProfile,
                  id: `user_${Date.now().toString(36)}`,
                  name: finalRecipientName,
                  email: finalRecipientEmail,
                  profession: selectedProf?.title || customProfile.profession,
                  professionId: selectedProf?.id || customProfile.professionId,
                  professionCategory: selectedProf?.categoryName || customProfile.professionCategory,
                  professionEnclave: selectedProf?.enclaveId || customProfile.professionEnclave,
                  headline:
                    selectedProf?.defaultHeadline ||
                    `Verified ConnectLn Professional · Connected with ${inviteClaimModal.inviterName}`,
                  avatar: `https://api.dicebear.com/7.x/initials/svg?seed=${encodeURIComponent(finalRecipientName)}&backgroundColor=0a66c2`,
                  role: "personal",
                  roles: ["NORMAL_USER"],
                  connectionsCount: 1
                } as UserProfile

                saveStoredUser(claimedUser)
                connectWithInviterInStorage(inviteClaimModal.inviterName, inviteClaimModal.inviterHeadline)
                setUserData(claimedUser)
                setInviteClaimModal(null)
                const requestedUrlTab =
                  typeof window !== "undefined"
                    ? new URLSearchParams(window.location.search).get("tab")
                    : null
                setActiveTab(requestedUrlTab === "messaging" ? "messaging" : "network")

                if (typeof window !== "undefined") {
                  localStorage.setItem("connectin_verified", "true")
                  window.history.replaceState({}, "", window.location.pathname)
                }
              }}
              className="p-6 space-y-4 text-xs"
            >
              <div className="space-y-1.5">
                <label className="font-bold text-zinc-700 dark:text-zinc-300">
                  Your Full Name (Your ConnectLn Profile Name)
                </label>
                <input
                  type="text"
                  required
                  placeholder="e.g. Yaw Asiedu"
                  value={inviteClaimModal.recipientName}
                  onChange={(e) =>
                    setInviteClaimModal((prev) => (prev ? { ...prev, recipientName: e.target.value } : prev))
                  }
                  className="w-full rounded-xl border border-zinc-300 dark:border-zinc-700 bg-transparent px-3.5 py-2.5 text-sm font-semibold text-zinc-900 dark:text-zinc-100 placeholder:text-zinc-400 focus:outline-none focus:ring-2 focus:ring-[#0A66C2]"
                />
              </div>

              <div className="space-y-1.5">
                <label className="font-bold text-zinc-700 dark:text-zinc-300">
                  Your Email Address
                </label>
                <input
                  type="email"
                  required
                  placeholder="e.g. yaw.asiedu@gmail.com"
                  value={inviteClaimModal.recipientEmail}
                  onChange={(e) =>
                    setInviteClaimModal((prev) => (prev ? { ...prev, recipientEmail: e.target.value } : prev))
                  }
                  className="w-full rounded-xl border border-zinc-300 dark:border-zinc-700 bg-transparent px-3.5 py-2.5 text-sm text-zinc-900 dark:text-zinc-100 placeholder:text-zinc-400 focus:outline-none focus:ring-2 focus:ring-[#0A66C2]"
                />
              </div>

              <div className="space-y-1.5">
                <label className="font-bold text-zinc-700 dark:text-zinc-300">
                  Your Primary Profession / Discipline
                </label>
                <select
                  value={inviteClaimModal.professionId}
                  onChange={(e) =>
                    setInviteClaimModal((prev) => (prev ? { ...prev, professionId: e.target.value } : prev))
                  }
                  className="w-full rounded-xl border border-zinc-300 dark:border-zinc-700 bg-white dark:bg-zinc-900 px-3.5 py-2.5 text-xs font-semibold text-zinc-900 dark:text-zinc-100 focus:outline-none focus:ring-2 focus:ring-[#0A66C2]"
                >
                  {PROFESSION_ENCLAVES.flatMap((enc) =>
                    enc.categories.flatMap((cat) =>
                      cat.professions.map((prof) => (
                        <option key={prof.id} value={prof.id}>
                          {enc.badge} · {prof.title}
                        </option>
                      ))
                    )
                  )}
                </select>
              </div>

              <div className="rounded-2xl bg-emerald-50 dark:bg-emerald-950/30 border border-emerald-200 dark:border-emerald-800/60 p-3 flex items-center gap-3">
                <div className="h-9 w-9 rounded-full bg-[#0A66C2] text-white font-black flex items-center justify-center shrink-0 text-xs">
                  {(inviteClaimModal.inviterName || "K").charAt(0).toUpperCase()}
                </div>
                <div className="min-w-0">
                  <p className="font-bold text-emerald-900 dark:text-emerald-200 text-xs truncate">
                    1st-Degree Connection: {inviteClaimModal.inviterName}
                  </p>
                  <p className="text-[11px] text-emerald-700 dark:text-emerald-400 truncate">
                    {inviteClaimModal.inviterHeadline}
                  </p>
                </div>
              </div>

              <button
                type="submit"
                className="w-full rounded-full bg-[#0A66C2] hover:bg-[#004182] py-3 px-5 text-sm font-black text-white shadow-lg transition-all cursor-pointer"
              >
                {inviteClaimModal.recipientName.trim()
                  ? `Join as ${inviteClaimModal.recipientName.trim()} & Connect →`
                  : `Accept Invitation & Join ConnectLn →`}
              </button>
            </form>
          </div>
        </div>
      )}

      {/* Dedicated In-Platform ConnectLn Staged Video & "More Videos" Theater Player */}
      <ConnectLnStagedVideoModal user={userData} feedPosts={posts} />
    </div>
  )
}
