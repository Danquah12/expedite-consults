/**
 * ConnectLn InVideo-Style Commercial Factory Data & Script Engine
 * Mimics the editorial pacing, serial-plate branding, salary/credential hooks,
 * and technical takeaways of ConnectLn's curated YouTube video library to generate
 * broadcast-grade, multi-scene commercials backed by real Kling 4.0 B-roll.
 */

export type CommercialAspectRatio = "16:9" | "9:16" | "1:1"
export type CommercialThemeId = "midnight_broadcast" | "executive_gold" | "clinical_trust" | "industrial_forge"
export type CommercialMusicStyle = "upbeat_corporate" | "epic_documentary" | "modern_tech_pulse" | "warm_acoustic"
export type CommercialVoiceProfile = "male_authority" | "female_editorial" | "dual_broadcast"

export interface KlingBRollAsset {
  id: string
  label: string
  profession: string
  enclave: string
  videoUrl: string
  posterUrl: string
  badge: string
}

export interface CommercialScene {
  id: string
  order: number
  beatLabel: string // e.g., "01 HOOK", "02 THE GAP", "03 CRAFT IN ACTION", "04 PROOF & STANDARDS", "05 CTA"
  headline: string
  narration: string
  lowerThirdTitle: string
  lowerThirdSubtitle: string
  statPill: string
  brollId: string
  durationSec: number
}

export interface CommercialProject {
  id: string
  serialPlate: string
  title: string
  sourceYouTubeId?: string
  sourceYouTubeTitle?: string
  targetProfession: string
  salaryOrValueHook: string
  ctaHeadline: string
  ctaUrl: string
  aspectRatio: CommercialAspectRatio
  theme: CommercialThemeId
  musicStyle: CommercialMusicStyle
  voiceProfile: CommercialVoiceProfile
  scenes: CommercialScene[]
  createdAtIso: string
}

export interface PrebuiltInVideoCommercial {
  id: string
  serialPlate: string
  badge: string
  title: string
  subtitle: string
  durationLabel: string
  videoUrl: string
  posterUrl: string
  mimickedYouTubeRef: string
  professionsFeatured: string[]
  commercialBreakdown: string[]
}

export interface YouTubeMimicPreset {
  id: string
  youtubeId: string
  serialPlate: string
  youtubeTitle: string
  profession: string
  enclave: string
  salaryOrValueHook: string
  theme: CommercialThemeId
  musicStyle: CommercialMusicStyle
  defaultBRollIds: string[]
  standardsProof: string
  ctaHeadline: string
}

