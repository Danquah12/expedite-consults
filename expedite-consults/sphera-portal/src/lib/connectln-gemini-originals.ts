/**
 * ConnectLn Native Gemini Omni 1.2 Flash HD Originals Registry
 *
 * Replaces flagship third-party YouTube embeds directly with 100% native,
 * broadcast-grade 1080p 16:9 ConnectLn MP4 documentaries (with native synced
 * narration + foley audio and matched HD posters) across the Home Feed,
 * The Wheel, ConnectLn Studio Player, Learning, and Noctis Live Translation.
 */

import type { Post } from "./connectln-data"

export interface ConnectLnGeminiOriginal {
  youtubeId: string
  slug: string
  mp4Url: string
  posterUrl: string
  title: string
  speaker: string
  speakerHeadline: string
  speakerAvatar: string
  enclaveId: string
  professionId: string
  durationLabel: string
  modelBadge: string
  narratorScript: string
  takeaways: string[]
  hashtags: string[]
  transcriptSegments: Array<{ timestamp: string; startSec: number; text: string }>
}

export const CONNECTLN_GEMINI_ORIGINALS: ConnectLnGeminiOriginal[] = [
  {
    youtubeId: "s84MJ7b1GNo",
    slug: "carpenter-joinery-gemini",
    mp4Url: "/videos/connectln-gemini/carpenter-joinery-gemini.mp4",
    posterUrl: "/videos/connectln-gemini/carpenter-joinery-gemini-poster.jpg",
    title: "Master Carpenter Joinery & Heavy Timber Framing",
    speaker: "Hank Sterling",
    speakerHeadline: "Master Joiner & Heavy Timber Framing Lead · ConnectLn Studio",
    speakerAvatar: "https://images.unsplash.com/photo-1500648767791-00dcc994a43e?w=300&auto=format&fit=crop&q=80",
    enclaveId: "trades_construction",
    professionId: "carpenter",
    durationLabel: "0:15",
    modelBadge: "GEMINI OMNI 1.2 · 1080P HD",
    narratorScript:
      "Precision timber framing relies on crisp layout lines and flat-pared cheeks so heavy mortise-and-tenon shoulders lock tight under load. Driving drawbored oak pegs pulls the joint flush, creating a permanent mechanical bond without metal fasteners.",
    takeaways: [
      "Flat-pared oak tenon cheeks ensure full bearing across heavy mortise shoulders under structural load.",
      "Drawbored tapered oak pegs pull timber joints permanently tight without metal fasteners.",
      "Flush-cut peg finishing preserves wood grain continuity across architectural trusses.",
    ],
    hashtags: ["#Carpentry", "#TimberFraming", "#Woodworking", "#ConnectLnOriginals"],
    transcriptSegments: [
      {
        timestamp: "00:00",
        startSec: 0,
        text: "Precision timber framing relies on crisp layout lines and flat-pared cheeks so heavy mortise-and-tenon shoulders lock tight under load.",
      },
      {
        timestamp: "00:07",
        startSec: 7,
        text: "Driving drawbored oak pegs pulls the joint flush, creating a permanent mechanical bond without metal fasteners.",
      },
    ],
  },
  {
    youtubeId: "Tsok2MiPtHY",
    slug: "lineman-highvoltage-gemini",
    mp4Url: "/videos/connectln-gemini/lineman-highvoltage-gemini.mp4",
    posterUrl: "/videos/connectln-gemini/lineman-highvoltage-gemini-poster.jpg",
    title: "Lineman Apprenticeship & High-Voltage Linework",
    speaker: "Travis Callahan, IBEW",
    speakerHeadline: "Journeyman High-Voltage Lineman & Utility Grid Trainer",
    speakerAvatar: "https://images.unsplash.com/photo-1507003211169-0a1dd7228f2d?w=300&auto=format&fit=crop&q=80",
    enclaveId: "trades_construction",
    professionId: "lineman",
    durationLabel: "0:15",
    modelBadge: "GEMINI OMNI 1.2 · 1080P HD",
    narratorScript:
      "Before servicing live overhead distribution lines, linemen inspect insulated rubber gloves and secure heavy climbing harnesses. Using a fiberglass hot stick from an elevated bucket, they safely isolate high-voltage conductors and test ceramic insulators.",
    takeaways: [
      "Pre-climb air-roll inspection of Class 2/3 insulated rubber gloves and NFPA 70E arc-rated FR apparel.",
      "Fiberglass hot-stick isolation maintains minimum approach distance on energized cutout switches.",
      "Elevated bucket inspection of ceramic insulators prevents distribution feeder flashovers.",
    ],
    hashtags: ["#Lineman", "#HighVoltage", "#IBEW", "#ConnectLnOriginals"],
    transcriptSegments: [
      {
        timestamp: "00:00",
        startSec: 0,
        text: "Before servicing live overhead distribution lines, linemen inspect insulated rubber gloves and secure heavy climbing harnesses.",
      },
      {
        timestamp: "00:07",
        startSec: 7,
        text: "Using a fiberglass hot stick from an elevated bucket, they safely isolate high-voltage conductors and test ceramic insulators.",
      },
    ],
  },
  {
    youtubeId: "gDozp7t7A0Y",
    slug: "electrician-panel-upgrade-gemini",
    mp4Url: "/videos/connectln-gemini/electrician-panel-upgrade-gemini.mp4",
    posterUrl: "/videos/connectln-gemini/electrician-panel-upgrade-gemini-poster.jpg",
    title: "200A & 400A Electrical Service Panel Upgrades",
    speaker: "Dustin Stelzer, Master Electrician",
    speakerHeadline: "Licensed Master Electrician · NEC 2026 Service & Grounding Authority",
    speakerAvatar: "https://images.unsplash.com/photo-1506794778202-cad84cf45f1d?w=300&auto=format&fit=crop&q=80",
    enclaveId: "trades_construction",
    professionId: "electrician",
    durationLabel: "0:15",
    modelBadge: "GEMINI OMNI 1.2 · 1080P HD",
    narratorScript:
      "Upgrading to a 200 or 400 amp service starts with cleanly stripping and seating heavy copper feeders without scoring a strand. Always torque every main lug to exact spec and dress your breakers neatly for a safe, inspection-ready panel.",
    takeaways: [
      "Score-free stripping of 2/0–4/0 AWG copper service feeders preserves full ampacity.",
      "Calibrated torque wrench verification per NEC 110.14(D) eliminates lug thermal hot spots.",
      "Clean conductor routing and grounding electrode bonding ensure first-pass AHJ inspection.",
    ],
    hashtags: ["#Electrician", "#ElectricalPanel", "#NEC2026", "#ConnectLnOriginals"],
    transcriptSegments: [
      {
        timestamp: "00:00",
        startSec: 0,
        text: "Upgrading to a 200 or 400 amp service starts with cleanly stripping and seating heavy copper feeders without scoring a strand.",
      },
      {
        timestamp: "00:07",
        startSec: 7,
        text: "Always torque every main lug to exact spec and dress your breakers neatly for a safe, inspection-ready panel.",
      },
    ],
  },
  {
    youtubeId: "8lg5_PEVMso",
    slug: "welder-6g-pipe-gemini",
    mp4Url: "/videos/connectln-gemini/welder-6g-pipe-gemini.mp4",
    posterUrl: "/videos/connectln-gemini/welder-6g-pipe-gemini-poster.jpg",
    title: "Certified 6G Pipe Welding & Non-Destructive Testing",
    speaker: "Elena Morales, CWI",
    speakerHeadline: "AWS Certified 6G Pipe Welder & NDT Inspection Lead",
    speakerAvatar: "https://images.unsplash.com/photo-1573496359142-b8d87734a5a2?w=300&auto=format&fit=crop&q=80",
    enclaveId: "trades_construction",
    professionId: "pipefitter_welder",
    durationLabel: "0:15",
    modelBadge: "GEMINI OMNI 1.2 · 1080P HD",
    narratorScript:
      "Mastering the 6G fixed-angle pipe weld requires steady torch control and consistent TIG filler feeding around the entire circumference. Once cooled, ultrasonic and dye penetrant non-destructive testing verify zero internal porosity or root defects.",
    takeaways: [
      "45-degree fixed 6G TIG walking-the-cup control achieves uniform root-to-cap fusion.",
      "Argon purge shielding prevents sugaring and oxidation on high-pressure alloy pipe.",
      "Ultrasonic (UT) and dye-penetrant NDT confirm zero subsurface porosity per ASME Section IX.",
    ],
    hashtags: ["#PipeWelding", "#6GTest", "#TIGWelding", "#ConnectLnOriginals"],
    transcriptSegments: [
      {
        timestamp: "00:00",
        startSec: 0,
        text: "Mastering the 6G fixed-angle pipe weld requires steady torch control and consistent TIG filler feeding around the entire circumference.",
      },
      {
        timestamp: "00:07",
        startSec: 7,
        text: "Once cooled, ultrasonic and dye penetrant non-destructive testing verify zero internal porosity or root defects.",
      },
    ],
  },
  {
    youtubeId: "DQrtax63_gI",
    slug: "hvac-chiller-diagnostics-gemini",
    mp4Url: "/videos/connectln-gemini/hvac-chiller-diagnostics-gemini.mp4",
    posterUrl: "/videos/connectln-gemini/hvac-chiller-diagnostics-gemini-poster.jpg",
    title: "Commercial HVAC Blueprint & Chiller Diagnostics",
    speaker: "Bryan Orr, HVAC/R Master",
    speakerHeadline: "Commercial Chiller Plant & MEP Controls Superintendent",
    speakerAvatar: "https://images.unsplash.com/photo-1472099645785-5658abf4ff4e?w=300&auto=format&fit=crop&q=80",
    enclaveId: "trades_construction",
    professionId: "hvac_technician",
    durationLabel: "0:15",
    modelBadge: "GEMINI OMNI 1.2 · 1080P HD",
    narratorScript:
      "Start every chiller diagnostic with a disciplined visual walkaround against the mechanical blueprint to catch leaks, damaged lines, or prior modifications. Next, check system alarms and monitor live saturation, superheat, and compressor acoustics to isolate the fault fast.",
    takeaways: [
      "Blueprint-to-rooftop walkaround spots oil staining, insulation breaches, and valve misalignments.",
      "Live digital manifold saturation, superheat, and subcooling readings isolate charge vs. flow faults.",
      "Compressor acoustic checks catch bearing wear and liquid slugging before catastrophic failure.",
    ],
    hashtags: ["#HVAC", "#ChillerDiagnostics", "#EPA608", "#ConnectLnOriginals"],
    transcriptSegments: [
      {
        timestamp: "00:00",
        startSec: 0,
        text: "Start every chiller diagnostic with a disciplined visual walkaround against the mechanical blueprint to catch leaks, damaged lines, or prior modifications.",
      },
      {
        timestamp: "00:07",
        startSec: 7,
        text: "Next, check system alarms and monitor live saturation, superheat, and compressor acoustics to isolate the fault fast.",
      },
    ],
  },
  {
    youtubeId: "gZT9y0Ougao",
    slug: "solar-pv-grid-gemini",
    mp4Url: "/videos/connectln-gemini/solar-pv-grid-gemini.mp4",
    posterUrl: "/videos/connectln-gemini/solar-pv-grid-gemini-poster.jpg",
    title: "Utility-Scale Solar PV Inverter & Grid Interconnection",
    speaker: "Nadia Benali, PE",
    speakerHeadline: "Clean Energy Grid Interconnection & Utility Solar Engineer",
    speakerAvatar: "https://images.unsplash.com/photo-1580489944761-15a19d654956?w=300&auto=format&fit=crop&q=80",
    enclaveId: "trades_construction",
    professionId: "solar_installer",
    durationLabel: "0:15",
    modelBadge: "GEMINI OMNI 1.2 · 1080P HD",
    narratorScript:
      "To safely commission a utility-scale solar array, trace the DC combiner circuits through the inverter disconnect before synchronizing with the grid. Verify voltage balance and anti-islanding protection at the interconnection point so power shuts down instantly during any utility outage.",
    takeaways: [
      "String-by-string DC combiner polarity and insulation resistance checks prior to energization.",
      "Thermal imaging and multimeter busbar verification across central inverter cabinets.",
      "IEEE 1547 anti-islanding relay testing protects utility line crews during grid outages.",
    ],
    hashtags: ["#SolarPV", "#CleanEnergy", "#GridInterconnect", "#ConnectLnOriginals"],
    transcriptSegments: [
      {
        timestamp: "00:00",
        startSec: 0,
        text: "To safely commission a utility-scale solar array, trace the DC combiner circuits through the inverter disconnect before synchronizing with the grid.",
      },
      {
        timestamp: "00:07",
        startSec: 7,
        text: "Verify voltage balance and anti-islanding protection at the interconnection point so power shuts down instantly during any utility outage.",
      },
    ],
  },
  {
    youtubeId: "6Ixvw0PpE6s",
    slug: "physician-pocus-gemini",
    mp4Url: "/videos/connectln-gemini/physician-pocus-gemini.mp4",
    posterUrl: "/videos/connectln-gemini/physician-pocus-gemini-poster.jpg",
    title: "Attending Physician Briefing: Bedside POCUS Ultrasound & Sepsis Bundle",
    speaker: "Dr. Marcus Holloway, MD, FACP",
    speakerHeadline: "Board-Certified Attending Physician · ICU & Critical Care Diagnostics",
    speakerAvatar: "https://images.unsplash.com/photo-1612349317150-e413f6a5b16d?w=300&auto=format&fit=crop&q=80",
    enclaveId: "healthcare_medicine",
    professionId: "physician",
    durationLabel: "0:15",
    modelBadge: "GEMINI OMNI 1.2 · 1080P HD",
    narratorScript:
      "Using bedside POCUS, evaluate inferior vena cava collapsibility and cardiac contractility to guide targeted fluid resuscitation. Pair these real-time hemodynamic findings with early broad-spectrum antibiotics and lactate tracking to complete the sepsis bundle.",
    takeaways: [
      "Bedside IVC collapsibility and parasternal cardiac windows prevent fluid overload in septic shock.",
      "Hour-1 Surviving Sepsis bundle integrates cultures, broad-spectrum antibiotics, and serial lactate.",
      "Real-time ultrasound rounds align attending physicians, residents, and ICU nurses at the bedside.",
    ],
    hashtags: ["#Physician", "#POCUS", "#SepsisBundle", "#ConnectLnOriginals"],
    transcriptSegments: [
      {
        timestamp: "00:00",
        startSec: 0,
        text: "Using bedside POCUS, evaluate inferior vena cava collapsibility and cardiac contractility to guide targeted fluid resuscitation.",
      },
      {
        timestamp: "00:07",
        startSec: 7,
        text: "Pair these real-time hemodynamic findings with early broad-spectrum antibiotics and lactate tracking to complete the sepsis bundle.",
      },
    ],
  },
  {
    youtubeId: "tRCvagjqx3c",
    slug: "cyber-ad-defense-gemini",
    mp4Url: "/videos/connectln-gemini/cyber-ad-defense-gemini.mp4",
    posterUrl: "/videos/connectln-gemini/cyber-ad-defense-gemini-poster.jpg",
    title: "Active Directory Lateral Movement & Kerberos Defense",
    speaker: "Marcus Vance, CISO",
    speakerHeadline: "Principal Red Team & Enterprise Active Directory Architect",
    speakerAvatar: "https://images.unsplash.com/photo-1519085360753-af0119f7cbe7?w=300&auto=format&fit=crop&q=80",
    enclaveId: "tech_cybersecurity",
    professionId: "red_team_operator",
    durationLabel: "0:15",
    modelBadge: "GEMINI OMNI 1.2 · 1080P HD",
    narratorScript:
      "To stop lateral movement in Active Directory, watch for unusual Service Principal Name requests targeting legacy Kerberos ticket encryption. Harden service accounts with long random passwords and enforce AES encryption across your domain controllers.",
    takeaways: [
      "Detect anomalous TGS-REQ spikes targeting RC4-encrypted Service Principal Names (Kerberoasting).",
      "Migrate legacy service accounts to Group Managed Service Accounts (gMSA) with 25+ char secrets.",
      "Enforce AES-256 Kerberos encryption and Protected Users groups across Tier-0 domain controllers.",
    ],
    hashtags: ["#CyberSecurity", "#ActiveDirectory", "#Kerberos", "#ConnectLnOriginals"],
    transcriptSegments: [
      {
        timestamp: "00:00",
        startSec: 0,
        text: "To stop lateral movement in Active Directory, watch for unusual Service Principal Name requests targeting legacy Kerberos ticket encryption.",
      },
      {
        timestamp: "00:07",
        startSec: 7,
        text: "Harden service accounts with long random passwords and enforce AES encryption across your domain controllers.",
      },
    ],
  },
]

