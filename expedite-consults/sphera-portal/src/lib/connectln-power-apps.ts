export type PowerAppCategory =
  | "All"
  | "ConnectLn 360 Studio & Document Cloud"
  | "ConnectLn 360 Universe (Clinic & Social)"
  | "Cybersecurity, Threat Defense & Ops"
  | "Enterprise Growth, B2B LeadGen & Talent"
  | "Quantitative Markets, Data Vault & AI"
  | "Home Services, Skilled Trades & Auto"
  | "Event Venues, Campus & Lifestyle"

export type PowerAppStudioTabId =
  | "pdfstudio"
  | "docs"
  | "sheets"
  | "slides"
  | "sign"
  | "invoice"
  | "boards"
  | "forms"
  | "servicedesk"
  | "noctissocial"
  | "noctisclinic"

export type PowerAppIconKey =
  | "pdfstudio"
  | "docs"
  | "sheets"
  | "slides"
  | "sign"
  | "invoice"
  | "boards"
  | "forms"
  | "fetch"
  | "services"
  | "studio"
  | "shield"
  | "leadgen"
  | "mobility"
  | "venues"
  | "talent"
  | "cards"
  | "fitness"
  | "markets"
  | "openindex"
  | "motors"
  | "pulse"
  | "social"
  | "devhub"

export interface PowerAppFolderMeta {
  id: string
  category: Exclude<PowerAppCategory, "All">
  title: string
  shortTitle: string
  subtitle: string
  emoji: string
  accentBadgeClass: string
  folderBorderClass: string
  folderHeaderBgClass: string
}

export interface ConnectLnPowerApp {
  id: string
  name: string
  tagline: string
  category: Exclude<PowerAppCategory, "All">
  folderId: string
  kind: "studio" | "external"
  studioTab?: PowerAppStudioTabId
  liveUrl?: string
  localPort?: number
  iconKey: PowerAppIconKey
  emoji: string
  tintClass: string
  solidBgClass: string
  keywords: string[]
}

export const POWER_APP_CATEGORIES: PowerAppCategory[] = [
  "All",
  "ConnectLn 360 Studio & Document Cloud",
  "ConnectLn 360 Universe (Clinic & Social)",
  "Cybersecurity, Threat Defense & Ops",
  "Enterprise Growth, B2B LeadGen & Talent",
  "Quantitative Markets, Data Vault & AI",
  "Home Services, Skilled Trades & Auto",
  "Event Venues, Campus & Lifestyle",
]

