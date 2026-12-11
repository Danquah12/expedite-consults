export type ConnectLnPlanId =
  | "connectln_pro"
  | "noctis_frontiers_specialist"
  | "verified_business_studio"
  | "promoted_job_post"
  | "enclave_video_sponsorship"

export interface ConnectLnCommercialPlan {
  id: ConnectLnPlanId
  name: string
  tagline: string
  category: "member" | "specialist" | "business"
  billingMode: "subscription" | "payment"
  monthlyUsd: number
  annualUsd?: number
  oneTimeLabel?: string
  badge?: string
  highlighted?: boolean
  envPriceMonthlyKey: string
  envPriceAnnualKey?: string
  features: string[]
  ctaLabel: string
}

export const CONNECTLN_COMMERCIAL_PLANS: ConnectLnCommercialPlan[] = [
  {
    id: "connectln_pro",
    name: "ConnectLn Pro",
    tagline: "For verified professionals across all 240 trades, healthcare, engineering, and corporate enclaves.",
    category: "member",
    billingMode: "subscription",
    monthlyUsd: 19,
    annualUsd: 180,
    badge: "Most Popular",
    highlighted: true,
    envPriceMonthlyKey: "STRIPE_PRICE_CONNECTLN_PRO_MONTHLY",
    envPriceAnnualKey: "STRIPE_PRICE_CONNECTLN_PRO_ANNUAL",
    features: [
      "46-language live Noctis video & chat voice translation",
      "Unlimited PDF Studio editing & legally tracked E-Sign",
      "Ask Noctis AI Career, Resume, Pay-Guide & Trade Assistant",
      "Verified Professional Badge & profile visitor analytics",
      "Clean, ad-free Home & Media video feed",
    ],
    ctaLabel: "Upgrade to ConnectLn Pro",
  },
  {
    id: "noctis_frontiers_specialist",
    name: "Noctis Frontiers Specialist",
    tagline: "Full unlimited access to all 68 deterministic Frontier Studios & 18 Sovereign Capability Engines.",
    category: "specialist",
    billingMode: "subscription",
    monthlyUsd: 79,
    annualUsd: 790,
    badge: "68 Studios · 91 HD Videos",
    envPriceMonthlyKey: "STRIPE_PRICE_NOCTIS_SPECIALIST_MONTHLY",
    envPriceAnnualKey: "STRIPE_PRICE_NOCTIS_SPECIALIST_ANNUAL",
    features: [
      "Everything in ConnectLn Pro included",
      "All 20 Hard Engineering Physics Solvers (NEC-001 – NEC-020)",
      "All 34 Clinical/ICU/Pharma/FHIR & Health-500 decision modules",
      "Quant Risk (VaR/Greeks), FDA 510(k) eSTAR, HIPAA & PLC/SCADA studios",
      "Unlimited 1-click narrated HD .webm video briefing exports",
    ],
    ctaLabel: "Unlock Noctis Frontiers",
  },
  {
    id: "verified_business_studio",
    name: "Verified Business & Recruiter",
    tagline: "Turn your company page, recruiting pipeline, and technical videos into measurable B2B revenue.",
    category: "business",
    billingMode: "subscription",
    monthlyUsd: 149,
    annualUsd: 1490,
    badge: "B2B & Hiring",
    envPriceMonthlyKey: "STRIPE_PRICE_BUSINESS_STUDIO_MONTHLY",
    envPriceAnnualKey: "STRIPE_PRICE_BUSINESS_STUDIO_ANNUAL",
    features: [
      "Verified Company Storefront & Vendor/Subcontractor badge",
      "1-click Recruiter search across licensed & cleared enclaves",
      "Direct ConnectLn HD Voice & Video candidate interviews",
      "ConnectLn Studio B2B video-to-pipeline revenue attribution",
      "2 Promoted Job listings included every month",
    ],
    ctaLabel: "Start Business Plan",
  },
  {
    id: "promoted_job_post",
    name: "Promoted Job Listing",
    tagline: "Pin your open role at the top of matching profession enclave feeds for 30 full days.",
    category: "business",
    billingMode: "payment",
    monthlyUsd: 149,
    oneTimeLabel: "one-time · 30 days",
    badge: "Pay-Per-Post",
    envPriceMonthlyKey: "STRIPE_PRICE_PROMOTED_JOB_POST",
    features: [
      "30-day featured placement in exact matching profession enclave",
      "Direct candidate applications routed to Mail & Chat",
      "1-click live ConnectLn voice/video screening calls",
      "Instant email & SMS applicant alerts",
    ],
    ctaLabel: "Post Promoted Job",
  },
  {
    id: "enclave_video_sponsorship",
    name: "Enclave Video Sponsorship",
    tagline: "Run your brand's commercial end-roll and sidebar card exclusively inside target profession enclaves.",
    category: "business",
    billingMode: "subscription",
    monthlyUsd: 299,
    annualUsd: 2990,
    badge: "High-Intent Ads",
    envPriceMonthlyKey: "STRIPE_PRICE_ENCLAVE_SPONSOR_MONTHLY",
    envPriceAnnualKey: "STRIPE_PRICE_ENCLAVE_SPONSOR_ANNUAL",
    features: [
      "Guaranteed end-roll video commercial placement on matching enclave videos",
      "Promoted sidebar & feed card with direct conversion link",
      "Zero wasted spend — target exact trades, clinicians, cyber, or execs",
      "Monthly impression, click-through & attribution summary",
    ],
    ctaLabel: "Book Enclave Sponsorship",
  },
]

export function getCommercialPlanById(id: string): ConnectLnCommercialPlan | undefined {
  return CONNECTLN_COMMERCIAL_PLANS.find((p) => p.id === id)
}
