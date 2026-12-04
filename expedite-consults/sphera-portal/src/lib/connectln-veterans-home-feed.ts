/**
 * ConnectLn Home Tab — Veterans, Military Transition, DoD SkillBridge & SDVOSB Activities
 *
 * Surfaces live Veteran events, DoD SkillBridge fellowships, MOS/AFSC/NEC crosswalk briefings,
 * SDVOSB/VOSB federal teaming calls, and Veteran-to-Trades/Cyber pathways directly on the Home tab.
 */

import type { Post } from "./connectln-data"

export interface HomeVeteranEvent {
  id: string
  category: "DoD SkillBridge" | "Cleared Hiring" | "SDVOSB / GovCon" | "Mentorship" | "VetFran"
  title: string
  dateLabel: string
  format: string
  host: string
  attendees: number
  highlight: string
}

export interface QuickMosCrosswalk {
  code: string
  branch: string
  militaryTitle: string
  civilianRole: string
  salaryRange: string
  funding: string
}

export const HOME_VETERAN_EVENTS: HomeVeteranEvent[] = [
  {
    id: "vet_evt_skillbridge_cohort",
    category: "DoD SkillBridge",
    title: "DoD SkillBridge 180-Day Fellowship: Cyber, Cloud, Skilled Trades & Operations Cohort",
    dateLabel: "Thu · 6:00 PM EST",
    format: "Live Virtual Briefing",
    host: "ConnectLn Veterans Command & Hiring Our Heroes",
    attendees: 342,
    highlight: "Command MOU sign-off walkthrough + direct hiring managers from 18 host employers",
  },
  {
    id: "vet_evt_cleared_cyber",
    category: "Cleared Hiring",
    title: "Secret & TS/SCI Cleared Veteran Recruiting Fair (17C / 1B4 / 25B / C4ISR / Aviation)",
    dateLabel: "Tue · 1:00 PM EST",
    format: "Virtual Booths + Instant Interviews",
    host: "Expedite Defense & Allied Cleared Employers",
    attendees: 518,
    highlight: "45+ immediate roles across Zero-Trust, RMF ATO, SATCOM, and Aerospace A&P",
  },
  {
    id: "vet_evt_sdvosb_teaming",
    category: "SDVOSB / GovCon",
    title: "SBA VetCert SDVOSB / VOSB Prime-Sub Teaming & FAR 19.14 Sole-Source Workshop",
    dateLabel: "Wed · 12:00 PM EST",
    format: "Interactive Contracting Lab",
    host: "Veteran-Owned Business Founders Circle",
    attendees: 214,
    highlight: "Capability statement reviews + active VA Vets First & DoD subcontracting RFPs",
  },
  {
    id: "vet_evt_trades_bridge",
    category: "Mentorship",
    title: "Veterans-to-Master-Trades & Data Center Critical Power Peer Mentorship",
    dateLabel: "Fri · 5:00 PM EST",
    format: "Live Peer Roundtable",
    host: "Navy Nuke, Seabees & Red Horse Alumni Guild",
    attendees: 289,
    highlight: "Translating Navy Nuke, Seabees & 12-Series engineering directly into $110K–$175K trade/grid careers",
  },
]

export const QUICK_MOS_CROSSWALKS: QuickMosCrosswalk[] = [
  {
    code: "17C / 1B4X1 / CTN",
    branch: "Army · Air Force · Navy",
    militaryTitle: "Cyber Operations & C4ISR",
    civilianRole: "Zero-Trust Cyber Architect / SOC Lead",
    salaryRange: "$155K – $225K",
    funding: "DoD COOL / VA VET TEC",
  },
  {
    code: "92A / 88N / 0402",
    branch: "Army · Marines · Navy",
    militaryTitle: "Logistics & Supply Chain",
    civilianRole: "Supply Chain / Operations Director",
    salaryRange: "$112K – $175K",
    funding: "IVMF O2O (100% Free)",
  },
  {
    code: "ETN / EMN / MMN",
    branch: "U.S. Navy Nuclear",
    militaryTitle: "Naval Reactors Operator",
    civilianRole: "Data Center Critical Power / NERC Grid Ops",
    salaryRange: "$128K – $188K",
    funding: "GI Bill / SkillBridge",
  },
  {
    code: "12B / 12W / Seabee",
    branch: "Army · Navy · Air Force",
    militaryTitle: "Combat & Vertical Engineer",
    civilianRole: "Commercial Construction Superintendent",
    salaryRange: "$108K – $165K",
    funding: "Helmets to Hardhats",
  },
  {
    code: "68W / Navy HM / 4N0",
    branch: "Army · Navy · Air Force",
    militaryTitle: "Combat Medic / Corpsman",
    civilianRole: "Paramedic / RN / PA-C Clinical Bridge",
    salaryRange: "$88K – $145K",
    funding: "VR&E (Ch. 31) / GI Bill",
  },
]