export const KLING_BROLL_LIBRARY: KlingBRollAsset[] = [
  {
    id: "doctor_rounds",
    label: "Attending Physician · Hospital Rounds",
    profession: "Doctors & Physicians",
    enclave: "Healthcare & Medicine",
    videoUrl: "/videos/connectln-professions/doctor-rounds-kling-broll.mp4",
    posterUrl: "/videos/connectln-professions/doctor-rounds-kling-poster.jpg",
    badge: "MD · CLINICAL ROUNDS",
  },
  {
    id: "nurse_icu",
    label: "Registered Nurse · ICU Telemetry",
    profession: "Registered Nurses",
    enclave: "Healthcare & Medicine",
    videoUrl: "/videos/connectln-professions/nurse-icu-kling-broll.mp4",
    posterUrl: "/videos/connectln-professions/nurse-icu-kling-poster.jpg",
    badge: "RN · CCRN CRITICAL CARE",
  },
  {
    id: "surgeon_or",
    label: "Lead Surgeon · Operating Room",
    profession: "Surgeons",
    enclave: "Healthcare & Medicine",
    videoUrl: "/videos/connectln-professions/surgeon-or-kling-broll.mp4",
    posterUrl: "/videos/connectln-professions/surgeon-or-kling-poster.jpg",
    badge: "FACS · SURGICAL PRECISION",
  },
  {
    id: "carpenter_timber",
    label: "Master Carpenter · Heavy Timber",
    profession: "Master Carpenters",
    enclave: "Trades & Construction",
    videoUrl: "/videos/connectln-professions/carpenter-timber-kling-broll.mp4",
    posterUrl: "/videos/connectln-professions/carpenter-timber-kling-poster.jpg",
    badge: "TIMBER JOINERY · CRAFT",
  },
  {
    id: "electrician_switchgear",
    label: "Master Electrician · 480V Switchgear",
    profession: "Master Electricians",
    enclave: "Trades & Construction",
    videoUrl: "/videos/connectln-professions/electrician-switchgear-kling-broll.mp4",
    posterUrl: "/videos/connectln-professions/electrician-switchgear-kling-poster.jpg",
    badge: "NEC · NFPA 70E SWITCHGEAR",
  },
  {
    id: "welder_tig",
    label: "Structural Welder · 6G TIG Fabrication",
    profession: "Structural Welders",
    enclave: "Trades & Construction",
    videoUrl: "/videos/connectln-professions/welder-tig-kling-broll.mp4",
    posterUrl: "/videos/connectln-professions/welder-tig-kling-poster.jpg",
    badge: "AWS D1.1 · GTAW WELDING",
  },
  {
    id: "plumber_copper",
    label: "Master Plumber · Copper & Mechanical",
    profession: "Master Plumbers",
    enclave: "Trades & Construction",
    videoUrl: "/videos/connectln-professions/plumber-copper-kling-broll.mp4",
    posterUrl: "/videos/connectln-professions/plumber-copper-kling-poster.jpg",
    badge: "IPC · HYDRONIC BOILERS",
  },
  {
    id: "mechanic_ev",
    label: "Auto & EV Master Tech · HV Diagnostics",
    profession: "Auto & EV Mechanics",
    enclave: "Automotive & Fleet",
    videoUrl: "/videos/connectln-professions/mechanic-ev-kling-broll.mp4",
    posterUrl: "/videos/connectln-professions/mechanic-ev-kling-poster.jpg",
    badge: "ASE L3 · 800V EV FLEET",
  },
  {
    id: "pilot_cockpit",
    label: "Commercial Airline Pilot · Flight Deck",
    profession: "Commercial Pilots",
    enclave: "Aviation & Aerospace",
    videoUrl: "/videos/connectln-professions/pilot-cockpit-kling-broll.mp4",
    posterUrl: "/videos/connectln-professions/pilot-cockpit-kling-poster.jpg",
    badge: "FAA ATP · GLASS COCKPIT",
  },
  {
    id: "chef_kitchen",
    label: "Executive Chef · Culinary Brigade",
    profession: "Executive Chefs",
    enclave: "Culinary & Hospitality",
    videoUrl: "/videos/connectln-professions/chef-kitchen-kling-broll.mp4",
    posterUrl: "/videos/connectln-professions/chef-kitchen-kling-poster.jpg",
    badge: "ACF · EXECUTIVE KITCHEN",
  },
  {
    id: "civil_engineer",
    label: "Civil & Structural Engineer · Site Deck",
    profession: "Civil & Structural Engineers",
    enclave: "Engineering & Architecture",
    videoUrl: "/videos/connectln-professions/civil-engineer-kling-broll.mp4",
    posterUrl: "/videos/connectln-professions/civil-engineer-kling-poster.jpg",
    badge: "PE · SE INFRASTRUCTURE",
  },
  {
    id: "cyber_architect",
    label: "Cybersecurity Architect · Live SOC",
    profession: "Cybersecurity Architects",
    enclave: "Technology & Security",
    videoUrl: "/videos/connectln-professions/cyber-architect-kling-broll.mp4",
    posterUrl: "/videos/connectln-professions/cyber-architect-kling-poster.jpg",
    badge: "CISSP · ZERO-TRUST SOC",
  },
]

export const COMMERCIAL_THEMES: Record<
  CommercialThemeId,
  {
    label: string
    accent: string
    secondary: string
    badgeBg: string
    overlayTint: string
    textHighlight: string
  }
