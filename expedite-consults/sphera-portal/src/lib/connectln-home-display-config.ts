import type { GlobalVideoSourceProvider } from "./connectln-global-video-types"

export type HomeDisplayLanguageMode = "match_user_language" | "all_languages" | "selected"

export interface HomeDisplaySectionsConfig {
  showPostCreator: boolean
  showTopProfessionVideos: boolean
  showAiStudioVideos: boolean
  showInteractive3DModels: boolean
  showVeteransHubCard: boolean
  showVeteransFeedPosts: boolean
  showSovereignSuiteHub: boolean
  showStoriesStrip: boolean
  showMasterclassWheel: boolean
  showCommunityBar: boolean
  showEndlessCategoryStream: boolean
  showRightAskNoctis: boolean
  showNoctisFrontiersCard: boolean
  showZeroDayCveBanner: boolean
  showConnectLnNews: boolean
  showVerifiedFellows: boolean
}

export interface HomeDisplayConfig {
  version: number
  sections: HomeDisplaySectionsConfig
  allowedVideoSources: GlobalVideoSourceProvider[]
  languageMode: HomeDisplayLanguageMode
  allowedLanguages: string[]
  updatedBy?: string
  updatedAtIso?: string
}

export const ALL_HOME_VIDEO_SOURCES: GlobalVideoSourceProvider[] = [
  "dailymotion",
  "peertube",
  "nasa",
  "archive_org",
  "wikimedia",
  "vimeo",
  "youtube",
]

export const HOME_DISPLAY_SECTION_META: Array<{
  key: keyof HomeDisplaySectionsConfig
  label: string
  description: string
  group: "feed" | "sidebar"
  icon: string
}> = [
  {
    key: "showPostCreator",
    label: "Start a Post Box",
    description: "Top post, video, photo, poll, and AI article composer",
    group: "feed",
    icon: "✍️",
  },
  {
    key: "showTopProfessionVideos",
    label: "Profession Video Stream",
    description: "Exact-matched videos for each user's login profession",
    group: "feed",
    icon: "🎬",
  },
  {
    key: "showAiStudioVideos",
    label: "ConnectLn AI Studio Films",
    description: "Gemini & Kling original career demonstration videos",
    group: "feed",
    icon: "✨",
  },
  {
    key: "showInteractive3DModels",
    label: "Interactive 3D (.3DS) Models",
    description: "3D architectural, medical, and trade profession showcases",
    group: "feed",
    icon: "🧊",
  },
  {
    key: "showVeteransHubCard",
    label: "Veterans Activity Hub Card",
    description: "DoD SkillBridge, MOS translator & SDVOSB quick actions card",
    group: "feed",
    icon: "🎖️",
  },
  {
    key: "showVeteransFeedPosts",
    label: "Veterans Feed Dispatches",
    description: "Transitioning veteran programs, briefs & hiring spotlights",
    group: "feed",
    icon: "🇺🇸",
  },
  {
    key: "showSovereignSuiteHub",
    label: "Sovereign Operator Suite Hub",
    description: "TVR, #AFT/#SCO, PVR, WCD, PRT & operator tool modules",
    group: "feed",
    icon: "🛡️",
  },
  {
    key: "showStoriesStrip",
    label: "Professional Stories Strip",
    description: "4-card rounded stories, framed posters & video highlights",
    group: "feed",
    icon: "📸",
  },
  {
    key: "showMasterclassWheel",
    label: "The Wheel Masterclasses",
    description: "Multi-profession trade & engineering video wheel",
    group: "feed",
    icon: "🎡",
  },
  {
    key: "showCommunityBar",
    label: "Community & Focus Topics Bar",
    description: "Industry community header and hashtag topic bar",
    group: "feed",
    icon: "🏛️",
  },
  {
    key: "showEndlessCategoryStream",
    label: "Endless Category Video Stream",
    description: "Auto-appended trade & profession batches at bottom of feed",
    group: "feed",
    icon: "♾️",
  },
  {
    key: "showRightAskNoctis",
    label: "Ask Noctis Assistant",
    description: "Right rail AI career & voice video interpreter box",
    group: "sidebar",
    icon: "🤖",
  },
  {
    key: "showNoctisFrontiersCard",
    label: "Noctis Frontiers (18 Engines)",
    description: "Live dstrike.app/noctis capability matrix & CISA KEV card",
    group: "sidebar",
    icon: "🛰️",
  },
  {
    key: "showZeroDayCveBanner",
    label: "Zero-Day CVE Stream",
    description: "Live NVD, Exploit-DB & Metasploit alert card",
    group: "sidebar",
    icon: "🚨",
  },
  {
    key: "showConnectLnNews",
    label: "ConnectLn News",
    description: "Top industry stories and briefings widget",
    group: "sidebar",
    icon: "📰",
  },
  {
    key: "showVerifiedFellows",
    label: "Verified Fellows to Follow",
    description: "Follower/following counter and suggested verified members",
    group: "sidebar",
    icon: "🤝",
  },
]