export const VETERANS_HOME_FEED_POSTS: Post[] = [
  {
    id: "vet_home_post_skillbridge_2026",
    isUserCreated: false,
    feedCategory: "for_you",
    feedSubCategory: "Veterans & Military Transition",
    professionId: "dod_skillbridge_fellow_transitioning_service",
    professionEnclave: "veterans_military",
    isProfessionTiered: true,
    contentProvenance: "verified_source",
    sourceLabel: "🎖️ Veterans & DoD SkillBridge",
    author: {
      id: "vet_leader_marcus_cole",
      name: "LTC Marcus Cole (U.S. Army Ret.)",
      headline: "Veterans Transition Director · DoD SkillBridge Fellowships, Cleared Cyber & Skilled Trades Pathways",
      avatar: "https://api.dicebear.com/7.x/initials/svg?seed=MC&backgroundColor=065f46",
      connectionDegree: "1st",
    },
    timestamp: "2h ago",
    visibility: "Public",
    postType: "poll",
    content:
      "🎖️ Active-Duty Service Members within 180 days of separation, Guard/Reserve, Military Spouses & Veterans — our weekly ConnectLn Veterans Transition Sprint is LIVE!\n\nThis week's priority tracks:\n• DoD SkillBridge 180-day paid command-approved fellowships (Cyber, Cloud, Aviation A&P, Carpentry, Electrical & Data Center Power)\n• Free MOS / AFSC / NEC-to-Civilian executive resume translation\n• Direct referrals with 40+ veteran-friendly & cleared employers\n\nVote below so our Veteran Mentors prioritize your exact track this week:",
    hashtags: ["#VeteransNetwork", "#DoDSkillBridge", "#MilitaryTransition", "#HiringOurHeroes", "#ConnectLnVeterans"],
    poll: {
      id: "poll_vet_transition_priority",
      question: "Which Veteran activity or resource would help you most on ConnectLn this week?",
      totalVotes: 412,
      timeRemaining: "5 days left",
      options: [
        { id: "opt_sb", text: "🎖️ DoD SkillBridge 180-Day Fellowship placements", votes: 148 },
        { id: "opt_mos", text: "🔄 MOS / AFSC / NEC-to-Civilian Resume & Salary Crosswalk", votes: 112 },
        { id: "opt_sdvosb", text: "🦅 SDVOSB / VOSB Federal GovCon Teaming & RFPs", votes: 89 },
        { id: "opt_trades", text: "🛠️ Helmets to Hardhats · Master Trades & Grid Careers", votes: 63 },
      ],
    },
    stats: {
      likesCount: 286,
      commentsCount: 34,
      repostsCount: 62,
      reactionsBreakdown: { like: 152, celebrate: 68, support: 44, love: 12, insightful: 10, funny: 0 },
    },
    userReaction: null,
    isSaved: false,
    comments: [],
  },
  {
    id: "vet_home_post_sdvosb_govcon",
    isUserCreated: false,
    feedCategory: "for_you",
    feedSubCategory: "SDVOSB & Veteran-Owned Business",
    professionId: "sdvosb_veteran_government_contractor",
    professionEnclave: "veterans_military",
    isProfessionTiered: true,
    contentProvenance: "verified_source",
    sourceLabel: "🦅 SDVOSB & Veteran Founders",
    author: {
      id: "vet_founder_elena_vance",
      name: "CDR Elena Vance (U.S. Navy Vet.)",
      headline: "SBA VetCert SDVOSB Founder · Federal GovCon Prime/Sub Teaming, FAR 19.14 & VetFran Advisor",
      avatar: "https://api.dicebear.com/7.x/initials/svg?seed=EV&backgroundColor=92400e",
      connectionDegree: "2nd",
    },
    timestamp: "4h ago",
    visibility: "Public",
    postType: "standard",
    content:
      "🦅 Veteran-Owned Businesses (SDVOSB & VOSB) — 14 new federal & commercial teaming opportunities just opened for Q4/Q1!\n\nKey highlights for Veteran founders & subcontractors:\n• FAR Part 19.14 sole-source awards up to $5M (services) & $8.5M (manufacturing)\n• VA Vets First priority contracting across Healthcare IT, Facility Construction, HVAC/MEP & Cybersecurity\n• IFA VetFran 10%–50% franchise fee waivers + SBA 7(a) Veteran Advantage financing\n\nOpen the Veterans Network tab to browse verified Prime/Sub teaming partners, capability templates, and the VetFran Franchise Directory.",
    hashtags: ["#SDVOSB", "#VOSB", "#VeteranOwned", "#VetFran", "#GovCon", "#VeteransNetwork"],
    media: {
      type: "image",
      url: "https://images.unsplash.com/photo-1521791136064-7986c2920216?w=1200&auto=format&fit=crop&q=85",
      title: "SDVOSB / VOSB Federal Contracting & Veteran Franchise Teaming Hub",
      description: "SBA VetCert Verification · FAR 19.14 Set-Asides · VetFran Fee Waivers",
      visualStyle: "editorial_podium",
      overlayTitle: "SDVOSB Federal Teaming & Veteran Franchise Pathways",
      overlaySubtitle: "VETERANS NETWORK · SBA VETCERT · VETFRAN",
      mastheadText: "VET",
    },
    stats: {
      likesCount: 214,
      commentsCount: 27,
      repostsCount: 49,
      reactionsBreakdown: { like: 118, celebrate: 48, support: 24, love: 8, insightful: 16, funny: 0 },
    },
    userReaction: null,
    isSaved: false,
    comments: [],
  },
  {
    id: "vet_home_post_trades_nuke_cyber",
    isUserCreated: false,
    feedCategory: "for_you",
    feedSubCategory: "Veteran Trades & Cleared Tech",
    professionId: "veteran_aviation_maritime_nuclear_tech",
    professionEnclave: "veterans_military",
    isProfessionTiered: true,
    contentProvenance: "verified_source",
    sourceLabel: "⚓ Veterans to Trades & Critical Infra",
    author: {
      id: "vet_chief_derrick_holmes",
      name: "MCPO Derrick Holmes (USN Ret.)",
      headline: "Navy Nuclear & Seabees Alumni Mentor · Critical Power Data Centers, Master Trades & FAA A&P Bridge",
      avatar: "https://api.dicebear.com/7.x/initials/svg?seed=DH&backgroundColor=1e3a8a",
      connectionDegree: "1st",
    },
    timestamp: "6h ago",
    visibility: "Public",
    postType: "standard",
    content:
      "⚓ Military Technicians, Seabees, Red Horse, Navy Nuclear Operators & Combat Engineers — your hands-on operational discipline is in historic demand across civilian infrastructure!\n\nTop direct-entry Veteran pathways active right now:\n1. Navy Nuke (ETN/EMN/MMN) → Hyperscale Data Center Critical Power & Substation Ops ($128K–$188K)\n2. Military Aviation Maintenance → FAA Form 8610-2 A&P Airframe & Powerplant sign-off ($105K–$155K)\n3. 12-Series Engineers / Seabees → Master Carpentry, Commercial Electrical, Welding & Project Superintendent ($108K–$165K)\n4. 68W / Corpsman → Accelerated RN, Paramedic & Surgical Tech Clinical Bridges\n\nDrop your MOS/AFSC/Rating in the comments or use our instant MOS Translator in the Veterans card above!",
    hashtags: ["#HelmetsToHardhats", "#NavyNuke", "#VeteransInTrades", "#MilitaryTransition", "#VeteransNetwork"],
    stats: {
      likesCount: 329,
      commentsCount: 41,
      repostsCount: 74,
      reactionsBreakdown: { like: 174, celebrate: 79, support: 46, love: 14, insightful: 16, funny: 0 },
    },
    userReaction: null,
    isSaved: false,
    comments: [],
  },
]