> = {
  midnight_broadcast: {
    label: "Midnight Broadcast (ConnectLn Blue)",
    accent: "#38BDF8",
    secondary: "#0A66C2",
    badgeBg: "rgba(10, 102, 194, 0.92)",
    overlayTint: "rgba(6, 12, 26, 0.42)",
    textHighlight: "#FBBF24",
  },
  executive_gold: {
    label: "Executive Gold (Broadcast Spot)",
    accent: "#F59E0B",
    secondary: "#B45309",
    badgeBg: "rgba(180, 83, 9, 0.92)",
    overlayTint: "rgba(15, 11, 5, 0.44)",
    textHighlight: "#FDE047",
  },
  clinical_trust: {
    label: "Clinical Trust (Healthcare Emerald)",
    accent: "#10B981",
    secondary: "#047857",
    badgeBg: "rgba(4, 120, 87, 0.92)",
    overlayTint: "rgba(4, 18, 16, 0.40)",
    textHighlight: "#6EE7B7",
  },
  industrial_forge: {
    label: "Industrial Forge (Skilled Trades)",
    accent: "#F97316",
    secondary: "#C2410C",
    badgeBg: "rgba(194, 65, 12, 0.92)",
    overlayTint: "rgba(18, 10, 6, 0.44)",
    textHighlight: "#FDBA74",
  },
}

export const PREBUILT_INVIDEO_COMMERCIALS: PrebuiltInVideoCommercial[] = [
  {
    id: "comm_trades_powerhouse",
    serialPlate: "CLN-AD01",
    badge: "INVIDEO SPOT · SKILLED TRADES",
    title: "Built by Master Hands — $95K–$195K Trades Commercial",
    subtitle: "Mimics ConnectLn YouTube Trade Spotlights · Stitched with Real Kling 4.0 Footage + Dual Neural Voice",
    durationLabel: "0:35 · HD 720p",
    videoUrl: "/videos/connectln-commercials/commercial-trades-powerhouse.mp4",
    posterUrl: "/videos/connectln-commercials/commercial-trades-powerhouse-poster.jpg",
    mimickedYouTubeRef: "Inspired by CLN-TRD01..04 (Lineman, 400A Panel, Timber Framing & 6G Pipe Welding)",
    professionsFeatured: ["Master Carpenters", "Master Electricians", "Structural Welders", "Master Plumbers"],
    commercialBreakdown: [
      "00:00–00:06 · Hook: Challenges outdated office-only networks with high-impact industrial B-roll and kinetic InVideo captions.",
      "00:06–00:18 · Craft Proof: Real Kling 4.0 field sequences showing timber joinery, 480V switchgear, TIG welding, and copper brazing.",
      "00:18–00:26 · Standards & Pay Bar: Highlights verified NEC, AWS D1.1, IPC, and $95K–$195K master-trade compensation ranges.",
      "00:26–00:32 · Closing CTA: Broadcast serial-plate end card driving professionals straight to conectln.com.",
    ],
  },
  {
    id: "comm_healthcare_heroes",
    serialPlate: "CLN-AD02",
    badge: "INVIDEO SPOT · CLINICAL EXCELLENCE",
    title: "Every Second Matters — Doctors, Surgeons & ICU Nurses",
    subtitle: "Mimics ConnectLn Clinical Grand Rounds · Real Kling 4.0 OR, ICU & Rounds Footage + Broadcast Score",
    durationLabel: "0:35 · HD 720p",
    videoUrl: "/videos/connectln-commercials/commercial-healthcare-heroes.mp4",
    posterUrl: "/videos/connectln-commercials/commercial-healthcare-heroes-poster.jpg",
    mimickedYouTubeRef: "Inspired by Johns Hopkins Clinical Broadcast & Surgical Trauma Grand Rounds",
    professionsFeatured: ["Attending Physicians", "Registered Nurses (ICU)", "Lead Surgeons"],
    commercialBreakdown: [
      "00:00–00:06 · Emotional Clinical Hook: Opens inside real-time hospital rounds with warm editorial narration and lower-third trust badges.",
      "00:06–00:18 · Frontline Action: Cuts cleanly across Attending Physician rounds, ICU smart-pump titration, and Operating Room precision.",
      "00:18–00:24 · Credential Verification: Calls out Board Certification, CCRN, SBAR handoffs, and verified hospital credentialing.",
      "00:24–00:30 · Closing CTA: Invites clinicians to claim their verified healthcare enclave on ConnectLn.",
    ],
  },
  {
    id: "comm_all_professions_anthem",
    serialPlate: "CLN-AD03",
    badge: "INVIDEO SPOT · PLATFORM FLAGSHIP",
    title: "ConnectLn — Where Every Profession Gets Discovered",
    subtitle: "Full Platform Commercial · EV Techs, Pilots, Chefs, Civil Engineers & Cyber Architects in Action",
    durationLabel: "0:42 · HD 720p",
    videoUrl: "/videos/connectln-commercials/commercial-all-professions-anthem.mp4?v=2",
    posterUrl: "/videos/connectln-commercials/commercial-all-professions-anthem-poster.jpg?v=2",
    mimickedYouTubeRef: "Inspired by ConnectLn Multi-Industry YouTube Harvester & Manifesto Series",
    professionsFeatured: ["EV Mechanics", "Commercial Pilots", "Executive Chefs", "Civil Engineers", "Cyber Architects"],
    commercialBreakdown: [
      "00:00–00:07 · Bold Positioning Hook: 'For those who have been forgotten — your skill deserves a real commercial stage.'",
      "00:07–00:22 · Rapid 5-Industry Montage: High-voltage EV bay, glass-cockpit flight deck, brigade kitchen, structural deck, and live SOC.",
      "00:22–00:30 · Verified Opportunity Proof: Combines 3D portfolios, verified peer reviews, and direct enterprise/union hiring.",
      "00:30–00:36 · Flagship End Slate: 'Connect. Collaborate. Succeed. conectln.com — Join Free Today.'",
    ],
  },
]

