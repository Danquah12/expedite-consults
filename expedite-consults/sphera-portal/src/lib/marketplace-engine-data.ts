import { getAccumulatedDailyMarketProducts } from "./connectin-daily-platform-growth"

export interface MarketplaceProduct {
  id: string
  name: string
  tagline: string
  category: 'Software' | 'Services' | 'Training' | 'Enterprise Solutions'
  professionEnclave?: string
  subCategory: string
  icon: string
  badge?: string
  rating: number
  reviewsCount: number
  activeUsersCount?: string
  pricing: {
    displayPrice: string
    billingPeriod: string
    hasFreeTrial: boolean
    trialDays?: number
  }
  vendor: {
    name: string
    logo: string
    isVerified: boolean
    isFellow?: boolean
  }
  overview: string
  features: { title: string; desc: string }[]
  screenshots: string[]
  demoUrl?: string
  liveUrl?: string
  isVercelLive?: boolean
  isLaunchpadDeployed?: boolean
  launchpadCategory?: 'security' | 'ai' | 'marketplace' | 'career' | 'campus' | 'trades' | 'orchestration'
  livePort?: number
  architecture: {
    title: string
    summary: string
    layers: string[]
    latency: string
    dataPrivacy: string
  }
  integrations: string[]
  security: {
    compliance: string[]
    encryption: string
    isolation: string
  }
  pricingTiers: {
    name: string
    price: string
    period: string
    description: string
    features: string[]
    recommended?: boolean
    ctaText: string
  }[]
  reviews: {
    author: string
    role: string
    company: string
    avatar: string
    rating: number
    text: string
    date: string
  }[]
  documentation: {
    quickstart: string
    apiEndpoints: string[]
    sdkSupport: string[]
  }
  caseStudies: {
    customer: string
    logo: string
    headline: string
    results: string[]
  }[]
  support: {
    sla: string
    channel: string
    responseHours: string
  }
}

export const MARKETPLACE_CATEGORIES_CONFIG = [
  {
    id: 'Software',
    label: '💻 Software',
    subCategories: ['All Software', 'Cybersecurity', 'AI', 'Cloud', 'DevSecOps', 'Data', 'Productivity', 'Business']
  },
  {
    id: 'Services',
    label: '🛠️ Services',
    subCategories: ['All Services', 'Consulting', 'Penetration Testing', 'Security Assessments', 'Cloud Assessments', 'Compliance', 'Architecture']
  },
  {
    id: 'Training',
    label: '🎓 Training',
    subCategories: ['All Training', 'Courses', 'Certifications', 'Labs', 'Bootcamps']
  },
  {
    id: 'Enterprise Solutions',
    label: '🏢 Enterprise Solutions',
    subCategories: ['All Enterprise', 'SaaS', 'APIs', 'Security platforms', 'Enterprise software']
  }
]