export const DEFAULT_HOME_DISPLAY_CONFIG: HomeDisplayConfig = {
  version: 1,
  sections: {
    showPostCreator: true,
    showTopProfessionVideos: true,
    showAiStudioVideos: true,
    showInteractive3DModels: true,
    showVeteransHubCard: true,
    showVeteransFeedPosts: true,
    showSovereignSuiteHub: true,
    showStoriesStrip: true,
    showMasterclassWheel: true,
    showCommunityBar: true,
    showEndlessCategoryStream: true,
    showRightAskNoctis: true,
    showNoctisFrontiersCard: true,
    showZeroDayCveBanner: true,
    showConnectLnNews: true,
    showVerifiedFellows: true,
  },
  allowedVideoSources: [...ALL_HOME_VIDEO_SOURCES],
  languageMode: "all_languages",
  allowedLanguages: ["en"],
}

export const HOME_DISPLAY_CONFIG_STORAGE_KEY = "connectln_global_home_display_config_v1"
export const HOME_DISPLAY_CONFIG_EVENT = "connectln-home-display-config-updated"

export function normalizeHomeDisplayConfig(raw: any): HomeDisplayConfig {
  const s = raw?.sections || {}
  const sections: HomeDisplaySectionsConfig = {
    showPostCreator:
      typeof s.showPostCreator === "boolean"
        ? s.showPostCreator
        : DEFAULT_HOME_DISPLAY_CONFIG.sections.showPostCreator,
    showTopProfessionVideos:
      typeof s.showTopProfessionVideos === "boolean"
        ? s.showTopProfessionVideos
        : DEFAULT_HOME_DISPLAY_CONFIG.sections.showTopProfessionVideos,
    showAiStudioVideos:
      typeof s.showAiStudioVideos === "boolean"
        ? s.showAiStudioVideos
        : DEFAULT_HOME_DISPLAY_CONFIG.sections.showAiStudioVideos,
    showInteractive3DModels:
      typeof s.showInteractive3DModels === "boolean"
        ? s.showInteractive3DModels
        : DEFAULT_HOME_DISPLAY_CONFIG.sections.showInteractive3DModels,
    showVeteransHubCard:
      typeof s.showVeteransHubCard === "boolean"
        ? s.showVeteransHubCard
        : DEFAULT_HOME_DISPLAY_CONFIG.sections.showVeteransHubCard,
    showVeteransFeedPosts:
      typeof s.showVeteransFeedPosts === "boolean"
        ? s.showVeteransFeedPosts
        : DEFAULT_HOME_DISPLAY_CONFIG.sections.showVeteransFeedPosts,
    showSovereignSuiteHub:
      typeof s.showSovereignSuiteHub === "boolean"
        ? s.showSovereignSuiteHub
        : DEFAULT_HOME_DISPLAY_CONFIG.sections.showSovereignSuiteHub,
    showStoriesStrip:
      typeof s.showStoriesStrip === "boolean"
        ? s.showStoriesStrip
        : DEFAULT_HOME_DISPLAY_CONFIG.sections.showStoriesStrip,
    showMasterclassWheel:
      typeof s.showMasterclassWheel === "boolean"
        ? s.showMasterclassWheel
        : DEFAULT_HOME_DISPLAY_CONFIG.sections.showMasterclassWheel,
    showCommunityBar:
      typeof s.showCommunityBar === "boolean"
        ? s.showCommunityBar
        : DEFAULT_HOME_DISPLAY_CONFIG.sections.showCommunityBar,
    showEndlessCategoryStream:
      typeof s.showEndlessCategoryStream === "boolean"
        ? s.showEndlessCategoryStream
        : DEFAULT_HOME_DISPLAY_CONFIG.sections.showEndlessCategoryStream,
    showRightAskNoctis:
      typeof s.showRightAskNoctis === "boolean"
        ? s.showRightAskNoctis
        : DEFAULT_HOME_DISPLAY_CONFIG.sections.showRightAskNoctis,
    showNoctisFrontiersCard:
      typeof s.showNoctisFrontiersCard === "boolean"
        ? s.showNoctisFrontiersCard
        : DEFAULT_HOME_DISPLAY_CONFIG.sections.showNoctisFrontiersCard,
    showZeroDayCveBanner:
      typeof s.showZeroDayCveBanner === "boolean"
        ? s.showZeroDayCveBanner
        : DEFAULT_HOME_DISPLAY_CONFIG.sections.showZeroDayCveBanner,
    showConnectLnNews:
      typeof s.showConnectLnNews === "boolean"
        ? s.showConnectLnNews
        : DEFAULT_HOME_DISPLAY_CONFIG.sections.showConnectLnNews,
    showVerifiedFellows:
      typeof s.showVerifiedFellows === "boolean"
        ? s.showVerifiedFellows
        : DEFAULT_HOME_DISPLAY_CONFIG.sections.showVerifiedFellows,
  }

  const validSourceSet = new Set<string>(ALL_HOME_VIDEO_SOURCES)
  const rawSources = Array.isArray(raw?.allowedVideoSources)
    ? raw.allowedVideoSources.filter((src: any) => typeof src === "string" && validSourceSet.has(src))
    : DEFAULT_HOME_DISPLAY_CONFIG.allowedVideoSources

  const languageMode: HomeDisplayLanguageMode =
    raw?.languageMode === "match_user_language" ||
    raw?.languageMode === "all_languages" ||
    raw?.languageMode === "selected"
      ? raw.languageMode
      : DEFAULT_HOME_DISPLAY_CONFIG.languageMode

  const allowedLanguages: string[] = Array.isArray(raw?.allowedLanguages)
    ? Array.from(
        new Set(
          raw.allowedLanguages
            .map((l: any) => String(l || "").toLowerCase().trim())
            .filter(Boolean)
        )
      )
    : ["en"]

  return {
    version: 1,
    sections,
    allowedVideoSources: Array.from(new Set(rawSources)) as GlobalVideoSourceProvider[],
    languageMode,
    allowedLanguages: allowedLanguages.length > 0 ? allowedLanguages : ["en"],
    updatedBy: typeof raw?.updatedBy === "string" ? raw.updatedBy : undefined,
    updatedAtIso: typeof raw?.updatedAtIso === "string" ? raw.updatedAtIso : undefined,
  }
}

export function loadCachedHomeDisplayConfig(): HomeDisplayConfig {
  if (typeof window === "undefined") return DEFAULT_HOME_DISPLAY_CONFIG
  try {
    const raw = window.localStorage.getItem(HOME_DISPLAY_CONFIG_STORAGE_KEY)
    if (!raw) return DEFAULT_HOME_DISPLAY_CONFIG
    return normalizeHomeDisplayConfig(JSON.parse(raw))
  } catch {
    return DEFAULT_HOME_DISPLAY_CONFIG
  }
}

export function saveCachedHomeDisplayConfig(config: HomeDisplayConfig): void {
  if (typeof window === "undefined") return
  try {
    const normalized = normalizeHomeDisplayConfig(config)
    window.localStorage.setItem(HOME_DISPLAY_CONFIG_STORAGE_KEY, JSON.stringify(normalized))
    window.dispatchEvent(new CustomEvent(HOME_DISPLAY_CONFIG_EVENT, { detail: normalized }))
  } catch {
    // Ignore storage quota errors
  }
}