export function buildGeminiOriginalFeedPosts(): Post[] {
  return CONNECTLN_GEMINI_ORIGINALS.map((item, idx) => ({
    id: `gemini_original_post_${item.slug}`,
    author: {
      id: `cln_gemini_author_${item.slug}`,
      name: item.speaker,
      headline: item.speakerHeadline,
      avatar: item.speakerAvatar,
      connectionDegree: "1st",
      isVerified: true,
    },
    timestamp: `${(idx + 1) * 14}m`,
    visibility: "Public",
    postType: "standard",
    feedCategory: "for_you",
    feedSubCategory: "All",
    professionId: item.professionId,
    professionEnclave: item.enclaveId,
    isProfessionTiered: true,
    content: `${item.narratorScript}`,
    hashtags: item.hashtags,
    media: {
      type: "video",
      url: item.mp4Url,
      youtubeId: item.youtubeId,
      thumbnailUrl: item.posterUrl,
      title: item.title,
      description: `${item.title} · ConnectLn Studio 1080p Original`,
      duration: item.durationLabel,
      serialPlate: `CLN-GM0${idx + 1}`,
      brandName: "ConnectLn",
      takeaways: item.takeaways,
    },
    stats: {
      likesCount: 412 + idx * 37,
      commentsCount: 19 + idx * 3,
      repostsCount: 64 + idx * 9,
      reactionsBreakdown: {
        like: 250 + idx * 20,
        celebrate: 84 + idx * 8,
        support: 32 + idx * 4,
        love: 24 + idx * 3,
        insightful: 22 + idx * 2,
        funny: 0,
      },
    },
    comments: [],
    isSaved: false,
    userReaction: null,
  }))
}