export const YOUTUBE_MIMIC_PRESETS: YouTubeMimicPreset[] = [
  {
    id: "yt_electrical_panel",
    youtubeId: "gDozp7t7A0Y",
    serialPlate: "CLN-TRD02",
    youtubeTitle: "200A & 400A Electrical Service Panel Upgrades",
    profession: "Master Electricians & Switchgear Technicians",
    enclave: "Trades & Construction",
    salaryOrValueHook: "$105K–$175K Licensed Master & Commercial Switchgear Roles",
    theme: "industrial_forge",
    musicStyle: "upbeat_corporate",
    defaultBRollIds: ["electrician_switchgear", "carpenter_timber", "welder_tig", "plumber_copper", "electrician_switchgear"],
    standardsProof: "NEC Article 250 · NFPA 70E Arc-Flash Verified",
    ctaHeadline: "Showcase Your License & Switchgear Portfolio Free on ConnectLn",
  },
  {
    id: "yt_timber_framing",
    youtubeId: "s84MJ7b1GNo",
    serialPlate: "CLN-TRD03",
    youtubeTitle: "Master Carpenter Joinery & Heavy Timber Framing",
    profession: "Master Carpenters & Structural Timber Framers",
    enclave: "Trades & Construction",
    salaryOrValueHook: "$92K–$155K CLT & Custom Architectural Timber Contracts",
    theme: "executive_gold",
    musicStyle: "warm_acoustic",
    defaultBRollIds: ["carpenter_timber", "civil_engineer", "carpenter_timber", "plumber_copper", "carpenter_timber"],
    standardsProof: "OSHA 30 · 1/32-Inch Joinery & Laser Plumb Precision",
    ctaHeadline: "Turn Real Jobsite Craft Into Direct Commercial Contracts",
  },
  {
    id: "yt_pipe_welding",
    youtubeId: "8lg5_PEVMso",
    serialPlate: "CLN-TRD04",
    youtubeTitle: "Certified 6G Pipe Welding & Non-Destructive Testing",
    profession: "Structural & 6G Certified TIG/Pipe Welders",
    enclave: "Trades & Construction",
    salaryOrValueHook: "$110K–$185K ASME Section IX & Structural Fabrication",
    theme: "industrial_forge",
    musicStyle: "epic_documentary",
    defaultBRollIds: ["welder_tig", "electrician_switchgear", "welder_tig", "civil_engineer", "welder_tig"],
    standardsProof: "AWS D1.1 · ASME IX · X-Ray & Ultrasonic NDT Ready",
    ctaHeadline: "Get Discovered by Prime Contractors Hiring Certified Welders",
  },
  {
    id: "yt_clinical_rounds",
    youtubeId: "hN2e7_A1kBw",
    serialPlate: "CLN-MED01",
    youtubeTitle: "Surgical & Trauma Grand Rounds Broadcast",
    profession: "Physicians, Surgeons & ICU Critical Care Nurses",
    enclave: "Healthcare & Medicine",
    salaryOrValueHook: "Verified Clinical Enclaves · Direct Hospital & Leadership Roles",
    theme: "clinical_trust",
    musicStyle: "warm_acoustic",
    defaultBRollIds: ["doctor_rounds", "nurse_icu", "surgeon_or", "doctor_rounds", "nurse_icu"],
    standardsProof: "Board Certified · CCRN · SBAR & Joint Commission Standards",
    ctaHeadline: "Join Verified Clinicians Building Real Careers on ConnectLn",
  },
  {
    id: "yt_ev_diagnostics",
    youtubeId: "5_B1Mq02wcI",
    serialPlate: "CLN-AUT01",
    youtubeTitle: "Next-Gen EV Powertrain & Industrial Diagnostics",
    profession: "ASE Master Auto & 800V EV Diagnostics Technicians",
    enclave: "Automotive & Fleet",
    salaryOrValueHook: "$98K–$150K High-Voltage Fleet & EV Master Tech Roles",
    theme: "midnight_broadcast",
    musicStyle: "modern_tech_pulse",
    defaultBRollIds: ["mechanic_ev", "electrician_switchgear", "mechanic_ev", "cyber_architect", "mechanic_ev"],
    standardsProof: "ASE L3 Hybrid/EV · ISO 6469-3 · CAT III 1000V Safety",
    ctaHeadline: "Prove Your Diagnostic Mastery Where Fleet Directors Hire",
  },
  {
    id: "yt_zero_trust_soc",
    youtubeId: "b7_G-tA5sP0",
    serialPlate: "CLN-SEC01",
    youtubeTitle: "Enterprise Cloud & Zero-Trust Cybersecurity Keynote",
    profession: "Cybersecurity Architects & SOC Defense Engineers",
    enclave: "Technology & Security",
    salaryOrValueHook: "$145K–$240K Enterprise Cloud & Zero-Trust Roles",
    theme: "midnight_broadcast",
    musicStyle: "modern_tech_pulse",
    defaultBRollIds: ["cyber_architect", "civil_engineer", "cyber_architect", "pilot_cockpit", "cyber_architect"],
    standardsProof: "CISSP · NIST 800-53 · Zero-Trust SIEM Telemetry",
    ctaHeadline: "Connect With CISOs & Verified Security Teams on ConnectLn",
  },
  {
    id: "yt_civil_bridge",
    youtubeId: "4LINhsEZEDI",
    serialPlate: "CLN-ENG01",
    youtubeTitle: "Global Civil, Bridge & Grid Infrastructure Desk",
    profession: "Civil, Structural & Aviation Operations Leaders",
    enclave: "Engineering & Aviation",
    salaryOrValueHook: "$120K–$220K PE Structural & FAA Flight Operations Careers",
    theme: "executive_gold",
    musicStyle: "epic_documentary",
    defaultBRollIds: ["civil_engineer", "pilot_cockpit", "chef_kitchen", "civil_engineer", "pilot_cockpit"],
    standardsProof: "PE / SE Licensed · FAA ATP · AISC & ACI Code Compliant",
    ctaHeadline: "Put Your Real-World Projects Front & Center on ConnectLn",
  },
]

