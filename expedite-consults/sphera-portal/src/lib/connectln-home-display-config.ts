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
  /** Auto-selected by default: prioritize each user's login profession & professional domain on Home */
  autoPrioritizeLoginProfession: boolean
  /** Percentage (50-100) of Home feed dedicated to the user's login profession & domain (default: 75%) */
  professionFeedRatio: number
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
  autoPrioritizeLoginProfession: true,
  /** Percentage (50-100) of Home feed dedicated to the user's login profession & domain (default: 100% strict profession videos) */
  professionFeedRatio: 100,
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

  const autoPrioritizeLoginProfession =
    typeof raw?.autoPrioritizeLoginProfession === "boolean"
      ? raw.autoPrioritizeLoginProfession
      : DEFAULT_HOME_DISPLAY_CONFIG.autoPrioritizeLoginProfession

  const rawRatio = Number(raw?.professionFeedRatio)
  const professionFeedRatio = Number.isFinite(rawRatio)
    ? Math.max(50, Math.min(100, Math.round(rawRatio)))
    : DEFAULT_HOME_DISPLAY_CONFIG.professionFeedRatio

  return {
    version: 1,
    sections,
    allowedVideoSources: Array.from(new Set(rawSources)) as GlobalVideoSourceProvider[],
    languageMode,
    allowedLanguages: allowedLanguages.length > 0 ? allowedLanguages : ["en"],
    autoPrioritizeLoginProfession,
    professionFeedRatio,
    updatedBy: typeof raw?.updatedBy === "string" ? raw.updatedBy : undefined,
    updatedAtIso: typeof raw?.updatedAtIso === "string" ? raw.updatedAtIso : undefined,
  }
}

const ENCLAVE_DOMAIN_KEYWORDS: Record<string, RegExp> = {
  healthcare_medicine:
    /\b(doctor|physician|md|medical|medicine|clinical|surgery|surgeon|hospital|patient|nurse|nursing|rn|anatomy|cardiology|oncology|pediatric|pharmacy|pharmacist|pharmacology|diagnostics?|radiology|neurology|biomedical|emt|paramedic|dentist|dental|therapy|therapist|healthcare|public health|pathology|icu|emergency medicine|vaccine|cell|organ)\b/i,
  trades_construction:
    /\b(carpenter|carpentry|woodwork|timber|joinery|plumber|plumbing|pipefit|electrician|electrical|wiring|hvac|welder|welding|masonry|brick|concrete|roofing|drywall|framing|blueprint|construction|contractor|handyman|tile|flooring|cabinet|renovation|paint|painter|scaffold)\b/i,
  automotive_mechanics:
    /\b(mechanic|automotive|engine|brake|transmission|diagnostic|obd|diesel|ev\s+battery|suspension|exhaust|alignment|collision|auto\s+body|motorcycle|truck|fleet|garage|tire)\b/i,
  tech_software:
    /\b(software|coding|programming|developer|devops|cloud|kubernetes|docker|typescript|javascript|python|rust|golang|react|nextjs|api|database|distributed|microservices|machine learning|llm|ai\s+agent|compiler|linux|git)\b/i,
  tech_cybersecurity:
    /\b(cyber|cybersecurity|infosec|soc|cve|zero[- ]?day|zero[- ]?trust|pentest|encryption|cryptography|post[- ]?quantum|firewall|malware|threat|siem|red\s+team|blue\s+team|ransomware|scada|vulnerability|nist|fips)\b/i,
  finance_accounting:
    /\b(finance|financial|accounting|accountant|cpa|audit|tax|banking|investment|portfolio|valuation|equity|economics|treasury|cfo|actuary|bookkeep|fintech|capital\s+markets|sec\s+filing)\b/i,
  law_gov_defense:
    /\b(law|legal|attorney|lawyer|paralegal|court|litigation|contract|compliance|regulatory|policy|governance|patent|constitutional|defense|public\s+sector|government|civic)\b/i,
  veterans_military:
    /\b(veteran|veterans|military|skillbridge|sdvosb|mos|dod|service\s+member|army|navy|air\s+force|marine|coast\s+guard|guard|reserve|vetfran|clearance)\b/i,
  science_laboratory_research:
    /\b(science|scientific|physics|chemistry|biology|laboratory|lab|research|quantum|astronomy|nasa|aerospace|spacecraft|telescope|microscope|genetics|molecule|experiment)\b/i,
  energy_utilities_environment:
    /\b(energy|solar|photovoltaic|wind\s+turbine|grid|power\s+plant|utility|renewable|battery|substation|geothermal|hydro|nuclear|environmental|sustainability|water\s+treatment|climate)\b/i,
  agriculture_natural_resources:
    /\b(agriculture|agricultural|farming|farm|agronomy|crop|soil|irrigation|harvest|livestock|forestry|horticulture|greenhouse|tractor|hydroponic|veterinary)\b/i,
  manufacturing_industrial:
    /\b(manufacturing|industrial|cnc|machining|lathe|milling|robotics|automation|plc|factory|assembly|metallurgy|fabrication|quality\s+control|six\s+sigma|lean|supply\s+chain)\b/i,
  culinary_hospitality_events:
    /\b(chef|culinary|cooking|kitchen|restaurant|hospitality|baking|pastry|catering|food\s+safety|hotel|event\s+planning|barista|sommelier)\b/i,
  creative_media_arts:
    /\b(architecture|architect|design|graphic|film|cinema|photography|video\s+editing|animation|3d\s+model|blender|music\s+production|broadcast|journalism|studio\s+art|ux|ui)\b/i,
  education_academia:
    /\b(teacher|teaching|education|professor|curriculum|classroom|pedagogy|university|lecture|student|stem\s+education|academic|school)\b/i,
  real_estate_property:
    /\b(real\s+estate|property|realtor|broker|mortgage|appraisal|commercial\s+property|leasing|escrow|mls|architecture|urban\s+planning)\b/i,
  logistics_supply_chain:
    /\b(logistics|supply\s+chain|freight|warehouse|shipping|maritime|aviation|pilot|trucking|dispatch|inventory|procurement|customs)\b/i,
}