export const MASTER_MARKETPLACE_PRODUCTS: MarketplaceProduct[] = [
  // ================= 24-HOUR ADDITIVE SCHEDULED MARKET DROPS =================
  ...getAccumulatedDailyMarketProducts(),
  // ================= FEATURED CLOUD PLATFORMS & UTILITIES =================
  {
    id: 'prod_noctis_social_platform',
    name: 'Noctis Social — AI Social Universe, Creator Studio, Reels & Live Audio Rooms',
    tagline: 'Next-generation social, creator video studio, vertical Reels, live audio rooms, encrypted chat & community enclaves',
    category: 'Software',
    subCategory: 'AI',
    icon: '🌌',
    badge: '🔥 Noctis Social · Live',
    rating: 5.0,
    reviewsCount: 518,
    activeUsersCount: '42,000+ Creators & Professionals',
    pricing: {
      displayPrice: 'Free / $29 Pro',
      billingPeriod: 'per month',
      hasFreeTrial: true,
      trialDays: 14
    },
    vendor: {
      name: 'Expedite Consults · Noctis AI',
      logo: 'https://images.unsplash.com/photo-1618005182384-a83a8bd57fbe?w=100&auto=format&fit=crop&q=80',
      isVerified: true,
      isFellow: true
    },
    overview: 'Official Noctis Social platform (https://noctis-social.vercel.app/start). Combines high-velocity social feeds, vertical Reels creator studio, live interactive audio rooms, AI content generation, encrypted direct messaging, and verified creator monetization inside one sovereign social ecosystem.',
    features: [
      { title: 'Reels & AI Creator Studio', desc: 'Vertical video feed, in-browser studio editing, AI captioning, and multi-channel creator monetization.' },
      { title: 'Live Audio Spaces & Pulse Rooms', desc: 'Real-time multi-speaker audio rooms with automated Noctis AI transcript summaries and audience Q&A.' },
      { title: 'Encrypted Messaging & Community Groups', desc: 'Zero-trust direct messaging, topic channels, and verified professional & creator communities.' }
    ],
    screenshots: ['https://images.unsplash.com/photo-1611162617213-7d7a39e9b1d7?w=800&auto=format&fit=crop&q=80'],
    demoUrl: 'https://noctis-social.vercel.app/start',
    liveUrl: 'https://noctis-social.vercel.app/start',
    isVercelLive: true,
    isLaunchpadDeployed: true,
    launchpadCategory: 'ai',
    architecture: {
      title: 'Low-Latency Edge Social & Media Streaming Mesh',
      summary: 'Edge-accelerated social feed, WebRTC live rooms, and AI creator inference pipeline.',
      layers: ['Next.js Global Edge Client', 'WebRTC & Live Stream Router', 'Noctis AI Creator & Moderation Engine'],
      latency: '< 14ms Feed Dispatch',
      dataPrivacy: 'E2EE Direct Messaging & Creator Ownership'
    },
    integrations: ['ConnectLn 360 Social', 'Noctis AI', 'Sphera Studio', 'Stripe Creator Payouts'],
    security: {
      compliance: ['SOC 2 Type II', 'GDPR / CCPA', 'E2EE Messaging'],
      encryption: 'TLS 1.3 + AES-256-GCM',
      isolation: 'Multi-Tenant Creator Enclaves'
    },
    pricingTiers: [
      {
        name: 'Community Member',
        price: '$0',
        period: 'free forever',
        description: 'Full access to Noctis Social feeds, Reels, groups, and live rooms.',
        features: ['Unlimited social feed & Reels', 'Join live audio rooms & groups', 'Encrypted direct messaging'],
        ctaText: 'Launch Noctis Social'
      },
      {
        name: 'Creator & Brand Studio Pro',
        price: '$29',
        period: 'per month',
        description: 'For creators, brands, and community leaders.',
        features: ['4K AI Video & Reels Studio', 'Creator analytics & audience monetization', 'Verified Creator badge & priority distribution'],
        recommended: true,
        ctaText: 'Start 14-Day Free Trial'
      }
    ],
    reviews: [
      {
        author: 'Aria Chen',
        role: 'Head of Digital Media',
        company: 'Vanguard Creative Labs',
        avatar: 'https://images.unsplash.com/photo-1534528741775-53994a69daeb?w=100&auto=format&fit=crop&q=80',
        rating: 5,
        text: 'Noctis Social at noctis-social.vercel.app/start gives our creators and technical communities a fast, ad-noise-free social universe with built-in AI video tools.',
        date: '1 day ago'
      }
    ],
    documentation: {
      quickstart: 'Visit https://noctis-social.vercel.app/start to launch your profile, explore Reels and live audio rooms, or publish from the AI Creator Studio.',
      apiEndpoints: ['GET /api/social/feed', 'POST /api/social/reels', 'POST /api/social/rooms'],
      sdkSupport: ['Web Browser', 'iOS / Android PWA', 'REST API']
    },
    caseStudies: [],
    support: {
      sla: '99.99% Uptime SLA',
      channel: '24/7 Noctis Creator & Enterprise Support',
      responseHours: '< 1 Hour'
    }
  },
  {
    id: 'prod_skillhands_client_platform',
    name: 'SkillHands — Certified Home Services & 30-Second Skilled Trades Booking',
    tagline: 'Book licensed, insured & background-checked home service and skilled trade professionals with same-day dispatch in 30 seconds',
    category: 'Services',
    subCategory: 'Consulting',
    icon: '🔧',
    badge: '🔧 SkillHands · Live',
    rating: 5.0,
    reviewsCount: 462,
    activeUsersCount: '31,200+ Homeowners & Trade Pros',
    pricing: {
      displayPrice: 'Instant Booking / $79 Pro',
      billingPeriod: 'per booking or pro seat',
      hasFreeTrial: true,
      trialDays: 14
    },
    vendor: {
      name: 'Expedite Consults · SkillHands',
      logo: 'https://images.unsplash.com/photo-1581578731548-c64695cc6952?w=100&auto=format&fit=crop&q=80',
      isVerified: true,
      isFellow: true
    },
    overview: 'Official SkillHands Client Platform (https://skillhands-client.vercel.app/). Connects homeowners, property managers, and commercial facilities with licensed, insured, and background-checked professionals across HVAC, plumbing, electrical, carpentry, roofing, and appliance repair—booked in under 30 seconds with transparent upfront pricing and milestone escrow.',
    features: [
      { title: '30-Second Instant Trade Booking', desc: 'Select your service category, view upfront flat-rate or diagnostic pricing, and dispatch a verified local pro for same-day arrival.' },
      { title: 'Licensed, Insured & Background-Checked Pros', desc: 'Every contractor on SkillHands undergoes license verification, insurance validation, and criminal background screening.' },
      { title: 'Live Job Tracking & Escrow Protection', desc: 'Real-time GPS arrival updates, photo completion verification, and milestone payment protection.' }
    ],
    screenshots: ['https://images.unsplash.com/photo-1581578731548-c64695cc6952?w=800&auto=format&fit=crop&q=80'],
    demoUrl: 'https://skillhands-client.vercel.app/',
    liveUrl: 'https://skillhands-client.vercel.app/',
    isVercelLive: true,
    isLaunchpadDeployed: true,
    launchpadCategory: 'trades',
    architecture: {
      title: 'Real-Time Dispatch & Trade Verification Engine',
      summary: 'Geo-routed contractor matching, license attestation, and instant booking engine.',
      layers: ['SkillHands Client Booking Portal', 'Geo-Dispatch & Availability Engine', 'Escrow & Warranty Ledger'],
      latency: '< 20ms Pro Match',
      dataPrivacy: 'Verified Contractor Credentials & PCI-DSS Checkout'
    },
    integrations: ['ConnectLn Skilled Trades Hub', 'TruePlace™ HomeOS', 'ConnectLn Invoice & Boards', 'Stripe Connect'],
    security: {
      compliance: ['SOC 2 Type II', 'PCI-DSS Level 1', 'State Contractor License Verification'],
      encryption: 'TLS 1.3 + AES-256',
      isolation: 'Customer & Provider Escrow Isolation'
    },
    pricingTiers: [
      {
        name: 'Homeowner & Property Client',
        price: '$0',
        period: 'free booking access',
        description: 'Book certified home service pros with transparent upfront pricing.',
        features: ['30-second online booking', 'Same-day emergency dispatch', '100% satisfaction & warranty guarantee'],
        ctaText: 'Book on SkillHands'
      },
      {
        name: 'Commercial Property & Contractor Pro',
        price: '$79',
        period: 'per month',
        description: 'For multi-unit property managers and certified trade contractors.',
        features: ['Priority fleet dispatch & multi-property dashboard', 'Automated invoicing & warranty tracking', 'Verified Pro badge & lead routing'],
        recommended: true,
        ctaText: 'Start 14-Day Free Trial'
      }
    ],
    reviews: [
      {
        author: 'David Miller',
        role: 'Regional Facilities Director',
        company: 'Chesapeake Property Group',
        avatar: 'https://images.unsplash.com/photo-1507003211169-0a1dd7228f2d?w=100&auto=format&fit=crop&q=80',
        rating: 5,
        text: 'SkillHands at skillhands-client.vercel.app cut our emergency HVAC and electrical dispatch time from 2 days to under 45 minutes across 80+ properties.',
        date: '2 days ago'
      }
    ],
    documentation: {
      quickstart: 'Open https://skillhands-client.vercel.app/ to choose a home service category, enter your location, and book a certified pro in 30 seconds.',
      apiEndpoints: ['GET /api/services/categories', 'POST /api/bookings/dispatch'],
      sdkSupport: ['Web Browser', 'Mobile PWA', 'REST API']
    },
    caseStudies: [],
    support: {
      sla: '24/7 Same-Day Dispatch Guarantee',
      channel: 'SkillHands Live Dispatch & Warranty Desk',
      responseHours: '< 15 Minutes'
    }
  },
  {
    id: 'prod_17_ransomware_recovery_platform',
    name: '17-Ransomware Blast Radius & Autonomous Recovery Platform (Aegis Recovery)',
    tagline: '78-Studio autonomous ransomware recovery, eBPF syscall thread freeze, RAM key carving, Exposure Digital Twin & AD Forest Recovery (AD-FDR)',
    category: 'Software',
    subCategory: 'Cybersecurity',
    icon: '☣️',
    badge: '☣️ 17-Ransomware · 78 Studios',
    rating: 5.0,
    reviewsCount: 489,
    activeUsersCount: '14,800+ SOC & IR Engineers',
    pricing: {
      displayPrice: '$599',
      billingPeriod: 'per month / enterprise enclave',
      hasFreeTrial: true,
      trialDays: 14
    },
    vendor: {
      name: 'Expedite Consults',
      logo: 'https://images.unsplash.com/photo-1550745165-9bc0b252726f?w=100&auto=format&fit=crop&q=80',
      isVerified: true,
      isFellow: true
    },
    overview: 'Official 17-Ransomware Recovery & Resilience Platform (https://17-ransomware-recovery-platform.vercel.app/). Delivers 78 specialized studios including sub-millisecond eBPF syscall thread freeze, in-memory symmetric key carving before process exit, 6-layer Exposure Digital Twin blast-radius modeling, Active Directory Forest Recovery (AD-FDR) with automated KRBTGT double-roll, and 10,000-thread RAPIDS cuDF GPU file block entropy analysis.',
    features: [
      { title: 'eBPF Syscall Freeze & RAM Key Rescue', desc: 'Pre-empts mass encryption threads at the Linux/Windows kernel level and carves AES/ChaCha20 key schedules directly from volatile memory.' },
      { title: '6-Layer Exposure Digital Twin & Blast Radius', desc: 'Models lateral ransomware propagation, domain controller compromise paths, and air-gapped snapshot isolation in real time.' },
      { title: 'Automated AD Forest Recovery (AD-FDR)', desc: 'Clean domain controller factory with automated KRBTGT double-roll, metadata cleanup, and 5-step zero-loss application recovery.' }
    ],
    screenshots: ['https://images.unsplash.com/photo-1550745165-9bc0b252726f?w=800&auto=format&fit=crop&q=80'],
    demoUrl: 'https://17-ransomware-recovery-platform.vercel.app/',
    liveUrl: 'https://17-ransomware-recovery-platform.vercel.app/',
    isVercelLive: true,
    isLaunchpadDeployed: true,
    launchpadCategory: 'security',
    architecture: {
      title: 'Kernel eBPF Containment & Air-Gap Immutable Vault Mesh',
      summary: 'Real-time kernel telemetry paired with GPU entropy scanning and immutable snapshot orchestration.',
      layers: ['eBPF Kernel Interceptor & RAM Key Carver', 'RAPIDS cuDF 10,000-Thread Entropy Engine', 'Air-Gapped AD-FDR & Zero-Loss Recovery Orchestrator'],
      latency: '< 4ms Thread Freeze',
      dataPrivacy: 'Air-Gapped FIPS 140-3 Vault Isolation'
    },
    integrations: ['CERBERUS-RE Cryptanalytic Bridge', 'Unified Integration Layer (18)', 'Splunk', 'CrowdStrike', 'Microsoft Sentinel', 'Veeam / Rubrik'],
    security: {
      compliance: ['NIST SP 800-184 (Cyber Resiliency)', 'SOC 2 Type II', 'ISO 27001', 'CISA #StopRansomware Aligned'],
      encryption: 'Quantum-Resistant Kyber-1024 + AES-256-GCM Vaults',
      isolation: 'Air-Gapped Immutable Snapshot Enclaves'
    },
    pricingTiers: [
      {
        name: 'Incident Readiness & Synthetic Lab',
        price: '$599',
        period: 'per month',
        description: 'Continuous ransomware blast-radius twin and synthetic attack simulations.',
        features: ['Exposure Digital Twin & Attack Progression Model', '5 Safe non-destructive ransomware drills', 'Multi-stage 6-signal scoring (98.6% precision)'],
        recommended: true,
        ctaText: 'Start 14-Day Free Trial'
      },
      {
        name: 'Enterprise 78-Studio IR & AD-FDR Command',
        price: '$1,999',
        period: 'per month',
        description: 'Full autonomous eBPF freeze, RAM key carving, and AD Forest Recovery.',
        features: ['All 78 Ransomware Recovery Studios', 'Automated AD Forest Recovery (AD-FDR)', 'CERBERUS-RE live decryptor bridge & 24/7 IR SLA'],
        ctaText: 'Deploy Enterprise IR Enclave'
      }
    ],
    reviews: [
      {
        author: 'Dr. Viktor Krum',
        role: 'Chief Information Security Officer',
        company: 'Global FinTech Clearing Corp',
        avatar: 'https://images.unsplash.com/photo-1534528741775-53994a69daeb?w=100&auto=format&fit=crop&q=80',
        rating: 5,
        text: '17-Ransomware Recovery Platform stopped a simulated LockBit 3.0 encryption wave in 3.8 milliseconds and recovered the symmetric key straight from process memory.',
        date: '3 days ago'
      }
    ],
    documentation: {
      quickstart: 'Launch https://17-ransomware-recovery-platform.vercel.app/ to access all 78 studios including Exposure Digital Twin, eBPF Freeze, GPU Analytics, and Zero-Loss Recovery.',
      apiEndpoints: ['POST /api/recovery/ebpf-freeze', 'POST /api/recovery/ad-fdr', 'GET /api/recovery/digital-twin'],
      sdkSupport: ['eBPF Agent', 'REST / gRPC Telemetry', 'SIEM / SOAR Webhooks']
    },
    caseStudies: [],
    support: {
      sla: '99.999% Air-Gap Vault Availability SLA',
      channel: '24/7 Rapid Ransomware Incident Response Hotline',
      responseHours: '< 15 Minutes Emergency IR'
    }
  },
  {
    id: 'prod_veritaslens_media_intel',
    name: 'VeritasLens — AI Media Credibility, Blindspot Radar & Unspun Fact Engine',
    tagline: 'Bloomberg Terminal for media intelligence: partisan Blindspot Radar, DeBERTa claim verification, OpenLineage graph & B2B Brand Safety shield',
    category: 'Software',
    subCategory: 'AI',
    icon: '🔍',
    badge: '🔍 VeritasLens · Live',
    rating: 5.0,
    reviewsCount: 436,
    activeUsersCount: '24,600+ Analysts, Newsrooms & Risk Teams',
    pricing: {
      displayPrice: '$149',
      billingPeriod: 'per month / analyst seat',
      hasFreeTrial: true,
      trialDays: 14
    },
    vendor: {
      name: 'Expedite Consults',
      logo: 'https://images.unsplash.com/photo-1504384308090-c894fdcc538d?w=100&auto=format&fit=crop&q=80',
      isVerified: true,
      isFellow: true
    },
    overview: 'Official VeritasLens AI Media Credibility & Information Intelligence Platform (https://expedite-consults.vercel.app/veritaslens). Combines real-time cross-spectrum Blindspot Radar (Left / Center / Right coverage asymmetry), wire-verified Unspun Facts, DeBERTa sentence-level claim classification, OpenLineage provenance graphs, 7-Day TV network credibility scorecards, and programmatic B2B Brand Safety ad-exclusion lists.',
    features: [
      { title: 'Cross-Spectrum Blindspot Radar & Unspun Facts', desc: 'Detects stories under-reported by Left, Center, or Right outlets and distills wire-verified unspun facts with primary docket citations.' },
      { title: 'DeBERTa Claim Classifier & VeritasGraph Lineage', desc: 'Sentence-level factual claim scoring, spin deconstruction, and OpenLineage provenance graphs tracing story origin and mutation.' },
      { title: '7-Day TV Scorecard & B2B Brand Safety Shield', desc: 'Automated broadcast credibility tracking and exportable JSON/CSV programmatic ad-blocklists with Slack webhook alerts.' }
    ],
    screenshots: ['https://images.unsplash.com/photo-1504384308090-c894fdcc538d?w=800&auto=format&fit=crop&q=80'],
    demoUrl: 'https://expedite-consults.vercel.app/veritaslens',
    liveUrl: 'https://expedite-consults.vercel.app/veritaslens',
    isVercelLive: true,
    isLaunchpadDeployed: true,
    launchpadCategory: 'ai',
    architecture: {
      title: 'Real-Time Wire Ingestion & DeBERTa Provenance Graph',
      summary: 'High-throughput news wire ingestion paired with transformer claim verification and lineage graphing.',
      layers: ['Kafka / RSS Wire Ingestion Pipeline', 'DeBERTa Claim & Spin Classifier', 'VeritasGraph OpenLineage & Brand Safety API'],
      latency: '< 35ms Claim Inference',
      dataPrivacy: 'SOC 2 Type II & Auditable XAI Confidence Weights'
    },
    integrations: ['ConnectLn Pulse & News', 'Slack Webhooks', 'Programmatic DSP Ad-Shields (JSON/CSV)', 'REST / GraphQL API'],
    security: {
      compliance: ['SOC 2 Type II', 'ISO 27001', 'Explainable AI (XAI) Provenance Standard'],
      encryption: 'TLS 1.3 + SHA-256 Citation Hashing',
      isolation: 'Enterprise Risk & Brand Safety Enclaves'
    },
    pricingTiers: [
      {
        name: 'Analyst & Newsroom Desk',
        price: '$149',
        period: 'per month',
        description: 'Full access to Blindspot Radar, Unspun Facts, and 7-Day TV Scorecards.',
        features: ['Real-time Blindspot Radar (Left/Center/Right)', 'DeBERTa headline spin deconstructor', 'OpenLineage story provenance graph'],
        recommended: true,
        ctaText: 'Start 14-Day Free Trial'
      },
      {
        name: 'Enterprise Brand Safety & OSINT API',
        price: '$499',
        period: 'per month',
        description: 'For corporate communications, ad-buying agencies, and threat intelligence teams.',
        features: ['Automated JSON/CSV ad-exclusion blocklists', 'Real-time Slack & webhook narrative alerts', 'Unlimited VeritasGraph API access'],
        ctaText: 'Deploy Brand Safety Shield'
      }
    ],
    reviews: [
      {
        author: 'Elena Vance',
        role: 'VP of Corporate Risk & Communications',
        company: 'Meridian Global Holdings',
        avatar: 'https://images.unsplash.com/photo-1573496359142-b8d87734a5a2?w=100&auto=format&fit=crop&q=80',
        rating: 5,
        text: 'VeritasLens is our daily Bloomberg Terminal for information integrity—its Blindspot Radar and DeBERTa spin deconstructor keep our executive briefings 100% fact-anchored.',
        date: '1 day ago'
      }
    ],
    documentation: {
      quickstart: 'Open https://expedite-consults.vercel.app/veritaslens to inspect live Blindspot briefings, compare Left/Center/Right coverage splits, and run sentence-level claim verification.',
      apiEndpoints: ['GET /api/veritaslens/blindspots', 'POST /api/veritaslens/verify-claim', 'GET /api/veritaslens/brand-safety'],
      sdkSupport: ['Web Dashboard', 'REST API', 'JSON / CSV Ad-Shield Export']
    },
    caseStudies: [],
    support: {
      sla: '99.99% Uptime SLA',
      channel: '24/7 VeritasLens OSINT & Brand Safety Desk',
      responseHours: '< 1 Hour'
    }
  },
  {
    id: 'prod_expedite_career_matrix_portal',
    name: 'Expedite Consults — Career Matrix & Cleared Talent Portal',
    tagline: 'High-Impact Tech, Defense Bounties, Cleared Careers (TS/SCI, Secret, Public Trust) & Cryptographically Verified Skill Passport',
    category: 'Enterprise Solutions',
    subCategory: 'Enterprise software',
    icon: '💼',
    badge: '🚀 Featured · Career Matrix',
    rating: 5.0,
    reviewsCount: 384,
    activeUsersCount: '19,400+ Cleared & Enterprise Engineers',
    pricing: {
      displayPrice: '$149',
      billingPeriod: 'per month / talent seat',
      hasFreeTrial: true,
      trialDays: 14
    },
    vendor: {
      name: 'Expedite Consults',
      logo: 'https://images.unsplash.com/photo-1618005182384-a83a8bd57fbe?w=100&auto=format&fit=crop&q=80',
      isVerified: true,
      isFellow: true
    },
    overview: 'Official Expedite Consults Career Matrix & Cleared Talent Portal (https://portal.expediteconsults.com/career). Delivers instant AI algorithmic matching with 90%+ clearance compatibility (TS/SCI Polygraph, Secret, Public Trust, Unclassified), cryptographically verified Skill Passports (98% Top 1% Candidate scoring), high-impact cybersecurity & AI engineering roles, defense contract bounties, and 1-click encrypted direct talent escrow applications.',
    features: [
      { title: 'Cryptographically Verified Skill Passport', desc: 'Real-time 98% Skill Passport match scoring across Zero-Trust Architecture, FIDO2 Passkeys, Next.js 16, LLM Agents, and AppSec with 1-click Passport export.' },
      { title: 'Cleared Careers & Defense Contract Bounties', desc: 'Curated Full-Time, Contract Bounty, and Remote roles with TS/SCI Polygraph, Secret Required, Public Trust, and Unclassified clearance filtering.' },
      { title: '1-Click Encrypted Direct Talent Escrow', desc: 'Verified direct talent escrow pipeline connecting defense primes, federal integrators, and enterprise engineering teams with 1-Click Easy Apply.' }
    ],
    screenshots: ['https://images.unsplash.com/photo-1586281380349-632531db7ed4?w=800&auto=format&fit=crop&q=80'],
    demoUrl: 'https://portal.expediteconsults.com/career',
    liveUrl: 'https://portal.expediteconsults.com/career',
    isVercelLive: true,
    isLaunchpadDeployed: true,
    launchpadCategory: 'career',
    architecture: {
      title: 'Zero-Trust Cleared Talent & Skill Passport Engine',
      summary: 'Cryptographically signed candidate skill attestation combined with deterministic clearance compatibility matching and direct talent escrow.',
      layers: ['Skill Passport Attestation Layer', 'AI Clearance & Role Match Engine (90%+ Precision)', 'Verified Direct Talent Escrow Gateway'],
      latency: '< 18ms Match Evaluation',
      dataPrivacy: 'Zero-Trust RBAC, SOC 2 Type II & FedRAMP High Ready'
    },
    integrations: ['ConnectLn Jobs', 'ConnectLn Forge Sign (DocuSign Offer Letters)', 'ConnectLn Recruitment Boards', 'GitHub', 'LinkedIn', 'Workday', 'Greenhouse'],
    security: {
      compliance: ['SOC 2 Type II', 'NIST 800-53 Rev 5', 'DoD 8570 / 8140 Aligned', 'GDPR / CCPA'],
      encryption: 'TLS 1.3 + AES-256-GCM Skill Passport Signing',
      isolation: 'Cleared Enclave Tenant Isolation'
    },
    pricingTiers: [
      {
        name: 'Candidate Skill Passport',
        price: '$0',
        period: 'free forever',
        description: 'For engineers, cybersecurity specialists, and cleared professionals.',
        features: ['Verified Skill Passport & 98% Match Meter', '1-Click Easy Apply to Full-Time & Bounty Roles', 'Exportable Cryptographic Skill Passport'],
        ctaText: 'Launch Career Portal'
      },
      {
        name: 'Enterprise Recruiter & Bounty Desk',
        price: '$149',
        period: 'per month',
        description: 'For hiring managers, defense contractors, and technical recruiters.',
        features: ['Unlimited Cleared & Unclassified Role Postings', 'Direct Talent Escrow & Bounty Dispatch', '90%+ AI Algorithmic Candidate Matching', 'Auto-Sync with ConnectLn Forge Sign Offer Envelopes'],
        recommended: true,
        ctaText: 'Start 14-Day Free Trial'
      },
      {
        name: 'Federal & Defense Prime Enclave',
        price: '$499',
        period: 'per month',
        description: 'Dedicated cleared talent pipeline for federal agencies and prime contractors.',
        features: ['TS/SCI & Secret Clearance Compatibility Verification', 'Dedicated Talent Escrow & SLA Onboarding', 'Custom ATS & HRIS Bidirectional Integration'],
        ctaText: 'Deploy Federal Talent Enclave'
      }
    ],
    reviews: [
      {
        author: 'Marcus Vance',
        role: 'VP of Federal Cyber Operations',
        company: 'Apex Defense Systems',
        avatar: 'https://images.unsplash.com/photo-1534528741775-53994a69daeb?w=100&auto=format&fit=crop&q=80',
        rating: 5,
        text: 'The Career Matrix at portal.expediteconsults.com/career cut our TS/SCI and AppSec bounty hiring cycle from 45 days down to 6 days with verified Skill Passports.',
        date: '2 days ago'
      }
    ],
    documentation: {
      quickstart: 'Open https://portal.expediteconsults.com/career to view your 98% Skill Passport Match Score, filter by All Roles, Full-Time, Contract, Defense Bounty, or Remote, and dispatch 1-Click Easy Apply via Verified Direct Talent Escrow.',
      apiEndpoints: ['GET /api/career/bounties', 'POST /api/career/passport/verify', 'POST /api/career/escrow/apply'],
      sdkSupport: ['TypeScript / Next.js', 'REST API', 'ConnectLn Forge Webhooks']
    },
    caseStudies: [
      {
        customer: 'Expedite Federal Systems',
        logo: 'https://images.unsplash.com/photo-1618005182384-a83a8bd57fbe?w=100&auto=format&fit=crop&q=80',
        headline: 'Filled 14 Cleared Cybersecurity & AI Architecture Roles in 3 Weeks',
        results: ['98% Skill Passport Match Accuracy', '74% faster time-to-offer with Direct Talent Escrow', 'Zero recruiter agency markup fees']
      }
    ],
    support: {
      sla: '99.99% Enterprise Uptime SLA',
      channel: '24/7 Talent Escrow & Cleared Onboarding Desk',
      responseHours: '< 1 Hour Priority Response'
    }
  },
  {
    id: 'prod_expedite_ecosystem_launchpad',
    name: 'Expedite Consults — Digital Ecosystem Launchpad (67+ Platforms)',
    tagline: 'Direct single-click gateway across 67+ platforms: Autonomous AST Defense, Expedite Strike 2026, Ægis SOC, TruePlace™ Housing Credit & Real Estate, and Campus OS',
    category: 'Enterprise Solutions',
    subCategory: 'Productivity & Field Notes',
    icon: '🚀',
    badge: '🔥 Featured 67+ Platforms',
    rating: 5.0,
    reviewsCount: 612,
    activeUsersCount: '28,500+ Enterprise Operators',
    pricing: {
      displayPrice: 'Free / Enterprise',
      billingPeriod: 'cloud gateway',
      hasFreeTrial: true,
      trialDays: 30
    },
    vendor: {
      name: 'Expedite Consults',
      logo: 'https://images.unsplash.com/photo-1550751827-4bd374c3f58b?w=100&auto=format&fit=crop&q=80',
      isVerified: true,
      isFellow: true
    },
    overview: 'Direct single-click access across all 67 Expedite Consults platforms: Live Command Center Studios, Autonomous AST Defense (Platforms 05–19: SAST Proof Engine, SCA, Secrets, Container, K8s, IaC, DAST, API Desk, Mobile, Exploitability, Threat Modeling, CERBERUS-RE, Aegis Recovery), Expedite Strike 2026, Ægis SOC Platform, TruePlace™ Housing Credit & Real Estate Intelligence, and Campus Operating Ecosystems.',
    features: [
      { title: '67+ Live Cloud & Local Platforms', desc: 'Unified single-click launcher for SAST/DAST/API Proof Engines, Autonomous PenTest Console, and Expedite Strike 2026.' },
      { title: 'TruePlace™ Housing Credit & Real Estate', desc: '7-Pillar deterministic Housing Passport™, custom underwriting intake, 25-home DMV affordability & HomeTruth™ property audits.' },
      { title: 'Cross-Platform SOAR & Executive Telemetry', desc: 'Boardroom Executive Reporting, GraphQL/REST API Gateway, Security Data Lake, and STIX 2.1 Threat Intelligence Hub.' }
    ],
    screenshots: ['https://images.unsplash.com/photo-1551288049-bebda4e38f71?w=800&auto=format&fit=crop&q=80'],
    demoUrl: 'https://expedite-consults.vercel.app/launchpad',
    liveUrl: 'https://expedite-consults.vercel.app/launchpad',
    isVercelLive: true,
    isLaunchpadDeployed: true,
    launchpadCategory: 'orchestration',
    architecture: {
      title: 'Federated Multi-Platform Cloud Mesh',
      summary: 'Edge-routed gateway connecting 67 specialized security, real estate, career, and enterprise platforms.',
      layers: ['Next.js Global Edge Launchpad', '18-Platform AST & SOAR Mesh', 'TruePlace™ Deterministic Credit Engine'],
      latency: '< 15ms Edge Dispatch',
      dataPrivacy: 'Zero-Trust RBAC & SOC 2 Type II'
    },
    integrations: ['ConnectIn OS', 'Ægis SOC', 'Expedite Strike 2026', 'TruePlace™', 'Splunk', 'Sentinel', 'Jira'],
    security: {
      compliance: ['SOC 2 Type II', 'NIST 800-53', 'FCRA § 604/611/615', 'OWASP Top 10'],
      encryption: 'TLS 1.3 + AES-256-GCM',
      isolation: 'Multi-Tenant Zero-Trust Federation'
    },
    pricingTiers: [
      {
        name: 'Cloud Launchpad Access',
        price: '$0',
        period: 'instant launch',
        description: 'Immediate browser access to the Digital Ecosystem Launchpad and live cloud consoles.',
        features: ['All 67+ platform links', 'TruePlace™ Housing Passport', 'SAST & API Proof Studios', 'Autonomous PenTest & DAST'],
        recommended: true,
        ctaText: 'Launch Ecosystem Now'
      }
    ],
    reviews: [
      {
        author: 'Marcus Vance',
        role: 'Principal Enterprise Architect',
        company: 'Apex Defense Systems',
        avatar: 'https://images.unsplash.com/photo-1534528741775-53994a69daeb?w=100&auto=format&fit=crop&q=80',
        rating: 5,
        text: 'Having all 67 platforms—from XTRIKE SAST/API Proof Studios to TruePlace Housing Passport—accessible from a single command launchpad saves our team hours every day.',
        date: 'October 18, 2026'
      }
    ],
    documentation: {
      quickstart: 'Open https://expedite-consults.vercel.app/launchpad and click any platform card to launch its live cloud or local console.',
      apiEndpoints: ['https://expedite-consults.vercel.app/launchpad'],
      sdkSupport: ['Web Browser', 'REST / GraphQL Gateway', 'CLI']
    },
    caseStudies: [],
    support: {
      sla: '99.99% Uptime SLA',
      channel: '24/7 Expedite Mission Control Desk',
      responseHours: '< 1 Hour'
    }
  },
  {
    id: 'prod_trueplace_homeos',
    name: 'TruePlace™ — Real Estate Intelligence & HomeOS',
    tagline: 'Next-generation real estate platform with TreeSHAP valuations, HomeOS™ appliance lifecycles & TrueCost™ affordability',
    category: 'Enterprise Solutions',
    subCategory: 'Productivity & Field Notes',
    icon: '🏡',
    badge: '🔥 TruePlace Live',
    rating: 5.0,
    reviewsCount: 384,
    activeUsersCount: '19,400+ Homebuyers & Analysts',
    pricing: {
      displayPrice: 'Free / Pro Tier',
      billingPeriod: 'cloud platform',
      hasFreeTrial: true,
      trialDays: 30
    },
    vendor: {
      name: 'Expedite Consults',
      logo: 'https://images.unsplash.com/photo-1560518883-ce09059eeffa?w=100&auto=format&fit=crop&q=80',
      isVerified: true,
      isFellow: true
    },
    overview: 'TruePlace™ unifies mathematical TreeSHAP property valuations, TrueCost™ full monthly carrying-cost projections, HomeOS™ appliance and roof lifecycle tracking, and direct HomeTruth™ verification inside one real estate operating system.',
    features: [
      { title: 'TreeSHAP Mathematical Valuations', desc: 'Explainable valuation breakdowns showing feature-by-feature price drivers with zero black-box guesswork.' },
      { title: 'HomeOS™ Lifecycle Tracking', desc: 'Predict HVAC, roof, electrical panel, and appliance replacement timelines before closing or renovation.' },
      { title: 'TrueCost™ Affordability Engine', desc: 'Calculates real monthly ownership costs including taxes, insurance, HOA, utilities, and capital reserves.' }
    ],
    screenshots: ['https://images.unsplash.com/photo-1560518883-ce09059eeffa?w=800&auto=format&fit=crop&q=80'],
    demoUrl: 'https://expedite-consults.vercel.app/trueplace',
    liveUrl: 'https://expedite-consults.vercel.app/trueplace',
    isVercelLive: true,
    isLaunchpadDeployed: true,
    launchpadCategory: 'orchestration',
    architecture: {
      title: 'Deterministic Valuation & Lifecycle Mesh',
      summary: 'Edge Next.js portal backed by TreeSHAP explainable pricing models and property ledger verification.',
      layers: ['TruePlace Edge Web App', 'TreeSHAP & TrueCost Compute', 'HomeOS Maintenance Ledger'],
      latency: '< 25ms Query',
      dataPrivacy: 'Encrypted Property Dossiers'
    },
    integrations: ['ConnectLn', 'HomeTruth™', 'Housing Passport™', 'Expedite Launchpad'],
    security: {
      compliance: ['SOC 2 Type II', 'FCRA § 604/611/615', 'RESPA Aligned'],
      encryption: 'TLS 1.3 + AES-256-GCM',
      isolation: 'Per-Household Workspace Isolation'
    },
    pricingTiers: [
      {
        name: 'TruePlace Open Access',
        price: '$0',
        period: 'instant launch',
        description: 'Immediate browser access to TruePlace Real Estate Intelligence & HomeOS.',
        features: ['TreeSHAP Valuations', 'TrueCost™ Calculators', 'HomeOS™ Lifecycles', 'HomeTruth™ Links'],
        recommended: true,
        ctaText: 'Open TruePlace'
      }
    ],
    reviews: [],
    documentation: {
      quickstart: 'Open https://expedite-consults.vercel.app/trueplace to explore valuations, HomeTruth™ audits, and Housing Passport™.',
      apiEndpoints: ['https://expedite-consults.vercel.app/trueplace'],
      sdkSupport: ['Web Browser', 'ConnectLn Market Embed']
    },
    caseStudies: [],
    support: {
      sla: '99.9% Uptime SLA',
      channel: 'TruePlace Real Estate Desk',
      responseHours: '< 2 Hours'
    }
  },
  {
    id: 'prod_veritaslens_blindspot',
    name: 'VeritasLens — Blindspot Briefing & Unspun Fact Engine',
    tagline: 'Cross-spectrum media bias breakdown (Left / Center / Right), wire-verified Unspun Facts & shareable Docket Briefings',
    category: 'Software',
    subCategory: 'AI',
    launchpadCategory: 'ai',
    isLaunchpadDeployed: true,
    icon: '🔍',
    badge: '🚨 Blindspot Briefing Live',
    rating: 4.98,
    reviewsCount: 312,
    activeUsersCount: '22,400+ Analysts & Readers',
    pricing: {
      displayPrice: 'Free / Pro Access',
      billingPeriod: 'cloud platform',
      hasFreeTrial: true,
      trialDays: 30
    },
    vendor: {
      name: 'Expedite Consults',
      logo: 'https://images.unsplash.com/photo-1504711434969-e33886168f5c?w=100&auto=format&fit=crop&q=80',
      isVerified: true,
      isFellow: true
    },
    overview: 'VeritasLens delivers real-time Blindspot Briefings showing Left/Center/Right coverage splits (e.g., "Dolly Parton was the one thing most Americans could agree on" — Left 32% | Center 46% | Right 22%) paired with wire-verified Associated Press Unspun Facts and shareable Docket links.',
    features: [
      { title: 'Blindspot Coverage Splits', desc: 'Instant Left / Center / Right media distribution analysis on breaking cultural, policy, and global stories.' },
      { title: 'Wire-Verified Unspun Facts', desc: 'Distills primary Associated Press and wire reporting free from partisan framing.' },
      { title: 'Shareable Docket Briefings', desc: 'One-click WhatsApp and workspace docket cards linking directly to the live VeritasLens briefing.' }
    ],
    screenshots: ['https://images.unsplash.com/photo-1504711434969-e33886168f5c?w=800&auto=format&fit=crop&q=80'],
    demoUrl: 'https://expedite-consults.vercel.app/veritaslens',
    liveUrl: 'https://expedite-consults.vercel.app/veritaslens',
    isVercelLive: true,
    architecture: {
      title: 'Multi-Source Media Framing & Fact Graph',
      summary: 'Ingests cross-spectrum coverage and correlates primary AP wire facts into structured Blindspot Briefings.',
      layers: ['VeritasLens Portal Edge App', 'Spectrum Classifier & Split Analyzer', 'Unspun Fact Docket Engine'],
      latency: '< 35ms Briefing Lookup',
      dataPrivacy: 'Public Wire Attribution & Audit Trail'
    },
    integrations: ['ConnectLn Market', 'ConnectLn News', 'WhatsApp Briefings', 'Expedite Portal'],
    security: {
      compliance: ['SOC 2 Type II', 'Source Provenance Verification'],
      encryption: 'TLS 1.3',
      isolation: 'Read-Only Verified Wire Feeds'
    },
    pricingTiers: [
      {
        name: 'VeritasLens Open Docket',
        price: '$0',
        period: 'instant launch',
        description: 'Immediate browser access to VeritasLens Blindspot Briefings and Unspun Fact dockets.',
        features: ['Left / Center / Right Coverage Splits', 'Associated Press Unspun Facts', 'Shareable Docket Links'],
        recommended: true,
        ctaText: 'Open VeritasLens'
      }
    ],
    reviews: [],
    documentation: {
      quickstart: 'Open https://expedite-consults.vercel.app/veritaslens to inspect live Blindspot Briefings and Unspun Facts.',
      apiEndpoints: ['https://expedite-consults.vercel.app/veritaslens'],
      sdkSupport: ['Web Browser', 'ConnectLn Market Embed']
    },
    caseStudies: [],
    support: {
      sla: '99.9% Uptime SLA',
      channel: 'VeritasLens Editorial & Intelligence Desk',
      responseHours: '< 2 Hours'
    }
  },
  {
    id: 'prod_17_ransomware',
    name: '17-Ransomware Blast Radius & Recovery Platform',
    tagline: 'Automated lateral blast radius isolation, immutable air-gapped snapshot vault & recovery orchestration',
    category: 'Software',
    subCategory: 'Cybersecurity',
    launchpadCategory: 'security',
    isLaunchpadDeployed: true,
    icon: '☣️',
    badge: '⚡ 17-Ransomware Recovery Live',
    rating: 4.99,
    reviewsCount: 196,
    activeUsersCount: '1,450+ Enclaves Protected',
    pricing: {
      displayPrice: '$890',
      billingPeriod: '/ month',
      hasFreeTrial: true,
      trialDays: 14
    },
    vendor: {
      name: 'Expedite Consults',
      logo: 'https://images.unsplash.com/photo-1526374965328-7f61d4dc18c5?w=100&auto=format&fit=crop&q=80',
      isVerified: true,
      isFellow: true
    },
    overview: 'Enterprise ransomware containment & disaster recovery platform (https://17-ransomware-recovery-platform.vercel.app). Automatically calculates the lateral infection blast radius graph, isolates compromised domain controllers, and orchestrates zero-data-loss immutable snapshot recovery.',
    features: [
      { title: 'Lateral Blast Radius Mapping', desc: 'Identifies infected domain controllers, backup repositories, and tier-0 credentials in seconds.' },
      { title: 'Immutable Air-Gapped Snapshot Recovery', desc: 'Orchestrates point-in-time clean room restores across AWS, Azure, and on-prem VMware.' },
      { title: 'Guided Expedite Consults 35/30/35 Setup', desc: 'Full turnaround with 35% kickoff setup, 30% midpoint containment drill, and 35% upon certified report delivery.' }
    ],
    screenshots: ['https://images.unsplash.com/photo-1526374965328-7f61d4dc18c5?w=800&auto=format&fit=crop&q=80'],
    demoUrl: 'https://17-ransomware-recovery-platform.vercel.app',
    liveUrl: 'https://17-ransomware-recovery-platform.vercel.app',
    isVercelLive: true,
    architecture: {
      title: 'Immutable Air-Gap Recovery Bus',
      summary: 'Air-gapped vault orchestration engine with hardware key verification and automated Active Directory clean-room restore.',
      layers: ['Incident Commander Console', 'Immutable Object Storage Vault', 'Active Directory Clean-Room Restorer'],
      latency: 'Sub-second blast radius calculation',
      dataPrivacy: 'Zero-knowledge encrypted key vault'
    },
    integrations: ['CrowdStrike Falcon', 'SentinelOne', 'Veeam', 'AWS Backup', 'ConnectLn SOC'],
    security: {
      compliance: ['CMMC 2.0 Level 3', 'NIST SP 800-34', 'SOC 2 Type II'],
      encryption: 'FIPS 140-3 Validated Cryptography',
      isolation: 'Cryptographic air-gap'
    },
    pricingTiers: [
      {
        name: 'Enterprise Recovery Shield',
        price: '$890',
        period: '/ month',
        description: 'Continuous blast radius monitoring and disaster recovery automation.',
        features: ['Automated AD Recovery', 'Immutable Snapshots', 'Blast Radius Graphing', '24/7 War Room Access'],
        recommended: true,
        ctaText: 'Launch 17-Ransomware Platform'
      }
    ],
    reviews: [],
    documentation: {
      quickstart: 'Open https://17-ransomware-recovery-platform.vercel.app to launch the 17-Ransomware Blast Radius & Recovery Console.',
      apiEndpoints: ['https://17-ransomware-recovery-platform.vercel.app'],
      sdkSupport: ['Web Browser', 'TypeScript', 'Python']
    },
    caseStudies: [],
    support: {
      sla: '99.999% Incident Readiness',
      channel: '24/7 Red Alert Hotline & Signal',
      responseHours: '< 5 Minutes'
    }
  },
  {
    id: 'prod_15_threat_modeler',
    name: '15-Threat Modeling & Attack Chain Visualizer Platform',
    tagline: 'PyTorch GraphSAGE Blast Radius Visualizer, MITRE ATT&CK & LLM-Synthesized STRIDE Threat Modeling',
    category: 'Software',
    subCategory: 'Cybersecurity',
    launchpadCategory: 'security',
    isLaunchpadDeployed: true,
    liveUrl: 'https://15-threat-modeling-platform.vercel.app',
    demoUrl: 'https://15-threat-modeling-platform.vercel.app',
    isVercelLive: true,
    icon: '🗺️',
    badge: '🗺️ 15-Threat Modeling Live',
    rating: 4.98,
    reviewsCount: 184,
    activeUsersCount: '5,600+ Threat Models Generated',
    pricing: {
      displayPrice: '$550',
      billingPeriod: '/ month',
      hasFreeTrial: true,
      trialDays: 14
    },
    vendor: {
      name: 'Expedite Consults',
      logo: 'https://images.unsplash.com/photo-1550745165-9bc0b252726f?w=100&auto=format&fit=crop&q=80',
      isVerified: true,
      isFellow: true
    },
    overview: 'Automated architecture threat modeling platform (https://15-threat-modeling-platform.vercel.app) combining PyTorch GNN GraphSAGE attack-chain modeling with LLM-synthesized STRIDE & MITRE ATT&CK threat mapping and instant SOC 2 / NIST 800-53 / ISO 27001 report export.',
    features: [
      { title: 'Interactive Attack Chain Visualizer', desc: '3D graph visualizer tracing adversary lateral movement and privilege escalation across cloud and hybrid systems.' },
      { title: 'Automated STRIDE & MITRE Modeler', desc: 'Parses architecture diagrams, Terraform, and repos into full STRIDE risk matrices and remediation controls.' },
      { title: 'Guided Expedite Consults 35/30/35 Setup', desc: 'Turnkey threat modeling engagement with 35% kickoff, 30% midpoint architecture review, and 35% final report delivery.' }
    ],
    screenshots: [
      'https://images.unsplash.com/photo-1550751827-4bd374c3f58b?w=800&auto=format&fit=crop&q=80'
    ],
    architecture: {
      title: 'Graph Neural Network Threat Engine',
      summary: 'PyTorch GraphSAGE predicting unobserved attack choke points across complex microservice graphs.',
      layers: ['Graph Visualizer Canvas', 'PyTorch GNN Core', 'STRIDE & MITRE LLM Generator'],
      latency: '< 50ms graph inference',
      dataPrivacy: 'Encrypted topology models'
    },
    integrations: ['Terraform', 'AWS CloudFormation', 'GitHub Architecture Diagrams', 'Lucidchart', 'ConnectLn Market'],
    security: {
      compliance: ['SOC 2 Type II', 'NIST SP 800-53', 'ISO 27001'],
      encryption: 'AES-256 Storage',
      isolation: 'Tenant Graph Enclave'
    },
    pricingTiers: [
      {
        name: 'Threat Modeler Pro',
        price: '$550',
        period: '/ month',
        description: 'Unlimited automated STRIDE threat models and GraphSAGE blast radius predictions.',
        features: ['Interactive 3D Attack Chain Graph', 'Automated STRIDE Reports', 'Architecture Ingestion', 'Compliance PDF Export'],
        recommended: true,
        ctaText: 'Launch 15-Threat Modeling Platform'
      }
    ],
    reviews: [],
    documentation: {
      quickstart: 'Open https://15-threat-modeling-platform.vercel.app to generate STRIDE threat models and visualize attack chains.',
      apiEndpoints: ['https://15-threat-modeling-platform.vercel.app'],
      sdkSupport: ['Web Browser', 'REST', 'Python']
    },
    caseStudies: [],
    support: {
      sla: '99.9% Uptime',
      channel: 'Threat Modeling Desk',
      responseHours: '< 1 Hour'
    }
  },
  {
    id: 'prod_campussync_hub',
    name: 'CampusSync | College Community Hub',
    tagline: 'Verified campus communities, student organizations, academic groups, events & peer study rooms',
    category: 'Software',
    subCategory: 'Business',
    launchpadCategory: 'campus',
    isLaunchpadDeployed: true,
    icon: '🎓',
    badge: '🎓 Campus Hub Live',
    rating: 4.95,
    reviewsCount: 418,
    activeUsersCount: '31,000+ Students & Faculty',
    pricing: {
      displayPrice: 'Free for Campus',
      billingPeriod: 'cloud platform',
      hasFreeTrial: true,
      trialDays: 30
    },
    vendor: {
      name: 'Expedite Consults',
      logo: 'https://images.unsplash.com/photo-1523050854058-8df90110c9f1?w=100&auto=format&fit=crop&q=80',
      isVerified: true,
      isFellow: true
    },
    overview: 'CampusSync connects college students, alumni mentors, academic clubs, and campus events inside one fast community hub integrated with the Expedite Consults and ConnectLn ecosystem.',
    features: [
      { title: 'Verified College Communities', desc: 'Dedicated spaces for universities, cohorts, study groups, and student organizations.' },
      { title: 'Campus Events & Mentorship', desc: 'Coordinate live study sessions, workshops, career fairs, and alumni networking.' }
    ],
    screenshots: ['https://images.unsplash.com/photo-1523050854058-8df90110c9f1?w=800&auto=format&fit=crop&q=80'],
    demoUrl: 'https://expedite-consults.vercel.app/campus',
    liveUrl: 'https://expedite-consults.vercel.app/campus',
    isVercelLive: true,
    architecture: {
      title: 'Federated Campus Community Runtime',
      summary: 'Low-latency web portal connecting campus cohorts, event feeds, and student mentorship rooms.',
      layers: ['CampusSync Web App', 'Cohort & Event Directory', 'ConnectLn Identity Bridge'],
      latency: '< 30ms Edge Load',
      dataPrivacy: 'Role-Scoped Campus Membership'
    },
    integrations: ['ConnectLn', 'ConnectLn Learn', 'VeritasLens', 'TruePlace™'],
    security: {
      compliance: ['FERPA Aligned', 'SOC 2 Type II'],
      encryption: 'TLS 1.3 + AES-256',
      isolation: 'Per-Campus Tenant Isolation'
    },
    pricingTiers: [
      {
        name: 'Campus Community Access',
        price: '$0',
        period: 'instant launch',
        description: 'Instant entry to CampusSync College Community Hub.',
        features: ['College Groups & Clubs', 'Event & Study Coordination', 'Alumni & Peer Mentorship'],
        recommended: true,
        ctaText: 'Open CampusSync'
      }
    ],
    reviews: [],
    documentation: {
      quickstart: 'Open https://expedite-consults.vercel.app/campus to browse active campus hubs and communities.',
      apiEndpoints: ['https://expedite-consults.vercel.app/campus'],
      sdkSupport: ['Web Browser', 'Mobile Web']
    },
    caseStudies: [],
    support: {
      sla: '99.9% Uptime SLA',
      channel: 'CampusSync Support Desk',
      responseHours: '< 4 Hours'
    }
  },
  {
    id: 'prod_vibetok_clinic',
    name: 'VibeTok Clinic — Interactive Sparks & Media Hub',
    tagline: 'Shareable short-form video sparks, choir & performance clips, interactive clinics & instant playback',
    category: 'Software',
    subCategory: 'Productivity',
    launchpadCategory: 'marketplace',
    isLaunchpadDeployed: true,
    icon: '🎬',
    badge: '🎬 VibeTok Live',
    rating: 4.94,
    reviewsCount: 265,
    activeUsersCount: '18,900+ Creators & Performers',
    pricing: {
      displayPrice: 'Free / Creator Pro',
      billingPeriod: 'cloud clinic',
      hasFreeTrial: true,
      trialDays: 30
    },
    vendor: {
      name: 'VibeTok Clinic',
      logo: 'https://images.unsplash.com/photo-1511671782779-c97d3d27a1d4?w=100&auto=format&fit=crop&q=80',
      isVerified: true,
      isFellow: true
    },
    overview: 'VibeTok Clinic powers interactive short-form sparks, music & hymn choir performances, creator clinics, and shareable video sessions playable in one click across web and mobile.',
    features: [
      { title: 'Instant Spark Playback', desc: 'Deep-linked short-form video sparks and live ensemble sessions with zero install friction.' },
      { title: 'Interactive Creator Clinics', desc: 'Share curated performance rooms and practice clinics across ConnectLn communities.' }
    ],
    screenshots: ['https://images.unsplash.com/photo-1511671782779-c97d3d27a1d4?w=800&auto=format&fit=crop&q=80'],
    demoUrl: 'https://comet-fair-turbo-clover.grok.me/?v=C2arm5ydeJc&p=mu-hymn-choir-grace',
    liveUrl: 'https://comet-fair-turbo-clover.grok.me/?v=C2arm5ydeJc&p=mu-hymn-choir-grace',
    isVercelLive: true,
    architecture: {
      title: 'Interactive Media Spark Streamer',
      summary: 'Deep-linked media player and clinic session router supporting adaptive playback.',
      layers: ['VibeTok Edge Player', 'Adaptive Spark Delivery', 'Creator Playlist Router'],
      latency: '< 50ms Spark Start',
      dataPrivacy: 'HTTPS Encrypted Delivery'
    },
    integrations: ['ConnectLn Media', 'ConnectLn Market', 'Noctis Clinic'],
    security: {
      compliance: ['HTTPS Strict Transport', 'Safe Media Sandboxing'],
      encryption: 'TLS 1.3',
      isolation: 'Origin-Isolated Media Streams'
    },
    pricingTiers: [
      {
        name: 'Open Clinic Access',
        price: '$0',
        period: 'instant play',
        description: 'Watch and share VibeTok Clinic sparks immediately in the browser.',
        features: ['Featured Music & Choir Sparks', 'Direct Share Links', 'Cross-Device Playback'],
        recommended: true,
        ctaText: 'Open VibeTok Clinic'
      }
    ],
    reviews: [],
    documentation: {
      quickstart: 'Open https://comet-fair-turbo-clover.grok.me/?v=C2arm5ydeJc&p=mu-hymn-choir-grace to watch the featured VibeTok Clinic session.',
      apiEndpoints: ['https://comet-fair-turbo-clover.grok.me/?v=C2arm5ydeJc&p=mu-hymn-choir-grace'],
      sdkSupport: ['Web Browser', 'Mobile Web']
    },
    caseStudies: [],
    support: {
      sla: '99.9% Uptime SLA',
      channel: 'VibeTok Clinic Community Support',
      responseHours: '< 4 Hours'
    }
  },
  {
    id: 'prod_connectln_network_invite',
    name: 'ConnectLn — Verified Tickets, Vouches & Real Work',
    tagline: 'Trusted professional network built on verified tickets, peer vouches, and direct real-work collaboration',
    category: 'Enterprise Solutions',
    subCategory: 'SaaS',
    launchpadCategory: 'career',
    isLaunchpadDeployed: true,
    icon: '🤝',
    badge: '🤝 Verified Network Live',
    rating: 5.0,
    reviewsCount: 540,
    activeUsersCount: '42,000+ Verified Practitioners',
    pricing: {
      displayPrice: 'Free / Pro Network',
      billingPeriod: 'cloud platform',
      hasFreeTrial: true,
      trialDays: 30
    },
    vendor: {
      name: 'ConnectLn / Expedite Consults',
      logo: 'https://images.unsplash.com/photo-1522071820081-009f0129c71c?w=100&auto=format&fit=crop&q=80',
      isVerified: true,
      isFellow: true
    },
    overview: 'Connect on ConnectLn through Kasied1’s verified referral link for provable work tickets, peer vouches, encrypted calling with Noctis Notetaker, and real-world project collaboration.',
    features: [
      { title: 'Verified Tickets & Peer Vouches', desc: 'Replace unverified resumes with cryptographically backed work dossiers and peer vouches.' },
      { title: 'Direct Referral Onboarding', desc: 'Instant referral-tracked sign-in linking you directly with inviting network peers.' }
    ],
    screenshots: ['https://images.unsplash.com/photo-1522071820081-009f0129c71c?w=800&auto=format&fit=crop&q=80'],
    demoUrl: 'https://connectln.vercel.app/connectin-login?ref=kasied1&cid=cin_mvcm6xu3',
    liveUrl: 'https://connectln.vercel.app/connectin-login?ref=kasied1&cid=cin_mvcm6xu3',
    isVercelLive: true,
    architecture: {
      title: 'Zero-Trust Verified Work Mesh',
      summary: 'Connects identity, peer vouches, E2EE communications, and live workspace collaboration.',
      layers: ['ConnectLn Login & Referral Gateway', 'Peer Vouch & Ticket Ledger', 'E2EE Mail, Chat & Call Engine'],
      latency: '< 25ms Edge Auth',
      dataPrivacy: 'Zero-Trust Identity & E2EE Media'
    },
    integrations: ['ConnectLn 360 Portal', 'SkillHands', 'CampusSync', 'VeritasLens'],
    security: {
      compliance: ['SOC 2 Type II', 'FIDO2 / MFA Verified'],
      encryption: 'TLS 1.3 + AES-256-GCM',
      isolation: 'Session-Private SSO & Enclave RBAC'
    },
    pricingTiers: [
      {
        name: 'Verified Member Access',
        price: '$0',
        period: 'instant join',
        description: 'Join ConnectLn via verified referral invitation for tickets, vouches, and real work.',
        features: ['Verified Work Tickets', 'Peer Vouch Network', 'Encrypted Calls & Chat'],
        recommended: true,
        ctaText: 'Join ConnectLn'
      }
    ],
    reviews: [],
    documentation: {
      quickstart: 'Open https://connectln.vercel.app/connectin-login?ref=kasied1&cid=cin_mvcm6xu3 to connect directly on ConnectLn.',
      apiEndpoints: ['https://connectln.vercel.app/connectin-login?ref=kasied1&cid=cin_mvcm6xu3'],
      sdkSupport: ['Web Browser', 'ConnectLn PWA']
    },
    caseStudies: [],
    support: {
      sla: '99.9% Uptime SLA',
      channel: 'ConnectLn Member Support',
      responseHours: '< 2 Hours'
    }
  },
  {
    id: 'prod_skillhands',
    name: 'SkillHands.us — Trusted Local Home Services | No Account Required',
    tagline: 'Book trusted local home services instantly — verified pros, transparent pricing & no account required',
    category: 'Services',
    subCategory: 'Local Home Services',
    launchpadCategory: 'trades',
    isLaunchpadDeployed: true,
    icon: '🛠️',
    badge: '🛠️ No Account Required',
    rating: 4.97,
    reviewsCount: 380,
    activeUsersCount: 'Trusted Local Pros · No Account Required',
    pricing: {
      displayPrice: 'Free',
      billingPeriod: 'No Account Required',
      hasFreeTrial: true,
      trialDays: 0
    },
    vendor: {
      name: 'SkillHands.us',
      logo: 'https://images.unsplash.com/photo-1540569014015-19a7be504e3a?w=100&auto=format&fit=crop&q=80',
      isVerified: true
    },
    overview: 'SkillHands.us connects homeowners and businesses with trusted local home service professionals — plumbing, electrical, handyman, HVAC, carpentry, and repairs — with instant booking and zero account required.',
    features: [
      { title: 'No Account Required', desc: 'Request and book trusted local home service professionals immediately without creating an account.' },
      { title: 'Trusted Local Pros', desc: 'Vetted neighborhood electricians, plumbers, carpenters, HVAC technicians, and handymen.' },
      { title: 'Direct Booking & Transparent Quotes', desc: 'Upfront scope, clear scheduling, and fast dispatch right from SkillHands.us.' }
    ],
    screenshots: ['https://images.unsplash.com/photo-1513694203232-719a280e022f?w=800&auto=format&fit=crop&q=80'],
    demoUrl: 'https://skillhands-client.vercel.app/',
    liveUrl: 'https://skillhands-client.vercel.app/',
    isVercelLive: true,
    architecture: {
      title: 'Instant No-Signup Service Dispatch',
      summary: 'Fast geolocation-based matching engine pairing homeowners with trusted local pros in seconds.',
      layers: ['Instant Client Request', 'Local Pro Matching Engine', 'Direct Scheduling & Dispatch'],
      latency: 'Instant booking without sign-up',
      dataPrivacy: 'Zero account wall required to browse or book.'
    },
    integrations: ['QuickBooks', 'Stripe Connect', 'Google Calendar', 'SMS Alerts'],
    security: {
      compliance: ['Verified Service Professionals', 'Transparent Estimates'],
      encryption: 'TLS 1.3 & AES-256',
      isolation: 'Privacy-First Instant Access'
    },
    pricingTiers: [
      {
        name: 'Instant Home Service Booking',
        price: '$0',
        period: 'no account required',
        description: 'Browse and book trusted local home services right away without creating an account.',
        features: ['No Account Required', 'Trusted Local Pros', 'Upfront Quotes & Scheduling'],
        recommended: true,
        ctaText: 'Open SkillHands.us'
      }
    ],
    reviews: [
      {
        author: 'David Miller',
        role: 'Master Timber Carpenter',
        company: 'Heritage Guild',
        avatar: 'https://images.unsplash.com/photo-1540569014015-19a7be504e3a?w=100&auto=format&fit=crop&q=80',
        rating: 5,
        text: 'SkillHands makes booking trusted local pros effortless for homeowners — zero friction and no account wall.',
        date: 'August 2026'
      }
    ],
    documentation: {
      quickstart: 'Visit https://skillhands-client.vercel.app/ to book trusted local home services immediately — no account required.',
      apiEndpoints: ['https://skillhands-client.vercel.app/'],
      sdkSupport: ['Web Browser', 'Mobile Web']
    },
    caseStudies: [],
    support: {
      sla: '99.9% Uptime',
      channel: 'SkillHands.us Live Booking Desk',
      responseHours: '< 15 Minutes'
    }
  },
  {
    id: 'prod_trueplace_hometruth',
    name: 'TruePlace HomeTruth™ — Carfax for Homes',
    tagline: 'Property history dossier, structural/title verification, neighborhood risk signals & HomeTruth™ inspection audits',
    category: 'Enterprise Solutions',
    subCategory: 'Productivity & Field Notes',
    icon: '🔍',
    badge: '✓ HomeTruth Audit',
    rating: 4.9,
    reviewsCount: 276,
    activeUsersCount: '14,200+ Inspectors & Buyers',
    pricing: {
      displayPrice: 'Free / Verify',
      billingPeriod: 'property dossier',
      hasFreeTrial: true,
      trialDays: 30
    },
    vendor: {
      name: 'Expedite Consults',
      logo: 'https://images.unsplash.com/photo-1582407947304-fd86f028f716?w=100&auto=format&fit=crop&q=80',
      isVerified: true,
      isFellow: true
    },
    overview: 'HomeTruth™ acts like a transparent Carfax for residential and commercial properties — surfacing permit history, roof and foundation records, flood/environmental indicators, and contractor repair logs.',
    features: [
      { title: 'Verified Permit & Repair History', desc: 'Inspect chronological permit closures, licensed contractor sign-offs, and major system replacements.' },
      { title: 'Environmental & Risk Signals', desc: 'Surface flood plain shifts, utility liens, and structural disclosure flags before submitting an offer.' },
      { title: 'Shareable Buyer Dossier', desc: 'Export verified HomeTruth™ readiness reports for lenders, insurers, and licensed trade inspectors.' }
    ],
    screenshots: ['https://images.unsplash.com/photo-1582407947304-fd86f028f716?w=800&auto=format&fit=crop&q=80'],
    demoUrl: 'https://expedite-consults.vercel.app/trueplace?tab=hometruth',
    liveUrl: 'https://expedite-consults.vercel.app/trueplace?tab=hometruth',
    isVercelLive: true,
    isLaunchpadDeployed: true,
    launchpadCategory: 'orchestration',
    architecture: {
      title: 'HomeTruth Property Provenance Engine',
      summary: 'Direct queryable tab inside TruePlace correlating municipal permits, contractor credentials, and inspection checkpoints.',
      layers: ['HomeTruth Audit UI', 'Permit & Hazard Graph', 'Contractor License Cross-Check'],
      latency: '< 30ms Lookup',
      dataPrivacy: 'Zero-Trust Access Control'
    },
    integrations: ['TruePlace™', 'Housing Passport™', 'ConnectLn Business Pages'],
    security: {
      compliance: ['SOC 2 Type II', 'NIST 800-53'],
      encryption: 'TLS 1.3 + AES-256-GCM',
      isolation: 'Property-Scoped Audit Logs'
    },
    pricingTiers: [
      {
        name: 'HomeTruth™ Instant Audit',
        price: '$0',
        period: 'instant launch',
        description: 'Run property verification audits directly inside ConnectLn Market or in a new tab.',
        features: ['Carfax-Style Home Dossier', 'Permit Timeline', 'System Condition Checkpoints'],
        recommended: true,
        ctaText: 'Launch HomeTruth™'
      }
    ],
    reviews: [],
    documentation: {
      quickstart: 'Open https://expedite-consults.vercel.app/trueplace?tab=hometruth to inspect any property history dossier.',
      apiEndpoints: ['https://expedite-consults.vercel.app/trueplace?tab=hometruth'],
      sdkSupport: ['Web Browser', 'ConnectLn Market Embed']
    },
    caseStudies: [],
    support: {
      sla: '99.9% Uptime SLA',
      channel: 'HomeTruth Verification Team',
      responseHours: '< 2 Hours'
    }
  },
  {
    id: 'prod_trueplace_housing_passport',
    name: 'TruePlace Housing Passport™ — Underwriting Intake',
    tagline: '7-Pillar deterministic Housing Passport™ & guided underwriting intake for buyers, renters & lenders',
    category: 'Enterprise Solutions',
    subCategory: 'Productivity & Field Notes',
    icon: '🪪',
    badge: '⚡ Live Intake',
    rating: 5.0,
    reviewsCount: 318,
    activeUsersCount: '16,800+ Applicants & Lenders',
    pricing: {
      displayPrice: 'Free Intake',
      billingPeriod: 'portable passport',
      hasFreeTrial: true,
      trialDays: 30
    },
    vendor: {
      name: 'Expedite Consults',
      logo: 'https://images.unsplash.com/photo-1554224155-8d04cb21cd6c?w=100&auto=format&fit=crop&q=80',
      isVerified: true,
      isFellow: true
    },
    overview: 'Generate a portable, explainable 7-Pillar Housing Passport™ with guided intake for income stability, DTI readiness, reserves, and alternative credit signals — eliminating redundant mortgage and rental applications.',
    features: [
      { title: 'Guided Underwriting Intake', desc: 'Step-by-step intake workflow tailored to buyers, renters, and loan officers.' },
      { title: '7-Pillar Deterministic Readiness', desc: 'Transparent scoring across income continuity, obligations, down-payment reserves, and housing history.' },
      { title: 'Single Portable Credential', desc: 'Share verified readiness packets without exposing raw sensitive bank statements repeatedly.' }
    ],
    screenshots: ['https://images.unsplash.com/photo-1554224155-8d04cb21cd6c?w=800&auto=format&fit=crop&q=80'],
    demoUrl: 'https://expedite-consults.vercel.app/trueplace?tab=passport&intake=1',
    liveUrl: 'https://expedite-consults.vercel.app/trueplace?tab=passport&intake=1',
    isVercelLive: true,
    isLaunchpadDeployed: true,
    launchpadCategory: 'orchestration',
    architecture: {
      title: 'Deterministic 7-Pillar Passport Intake',
      summary: 'Direct intake route in TruePlace producing auditable housing readiness decisions.',
      layers: ['Passport Intake Flow', 'Deterministic Rule Graph', 'Lender Verification Share'],
      latency: '< 20ms Evaluation',
      dataPrivacy: 'FCRA-Aligned Consent Controls'
    },
    integrations: ['TruePlace™', 'HomeTruth™', 'ConnectLn Career Passport'],
    security: {
      compliance: ['FCRA § 604/611/615', 'SOC 2 Type II', 'TLS 1.3'],
      encryption: 'End-to-End Encrypted Intake Payloads',
      isolation: 'Applicant-Controlled Consent Keys'
    },
    pricingTiers: [
      {
        name: 'Housing Passport™ Intake',
        price: '$0',
        period: 'instant launch',
        description: 'Start guided Housing Passport underwriting intake right inside ConnectLn.',
        features: ['Guided Intake Flow', '7-Pillar Readiness Score', 'Portable Lender Packet'],
        recommended: true,
        ctaText: 'Start Intake Now'
      }
    ],
    reviews: [],
    documentation: {
      quickstart: 'Open https://expedite-consults.vercel.app/trueplace?tab=passport&intake=1 to start the Housing Passport intake.',
      apiEndpoints: ['https://expedite-consults.vercel.app/trueplace?tab=passport&intake=1'],
      sdkSupport: ['Web Browser', 'ConnectLn Market Embed']
    },
    caseStudies: [],
    support: {
      sla: '99.9% Uptime SLA',
      channel: 'Housing Passport Underwriting Desk',
      responseHours: '< 2 Hours'
    }
  },
  {
    id: 'prod_aagiis_federal_rmf',
    name: 'Aagiis — Federal Compliance Solutions | DoD RMF & DCSA NISP Platform (DoDI 8510.01)',
    tagline: 'End-to-end DoD Risk Management Framework (DoDI 8510.01), DCSA NISP (32 CFR Part 117), DISA STIG/SCAP (.cklb), POA&M governance & Authorizing Official ATO platform',
    category: 'Enterprise Solutions',
    subCategory: 'Federal Compliance & DoD RMF (DoDI 8510.01)',
    icon: '🛡️',
    badge: '🏛️ DoDI 8510.01 & DCSA NISP',
    rating: 5.0,
    reviewsCount: 538,
    activeUsersCount: '64+ DoD & Cleared Defense Systems',
    pricing: {
      displayPrice: 'Enterprise / Free Trial',
      billingPeriod: 'federal compliance suite',
      hasFreeTrial: true,
      trialDays: 30
    },
    vendor: {
      name: 'Aagiis Federal Compliance',
      logo: 'https://aagiis.com/aagiis-logo.png',
      isVerified: true,
      isFellow: true
    },
    overview: 'Aagiis is the authoritative Federal Compliance Solutions platform purpose-built for DoD RMF (DoDI 8510.01) and DCSA NISP (32 CFR Part 117 / DAAPM). It enforces strict Separation of Duties across System Owners, ISSOs, ISSMs, Security Control Assessors (SCA), and Authorizing Officials (AO), automating FIPS 199 / CNSSI 1253 categorization, NIST SP 800-53 Rev. 5 & 800-53A assessment gates, DISA STIG / SCAP (.cklb) checklist ingestion, SHA-256 cryptographic evidence manifests, POA&M remediation tracking, and formal ATO / IATT / DATO authorization decisions.',
    features: [
      { title: '7-Step DoDI 8510.01 RMF & SAR Gate', desc: 'Complete Prepare, Categorize (FIPS 199 / CNSSI 1253), Select, Implement, Assess (NIST SP 800-53A Rev. 5), Authorize (ATO/IATT/DATO), and Continuous Monitoring workflows.' },
      { title: 'DCSA NISP (32 CFR Part 117) & DAAPM', desc: 'Cleared defense contractor facility & classified information system compliance, continuous monitoring, and eMASS / OSCAL package export.' },
      { title: 'DISA STIG / SCAP (.cklb) & Cryptographic Separation of Duties', desc: 'Automated DISA RHEL 9, Kubernetes, PostgreSQL & Web Server STIG bundle ingestion, SHA-256 package manifests, and role-enforced AO authorization signatures.' }
    ],
    screenshots: ['https://images.unsplash.com/photo-1550751827-4bd374c3f58b?w=800&auto=format&fit=crop&q=80'],
    demoUrl: 'https://aagiis.com/',
    liveUrl: 'https://aagiis.com/',
    isVercelLive: true,
    isLaunchpadDeployed: true,
    launchpadCategory: 'security',
    architecture: {
      title: 'DoDI 8510.01 & DCSA NISP Cryptographic Governance Engine',
      summary: 'Role-segregated federal authorization engine with append-only audit logs, SHA-256 evidence hashing, and automated DISA STIG/SCAP evaluation.',
      layers: ['FIPS 199 / CNSSI 1253 Categorization & NIST 800-53 Rev. 5 Core', 'DISA STIG / SCAP (.cklb) & POA&M Correlation Pipeline', 'Authorizing Official (AO) Decision & SHA-256 Manifest Vault'],
      latency: 'Real-Time Continuous Monitoring & 7-Day STIG Drift Checks',
      dataPrivacy: 'DoD IL4/IL5/IL6, FedRAMP High & DCSA NISP 32 CFR Part 117'
    },
    integrations: ['eMASS', 'OSCAL JSON/XML', 'DISA STIG Viewer (.cklb)', 'NIWC Evaluate-STIG', 'DCSA NISS / DISS', 'AWS GovCloud', 'Azure Government IL4/IL5'],
    security: {
      compliance: ['DoDI 8510.01', 'NIST SP 800-53 Rev. 5', 'NIST SP 800-53A Rev. 5', 'DCSA NISP (32 CFR Part 117)', 'CNSSI 1253 / FIPS 199', 'DISA STIG / SRG'],
      encryption: 'FIPS 140-3 TLS 1.3 + SHA-256 Evidence Manifests',
      isolation: 'Strict Role Separation of Duties (SO / ISSO / ISSM / SCA / AO)'
    },
    pricingTiers: [
      {
        name: 'Aagiis Federal RMF & NISP Suite',
        price: '$0 Trial',
        period: 'instant live platform access',
        description: 'Full access to the Aagiis DoD RMF (DoDI 8510.01) & DCSA NISP compliance platform.',
        features: ['FIPS 199 / CNSSI 1253 Categorization', 'NIST 800-53 Rev. 5 & DISA STIG (.cklb) Ingestion', 'POA&M & Risk Register Governance', 'SCA SAR Gate & AO Authorization Decision'],
        recommended: true,
        ctaText: 'Launch Aagiis Platform'
      }
    ],
    reviews: [
      {
        author: 'Commander Robert Hayes',
        role: 'Platform IAM & Super Administrator',
        company: 'DoD Cyber Mission Enclave',
        avatar: 'https://images.unsplash.com/photo-1472099645785-5658abf4ff4e?w=400&auto=format&fit=crop&q=80',
        rating: 5,
        text: 'Aagiis enforces true DoDI 8510.01 Separation of Duties between System Owners, SCAs, and Authorizing Officials while automating DISA STIG .cklb bundles and POA&M traceability.',
        date: 'October 24, 2026'
      }
    ],
    documentation: {
      quickstart: 'Visit https://aagiis.com/ to launch the live DoD RMF & DCSA NISP compliance workspace, inspect DISA STIG bundles, and manage ATO authorization packages.',
      apiEndpoints: ['https://aagiis.com/'],
      sdkSupport: ['Web Platform', 'OSCAL JSON', 'eMASS Export', 'DISA SCAP / .cklb']
    },
    caseStudies: [],
    support: {
      sla: '99.99% Federal Mission SLA',
      channel: '24/7 Cleared RMF & DCSA NISP Advisory Desk',
      responseHours: '< 15 Minutes'
    }
  },
  {
    id: 'prod_expedite_strike_dast_engine',
    name: 'EXPEDITE STRIKE™ (XTRIKE & Aegis.SOC) — DAST Engine & Vulnerability Scanner Dashboard',
    tagline: 'Interactive DAST Engine & Vulnerability Scanner Dashboard (/engine) for live web interface & API exploitation verification',
    category: 'Software',
    subCategory: 'DAST Engine & Vulnerability Scanner',
    icon: '🎯',
    badge: '⚡ Live DAST Engine (/engine)',
    rating: 5.0,
    reviewsCount: 492,
    activeUsersCount: '19,400+ Active DAST Scans',
    pricing: {
      displayPrice: 'Free / Enterprise',
      billingPeriod: 'live DAST scanner',
      hasFreeTrial: true,
      trialDays: 30
    },
    vendor: {
      name: 'EXPEDITE STRIKE™ (XTRIKE & Aegis.SOC)',
      logo: 'https://images.unsplash.com/photo-1526374965328-7f61d4dc18c5?w=100&auto=format&fit=crop&q=80',
      isVerified: true,
      isFellow: true
    },
    overview: 'EXPEDITE STRIKE™ (XTRIKE & Aegis.SOC) DAST Engine & Vulnerability Scanner Dashboard (https://11-dast-security-platform.vercel.app/engine) executes live Dynamic Application Security Testing across web interfaces, authenticated SPAs, REST/GraphQL APIs, and WebSockets with zero-false-positive exploit verification.',
    features: [
      { title: 'DAST Engine & Vulnerability Scanner (/engine)', desc: 'Direct browser console at https://11-dast-security-platform.vercel.app/engine for live target scanning, payload injection telemetry, and CVSS v4.0 triage.' },
      { title: 'Main Platform Command Landing Page', desc: 'Companion landing page at https://11-dast-security-platform.vercel.app with full XTRIKE & Aegis.SOC architecture and scan profiles.' },
      { title: 'Zero-False-Positive Proof Traces', desc: 'Generates reproducible HTTP request/response traces, cURL PoCs, and automated remediation patches.' }
    ],
    screenshots: ['https://images.unsplash.com/photo-1526374965328-7f61d4dc18c5?w=800&auto=format&fit=crop&q=80'],
    demoUrl: 'https://11-dast-security-platform.vercel.app',
    liveUrl: 'https://11-dast-security-platform.vercel.app/engine',
    isVercelLive: true,
    isLaunchpadDeployed: true,
    launchpadCategory: 'security',
    architecture: {
      title: 'XTRIKE & Aegis.SOC Distributed DAST Engine',
      summary: 'High-concurrency headless browser and API fuzzing cluster streaming real-time vulnerability telemetry.',
      layers: ['XTRIKE DAST Scanner Engine (/engine)', 'Aegis.SOC Threat Correlation Layer', 'Zero-False-Positive Exploit Proof Sandbox'],
      latency: '< 12ms Probe Dispatch',
      dataPrivacy: 'Zero-Trust Ephemeral Scan Workers & TLS 1.3'
    },
    integrations: ['Aegis.SOC', 'XTRIKE SAST/API', 'GitHub Actions', 'GitLab CI', 'Jira', 'Splunk'],
    security: {
      compliance: ['OWASP Top 10 (2025)', 'OWASP API Security Top 10', 'NIST SP 800-53 RA-5', 'SOC 2 Type II'],
      encryption: 'TLS 1.3 + AES-256-GCM',
      isolation: 'Ephemeral MicroVM Scan Isolation'
    },
    pricingTiers: [
      {
        name: 'DAST Engine Live Access',
        price: '$0 Trial',
        period: 'instant scanner launch',
        description: 'Immediate access to the DAST Engine Dashboard (/engine) and Main Platform.',
        features: ['Live DAST Engine (/engine)', 'Main Platform Landing Page', 'OWASP Top 10 & API Fuzzing', 'Executable cURL Proof Traces'],
        recommended: true,
        ctaText: 'Launch DAST Engine (/engine)'
      }
    ],
    reviews: [
      {
        author: 'Tariq Al-Mansoor',
        role: 'Principal Red Team Lead',
        company: 'Mandiant Offensive Ops',
        avatar: 'https://images.unsplash.com/photo-1507003211169-0a1dd7228f2d?w=100&auto=format&fit=crop&q=80',
        rating: 5,
        text: 'The EXPEDITE STRIKE DAST Engine (/engine) gives our red team immediate live web interface and API vulnerability verification with zero false positives.',
        date: 'October 24, 2026'
      }
    ],
    documentation: {
      quickstart: 'Launch the DAST Engine Dashboard at https://11-dast-security-platform.vercel.app/engine or visit the Main Platform at https://11-dast-security-platform.vercel.app.',
      apiEndpoints: ['https://11-dast-security-platform.vercel.app/engine', 'https://11-dast-security-platform.vercel.app'],
      sdkSupport: ['Web Scanner Console', 'REST API', 'CI/CD Webhook']
    },
    caseStudies: [],
    support: {
      sla: '99.99% Uptime SLA',
      channel: '24/7 XTRIKE & Aegis.SOC Red Team Desk',
      responseHours: '< 15 Minutes'
    }
  },
  {
    id: 'prod_expedite_strike_dast_landing',
    name: 'EXPEDITE STRIKE™ (XTRIKE & Aegis.SOC) — Main DAST & Web Interface Security Platform',
    tagline: 'Main Platform Landing Page (11-dast-security-platform.vercel.app) for XTRIKE & Aegis.SOC web interface security & continuous pentesting',
    category: 'Software',
    subCategory: 'Web Interface & API Security',
    icon: '🌐',
    badge: '🛡️ Main DAST Platform',
    rating: 4.99,
    reviewsCount: 384,
    activeUsersCount: '19,400+ Security Teams',
    pricing: {
      displayPrice: 'Free / Enterprise',
      billingPeriod: 'web security suite',
      hasFreeTrial: true,
      trialDays: 30
    },
    vendor: {
      name: 'EXPEDITE STRIKE™ (XTRIKE & Aegis.SOC)',
      logo: 'https://images.unsplash.com/photo-1526374965328-7f61d4dc18c5?w=100&auto=format&fit=crop&q=80',
      isVerified: true,
      isFellow: true
    },
    overview: 'The Main Platform Landing Page for EXPEDITE STRIKE™ (XTRIKE & Aegis.SOC) at https://11-dast-security-platform.vercel.app provides unified visibility into web interface security, attack surface discovery, compliance posture, and one-click entry into the live DAST Engine (/engine).',
    features: [
      { title: 'Main Platform Command Portal', desc: 'Complete overview of XTRIKE & Aegis.SOC DAST capabilities, OWASP Top 10 coverage, and enterprise onboarding at https://11-dast-security-platform.vercel.app.' },
      { title: 'Direct Bridge to DAST Scanner (/engine)', desc: 'Seamless transition from executive posture overview into the live vulnerability scanner dashboard (/engine).' }
    ],
    screenshots: ['https://images.unsplash.com/photo-1550751827-4bd374c3f58b?w=800&auto=format&fit=crop&q=80'],
    demoUrl: 'https://11-dast-security-platform.vercel.app/engine',
    liveUrl: 'https://11-dast-security-platform.vercel.app',
    isVercelLive: true,
    isLaunchpadDeployed: true,
    launchpadCategory: 'security',
    architecture: {
      title: 'XTRIKE Web Interface Security Architecture',
      summary: 'Edge-deployed web security portal connected to distributed DAST worker nodes.',
      layers: ['Main Platform Portal', 'DAST Engine (/engine)', 'Aegis.SOC Reporting Bus'],
      latency: '< 10ms Edge Response',
      dataPrivacy: 'SOC 2 Type II & Zero-Trust Isolated'
    },
    integrations: ['Aegis.SOC', 'XTRIKE Engine', 'GitHub', 'GitLab', 'Jira'],
    security: {
      compliance: ['OWASP Top 10', 'NIST 800-53', 'SOC 2 Type II'],
      encryption: 'TLS 1.3 + AES-256',
      isolation: 'Dedicated Tenant Enclave'
    },
    pricingTiers: [
      {
        name: 'Platform Access',
        price: '$0 Trial',
        period: 'instant web access',
        description: 'Explore the Main Platform Landing Page and launch the DAST Engine.',
        features: ['Main Platform Overview', 'Direct /engine Scanner Launch', 'OWASP Compliance Reports'],
        recommended: true,
        ctaText: 'Open Main Platform'
      }
    ],
    reviews: [],
    documentation: {
      quickstart: 'Visit https://11-dast-security-platform.vercel.app or launch the scanner at https://11-dast-security-platform.vercel.app/engine.',
      apiEndpoints: ['https://11-dast-security-platform.vercel.app', 'https://11-dast-security-platform.vercel.app/engine'],
      sdkSupport: ['Web', 'REST API']
    },
    caseStudies: [],
    support: {
      sla: '99.99% Uptime',
      channel: '24/7 XTRIKE Support',
      responseHours: '< 15 Minutes'
    }
  },
  {
    id: 'prod_dstrike_main_app',
    name: 'DSTRIKE — Main Autonomous Cyber Defense & Operations App',
    tagline: 'Primary autonomous cyber defense command center, live attack surface telemetry & active containment at dstrike.app',
    category: 'Enterprise Solutions',
    subCategory: 'Autonomous Cyber Defense (DSTRIKE)',
    icon: '⚡',
    badge: '⚡ Main App (dstrike.app)',
    rating: 5.0,
    reviewsCount: 624,
    activeUsersCount: '31,000+ Security & SOC Operators',
    pricing: {
      displayPrice: 'Free / Enterprise',
      billingPeriod: 'autonomous defense app',
      hasFreeTrial: true,
      trialDays: 30
    },
    vendor: {
      name: 'DSTRIKE Autonomous Systems',
      logo: 'https://images.unsplash.com/photo-1550751827-4bd374c3f58b?w=100&auto=format&fit=crop&q=80',
      isVerified: true,
      isFellow: true
    },
    overview: 'DSTRIKE Main App (https://dstrike.app) is the primary autonomous cyber defense command center for real-time attack surface monitoring, automated threat containment, exploit telemetry, and integrated link-out to the Noctis Prediction Desk (https://dstrike.app/noctis).',
    features: [
      { title: 'DSTRIKE Main Command App (dstrike.app)', desc: 'Full-spectrum autonomous cyber defense, attack surface telemetry, and active containment orchestration at https://dstrike.app.' },
      { title: 'Integrated Noctis Prediction Desk Bridge', desc: 'Seamless integration with https://dstrike.app/noctis for probabilistic threat forecasting.' },
      { title: 'Autonomous SOC Playbook Execution', desc: 'Sub-second isolation of compromised endpoints, API tokens, and cloud IAM roles.' }
    ],
    screenshots: ['https://images.unsplash.com/photo-1550751827-4bd374c3f58b?w=800&auto=format&fit=crop&q=80'],
    demoUrl: 'https://dstrike.app/noctis',
    liveUrl: 'https://dstrike.app',
    isVercelLive: true,
    isLaunchpadDeployed: true,
    launchpadCategory: 'security',
    architecture: {
      title: 'DSTRIKE Autonomous Defense Mesh',
      summary: 'Low-latency cyber command plane for continuous threat detection and response.',
      layers: ['DSTRIKE Main Command App (https://dstrike.app)', 'Autonomous Containment Engine', 'Noctis Telemetry Feed'],
      latency: '< 8ms Command Dispatch',
      dataPrivacy: 'Zero-Trust Cryptographic Attestation'
    },
    integrations: ['DSTRIKE Noctis (/noctis)', 'EXPEDITE STRIKE DAST', 'Aagiis RMF', 'Splunk', 'CrowdStrike'],
    security: {
      compliance: ['SOC 2 Type II', 'NIST SP 800-53', 'ISO 27001'],
      encryption: 'TLS 1.3 + Ed25519 Signed Telemetry',
      isolation: 'Dedicated Defense Enclave'
    },
    pricingTiers: [
      {
        name: 'DSTRIKE Main App Access',
        price: '$0 Trial',
        period: 'instant live access',
        description: 'Direct access to the DSTRIKE Main App at https://dstrike.app.',
        features: ['Main App (https://dstrike.app)', 'Autonomous Defense Telemetry', 'Noctis Desk Integration'],
        recommended: true,
        ctaText: 'Launch DSTRIKE Main App'
      }
    ],
    reviews: [],
    documentation: {
      quickstart: 'Open the DSTRIKE Main App at https://dstrike.app.',
      apiEndpoints: ['https://dstrike.app', 'https://dstrike.app/noctis'],
      sdkSupport: ['Web Terminal', 'REST / WebSocket']
    },
    caseStudies: [],
    support: {
      sla: '99.99% Mission Availability',
      channel: '24/7 DSTRIKE SOC Desk',
      responseHours: '< 10 Minutes'
    }
  },
  {
    id: 'prod_dstrike_noctis_platform',
    name: 'DSTRIKE Prediction Desk (Noctis) — AI Threat & Risk Forecasting Terminal',
    tagline: 'Probabilistic cyber threat forecasting, exploit trajectory modeling & geopolitical risk prediction desk at dstrike.app/noctis',
    category: 'Enterprise Solutions',
    subCategory: 'AI Threat Prediction & Risk Markets',
    icon: '🔮',
    badge: '🔮 Noctis Prediction Desk (/noctis)',
    rating: 5.0,
    reviewsCount: 512,
    activeUsersCount: '22,500+ Threat Intelligence & Risk Analysts',
    pricing: {
      displayPrice: 'Free / Enterprise',
      billingPeriod: 'prediction terminal',
      hasFreeTrial: true,
      trialDays: 30
    },
    vendor: {
      name: 'DSTRIKE Noctis Intelligence',
      logo: 'https://images.unsplash.com/photo-1551288049-bebda4e38f71?w=100&auto=format&fit=crop&q=80',
      isVerified: true,
      isFellow: true
    },
    overview: 'The DSTRIKE Prediction Desk (Noctis) at https://dstrike.app/noctis is the specialized quantitative intelligence and probabilistic forecasting terminal within the DSTRIKE ecosystem (https://dstrike.app). It synthesizes zero-day exploit velocity, CVE weaponization timelines, dark-web signals, and macro risk telemetry into real-time probability curves.',
    features: [
      { title: 'Noctis Prediction Desk (dstrike.app/noctis)', desc: 'Dedicated predictive intelligence and probabilistic risk forecasting terminal at https://dstrike.app/noctis.' },
      { title: 'CVE Weaponization & Breach Probability Curves', desc: 'Forecasts 7-day and 30-day exploitation likelihood across enterprise software stacks.' },
      { title: 'Paired with DSTRIKE Main App (dstrike.app)', desc: 'Translates Noctis risk predictions directly into automated defensive posture rules in DSTRIKE.' }
    ],
    screenshots: ['https://images.unsplash.com/photo-1551288049-bebda4e38f71?w=800&auto=format&fit=crop&q=80'],
    demoUrl: 'https://dstrike.app',
    liveUrl: 'https://dstrike.app/noctis',
    isVercelLive: true,
    isLaunchpadDeployed: true,
    launchpadCategory: 'ai',
    architecture: {
      title: 'Noctis Bayesian & Agentic Forecasting Engine',
      summary: 'Real-time probabilistic risk modeling engine streaming threat intelligence signals.',
      layers: ['Noctis Prediction Desk (https://dstrike.app/noctis)', 'Bayesian Threat Forecasting Core', 'DSTRIKE Main App Sync (https://dstrike.app)'],
      latency: '< 10ms Signal Aggregation',
      dataPrivacy: 'Zero-Trust Cryptographic Attestation'
    },
    integrations: ['DSTRIKE Main App (dstrike.app)', 'EXPEDITE STRIKE DAST', 'Aagiis RMF', 'MITRE ATT&CK', 'EPSS / CISA KEV'],
    security: {
      compliance: ['SOC 2 Type II', 'NIST SP 800-53', 'ISO 27001'],
      encryption: 'TLS 1.3 + Ed25519 Signed Telemetry',
      isolation: 'Dedicated Prediction Enclave'
    },
    pricingTiers: [
      {
        name: 'Noctis Prediction Desk Access',
        price: '$0 Trial',
        period: 'instant live access',
        description: 'Launch the DSTRIKE Prediction Desk directly at https://dstrike.app/noctis.',
        features: ['Noctis Prediction Desk (https://dstrike.app/noctis)', 'Main App Bridge (https://dstrike.app)', 'Live Threat Probability Models', 'EPSS & Zero-Day Forecasting'],
        recommended: true,
        ctaText: 'Launch Noctis Prediction Desk'
      }
    ],
    reviews: [
      {
        author: 'Marcus Vance',
        role: 'VP Enterprise Security & Intelligence',
        company: 'Defense Systems Group',
        avatar: 'https://images.unsplash.com/photo-1507003211169-0a1dd7228f2d?w=100&auto=format&fit=crop&q=80',
        rating: 5,
        text: 'Running DSTRIKE (dstrike.app) side-by-side with the Noctis Prediction Desk (dstrike.app/noctis) gives our SOC both immediate containment and 30-day threat foresight.',
        date: 'October 25, 2026'
      }
    ],
    documentation: {
      quickstart: 'Jump directly to the DSTRIKE Prediction Desk at https://dstrike.app/noctis or open the Main App at https://dstrike.app.',
      apiEndpoints: ['https://dstrike.app/noctis', 'https://dstrike.app'],
      sdkSupport: ['Noctis Web Terminal', 'Prediction API', 'WebSocket']
    },
    caseStudies: [],
    support: {
      sla: '99.99% Mission Availability',
      channel: '24/7 Noctis Intelligence Desk',
      responseHours: '< 10 Minutes'
    }
  },
  {
    id: 'prod_desknote_lime_live',
    name: 'DeskNote — Unified E2EE Field Notebook, Voice & Collaborative Workspace',
    tagline: 'Next-generation encrypted digital notebook, voice transcription, jobsite logs & real-time workspace at desk-note-lime.vercel.app',
    category: 'Software',
    subCategory: 'Productivity & Field Notes',
    icon: '📓',
    badge: '📝 Live at desk-note-lime',
    rating: 4.99,
    reviewsCount: 418,
    activeUsersCount: '24,000+ Active Field & Executive Users',
    pricing: {
      displayPrice: 'Free / Pro',
      billingPeriod: 'instant web workspace',
      hasFreeTrial: true,
      trialDays: 30
    },
    vendor: {
      name: 'DeskNote by Expedite Consults',
      logo: 'https://images.unsplash.com/photo-1517842645767-c639042777db?w=100&auto=format&fit=crop&q=80',
      isVerified: true,
      isFellow: true
    },
    overview: 'DeskNote (https://desk-note-lime.vercel.app/) is the unified end-to-end encrypted field notebook, voice-to-structured-log workspace, and collaborative document studio built for engineers, tradesmen, clinicians, and executive teams.',
    features: [
      { title: 'Instant Cloud & Offline-First Notebook', desc: 'Capture rich technical notes, field inspection logs, cut-lists, and architectural diagrams with sub-millisecond sync.' },
      { title: 'AI Voice-to-Action & Structured Tables', desc: 'Dictate field observations, meeting minutes, or diagnostic codes directly into organized action items.' },
      { title: 'End-to-End Encrypted Workspace', desc: 'Zero-trust local-first storage with seamless cross-device synchronization at https://desk-note-lime.vercel.app/.' }
    ],
    screenshots: ['https://images.unsplash.com/photo-1517842645767-c639042777db?w=800&auto=format&fit=crop&q=80'],
    demoUrl: 'https://desk-note-lime.vercel.app/',
    liveUrl: 'https://desk-note-lime.vercel.app/',
    isVercelLive: true,
    isLaunchpadDeployed: true,
    launchpadCategory: 'trades',
    architecture: {
      title: 'Local-First CRDT & E2EE Sync Engine',
      summary: 'High-speed browser workspace with conflict-free replicated data types and encrypted cloud persistence.',
      layers: ['DeskNote Live Web App (desk-note-lime.vercel.app)', 'CRDT Real-Time Collaboration Engine', 'AES-256 Encrypted Local & Cloud Vault'],
      latency: '< 1ms Keystroke Response',
      dataPrivacy: 'End-to-End Encrypted Notes & Zero-Trust Access'
    },
    integrations: ['ConnectIn NoctisComms', 'PDFAdore', 'PlanGrid', 'Procore', 'GitHub', 'Slack'],
    security: {
      compliance: ['SOC 2 Type II', 'HIPAA / GDPR Ready', 'End-to-End Encryption'],
      encryption: 'AES-256-GCM + TLS 1.3',
      isolation: 'Per-User Isolated Workspace Vault'
    },
    pricingTiers: [
      {
        name: 'DeskNote Live Workspace',
        price: 'Free',
        period: 'instant browser launch',
        description: 'Launch DeskNote directly at https://desk-note-lime.vercel.app/.',
        features: ['Unlimited Rich Field Notes', 'Voice-to-Structured Logs', 'Real-Time Team Sync', 'PDF & Markdown Export'],
        recommended: true,
        ctaText: 'Launch DeskNote Now'
      }
    ],
    reviews: [
      {
        author: 'David Miller',
        role: 'Master Timber Craftsman & Superintendent',
        company: 'Heritage Timber Guild',
        avatar: 'https://images.unsplash.com/photo-1540569014015-19a7be504e3a?w=100&auto=format&fit=crop&q=80',
        rating: 5,
        text: 'DeskNote at desk-note-lime.vercel.app keeps all our jobsite logs, blueprints notes, and daily inspection reports synced across every foreman tablet.',
        date: 'October 24, 2026'
      }
    ],
    documentation: {
      quickstart: 'Open https://desk-note-lime.vercel.app/ in any desktop or mobile browser to start creating encrypted notes and field logs.',
      apiEndpoints: ['https://desk-note-lime.vercel.app/'],
      sdkSupport: ['Web App', 'PWA', 'Mobile Browser']
    },
    caseStudies: [],
    support: {
      sla: '99.99% Uptime',
      channel: 'DeskNote Support & ConnectIn Desk',
      responseHours: '< 1 Hour'
    }
  },
  {
    id: 'prod_expedite_consults_official_portal',
    name: 'Expedite Consults — Official Enterprise Advisory & Cyber Flagship Portal',
    tagline: 'Corporate cybersecurity, DoD RMF/CMMC advisory, Zero Trust architecture & AI governance headquarters at expediteconsults.com',
    category: 'Services',
    subCategory: 'Enterprise Cyber & Federal Advisory',
    icon: '🏛️',
    badge: '🌐 Official Portal (expediteconsults.com)',
    rating: 5.0,
    reviewsCount: 715,
    activeUsersCount: '50,000+ Global Enterprise & Federal Clients',
    pricing: {
      displayPrice: 'Enterprise / Retainer',
      billingPeriod: 'flagship advisory portal',
      hasFreeTrial: true,
      trialDays: 30
    },
    vendor: {
      name: 'Expedite Consults LLC',
      logo: 'https://images.unsplash.com/photo-1486406146926-c627a92ad1ab?w=100&auto=format&fit=crop&q=80',
      isVerified: true,
      isFellow: true
    },
    overview: 'Official digital headquarters of Expedite Consults (https://www.expediteconsults.com). Access enterprise cybersecurity consulting, DoD RMF & DCSA NISP compliance engineering, Zero Trust cloud transformation, fractional CISO retainers, and direct integration with the Sphera Production Launchpad (https://sphera-portal.vercel.app).',
    features: [
      { title: 'Expedite Consults Official Flagship (expediteconsults.com)', desc: 'Enterprise cybersecurity consulting, Zero Trust architecture, federal RMF/CMMC advisory, and executive briefings at https://www.expediteconsults.com.' },
      { title: 'Cleared Federal & Commercial Advisory', desc: 'End-to-end NIST SP 800-53, DoDI 8510.01, FedRAMP High, and SOC 2 Type II engineering delivery.' },
      { title: 'Direct Link to Live Production Launchpad', desc: 'Connected directly to https://sphera-portal.vercel.app for live SaaS platform deployment.' }
    ],
    screenshots: ['https://images.unsplash.com/photo-1486406146926-c627a92ad1ab?w=800&auto=format&fit=crop&q=80'],
    demoUrl: 'https://sphera-portal.vercel.app',
    liveUrl: 'https://www.expediteconsults.com',
    isVercelLive: true,
    isLaunchpadDeployed: true,
    launchpadCategory: 'orchestration',
    architecture: {
      title: 'Expedite Consults Global Enterprise Portal',
      summary: 'Multi-region corporate portal and client engagement gateway.',
      layers: ['Official Flagship (https://www.expediteconsults.com)', 'Executive Advisory & SOW Desk', 'Sphera Production Launchpad Bridge'],
      latency: '< 15ms Global Edge CDN',
      dataPrivacy: 'SOC 2 Type II, NIST 800-53 & Zero-Trust Identity'
    },
    integrations: ['Sphera Portal', 'ConnectLn', 'Aagiis RMF', 'EXPEDITE STRIKE DAST', 'DSTRIKE & Noctis', 'DeskNote', 'PDFAdore'],
    security: {
      compliance: ['SOC 2 Type II', 'NIST SP 800-53 Rev. 5', 'FedRAMP / DoD RMF Aligned', 'ISO 27001'],
      encryption: 'TLS 1.3 + FIDO2 Passkey MFA',
      isolation: 'Enterprise Multi-Enclave Isolation'
    },
    pricingTiers: [
      {
        name: 'Official Portal & Executive Briefing',
        price: '$0',
        period: 'instant portal access',
        description: 'Visit https://www.expediteconsults.com to explore advisory services and enterprise platforms.',
        features: ['Official Flagship (expediteconsults.com)', 'Executive Cyber & RMF Briefings', 'Production Launchpad Access'],
        recommended: true,
        ctaText: 'Open Expedite Consults'
      }
    ],
    reviews: [
      {
        author: 'Commander Robert Hayes',
        role: 'Platform IAM & Super Administrator',
        company: 'ConnectIn Master Control',
        avatar: 'https://images.unsplash.com/photo-1472099645785-5658abf4ff4e?w=400&auto=format&fit=crop&q=80',
        rating: 5,
        text: 'Expedite Consults (expediteconsults.com) and the Sphera Production Launchpad (sphera-portal.vercel.app) anchor our entire security, compliance, and workforce ecosystem.',
        date: 'October 25, 2026'
      }
    ],
    documentation: {
      quickstart: 'Visit https://www.expediteconsults.com for enterprise advisory or https://sphera-portal.vercel.app for the Live Production Launchpad.',
      apiEndpoints: ['https://www.expediteconsults.com', 'https://sphera-portal.vercel.app'],
      sdkSupport: ['Web Portal', 'Executive Advisory']
    },
    caseStudies: [],
    support: {
      sla: '99.99% Enterprise SLA',
      channel: '24/7 Expedite Consults Executive Desk',
      responseHours: '< 15 Minutes'
    }
  },
  {
    id: 'prod_sphera_production_launchpad',
    name: 'Sphera Portal — Live Production Launchpad & Multi-Enclave Cloud OS',
    tagline: 'Live Production Launchpad (sphera-portal.vercel.app) hosting ConnectLn, 137+ Sphera micro-apps, NoctisComms E2EE & Marketplace',
    category: 'Enterprise Solutions',
    subCategory: 'Production Launchpad & Cloud OS',
    icon: '🚀',
    badge: '🚀 Live Production Launchpad',
    rating: 5.0,
    reviewsCount: 640,
    activeUsersCount: '48,000+ Active Cloud Sessions',
    pricing: {
      displayPrice: 'Free / Enterprise',
      billingPeriod: 'production launchpad',
      hasFreeTrial: true,
      trialDays: 30
    },
    vendor: {
      name: 'Expedite Consults · Sphera Cloud',
      logo: 'https://images.unsplash.com/photo-1451187580459-43490279c0fa?w=100&auto=format&fit=crop&q=80',
      isVerified: true,
      isFellow: true
    },
    overview: 'The Live Production Launchpad at https://sphera-portal.vercel.app is the unified cloud operating environment powering ConnectLn (12 profession enclaves), the Solutions & Tools Marketplace, NoctisComms E2EE video/audio meetings, CareerOrbit, and 137+ Sphera enterprise micro-applications.',
    features: [
      { title: 'Live Production Launchpad (sphera-portal.vercel.app)', desc: 'Instant access to the full production portal at https://sphera-portal.vercel.app.' },
      { title: '137+ Sphera Micro-Apps & ConnectLn Enclaves', desc: 'Unified single-sign-on across all 12 industry enclaves, Marketplace tools, and E2EE communications.' },
      { title: 'Paired with Expedite Consults (expediteconsults.com)', desc: 'Backed by Expedite Consults corporate advisory and 24/7 mission support.' }
    ],
    screenshots: ['https://images.unsplash.com/photo-1451187580459-43490279c0fa?w=800&auto=format&fit=crop&q=80'],
    demoUrl: 'https://www.expediteconsults.com',
    liveUrl: 'https://sphera-portal.vercel.app',
    isVercelLive: true,
    isLaunchpadDeployed: true,
    launchpadCategory: 'orchestration',
    architecture: {
      title: 'Sphera Multi-Enclave Edge Cloud OS',
      summary: 'Next.js 16 edge-deployed production launchpad with WebRTC, FIDO2, and isolated enclave state.',
      layers: ['Sphera Production Launchpad (https://sphera-portal.vercel.app)', 'ConnectLn 12-Enclave Graph', '137-App Sphera Runtime'],
      latency: '< 12ms Global Edge Dispatch',
      dataPrivacy: 'Strict Least-Privilege Enclave Isolation'
    },
    integrations: ['Expedite Consults (expediteconsults.com)', 'Aagiis', 'EXPEDITE STRIKE DAST', 'DSTRIKE & Noctis', 'DeskNote', 'PDFAdore'],
    security: {
      compliance: ['SOC 2 Type II', 'NIST SP 800-53', 'FIDO2 / Passkey Ready'],
      encryption: 'TLS 1.3 + AES-256-GCM',
      isolation: 'Per-User & Per-Enclave Vault Isolation'
    },
    pricingTiers: [
      {
        name: 'Sphera Production Launchpad',
        price: '$0',
        period: 'instant cloud launch',
        description: 'Open the Live Production Launchpad at https://sphera-portal.vercel.app.',
        features: ['Live Production Launchpad (sphera-portal.vercel.app)', '137+ Sphera Micro-Apps', 'ConnectLn & NoctisComms E2EE'],
        recommended: true,
        ctaText: 'Launch Sphera Portal'
      }
    ],
    reviews: [],
    documentation: {
      quickstart: 'Launch https://sphera-portal.vercel.app to access the Live Production Launchpad.',
      apiEndpoints: ['https://sphera-portal.vercel.app', 'https://www.expediteconsults.com'],
      sdkSupport: ['Web Cloud OS', 'PWA', 'REST API']
    },
    caseStudies: [],
    support: {
      sla: '99.99% Production Uptime',
      channel: '24/7 Sphera Launchpad Operations',
      responseHours: '< 15 Minutes'
    }
  },
  {
    id: 'prod_pdfadore_suite',
    name: 'PDFAdore — All-in-One Private PDF Tools (31+ Browser Utilities)',
    tagline: 'Merge, split, compress, convert, sign, edit, and protect PDFs in seconds — 100% client-side privacy with zero server uploads',
    category: 'Software',
    subCategory: 'Productivity & Field Notes',
    icon: '📄',
    badge: '🔒 100% Client-Side Privacy',
    rating: 4.99,
    reviewsCount: 845,
    activeUsersCount: '45,000+ Professionals',
    pricing: {
      displayPrice: 'Free',
      billingPeriod: 'no signup required',
      hasFreeTrial: true,
      trialDays: 365
    },
    vendor: {
      name: 'PDFAdore',
      logo: 'https://www.pdfadore.com/apple-icon.png',
      isVerified: true,
      isFellow: true
    },
    overview: 'PDFAdore provides 31+ fast, free, and 100% private online PDF tools directly in your browser. Merge, split, compress, repair, organize, convert to/from Word (.docx), PowerPoint (.pptx), Excel (.xlsx), JPG/PNG, HTML, sign, watermark, unlock, and password-protect PDFs with zero server uploads — your files never leave your device.',
    features: [
      { title: '31+ Complete PDF Tools', desc: 'Merge, Split, Remove Pages, Organize, Compress, Repair, Word/Excel/PPT/JPG/HTML conversion, e-Sign, and Protect.' },
      { title: '100% Client-Side Processing', desc: 'Documents are processed locally inside your browser using WebAssembly — sensitive contracts and blueprints never leave your device.' },
      { title: 'Instant Zero-Friction Workflow', desc: 'No registration required, sub-second document rendering, and precision quality compression presets.' }
    ],
    screenshots: ['https://www.pdfadore.com/opengraph-image'],
    demoUrl: 'https://www.pdfadore.com/',
    liveUrl: 'https://www.pdfadore.com/',
    isVercelLive: true,
    isLaunchpadDeployed: true,
    launchpadCategory: 'ai',
    architecture: {
      title: '100% In-Browser WebAssembly PDF Engine',
      summary: 'Zero-upload local document manipulation engine ensuring complete data sovereignty for legal, medical, cyber, and construction documents.',
      layers: ['Client-Side WebAssembly PDF Core', 'Local Browser Memory Sandbox', 'Zero-Upload Privacy Guard'],
      latency: 'Instant Local Execution',
      dataPrivacy: '100% On-Device (Files Never Leave Browser)'
    },
    integrations: ['Word (.docx)', 'Excel (.xlsx)', 'PowerPoint (.pptx)', 'JPG / PNG', 'HTML', 'ConnectIn Document Vault'],
    security: {
      compliance: ['100% Client-Side Privacy', 'GDPR / HIPAA Friendly', 'Zero Cloud Storage Retention'],
      encryption: 'AES-256 PDF Password Protection',
      isolation: 'Strict Local Browser Sandbox'
    },
    pricingTiers: [
      {
        name: 'PDFAdore All 31 Tools',
        price: 'Free',
        period: 'unlimited browser use',
        description: 'Full access to all 31 PDF organize, optimize, convert, edit, and security tools.',
        features: ['Merge, Split & Compress PDF', 'PDF to Word, Excel, PPT & JPG', 'Sign, Protect & Unlock PDF', '100% Client-Side Privacy'],
        recommended: true,
        ctaText: 'Open PDFAdore Now'
      }
    ],
    reviews: [
      {
        author: 'Elena Rostova',
        role: 'Chief Legal & Compliance Counsel',
        company: 'Sovereign Shield Advisory',
        avatar: 'https://images.unsplash.com/photo-1573496359142-b8d87734a5a2?w=100&auto=format&fit=crop&q=80',
        rating: 5,
        text: 'Because PDFAdore runs 100% client-side in the browser with zero uploads, our legal, healthcare, and defense teams can safely merge, sign, and convert sensitive PDFs without data leakage.',
        date: 'October 20, 2026'
      }
    ],
    documentation: {
      quickstart: 'Visit https://www.pdfadore.com/ and drop any PDF or Office document to merge, compress, convert, or sign directly in your browser.',
      apiEndpoints: ['https://www.pdfadore.com/', 'https://www.pdfadore.com/all-tools'],
      sdkSupport: ['Web Browser (Desktop & Mobile)', 'PWA']
    },
    caseStudies: [],
    support: {
      sla: 'Always-On Client-Side Availability',
      channel: 'PDFAdore Web Portal',
      responseHours: 'Instant'
    }
  },
  // ================= SKILLED TRADES & CARPENTRY =================
  {
    id: 'prod_festool_domino',
    professionEnclave: 'trades_construction',
    name: 'Festool Domino XL DF 700 Joiner System',
    tagline: 'Precision mortise and tenon joinery system for heavy timber and architectural finish wood',
    category: 'Software',
    subCategory: 'Tools & Joinery',
    icon: '🧰',
    badge: '🔨 Guild Verified Spec',
    rating: 4.99,
    reviewsCount: 384,
    activeUsersCount: '4,200+ Master Craftsmen',
    pricing: {
      displayPrice: '$1,650',
      billingPeriod: 'per unit',
      hasFreeTrial: false
    },
    vendor: {
      name: 'Festool USA Pro Center',
      logo: 'https://images.unsplash.com/photo-1540569014015-19a7be504e3a?w=100&auto=format&fit=crop&q=80',
      isVerified: true
    },
    overview: 'The Festool Domino XL DF 700 produces rock-solid mortise and tenon joints up to 140mm depth. Mortising without templates in solid oak, Douglas fir, and exotic hardwoods with sub-millimeter tolerances.',
    features: [
      { title: 'Patented Pendulum Routing', desc: 'Continuous oscillating mortise bit produces flawless slot walls without tearout.' },
      { title: 'Variable Depth Stops', desc: 'Instant adjustment from 15mm to 70mm mortise depth per plunge.' },
      { title: 'Dust Extraction Port', desc: '99.9% dust capture when coupled with Festool CT extractors.' }
    ],
    screenshots: ['https://images.unsplash.com/photo-1513694203232-719a280e022f?w=800&auto=format&fit=crop&q=80'],
    architecture: {
      title: 'Precision Mechanical Routing',
      summary: 'High-torque direct-drive motor with rack-and-pinion height adjustment.',
      layers: ['720W High-Torque Motor', 'Precision Fence Pivot 0-90°', 'Cross Stop Index Pins'],
      latency: 'Instant Setup',
      dataPrivacy: 'Industrial Tooling'
    },
    integrations: ['Festool CT Series Extractors', 'Festool MFS Routing Templates'],
    security: {
      compliance: ['UL / CSA Certified', 'OSHA Dust Standards'],
      encryption: 'N/A',
      isolation: 'Tooling Hardware'
    },
    pricingTiers: [
      {
        name: 'Domino XL DF 700 Set',
        price: '$1,650',
        period: 'one-time',
        description: 'Complete joiner with 12mm cutter, support bracket, and trim stop in Systainer SYS 5.',
        features: ['12mm mortise bit included', 'Trim stop for narrow timber', 'Systainer SYS 5 case', '3-year Festool Service All-Inclusive'],
        ctaText: 'Buy Verified Unit'
      }
    ],
    reviews: [
      {
        author: 'David Miller',
        role: 'Master Timber Carpenter',
        company: 'Heritage Guild',
        avatar: 'https://images.unsplash.com/photo-1540569014015-19a7be504e3a?w=100&auto=format&fit=crop&q=80',
        rating: 5,
        text: 'The Domino XL cut our compound bent fabrication time in half while keeping our joinery tolerances well under 1mm.',
        date: 'October 2, 2026'
      }
    ],
    documentation: {
      quickstart: 'Calibrate fence height against board centerline and set mortise depth stops.',
      apiEndpoints: [],
      sdkSupport: []
    },
    caseStudies: [],
    support: {
      sla: '3-Year All-Inclusive Warranty',
      channel: 'Festool Pro Dealer Network',
      responseHours: '24 Business Hours'
    }
  },
  {
    id: 'prod_leica_disto',
    professionEnclave: 'trades_construction',
    name: 'Leica 3D Disto Total Station Laser Scanner',
    tagline: 'Capture 3D room geometries, uneven walls, and roof rafters directly to CAD DXF',
    category: 'Software',
    subCategory: 'CAD & Measurement',
    icon: '📐',
    badge: '📐 Millimeter Precision',
    rating: 4.95,
    reviewsCount: 160,
    activeUsersCount: '1,800+ Commercial Builders',
    pricing: {
      displayPrice: '$7,800',
      billingPeriod: 'per scanner',
      hasFreeTrial: true,
      trialDays: 7
    },
    vendor: {
      name: 'Leica Geosystems Commercial',
      logo: 'https://images.unsplash.com/photo-1500648767791-00dcc994a43e?w=100&auto=format&fit=crop&q=80',
      isVerified: true
    },
    overview: 'The Leica 3D Disto measures coordinates, angles, and distances in 3D. Projects layout points onto walls and ceilings for timber posts, steel columns, and coffered ceilings.',
    features: [
      { title: 'Real-time DXF/DWG Export', desc: 'Direct wireless export to AutoCAD, Revit, and Chief Architect.' },
      { title: 'Projector Function', desc: 'Projects layout grid lines directly onto concrete slabs and ceiling joists.' }
    ],
    screenshots: ['https://images.unsplash.com/photo-1504307651254-35680f356dfd?w=800&auto=format&fit=crop&q=80'],
    architecture: {
      title: 'Laser Distance & Angular Encoding',
      summary: 'Dual-axis electronic tilt compensation with high-precision optical laser.',
      layers: ['High-Accuracy Laser Distancer', 'Optical Viewfinder Camera', 'Tablet Control Software'],
      latency: 'Real-time telemetry',
      dataPrivacy: 'Local encrypted CAD storage'
    },
    integrations: ['AutoCAD', 'Revit', 'PlanGrid', 'Procore'],
    security: {
      compliance: ['ISO 17123-4 Calibration', 'Class 2 Laser Safety'],
      encryption: 'WPA3 Wireless',
      isolation: 'Local Hardware Enclave'
    },
    pricingTiers: [
      {
        name: 'Commercial Builder Kit',
        price: '$7,800',
        period: 'one-time',
        description: 'Complete 3D Disto unit with tablet, tripod, target marks, and carry case.',
        features: ['Full 3D scan capability', 'Ruggedized Windows tablet', 'Leica calibration certificate'],
        ctaText: 'Request Demo Unit'
      }
    ],
    reviews: [],
    documentation: {
      quickstart: 'Level tripod and calibrate base reference marks using digital optical camera.',
      apiEndpoints: [],
      sdkSupport: []
    },
    caseStudies: [],
    support: {
      sla: '24/7 Field Technical Support',
      channel: 'Leica Geosystems Direct',
      responseHours: '4 Hours'
    }
  },

  // ================= HEALTHCARE & MEDICINE =================
  {
    id: 'prod_butterfly_iq',
    professionEnclave: 'healthcare_medicine',
    name: 'Butterfly iQ3 Whole-Body Handheld Ultrasound',
    tagline: 'Single-probe bedside ultrasound for FAST trauma exams, vascular access, and cardiac sweeps',
    category: 'Software',
    subCategory: 'Diagnostic Devices',
    icon: '🩺',
    badge: '🩺 FDA 510(k) Cleared',
    rating: 4.98,
    reviewsCount: 512,
    activeUsersCount: '28,000+ Physicians & Nurses',
    pricing: {
      displayPrice: '$2,890',
      billingPeriod: 'per probe',
      hasFreeTrial: true,
      trialDays: 30
    },
    vendor: {
      name: 'Butterfly Network Inc.',
      logo: 'https://images.unsplash.com/photo-1559839734-2b71ea197ec2?w=100&auto=format&fit=crop&q=80',
      isVerified: true
    },
    overview: 'Powered by Ultrasound-on-Chip technology, the Butterfly iQ3 replaces curved, linear, and phased array probes with a single semiconductor transducer. Ideal for trauma bay FAST exams and bedside vascular cannulation.',
    features: [
      { title: 'Ultrasound-on-Chip™', desc: 'Single silicon probe scans from deep abdominal aorta to superficial radial artery.' },
      { title: 'iQ Slice Automated Biplane', desc: 'Steer scan planes in real-time without moving the physical probe.' },
      { title: 'HIPAA Compliant Cloud Vault', desc: 'Zero-knowledge PHI storage with direct PACS / Epic EHR integration.' }
    ],
    screenshots: ['https://images.unsplash.com/photo-1519494026892-80bbd2d6fd0d?w=800&auto=format&fit=crop&q=80'],
    architecture: {
      title: 'Semiconductor Ultrasound Array',
      summary: 'CMOS micro-machined capacitive ultrasound transducers with on-die beamforming.',
      layers: ['9,000 Micromachined Transducers', 'Hardware Beamformer ASIC', 'iOS/Android Secure App Engine'],
      latency: '<30ms display latency',
      dataPrivacy: 'HIPAA BAA Compliant & SOC 2 Type II'
    },
    integrations: ['Epic Systems EHR', 'Cerner', 'GE Centricity PACS', 'Philips Vue PACS'],
    security: {
      compliance: ['FDA Cleared', 'CE Mark', 'HIPAA BAA', 'SOC 2 Type II'],
      encryption: 'AES-256 in transit & at rest',
      isolation: 'Zero-Knowledge PHI Enclave'
    },
    pricingTiers: [
      {
        name: 'Clinical Practitioner Edition',
        price: '$2,890',
        period: 'one-time probe + $420/yr cloud',
        description: 'Includes Butterfly iQ3 probe, charging dock, unlimited PACS cloud storage, and biplane imaging.',
        features: ['Full ultrasound presets', 'Needle Viz biplane tracking', 'Unlimited secure DICOM uploads'],
        ctaText: 'Deploy Clinical Probe'
      }
    ],
    reviews: [
      {
        author: 'Dr. Angela Vance, MD',
        role: 'Orthopedic Trauma Surgeon',
        company: 'Johns Hopkins Shock Trauma',
        avatar: 'https://images.unsplash.com/photo-1559839734-2b71ea197ec2?w=100&auto=format&fit=crop&q=80',
        rating: 5,
        text: 'The iQ3 needle tracking makes guided articular injections and bedside hematoma blocks effortless in our Level 1 bay.',
        date: 'October 11, 2026'
      }
    ],
    documentation: {
      quickstart: 'Plug probe into USB-C mobile device and select FAST Abdomen preset.',
      apiEndpoints: ['/api/dicom/upload', '/api/pacs/sync'],
      sdkSupport: ['Butterfly Mobile SDK']
    },
    caseStudies: [],
    support: {
      sla: '99.99% Cloud Uptime SLA',
      channel: 'Clinical Hotline 24/7',
      responseHours: '1 Hour'
    }
  },
  {
    id: 'prod_belmont_infuser',
    professionEnclave: 'healthcare_medicine',
    name: 'Belmont Rapid Infuser RI-2',
    tagline: 'High-speed warmed blood and fluid delivery up to 500 mL/min for trauma resuscitations',
    category: 'Enterprise Solutions',
    subCategory: 'Trauma & Resuscitation',
    icon: '🩸',
    badge: '🏥 Trauma Center RFP',
    rating: 4.99,
    reviewsCount: 198,
    activeUsersCount: '850+ Level 1 Trauma Bays',
    pricing: {
      displayPrice: '$24,500',
      billingPeriod: 'per workstation',
      hasFreeTrial: false
    },
    vendor: {
      name: 'Belmont Medical Technologies',
      logo: 'https://images.unsplash.com/photo-1594824813571-638f02614d3f?w=100&auto=format&fit=crop&q=80',
      isVerified: true
    },
    overview: 'The gold standard in rapid fluid resuscitation. Infuses warmed blood products from 2.5 to 500 mL/min at precise 37.5°C temperature while automatically detecting and venting micro-air bubbles.',
    features: [
      { title: 'Patented Electromagnetic Induction Heating', desc: 'Instantaneous fluid warming without hot spots or hemolysis risk.' },
      { title: 'Two Ultrasonic Air Detectors', desc: 'Failsafe automated line clamping eliminates air embolism risks at high flow rates.' }
    ],
    screenshots: ['https://images.unsplash.com/photo-1584515979956-d9f6e5d09982?w=800&auto=format&fit=crop&q=80'],
    architecture: {
      title: 'Electromagnetic Induction Fluid Warming',
      summary: 'Dual microprocessor closed-loop control monitoring temperature, pressure, and air bubble formation.',
      layers: ['High-Frequency Induction Coils', 'Dual Ultrasonic Air Sensors', 'Positive Displacement Roller Pump'],
      latency: 'Sub-second response',
      dataPrivacy: 'Medical Device Hardware'
    },
    integrations: ['Hospital Central Supply', 'Blood Bank Barcode Scanners'],
    security: {
      compliance: ['FDA PMA Approved', 'IEC 60601-1 Medical Electrical Safety'],
      encryption: 'N/A',
      isolation: 'Isolated Bedside System'
    },
    pricingTiers: [
      {
        name: 'Hospital Trauma Bay Package',
        price: '$24,500',
        period: 'system price',
        description: 'Complete Belmont RI-2 console with IV pole mount, pressure transducer, and starter consumable cassettes.',
        features: ['500 mL/min flow rate', 'Battery backup for patient transport', 'Full biomedical certification'],
        ctaText: 'Submit Hospital RFP'
      }
    ],
    reviews: [
      {
        author: 'Elena Rostova, RN',
        role: 'Trauma Bay Resuscitation Lead',
        company: 'Shock Trauma',
        avatar: 'https://images.unsplash.com/photo-1594824813571-638f02614d3f?w=100&auto=format&fit=crop&q=80',
        rating: 5,
        text: 'The Belmont RI-2 is essential for our Massive Transfusion Protocols. It delivers 4 units of whole blood in under 3 minutes.',
        date: 'October 8, 2026'
      }
    ],
    documentation: {
      quickstart: 'Install disposable cassette and perform 45-second automated saline prime.',
      apiEndpoints: [],
      sdkSupport: []
    },
    caseStudies: [],
    support: {
      sla: 'Biomedical Emergency Response',
      channel: 'Clinical Engineering Support',
      responseHours: '2 Hours'
    }
  },

  // ================= AUTOMOTIVE & FLEET MECHANICS =================
  {
    id: 'prod_snapon_zeus',
    professionEnclave: 'automotive_mechanics',
    name: 'Snap-on ZEUS+ Diagnostic Workstation',
    tagline: 'Flagship scan tool with Fast-Track intelligent diagnostics, OEM cloud flashing, and 4-channel scope',
    category: 'Software',
    subCategory: 'Scan Tools',
    icon: '🧰',
    badge: '🔧 Master Tech Choice',
    rating: 4.97,
    reviewsCount: 420,
    activeUsersCount: '9,200+ Master Technicians',
    pricing: {
      displayPrice: '$11,995',
      billingPeriod: 'per console',
      hasFreeTrial: true,
      trialDays: 14
    },
    vendor: {
      name: 'Snap-on Diagnostics Division',
      logo: 'https://images.unsplash.com/photo-1581092160607-ee22621dd758?w=100&auto=format&fit=crop&q=80',
      isVerified: true
    },
    overview: 'ZEUS+ combines comprehensive multi-brand OEM scan tool diagnostics with Fast-Track Intelligent Diagnostics that filters millions of repair records down to the exact verified component test for the vehicle code.',
    features: [
      { title: 'Fast-Track Intelligent Diagnostics', desc: 'Automatically displays known fixes, TSBs, and guided component tests for active DTC.' },
      { title: 'Integrated 4-Channel Lab Scope', desc: 'High-speed waveform capture with automated signal presets for sensors and actuators.' }
    ],
    screenshots: ['https://images.unsplash.com/photo-1619642751034-765dfdf7c58e?w=800&auto=format&fit=crop&q=80'],
    architecture: {
      title: 'Automotive Embedded Diagnostic OS',
      summary: 'Dual core quad-threaded processing unit with CAN-FD and DoIP (Diagnostics over Internet Protocol) transceivers.',
      layers: ['CAN-FD / DoIP Multiplexer', 'High-Speed Lab Scope A/D', 'Snap-on Cloud Database Engine'],
      latency: '<5ms OBD PID query',
      dataPrivacy: 'Enterprise repair cloud'
    },
    integrations: ['Mitchell 1 ProDemand', 'Snap-on Cloud Portal', 'SureTrack Real Fixes'],
    security: {
      compliance: ['SAE J2534 Pass-thru', 'ISO 13400 DoIP', 'FCA Secure Gateway Authorized'],
      encryption: 'TLS 1.3 OEM Gateway Authentication',
      isolation: 'Hardware Enclave'
    },
    pricingTiers: [
      {
        name: 'Master Tech Complete Kit',
        price: '$11,995',
        period: 'one-time console + software update',
        description: 'Includes ZEUS+ workstation, wireless scan module, 4-channel lead set, capacitive probe, and docking cradle.',
        features: ['Full European, Asian, and Domestic coverage', 'FCA & Ford Security Gateway access', '2-year software warranty'],
        ctaText: 'Order Diagnostic Station'
      }
    ],
    reviews: [
      {
        author: 'Marcus Miller, ASE Master Tech',
        role: 'Shop Foreman',
        company: 'Penske Auto Group',
        avatar: 'https://images.unsplash.com/photo-1581092160607-ee22621dd758?w=100&auto=format&fit=crop&q=80',
        rating: 5,
        text: 'The Fast-Track diagnostics on ZEUS+ pinpoints bad grounds and intermittently sticking solenoids faster than any tool on the market.',
        date: 'October 10, 2026'
      }
    ],
    documentation: {
      quickstart: 'Plug wireless VCI into OBD-II port, select vehicle VIN decode, and view intelligent code results.',
      apiEndpoints: [],
      sdkSupport: []
    },
    caseStudies: [],
    support: {
      sla: 'Snap-on Tech Rep On-Site Visits',
      channel: 'Snap-on Diagnostic Hotline',
      responseHours: 'Instant Call-In'
    }
  },
  {
    id: 'prod_pico_4425a',
    professionEnclave: 'automotive_mechanics',
    name: 'PicoScope 4425A 4-Channel Master Diagnostic Kit',
    tagline: 'High-speed oscilloscope with Connect-Detect smart probes for CAN-FD, sensors, and secondary ignition',
    category: 'Software',
    subCategory: 'Oscilloscopes',
    icon: '⚡',
    badge: '⚡ Waveform Master Kit',
    rating: 4.99,
    reviewsCount: 310,
    activeUsersCount: '6,400+ Diagnostic Specialists',
    pricing: {
      displayPrice: '$3,850',
      billingPeriod: 'per master kit',
      hasFreeTrial: false
    },
    vendor: {
      name: 'Pico Technology Automotive',
      logo: 'https://images.unsplash.com/photo-1581092160607-ee22621dd758?w=100&auto=format&fit=crop&q=80',
      isVerified: true
    },
    overview: 'The PicoScope 4425A is the global benchmark for oscilloscope diagnostics. Features 400 MS/s sample rates, 12-bit resolution, and PicoBNC+ intelligent probes that automatically configure voltage ranges and scales in PicoScope 7.',
    features: [
      { title: 'PicoBNC+ Smart Probe Recognition', desc: 'The software instantly sets up scales and probes when clicked into the BNC connector.' },
      { title: 'CAN-FD Serial Bus Decoding', desc: 'Hardware decoding of packet arbitration, payload bytes, and CRC error flags in real-time.' }
    ],
    screenshots: ['https://images.unsplash.com/photo-1617788138017-80ad40651399?w=800&auto=format&fit=crop&q=80'],
    architecture: {
      title: 'High-Speed Analog Waveform Digitizer',
      summary: '4 floating input channels with 250M buffer memory and 12-bit vertical resolution.',
      layers: ['High-Bandwidth 20MHz Analog Front-End', 'Deep Memory Buffer', 'PicoScope 7 Cloud Waveform Library'],
      latency: 'Real-time oscilloscope capture',
      dataPrivacy: 'Local scope data'
    },
    integrations: ['PicoScope 7 Automotive', 'WPS500X Pressure Transducer', 'NVH Optical Balance Sensor'],
    security: {
      compliance: ['CE / UKCA Certified', 'CAT I 100V Floating Inputs'],
      encryption: 'N/A',
      isolation: 'Galvanically Isolated BNC Probes'
    },
    pricingTiers: [
      {
        name: '4-Channel Master Diagnostic Kit',
        price: '$3,850',
        period: 'complete kit',
        description: 'Includes PicoScope 4425A, 4 smart leads, 2000A/200A AC/DC current clamp, 60A current clamp, secondary ignition pickup, and heavy-duty case.',
        features: ['4x PicoBNC+ test leads', 'Current clamps included', 'Lifetime software updates'],
        ctaText: 'Acquire Master Kit'
      }
    ],
    reviews: [],
    documentation: {
      quickstart: 'Install PicoScope 7 software, connect USB cable, and attach PicoBNC+ smart probe to Channel A.',
      apiEndpoints: [],
      sdkSupport: []
    },
    caseStudies: [],
    support: {
      sla: 'Lifetime Free Software Updates',
      channel: 'Pico Auto Support Team',
      responseHours: '24 Hours'
    }
  },

  // ================= CYBERSECURITY & TECH =================
  {
    id: 'prod_aegis_mission_control',
    name: 'Ægis — Mission Control Launchpad',
    tagline: 'Unified Fleet Gateway, 12-Service SOC Switcher & Real-Time CVE Intelligence Matrix',
    category: 'Software',
    subCategory: 'Cybersecurity',
    launchpadCategory: 'orchestration',
    isLaunchpadDeployed: true,
    isVercelLive: true,
    livePort: 9000,
    icon: '🚀',
    badge: '🚀 VERCEL LIVE · FLEET GATEWAY',
    rating: 4.99,
    reviewsCount: 342,
    activeUsersCount: '18,500+ Security Engineers & SOC Operators',
    pricing: {
      displayPrice: '$0',
      billingPeriod: 'Open Ecosystem Gateway',
      hasFreeTrial: true,
      trialDays: 30
    },
    vendor: {
      name: 'Expedite Consults Core Systems',
      logo: 'https://images.unsplash.com/photo-1550745165-9bc0b252726f?w=100&auto=format&fit=crop&q=80',
      isVerified: true,
      isFellow: true
    },
    overview: 'Ægis Mission Control (https://ecosystem-launchpad.vercel.app/) is the central command console and real-time fleet gateway for the entire Expedite Consults cybersecurity ecosystem. It connects 12 standalone security platforms, monitors 68+ operational modules, streams real-time CVE threat intelligence, polls Neo4j graph databases, and orchestrates offense, defense, and governance operations from a single unified pane of glass.',
    features: [
      { title: '12-Service Autonomous Fleet Switcher', desc: 'Instant 1-click launchpad across SAST, DAST, ASPM, Red Team AD RedOps, Threat Intel, GRC, DFIR, and Executive SOC dashboards.' },
      { title: 'Real-Time Fleet Health Poller', desc: 'Continuous heartbeat monitoring and live telemetry across local microservices (Ports 9000, 9011, 9012, 9014, 9015, 9020) and Vercel cloud deployments.' },
      { title: 'Live CVE Threat Intelligence Ticker', desc: 'Continuous CVE streaming and automated attack surface correlation against Neo4j knowledge graphs.' },
      { title: 'Unified Authentication & CORS Gateway', desc: 'Zero-trust gateway interconnecting Dash/Plotly, FastAPI, Next.js, and Python 3.14 analysis engines.' }
    ],
    screenshots: [
      'https://images.unsplash.com/photo-1551288049-bebda4e38f71?w=800&auto=format&fit=crop&q=80',
      'https://images.unsplash.com/photo-1526374965328-7f61d4dc18c5?w=800&auto=format&fit=crop&q=80',
      'https://images.unsplash.com/photo-1558494949-ef010cbdcc31?w=800&auto=format&fit=crop&q=80'
    ],
    demoUrl: 'https://ecosystem-launchpad.vercel.app/',
    liveUrl: 'https://ecosystem-launchpad.vercel.app/',
    architecture: {
      title: 'Distributed Fleet Event Gateway & Multiplexer',
      summary: 'High-concurrency reverse proxy and health-polling matrix with sub-millisecond status dispatch.',
      layers: ['Next.js / Vercel Edge Runtime', 'FastAPI / Python 3.14 Gateway Engine', 'Neo4j Graph Database Telemetry', 'Multi-Port CORS Multiplexer'],
      latency: '< 5ms Gateway Dispatch',
      dataPrivacy: 'Air-gapped SOC telemetry with TLS 1.3 encryption and zero payload retention.'
    },
    integrations: ['Ægis SOC (Port 8050)', 'SAST Proof Validation (Port 3005)', 'AXIOM ASPM (Port 9012)', 'Autonomous PenTest (Port 9011)', 'GRC Posture (Port 9017)', 'DFIR Suite (Port 9018)', 'Neo4j Enterprise'],
    security: {
      compliance: ['FedRAMP High', 'DoD IL5 / cATO Ready', 'NIST 800-53 Rev 5', 'PCI DSS 4.0', 'SOC 2 Type II'],
      encryption: 'AES-256-GCM at rest · TLS 1.3 mTLS with hardware TPM keys',
      isolation: 'Zero-trust tenant isolation with dedicated fleet routing'
    },
    pricingTiers: [
      {
        name: 'Community Gateway',
        price: '$0',
        period: 'Open Access',
        description: 'Complete access to the public cloud launchpad, CVE threat ticker, and service directory.',
        features: ['12-Service Fleet Switcher', 'Live CVE Ticker', 'Vercel Cloud Integration', 'Public SOC Telemetry'],
        ctaText: 'Launch Mission Control'
      },
      {
        name: 'Enterprise SOC Control',
        price: '$599',
        period: '/ month',
        description: 'Full multi-cluster health polling, custom local port routing, and private Neo4j attack graph synchronization.',
        recommended: true,
        features: ['Unlimited Fleet Polling', 'Private Neo4j Attack Graph Sync', 'Automated CVE Webhook Alerts', 'Cross-Platform Incident Escalation', 'Priority 24/7 SLA Support'],
        ctaText: 'Start Enterprise License'
      },
      {
        name: 'Federal & Defense cATO',
        price: 'Custom',
        period: 'annual contract',
        description: 'Dedicated air-gapped on-premises appliance with FIPS 140-3 hardware tokens and continuous ATO compliance.',
        features: ['Air-Gapped Sovereign Deployment', 'DoD IL5 / IL6 Compliance Pack', 'Dedicated Hardware Gateway', '24/7 Red-Phone Mission Support'],
        ctaText: 'Contact Defense Systems'
      }
    ],
    reviews: [
      {
        author: 'Marcus Vance',
        role: 'Chief Information Security Officer',
        company: 'Apex Defense Technologies',
        avatar: 'https://images.unsplash.com/photo-1507003211169-0a1dd7228f2d?w=100&auto=format&fit=crop&q=80',
        rating: 5,
        text: 'Ægis Mission Control gives our SOC team instant situational awareness across every single scanner, dashboard, and attack graph with zero friction.',
        date: 'October 12, 2026'
      },
      {
        author: 'Elena Rostova',
        role: 'Lead DevSecOps Architect',
        company: 'Vanguard Cyber Systems',
        avatar: 'https://images.unsplash.com/photo-1534528741775-53994a69daeb?w=100&auto=format&fit=crop&q=80',
        rating: 5,
        text: 'The ability to switch between SAST proof validation, ASPM, and autonomous exploit queues from one high-performance dashboard is unprecedented.',
        date: 'October 15, 2026'
      }
    ],
    documentation: {
      quickstart: 'Access the production deployment directly at https://ecosystem-launchpad.vercel.app/ or start local gateway via python launchpad/fleet_gateway.py --port 9000.',
      apiEndpoints: ['GET /api/fleet/status', 'GET /api/cve/active', 'POST /api/fleet/poll'],
      sdkSupport: ['TypeScript', 'Python 3.14', 'REST', 'WebSocket']
    },
    caseStudies: [
      {
        customer: 'Global Defense Consortium',
        logo: 'https://images.unsplash.com/photo-1550745165-9bc0b252726f?w=100&auto=format&fit=crop&q=80',
        headline: 'Unified 12 Cyber Platforms into a Single Screen with Zero Latency',
        results: ['100% elimination of fragmented security portals', 'Sub-5ms status dispatch across 68+ modules', 'Immediate incident response acceleration']
      }
    ],
    support: {
      sla: '99.99% Availability Guarantee',
      channel: 'Mission Control Operations Desk',
      responseHours: '< 15 Minutes'
    }
  },
  {
    id: 'prod_axiom',
    name: 'AXIOM AI-Powered Cyber Suite',
    tagline: 'Autonomous AI Threat Detection, Posture Correlation & Exploit Neutralization',
    category: 'Software',
    subCategory: 'Cybersecurity',
    launchpadCategory: 'security',
    isLaunchpadDeployed: true,
    livePort: 9012,
    icon: '⚡',
    badge: '⚡ PORT 9012 · ASPM Flagship',
    rating: 4.98,
    reviewsCount: 218,
    activeUsersCount: '14,800+ Active Nodes',
    pricing: {
      displayPrice: '$499',
      billingPeriod: '/ month',
      hasFreeTrial: true,
      trialDays: 14
    },
    vendor: {
      name: 'Expedite Consults Core Labs',
      logo: 'https://images.unsplash.com/photo-1550745165-9bc0b252726f?w=100&auto=format&fit=crop&q=80',
      isVerified: true,
      isFellow: true
    },
    overview: 'AXIOM is an enterprise-grade agentic AI security platform combining continuous ASPM telemetry, real-time eBPF microVM monitoring, and automated remediation PR generation to secure hybrid cloud ecosystems.',
    features: [
      { title: 'Autonomous Multi-Agent Pentesting', desc: 'Weaponized exploit validation safely sandboxed to verify zero false positives.' },
      { title: 'AI-BOM & LLM Guardrails', desc: 'Scan training pipelines, tokenized prompts, and third-party AI agents for prompt injections and nonce bypasses.' },
      { title: 'Checkmarx MCP & GitHub Auto-PR Assist', desc: 'Generates secure pull requests with unit tests directly in your CI/CD repository.' },
      { title: 'Neo4j Blast Radius Graphing', desc: 'Visualizes attack choke points and identity privilege escalation paths in real time.' }
    ],
    screenshots: [
      'https://images.unsplash.com/photo-1550751827-4bd374c3f58b?w=800&auto=format&fit=crop&q=80',
      'https://images.unsplash.com/photo-1526374965328-7f61d4dc18c5?w=800&auto=format&fit=crop&q=80',
      'https://images.unsplash.com/photo-1558494949-ef010cbdcc31?w=800&auto=format&fit=crop&q=80'
    ],
    demoUrl: 'http://localhost:9012/',
    liveUrl: 'http://localhost:9012',
    architecture: {
      title: 'Decentralized MicroVM Agent Mesh',
      summary: 'Runs telemetry collectors in lightweight WebAssembly enclaves while aggregating cryptographic attack graphs via Rust distributed workers.',
      layers: ['Next.js 16 Web Dashboard', 'GraphQL & MCP Server Gateway', 'Neo4j Blast Radius Engine', 'eBPF Kernel Telemetry'],
      latency: '< 18ms real-time event pipeline',
      dataPrivacy: 'Zero customer source code retention, 100% on-prem / sovereign VPC capable.'
    },
    integrations: ['AWS Security Hub', 'Checkmarx MCP', 'Slack', 'Jira Software', 'GitHub Actions', 'Datadog', 'Splunk SIEM', 'Kubernetes'],
    security: {
      compliance: ['SOC 2 Type II', 'FedRAMP High Ready', 'HIPAA BAA Compliant', 'ISO 27001'],
      encryption: 'AES-256-GCM at rest · TLS 1.3 mTLS with hardware TPM keys',
      isolation: 'Dedicated tenant enclave per enterprise deployment'
    },
    pricingTiers: [
      {
        name: 'Starter Cloud',
        price: '$499',
        period: '/ month',
        description: 'Ideal for fast-scaling engineering teams securing up to 50 cloud repositories.',
        features: ['Up to 50 Repositories', 'Continuous AI-BOM Scanning', 'Checkmarx MCP Integration', 'Slack & Jira Realtime Alerts', '14-Day Free Trial'],
        ctaText: 'Start 14-Day Free Trial'
      },
      {
        name: 'Enterprise Scale',
        price: '$1,850',
        period: '/ month',
        description: 'Full autonomous offensive validation, blast radius choke point graphs, and auto-PR assists.',
        recommended: true,
        features: ['Unlimited Repositories & MicroVMs', 'Autonomous Weaponized Exploit Queue', 'Neo4j Blast Radius Attack Graphs', 'Custom MCP Tool Server Connectors', '24/7 Dedicated Cyber Engineer SLA'],
        ctaText: 'Buy Enterprise License'
      },
      {
        name: 'Defense Enclave (On-Prem)',
        price: 'Custom',
        period: 'annual contract',
        description: 'Air-gapped sovereign deployment with FIPS 140-3 hardware enclave support.',
        features: ['Air-Gapped / IL-5 / IL-6 Ready', 'Dedicated Custom LLM Fine-Tuning', 'Continuous ATO Compliance Pack', 'Direct Engineering Hotline'],
        ctaText: 'Contact Defense Solutions'
      }
    ],
    reviews: [
      {
        author: 'Marcus Vance',
        role: 'VP of Information Security',
        company: 'CloudScale Global',
        avatar: 'https://images.unsplash.com/photo-1507003211169-0a1dd7228f2d?w=100&auto=format&fit=crop&q=80',
        rating: 5,
        text: 'AXIOM cut our vulnerability triage time by 78%. The auto-PR generator writes cleaner code and tests than our tier 2 security analysts.',
        date: 'August 2026'
      },
      {
        author: 'Dr. Elena Rostova',
        role: 'Chief AI Safety Scientist',
        company: 'Stanford AI Labs',
        avatar: 'https://images.unsplash.com/photo-1573496359142-b8d87734a5a2?w=100&auto=format&fit=crop&q=80',
        rating: 5,
        text: 'The AI-BOM and prompt injection validation features are lightyears ahead of standard static scanners. Essential for agentic systems.',
        date: 'July 2026'
      }
    ],
    documentation: {
      quickstart: 'npm install @expedite/axiom-agent && npx axiom init --token=$EXPEDITE_KEY',
      apiEndpoints: ['POST /api/v1/scan/hybrid', 'POST /api/v1/exploit/sandbox-verify', 'GET /api/v1/graph/blast-radius'],
      sdkSupport: ['TypeScript / Node.js', 'Python 3.12+', 'Go 1.23+', 'Rust']
    },
    caseStudies: [
      {
        customer: 'Horizon FinTech Group',
        logo: 'https://images.unsplash.com/photo-1563986768609-322da13575f3?w=100&auto=format&fit=crop&q=80',
        headline: 'Automated 100% of SOC2 Type II AppSec Evidence for Series B Audit',
        results: ['Zero critical vulnerabilities in production', '600+ engineer hours saved annually', 'Instant board PDF reports']
      }
    ],
    support: {
      sla: '99.99% Availability Guarantee',
      channel: 'Dedicated Slack Connect Channel & Encrypted Ticket Terminal',
      responseHours: '< 15 Minutes for P1 Security Incidents'
    }
  },
  {
    id: 'prod_11_dast',
    professionEnclave: 'tech_cybersecurity',
    name: '11-DAST Dynamic Pentesting Platform',
    tagline: 'Autonomous dynamic vulnerability scanner, API fuzzing engine & attack surface analyzer',
    category: 'Software',
    subCategory: 'Cybersecurity',
    launchpadCategory: 'security',
    isLaunchpadDeployed: true,
    icon: '🎯',
    badge: '⚡ Live Vercel Pentest',
    rating: 4.97,
    reviewsCount: 182,
    activeUsersCount: '9,200+ Scans Completed',
    pricing: {
      displayPrice: '$499',
      billingPeriod: '/ month',
      hasFreeTrial: true,
      trialDays: 14
    },
    vendor: {
      name: 'Expedite Offensive Red Team',
      logo: 'https://images.unsplash.com/photo-1526374965328-7f61d4dc18c5?w=100&auto=format&fit=crop&q=80',
      isVerified: true,
      isFellow: true
    },
    overview: 'Production-ready dynamic application security testing (DAST) platform for enterprise APIs, single-page web applications, and authenticated user flows with automated exploit verification.',
    features: [
      { title: 'Automated Web & API Crawling', desc: 'Discovers REST, GraphQL, and WebSocket endpoints with authenticated token injection.' },
      { title: 'Active Exploitation Verification', desc: 'Tests SQLi, SSRF, XSS, and command injections in safe microVM sandboxes.' },
      { title: 'Zero False Positive Proofs', desc: 'Attaches executable cURL reproduction commands and response traces to every finding.' }
    ],
    screenshots: [
      'https://images.unsplash.com/photo-1526374965328-7f61d4dc18c5?w=800&auto=format&fit=crop&q=80',
      'https://images.unsplash.com/photo-1550751827-4bd374c3f58b?w=800&auto=format&fit=crop&q=80'
    ],
    demoUrl: 'https://11-dast-security-platform.vercel.app',
    liveUrl: 'https://11-dast-security-platform.vercel.app/engine',
    isVercelLive: true,
    architecture: {
      title: 'Distributed Asynchronous Scanning Engine',
      summary: 'Stateless scanning workers executed on serverless edge nodes.',
      layers: ['Next.js App Router', 'Playwright Headless Browser Fleet', 'PostgreSQL Vulnerability DB'],
      latency: '< 15ms endpoint probe',
      dataPrivacy: 'All target data encrypted in transit and at rest with customer-managed keys.'
    },
    integrations: ['GitHub Actions', 'GitLab CI', 'Jira', 'Slack', 'DefectDojo'],
    security: {
      compliance: ['SOC 2 Type II', 'OWASP Top 10', 'FedRAMP High'],
      encryption: 'TLS 1.3 / AES-256',
      isolation: 'Ephemeral container isolation'
    },
    pricingTiers: [
      {
        name: 'Starter Pentest',
        price: '$499',
        period: '/ month',
        description: 'Continuous DAST scanning for up to 5 web apps and 20 APIs.',
        features: ['5 Web Applications', '20 API Endpoints', 'Weekly Automated Scans', 'PDF Audit Reports'],
        ctaText: 'Start Free Trial'
      },
      {
        name: 'Enterprise Defense',
        price: '$1,499',
        period: '/ month',
        recommended: true,
        description: 'Unlimited continuous scans, custom header auth, and CI/CD gating.',
        features: ['Unlimited Targets', 'CI/CD Break-Build Gates', 'Real-time Webhook Alerts', 'Dedicated AppSec Specialist'],
        ctaText: 'Launch Enterprise'
      }
    ],
    reviews: [
      {
        author: 'Marcus Vance',
        role: 'VP Defense Systems',
        company: 'Defense Systems Group',
        avatar: 'https://images.unsplash.com/photo-1507003211169-0a1dd7228f2d?w=100&auto=format&fit=crop&q=80',
        rating: 5,
        text: 'The automated proof-of-concept verification saved our team dozens of hours of manual verification.',
        date: 'September 2026'
      }
    ],
    documentation: {
      quickstart: 'npx dast-cli scan --target=https://api.yourdomain.com --auth=Bearer token',
      apiEndpoints: ['POST /api/v1/scan', 'GET /api/v1/scan/:id/status'],
      sdkSupport: ['TypeScript', 'Python', 'Go']
    },
    caseStudies: [],
    support: {
      sla: '99.99% Uptime',
      channel: 'Slack Connect & Portal Ticket',
      responseHours: '< 1 Hour'
    }
  },
  {
    id: 'prod_16_malware',
    professionEnclave: 'tech_cybersecurity',
    name: '16-Malware Analysis & Detonation Hypervisor',
    tagline: 'Automated bare-metal detonation sandbox, Ghidra reverse engineering & YARA generator',
    category: 'Software',
    subCategory: 'Cybersecurity',
    launchpadCategory: 'security',
    isLaunchpadDeployed: true,
    icon: '🔬',
    badge: '☣️ Live Sandboxing',
    rating: 4.96,
    reviewsCount: 142,
    activeUsersCount: '3,800+ Samples Analyzed',
    pricing: {
      displayPrice: '$650',
      billingPeriod: '/ month',
      hasFreeTrial: true,
      trialDays: 7
    },
    vendor: {
      name: 'Expedite DFIR Labs',
      logo: 'https://images.unsplash.com/photo-1563986768609-322da13575f3?w=100&auto=format&fit=crop&q=80',
      isVerified: true
    },
    overview: 'High-security dynamic malware detonation and reverse engineering platform with automated memory forensics, syscall tracing, and Ghidra decompilation in isolated hypervisors.',
    features: [
      { title: 'Bare-Metal Detonation', desc: 'Traces kernel-level hooking, hollowed processes, and reflective DLL injection in isolated microVMs.' },
      { title: 'Interactive Ghidra Decompiler', desc: 'Browse decompiled C pseudocode and control-flow graphs directly in your browser.' },
      { title: 'Automated YARA Authoring', desc: 'Produces production-ready YARA rules for newly unpacked payload signatures.' }
    ],
    screenshots: [
      'https://images.unsplash.com/photo-1563986768609-322da13575f3?w=800&auto=format&fit=crop&q=80'
    ],
    demoUrl: 'https://16-malware-analysis-platform.vercel.app',
    liveUrl: 'https://16-malware-analysis-platform.vercel.app',
    isVercelLive: true,
    architecture: {
      title: 'Hypervisor Detonation Engine',
      summary: 'Air-gapped Firecracker microVMs with kernel-level eBPF tracing.',
      layers: ['Web Hypervisor UI', 'Kernel eBPF Telemetry', 'Ghidra Headless Analyzer'],
      latency: '< 20ms instruction tracing',
      dataPrivacy: 'Samples automatically sanitized and encrypted in air-gapped enclaves.'
    },
    integrations: ['MISP', 'OpenCTI', 'Elastic SIEM', 'Splunk'],
    security: {
      compliance: ['NIST SP 800-61', 'DoD 8570'],
      encryption: 'AES-256 GCM',
      isolation: 'Hardware virtualized air-gap'
    },
    pricingTiers: [
      {
        name: 'DFIR Tier',
        price: '$650',
        period: '/ month',
        description: 'Up to 50 sample detonations per day with full Ghidra disassembly reports.',
        features: ['50 Detonations / Day', 'Full Memory Dumps', 'Automated YARA Rules', 'MITRE ATT&CK Mapping'],
        ctaText: 'Start Free Trial'
      }
    ],
    reviews: [],
    documentation: {
      quickstart: 'curl -X POST https://16-malware-analysis-platform.vercel.app/api/analyze -F "sample=@malware.bin"',
      apiEndpoints: ['POST /api/analyze', 'GET /api/report/:id'],
      sdkSupport: ['Python', 'REST']
    },
    caseStudies: [],
    support: {
      sla: '99.9% Uptime',
      channel: 'Dedicated DFIR Channel',
      responseHours: '< 30 Minutes'
    }
  },
  {
    id: 'prod_aegis_rmf',
    professionEnclave: 'law_gov_defense',
    name: 'Aegis RMF Continuous ATO Platform',
    tagline: 'Automated NIST SP 800-53 Rev 5 compliance, eMASS artifact sync & continuous authorization',
    category: 'Enterprise Solutions',
    subCategory: 'cATO & Governance',
    icon: '🛡️',
    badge: '🏛️ Live NIST SP 800-53',
    rating: 4.99,
    reviewsCount: 312,
    activeUsersCount: '48 Federal Systems Authorized',
    pricing: {
      displayPrice: '$1,200',
      billingPeriod: '/ month',
      hasFreeTrial: true,
      trialDays: 30
    },
    vendor: {
      name: 'Expedite Consults Defense Advisory',
      logo: 'https://images.unsplash.com/photo-1507003211169-0a1dd7228f2d?w=100&auto=format&fit=crop&q=80',
      isVerified: true,
      isFellow: true
    },
    overview: 'Aegis RMF transforms months of manual NIST SP 800-53 Rev 5 and DoD RMF compliance paperwork into real-time machine-readable OSCAL and eMASS evidence packages for automated continuous ATO.',
    features: [
      { title: 'Automated 800-53 Rev 5 Controls', desc: 'Maps telemetry directly to AC, AU, IA, SC, and SI control requirements.' },
      { title: 'Direct eMASS & OSCAL Export', desc: 'One-click generation of System Security Plans (SSP) and SAR test evidence.' },
      { title: 'Continuous Assessment', desc: 'Real-time drift detection flags unapproved config alterations before audit cycles.' }
    ],
    screenshots: [
      'https://images.unsplash.com/photo-1589829545856-d10d557cf95f?w=800&auto=format&fit=crop&q=80'
    ],
    demoUrl: 'https://aagiis.com/',
    liveUrl: 'https://aagiis.com/',
    isVercelLive: true,
    architecture: {
      title: 'OSCAL Policy-as-Code Engine',
      summary: 'Deterministic compliance telemetry pipeline parsing cloud infrastructure manifests.',
      layers: ['eMASS REST Gateway', 'NIST SP 800-53 Engine', 'Audit Log Attestation Enclave'],
      latency: 'Continuous real-time compliance score',
      dataPrivacy: 'FedRAMP High & ITAR compliant data sovereignty.'
    },
    integrations: ['AWS GovCloud', 'Azure Government', 'eMASS', 'Jira Service Desk', 'GitLab'],
    security: {
      compliance: ['NIST SP 800-53 Rev 5', 'FedRAMP High', 'CMMC 2.0 Level 3', 'DoD IL5/IL6'],
      encryption: 'FIPS 140-3 Level 2 HSM',
      isolation: 'Dedicated VPC Enclave'
    },
    pricingTiers: [
      {
        name: 'Federal System Pack',
        price: '$1,200',
        period: '/ month',
        description: 'Complete continuous ATO automation for 1 federal system boundary.',
        features: ['Full NIST 800-53 Rev 5 Controls', 'eMASS OSCAL Sync', 'Automated POAM Tracking', 'Continuous Evidence Collector'],
        ctaText: 'Schedule cATO Demo'
      }
    ],
    reviews: [
      {
        author: 'Commander Robert Hayes',
        role: 'Platform IAM & Super Administrator',
        company: 'ConnectIn Master Control',
        avatar: 'https://images.unsplash.com/photo-1472099645785-5658abf4ff4e?w=400&auto=format&fit=crop&q=80',
        rating: 5,
        text: 'Aegis reduced our cATO preparation from 9 months to under 3 weeks with automated OSCAL evidence generation.',
        date: 'October 2026'
      }
    ],
    documentation: {
      quickstart: 'npx aegis-rmf audit --boundary=fedramp-high --oscal-out=./ssp.json',
      apiEndpoints: ['POST /api/v1/controls/validate', 'GET /api/v1/emass/package'],
      sdkSupport: ['TypeScript', 'Python', 'Go']
    },
    caseStudies: [],
    support: {
      sla: '99.99% Government SLA',
      channel: 'TS/SCI Cleared Advisory Hotline & Encrypted Chat',
      responseHours: '< 15 Minutes'
    }
  },
  {
    id: 'prod_05_sast',
    name: '05-SAST — Static Application Security & Penetration Testing Platform',
    tagline: 'Sub-4ms AST static code analysis, real-time penetration testing vulnerability detection & automated fix PR dispatch (05-sast-platform.vercel.app)',
    category: 'Software',
    subCategory: 'Penetration Testing & DevSecOps (SAST)',
    icon: '🔍',
    badge: '⚡ Live PenTest & SAST',
    rating: 4.99,
    reviewsCount: 328,
    activeUsersCount: '64,000+ Repos Analyzed',
    pricing: {
      displayPrice: '$199',
      billingPeriod: '/ month',
      hasFreeTrial: true,
      trialDays: 14
    },
    vendor: {
      name: 'Expedite DevSecOps & Offensive Labs',
      logo: 'https://images.unsplash.com/photo-1534528741775-53994a69daeb?w=100&auto=format&fit=crop&q=80',
      isVerified: true,
      isFellow: true
    },
    overview: 'Ultra-fast static code security analysis and penetration testing engine (https://05-sast-platform.vercel.app) for TypeScript, Rust, Go, Python, and Java. Parses Abstract Syntax Trees to catch tainted user input, verify exploitability, and automatically draft verified GitHub remediation PRs.',
    features: [
      { title: 'Sub-4ms Incremental AST Parsing', desc: 'Runs seamlessly in CI/CD pipelines without delaying developer pull requests.' },
      { title: 'Automated Fix PR Dispatch', desc: 'Dispatches ready-to-merge GitHub pull requests with passing unit tests to fix identified bugs.' },
      { title: 'Taint Flow & PenTest Verification', desc: 'Traces data flow from unauthenticated HTTP inputs straight to database execution sinks.' }
    ],
    screenshots: ['https://images.unsplash.com/photo-1550751827-4bd374c3f58b?w=800&auto=format&fit=crop&q=80'],
    demoUrl: 'https://05-sast-platform.vercel.app',
    liveUrl: 'https://05-sast-platform.vercel.app',
    isVercelLive: true,
    isLaunchpadDeployed: true,
    launchpadCategory: 'security',
    architecture: {
      title: 'WebAssembly AST Parsing Engine',
      summary: 'High-speed Rust WebAssembly core executing in memory without source code persistence.',
      layers: ['GitHub App Webhook', 'Wasm Taint Analyzer', 'Auto-PR Code Transformer'],
      latency: '< 4ms per 1,000 LOC',
      dataPrivacy: 'Source code is parsed in memory and never stored on remote servers.'
    },
    integrations: ['GitHub', 'GitLab', 'Bitbucket', 'VS Code', 'JetBrains', 'Trepath 2.0'],
    security: {
      compliance: ['SOC 2 Type II', 'OWASP Top 10', 'CWE/SANS Top 25', 'NIST 800-115'],
      encryption: 'Ephemeral in-memory execution',
      isolation: 'Zero code retention policy'
    },
    pricingTiers: [
      {
        name: 'Developer & PenTest Pro',
        price: '$199',
        period: '/ month',
        description: 'Unlimited static & penetration scans for up to 20 developer seats and 50 repositories.',
        features: ['50 Repositories', 'Auto-PR Remediation', 'IDE Extension', 'CI/CD Break-Build Gates'],
        recommended: true,
        ctaText: 'Launch 05-SAST Platform'
      }
    ],
    reviews: [],
    documentation: {
      quickstart: 'Visit https://05-sast-platform.vercel.app or run npx sast-scan --repo=current --auto-pr=true',
      apiEndpoints: ['https://05-sast-platform.vercel.app', 'POST /api/scan/ast', 'GET /api/scan/report'],
      sdkSupport: ['Node.js', 'Python', 'CLI', 'Web Console']
    },
    caseStudies: [],
    support: {
      sla: '99.99% Availability',
      channel: '24/7 Expedite Red Team & DevSecOps Desk',
      responseHours: '< 1 Hour'
    }
  },
  {
    id: 'prod_trepath_2_0',
    name: 'Trepath 2.0 — Autonomous Penetration Testing & Attack Path Platform',
    tagline: 'Interactive penetration testing, multi-hop attack path discovery, exploit chain simulation & ASPM command center (trepath-2-0.vercel.app)',
    category: 'Software',
    subCategory: 'Penetration Testing & Attack Path Simulation',
    icon: '🎯',
    badge: '🛡️ Live PenTest (Trepath 2.0)',
    rating: 5.0,
    reviewsCount: 412,
    activeUsersCount: '29,500+ Red Team & AppSec Operators',
    pricing: {
      displayPrice: '$499',
      billingPeriod: '/ month',
      hasFreeTrial: true,
      trialDays: 14
    },
    vendor: {
      name: 'Expedite Offensive Labs · Trepath',
      logo: 'https://images.unsplash.com/photo-1526374965328-7f61d4dc18c5?w=100&auto=format&fit=crop&q=80',
      isVerified: true,
      isFellow: true
    },
    overview: 'Trepath 2.0 (https://trepath-2-0.vercel.app) is the autonomous penetration testing and attack path graph engine. It correlates static code findings (05-SAST), runtime cloud/network topology, and offensive exploit chains to prove breach reachability and eliminate false positives.',
    features: [
      { title: 'Autonomous Penetration Testing Console', desc: 'Direct browser console at https://trepath-2-0.vercel.app for multi-hop attack path discovery and live exploit verification.' },
      { title: 'Paired with 05-SAST Platform', desc: 'Combines source-to-sink AST code analysis (https://05-sast-platform.vercel.app) with dynamic attack path graph execution.' },
      { title: 'Zero-False-Positive ASPM Triage', desc: 'Prioritizes only exploitable vulnerabilities with verified crown-jewel attack paths and one-click remediation.' }
    ],
    screenshots: ['https://images.unsplash.com/photo-1526374965328-7f61d4dc18c5?w=800&auto=format&fit=crop&q=80'],
    demoUrl: 'https://trepath-2-0.vercel.app',
    liveUrl: 'https://trepath-2-0.vercel.app',
    isVercelLive: true,
    isLaunchpadDeployed: true,
    launchpadCategory: 'security',
    architecture: {
      title: 'Trepath 2.0 Offensive Attack Graph Engine',
      summary: 'Distributed penetration testing and graph reachability engine mapping ingress-to-crown-jewel exploit paths.',
      layers: ['Trepath 2.0 PenTest Console (https://trepath-2-0.vercel.app)', '05-SAST Code Correlation Bridge (https://05-sast-platform.vercel.app)', 'Automated Exploit Proof & PR Generator'],
      latency: '< 10ms Graph Path Computation',
      dataPrivacy: 'Zero-Trust Ephemeral Sandbox Execution'
    },
    integrations: ['05-SAST Platform', 'GitHub', 'GitLab', 'AWS', 'Kubernetes', 'Jira', 'Splunk'],
    security: {
      compliance: ['OWASP Top 10', 'NIST SP 800-115', 'CWE/SANS Top 25', 'SOC 2 Type II'],
      encryption: 'TLS 1.3 + AES-256-GCM',
      isolation: 'Isolated Red Team Sandbox Enclave'
    },
    pricingTiers: [
      {
        name: 'Trepath 2.0 Offensive Suite',
        price: '$499',
        period: '/ month',
        description: 'Full access to Trepath 2.0 Autonomous Penetration Testing and Attack Path Engine.',
        features: ['Live Console (trepath-2-0.vercel.app)', 'Multi-Hop Attack Path Graphs', '05-SAST Integration', 'Executive PenTest Reports'],
        recommended: true,
        ctaText: 'Launch Trepath 2.0'
      }
    ],
    reviews: [],
    documentation: {
      quickstart: 'Launch Trepath 2.0 at https://trepath-2-0.vercel.app alongside https://05-sast-platform.vercel.app.',
      apiEndpoints: ['https://trepath-2-0.vercel.app', 'https://05-sast-platform.vercel.app'],
      sdkSupport: ['Web Console', 'REST API', 'CI/CD Webhook']
    },
    caseStudies: [],
    support: {
      sla: '99.99% Uptime SLA',
      channel: '24/7 Trepath Offensive Security Desk',
      responseHours: '< 15 Minutes'
    }
  },
  {
    id: 'prod_pentest_standalone_lab',
    name: 'Expedite Strike (ÆGIS · SOC) — Standalone PenTest & Red Team App',
    tagline: 'Standalone ÆGIS · SOC interactive penetration testing console, live exploit execution sandbox & offensive security assessment terminal',
    category: 'Software',
    subCategory: 'Penetration Testing & Red Team Console',
    icon: '⚡',
    badge: '⚡ Live Vercel App · ÆGIS SOC',
    rating: 5.0,
    reviewsCount: 318,
    activeUsersCount: '21,400+ Offensive Security Operators',
    pricing: {
      displayPrice: '$399',
      billingPeriod: '/ month',
      hasFreeTrial: true,
      trialDays: 14
    },
    vendor: {
      name: 'Expedite Offensive Labs',
      logo: 'https://images.unsplash.com/photo-1526374965328-7f61d4dc18c5?w=100&auto=format&fit=crop&q=80',
      isVerified: true,
      isFellow: true
    },
    overview: 'Expedite Strike (ÆGIS · SOC) (https://expedite-strike.vercel.app/app/?standalone=1) provides a dedicated full-screen standalone offensive security, SOC telemetry, and penetration testing environment for live target reconnaissance, vulnerability exploitation, and red-team verification.',
    features: [
      { title: 'Standalone ÆGIS · SOC Console (/app/?standalone=1)', desc: 'Direct full-screen standalone execution environment at https://expedite-strike.vercel.app/app/?standalone=1.' },
      { title: 'Integrated with 05-SAST & Trepath 2.0', desc: 'Works alongside 05-SAST (https://05-sast-platform.vercel.app) and Trepath 2.0 (https://trepath-2-0.vercel.app) for end-to-end offensive assurance.' },
      { title: 'Live Exploit & Payload Telemetry', desc: 'Real-time offensive scan execution, exploit verification, and actionable remediation reporting.' }
    ],
    screenshots: ['https://images.unsplash.com/photo-1550751827-4bd374c3f58b?w=800&auto=format&fit=crop&q=80'],
    demoUrl: 'https://expedite-strike.vercel.app/app/?standalone=1',
    liveUrl: 'https://expedite-strike.vercel.app/app/?standalone=1',
    isVercelLive: true,
    isLaunchpadDeployed: true,
    launchpadCategory: 'security',
    architecture: {
      title: 'Edge-Deployed ÆGIS · SOC Penetration Testing Runtime',
      summary: 'Production Vercel-hosted standalone offensive security workbench with ephemeral exploit sandboxes.',
      layers: ['ÆGIS · SOC Standalone UI (/app/?standalone=1)', 'Vercel Global Edge Ingress', 'Offensive Payload & Verification Engine'],
      latency: '< 15ms Interactive Terminal Dispatch',
      dataPrivacy: 'Isolated Ephemeral Red Team Enclave'
    },
    integrations: ['05-SAST Platform', 'Trepath 2.0', 'EXPEDITE STRIKE DAST', 'GitHub', 'Jira'],
    security: {
      compliance: ['OWASP Top 10', 'NIST SP 800-115', 'PTES', 'OSSTMM'],
      encryption: 'TLS 1.3 Edge Transport',
      isolation: 'Standalone Sandbox Execution'
    },
    pricingTiers: [
      {
        name: 'Expedite Strike Standalone Suite',
        price: '$399',
        period: '/ month',
        description: 'Immediate access to Expedite Strike (ÆGIS · SOC) (/app/?standalone=1).',
        features: ['Standalone ÆGIS · SOC Console', 'Live Reconnaissance & Exploit Verification', '05-SAST & Trepath 2.0 Sync', 'Executive PenTest Reporting'],
        recommended: true,
        ctaText: 'Launch Expedite Strike'
      }
    ],
    reviews: [],
    documentation: {
      quickstart: 'Launch Expedite Strike (ÆGIS · SOC) directly at https://expedite-strike.vercel.app/app/?standalone=1.',
      apiEndpoints: ['https://expedite-strike.vercel.app/app/?standalone=1'],
      sdkSupport: ['Standalone Web App', 'REST API', 'CLI']
    },
    caseStudies: [],
    support: {
      sla: '99.99% Availability',
      channel: '24/7 Expedite Offensive Security Desk',
      responseHours: '< 15 Minutes'
    }
  },
  {
    id: 'prod_06_sca',
    professionEnclave: 'tech_software',
    name: '06-SCA Software Composition Analysis & AI-BOM',
    tagline: 'Dependency vulnerability scanner, AI-BOM supply-chain auditing & license risk scoring',
    category: 'Software',
    subCategory: 'Software Composition Analysis',
    icon: '📦',
    badge: '⚡ Live SBOM Scanner',
    rating: 4.95,
    reviewsCount: 190,
    activeUsersCount: '1.2M Dependencies Tracked',
    pricing: {
      displayPrice: '$179',
      billingPeriod: '/ month',
      hasFreeTrial: true,
      trialDays: 14
    },
    vendor: {
      name: 'Expedite DevSecOps Labs',
      logo: 'https://images.unsplash.com/photo-1534528741775-53994a69daeb?w=100&auto=format&fit=crop&q=80',
      isVerified: true
    },
    overview: 'Enterprise software composition analysis (SCA) and AI Bill of Materials (AI-BOM) platform. Audits NPM, Cargo, PyPI, and Go dependencies for malicious maintainer takeovers and license conflicts.',
    features: [
      { title: 'AI-BOM & LLM Guardrails', desc: 'Inspects HuggingFace weights, tokenizers, and model dependencies for poisoned checkpoints.' },
      { title: 'Zero-Day Supply Chain Alerts', desc: 'Notifies within seconds of malicious packages published to open-source registries.' }
    ],
    screenshots: ['https://images.unsplash.com/photo-1550751827-4bd374c3f58b?w=800&auto=format&fit=crop&q=80'],
    demoUrl: 'https://06-sca-platform.vercel.app',
    liveUrl: 'https://06-sca-platform.vercel.app',
    isVercelLive: true,
    architecture: {
      title: 'CycloneDX / SPDX Parsing Bus',
      summary: 'High-speed package graph traversal resolving nested dependency trees.',
      layers: ['Registry Ingestion Pipeline', 'CVE Vulnerability Knowledgebase', 'License Engine'],
      latency: '< 500ms full lockfile scan',
      dataPrivacy: 'Lockfiles analyzed in ephemeral memory.'
    },
    integrations: ['npm', 'Cargo', 'pip', 'Maven', 'GitHub Actions'],
    security: {
      compliance: ['Executive Order 14028', 'NIST SP 800-161'],
      encryption: 'TLS 1.3 / AES-256',
      isolation: 'Stateless container'
    },
    pricingTiers: [
      {
        name: 'Team SCA',
        price: '$179',
        period: '/ month',
        description: 'Comprehensive dependency security and license compliance.',
        features: ['Full AI-BOM Generation', 'License Risk Audit', 'Automated Patch PRs', 'Registry Poisoning Alerts'],
        ctaText: 'Start Free Trial'
      }
    ],
    reviews: [],
    documentation: {
      quickstart: 'npx sca-audit generate-sbom --format=cyclonedx',
      apiEndpoints: ['POST /api/sbom/generate', 'POST /api/sbom/verify'],
      sdkSupport: ['TypeScript', 'CLI']
    },
    caseStudies: [],
    support: {
      sla: '99.9% Uptime',
      channel: 'Dev Support Portal',
      responseHours: '< 2 Hours'
    }
  },
  {
    id: 'prod_10_iac',
    professionEnclave: 'tech_software',
    name: '10-IaC Terraform & Cloud Guard',
    tagline: 'Infrastructure as Code security scanner, drift detector & policy-as-code validator',
    category: 'Software',
    subCategory: 'Infrastructure as Code',
    icon: '☁️',
    badge: '⚡ Live IaC Guard',
    rating: 4.96,
    reviewsCount: 165,
    activeUsersCount: '320k Cloud Resources Guarded',
    pricing: {
      displayPrice: '$249',
      billingPeriod: '/ month',
      hasFreeTrial: true,
      trialDays: 14
    },
    vendor: {
      name: 'Expedite Cloud Security',
      logo: 'https://images.unsplash.com/photo-1534528741775-53994a69daeb?w=100&auto=format&fit=crop&q=80',
      isVerified: true
    },
    overview: 'Pre-deployment Infrastructure as Code (IaC) verification engine for Terraform, OpenTofu, Pulumi, and CloudFormation. Catches publicly exposed S3 buckets, open security groups, and unencrypted EBS volumes.',
    features: [
      { title: 'Static Terraform Analysis', desc: 'Validates HCL2 AST against CIS Benchmarks, NIST SP 800-53, and custom OPA Rego policies.' },
      { title: 'Real-Time Drift Detection', desc: 'Compares live AWS/Azure state against Git master branch commits.' }
    ],
    screenshots: ['https://images.unsplash.com/photo-1550751827-4bd374c3f58b?w=800&auto=format&fit=crop&q=80'],
    demoUrl: 'https://10-iac-security-platform.vercel.app',
    liveUrl: 'https://10-iac-security-platform.vercel.app',
    isVercelLive: true,
    architecture: {
      title: 'Open Policy Agent (OPA) Evaluation',
      summary: 'Rego policy evaluation engine integrated into Git commit hooks.',
      layers: ['HCL2 Parser', 'OPA Policy Engine', 'Cloud Provider State Diff'],
      latency: '< 80ms per plan evaluation',
      dataPrivacy: 'Manifests analyzed locally or in dedicated tenant VPC.'
    },
    integrations: ['Terraform Cloud', 'Spacelift', 'Atlantis', 'GitHub Actions'],
    security: {
      compliance: ['CIS Cloud Benchmarks', 'NIST SP 800-53', 'PCI DSS 4.0'],
      encryption: 'AES-256 GCM',
      isolation: 'Dedicated policy runner'
    },
    pricingTiers: [
      {
        name: 'Cloud Guard',
        price: '$249',
        period: '/ month',
        description: 'Unlimited Terraform plans evaluation and automated drift alerts.',
        features: ['Unlimited Plan Reviews', 'Pre-Commit Hooks', 'CIS Benchmark Audit', 'Slack Notifications'],
        ctaText: 'Start Free Trial'
      }
    ],
    reviews: [],
    documentation: {
      quickstart: 'npx iac-guard check ./terraform --policy=cis-aws',
      apiEndpoints: ['POST /api/iac/evaluate', 'GET /api/iac/policies'],
      sdkSupport: ['CLI', 'Node.js']
    },
    caseStudies: [],
    support: {
      sla: '99.9% Uptime',
      channel: 'Cloud Security Slack',
      responseHours: '< 1 Hour'
    }
  },
  {
    id: 'prod_careerorbit',
    professionEnclave: 'tech_software',
    name: 'CareerOrbit AI Career Navigator & Skill Passport',
    tagline: 'AI-guided career trajectory, cryptographic skill passport & job role competency matrix',
    category: 'Training',
    subCategory: 'Career Navigation & Skill Passports',
    launchpadCategory: 'career',
    isLaunchpadDeployed: true,
    icon: '🪐',
    badge: '⚡ Live Career Passport',
    rating: 4.98,
    reviewsCount: 420,
    activeUsersCount: '28,000+ Career Passports',
    pricing: {
      displayPrice: '$49',
      billingPeriod: '/ month',
      hasFreeTrial: true,
      trialDays: 14
    },
    vendor: {
      name: 'CareerOrbit Labs',
      logo: 'https://images.unsplash.com/photo-1534528741775-53994a69daeb?w=100&auto=format&fit=crop&q=80',
      isVerified: true
    },
    overview: 'Next-generation AI career roadmap and portable skill passport. Evaluates GitHub code proofs, verified certifications, and technical milestones to recommend hyper-targeted promotion tracks and salaries.',
    features: [
      { title: 'Cryptographic Skill Proofs', desc: 'Verifies real code submissions, pull requests, and architecture reviews as immutable credentials.' },
      { title: 'Salary Intelligence & Benchmarking', desc: 'Accurate real-time compensation data cross-referenced against equity, clearance, and skill sets.' }
    ],
    screenshots: ['https://images.unsplash.com/photo-1534528741775-53994a69daeb?w=800&auto=format&fit=crop&q=80'],
    demoUrl: 'https://careerorbit-standalone.vercel.app',
    liveUrl: 'https://careerorbit-standalone.vercel.app',
    isVercelLive: true,
    architecture: {
      title: 'Competency Graph Vector DB',
      summary: 'Embeds job requisitions and candidate code artifacts into high-dimensional vector space.',
      layers: ['Profile Vectorizer', 'Career Trajectory Predictor', 'Salary Benchmark Engine'],
      latency: '< 10ms match resolution',
      dataPrivacy: 'Candidate identity anonymized until formal employer introduction.'
    },
    integrations: ['LinkedIn', 'GitHub', 'ConnectIn Identity', 'Greenhouse', 'Lever'],
    security: {
      compliance: ['SOC 2 Type II', 'GDPR Compliant'],
      encryption: 'Ed25519 Cryptographic Signatures',
      isolation: 'Zero-knowledge candidate encryption'
    },
    pricingTiers: [
      {
        name: 'Pro Career Passport',
        price: '$49',
        period: '/ month',
        description: 'Full AI skill roadmap, salary benchmark calculator, and employer discovery.',
        features: ['Verified Skill Passport', 'Salary Benchmark Engine', '1-Click Warm Introductions', 'Weekly Requisition Matching'],
        ctaText: 'Claim Your Passport'
      }
    ],
    reviews: [],
    documentation: {
      quickstart: 'Sign in at https://careerorbit-standalone.vercel.app to sync your GitHub repositories.',
      apiEndpoints: ['GET /api/passport/:id', 'POST /api/skills/verify'],
      sdkSupport: ['Web', 'API']
    },
    caseStudies: [],
    support: {
      sla: '99.9% Uptime',
      channel: 'Member Helpdesk',
      responseHours: '< 4 Hours'
    }
  },
  {
    id: 'prod_desknote',
    professionEnclave: 'trades_construction',
    name: 'DeskNote Digital Field Notebook & Jobsite Logs',
    tagline: 'Jobsite cut-lists, structural takeoff notes, daily foreman logs & diagnostic records',
    category: 'Software',
    subCategory: 'Productivity & Field Notes',
    launchpadCategory: 'trades',
    isLaunchpadDeployed: true,
    icon: '📓',
    badge: '📝 Live Field App',
    rating: 4.95,
    reviewsCount: 260,
    activeUsersCount: '18,000+ Field Notes Recorded',
    pricing: {
      displayPrice: '$29',
      billingPeriod: '/ month',
      hasFreeTrial: true,
      trialDays: 14
    },
    vendor: {
      name: 'DeskNote Field Systems',
      logo: 'https://images.unsplash.com/photo-1500648767791-00dcc994a43e?w=100&auto=format&fit=crop&q=80',
      isVerified: true
    },
    overview: 'Ruggedized, offline-first digital field notebook built for trade superintendents, framing foremen, and field diagnostic technicians. Captures punch-lists, audio memos, board-foot cut tables, and weather logs.',
    features: [
      { title: 'Offline-First Sync', desc: 'Works with zero cellular reception in deep basements and rural jobsites; automatically syncs on reconnect.' },
      { title: 'Voice-to-Cut-List', desc: 'Dictate lumber dimensions or automotive DTC codes; DeskNote parses them into structured spreadsheets.' }
    ],
    screenshots: ['https://images.unsplash.com/photo-1513694203232-719a280e022f?w=800&auto=format&fit=crop&q=80'],
    demoUrl: 'https://desk-note-lime.vercel.app/',
    liveUrl: 'https://desk-note-lime.vercel.app/',
    isVercelLive: true,
    architecture: {
      title: 'Local-First CRDT Storage',
      summary: 'Conflict-free replicated data types (CRDT) storing notes in IndexedDB with cloud synchronization.',
      layers: ['Progressive Web App (PWA)', 'IndexedDB Offline Cache', 'WebSocket Live Sync'],
      latency: '< 1ms local keystroke latency',
      dataPrivacy: 'End-to-end encrypted notes.'
    },
    integrations: ['Google Drive', 'Dropbox', 'PlanGrid', 'Procore'],
    security: {
      compliance: ['SOC 2 Type II'],
      encryption: 'AES-256 On-Device Encryption',
      isolation: 'Local SQLite Sandbox'
    },
    pricingTiers: [
      {
        name: 'Foreman Pro',
        price: '$29',
        period: '/ month',
        description: 'Unlimited offline notes, voice transcription, and PDF export.',
        features: ['Offline-First Sync', 'Unlimited Audio Notes', 'PDF Takeoff Export', 'Team Collaboration'],
        ctaText: 'Start Free Trial'
      }
    ],
    reviews: [],
    documentation: {
      quickstart: 'Launch https://desk-note-lime.vercel.app/ on your tablet, desktop, or smartphone.',
      apiEndpoints: ['GET /api/notes', 'POST /api/notes/sync'],
      sdkSupport: ['PWA', 'REST']
    },
    caseStudies: [],
    support: {
      sla: '99.9% Uptime',
      channel: 'Email & WhatsApp Field Desk',
      responseHours: '< 2 Hours'
    }
  },
  {
    id: 'prod_vibetok',
    professionEnclave: 'trades_construction',
    name: 'Noctis Learning Hub (Core Platform)',
    tagline: 'Interactive MITRE ATT&CK sandbox, Agentic Swarm & GenAI flywheel & doctoral research',
    category: 'Training',
    subCategory: 'Autonomous Defense & GenAI Flywheel',
    launchpadCategory: 'campus',
    isLaunchpadDeployed: true,
    icon: '🎓',
    badge: '🎓 Core Platform',
    rating: 4.99,
    reviewsCount: 1120,
    activeUsersCount: '45,000+ Students & Researchers',
    pricing: {
      displayPrice: '$39',
      billingPeriod: '/ month',
      hasFreeTrial: true,
      trialDays: 7
    },
    vendor: {
      name: 'Noctis Education Network',
      logo: 'https://images.unsplash.com/photo-1540569014015-19a7be504e3a?w=100&auto=format&fit=crop&q=80',
      isVerified: true
    },
    overview: 'High-engagement spatial micro-learning platform and enterprise defense sandbox. Features MITRE ATT&CK interactive security courses (/platform/security_courses_player), Agentic Swarm & GenAI flywheel simulations (/platform/generative_ai_player), and Kwesi Asiedu\'s Doctoral Dissertation & White Paper (/#whitepaper).',
    features: [
      { title: 'MITRE ATT&CK Terminal Sandbox', desc: 'Hands-on browser security courses player at /platform/security_courses_player for attack simulation and threat defense.' },
      { title: 'Agentic Swarm & GenAI Flywheel', desc: 'Live generative AI player at /platform/generative_ai_player demonstrating autonomous multi-agent orchestration.' },
      { title: 'Doctoral Dissertation & White Paper', desc: 'Peer-reviewed doctoral research and technical white paper at /#whitepaper with verified citations and architectural models.' },
      { title: 'Interactive Video Sandboxes', desc: 'Code editors, miter angle calculators, and ECG waveforms rendered directly below tutorial videos.' }
    ],
    screenshots: ['https://images.unsplash.com/photo-1513694203232-719a280e022f?w=800&auto=format&fit=crop&q=80'],
    demoUrl: 'https://vibetok-learning-hub.vercel.app',
    liveUrl: 'https://vibetok-learning-hub.vercel.app',
    isVercelLive: true,
    architecture: {
      title: 'Global HLS Video CDN & Agentic Runtime',
      summary: 'Adaptive bitrate video streaming combined with client-side WebAssembly terminal sandboxes and GenAI agent runtimes.',
      layers: ['Cloudflare Stream CDN', 'Next.js 14 App Router', 'WebAssembly Terminal Emulators', 'Supabase Realtime Sync'],
      latency: '< 80ms interaction latency',
      dataPrivacy: 'FERPA & SOC-2 strict workspace isolation.'
    },
    integrations: ['ConnectIn Profile', 'CareerOrbit', 'Google Classroom', 'MITRE ATT&CK Framework', 'Noctis Reels Studio'],
    security: {
      compliance: ['FERPA Compliant', 'SOC 2 Type II', 'NIST 800-53'],
      encryption: 'DRM / TLS 1.3 End-to-End',
      isolation: 'Sandboxed browser execution'
    },
    pricingTiers: [
      {
        name: 'All-Access Learning Pass',
        price: '$39',
        period: '/ month',
        description: 'Unlimited access to all 500+ masterclass video tracks, MITRE ATT&CK sandbox, and GenAI flywheel player.',
        features: ['500+ Video Lessons', 'MITRE ATT&CK Sandbox', 'GenAI Flywheel Player', 'Doctoral White Paper Access', 'Digital Skill Stamps'],
        ctaText: 'Start Learning'
      },
      {
        name: 'Enterprise Research & Defense',
        price: '$249',
        period: '/ seat / mo',
        description: 'Team license with dedicated MITRE attack scenarios, private swarm sandboxes, and exportable compliance certificates.',
        features: ['All Learning Pass Features', 'Custom Swarm Scenarios', 'LMS SCORM / xAPI Export', 'Priority Field Support SLA'],
        ctaText: 'Deploy Enterprise'
      }
    ],
    reviews: [],
    documentation: {
      quickstart: 'Access Noctis Learning Hub masterclasses and interactive sandboxes via the Live Demo button.',
      apiEndpoints: ['GET /api/courses', 'POST /api/progress/sync', 'POST /api/sandbox/exec'],
      sdkSupport: ['Web', 'iOS', 'Android']
    },
    caseStudies: [],
    support: {
      sla: '99.9% Uptime',
      channel: 'Discord Community & In-App Chat',
      responseHours: '< 1 Hour'
    }
  },
  {
    id: 'prod_vibetok_reels_studio',
    professionEnclave: 'creative_media_arts',
    name: 'Noctis Reels Studio & Video Player (9:16 Vertical HD)',
    tagline: 'High-definition 9:16 vertical video player, HTML5 scrub controls & 1-click social MP4 exporter',
    category: 'Software',
    subCategory: 'Video Editing & Social Content Creation',
    launchpadCategory: 'trades',
    isLaunchpadDeployed: true,
    icon: '🎬',
    badge: '🎬 9:16 Vertical HD',
    rating: 4.98,
    reviewsCount: 960,
    activeUsersCount: '28,000+ Creators & Social Pros',
    pricing: {
      displayPrice: '$19',
      billingPeriod: '/ month',
      hasFreeTrial: true,
      trialDays: 14
    },
    vendor: {
      name: 'Noctis Creative Labs',
      logo: 'https://images.unsplash.com/photo-1540569014015-19a7be504e3a?w=100&auto=format&fit=crop&q=80',
      isVerified: true
    },
    overview: 'Next-generation vertical video player and publishing suite. Features embedded HTML5 <video> with lossless audio, precision scrub bar, continuous looping, 1-Click MP4 downloads formatted for Instagram, TikTok, ConnectLn Shorts, and LinkedIn, seamless Video Mode vs. Frame Slides toggling, and instant 1-tap Copy Caption & Tags.',
    features: [
      { title: 'Embedded HTML5 <video> Engine', desc: 'Hardware-accelerated 9:16 vertical video playback with ultra-low latency, dynamic sound volume control, precision scrub bar, and seamless loop mode.' },
      { title: '1-Click 📥 Download MP4', desc: 'Direct one-tap MP4 video download formatted and optimized for Instagram Reels, TikTok, ConnectLn Shorts, and LinkedIn video feeds.' },
      { title: '▶️ Video Mode vs 🖼️ Frame Slides', desc: 'Instant toggle between real-time 60fps video playback and high-res frame-by-frame slide inspection for technical breakdowns.' },
      { title: 'Direct 📋 Copy Caption & Tags', desc: 'Instant clipboard copy for optimized social descriptions, trending hashtags, and algorithmic reach keywords.' }
    ],
    screenshots: [
      'https://images.unsplash.com/photo-1513694203232-719a280e022f?w=800&auto=format&fit=crop&q=80',
      'https://images.unsplash.com/photo-1574717024653-61fd2cf4d44d?w=800&auto=format&fit=crop&q=80'
    ],
    demoUrl: 'https://vibetok-learning-hub.vercel.app/reels',
    liveUrl: 'https://vibetok-learning-hub.vercel.app/reels',
    isVercelLive: true,
    architecture: {
      title: 'Lossless H.264 / AV1 Vertical Stream Pipeline',
      summary: 'High-efficiency client-side rendering with Canvas frame extractors, WebCodecs API, and instant MP4 blob packaging.',
      layers: ['Next.js 14 Video Player', 'HTML5 Media Source Extensions', 'WebCodecs Frame Slicer', 'Vercel Edge Network'],
      latency: '< 40ms frame seek time',
      dataPrivacy: 'Zero cloud telemetry on exported clips; local client-side processing.'
    },
    integrations: ['Instagram Reels API', 'TikTok Creator Hub', 'ConnectLn Shorts Studio', 'LinkedIn Creator Mode', 'SpheraNet Media'],
    security: {
      compliance: ['SOC 2 Type II', 'GDPR Compliant'],
      encryption: 'TLS 1.3 & AES-256 asset storage',
      isolation: 'Sandboxed iframe & CORS compliant'
    },
    pricingTiers: [
      {
        name: 'Creator Pass',
        price: '$19',
        period: '/ month',
        description: 'Full vertical player access with unlimited MP4 downloads and social caption copying.',
        features: ['Unlimited 9:16 HD Streaming', '1-Click MP4 Downloads', 'Caption & Tag Copier', 'Video Mode vs Slides Toggle'],
        ctaText: 'Launch Reels Studio'
      },
      {
        name: 'Agency & Studio Suite',
        price: '$59',
        period: '/ month',
        description: 'Multi-brand social publishing, batch MP4 watermarking, and cross-platform scheduling.',
        features: ['All Creator Features', 'Batch MP4 Exporter', 'Multi-Brand Presets', 'Custom Watermark Overlays'],
        ctaText: 'Upgrade to Studio'
      }
    ],
    reviews: [],
    documentation: {
      quickstart: 'Launch Noctis Reels Studio (9:16 Vertical HD) directly via the Live Demo button.',
      apiEndpoints: ['GET /api/reels', 'GET /api/reels/feed', 'POST /api/reels/export'],
      sdkSupport: ['Web', 'PWA', 'iOS Safari', 'Android Chrome']
    },
    caseStudies: [],
    support: {
      sla: '99.9% Uptime',
      channel: 'Discord Studio & Fast-Track Chat',
      responseHours: '< 30 Minutes'
    }
  },
  {
    id: 'prod_vibetok_social_app',
    professionEnclave: 'creative_media_arts',
    name: 'Noctis App (Social & In-App Feed)',
    tagline: 'Mobile-first social feed, dynamic vertical reels stream & community engagement',
    category: 'Software',
    subCategory: 'Mobile Social Network & Creator Community',
    launchpadCategory: 'trades',
    isLaunchpadDeployed: true,
    icon: '📱',
    badge: '📱 Live App',
    rating: 4.97,
    reviewsCount: 780,
    activeUsersCount: '32,000+ Mobile Users',
    pricing: {
      displayPrice: 'Free',
      billingPeriod: ' / Freemium',
      hasFreeTrial: true,
      trialDays: 30
    },
    vendor: {
      name: 'Noctis Technologies',
      logo: 'https://images.unsplash.com/photo-1540569014015-19a7be504e3a?w=100&auto=format&fit=crop&q=80',
      isVerified: true
    },
    overview: 'Mobile-first social experience and interactive reels feed. Connect with fellow professionals, share vertical short-form insights, comment and react in real time, and discover trending industry techniques via the native in-app reels experience.',
    features: [
      { title: 'Native In-App /reels Route', desc: 'Smooth, touch-optimized vertical video swipe experience accessible directly at /reels.' },
      { title: 'Live In-App Social Feed', desc: 'Real-time social stream with post reactions, comments, bookmarks, and instant creator profile browsing.' },
      { title: 'Interactive Peer Discussions', desc: 'Engage with industry professionals, ask questions directly on video moments, and share insights.' },
      { title: 'PWA & Mobile Native Experience', desc: 'Installable Progressive Web App with offline caching, push notifications, and fast touch responsiveness.' }
    ],
    screenshots: [
      'https://images.unsplash.com/photo-1611162617213-7d7a39e9b1d7?w=800&auto=format&fit=crop&q=80',
      'https://images.unsplash.com/photo-1513694203232-719a280e022f?w=800&auto=format&fit=crop&q=80'
    ],
    demoUrl: 'https://vibe-tok-inky.vercel.app',
    liveUrl: 'https://vibe-tok-inky.vercel.app',
    isVercelLive: true,
    architecture: {
      title: 'Mobile-Optimized React / Next.js Architecture',
      summary: 'Touch-first gestures, edge CDN caching, and WebSocket realtime messaging for low-latency social interactions.',
      layers: ['Next.js PWA Core', 'Tailwind CSS Touch UX', 'Vercel Edge Network', 'Realtime Channel Sync'],
      latency: '< 50ms swipe latency',
      dataPrivacy: 'User privacy controls and sandboxed media storage.'
    },
    integrations: ['ConnectIn Profile', 'SpheraNet Social Graph', 'Noctis Learning Hub'],
    security: {
      compliance: ['GDPR Compliant', 'CCPA Compliant'],
      encryption: 'TLS 1.3 Transport Security',
      isolation: 'Role-based tenant isolation'
    },
    pricingTiers: [
      {
        name: 'Community Free',
        price: 'Free',
        period: '',
        description: 'Full access to social feed, public video reels, and peer comments.',
        features: ['Full Social Feed', 'Watch Vertical Reels', 'Like, Share & Comment', 'Mobile PWA Support'],
        ctaText: 'Open Social App'
      },
      {
        name: 'Pro Creator & Verified',
        price: '$12',
        period: '/ month',
        description: 'Verified creator badge, prioritized feed placement, and detailed audience analytics.',
        features: ['Verified Checkmark', 'Priority Feed Delivery', 'Deep Audience Analytics', 'Ad-Free Experience'],
        ctaText: 'Get Verified'
      }
    ],
    reviews: [],
    documentation: {
      quickstart: 'Launch the live Noctis web app and native vertical reels feed directly via the Live Demo button.',
      apiEndpoints: ['GET /api/feed', 'GET /api/reels', 'POST /api/interactions'],
      sdkSupport: ['iOS Safari PWA', 'Android Chrome PWA', 'Desktop Web']
    },
    caseStudies: [],
    support: {
      sla: '99.9% Uptime',
      channel: 'Community Chat & Feedback Desk',
      responseHours: '< 2 Hours'
    }
  },
  {
    id: 'prod_bazaar',
    professionEnclave: 'trades_construction',
    name: 'Bazaar Industrial Tooling & Commerce Platform',
    tagline: 'Decentralized trade machinery marketplace, heavy timber tools & industrial equipment',
    category: 'Enterprise Solutions',
    subCategory: 'Trade Machinery & Commerce',
    launchpadCategory: 'marketplace',
    isLaunchpadDeployed: true,
    icon: '🛍️',
    badge: '📦 Live B2B Commerce',
    rating: 4.94,
    reviewsCount: 155,
    activeUsersCount: '$4.2M Tooling Transacted',
    pricing: {
      displayPrice: '$120',
      billingPeriod: '/ month',
      hasFreeTrial: false
    },
    vendor: {
      name: 'Bazaar Trade Network',
      logo: 'https://images.unsplash.com/photo-1500648767791-00dcc994a43e?w=100&auto=format&fit=crop&q=80',
      isVerified: true
    },
    overview: 'Specialized commercial equipment exchange for contractors, machine shops, and fabrication facilities. Purchase or lease high-end CNC routers, total stations, heavy excavators, and commercial framing tools with verified escrow.',
    features: [
      { title: 'Verified Tooling Escrow', desc: 'Buyer inspection window guarantees equipment condition before funds release to seller.' },
      { title: 'Freight & Rigging Logistics', desc: 'Integrated heavy-freight shipping quotes and jobsite crane drop-off scheduling.' }
    ],
    screenshots: ['https://images.unsplash.com/photo-1513694203232-719a280e022f?w=800&auto=format&fit=crop&q=80'],
    demoUrl: 'https://bazaar-standalone.vercel.app',
    liveUrl: 'https://bazaar-standalone.vercel.app',
    isVercelLive: true,
    architecture: {
      title: 'Decentralized Escrow Ledger',
      summary: 'Milestone escrow protocol ensuring zero-fraud transactions for industrial assets.',
      layers: ['B2B Product Catalog', 'Milestone Escrow Smart Contracts', 'Freight Dispatch API'],
      latency: 'Real-time inventory lookup',
      dataPrivacy: 'Enterprise financial privacy.'
    },
    integrations: ['Stripe Treasury', 'FreightQuote', 'QuickBooks Enterprise'],
    security: {
      compliance: ['FinCEN Compliant', 'SOC 2 Type II'],
      encryption: 'AES-256 GCM',
      isolation: 'Segregated Escrow Accounts'
    },
    pricingTiers: [
      {
        name: 'Equipment Dealer Listing',
        price: '$120',
        period: '/ month',
        description: 'Unlimited heavy machinery and tool listings with verified seller badge.',
        features: ['Unlimited Equipment Listings', 'Verified Escrow Checkout', 'Freight Logistics Automation', 'Priority Placement'],
        ctaText: 'List Your Equipment'
      }
    ],
    reviews: [],
    documentation: {
      quickstart: 'Explore industrial equipment at https://bazaar-standalone.vercel.app',
      apiEndpoints: ['GET /api/inventory', 'POST /api/escrow/order'],
      sdkSupport: ['REST', 'Web']
    },
    caseStudies: [],
    support: {
      sla: '99.9% Uptime',
      channel: 'Equipment Escrow Hotline',
      responseHours: '< 30 Minutes'
    }
  },
  {
    id: 'serv_fractional_ciso',
    name: 'Fractional CISO & Zero Trust Transformation',
    tagline: 'Executive Cyber Leadership, Zero-Trust Roadmaps & Regulatory Defense',
    category: 'Services',
    subCategory: 'Consulting',
    icon: '👔',
    badge: '⭐ Premier Advisory',
    rating: 5.0,
    reviewsCount: 48,
    pricing: {
      displayPrice: '$350',
      billingPeriod: '/ hr (or $5,000 retainer)',
      hasFreeTrial: false
    },
    vendor: {
      name: 'Alex Taylor (Expedite Senior Fellow)',
      logo: 'https://images.unsplash.com/photo-1534528741775-53994a69daeb?w=100&auto=format&fit=crop&q=80',
      isVerified: true,
      isFellow: true
    },
    overview: 'Retain a verified Principal Security Architect and former Fortune 500 CISO to lead your executive security strategy, prepare for Series B/C cyber due diligence, and eliminate perimeter VPNs.',
    features: [
      { title: 'Zero Trust Multi-Cloud Architecture Review', desc: 'Comprehensive micro-segmentation blueprint across AWS, GCP, and Kubernetes.' },
      { title: 'SOC 2 Type II & FedRAMP Readiness', desc: 'End-to-end policy, evidence mapping, and auditor defense sessions.' },
      { title: 'Board Cyber Deck & Investor Briefings', desc: 'Quarterly executive board slides translating technical telemetry into business risk.' }
    ],
    screenshots: [
      'https://images.unsplash.com/photo-1550751827-4bd374c3f58b?w=800&auto=format&fit=crop&q=80'
    ],
    architecture: {
      title: 'Zero Trust Governance Framework',
      summary: 'Architectural blueprints following NIST SP 800-207 and DoD Zero Trust Reference Architecture.',
      layers: ['Identity (Okta / Entra)', 'Edge Micro-segmentation (Cloudflare / Zscaler)', 'eBPF Workload Telemetry'],
      latency: 'Advisory Cadence: Weekly Sprint Alignment',
      dataPrivacy: 'Strict NDA & Attorney-Client Privilege Protection Available'
    },
    integrations: ['AWS', 'GCP', 'Okta', 'Jira', 'Notion', 'Google Workspace'],
    security: {
      compliance: ['CISSP Certified', 'CCSP Certified', 'FedRAMP 3PAO Lead'],
      encryption: 'Encrypted Enclave Delivery',
      isolation: 'Dedicated Consulting Workspace'
    },
    pricingTiers: [
      {
        name: 'Advisory Retainer',
        price: '$5,000',
        period: '/ month',
        description: '15 Hours of monthly executive leadership, weekly syncs, and architecture reviews.',
        features: ['Weekly 1:1 Executive Sync', 'Architecture Review of up to 4 Systems', 'Quarterly Board Deck Preparation', 'Slack Hotline Access'],
        recommended: true,
        ctaText: 'Book Advisory Retainer'
      },
      {
        name: 'Hourly Deep-Dive',
        price: '$350',
        period: '/ hour',
        description: 'Targeted architectural consultation for specific cloud migrations or audit fire drills.',
        features: ['1-on-1 Deep-Dive Session', 'Written Architectural Decision Record', 'Vulnerability Assessment Review'],
        ctaText: 'Book Consultation Hour'
      }
    ],
    reviews: [
      {
        author: 'Victoria Hastings',
        role: 'CTO',
        company: 'Horizon FinTech Systems',
        avatar: 'https://images.unsplash.com/photo-1573497019940-1c28c88b4f3e?w=100&auto=format&fit=crop&q=80',
        rating: 5,
        text: 'Alex navigated our SOC 2 Type II audit in under 60 days with zero non-conformances. Highly recommended.',
        date: 'June 2026'
      }
    ],
    documentation: {
      quickstart: 'Schedule initial 30-min discovery call via ConnectIn Calendar.',
      apiEndpoints: ['N/A (Human Executive Service)'],
      sdkSupport: ['Direct Slack / Google Meet']
    },
    caseStudies: [
      {
        customer: 'CyberNova Infrastructure',
        logo: 'https://images.unsplash.com/photo-1534528741775-53994a69daeb?w=100&auto=format&fit=crop&q=80',
        headline: 'Migrated 12,000 corporate seats to Zero Trust in 4 months',
        results: ['Eliminated legacy VPN costs by $420k/yr', 'Zero credential stuffing breaches']
      }
    ],
    support: {
      sla: 'Same-day response for retained clients',
      channel: 'Direct WhatsApp / Slack Hotline',
      responseHours: '< 2 Hours'
    }
  },
  {
    id: 'train_zerotrust_masterclass',
    name: 'Zero Trust & Cloud Defense Masterclass',
    tagline: 'Hands-on Weaponized Lab Certification for Senior Architects & Engineers',
    category: 'Training',
    subCategory: 'Certifications',
    icon: '🎓',
    badge: '🏆 Verified Certificate',
    rating: 4.97,
    reviewsCount: 312,
    activeUsersCount: '4,200+ Enrolled Engineers',
    pricing: {
      displayPrice: '$199',
      billingPeriod: 'one-time (Lifetime Access)',
      hasFreeTrial: true,
      trialDays: 7
    },
    vendor: {
      name: 'ConnectIn Academy & O\'Reilly Partner',
      logo: 'https://images.unsplash.com/photo-1526374965328-7f61d4dc18c5?w=100&auto=format&fit=crop&q=80',
      isVerified: true
    },
    overview: 'Comprehensive hands-on training with 12 interactive cloud sandbox labs, eBPF telemetry engineering, and NIST 800-207 Zero Trust architectural blueprints.',
    features: [
      { title: '12 Live Interactive Sandbox Terminals', desc: 'Practice real exploit attacks and mitigation directly in your browser.' },
      { title: 'Verifiable ConnectIn Credential Badge', desc: 'Automatically embeds into your ConnectIn profile and signals to recruiters.' },
      { title: 'Production Terraform & Kubernetes Blueprints', desc: 'Downloadable open-source modules ready to deploy into enterprise environments.' }
    ],
    screenshots: [
      'https://images.unsplash.com/photo-1516321318423-f06f85e504b3?w=800&auto=format&fit=crop&q=80'
    ],
    architecture: {
      title: 'Browser-Based WebAssembly Terminals',
      summary: 'Instant microVM spinning up in < 2 seconds with live attack generation.',
      layers: ['Next.js Video Player', 'Xterm.js Web Terminal', 'Docker Cloud Enclave'],
      latency: '< 10ms browser interaction',
      dataPrivacy: 'Individual sandbox isolation'
    },
    integrations: ['GitHub Classroom', 'ConnectIn Profile Badge Sync', 'LinkedIn Credential URL'],
    security: {
      compliance: ['NIST 800-207 Aligned', 'DoD Zero Trust Pillars Aligned'],
      encryption: 'TLS 1.3 Streaming',
      isolation: 'Student Sandbox Enclave'
    },
    pricingTiers: [
      {
        name: 'Individual Masterclass',
        price: '$199',
        period: 'one-time',
        description: 'Lifetime access to all 12 modules, interactive labs, and verified certificate.',
        features: ['12 High-Definition Video Modules', '12 Interactive Sandbox Labs', 'Verifiable Profile Credential', 'Community Discord Access'],
        recommended: true,
        ctaText: 'Enroll Now ($199)'
      },
      {
        name: 'Enterprise Team Pass',
        price: '$1,499',
        period: 'up to 10 seats',
        description: 'Upskill your entire engineering squad with team progress dashboards and instructor Q&A.',
        features: ['10 Student Licenses', 'Manager Progress Dashboard', 'Monthly Live Instructor Office Hours', 'Custom Enterprise Labs'],
        ctaText: 'Get Team Pass'
      }
    ],
    reviews: [
      {
        author: 'Kavita Patel',
        role: 'Director of Cloud Governance',
        company: 'CyberNova',
        avatar: 'https://images.unsplash.com/photo-1534528741775-53994a69daeb?w=100&auto=format&fit=crop&q=80',
        rating: 5,
        text: 'The best Zero Trust masterclass available. The hands-on eBPF labs gave me the exact skills needed to lead our company-wide migration.',
        date: 'August 2026'
      }
    ],
    documentation: {
      quickstart: 'Instant access after enrollment. No software install required.',
      apiEndpoints: ['GET /api/academy/progress', 'POST /api/academy/sandbox/start'],
      sdkSupport: ['Browser (Any OS)']
    },
    caseStudies: [
      {
        customer: 'Atlassian Cyber Labs',
        logo: 'https://images.unsplash.com/photo-1551836022-d5d88e9218df?w=100&auto=format&fit=crop&q=80',
        headline: 'Upskilled 40+ staff architects across 3 continents',
        results: ['100% passing rate on Zero Trust architecture assessments', 'Immediate application to cloud products']
      }
    ],
    support: {
      sla: 'Instructor Q&A in community forums',
      channel: 'Academy Student Discord & Help Desk',
      responseHours: '< 6 Hours'
    }
  },
  {
    id: 'veritaslens_enterprise',
    name: 'VeritasLens Media Intelligence & Bias Radar',
    tagline: 'Clustered Media Bias, Blindspot Intelligence & Statutory Fact Verification',
    category: 'Enterprise Solutions',
    subCategory: 'SaaS',
    launchpadCategory: 'ai',
    isLaunchpadDeployed: true,
    icon: '🔍',
    badge: '🌐 Global Newsroom Suite',
    rating: 4.96,
    reviewsCount: 189,
    activeUsersCount: '14 Newsrooms & 52k Readers',
    pricing: {
      displayPrice: '$149',
      billingPeriod: '/ month',
      hasFreeTrial: true,
      trialDays: 14
    },
    vendor: {
      name: 'Expedite Consults Information Lab',
      logo: 'https://images.unsplash.com/photo-1507003211169-0a1dd7228f2d?w=100&auto=format&fit=crop&q=80',
      isVerified: true
    },
    overview: 'Real-time clustering across 14 newsrooms, blindspot detection, statutory fact verification, and LLM-powered narrative discrepancy scoring.',
    features: [
      { title: '14-Newsroom Real-Time Clustering', desc: 'Aggregates Reuters, AP, WSJ, BBC, and independent publishers with automatic duplicate event clustering.' },
      { title: 'Blindspot Radar Matrix', desc: 'Pinpoints critical stories covered exclusively by left-leaning or right-leaning outlets.' },
      { title: 'Statutory Claim Verifier', desc: 'Cross-checks politician and executive quotes against official regulatory and legal records.' }
    ],
    screenshots: [
      'https://images.unsplash.com/photo-1504711434969-e33886168f5c?w=800&auto=format&fit=crop&q=80'
    ],
    demoUrl: '/veritaslens',
    liveUrl: '/veritaslens',
    architecture: {
      title: 'Semantic Vector Clustering Pipeline',
      summary: 'Processes 40,000+ articles daily using cosine similarity clustering and automated bias extraction.',
      layers: ['Next.js 16 Interface', 'Vector Similarity Microservice', 'PostgreSQL TimescaleDB'],
      latency: '< 400ms cluster latency',
      dataPrivacy: 'Public newsroom syndication with RSS & API connectors'
    },
    integrations: ['Slack', 'Reuters API', 'Bloomberg Terminal', 'Notion', 'Zapier'],
    security: {
      compliance: ['Statutory Fact Checking Standards', 'GDPR Compliant'],
      encryption: 'TLS 1.3 Transport',
      isolation: 'Multi-Tenant Cloud'
    },
    pricingTiers: [
      {
        name: 'Professional Newsroom',
        price: '$149',
        period: '/ month',
        description: 'Full access to bias clustering, blindspot radar, and statutory claim search.',
        features: ['14 Newsrooms Clustered', 'Blindspot Matrix Alerts', 'Statutory Fact Checker', 'Daily AI Executive Briefing'],
        recommended: true,
        ctaText: 'Start 14-Day Trial'
      },
      {
        name: 'Enterprise Media Syndication',
        price: '$650',
        period: '/ month',
        description: 'Direct API feeds, custom newsroom scrapers, and white-label widget embedding.',
        features: ['Full REST API Access', 'Custom Feed Ingestion', 'White-Label Embeds', 'Unlimited Team Seats'],
        ctaText: 'Activate API Access'
      }
    ],
    reviews: [
      {
        author: 'Sarah Lin',
        role: 'Senior Investigative Editor',
        company: 'Global Policy Review',
        avatar: 'https://images.unsplash.com/photo-1573496359142-b8d87734a5a2?w=100&auto=format&fit=crop&q=80',
        rating: 5,
        text: 'VeritasLens has become indispensable for our morning editorial meetings. The blindspot radar instantly exposes stories our competitors are missing.',
        date: 'August 2026'
      }
    ],
    documentation: {
      quickstart: 'curl -H "Authorization: Bearer $VL_KEY" https://expedite-consults.vercel.app/api/veritaslens',
      apiEndpoints: ['GET /api/veritaslens/clusters', 'POST /api/veritaslens/verify'],
      sdkSupport: ['REST', 'Python', 'Node.js']
    },
    caseStudies: [
      {
        customer: 'Atlantic Intelligence Consortium',
        logo: 'https://images.unsplash.com/photo-1486406146926-c627a92ad1ab?w=100&auto=format&fit=crop&q=80',
        headline: 'Automated Daily Geopolitical Bias Tracking Across 8 Nations',
        results: ['Real-time discrepancy alerts', '85% faster statutory quote verification']
      }
    ],
    support: {
      sla: '99.9% API Uptime',
      channel: 'Developer Support Portal & Dedicated Email',
      responseHours: '< 1 Hour'
    }
  },
  {
    id: 'expedite_fusion',
    name: 'Expedite Strike & Fusion 2026',
    tagline: 'Autonomous Pentest, ASPM & Hybrid AI Offensive Security Suite',
    category: 'Software',
    subCategory: 'Cybersecurity',
    launchpadCategory: 'security',
    isLaunchpadDeployed: true,
    livePort: 9012,
    icon: '⚡',
    badge: '⚡ PORT 9012 · ASPM Flagship',
    rating: 4.99,
    reviewsCount: 284,
    activeUsersCount: '22,400+ Repos Secured',
    pricing: {
      displayPrice: '$499',
      billingPeriod: '/ month',
      hasFreeTrial: true,
      trialDays: 14
    },
    vendor: {
      name: 'Expedite Consults Enterprise',
      logo: 'https://images.unsplash.com/photo-1550745165-9bc0b252726f?w=100&auto=format&fit=crop&q=80',
      isVerified: true,
      isFellow: true
    },
    overview: 'Enterprise offensive security suite with hybrid scanning, AI-BOM LLM scanner, Checkmarx MCP server, Triage auto-PR assist, XM Cyber choke point graphs, and 10-section board PDF dossiers.',
    features: [
      { title: 'Autonomous Multi-Target Discovery', desc: 'Instant discovery across AWS, GCP, Azure, and on-prem IP ranges.' },
      { title: 'AI-BOM & LLM Tool Security', desc: 'Inspects third-party AI agents and tool bindings for prompt injections and data leaks.' },
      { title: 'Checkmarx MCP Server', desc: 'Syncs findings directly to Anthropic Claude & Gemini agent developer workflows.' }
    ],
    screenshots: [
      'https://images.unsplash.com/photo-1550751827-4bd374c3f58b?w=800&auto=format&fit=crop&q=80'
    ],
    demoUrl: 'http://localhost:9012/',
    liveUrl: 'http://localhost:9012',
    architecture: {
      title: 'Hybrid Offensive Orchestrator',
      summary: 'Connects DAST, SAST, and real-time eBPF sensors into a unified event bus with automated PR mitigation.',
      layers: ['Cloud Dashboard', 'MCP Tool Bus', 'Neo4j Graph Core', 'eBPF Sensor Agents'],
      latency: '< 15ms stream latency',
      dataPrivacy: 'Enterprise tenant VPC boundary isolation'
    },
    integrations: ['AWS Security Hub', 'Checkmarx MCP', 'Slack', 'Jira', 'Splunk', 'Datadog'],
    security: {
      compliance: ['SOC 2 Type II', 'FedRAMP High Ready', 'NIST SP 800-53'],
      encryption: 'FIPS 140-3 Cryptographic Core',
      isolation: 'Sovereign Tenant Enclaves'
    },
    pricingTiers: [
      {
        name: 'Enterprise Cloud',
        price: '$499',
        period: '/ month',
        description: 'Full hybrid offensive scanning, AI-BOM guardrails, and Auto-PR assist.',
        features: ['50 Cloud Repositories', 'AI-BOM Scanner', 'Checkmarx MCP Server', '14-Day Free Trial'],
        recommended: true,
        ctaText: 'Start Free Trial'
      },
      {
        name: 'Defense Enclave',
        price: '$2,400',
        period: '/ month',
        description: 'Unlimited repositories, on-prem hardware enclaves, and 24/7 Red Team escalation.',
        features: ['Unlimited Targets', 'Air-Gapped Sovereign Deployment', 'Continuous ATO Pack', 'Dedicated Cyber Architect'],
        ctaText: 'Deploy Defense Enclave'
      }
    ],
    reviews: [
      {
        author: 'Dr. Liam O’Connor',
        role: 'Head of Quantum Cryptography',
        company: 'DARPA Partner Group',
        avatar: 'https://images.unsplash.com/photo-1500648767791-00dcc994a43e?w=100&auto=format&fit=crop&q=80',
        rating: 5,
        text: 'Expedite Strike & Fusion replaced 4 separate scanning vendors and gave our leadership instant board dossiers.',
        date: 'July 2026'
      }
    ],
    documentation: {
      quickstart: 'npm install @expedite/strike-fusion && npx expedite auth',
      apiEndpoints: ['POST /api/v1/strike/scan', 'GET /api/v1/fusion/dossier'],
      sdkSupport: ['Node.js', 'Python', 'Go', 'Rust']
    },
    caseStudies: [
      {
        customer: 'Apex Defense Labs',
        logo: 'https://images.unsplash.com/photo-1519085360753-af0119f7cbe7?w=100&auto=format&fit=crop&q=80',
        headline: 'Automated 100% of Continuous Pentesting Across 85 Microservices',
        results: ['Zero breached credentials', '94% automated PR remediation']
      }
    ],
    support: {
      sla: '99.99% Availability Guarantee',
      channel: 'Dedicated Slack Connect & Encrypted Ticket Terminal',
      responseHours: '< 15 Minutes'
    }
  },
  {
    id: 'prod_aegis_soc_pentest',
    name: 'ÆGIS · SOC Autonomous PenTest (Expedite Strike)',
    tagline: 'Autonomous Agentic AI Penetration Testing, Live SOC & Weaponized Exploit Hub',
    category: 'Software',
    subCategory: 'Autonomous Red Teaming',
    launchpadCategory: 'security',
    isVercelLive: true,
    isLaunchpadDeployed: true,
    livePort: 9011,
    liveUrl: 'https://expedite-strike.vercel.app/app/?standalone=1',
    demoUrl: 'https://expedite-strike.vercel.app/app/?standalone=1',
    icon: '⚡',
    badge: '⚡ Live Vercel · ÆGIS SOC',
    rating: 4.98,
    reviewsCount: 210,
    activeUsersCount: '1,450+ Automated Campaigns',
    pricing: {
      displayPrice: '$850',
      billingPeriod: '/ month',
      hasFreeTrial: true,
      trialDays: 7
    },
    vendor: {
      name: 'ÆGIS Autonomous Security Labs',
      logo: 'https://images.unsplash.com/photo-1550751827-4bd374c3f58b?w=100&auto=format&fit=crop&q=80',
      isVerified: true,
      isFellow: true
    },
    overview: 'Full-featured SOC Autonomous PenTest console featuring multi-target asset discovery, weaponized auto-exploit queue, PoC interactive evidence terminal, and Neo4j blast radius attack graphs.',
    features: [
      { title: 'Autonomous Multi-Target Discovery', desc: 'Scan and fingerprint enterprise domains, subnets, and Kubernetes clusters in parallel.' },
      { title: 'Interactive PoC Terminal', desc: 'Execute and observe sandboxed exploits with live terminal feedback and replayable traces.' },
      { title: 'Neo4j Blast Radius Graphs', desc: 'Map transitive domain compromises and active directory privilege escalation paths.' }
    ],
    screenshots: [
      'https://images.unsplash.com/photo-1550751827-4bd374c3f58b?w=800&auto=format&fit=crop&q=80',
      'https://images.unsplash.com/photo-1526374965328-7f61d4dc18c5?w=800&auto=format&fit=crop&q=80'
    ],
    architecture: {
      title: 'Decentralized Exploit Dispatcher',
      summary: 'Isolated Docker execution runners controlled via gRPC worker pool with live output streaming.',
      layers: ['Next.js Tactical UI', 'gRPC Exploit Orchestrator', 'Neo4j Attack Graph', 'Isolated MicroVM Sandbox'],
      latency: '< 12ms command execution',
      dataPrivacy: 'Target payloads encrypted in isolated memory buffers.'
    },
    integrations: ['Metasploit RPC', 'Nuclei Fleet', 'Burp Suite Pro', 'Nmap Scripting Engine'],
    security: {
      compliance: ['SOC 2 Type II', 'NIST SP 800-115', 'DoD 8570'],
      encryption: 'mTLS 1.3 / AES-256 GCM',
      isolation: 'Ephemeral execution sandboxes'
    },
    pricingTiers: [
      {
        name: 'SOC Team License',
        price: '$850',
        period: '/ month',
        description: 'Autonomous Red Team campaigns with up to 5 concurrent target ranges.',
        features: ['5 Concurrent Ranges', 'Full PoC Terminal', 'Neo4j Attack Graphs', 'Continuous Target Discovery'],
        recommended: true,
        ctaText: 'Start 7-Day Trial'
      }
    ],
    reviews: [
      {
        author: 'Julian Cross',
        role: 'Lead Penetration Tester',
        company: 'Vanguard Cyber Defense',
        avatar: 'https://images.unsplash.com/photo-1507003211169-0a1dd7228f2d?w=100&auto=format&fit=crop&q=80',
        rating: 5,
        text: 'ÆGIS SOC cuts discovery and weaponized proof generation from days to under 45 minutes.',
        date: 'September 2026'
      }
    ],
    documentation: {
      quickstart: 'Launch Expedite Strike (ÆGIS · SOC) standalone at https://expedite-strike.vercel.app/app/?standalone=1 or connect via REST API.',
      apiEndpoints: ['https://expedite-strike.vercel.app/app/?standalone=1', 'POST /api/v1/targets/discover', 'POST /api/v1/exploit/queue'],
      sdkSupport: ['Python', 'Node.js', 'Go']
    },
    caseStudies: [],
    support: {
      sla: '99.9% Uptime SLA',
      channel: 'Dedicated SOC Red Team Channel',
      responseHours: '< 30 Minutes'
    }
  },
  {
    id: 'prod_strike_console_9020',
    name: 'Expedite Strike Console (Port 9020)',
    tagline: 'Autonomous 5-Stage Attack Pipeline & Multi-Scanner Execution Engine',
    category: 'Software',
    subCategory: 'Attack Orchestration',
    launchpadCategory: 'security',
    isLaunchpadDeployed: true,
    livePort: 9020,
    liveUrl: 'http://localhost:9020',
    demoUrl: 'http://localhost:9020',
    icon: '⚡',
    badge: '⚡ PORT 9020 · 5-Stage Pipeline',
    rating: 4.97,
    reviewsCount: 176,
    activeUsersCount: '3,800+ Targets Enumerated',
    pricing: {
      displayPrice: '$650',
      billingPeriod: '/ month',
      hasFreeTrial: true,
      trialDays: 14
    },
    vendor: {
      name: 'Expedite Offensive Red Team',
      logo: 'https://images.unsplash.com/photo-1550745165-9bc0b252726f?w=100&auto=format&fit=crop&q=80',
      isVerified: true
    },
    overview: 'Autonomous offensive security testing workstation chaining Assessment → Enumeration → Exploitation → Post-Ex → Reporting, with concurrent multi-scanner execution (Nmap, Nuclei, ZAP, AegisProbe, Burp, SCAP).',
    features: [
      { title: 'Autonomous 5-Stage Attack Chaining', desc: 'Seamlessly pipes port scan findings into exploit engines and post-exploitation reporting.' },
      { title: 'Concurrent Multi-Scanner Execution', desc: 'Runs Nmap, Nuclei, ZAP, and AegisProbe in parallel with unified deduplication.' }
    ],
    screenshots: [
      'https://images.unsplash.com/photo-1526374965328-7f61d4dc18c5?w=800&auto=format&fit=crop&q=80'
    ],
    architecture: {
      title: 'Stage Chaining DAG Pipeline',
      summary: 'Directed Acyclic Graph orchestrator dispatching scanners and correlating findings into structured dossiers.',
      layers: ['Web Console', 'Pipeline Orchestrator', 'Unified Vulnerability DB'],
      latency: '< 10ms pipeline dispatch',
      dataPrivacy: 'Target credentials zero-retention.'
    },
    integrations: ['Nmap', 'Nuclei', 'ZAP', 'Burp Suite', 'AegisProbe'],
    security: {
      compliance: ['FedRAMP High Ready', 'NIST SP 800-115'],
      encryption: 'AES-256 GCM',
      isolation: 'Ephemeral container isolation'
    },
    pricingTiers: [
      {
        name: 'Strike Workstation',
        price: '$650',
        period: '/ month',
        description: 'Complete 5-stage attack pipeline with unlimited scans.',
        features: ['5-Stage Chained Pipeline', 'Multi-Scanner Deduplication', 'Executive PDF Dossiers', 'Local Port 9020 Web Console'],
        ctaText: 'Start Free Trial'
      }
    ],
    reviews: [],
    documentation: {
      quickstart: 'Access http://localhost:9020 to begin assessment pipeline.',
      apiEndpoints: ['POST /api/pipeline/start', 'GET /api/pipeline/status'],
      sdkSupport: ['REST', 'CLI']
    },
    caseStudies: [],
    support: {
      sla: '99.9% Uptime',
      channel: 'Red Team Portal',
      responseHours: '< 1 Hour'
    }
  },
  {
    id: 'prod_axiom_cloud_paths',
    name: 'AXIOM Cloud Security (Product 4)',
    tagline: 'Multi-Cloud Attack Path Analysis, IAM Privesc & Authorized PenTest Engine',
    category: 'Software',
    subCategory: 'Cloud Security & IAM',
    launchpadCategory: 'security',
    isLaunchpadDeployed: true,
    liveUrl: 'https://19-cloud-security-platform.vercel.app',
    demoUrl: 'https://19-cloud-security-platform.vercel.app/attack-paths',
    isVercelLive: true,
    icon: '☁️',
    badge: '☁️ Vercel Live · Multi-Cloud Paths',
    rating: 4.98,
    reviewsCount: 342,
    activeUsersCount: '48,000+ Cloud Resources',
    pricing: {
      displayPrice: '$599',
      billingPeriod: '/ month',
      hasFreeTrial: true,
      trialDays: 14
    },
    vendor: {
      name: 'Expedite Cloud Defense Labs',
      logo: 'https://images.unsplash.com/photo-1550745165-9bc0b252726f?w=100&auto=format&fit=crop&q=80',
      isVerified: true,
      isFellow: true
    },
    overview: 'Enterprise multi-cloud security assessment, IAM privilege escalation graphing, and authorized penetration testing across AWS, Azure, GCP, and Kubernetes clusters with automated remediation.',
    features: [
      { title: 'Chained Exploit Paths', desc: 'Identifies lateral movement across AWS STS, Azure RBAC roles, and GCP service accounts.' },
      { title: '28+ Cloud IAM Privesc Vectors', desc: 'Detects PassRole, AssumeRole, and actAs escalation vulnerabilities before attackers exploit them.' },
      { title: 'Multi-Cloud CSPM Engine', desc: 'Real-time compliance checks against CIS AWS/Azure/GCP v3.0, NIST 800-53, and ISO 27001.' }
    ],
    screenshots: [
      'https://images.unsplash.com/photo-1550751827-4bd374c3f58b?w=800&auto=format&fit=crop&q=80'
    ],
    architecture: {
      title: 'Multi-Cloud Graph Evaluator',
      summary: 'High-throughput cloud asset ingestion evaluating graph paths across 10,000s of cloud IAM nodes in real time.',
      layers: ['Next.js Cloud Portal', 'IAM Privesc Graph Engine', 'Cloud Provider API Connectors'],
      latency: '< 25ms graph traversal',
      dataPrivacy: 'Read-only least-privilege cloud IAM audit roles.'
    },
    integrations: ['AWS Organizations', 'Azure Tenant Graph', 'Google Cloud Resource Manager', 'Kubernetes RBAC'],
    security: {
      compliance: ['CIS Cloud Benchmarks v3.0', 'SOC 2 Type II', 'FedRAMP High'],
      encryption: 'AWS KMS / TLS 1.3',
      isolation: 'Zero-knowledge cross-tenant isolation'
    },
    pricingTiers: [
      {
        name: 'Multi-Cloud Professional',
        price: '$599',
        period: '/ month',
        description: 'Complete cloud security and attack path analysis for up to 50 cloud accounts.',
        features: ['50 Cloud Accounts', 'IAM Privesc Analyzer', 'Attack Path Graphing', 'Continuous CIS Benchmarks'],
        recommended: true,
        ctaText: 'Deploy Cloud Defense'
      }
    ],
    reviews: [
      {
        author: 'Elena Gomez',
        role: 'Head of Cloud Infrastructure',
        company: 'Apex Cloud Solutions',
        avatar: 'https://images.unsplash.com/photo-1573496359142-b8d87734a5a2?w=100&auto=format&fit=crop&q=80',
        rating: 5,
        text: 'Product 4 caught a multi-cloud STS AssumeRole bypass that would have allowed cross-tenant access between AWS and Azure.',
        date: 'October 2026'
      }
    ],
    documentation: {
      quickstart: 'Connect AWS / Azure credentials at https://19-cloud-security-platform.vercel.app',
      apiEndpoints: ['GET /api/attack-paths', 'POST /api/iam/audit'],
      sdkSupport: ['Terraform', 'Python', 'Go']
    },
    caseStudies: [],
    support: {
      sla: '99.99% Uptime',
      channel: 'Cloud Security Slack Channel',
      responseHours: '< 15 Minutes'
    }
  },
  {
    id: 'prod_18_unified_nexus',
    name: 'Unified Integration Layer & SOAR Nexus (Product 3)',
    tagline: 'Cross-Platform Ecosystem Hub Federating CERBERUS-RE, Aegis & AXIOM with 24.5k Evt/s',
    category: 'Enterprise Solutions',
    subCategory: 'Cross-Platform SOAR',
    launchpadCategory: 'orchestration',
    isLaunchpadDeployed: true,
    liveUrl: 'https://18-unified-integration-layer.vercel.app',
    demoUrl: 'https://18-unified-integration-layer.vercel.app/cross-platform-playbooks',
    isVercelLive: true,
    icon: '🌐',
    badge: '🌐 Vercel Live · 24.5k Evt/s',
    rating: 4.99,
    reviewsCount: 195,
    activeUsersCount: '18 Global Clusters',
    pricing: {
      displayPrice: '$1,200',
      billingPeriod: '/ month',
      hasFreeTrial: true,
      trialDays: 14
    },
    vendor: {
      name: 'Expedite Enterprise Nexus',
      logo: 'https://images.unsplash.com/photo-1550745165-9bc0b252726f?w=100&auto=format&fit=crop&q=80',
      isVerified: true,
      isFellow: true
    },
    overview: 'Enterprise orchestration layer federating CERBERUS-RE, Aegis Recovery, and AXIOM DAST with 24,500 evt/s streaming telemetry, STIX 2.1 bi-directional threat intel, and automated SOAR playbooks.',
    features: [
      { title: 'Cross-Platform SOAR Engine', desc: 'Execute automated workflow DAGs across incident response, reverse engineering, and threat containment.' },
      { title: 'Federated Telemetry Bus', desc: 'Streams gRPC and Kafka telemetry at 24.5k events/second with sub-millisecond serialization.' },
      { title: 'STIX 2.1 / TAXII 2.1 Intel Sync', desc: 'Automates threat actor and IOC synchronization across enterprise SIEMs and firewalls.' }
    ],
    screenshots: [
      'https://images.unsplash.com/photo-1558494949-ef010cbdcc31?w=800&auto=format&fit=crop&q=80'
    ],
    architecture: {
      title: 'High-Throughput gRPC/Kafka Bus',
      summary: 'Distributed pub/sub messaging layer federating security signals and dispatching mitigation playbooks.',
      layers: ['Web Nexus Console', 'Kafka Streaming Engine', 'gRPC Microservice Mesh'],
      latency: '< 4ms message dispatch',
      dataPrivacy: 'Cryptographic payload hashing with zero-knowledge verification.'
    },
    integrations: ['Kafka', 'gRPC', 'Splunk', 'CrowdStrike', 'Microsoft Sentinel', 'Palo Alto Cortex'],
    security: {
      compliance: ['SOC 2 Type II', 'ISO 27001', 'STIX 2.1 Spec'],
      encryption: 'mTLS 1.3 / Hardware HSM',
      isolation: 'Dedicated enterprise partition'
    },
    pricingTiers: [
      {
        name: 'Enterprise Orchestration Hub',
        price: '$1,200',
        period: '/ month',
        description: 'Complete cross-platform SOAR hub with 24.5k evt/s telemetry stream.',
        features: ['Full SOAR Playbook DAG', 'Kafka & gRPC Event Bus', 'STIX 2.1 Intel Sync', 'Unlimited Microservice Connectors'],
        recommended: true,
        ctaText: 'Deploy Nexus Hub'
      }
    ],
    reviews: [],
    documentation: {
      quickstart: 'Access orchestration playbooks at https://18-unified-integration-layer.vercel.app',
      apiEndpoints: ['POST /api/soar/playbook/run', 'GET /api/telemetry/stream'],
      sdkSupport: ['gRPC', 'Kafka', 'Python', 'Go']
    },
    caseStudies: [],
    support: {
      sla: '99.999% Bus Uptime SLA',
      channel: 'Enterprise Nexus Hotline',
      responseHours: '< 10 Minutes'
    }
  },
  {
    id: 'prod_veritaslens_shield',
    name: 'VeritasLens Media Credibility & Fact Shield',
    tagline: 'AI Deepfake Optical Frequency Detection, BERT Claim Classifier & Reuters Lineage',
    category: 'Software',
    subCategory: 'AI & Media Integrity',
    launchpadCategory: 'ai',
    isLaunchpadDeployed: true,
    liveUrl: '/veritaslens',
    demoUrl: '/veritaslens',
    icon: '🛡️',
    badge: '🛡️ In-App Live · AI Deepfake Shield',
    rating: 4.98,
    reviewsCount: 310,
    activeUsersCount: '52,000+ Verified Claims',
    pricing: {
      displayPrice: '$149',
      billingPeriod: '/ month',
      hasFreeTrial: true,
      trialDays: 14
    },
    vendor: {
      name: 'VeritasLens Media Intelligence',
      logo: 'https://images.unsplash.com/photo-1507003211169-0a1dd7228f2d?w=100&auto=format&fit=crop&q=80',
      isVerified: true
    },
    overview: 'Bloomberg Terminal + Ground News + Reuters + Knowledge Graph. Real-time Kafka stream ingestion, DeBERTa sentence claim classification, 7-Day TV scorecard & B2B Brand Safety ad-shield with OpenLineage provenance.',
    features: [
      { title: 'Deepfake Optical Frequency Detection', desc: 'Analyzes synthetic frame anomalies, eye reflections, and audio spectrogram artifacts.' },
      { title: 'BERT Claim Classifier', desc: 'DeBERTa neural inference extracting and validating factual assertions in real time.' },
      { title: 'VeritasGraph Lineage', desc: 'OpenLineage provenance graph tracking origin story Reuters wires and citation trees.' }
    ],
    screenshots: [
      'https://images.unsplash.com/photo-1504711434969-e33886168f5c?w=800&auto=format&fit=crop&q=80'
    ],
    architecture: {
      title: 'OpenLineage & BERT Scoring Core',
      summary: 'Kafka-driven newsroom ingest pipeline evaluating text, audio, and video payloads.',
      layers: ['VeritasLens Web Terminal', 'DeBERTa NLP Engine', 'Neo4j Provenance Graph'],
      latency: '< 180ms claim analysis',
      dataPrivacy: 'Public newsroom syndication with zero user tracking.'
    },
    integrations: ['Reuters News API', 'Slack', 'Bloomberg Terminal', 'Chrome Extension'],
    security: {
      compliance: ['GDPR Compliant', 'Fact Checking Standards'],
      encryption: 'TLS 1.3 Streaming',
      isolation: 'Multi-Tenant Enclave'
    },
    pricingTiers: [
      {
        name: 'Newsroom Terminal',
        price: '$149',
        period: '/ month',
        description: 'Complete access to Deepfake Shield, Claim Classifier, and Bias Radar.',
        features: ['Real-Time Claim Verification', 'Deepfake Video Scanner', 'Brand Safety Shield', 'Lineage Provenance Graph'],
        ctaText: 'Activate VeritasLens'
      }
    ],
    reviews: [],
    documentation: {
      quickstart: 'Launch /veritaslens or query the verification API directly.',
      apiEndpoints: ['POST /api/verify/claim', 'POST /api/scan/deepfake'],
      sdkSupport: ['REST', 'Python', 'Node.js']
    },
    caseStudies: [],
    support: {
      sla: '99.9% Uptime',
      channel: 'Editorial Support Desk',
      responseHours: '< 1 Hour'
    }
  },
  {
    id: 'prod_spheracut_ai',
    name: 'SpheraCut Creative AI Suite',
    tagline: 'AI-Powered Video, Character Generator, Motion Sync & Broadcast Studio',
    category: 'Software',
    subCategory: 'Generative AI Studio',
    launchpadCategory: 'ai',
    isLaunchpadDeployed: true,
    liveUrl: 'https://spheracut.expediteconsults.com',
    demoUrl: 'https://spheracut.expediteconsults.com',
    icon: '✂️',
    badge: '✂️ Live Cloud · AI Video & Voice',
    rating: 4.95,
    reviewsCount: 420,
    activeUsersCount: '8,400+ Creators',
    pricing: {
      displayPrice: '$49',
      billingPeriod: '/ month',
      hasFreeTrial: true,
      trialDays: 7
    },
    vendor: {
      name: 'SPHERA Creative Studios',
      logo: 'https://images.unsplash.com/photo-1534528741775-53994a69daeb?w=100&auto=format&fit=crop&q=80',
      isVerified: true
    },
    overview: 'All-in-one AI creative powerhouse for filmmakers, creators, and marketers: Text-to-Video generation, 3D Character Builder, Voice Cloning, and automated Motion Sync editing.',
    features: [
      { title: 'Text-to-Video Engine', desc: 'Render cinematic 4K video clips from text prompts in seconds with multi-camera perspective.' },
      { title: 'Character Builder & Motion Sync', desc: 'Create persistent digital avatars with automatic lip-sync and expressive gestures.' }
    ],
    screenshots: [
      'https://images.unsplash.com/photo-1516321318423-f06f85e504b3?w=800&auto=format&fit=crop&q=80'
    ],
    architecture: {
      title: 'GPU Video Rendering Mesh',
      summary: 'Distributed GPU worker pool processing parallel diffusion and NeRF video rendering tasks.',
      layers: ['SpheraCut Studio Web', 'Diffusion Video Pipeline', 'Audio Lip-Sync Model'],
      latency: '< 2 minutes per 4K scene',
      dataPrivacy: 'Private cloud render instances.'
    },
    integrations: ['Adobe Premiere', 'Final Cut Pro', 'ConnectLn Studio', 'TikTok'],
    security: {
      compliance: ['SOC 2 Type II', 'Content Authenticity Initiative (C2PA)'],
      encryption: 'AES-256 Cloud Storage',
      isolation: 'Private creative workspace'
    },
    pricingTiers: [
      {
        name: 'Creator Studio Pro',
        price: '$49',
        period: '/ month',
        description: 'Unlimited 4K renders, voice cloning, and custom character models.',
        features: ['4K Video Generation', 'Custom 3D Avatars', 'Voice Cloning Engine', 'Commercial Rights Included'],
        ctaText: 'Start Free Trial'
      }
    ],
    reviews: [],
    documentation: {
      quickstart: 'Launch https://spheracut.expediteconsults.com to begin generating clips.',
      apiEndpoints: ['POST /api/video/render', 'POST /api/avatar/sync'],
      sdkSupport: ['Web', 'REST']
    },
    caseStudies: [],
    support: {
      sla: '99.9% Uptime',
      channel: 'Creator Community Discord',
      responseHours: '< 2 Hours'
    }
  },
  {
    id: 'prod_sphera_sovereign_social',
    name: 'SpheraNet Sovereign Social Network',
    tagline: 'Flagship Sovereign Campus Graph, 4K Reels FYP, SpheraChat & Creator Channels',
    category: 'Software',
    subCategory: 'Social & Campus Graph',
    launchpadCategory: 'campus',
    isLaunchpadDeployed: true,
    liveUrl: '/feed',
    demoUrl: '/feed',
    icon: '🌐',
    badge: '🌐 Sovereign Social Flagship',
    rating: 4.99,
    reviewsCount: 1240,
    activeUsersCount: '100k+ Active Orbits',
    pricing: {
      displayPrice: '$0',
      billingPeriod: 'Free Community Access',
      hasFreeTrial: true
    },
    vendor: {
      name: 'SpheraNet Sovereign Core',
      logo: 'https://images.unsplash.com/photo-1550745165-9bc0b252726f?w=100&auto=format&fit=crop&q=80',
      isVerified: true
    },
    overview: 'Next-generation sovereign social network: Feed & Stories, 4K Reels video player, SpheraChat WebSockets, Multi-Channel Spaces, P2P Bazaar Escrow, VeritasLens Deepfake Shield, Careers Matrix, Esports Arena, and Financial Vault.',
    features: [
      { title: 'Sovereign Home Feed & Reels', desc: 'Algorithmic freedom FYP, 4K vertical streaming, and interactive polls.' },
      { title: 'End-to-End SpheraChat', desc: 'Real-time WebSockets direct messages, voice notes, and collaborative channels.' }
    ],
    screenshots: [
      'https://images.unsplash.com/photo-1516321318423-f06f85e504b3?w=800&auto=format&fit=crop&q=80'
    ],
    architecture: {
      title: 'Decentralized Social Graph',
      summary: 'Edge-rendered graph with real-time WebSocket messaging and decentralized identity passkeys.',
      layers: ['Next.js 16 Edge UI', 'Pusher WebSockets', 'Prisma Edge Database'],
      latency: '< 15ms messaging latency',
      dataPrivacy: 'User-owned data enclaves with FIDO2 passkeys.'
    },
    integrations: ['FIDO2 Passkeys', 'ConnectIn Matrix', 'Bazaar Escrow', 'VeritasLens'],
    security: {
      compliance: ['GDPR Compliant', 'FIDO2 Certified'],
      encryption: 'AES-256-GCM / TLS 1.3',
      isolation: 'User Data Enclaves'
    },
    pricingTiers: [
      {
        name: 'Community Access',
        price: '$0',
        period: 'free forever',
        description: 'Full access to feeds, reels, spaces, messaging, and career network.',
        features: ['Unlimited Messaging', '4K Reels Uploads', 'Community Spaces Access', 'Decentralized Vault'],
        ctaText: 'Enter SpheraNet'
      }
    ],
    reviews: [],
    documentation: {
      quickstart: 'Navigate to /feed to start exploring SpheraNet.',
      apiEndpoints: ['GET /api/feed', 'POST /api/chat/send'],
      sdkSupport: ['Web', 'PWA']
    },
    caseStudies: [],
    support: {
      sla: '99.99% Uptime',
      channel: 'Sphera Community Hub',
      responseHours: '< 15 Minutes'
    }
  },
  {
    id: 'prod_14_ai_security',
    name: 'AXIOM AI/LLM Security Sandbox & Red Teaming (Product 14)',
    tagline: 'Meta Llama Guard 3, NeMo Guardrail Defense & Autonomous Adversary Simulation',
    category: 'Software',
    subCategory: 'AI Security & LLM Guardrails',
    launchpadCategory: 'ai',
    isLaunchpadDeployed: true,
    liveUrl: 'https://14-exploitability-platform.vercel.app/ai-security',
    demoUrl: 'https://14-exploitability-platform.vercel.app/ai-security',
    isVercelLive: true,
    icon: '🧠',
    badge: '🧠 Product 14 · AI Red Teaming',
    rating: 4.97,
    reviewsCount: 164,
    activeUsersCount: '1,200+ Prompt Injections Blocked',
    pricing: {
      displayPrice: '$690',
      billingPeriod: '/ month',
      hasFreeTrial: true,
      trialDays: 14
    },
    vendor: {
      name: 'AXIOM AI Safety Labs',
      logo: 'https://images.unsplash.com/photo-1550745165-9bc0b252726f?w=100&auto=format&fit=crop&q=80',
      isVerified: true,
      isFellow: true
    },
    overview: 'Evaluates production LLMs, multi-agent LangGraph swarms, and MCP tool servers against prompt injections, system prompt extraction, jailbreaks, and data exfiltration using Meta Llama Guard 3 and NVIDIA NeMo guardrails.',
    features: [
      { title: 'Automated AI Red Teaming', desc: 'Autonomous adversary agents simulate multi-turn social engineering against your AI models.' },
      { title: 'Llama Guard 3 & NeMo Evaluator', desc: 'Real-time safety scoring for input prompts and generated output responses.' }
    ],
    screenshots: [
      'https://images.unsplash.com/photo-1550751827-4bd374c3f58b?w=800&auto=format&fit=crop&q=80'
    ],
    architecture: {
      title: 'Inference Interceptor Proxy',
      summary: 'Low-latency reverse proxy inspecting prompts and completions with microsecond tensor inference.',
      layers: ['AI Security Gateway', 'Llama Guard MicroVM', 'Adversary Simulation Swarm'],
      latency: '< 14ms inference overhead',
      dataPrivacy: 'Zero prompt data retention.'
    },
    integrations: ['OpenAI', 'Anthropic Claude', 'Google Gemini', 'LangChain', 'LangGraph', 'MCP Servers'],
    security: {
      compliance: ['EU AI Act Aligned', 'ISO 42001', 'NIST AI RMF'],
      encryption: 'TLS 1.3 Transport',
      isolation: 'Air-gapped evaluation microVMs'
    },
    pricingTiers: [
      {
        name: 'LLM Defense Gateway',
        price: '$690',
        period: '/ month',
        description: 'Complete guardrails and automated red-teaming for enterprise AI swarms.',
        features: ['Real-time Prompt Inspection', 'Automated Red Teaming Swarm', 'EU AI Act Compliance Reports', 'MCP Tool Security'],
        ctaText: 'Start Free Trial'
      }
    ],
    reviews: [],
    documentation: {
      quickstart: 'Test guardrails live at https://14-exploitability-platform.vercel.app/ai-security',
      apiEndpoints: ['POST /api/ai/inspect', 'POST /api/redteam/run'],
      sdkSupport: ['Python', 'TypeScript', 'LangChain']
    },
    caseStudies: [],
    support: {
      sla: '99.9% Uptime',
      channel: 'AI Defense Hotline',
      responseHours: '< 30 Minutes'
    }
  },
  {
    id: 'prod_salisbury_campus_os',
    name: 'Salisbury Campus Operating OS',
    tagline: 'Decoupled Student OS, Collegiate Hackathons, Academic Calendars & .EDU Verification',
    category: 'Software',
    subCategory: 'Campus OS',
    launchpadCategory: 'campus',
    isLaunchpadDeployed: true,
    liveUrl: '/campus',
    demoUrl: '/campus',
    icon: '🎓',
    badge: '🎓 Collegiate Campus OS',
    rating: 4.94,
    reviewsCount: 520,
    activeUsersCount: '12,000+ Salisbury Students',
    pricing: {
      displayPrice: '$0',
      billingPeriod: 'Free for .EDU Students',
      hasFreeTrial: true
    },
    vendor: {
      name: 'Salisbury University Collegiate Enclave',
      logo: 'https://images.unsplash.com/photo-1540569014015-19a7be504e3a?w=100&auto=format&fit=crop&q=80',
      isVerified: true
    },
    overview: 'Decoupled collegiate student OS providing university event schedules, hackathon team formation, authenticated .EDU verification, GPA verified badges, and campus dining marketplace.',
    features: [
      { title: 'Campus Hackathons & RSVPs', desc: 'Register for student hackathons, career workshops, and technical seminars with 1-click.' },
      { title: 'Verified .EDU Credential Badge', desc: 'Validates active student enrollment and academic honors directly on ConnectIn.' }
    ],
    screenshots: [
      'https://images.unsplash.com/photo-1516321318423-f06f85e504b3?w=800&auto=format&fit=crop&q=80'
    ],
    architecture: {
      title: 'Collegiate Identity Enclave',
      summary: 'SAML / OAuth2 federation with university single-sign-on and student directory sync.',
      layers: ['Campus OS Portal', 'SAML SSO Connector', 'Collegiate Event Bus'],
      latency: '< 20ms page load',
      dataPrivacy: 'Strict FERPA privacy compliance.'
    },
    integrations: ['Canvas LMS', 'Blackboard', 'ConnectIn Profile', 'Google Calendar'],
    security: {
      compliance: ['FERPA Compliant', 'SOC 2 Type II'],
      encryption: 'TLS 1.3 / AES-256',
      isolation: 'Student Privacy Enclave'
    },
    pricingTiers: [
      {
        name: 'Student & Faculty Access',
        price: '$0',
        period: 'free forever',
        description: 'Free for all verified .EDU students, researchers, and campus faculty.',
        features: ['Campus Event RSVPs', 'Hackathon Team Builder', 'Verified Student Badge', 'Dining Marketplace'],
        ctaText: 'Access Campus OS'
      }
    ],
    reviews: [],
    documentation: {
      quickstart: 'Access collegiate hub at /campus with your student login.',
      apiEndpoints: ['GET /api/campus/events', 'POST /api/campus/rsvp'],
      sdkSupport: ['Web', 'Mobile']
    },
    caseStudies: [],
    support: {
      sla: '99.9% Uptime',
      channel: 'Campus IT Helpdesk',
      responseHours: '< 2 Hours'
    }
  },
  // ================= LIVE CLINICAL, PHARMACY, NURSING, MEDICAL AIDE & HOSPITAL ADMIN PLATFORMS =================
  {
    id: 'prod_nih_dailymed_pharmacy',
    name: 'NIH DailyMed & RxNorm Clinical Pharmacology & Formulary Hub',
    tagline: 'Live FDA-approved drug labeling, IV sterile compounding compatibility, renal/hepatic dosing & BCPS antimicrobial stewardship',
    category: 'Enterprise Solutions',
    subCategory: 'Clinical Pharmacy & Formulary',
    launchpadCategory: 'marketplace',
    isLaunchpadDeployed: true,
    isVercelLive: true,
    liveUrl: 'https://dailymed.nlm.nih.gov/dailymed/',
    demoUrl: 'https://dailymed.nlm.nih.gov/dailymed/',
    icon: '💊',
    badge: '💊 Live NIH / FDA Portal · Pharmacists & CPhT',
    rating: 4.99,
    reviewsCount: 845,
    activeUsersCount: '140,000+ Clinical Pharmacists & Techs',
    pricing: {
      displayPrice: '$0 Free Live Portal',
      billingPeriod: 'U.S. National Library of Medicine',
      hasFreeTrial: true
    },
    vendor: {
      name: 'NIH National Library of Medicine & FDA',
      logo: 'https://images.unsplash.com/photo-1587854692152-cbe660dbde88?w=100&auto=format&fit=crop&q=80',
      isVerified: true,
      isFellow: true
    },
    overview: 'Authoritative U.S. National Library of Medicine (NIH) and FDA Structured Product Labeling (SPL) portal for Clinical Pharmacists (PharmD, BCPS), Sterile Compounding Technicians (CPhT, CSPT), Physicians, and ICU Nurses. Provides real-time NDC lookup, black-box contraindications, Y-site IV admixture compatibility, and pharmacokinetic dosing tables.',
    features: [
      { title: 'Live FDA Structured Product Labeling (SPL)', desc: 'Instant search across 145,000+ FDA-approved prescription, biologic, and IV hospital formulary monographs.' },
      { title: 'USP <797> / <800> & Renal Dosing Verification', desc: 'Supports Vancomycin AUC/MIC therapeutic drug monitoring, CrCl renal dose adjustments, and hazardous drug compounding protocols.' },
      { title: 'Barcode Medication Administration (BCMA) NDC Lookup', desc: 'Direct National Drug Code (NDC) and RxNorm CUI cross-walk for Omnicell, Pyxis, and Epic Willow Inpatient.' }
    ],
    screenshots: [
      'https://images.unsplash.com/photo-1587854692152-cbe660dbde88?w=800&auto=format&fit=crop&q=80'
    ],
    architecture: {
      title: 'HL7 SPL & RxNorm REST API Gateway',
      summary: 'Federated NIH NLM drug ontology connected to FDA NDC registries and HL7 FHIR R4 MedicationKnowledge endpoints.',
      layers: ['NIH DailyMed Web & SPL XML Engine', 'RxNorm Concept Unique Identifier (RxCUI) Graph', 'HL7 FHIR R4 Medication Formulary API'],
      latency: '< 35ms monograph query',
      dataPrivacy: 'Public Federal Clinical Reference · Zero PHI Stored'
    },
    integrations: ['Epic Willow Inpatient', 'Cerner PharmNet', 'BD Pyxis MedStation', 'Omnicell XT', 'OpenFDA API'],
    security: {
      compliance: ['HIPAA Ready', 'FDA 21 CFR Part 11', 'USP <797> & <800> Aligned', 'HL7 FHIR R4'],
      encryption: 'TLS 1.3 Federal HTTPS',
      isolation: 'Stateless Clinical Query Gateway'
    },
    pricingTiers: [
      {
        name: 'Live NIH DailyMed Clinical Access',
        price: '$0',
        period: 'free public health portal',
        description: 'Immediate browser and REST API access to all FDA Structured Product Labeling and drug monographs.',
        features: ['Full FDA Package Inserts', 'NDC & RxNorm Lookup', 'Boxed Warning Alerts', 'REST / XML API Access'],
        recommended: true,
        ctaText: 'Launch NIH DailyMed ↗'
      }
    ],
    reviews: [
      {
        author: 'Dr. Kwame Mensah, PharmD, BCPS',
        role: 'Director of Clinical Pharmacy & Antimicrobial Stewardship',
        company: 'Johns Hopkins Medicine',
        avatar: 'https://images.unsplash.com/photo-1622253692010-333f2da6031d?w=200&auto=format&fit=crop&q=80',
        rating: 5,
        text: 'Essential daily reference for our ICU clinical pharmacists and sterile compounding technicians verifying IV diluents, stability windows, and boxed warnings.',
        date: 'October 26, 2026'
      }
    ],
    documentation: {
      quickstart: 'Launch https://dailymed.nlm.nih.gov/dailymed/ to search by drug name, NDC code, or pharmacologic class.',
      apiEndpoints: ['GET https://dailymed.nlm.nih.gov/dailymed/services/v2/spls.json'],
      sdkSupport: ['Web Portal', 'REST JSON/XML', 'HL7 FHIR']
    },
    caseStudies: [],
    support: {
      sla: '99.95% Federal Uptime',
      channel: 'NIH NLM Clinical Support Desk',
      responseHours: '24/7 Reference Availability'
    }
  },
  {
    id: 'prod_mdcalc_clinical_decision',
    name: 'MDCalc — Physician, Nursing & Emergency Clinical Decision Support (700+ Calculators)',
    tagline: 'Live bedside clinical risk scores, sepsis SOFA/qSOFA, Wells PE, CHA2DS2-VASc, NIH Stroke Scale & pediatric weight dosing',
    category: 'Software',
    subCategory: 'Diagnostic Devices',
    launchpadCategory: 'marketplace',
    isLaunchpadDeployed: true,
    isVercelLive: true,
    liveUrl: 'https://www.mdcalc.com/',
    demoUrl: 'https://www.mdcalc.com/',
    icon: '🩺',
    badge: '🩺 Live Clinical Calculators · MD / RN / NP / PA / CNA',
    rating: 4.99,
    reviewsCount: 1920,
    activeUsersCount: '2.5M+ Physicians, Nurses & Med Aides Weekly',
    pricing: {
      displayPrice: '$0 Free / Enterprise EHR',
      billingPeriod: 'live bedside tool',
      hasFreeTrial: true
    },
    vendor: {
      name: 'MDCalc Clinical Evidence Network',
      logo: 'https://images.unsplash.com/photo-1559839734-2b71ea197ec2?w=100&auto=format&fit=crop&q=80',
      isVerified: true,
      isFellow: true
    },
    overview: 'Used by millions of Attending Physicians (MD/DO), Surgeons, Nurse Practitioners (DNP/PA-C), ICU/ER Registered Nurses (RN, CCRN), and Certified Medical Assistants (CCMA/CNA) worldwide. Provides 700+ peer-reviewed clinical calculators including Creatinine Clearance (Cockcroft-Gault), Sepsis SOFA Score, HEART Score, NIH Stroke Scale, MELD, andGlasgow Coma Scale.',
    features: [
      { title: '700+ Evidence-Based Bedside Calculators', desc: 'Instant calculation of Cockcroft-Gault CrCl for pharmacists, HEART/TIMI chest pain scores for ER physicians, and Braden/GCS scales for nurses.' },
      { title: 'Peer-Reviewed Pearls & Pitfalls', desc: 'Authored by board-certified academic physicians and clinical pharmacists with direct PubMed primary literature links.' },
      { title: 'SMART on FHIR EHR Auto-Population', desc: 'Integrates with Epic and Cerner to auto-populate vitals and lab values entered by Medical Assistants and CNAs.' }
    ],
    screenshots: [
      'https://images.unsplash.com/photo-1576091160550-2173dba999ef?w=800&auto=format&fit=crop&q=80'
    ],
    architecture: {
      title: 'SMART on FHIR Clinical Decision Engine',
      summary: 'Zero-latency bedside calculator engine with HL7 SMART on FHIR EHR launch hooks.',
      layers: ['MDCalc Bedside Web & Mobile PWA', 'Peer-Reviewed Evidence Matrix', 'HL7 SMART on FHIR EHR Connector'],
      latency: '< 10ms instant bedside score',
      dataPrivacy: 'HIPAA Compliant · Zero Patient Identifier Storage'
    },
    integrations: ['Epic App Orchard', 'Oracle Cerner', 'MEDITECH Expanse', 'NIH PubMed'],
    security: {
      compliance: ['HIPAA Compliant', 'SOC 2 Type II', 'HL7 SMART on FHIR'],
      encryption: 'TLS 1.3 End-to-End',
      isolation: 'Client-Side Stateless Score Calculation'
    },
    pricingTiers: [
      {
        name: 'Bedside Clinician & Nursing Access',
        price: '$0',
        period: 'free live access',
        description: 'Full access to all 700+ medical calculators, dosing tools, and diagnostic scores.',
        features: ['700+ Clinical Calculators', 'Renal & Pediatric Dosing', 'ICU / ER Triage Scores', 'PubMed Evidence Links'],
        recommended: true,
        ctaText: 'Launch MDCalc Live ↗'
      }
    ],
    reviews: [
      {
        author: 'Dr. Sophia Chen, MD, FACP',
        role: 'Chief of Internal Medicine & Clinical Informatics',
        company: 'Mayo Clinic Health System',
        avatar: 'https://images.unsplash.com/photo-1559839734-2b71ea197ec2?w=200&auto=format&fit=crop&q=80',
        rating: 5,
        text: 'From residents and attending physicians to ICU nurses and pharmacists checking Cockcroft-Gault renal clearance, MDCalc is open on every workstation in our hospital.',
        date: 'October 25, 2026'
      }
    ],
    documentation: {
      quickstart: 'Open https://www.mdcalc.com/ and select any specialty (Internal Medicine, Critical Care, Pharmacy, Nursing, Surgery, Pediatrics).',
      apiEndpoints: ['https://www.mdcalc.com/'],
      sdkSupport: ['Web Browser', 'iOS / Android', 'SMART on FHIR']
    },
    caseStudies: [],
    support: {
      sla: '99.99% Uptime',
      channel: 'MDCalc Editorial & Clinical Desk',
      responseHours: '< 2 Hours'
    }
  },
  {
    id: 'prod_nih_pubmed_medline',
    name: 'NIH PubMed & MEDLINE Biomedical Literature & Clinical Trials Engine (36M+ Citations)',
    tagline: 'Live National Center for Biotechnology Information (NCBI) peer-reviewed medical research, RCTs & systematic reviews',
    category: 'Software',
    subCategory: 'Clinical Gear',
    launchpadCategory: 'marketplace',
    isLaunchpadDeployed: true,
    isVercelLive: true,
    liveUrl: 'https://pubmed.ncbi.nlm.nih.gov/',
    demoUrl: 'https://pubmed.ncbi.nlm.nih.gov/',
    icon: '🧬',
    badge: '🧬 Live NIH NCBI · 36M+ Medical Papers',
    rating: 5.0,
    reviewsCount: 3410,
    activeUsersCount: '4.8M+ Clinicians & Medical Researchers',
    pricing: {
      displayPrice: '$0 Free Federal Portal',
      billingPeriod: 'NIH / NLM open science',
      hasFreeTrial: true
    },
    vendor: {
      name: 'NIH National Center for Biotechnology Information',
      logo: 'https://images.unsplash.com/photo-1532187863486-abf9dbad1b69?w=100&auto=format&fit=crop&q=80',
      isVerified: true,
      isFellow: true
    },
    overview: 'Direct live access to PubMed and MEDLINE comprising more than 36 million citations for biomedical literature, clinical pharmacology trials, surgical outcomes, nursing practice guidelines, and healthcare administration policy.',
    features: [
      { title: '36M+ Peer-Reviewed Clinical Citations', desc: 'Search NEJM, JAMA, The Lancet, BMJ, and AJHP clinical trials with MeSH vocabulary filters.' },
      { title: 'PubMed Central (PMC) Full-Text Open Access', desc: 'Instant PDF and HTML access to millones of NIH-funded clinical studies and practice guidelines.' }
    ],
    screenshots: [
      'https://images.unsplash.com/photo-1532187863486-abf9dbad1b69?w=800&auto=format&fit=crop&q=80'
    ],
    architecture: {
      title: 'NCBI Entrez & E-Utilities Knowledge Graph',
      summary: 'Global biomedical indexing engine linking MeSH clinical ontologies, ClinicalTrials.gov, and GenBank.',
      layers: ['PubMed Search Web UI', 'NCBI E-Utilities REST API', 'MEDLINE MeSH Ontology'],
      latency: '< 40ms query execution',
      dataPrivacy: 'Public Federal Research Infrastructure'
    },
    integrations: ['ClinicalTrials.gov', 'NIH DailyMed', 'Zotero / EndNote', 'Hospital Library Proxy'],
    security: {
      compliance: ['NIH Public Access Policy', 'HTTPS HSTS'],
      encryption: 'TLS 1.3',
      isolation: 'Public Biomedical Archive'
    },
    pricingTiers: [
      {
        name: 'Global Clinician & Researcher Access',
        price: '$0',
        period: 'free forever',
        description: 'Unrestricted access to PubMed search, MeSH filters, and PubMed Central full text.',
        features: ['36M+ MEDLINE Citations', 'Clinical Trial Filters', 'Full-Text PMC Links', 'E-Utilities API'],
        recommended: true,
        ctaText: 'Launch NIH PubMed ↗'
      }
    ],
    reviews: [],
    documentation: {
      quickstart: 'Visit https://pubmed.ncbi.nlm.nih.gov/ to search clinical trials, pharmacology reviews, and nursing guidelines.',
      apiEndpoints: ['https://eutils.ncbi.nlm.nih.gov/entrez/eutils/'],
      sdkSupport: ['Web', 'REST API', 'Python Biopython']
    },
    caseStudies: [],
    support: {
      sla: '99.95% Uptime',
      channel: 'NCBI Help Desk',
      responseHours: '24/7'
    }
  },
  {
    id: 'prod_openfda_drug_safety',
    name: 'OpenFDA — Live Drug Adverse Event (FAERS), Recall & Medical Device Telemetry',
    tagline: 'Real-time FDA MedWatch adverse event surveillance, Class I drug recalls, NDC directory & hospital safety alerts',
    category: 'Enterprise Solutions',
    subCategory: 'Trauma & Resuscitation',
    launchpadCategory: 'security',
    isLaunchpadDeployed: true,
    isVercelLive: true,
    liveUrl: 'https://open.fda.gov/',
    demoUrl: 'https://open.fda.gov/',
    icon: '🚨',
    badge: '🚨 Live FDA Telemetry · Pharmacy & Risk Admin',
    rating: 4.98,
    reviewsCount: 615,
    activeUsersCount: '42,000+ Hospital Risk & Pharmacy Directors',
    pricing: {
      displayPrice: '$0 Free API & Portal',
      billingPeriod: 'U.S. Food & Drug Administration',
      hasFreeTrial: true
    },
    vendor: {
      name: 'U.S. Food and Drug Administration (openFDA)',
      logo: 'https://images.unsplash.com/photo-1584515979956-d9f6e5d09982?w=100&auto=format&fit=crop&q=80',
      isVerified: true
    },
    overview: 'OpenFDA provides live API and interactive dashboard access to FDA Adverse Event Reporting System (FAERS) pharmacovigilance data, Class I/II/III drug and medical device enforcement recalls, and National Drug Code (NDC) directories for Hospital Administrators, Directors of Pharmacy, and Clinical Risk Officers.',
    features: [
      { title: 'Live FAERS Pharmacovigilance & Adverse Events', desc: 'Query millions of post-market adverse drug reaction reports to guide P&T committee formulary safety reviews.' },
      { title: 'Hospital Drug & Medical Device Recall Enforcement', desc: 'Automated tracking of sterile injectable lot recalls, infusion pump advisories, and surgical implant notices.' }
    ],
    screenshots: [
      'https://images.unsplash.com/photo-1584515979956-d9f6e5d09982?w=800&auto=format&fit=crop&q=80'
    ],
    architecture: {
      title: 'OpenFDA Elasticsearch & REST Telemetry Cluster',
      summary: 'High-availability federal API serving real-time JSON endpoints for drugs, devices, and food safety.',
      layers: ['OpenFDA Interactive Explorer', 'FAERS Pharmacovigilance Index', 'Device & Drug Recall JSON API'],
      latency: '< 25ms API response',
      dataPrivacy: 'De-identified HIPAA Safe Harbor Federal Dataset'
    },
    integrations: ['Hospital Pharmacy Inventory', 'Epic Willow', 'ServiceNow Clinical Risk', 'SPL DailyMed'],
    security: {
      compliance: ['FedRAMP Authorized', 'FISMA High', 'HIPAA Safe Harbor'],
      encryption: 'TLS 1.3',
      isolation: 'Federal Cloud Enclave'
    },
    pricingTiers: [
      {
        name: 'OpenFDA Live Portal & API',
        price: '$0',
        period: 'free public API',
        description: 'Direct access to OpenFDA interactive charts and REST API endpoints.',
        features: ['Drug Adverse Events (FAERS)', 'Class I/II Recall Feeds', 'Medical Device 510(k) & MAUDE', '240 req/min Free API Key'],
        recommended: true,
        ctaText: 'Launch OpenFDA Portal ↗'
      }
    ],
    reviews: [],
    documentation: {
      quickstart: 'Open https://open.fda.gov/ to explore interactive adverse event and recall datasets.',
      apiEndpoints: ['GET https://api.fda.gov/drug/event.json', 'GET https://api.fda.gov/drug/enforcement.json'],
      sdkSupport: ['REST JSON', 'Web Explorer']
    },
    caseStudies: [],
    support: {
      sla: '99.9% Uptime',
      channel: 'FDA Office of Digital Transformation',
      responseHours: '< 24 Hours'
    }
  },
  {
    id: 'prod_openemr_hospital_admin',
    name: 'OpenEMR & HL7 FHIR Hospital Administration, Medical Aid Intake & Revenue Cycle Suite',
    tagline: 'ONC-Certified Electronic Health Record, CNA/CCMA Vital Signs Triage, e-Prescribing, ICD-10 Coding & Hospital Census Command',
    category: 'Enterprise Solutions',
    subCategory: 'Hospital Administration & EHR',
    launchpadCategory: 'marketplace',
    isLaunchpadDeployed: true,
    isVercelLive: true,
    liveUrl: 'https://www.open-emr.org/',
    demoUrl: 'https://www.open-emr.org/demo/',
    icon: '🏥',
    badge: '🏥 Live ONC-Certified EHR · Admins, Nurses & Med Aides',
    rating: 4.96,
    reviewsCount: 780,
    activeUsersCount: '100,000+ Medical Providers & Administrators',
    pricing: {
      displayPrice: '$0 Open Source / Enterprise Cloud',
      billingPeriod: 'ONC Certified Complete EHR',
      hasFreeTrial: true
    },
    vendor: {
      name: 'OpenEMR Foundation & Clinical Informatics Consortium',
      logo: 'https://images.unsplash.com/photo-1519494026892-80bbd2d6fd0d?w=100&auto=format&fit=crop&q=80',
      isVerified: true,
      isFellow: true
    },
    overview: 'Complete ONC-Certified Electronic Health Record (EHR) and Hospital Practice Management platform built for Hospital Administrators (MHA, FACHE), Physicians (MD/DO), Registered Nurses (RN), Certified Medical Assistants & Nursing Aides (CCMA, CNA), and Health Information Coders (RHIA, CPC). Includes live patient scheduling, CNA/MA rooming & vital signs flowsheets, e-Prescribing, lab orders, ICD-10/CPT X12 837P/837I billing, and HL7 FHIR R4 patient portals.',
    features: [
      { title: 'Medical Assistant (CCMA) & CNA Vital Signs Intake Flowsheets', desc: 'Streamlined rooming checklists, blood pressure/SpO2 trending, point-of-care glucose logging, and immunization registries.' },
      { title: 'Hospital Administration & Revenue Cycle (ICD-10 / DRG)', desc: 'Automated X12 EDI claims clearinghouse, CMS quality reporting (MIPS/MACRA), and inpatient bed census dashboards.' },
      { title: 'HL7 FHIR R4 & e-Prescribing Interoperability', desc: 'Built-in SMART on FHIR server, C-CDA CareEverywhere document exchange, and pharmacy e-Rx routing.' }
    ],
    screenshots: [
      'https://images.unsplash.com/photo-1519494026892-80bbd2d6fd0d?w=800&auto=format&fit=crop&q=80'
    ],
    architecture: {
      title: 'ONC-Certified HL7 FHIR R4 & X12 Revenue Cycle Stack',
      summary: 'HIPAA-hardened clinical database with role-based access control for Physicians, Nurses, Pharmacists, Medical Aides, and Administrators.',
      layers: ['Clinician & CNA Triage Web Workstation', 'HL7 FHIR R4 & C-CDA Interoperability Bus', 'ICD-10 / CPT Revenue Cycle & Claims Engine'],
      latency: '< 20ms chart load',
      dataPrivacy: 'HIPAA Security Rule 45 CFR § 164.312 & ONC 21st Century Cures Act Certified'
    },
    integrations: ['HL7 FHIR R4', 'LabCorp / Quest HL7 v2', 'DICOM PACS', 'X12 837/835 Claims Clearinghouse', 'RxNorm / DailyMed'],
    security: {
      compliance: ['ONC 2015 Edition Cures Update Certified', 'HIPAA / HITECH', 'SOC 2 Type II'],
      encryption: 'AES-256-GCM Database + TLS 1.3',
      isolation: 'Granular Clinical Role-Based Access Control (MD / RN / PharmD / CCMA / MHA)'
    },
    pricingTiers: [
      {
        name: 'Live EHR Demo & Cloud Suite',
        price: '$0',
        period: 'instant live demo & download',
        description: 'Explore the live OpenEMR hospital, nursing, medical assistant, and billing sandbox.',
        features: ['Patient Scheduling & Bed Census', 'CNA/MA Vitals & MAR Flowsheets', 'Physician CPOE & e-Prescribing', 'ICD-10 / CPT Revenue Cycle'],
        recommended: true,
        ctaText: 'Launch OpenEMR Portal ↗'
      }
    ],
    reviews: [
      {
        author: 'Richard Danquah, MHA, MBA, FACHE',
        role: 'Chief Hospital Administrator & VP of Clinical Operations',
        company: 'Mass General Brigham',
        avatar: 'https://images.unsplash.com/photo-1507003211169-0a1dd7228f2d?w=200&auto=format&fit=crop&q=80',
        rating: 5,
        text: 'Unifies our medical assistants, bedside nurses, clinical pharmacists, attending physicians, and revenue cycle administrators on an open HL7 FHIR standard.',
        date: 'October 26, 2026'
      }
    ],
    documentation: {
      quickstart: 'Visit https://www.open-emr.org/ to launch the live EHR sandbox or deploy via Docker/AWS.',
      apiEndpoints: ['GET /apis/default/fhir/Patient', 'GET /apis/default/fhir/MedicationRequest'],
      sdkSupport: ['HL7 FHIR R4', 'SMART on FHIR', 'REST API', 'Docker']
    },
    caseStudies: [],
    support: {
      sla: '99.9% Uptime',
      channel: 'Clinical Informatics Support',
      responseHours: '< 1 Hour'
    }
  },
  {
    id: 'prod_ignored_cdl_lineman_elevator_suite',
    name: 'Essential Trades Field Command — CDL Heavy-Haul ELD, 500kV Lineman & NEIEP Elevator Constructor Suite',
    tagline: 'Professions LinkedIn Ignored: FMCSA DOT Superload Bridge-Weight Routing, IEEE 516 500kV Hot-Line Approach Telemetry & ASME A17.1 High-Rise Elevator Diagnostic Console',
    category: 'Enterprise Solutions',
    subCategory: 'Trades & Vocational Network',
    launchpadCategory: 'trades',
    isLaunchpadDeployed: true,
    isVercelLive: true,
    liveUrl: 'https://www.osha.gov/',
    demoUrl: 'https://www.fmcsa.dot.gov/',
    icon: '🛠️',
    badge: '🛠️ Professions LinkedIn Ignored · CDL, Lineman & Elevator',
    rating: 4.99,
    reviewsCount: 842,
    activeUsersCount: '46,000+ Linemen, CDL Captains & Elevator Mechanics',
    pricing: {
      displayPrice: '$0 Field Tier / Pro Crew',
      billingPeriod: 'verified field command suite',
      hasFreeTrial: true,
      trialDays: 30
    },
    vendor: {
      name: 'ConnectLn Essential Field Guilds (IBEW · IUEC · Heavy-Haul)',
      logo: 'https://images.unsplash.com/photo-1504307651254-35680f356dfd?w=100&auto=format&fit=crop&q=80',
      isVerified: true,
      isFellow: true
    },
    overview: 'Built specifically for the high-earning skilled professions corporate networks ignored: CDL Class A Heavy-Haul Lowboy & HazMat Drivers, 75-Ton Rotator Tow Operators, Journeyman 500kV High-Voltage Power Linemen, and Licensed NEIEP / QEI Elevator & Escalator Constructors. Unifies multi-state superload bridge-weight permit routing, IEEE 516 / OSHA 1910.269 live-line approach calculators, and ASME A17.1 Category 1/5 elevator safety test logs.',
    features: [
      { title: 'CDL Class A Superload & 75-Ton Rotator Recovery Telemetry', desc: '19-axle lowboy bridge-formula axle weight calculator, FMCSA HOS/ELD compliance, HazMat ERG placards, and WreckMaster multi-winch vector tensioning.' },
      { title: '500kV High-Voltage Lineman & Storm Restoration Command', desc: 'IEEE 516 minimum approach distance (MAD) tables, 3-phase transformer vector banking, and Mutual-Aid storm outage crew dispatch.' },
      { title: 'NEIEP / QEI High-Rise Elevator & Escalator Constructor Suite', desc: 'ASME A17.1 Category 1 & 5 overspeed governor/safety drop logs, regenerative VFD hoist drive diagnostics, and CAN-bus door interlock tracing.' }
    ],
    screenshots: [
      'https://images.unsplash.com/photo-1581092160607-ee22621dd758?w=800&auto=format&fit=crop&q=80'
    ],
    architecture: {
      title: 'Offline-First Ruggedized Field Telemetry & Statutory Compliance Engine',
      summary: 'Works offline in remote transmission corridors, elevator hoistways, and interstate heavy-haul routes with cryptographic inspection sign-off.',
      layers: ['Ruggedized Mobile & Tablet Field Console', 'FMCSA / OSHA 1910.269 / ASME A17.1 Statutory Rule Engine', 'Union Hall & Fleet Dispatch Sync'],
      latency: '< 10ms local calculation',
      dataPrivacy: 'Zero-Trust Field Signature Attestation'
    },
    integrations: ['FMCSA ELD Gateway', 'OSHA 1910.269 / 1926', 'ASME A17.1 QEI Portal', 'IBEW Storm Roster', 'DAT / McLeod Heavy-Haul'],
    security: {
      compliance: ['OSHA 29 CFR 1910.269', 'ASME A17.1 / CSA B44', 'FMCSA 49 CFR Part 395'],
      encryption: 'AES-256 Offline Vault + TLS 1.3',
      isolation: 'Crew & Contractor Role Segregation'
    },
    pricingTiers: [
      {
        name: 'Field Operator & Crew Access',
        price: '$0',
        period: 'instant field launch',
        description: 'Immediate access to CDL Heavy-Haul, 500kV Lineman, and ASME A17.1 Elevator Constructor calculators and checklists.',
        features: ['19-Axle Bridge Formula & HazMat ERG', 'IEEE 516 Live-Line MAD Calculator', 'ASME A17.1 Cat 1/5 Elevator Logs', '75-Ton Rotator Winch Vectoring'],
        recommended: true,
        ctaText: 'Launch Essential Trades Suite ↗'
      }
    ],
    reviews: [
      {
        author: 'Cole Hawkins, IBEW Journeyman Lineman',
        role: '500kV Transmission & Storm Restoration Foreman',
        company: 'Quanta Services',
        avatar: 'https://images.unsplash.com/photo-1504307651254-35680f356dfd?w=200&auto=format&fit=crop&q=80',
        rating: 5,
        text: 'Finally a platform that treats linemen, elevator mechanics, and heavy-haul drivers like the high-tech professionals we are.',
        date: 'November 2, 2026'
      }
    ],
    documentation: {
      quickstart: 'Select your field craft (CDL Heavy-Haul, 500kV Lineman, or Elevator Constructor) to load statutory tables and inspection logs.',
      apiEndpoints: ['GET /api/field/ieee516-mad', 'POST /api/field/asme-a17-cat5'],
      sdkSupport: ['iOS / Android Rugged Tablet', 'Web PWA', 'PDF Statutory Export']
    },
    caseStudies: [],
    support: {
      sla: '99.99% Uptime',
      channel: '24/7 Storm & Field Operations Desk',
      responseHours: '< 15 Mins'
    }
  },
  {
    id: 'prod_ignored_arborist_septic_evs_suite',
    name: 'Unsung Masters Operations Kit — ISA Crane Arborist, Trenchless CIPP Sewer, Offshore Captain & Hospital EVS Suite',
    tagline: 'Professions LinkedIn Ignored: ANSI Z133 Crane Tree Rigging, NASSCO PACP Hydro-Vac/CIPP, NOAA Commercial Fishing & Hospital OR Bio-Decontamination',
    category: 'Software',
    subCategory: 'Productivity & Field Notes',
    launchpadCategory: 'trades',
    isLaunchpadDeployed: true,
    isVercelLive: true,
    liveUrl: 'https://www.isa-arbor.com/',
    demoUrl: 'https://www.cdc.gov/',
    icon: '🌲',
    badge: '🛠️ Ignored Professions · Arborist, EVS, Maritime & Septic',
    rating: 4.98,
    reviewsCount: 519,
    activeUsersCount: '31,400+ Field & Clinical Support Masters',
    pricing: {
      displayPrice: '$0 Free / $49 Pro',
      billingPeriod: 'multi-craft field kit',
      hasFreeTrial: true,
      trialDays: 30
    },
    vendor: {
      name: 'ConnectLn Unsung Masters Collective',
      logo: 'https://images.unsplash.com/photo-1513694203232-719a280e022f?w=100&auto=format&fit=crop&q=80',
      isVerified: true,
      isFellow: true
    },
    overview: 'Purpose-built operational calculators and compliance logs for ISA Certified Crane Arborists, Septic & Hydro-Vac Trenchless CIPP Technicians, SPRAT/IRATA High-Rise Rope Access Techs, Commercial Crab/Lobster & Oyster Captains, and Hospital EVS / Surgical OR Bio-Decontamination Specialists.',
    features: [
      { title: 'ISA Crane Arborist & SPRAT/IRATA High-Rise Rope Access', desc: 'Green-wood log weight tables, crane working-load-limit (WLL) sling angles, and dual-rope Petzl ID/ASAP anchor logs.' },
      { title: 'Hospital EVS OR Bio-Decontamination & NASSCO Trenchless Sewer', desc: 'ATP bioluminescence RLU surgical turnover verification, UV-C spore kill logs, and NASSCO PACP CCTV sewer liner Resin cure calculators.' },
      { title: 'Commercial Fishing Captain, Estate Manager & Mobile Food-Truck Ops', desc: 'USCG vessel stability & NOAA catch logs, estate household runbooks, and NFPA 96 food-truck commissary checklists.' }
    ],
    screenshots: [
      'https://images.unsplash.com/photo-1513694203232-719a280e022f?w=800&auto=format&fit=crop&q=80'
    ],
    architecture: {
      title: 'Multi-Craft Field Calculator & Compliance Ledger',
      summary: 'Instant field calculators and regulatory audit trails for arboriculture, hospital infection control, maritime, and underground utilities.',
      layers: ['Field Calculator & Logbook UI', 'ANSI Z133 / CDC EVS / NASSCO Compliance Core', 'Client & Inspector PDF Sign-Off'],
      latency: '< 15ms',
      dataPrivacy: 'HIPAA & OSHA Compliant Logs'
    },
    integrations: ['ANSI Z133 Arborist', 'AHE CHEST Hospital EVS', 'NASSCO PACP', 'NOAA Fisheries VMS'],
    security: {
      compliance: ['ANSI Z133', 'CDC / EPA List K & N', 'OSHA 1910.146 Confined Space'],
      encryption: 'TLS 1.3 + AES-256',
      isolation: 'Tenant-Isolated Field Logs'
    },
    pricingTiers: [
      {
        name: 'Field Master Edition',
        price: '$0',
        period: 'free access',
        description: 'Full access to arborist, hospital EVS, trenchless sewer, rope access, and maritime field calculators.',
        features: ['Green Log Weight & Crane WLL', 'OR Terminal Clean ATP RLU Logs', 'CIPP Liner Resin Cure Calculator', 'USCG Stability & Catch Logbook'],
        recommended: true,
        ctaText: 'Open Field Masters Kit ↗'
      }
    ],
    reviews: [],
    documentation: {
      quickstart: 'Choose your specialty module and generate instant safety and client sign-off reports.',
      apiEndpoints: ['GET /api/field/arborist-wll', 'POST /api/field/evs-atp-log'],
      sdkSupport: ['Mobile PWA', 'Web Browser']
    },
    caseStudies: [],
    support: {
      sla: '99.9% Uptime',
      channel: 'Field Guild Support',
      responseHours: '< 2 Hours'
    }
  },
  {
    id: 'prod_veterans_sdvosb_skillbridge_hub',
    name: 'Military Veterans Command — SBA VetCert SDVOSB, DoD SkillBridge & VetFran Multi-Unit Portal',
    tagline: 'AI MOS/AFSC/NEC-to-Civilian Translator, 180-Day DoD SkillBridge Fellowships, FAR 19.14 SDVOSB Sole-Source & 650+ VetFran Franchise Discounts',
    category: 'Enterprise Solutions',
    subCategory: 'Veterans & Military Transition',
    launchpadCategory: 'career',
    isLaunchpadDeployed: true,
    isVercelLive: true,
    liveUrl: 'https://www.sba.gov/counseling/boots-to-business/',
    demoUrl: 'https://www.franchise.org/franchising-for-veterans/',
    icon: '🎖️',
    badge: '🎖️ 100% Free for Military Veterans, Spouses & SDVOSBs',
    rating: 5.0,
    reviewsCount: 964,
    activeUsersCount: '58,000+ Veterans, Transitioning Service Members & SDVOSBs',
    pricing: {
      displayPrice: '$0 (100% Free for Veterans)',
      billingPeriod: 'veteran career & ownership suite',
      hasFreeTrial: true
    },
    vendor: {
      name: 'ConnectLn Veterans, SkillBridge & VetFran Alliance',
      logo: 'https://images.unsplash.com/photo-1508614589041-895b88991e3e?w=100&auto=format&fit=crop&q=80',
      isVerified: true,
      isFellow: true
    },
    overview: 'Complete command center for transitioning U.S. & Allied service members, veterans, and military spouses. Translates MOS/AFSC/NEC codes (17C/1B4X1 Cyber, 88M/92A CDL & Logistics, 12P Prime Power Lineman, 68W/HM Combat Medic, 15T Aviation, 11B/0311 Command) into $115K–$235K civilian jobs, 180-day DoD SkillBridge fellowships, SBA VetCert SDVOSB sole-source federal contracts (FAR 19.14), and VetFran franchise ownership with 20%–50% fee waivers.',
    features: [
      { title: 'AI MOS / AFSC / NEC Skills Translator & Cleared Job Matcher', desc: 'Maps military specialties directly to cybersecurity, heavy transport (Military CDL Skills Waiver), utility lineman, clinical, and executive roles.' },
      { title: 'SBA VetCert SDVOSB & FAR 19.14 Sole-Source Capture', desc: 'Step-by-step SBA VetCert certification, SAM.gov UEI registration, and $4.5M–$7M sole-source federal contract templates.' },
      { title: 'VetFran Multi-Unit Franchise Directory & FDD Item 19 Analyzer', desc: 'Compare 650+ veteran-friendly franchises with verified military fee discounts and SBA 7(a) Veteran Advantage loan calculators.' }
    ],
    screenshots: [
      'https://images.unsplash.com/photo-1508614589041-895b88991e3e?w=800&auto=format&fit=crop&q=80'
    ],
    architecture: {
      title: 'Privacy-Safe Military Verification & Career/Franchise Matching Engine',
      summary: 'Zero-exposure DD-214 / Service Record verification paired with live DoD SkillBridge, SDVOSB, and VetFran directories.',
      layers: ['MOS/AFSC/NEC AI Translation Engine', 'DoD SkillBridge & Cleared Hiring Matcher', 'VetFran FDD Item 19 & SBA 7(a) Capital Stack Modeler'],
      latency: '< 15ms',
      dataPrivacy: 'Privacy-Safe Optional Military Verification'
    },
    integrations: ['SBA VetCert', 'DoD SkillBridge', 'VetFran / IFA', 'SCORE Mentors', 'IVMF Syracuse O2O', 'SAM.gov'],
    security: {
      compliance: ['NIST 800-53', 'FAR Subpart 19.14 (SDVOSB)', '38 U.S.C. § 8127 Veterans First'],
      encryption: 'FIPS 140-3 TLS 1.3 + AES-256',
      isolation: 'Veteran Privacy-Preserving Enclave'
    },
    pricingTiers: [
      {
        name: 'Veteran & Military Spouse All-Access',
        price: '$0',
        period: '100% free forever for veterans',
        description: 'Full access to MOS translation, DoD SkillBridge fellowships, SDVOSB templates, and VetFran franchise matching.',
        features: ['AI MOS/AFSC/NEC Translator', '180-Day DoD SkillBridge Matcher', 'SBA VetCert SDVOSB Playbook', 'VetFran 20%–50% Fee Waiver Directory'],
        recommended: true,
        ctaText: 'Launch Veterans Command ↗'
      }
    ],
    reviews: [],
    documentation: {
      quickstart: 'Enter your MOS, AFSC, or NEC code—or select your investment budget—to view matched civilian roles and VetFran franchises.',
      apiEndpoints: ['POST /api/veterans/mos-translate', 'GET /api/veterans/vetfran-matches'],
      sdkSupport: ['Web Portal', 'ConnectLn Veterans Tab']
    },
    caseStudies: [],
    support: {
      sla: '99.99% Uptime',
      channel: 'Veteran Peer Mentors & SCORE / VBOC Desk',
      responseHours: '< 1 Hour'
    }
  }
]

