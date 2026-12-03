/**
 * ConnectLn Native Gemini Omni 1.2 Flash HD Originals Registry
 *
 * Replaces flagship third-party YouTube embeds directly with 100% native,
 * broadcast-grade 1080p 16:9 ConnectLn MP4 documentaries (with native synced
 * narration + foley audio and matched HD posters) across the Home Feed,
 * The Wheel, ConnectLn Studio Player, Learning, and Noctis Live Translation.
 */

export interface ConnectLnGeminiOriginal {
  youtubeId: string
  slug: string
  mp4Url: string
  posterUrl: string
  title: string
  speaker: string
  durationLabel: string
  modelBadge: string
  narratorScript: string
  transcriptSegments: Array<{ timestamp: string; startSec: number; text: string }>
}

export const CONNECTLN_GEMINI_ORIGINALS: ConnectLnGeminiOriginal[] = [
  {
    youtubeId: "s84MJ7b1GNo",
    slug: "carpenter-joinery-gemini",
    mp4Url: "/videos/connectln-gemini/carpenter-joinery-gemini.mp4",
    posterUrl: "/videos/connectln-gemini/carpenter-joinery-gemini-poster.jpg",
    title: "Master Carpenter Joinery & Heavy Timber Framing",
    speaker: "Craftsman Timber & Joinery",
    durationLabel: "0:15",
    modelBadge: "GEMINI OMNI 1.2 · 1080P HD",
    narratorScript:
      "Precision timber framing relies on crisp layout lines and flat-pared cheeks so heavy mortise-and-tenon shoulders lock tight under load. Driving drawbored oak pegs pulls the joint flush, creating a permanent mechanical bond without metal fasteners.",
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
    speaker: "Master Lineworker Brotherhood",
    durationLabel: "0:15",
    modelBadge: "GEMINI OMNI 1.2 · 1080P HD",
    narratorScript:
      "Before servicing live overhead distribution lines, linemen inspect insulated rubber gloves and secure heavy climbing harnesses. Using a fiberglass hot stick from an elevated bucket, they safely isolate high-voltage conductors and test ceramic insulators.",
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
    speaker: "Master Electrician Institute",
    durationLabel: "0:15",
    modelBadge: "GEMINI OMNI 1.2 · 1080P HD",
    narratorScript:
      "Upgrading to a 200 or 400 amp service starts with cleanly stripping and seating heavy copper feeders without scoring a strand. Always torque every main lug to exact spec and dress your breakers neatly for a safe, inspection-ready panel.",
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
    speaker: "American Welding Society Masters",
    durationLabel: "0:15",
    modelBadge: "GEMINI OMNI 1.2 · 1080P HD",
    narratorScript:
      "Mastering the 6G fixed-angle pipe weld requires steady torch control and consistent TIG filler feeding around the entire circumference. Once cooled, ultrasonic and dye penetrant non-destructive testing verify zero internal porosity or root defects.",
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
    speaker: "Advanced Mechanical Guild",
    durationLabel: "0:15",
    modelBadge: "GEMINI OMNI 1.2 · 1080P HD",
    narratorScript:
      "Start every chiller diagnostic with a disciplined visual walkaround against the mechanical blueprint to catch leaks, damaged lines, or prior modifications. Next, check system alarms and monitor live saturation, superheat, and compressor acoustics to isolate the fault fast.",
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
    speaker: "Clean Energy Electrical Engineers",
    durationLabel: "0:15",
    modelBadge: "GEMINI OMNI 1.2 · 1080P HD",
    narratorScript:
      "To safely commission a utility-scale solar array, trace the DC combiner circuits through the inverter disconnect before synchronizing with the grid. Verify voltage balance and anti-islanding protection at the interconnection point so power shuts down instantly during any utility outage.",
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
    speaker: "American College of Physicians & Surgeons Council",
    durationLabel: "0:15",
    modelBadge: "GEMINI OMNI 1.2 · 1080P HD",
    narratorScript:
      "Using bedside POCUS, evaluate inferior vena cava collapsibility and cardiac contractility to guide targeted fluid resuscitation. Pair these real-time hemodynamic findings with early broad-spectrum antibiotics and lactate tracking to complete the sepsis bundle.",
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
    speaker: "Offensive Security Guild",
    durationLabel: "0:15",
    modelBadge: "GEMINI OMNI 1.2 · 1080P HD",
    narratorScript:
      "To stop lateral movement in Active Directory, watch for unusual Service Principal Name requests targeting legacy Kerberos ticket encryption. Harden service accounts with long random passwords and enforce AES encryption across your domain controllers.",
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