const SPECIFIC_PROFESSION_SYNONYMS: Array<{ match: RegExp; keywords: RegExp }> = [
  { match: /\b(mechanic|automotive|auto\s*tech|diesel|collision|body\s*shop|ev\s*tech)\b/i, keywords: /\b(mechanic|automotive|garage|engine|brake|diagnostic|transmission|j1939|can[\s-]?bus|diesel|ev\s*battery|vehicle|car\s*repair|under[\s-]?hood|alternator|oil\s*change|tire)\b/i },
  { match: /\b(cyber|security|soc|infosec|iam|pentest|zero[\s-]?trust|cmmc|rmf|isso|issm|isse)\b/i, keywords: /\b(cyber|cybersecurity|soc\b|zero[\s-]?trust|kerberos|active\s*directory|threat|malware|firewall|siem|vulnerability|cve|encryption|pentest|incident\s*response|oauth|credential|scada|ot\s*cyber|infosec|phishing|ransomware)\b/i },
  { match: /\b(carpenter|woodwork|joiner|framing|cabinet|timber|millwork)\b/i, keywords: /\b(carpenter|carpentry|woodwork|woodworker|joinery|timber|framing|dovetail|cabinet|lumber|saw|chisel|drywall|millwork|deck|woodworking)\b/i },
  { match: /\b(tailor|seamstress|dressmaker|apparel|fashion\s*design|alteration|bespoke|garment|textile)\b/i, keywords: /\b(tailor|tailoring|sewing|sew|stitch|garment|fabric|alteration|bespoke|suit|pattern|fashion|apparel|seamstress|dress|embroidery|textile|hemming|draping)\b/i },
  { match: /\b(electrician|lineman|electrical|switchgear|wireman)\b/i, keywords: /\b(electrician|electrical|wiring|conduit|breaker|panel|switchgear|voltage|lineman|high[\s-]?voltage|nec\b|transformer|grounding|arc[\s-]?flash|circuit)\b/i },
  { match: /\b(plumber|pipefitter|steamfitter|plumbing)\b/i, keywords: /\b(plumber|plumbing|pipe|copper|solder|brazing|valve|drain|water\s*heater|backflow|pex|sewer|fixture|pipefit)\b/i },
  { match: /\b(welder|welding|fabricator|ironworker|boiler)\b/i, keywords: /\b(welder|welding|tig\b|mig\b|stick\s*weld|6g\b|pipe\s*weld|arc\b|ironwork|steel|fabricat|ndt\b|weld)\b/i },
  { match: /\b(hvac|refrigeration|chiller|sheet\s*metal)\b/i, keywords: /\b(hvac|chiller|refrigerant|duct|airflow|heat\s*pump|compressor|furnace|thermostat|condenser|evaporator|sheet\s*metal)\b/i },
  { match: /\b(nurse|rn\b|lpn\b|cna\b|icu|critical\s*care)\b/i, keywords: /\b(nurse|nursing|icu|bedside|patient\s*care|iv\s*pump|vitals|triage|telemetry|vasopressor|sbar|med[\s-]?surg)\b/i },
  { match: /\b(doctor|physician|md\b|surgeon|anesthes|cardiol|pediatric|dentist|pharmacist)\b/i, keywords: /\b(physician|doctor|surgeon|surgery|clinical|operating\s*room|pocus|ultrasound|sepsis|diagnosis|cardiology|medical|pharmacy|pharmacist|dental|dentist|patient|ecg|ekg)\b/i },
  { match: /\b(chef|culinary|baker|pastry|hospitality|cook)\b/i, keywords: /\b(chef|culinary|kitchen|cooking|baking|pastry|knife\s*skills|recipe|sauce|plating|restaurant|hospitality|saute|grill)\b/i },
  { match: /\b(pilot|aviation|avionics|flight|aerospace|aircraft)\b/i, keywords: /\b(pilot|aviation|cockpit|aircraft|flight|ifr|turbine|aerospace|avionics|runway|nasa|spacecraft|artemis)\b/i },
  { match: /\b(software|developer|programmer|devops|cloud|kubernetes|data\s*engineer|ai\s*engineer)\b/i, keywords: /\b(software|developer|programming|coding|python|javascript|typescript|kubernetes|docker|cloud|aws|azure|devops|api|database|ebpf|architecture|machine\s*learning|ai\s*agent)\b/i },
  { match: /\b(lawyer|attorney|counsel|legal|paralegal)\b/i, keywords: /\b(law|legal|attorney|lawyer|contract|litigation|court|compliance|regulation|statute|counsel|paralegal)\b/i },
  { match: /\b(accountant|cpa|finance|financial|auditor|tax|banking)\b/i, keywords: /\b(accounting|accountant|cpa|finance|financial|audit|tax|budget|ledger|capital|investing|valuation|treasury)\b/i },
  { match: /\b(civil\s*engineer|structural|architect|construction\s*manager)\b/i, keywords: /\b(civil\s*engineer|structural|concrete|bridge|high[\s-]?rise|blueprint|architecture|building|foundation|rebar|site\s*walk|construction)\b/i },
]