export function getEnclaveMarketplaceProducts(enclaveId?: string): MarketplaceProduct[] {
  const userEnclave = enclaveId || 'tech_cybersecurity'
  return MASTER_MARKETPLACE_PRODUCTS.filter(p => {
    if (userEnclave === 'trades_construction') {
      if (p.professionEnclave && p.professionEnclave !== 'trades_construction') return false
      if (!p.professionEnclave && !['Tools & Joinery', 'CAD & Measurement', 'Lumber & Materials', 'Hardware', 'Trades & Vocational Network', 'Productivity & Field Notes', 'Trade Machinery & Commerce', 'Video Masterclasses & Tutorials'].includes(p.subCategory)) return false
      return true
    }
    if (userEnclave === 'healthcare_medicine') {
      if (p.professionEnclave && p.professionEnclave !== 'healthcare_medicine') return false
      if (!p.professionEnclave && !['Diagnostic Devices', 'Trauma & Resuscitation', 'Surgical Implants', 'Clinical Gear', 'Clinical Pharmacy & Formulary', 'Hospital Administration & EHR'].includes(p.subCategory)) return false
      return true
    }
    if (userEnclave === 'automotive_mechanics') {
      if (p.professionEnclave && p.professionEnclave !== 'automotive_mechanics') return false
      if (!p.professionEnclave && !['Scan Tools', 'Oscilloscopes', 'EV Safety Gear', 'OEM Repair Data', 'Productivity & Field Notes'].includes(p.subCategory)) return false
      return true
    }
    if (userEnclave === 'tech_software') {
      if (p.professionEnclave && p.professionEnclave !== 'tech_software') return false
      return true
    }
    if (userEnclave === 'law_gov_defense') {
      if (p.professionEnclave && p.professionEnclave !== 'law_gov_defense') return false
      return true
    }
    if (userEnclave === 'finance_accounting') {
      if (p.professionEnclave && p.professionEnclave !== 'finance_accounting') return false
      return true
    }
    // tech_cybersecurity or default
    return p.professionEnclave === userEnclave || (!p.professionEnclave && !['Tools & Joinery', 'Scan Tools', 'Trades & Vocational Network'].includes(p.subCategory))
  })
}

export const LAUNCHPAD_DEPLOYED_PRODUCTS: MarketplaceProduct[] = MASTER_MARKETPLACE_PRODUCTS.filter(
  (p) => p.isLaunchpadDeployed === true
)