export const POWER_APP_FOLDERS: PowerAppFolderMeta[] = [
  {
    id: "folder_studio_document_cloud",
    category: "ConnectLn 360 Studio & Document Cloud",
    title: "ConnectLn 360 Studio & Document Cloud",
    shortTitle: "360 Studio & Docs",
    subtitle:
      "First-party PDF Studio & Adobe-grade E-Sign, ConnectLn Docs, Formula Sheets, Presentation Slides, Invoicing, Kanban Boards & Intake Forms.",
    emoji: "📁",
    accentBadgeClass: "bg-blue-100 text-[#0B5CAD] border-blue-200",
    folderBorderClass: "border-[#0B5CAD]/30 hover:border-[#0B5CAD]",
    folderHeaderBgClass: "from-blue-50/90 via-indigo-50/50 to-white dark:from-blue-950/40 dark:to-zinc-900",
  },
  {
    id: "folder_360_universe_social_clinic",
    category: "ConnectLn 360 Universe (Clinic & Social)",
    title: "ConnectLn 360 Universe — Noctis Clinic & Noctis Social",
    shortTitle: "360 Clinic & Social",
    subtitle:
      "Noctis Clinic (Watch a Spark, pass a drill & earn verified skill stamps), Noctis Social (Create, learn & connect in 60s), and ConnectLn Editorial Social.",
    emoji: "🌐",
    accentBadgeClass: "bg-fuchsia-100 text-fuchsia-800 border-fuchsia-200",
    folderBorderClass: "border-fuchsia-500/30 hover:border-fuchsia-600",
    folderHeaderBgClass: "from-fuchsia-50/90 via-cyan-50/50 to-white dark:from-fuchsia-950/40 dark:to-zinc-900",
  },
  {
    id: "folder_cybersecurity_ops",
    category: "Cybersecurity, Threat Defense & Ops",
    title: "Cybersecurity, Threat Defense & Ops Telemetry",
    shortTitle: "Cybersecurity & Ops",
    subtitle:
      "Expedite Strike (ÆGIS · SOC), 17 Ransomware Recovery Platform, 15 Threat Modeling Platform, VeritasLens Forensics, ConnectLn Shield Managed SOC/VAPT, OpsPulse & DevHub.",
    emoji: "🛡️",
    accentBadgeClass: "bg-cyan-100 text-cyan-900 border-cyan-200",
    folderBorderClass: "border-cyan-500/30 hover:border-cyan-600",
    folderHeaderBgClass: "from-cyan-50/90 via-slate-50/50 to-white dark:from-cyan-950/40 dark:to-zinc-900",
  },
  {
    id: "folder_enterprise_growth_talent",
    category: "Enterprise Growth, B2B LeadGen & Talent",
    title: "Enterprise Growth, B2B LeadGen & Global Talent",
    shortTitle: "Growth, CRM & Talent",
    subtitle:
      "Custom software & AI engineering (Build Studio), B2B lead discovery & outreach CRM (LeadGen AI), executive recruiting (Talent) & global visas (Mobility).",
    emoji: "🚀",
    accentBadgeClass: "bg-indigo-100 text-indigo-800 border-indigo-200",
    folderBorderClass: "border-indigo-500/30 hover:border-indigo-600",
    folderHeaderBgClass: "from-indigo-50/90 via-violet-50/50 to-white dark:from-indigo-950/40 dark:to-zinc-900",
  },
  {
    id: "folder_markets_data_ai",
    category: "Quantitative Markets, Data Vault & AI",
    title: "Quantitative Markets & Cloud Data Vault",
    shortTitle: "Markets & Data Vault",
    subtitle:
      "World markets quantitative terminal (Markets AI), multi-segment file accelerator (Fetch) & curated open dataset archive (OpenIndex).",
    emoji: "📈",
    accentBadgeClass: "bg-emerald-100 text-emerald-800 border-emerald-200",
    folderBorderClass: "border-emerald-500/30 hover:border-emerald-600",
    folderHeaderBgClass: "from-emerald-50/90 via-teal-50/50 to-white dark:from-emerald-950/40 dark:to-zinc-900",
  },
  {
    id: "folder_home_auto_services",
    category: "Home Services, Skilled Trades & Auto",
    title: "Home Services, Skilled Trades & Auto Marketplace",
    shortTitle: "Home Pros & Auto",
    subtitle:
      "Book background-checked local pros (ConnectLn Services & SkillHands.us) and shop algorithmically priced vehicles (ConnectLn Motors).",
    emoji: "🛠️",
    accentBadgeClass: "bg-amber-100 text-amber-900 border-amber-200",
    folderBorderClass: "border-amber-500/30 hover:border-amber-600",
    folderHeaderBgClass: "from-amber-50/90 via-orange-50/50 to-white dark:from-amber-950/40 dark:to-zinc-900",
  },
  {
    id: "folder_venues_campus_lifestyle",
    category: "Event Venues, Campus & Lifestyle",
    title: "Event Venues, Campus Community, Fitness & Invitations",
    shortTitle: "Venues, Campus & Life",
    subtitle:
      "US ballrooms & event booking (Venues), university courses & housing (CampusSync), performance coaching (FitCoach) & fine letterpress invitations (Keepsake).",
    emoji: "🏛️",
    accentBadgeClass: "bg-rose-100 text-rose-800 border-rose-200",
    folderBorderClass: "border-rose-500/30 hover:border-rose-600",
    folderHeaderBgClass: "from-rose-50/90 via-pink-50/50 to-white dark:from-rose-950/40 dark:to-zinc-900",
  },
]