export const GEMINI_ORIGINAL_BY_YOUTUBE_ID: Record<string, ConnectLnGeminiOriginal> =
  Object.fromEntries(CONNECTLN_GEMINI_ORIGINALS.map((item) => [item.youtubeId, item]))

export function resolveGeminiOriginalForYoutubeId(
  youtubeId?: string | null
): ConnectLnGeminiOriginal | null {
  if (!youtubeId) return null
  const clean = youtubeId.trim()
  return GEMINI_ORIGINAL_BY_YOUTUBE_ID[clean] || null
}

export function resolveGeminiOriginalForMedia(opts: {
  youtubeId?: string | null
  url?: string | null
  title?: string | null
}): ConnectLnGeminiOriginal | null {
  if (opts.youtubeId) {
    const direct = resolveGeminiOriginalForYoutubeId(opts.youtubeId)
    if (direct) return direct
  }
  if (opts.url) {
    const m = opts.url.match(
      /(?:youtu\.be\/|youtube\.com\/(?:watch\?v=|embed\/|v\/|shorts\/))([a-zA-Z0-9_-]{11})/
    )
    if (m?.[1]) {
      const byUrl = resolveGeminiOriginalForYoutubeId(m[1])
      if (byUrl) return byUrl
    }
    const byMp4 = CONNECTLN_GEMINI_ORIGINALS.find((g) => opts.url?.includes(g.slug))
    if (byMp4) return byMp4
  }
  if (opts.title) {
    const norm = opts.title.trim().toLowerCase()
    const byTitle = CONNECTLN_GEMINI_ORIGINALS.find(
      (g) => g.title.toLowerCase() === norm || norm.includes(g.title.toLowerCase())
    )
    if (byTitle) return byTitle
  }
  return null
}