/**
 * Scores how tightly a post/video matches the user's exact profession:
 *   2 = Exact profession match (title, professionId, targetProfessions, or profession-specific keywords)
 *   1 = Same broader domain / enclave (fallback only when exact matches run low)
 *   0 = Unrelated profession (excluded from Home Feed videos by default)
 */
export function getPostProfessionMatchTier(
  post: any,
  ctx: {
    professionId?: string
    professionTitle?: string
    enclaveId?: string
    mappedVideoKey?: string
  }
): 0 | 1 | 2 {
  if (!post) return 0
  const pid = String(ctx.professionId || "").toLowerCase().trim()
  const pTitle = String(ctx.professionTitle || "").toLowerCase().trim()
  const enc = String(ctx.enclaveId || "").toLowerCase().trim()
  const mappedKey = String(ctx.mappedVideoKey || "").toLowerCase().trim()

  // Tier 2: Direct exact-match or explicit profession targeting
  if (String(post.id || "").startsWith("exact_prof_vid_")) return 2
  if (pid && String(post.professionId || "").toLowerCase() === pid) return 2
  if (mappedKey && String(post.professionId || "").toLowerCase() === mappedKey) return 2
  if (
    pid &&
    Array.isArray(post.targetProfessions) &&
    post.targetProfessions.some((tp: string) => {
      const low = String(tp || "").toLowerCase()
      return low === pid || (mappedKey && low === mappedKey)
    })
  ) {
    return 2
  }

  const hay = [
    post.media?.title,
    post.media?.description,
    post.content,
    post.author?.headline,
    post.feedSubCategory,
    Array.isArray(post.hashtags) ? post.hashtags.join(" ") : "",
  ]
    .filter(Boolean)
    .join(" ")
    .toLowerCase()

  if (hay) {
    // Check sharp profession-specific synonym group (prevents Carpenter getting Tailor, Mechanic getting Cyber, etc.)
    const profSpec = `${pid.replace(/_/g, " ")} ${pTitle}`
    for (const rule of SPECIFIC_PROFESSION_SYNONYMS) {
      if (rule.match.test(profSpec) && rule.keywords.test(hay)) {
        return 2
      }
    }

    // Specific title-word match
    const titleWords = pTitle
      .replace(/^#?\d+\s+/i, "")
      .replace(/\([^)]*\)/g, " ")
      .split(/[^a-z0-9]+/)
      .filter(
        (w) =>
          w.length >= 4 &&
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
            "general",
            "service",
            "services",
            "certified",
            "licensed",
            "commercial",
            "residential",
            "industrial",
            "operations",
            "systems",
            "engineer",
          ].includes(w)
      )

    if (titleWords.some((w) => hay.includes(w))) {
      return 2
    }
  }

  // Tier 1: Same broader professional enclave (fallback only)
  const postEnc = String(post.professionEnclave || "").toLowerCase().trim()
  if (enc && postEnc && postEnc !== "all" && postEnc === enc) return 1
  if (hay && enc && ENCLAVE_DOMAIN_KEYWORDS[enc]?.test(hay)) return 1

  return 0
}