export const PINNED_POWER_APPS_STORAGE_KEY = "connectln_pinned_power_apps_v1"
export const DEFAULT_PINNED_POWER_APP_IDS = [
  "expedite-strike",
  "pdfstudio",
  "docs",
  "sheets",
  "slides",
  "noctisclinic",
  "noctissocial",
]

export const CONNECTLN_POWER_APPS: ConnectLnPowerApp[] = [
  // ============================================================================
  // FOLDER 1: CONNECTLN 360 STUDIO & DOCUMENT CLOUD (8 First-Party Studio Apps)
  // ============================================================================
  {
    id: "pdfstudio",
    name: "PDF Studio & E-Sign",
    tagline:
      "Edit PDFs, convert to ConnectLn Docs/Sheets/Slides, run Adobe-style e-signature workflows & download binary PDF certificates.",
    category: "ConnectLn 360 Studio & Document Cloud",
    folderId: "folder_studio_document_cloud",
    kind: "studio",
    studioTab: "pdfstudio",
    iconKey: "pdfstudio",
    emoji: "📕",
    tintClass: "bg-rose-50 text-rose-700 border-rose-200/70",
    solidBgClass: "bg-rose-600",
    keywords: ["pdf", "pdf studio", "esign", "adobe", "certificate", "convert", "document cloud"],
  },
  {
    id: "docs",
    name: "ConnectLn Docs",
    tagline:
      "First-party rich document processor with Noctis AI writing, citations, mail merge & .docx/.html/.md export.",
    category: "ConnectLn 360 Studio & Document Cloud",
    folderId: "folder_studio_document_cloud",
    kind: "studio",
    studioTab: "docs",
    iconKey: "docs",
    emoji: "📄",
    tintClass: "bg-blue-50 text-[#0B5CAD] border-blue-200/70",
    solidBgClass: "bg-[#0B5CAD]",
    keywords: ["docs", "document", "word", "writer", "editor", "studio", "proposal"],
  },
  {
    id: "sheets",
    name: "ConnectLn Sheets",
    tagline:
      "First-party formula spreadsheet studio with financial functions, pivot tables, charts & .xlsx/.csv export.",
    category: "ConnectLn 360 Studio & Document Cloud",
    folderId: "folder_studio_document_cloud",
    kind: "studio",
    studioTab: "sheets",
    iconKey: "sheets",
    emoji: "📊",
    tintClass: "bg-emerald-50 text-[#107C41] border-emerald-200/70",
    solidBgClass: "bg-[#107C41]",
    keywords: ["sheets", "spreadsheet", "excel", "formulas", "workbook", "ledger", "table"],
  },
  {
    id: "slides",
    name: "ConnectLn Slides",
    tagline:
      "First-party executive presentation deck builder with sovereign themes, speaker notes & .pptx export.",
    category: "ConnectLn 360 Studio & Document Cloud",
    folderId: "folder_studio_document_cloud",
    kind: "studio",
    studioTab: "slides",
    iconKey: "slides",
    emoji: "📽️",
    tintClass: "bg-orange-50 text-[#C84B28] border-orange-200/70",
    solidBgClass: "bg-[#C84B28]",
    keywords: ["slides", "presentation", "deck", "powerpoint", "pitch", "keynote"],
  },
  {
    id: "sign",
    name: "ConnectLn Sign",
    tagline: "Verified electronic signature envelopes, sequential routing & SHA-256 tamper-evident audit certificates.",
    category: "ConnectLn 360 Studio & Document Cloud",
    folderId: "folder_studio_document_cloud",
    kind: "studio",
    studioTab: "sign",
    iconKey: "sign",
    emoji: "✍️",
    tintClass: "bg-indigo-50 text-indigo-700 border-indigo-200/70",
    solidBgClass: "bg-[#4338CA]",
    keywords: ["sign", "esign", "signature", "contract", "agreement", "audit"],
  },
  {
    id: "invoice",
    name: "ConnectLn Invoice",
    tagline: "Client invoicing, 35%/30%/35% milestone quotes, and real-time billing ledger.",
    category: "ConnectLn 360 Studio & Document Cloud",
    folderId: "folder_studio_document_cloud",
    kind: "studio",
    studioTab: "invoice",
    iconKey: "invoice",
    emoji: "🧾",
    tintClass: "bg-teal-50 text-teal-700 border-teal-200/70",
    solidBgClass: "bg-[#0F766E]",
    keywords: ["invoice", "billing", "quote", "estimate", "ledger", "payment"],
  },
  {
    id: "boards",
    name: "ConnectLn Boards",
    tagline: "Kanban workflows, sprint planning, and project milestone tracking.",
    category: "ConnectLn 360 Studio & Document Cloud",
    folderId: "folder_studio_document_cloud",
    kind: "studio",
    studioTab: "boards",
    iconKey: "boards",
    emoji: "📋",
    tintClass: "bg-amber-50 text-amber-700 border-amber-200/70",
    solidBgClass: "bg-[#B45309]",
    keywords: ["boards", "kanban", "tasks", "projects", "sprint", "planner"],
  },
  {
    id: "forms",
    name: "ConnectLn Forms",
    tagline: "Structured client intake forms, field inspections, and compliance surveys.",
    category: "ConnectLn 360 Studio & Document Cloud",
    folderId: "folder_studio_document_cloud",
    kind: "studio",
    studioTab: "forms",
    iconKey: "forms",
    emoji: "📝",
    tintClass: "bg-purple-50 text-purple-700 border-purple-200/70",
    solidBgClass: "bg-[#9333EA]",
    keywords: ["forms", "intake", "survey", "checklist", "questionnaire"],
  },
  {
    id: "servicedesk",
    name: "ConnectLn Service Desk",
    tagline: "Enterprise Service Management (ITSM): Incidents, Service Requests, Changes & SLAs.",
    category: "ConnectLn 360 Studio & Document Cloud",
    folderId: "folder_studio_document_cloud",
    kind: "studio",
    studioTab: "servicedesk",
    iconKey: "services",
    emoji: "🛟",
    tintClass: "bg-teal-50 text-teal-700 border-teal-200/70",
    solidBgClass: "bg-teal-600",
    keywords: ["servicenow", "service desk", "itsm", "incident", "ticket", "sla", "change management", "service management"],
  },

  // ============================================================================
  // FOLDER 2: CONNECTLN 360 UNIVERSE — NOCTIS CLINIC & NOCTIS SOCIAL (3 Apps)
  // ============================================================================
  {
    id: "noctisclinic",
    name: "Noctis Clinic",
    tagline:
      "Watch a Spark, pass a drill, and earn verified clinical & skill stamps (https://www.dstrike.app/noctis).",
    category: "ConnectLn 360 Universe (Clinic & Social)",
    folderId: "folder_360_universe_social_clinic",
    kind: "studio",
    studioTab: "noctisclinic",
    liveUrl: "https://www.dstrike.app/noctis",
    iconKey: "pulse",
    emoji: "⚡",
    tintClass: "bg-cyan-50 text-cyan-700 border-cyan-200/70",
    solidBgClass: "bg-cyan-600",
    keywords: ["clinic", "noctis clinic", "spark", "drill", "stamps", "360", "dstrike"],
  },
  {
    id: "noctissocial",
    name: "Noctis Social",
    tagline:
      "Create, learn, and connect in 60 seconds across the Noctis 360 Universe (https://noctis.social).",
    category: "ConnectLn 360 Universe (Clinic & Social)",
    folderId: "folder_360_universe_social_clinic",
    kind: "studio",
    studioTab: "noctissocial",
    liveUrl: "https://noctis.social",
    iconKey: "social",
    emoji: "🎬",
    tintClass: "bg-fuchsia-50 text-fuchsia-700 border-fuchsia-200/70",
    solidBgClass: "bg-fuchsia-600",
    keywords: ["social", "noctis social", "360", "video", "create", "connect", "60s"],
  },
  {
    id: "social",
    name: "ConnectLn Editorial Social",
    tagline: "Editorial social community for builders, designers & innovators.",
    category: "ConnectLn 360 Universe (Clinic & Social)",
    folderId: "folder_360_universe_social_clinic",
    kind: "external",
    liveUrl: "https://connectln-social.vercel.app",
    localPort: 3021,
    iconKey: "social",
    emoji: "🌐",
    tintClass: "bg-purple-50 text-purple-700 border-purple-200/70",
    solidBgClass: "bg-purple-600",
    keywords: ["social", "community", "editorial", "builders", "designers"],
  },

  // ============================================================================
  // FOLDER 3: CYBERSECURITY, THREAT DEFENSE & OPS TELEMETRY (7 Apps)
  // ============================================================================
  {
    id: "expedite-strike",
    name: "Expedite Strike (ÆGIS · SOC)",
    tagline:
      "Standalone ÆGIS · SOC autonomous penetration testing console, live exploit sandbox & red-team command terminal.",
    category: "Cybersecurity, Threat Defense & Ops",
    folderId: "folder_cybersecurity_ops",
    kind: "external",
    liveUrl: "https://expedite-strike.vercel.app/app/?standalone=1",
    iconKey: "shield",
    emoji: "⚡",
    tintClass: "bg-amber-50 text-amber-900 border-amber-200/80",
    solidBgClass: "bg-amber-700",
    keywords: [
      "expedite strike",
      "aegis",
      "soc",
      "pentest",
      "penetration testing",
      "red team",
      "standalone",
      "cybersecurity",
      "exploit",
    ],
  },
  {
    id: "ransomware-recovery",
    name: "17 Ransomware Recovery",
    tagline:
      "Automated ransomware blast-radius containment, immutable snapshot validation & clean-room restoration.",
    category: "Cybersecurity, Threat Defense & Ops",
    folderId: "folder_cybersecurity_ops",
    kind: "external",
    liveUrl: "https://17-ransomware-recovery-platform.vercel.app",
    iconKey: "shield",
    emoji: "🔐",
    tintClass: "bg-rose-50 text-rose-800 border-rose-200/70",
    solidBgClass: "bg-rose-700",
    keywords: ["ransomware", "recovery", "incident response", "clean room", "backup", "17"],
  },
  {
    id: "threat-modeling",
    name: "15 Threat Modeling",
    tagline:
      "Automated STRIDE, MITRE ATT&CK & zero-trust architecture threat modeling with remediation roadmaps.",
    category: "Cybersecurity, Threat Defense & Ops",
    folderId: "folder_cybersecurity_ops",
    kind: "external",
    liveUrl: "https://15-threat-modeling-platform.vercel.app",
    iconKey: "shield",
    emoji: "🧭",
    tintClass: "bg-indigo-50 text-indigo-800 border-indigo-200/70",
    solidBgClass: "bg-indigo-700",
    keywords: ["threat modeling", "stride", "mitre", "attack", "zero trust", "15"],
  },
  {
    id: "veritaslens",
    name: "VeritasLens Forensics",
    tagline:
      "AI media authenticity, deepfake detection, cryptographic provenance & compliance risk auditing.",
    category: "Cybersecurity, Threat Defense & Ops",
    folderId: "folder_cybersecurity_ops",
    kind: "external",
    liveUrl: "https://expedite-consults.vercel.app/veritaslens",
    iconKey: "pulse",
    emoji: "🔍",
    tintClass: "bg-teal-50 text-teal-800 border-teal-200/70",
    solidBgClass: "bg-teal-700",
    keywords: ["veritaslens", "forensics", "deepfake", "provenance", "verification", "trust"],
  },
  {
    id: "shield",
    name: "ConnectLn Shield",
    tagline: "24/7 managed cybersecurity, VAPT, SOC 2/HIPAA audits & incident response.",
    category: "Cybersecurity, Threat Defense & Ops",
    folderId: "folder_cybersecurity_ops",
    kind: "external",
    liveUrl: "https://connectln-shield.vercel.app",
    localPort: 3024,
    iconKey: "shield",
    emoji: "🛡️",
    tintClass: "bg-cyan-50 text-cyan-800 border-cyan-200/70",
    solidBgClass: "bg-cyan-700",
    keywords: ["shield", "cybersecurity", "vapt", "pentest", "soc2", "hipaa", "security"],
  },
  {
    id: "opspulse",
    name: "OpsPulse",
    tagline: "Real-time uptime, SSL telemetry, Lighthouse & domain monitoring.",
    category: "Cybersecurity, Threat Defense & Ops",
    folderId: "folder_cybersecurity_ops",
    kind: "external",
    liveUrl: "https://connectln-pulse.vercel.app",
    localPort: 3020,
    iconKey: "pulse",
    emoji: "📡",
    tintClass: "bg-teal-50 text-teal-800 border-teal-200/70",
    solidBgClass: "bg-teal-700",
    keywords: ["opspulse", "uptime", "ssl", "monitoring", "telemetry", "domains"],
  },
  {
    id: "devhub",
    name: "DevHub",
    tagline: "Internal engineering control plane, flags, APIs & release ops.",
    category: "Cybersecurity, Threat Defense & Ops",
    folderId: "folder_cybersecurity_ops",
    kind: "external",
    liveUrl: "https://connectln-devhub.vercel.app",
    iconKey: "devhub",
    emoji: "⚙️",
    tintClass: "bg-zinc-100 text-zinc-800 border-zinc-200",
    solidBgClass: "bg-zinc-800",
    keywords: ["devhub", "developer", "engineering", "idp", "apis", "control plane"],
  },

  // ============================================================================
  // FOLDER 4: ENTERPRISE GROWTH, B2B LEADGEN & GLOBAL TALENT (4 Apps)
  // ============================================================================
  {
    id: "build-studio",
    name: "Build Studio",
    tagline: "Custom software development, mobile apps, AI & digital campaigns.",
    category: "Enterprise Growth, B2B LeadGen & Talent",
    folderId: "folder_enterprise_growth_talent",
    kind: "external",
    liveUrl: "https://connectln-studio.vercel.app",
    localPort: 3023,
    iconKey: "studio",
    emoji: "🚀",
    tintClass: "bg-sky-50 text-sky-700 border-sky-200/70",
    solidBgClass: "bg-sky-600",
    keywords: ["build studio", "software", "agency", "digital solutions", "ai", "marketing"],
  },
  {
    id: "leadgen",
    name: "LeadGen AI",
    tagline: "Discover local B2B leads, run domain audits & launch outreach CRM.",
    category: "Enterprise Growth, B2B LeadGen & Talent",
    folderId: "folder_enterprise_growth_talent",
    kind: "external",
    liveUrl: "https://connectln-leads.vercel.app",
    localPort: 3025,
    iconKey: "leadgen",
    emoji: "🎯",
    tintClass: "bg-indigo-50 text-indigo-700 border-indigo-200/70",
    solidBgClass: "bg-indigo-600",
    keywords: ["leadgen", "leads", "crm", "prospecting", "outreach", "domain audit"],
  },
  {
    id: "talent",
    name: "ConnectLn Talent",
    tagline: "Tech staffing, retained executive search & global HR compliance.",
    category: "Enterprise Growth, B2B LeadGen & Talent",
    folderId: "folder_enterprise_growth_talent",
    kind: "external",
    liveUrl: "https://connectln-talent.vercel.app",
    localPort: 3013,
    iconKey: "talent",
    emoji: "🤝",
    tintClass: "bg-violet-50 text-violet-700 border-violet-200/70",
    solidBgClass: "bg-violet-700",
    keywords: ["talent", "staffing", "recruiting", "executive search", "hr compliance"],
  },
  {
    id: "mobility",
    name: "ConnectLn Mobility",
    tagline: "Certified global talent relocation, work visas & immigration advisory.",
    category: "Enterprise Growth, B2B LeadGen & Talent",
    folderId: "folder_enterprise_growth_talent",
    kind: "external",
    liveUrl: "https://connectln-mobility.vercel.app",
    localPort: 3011,
    iconKey: "mobility",
    emoji: "✈️",
    tintClass: "bg-sky-50 text-sky-800 border-sky-200/70",
    solidBgClass: "bg-sky-700",
    keywords: ["mobility", "immigration", "visa", "relocation", "global talent"],
  },

  // ============================================================================
  // FOLDER 5: QUANTITATIVE MARKETS & DATA VAULT (3 Apps)
  // ============================================================================
  {
    id: "markets-ai",
    name: "Markets AI",
    tagline: "World markets quantitative terminal, FX, crypto & AI forecasting.",
    category: "Quantitative Markets, Data Vault & AI",
    folderId: "folder_markets_data_ai",
    kind: "external",
    liveUrl: "https://connectln-markets.vercel.app/dashboard",
    localPort: 3016,
    iconKey: "markets",
    emoji: "📈",
    tintClass: "bg-emerald-50 text-emerald-800 border-emerald-200/70",
    solidBgClass: "bg-emerald-700",
    keywords: ["markets", "stocks", "trading", "quant", "crypto", "fx", "terminal"],
  },
  {
    id: "fetch",
    name: "ConnectLn Fetch",
    tagline: "Multi-segment download accelerator with pause/resume & Cloud Vault.",
    category: "Quantitative Markets, Data Vault & AI",
    folderId: "folder_markets_data_ai",
    kind: "external",
    liveUrl: "https://connectln-fetch.vercel.app",
    localPort: 3018,
    iconKey: "fetch",
    emoji: "⬇️",
    tintClass: "bg-orange-50 text-orange-700 border-orange-200/70",
    solidBgClass: "bg-orange-600",
    keywords: ["fetch", "download", "manager", "vault", "transfer", "segment"],
  },
  {
    id: "openindex",
    name: "OpenIndex",
    tagline: "Search curated open datasets & copy verified magnet links.",
    category: "Quantitative Markets, Data Vault & AI",
    folderId: "folder_markets_data_ai",
    kind: "external",
    liveUrl: "https://connectln-index.vercel.app",
    localPort: 3017,
    iconKey: "openindex",
    emoji: "🧲",
    tintClass: "bg-slate-100 text-slate-800 border-slate-200",
    solidBgClass: "bg-slate-800",
    keywords: ["openindex", "datasets", "open source", "magnet", "archive"],
  },

  // ============================================================================
  // FOLDER 6: HOME SERVICES, SKILLED TRADES & AUTO MARKETPLACE (3 Apps)
  // ============================================================================
  {
    id: "services",
    name: "ConnectLn Services",
    tagline: "Book background-checked local home & business pros in minutes.",
    category: "Home Services, Skilled Trades & Auto",
    folderId: "folder_home_auto_services",
    kind: "external",
    liveUrl: "https://connectln-services.vercel.app",
    localPort: 3022,
    iconKey: "services",
    emoji: "🛠️",
    tintClass: "bg-blue-50 text-blue-700 border-blue-200/70",
    solidBgClass: "bg-blue-600",
    keywords: ["services", "local pros", "home maintenance", "hvac", "booking", "repair"],
  },
  {
    id: "skillhands",
    name: "SkillHands.us",
    tagline: "Trusted local home services — instant booking with no account required.",
    category: "Home Services, Skilled Trades & Auto",
    folderId: "folder_home_auto_services",
    kind: "external",
    liveUrl: "https://skillhands-client.vercel.app/",
    iconKey: "services",
    emoji: "🔨",
    tintClass: "bg-emerald-50 text-emerald-700 border-emerald-200/70",
    solidBgClass: "bg-emerald-600",
    keywords: ["skillhands", "home services", "no account", "local pros", "handyman", "plumber", "electrician"],
  },
  {
    id: "motors",
    name: "ConnectLn Motors",
    tagline: "Smart auto marketplace with algorithmic fair pricing & deals.",
    category: "Home Services, Skilled Trades & Auto",
    folderId: "folder_home_auto_services",
    kind: "external",
    liveUrl: "https://connectln-motors.vercel.app",
    localPort: 3019,
    iconKey: "motors",
    emoji: "🚗",
    tintClass: "bg-blue-50 text-blue-800 border-blue-200/70",
    solidBgClass: "bg-blue-700",
    keywords: ["motors", "cars", "vehicles", "auto", "valuation", "deals"],
  },

  // ============================================================================
  // FOLDER 7: EVENT VENUES, CAMPUS & LIFESTYLE (4 Apps)
  // ============================================================================
  {
    id: "venues",
    name: "ConnectLn Venues",
    tagline: "Search iconic US ballrooms by ZIP code & lock celebration dates.",
    category: "Event Venues, Campus & Lifestyle",
    folderId: "folder_venues_campus_lifestyle",
    kind: "external",
    liveUrl: "https://connectln-venues.vercel.app",
    localPort: 3012,
    iconKey: "venues",
    emoji: "🏛️",
    tintClass: "bg-amber-50 text-amber-800 border-amber-200/70",
    solidBgClass: "bg-amber-700",
    keywords: ["venues", "ballrooms", "wedding", "events", "zip", "resort"],
  },
  {
    id: "campussync",
    name: "CampusSync",
    tagline: "College community hub for courses, shuttles, dining, clubs & campus housing.",
    category: "Event Venues, Campus & Lifestyle",
    folderId: "folder_venues_campus_lifestyle",
    kind: "external",
    liveUrl: "https://expedite-consults.vercel.app/campus",
    iconKey: "venues",
    emoji: "🎓",
    tintClass: "bg-amber-50 text-amber-800 border-amber-200/70",
    solidBgClass: "bg-amber-600",
    keywords: ["campussync", "campus", "college", "university", "courses", "shuttles", "dining", "housing"],
  },
  {
    id: "fitcoach",
    name: "FitCoach",
    tagline: "Science-based fitness coaching, nutrition plans & performance tracking.",
    category: "Event Venues, Campus & Lifestyle",
    folderId: "folder_venues_campus_lifestyle",
    kind: "external",
    liveUrl: "https://connectln-fitness.vercel.app",
    localPort: 3015,
    iconKey: "fitness",
    emoji: "💪",
    tintClass: "bg-emerald-50 text-emerald-700 border-emerald-200/70",
    solidBgClass: "bg-emerald-600",
    keywords: ["fitcoach", "fitness", "nutrition", "workout", "coach", "health"],
  },
  {
    id: "keepsake",
    name: "Keepsake",
    tagline: "Fine letterpress cards and animated holiday & event invitations.",
    category: "Event Venues, Campus & Lifestyle",
    folderId: "folder_venues_campus_lifestyle",
    kind: "external",
    liveUrl: "https://connectln-cards.vercel.app",
    localPort: 3014,
    iconKey: "cards",
    emoji: "💌",
    tintClass: "bg-rose-50 text-rose-700 border-rose-200/70",
    solidBgClass: "bg-rose-600",
    keywords: ["keepsake", "cards", "invitations", "letterpress", "greeting"],
  },
]

export function loadPinnedPowerAppIds(): string[] {
  if (typeof window === "undefined") return DEFAULT_PINNED_POWER_APP_IDS
  try {
    const raw = window.localStorage.getItem(PINNED_POWER_APPS_STORAGE_KEY)
    if (!raw) return DEFAULT_PINNED_POWER_APP_IDS
    const parsed = JSON.parse(raw)
    if (!Array.isArray(parsed)) return DEFAULT_PINNED_POWER_APP_IDS
    const validIds = new Set(CONNECTLN_POWER_APPS.map((a) => a.id))
    const filtered = parsed.filter((id): id is string => typeof id === "string" && validIds.has(id))
    return filtered.length > 0 ? filtered : DEFAULT_PINNED_POWER_APP_IDS
  } catch {
    return DEFAULT_PINNED_POWER_APP_IDS
  }
}

export function savePinnedPowerAppIds(ids: string[]): void {
  if (typeof window === "undefined") return
  try {
    window.localStorage.setItem(PINNED_POWER_APPS_STORAGE_KEY, JSON.stringify(ids))
    window.dispatchEvent(new Event("connectln_pinned_power_apps_change"))
  } catch {}
}