export function extractYouTubeIdLoose(raw: string): string | null {
  if (!raw) return null
  const trimmed = raw.trim()
  if (/^[a-zA-Z0-9_-]{11}$/.test(trimmed)) return trimmed
  const m = trimmed.match(/(?:youtu\.be\/|youtube\.com\/(?:watch\?v=|embed\/|v\/|shorts\/))([a-zA-Z0-9_-]{11})/)
  return m ? m[1] : null
}

/**
 * Generates an InVideo-style 5-scene commercial project mimicking ConnectLn's
 * YouTube broadcast structure (Hook -> Gap -> Craft Action -> Standards Proof -> CTA).
 */
export function buildInVideoCommercialProject(input: {
  presetId?: string
  customYouTubeUrl?: string
  customTopic?: string
  salaryOrValueHook?: string
  ctaHeadline?: string
  aspectRatio?: CommercialAspectRatio
  theme?: CommercialThemeId
  musicStyle?: CommercialMusicStyle
  voiceProfile?: CommercialVoiceProfile
}): CommercialProject {
  const preset =
    YOUTUBE_MIMIC_PRESETS.find((p) => p.id === input.presetId) || YOUTUBE_MIMIC_PRESETS[0]
  const parsedYtId = extractYouTubeIdLoose(input.customYouTubeUrl || "") || preset.youtubeId
  const topic = (input.customTopic || "").trim() || preset.profession
  const hookValue = (input.salaryOrValueHook || "").trim() || preset.salaryOrValueHook
  const ctaLine = (input.ctaHeadline || "").trim() || preset.ctaHeadline

  const brolls = preset.defaultBRollIds
  const serialNum = String(Math.floor(10 + Math.random() * 89))

  return {
    id: `comm_proj_${Date.now()}`,
    serialPlate: `CLN-AD${serialNum}`,
    title: `${topic} — InVideo Broadcast Commercial`,
    sourceYouTubeId: parsedYtId,
    sourceYouTubeTitle: input.customTopic?.trim()
      ? `Mimicked YouTube Style (${parsedYtId}) · ${topic}`
      : preset.youtubeTitle,
    targetProfession: topic,
    salaryOrValueHook: hookValue,
    ctaHeadline: ctaLine,
    ctaUrl: "conectln.com",
    aspectRatio: input.aspectRatio || "16:9",
    theme: input.theme || preset.theme,
    musicStyle: input.musicStyle || preset.musicStyle,
    voiceProfile: input.voiceProfile || "dual_broadcast",
    createdAtIso: new Date().toISOString(),
    scenes: [
      {
        id: "sc_01",
        order: 1,
        beatLabel: "01 · SCROLL-STOPPING HOOK",
        headline: `Built for ${topic}`,
        narration: `For years, traditional networks ignored the real hands and minds driving ${topic}. Not anymore.`,
        lowerThirdTitle: topic.toUpperCase(),
        lowerThirdSubtitle: `MIMICKED FORMAT · YT:${parsedYtId}`,
        statPill: "REAL WORK · REAL STAGE",
        brollId: brolls[0] || "electrician_switchgear",
        durationSec: 5,
      },
      {
        id: "sc_02",
        order: 2,
        beatLabel: "02 · THE OPPORTUNITY GAP",
        headline: "Talent Shouldn't Go Unnoticed",
        narration: `Resumes flatten decades of mastery into plain text. Hiring leaders want to see your craft, standards, and proof in motion.`,
        lowerThirdTitle: "BEYOND PAPER RESUMES",
        lowerThirdSubtitle: "VIDEO + 3D PROOF OF SKILL",
        statPill: "FROM INVISIBLE TO UNFORGETTABLE",
        brollId: brolls[1] || "carpenter_timber",
        durationSec: 5,
      },
      {
        id: "sc_03",
        order: 3,
        beatLabel: "03 · PROFESSION IN ACTION",
        headline: "Show How the Work Really Gets Done",
        narration: `On ConnectLn, ${topic} publish live field videos, 3D blueprints, and verified project walkthroughs that speak louder than buzzwords.`,
        lowerThirdTitle: "VERIFIED FIELD ACTION",
        lowerThirdSubtitle: preset.enclave.toUpperCase(),
        statPill: "HD VIDEO + .3DS PORTFOLIOS",
        brollId: brolls[2] || "welder_tig",
        durationSec: 5,
      },
      {
        id: "sc_04",
        order: 4,
        beatLabel: "04 · PROOF & COMPENSATION",
        headline: hookValue,
        narration: `Backed by real credentials — ${preset.standardsProof} — ConnectLn connects verified talent directly with decision-makers.`,
        lowerThirdTitle: preset.standardsProof,
        lowerThirdSubtitle: "DIRECT ENTERPRISE & UNION HIRING",
        statPill: "VERIFIED CREDENTIALS",
        brollId: brolls[3] || "doctor_rounds",
        durationSec: 5,
      },
      {
        id: "sc_05",
        order: 5,
        beatLabel: "05 · CALL TO ACTION",
        headline: ctaLine,
        narration: `Connect with purpose. Connect with possibilities. Claim your verified profile free today at ConnectLn dot com.`,
        lowerThirdTitle: "CONNECTLN · THE FUTURE IS YOURS",
        lowerThirdSubtitle: "CONECTLN.COM · JOIN FREE TODAY",
        statPill: "CONECTLN.COM",
        brollId: brolls[4] || "cyber_architect",
        durationSec: 5,
      },
    ],
  }
}