export function isPostInUserProfessionArea(
  post: any,
  ctx: {
    professionId?: string
    professionTitle?: string
    enclaveId?: string
    mappedVideoKey?: string
  }
): boolean {
  return getPostProfessionMatchTier(post, ctx) > 0
}

/**
 * Deterministically interleaves a user's own profession-area posts with other-area discovery posts
 * at the exact target ratio (default 75% user's profession area / 25% other areas).
 * At 75%, emits 3 user-profession-area items -> 1 other-area item -> 3 -> 1...
 */
export function applyProfessionRatioMix<T>(
  myAreaItems: T[],
  otherAreaItems: T[],
  ratioPercent = 75
): T[] {
  const clamped = Math.max(50, Math.min(100, Math.round(ratioPercent)))
  if (myAreaItems.length === 0) return otherAreaItems
  if (otherAreaItems.length === 0) return myAreaItems
  if (clamped >= 100) return [...myAreaItems]

  const out: T[] = []
  let myIdx = 0
  let otherIdx = 0

  while (myIdx < myAreaItems.length || otherIdx < otherAreaItems.length) {
    if (myIdx >= myAreaItems.length) {
      out.push(otherAreaItems[otherIdx++])
      continue
    }
    if (otherIdx >= otherAreaItems.length) {
      out.push(myAreaItems[myIdx++])
      continue
    }
    // Exact zero-drift ratio invariant:
    // At 75%, emits: My #1, My #2, My #3, Other #1, My #4, My #5, My #6, Other #2 (exact 75% / 25%)
    if (myIdx * 100 < (out.length + 1) * clamped) {
      out.push(myAreaItems[myIdx++])
    } else {
      out.push(otherAreaItems[otherIdx++])
    }
  }

  return out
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
