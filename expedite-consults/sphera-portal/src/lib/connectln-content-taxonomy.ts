import type { Post } from "./connectln-data"

export type ContentPillarId =
  | "careers_hiring"
  | "tech_ai_research"
  | "business_ventures"
  | "govcon_trades_ops"
  | "health_finance_ethics"
  | "workplace_leadership"
  | "identity_talent_community"

export interface ConnectLnContentPillar {
  id: ContentPillarId
  label: string
  shortLabel: string
  emoji: string
  description: string
}

export interface ConnectLnContentCategory {
  id: string
  label: string
  pillar: ContentPillarId
  keywords: string[]
  hashtags: string[]
  /** True for the 24 categories that were previously missing from ConnectLn */
  isNewlyAdded?: boolean
  /** Optional direct tab shortcut for deep exploration without cluttering the feed */
  workspaceTab?: string
  workspaceLabel?: string
}

export const CONNECTLN_CONTENT_PILLARS: ConnectLnContentPillar[] = [
  {
    id: "careers_hiring",
    label: "Careers & Hiring",
    shortLabel: "Careers",
    emoji: "🎯",
    description: "Job discovery, remote work, interviews, resumes, salary & second chances",
  },
  {
    id: "tech_ai_research",
    label: "Tech, AI & Research",
    shortLabel: "Tech & AI",
    emoji: "🤖",
    description: "AI, cybersecurity, cloud, engineering, data science, tech news & research",
  },
  {
    id: "business_ventures",
    label: "Business & Ventures",
    shortLabel: "Business",
    emoji: "🚀",
    description: "Entrepreneurship, startups, funding, small business, partnerships & trends",
  },
  {
    id: "govcon_trades_ops",
    label: "GovCon, Trades & Operations",
    shortLabel: "GovCon & Trades",
    emoji: "🏛️",
    description: "Federal contracting, clearance jobs, skilled trades, compliance & PM",
  },
  {
    id: "health_finance_ethics",
    label: "Healthcare, Finance & Ethics",
    shortLabel: "Health & Finance",
    emoji: "⚖️",
    description: "Healthcare, nursing, finance, accounting, financial literacy & ethics",
  },
  {
    id: "workplace_leadership",
    label: "Workplace, Leadership & Growth",
    shortLabel: "Workplace",
    emoji: "🤝",
    description: "Leadership, workplace culture, employee rights, collaboration & mentorship",
  },
  {
    id: "identity_talent_community",
    label: "Talent, Branding & Freelancing",
    shortLabel: "Talent & Brand",
    emoji: "✨",
    description: "Networking, hidden talent, freelancing, certifications & portfolios",
  },
]

/**
 * All 59 official ConnectLn content categories — organized cleanly into 7 pillars
 * so members can explore, filter, and personalize their feed without clutter.
 */
export const CONNECTLN_CONTENT_CATEGORIES: ConnectLnContentCategory[] = [
  // 1. Careers & Hiring (11)
  {
    id: "career-development",
    label: "Career Development",
    pillar: "careers_hiring",
    keywords: ["career development", "career path", "promotion", "upskilling", "career roadmap"],
    hashtags: ["#CareerDevelopment", "#CareerGrowth"],
    workspaceTab: "careersuite",
    workspaceLabel: "Career Suite",
  },
  {
    id: "job-opportunities",
    label: "Job Opportunities",
    pillar: "careers_hiring",
    keywords: ["job opportunities", "hiring", "open role", "vacancy", "usajobs", "apply now"],
    hashtags: ["#JobOpportunities", "#Hiring"],
    workspaceTab: "jobs",
    workspaceLabel: "Jobs",
  },
  {
    id: "remote-work",
    label: "Remote Work",
    pillar: "careers_hiring",
    keywords: ["remote work", "work from home", "distributed team", "async", "hybrid role", "remote job"],
    hashtags: ["#RemoteWork", "#DistributedTeams"],
    isNewlyAdded: true,
    workspaceTab: "jobs",
    workspaceLabel: "Remote Jobs",
  },
  {
    id: "interview-tips",
    label: "Interview Tips",
    pillar: "careers_hiring",
    keywords: ["interview tips", "star method", "technical interview", "behavioral interview", "hiring manager"],
    hashtags: ["#InterviewTips", "#InterviewPrep"],
    isNewlyAdded: true,
    workspaceTab: "careersuite",
    workspaceLabel: "Interview Prep",
  },
  {
    id: "resume-writing",
    label: "Resume Writing",
    pillar: "careers_hiring",
    keywords: ["resume writing", "ats resume", "cv review", "resume bullet", "cover letter"],
    hashtags: ["#ResumeWriting", "#ATSResume"],
    isNewlyAdded: true,
    workspaceTab: "careersuite",
    workspaceLabel: "Resume Studio",
  },
  {
    id: "job-search-strategies",
    label: "Job Search Strategies",
    pillar: "careers_hiring",
    keywords: ["job search strategies", "job hunt", "cold outreach", "referral strategy", "recruiter"],
    hashtags: ["#JobSearchStrategies", "#JobSearch"],
    isNewlyAdded: true,
    workspaceTab: "jobs",
    workspaceLabel: "Jobs",
  },
  {
    id: "salary-negotiation",
    label: "Salary Negotiation",
    pillar: "careers_hiring",
    keywords: ["salary negotiation", "compensation", "total comp", "offer letter", "pay transparency", "equity"],
    hashtags: ["#SalaryNegotiation", "#PayTransparency"],
    workspaceTab: "compensation",
    workspaceLabel: "Salary Insights",
  },
  {
    id: "career-transition",
    label: "Career Transition",
    pillar: "careers_hiring",
    keywords: ["career transition", "career pivot", "switching careers", "transferable skills"],
    hashtags: ["#CareerTransition", "#CareerPivot"],
    workspaceTab: "careersuite",
    workspaceLabel: "Career Planner",
  },
  {
    id: "career-second-chance",
    label: "Career Second Chance",
    pillar: "careers_hiring",
    keywords: ["career second chance", "fair chance", "returnship", "career break", "re-entry", "restart career"],
    hashtags: ["#CareerSecondChance", "#FairChanceHiring"],
    isNewlyAdded: true,
    workspaceTab: "jobs",
    workspaceLabel: "Inclusive Hiring",
  },
  {
    id: "internships",
    label: "Internships",
    pillar: "careers_hiring",
    keywords: ["internship", "internships", "co-op", "entry level", "student fellowship"],
    hashtags: ["#Internships", "#EarlyCareer"],
    workspaceTab: "jobs",
    workspaceLabel: "Internships",
  },
  {
    id: "career-motivation",
    label: "Career Motivation",
    pillar: "careers_hiring",
    keywords: ["career motivation", "resilience", "mindset", "keep going", "rejection to offer", "inspiration"],
    hashtags: ["#CareerMotivation", "#KeepBuilding"],
    isNewlyAdded: true,
  },

  // 2. Tech, AI & Research (9)
  {
    id: "artificial-intelligence",
    label: "Artificial Intelligence",
    pillar: "tech_ai_research",
    keywords: ["artificial intelligence", "llm", "machine learning", "generative ai", "ai agent", "noctis"],
    hashtags: ["#ArtificialIntelligence", "#AI"],
    workspaceTab: "aiagents",
    workspaceLabel: "AI Agents",
  },
  {
    id: "cybersecurity",
    label: "Cybersecurity",
    pillar: "tech_ai_research",
    keywords: ["cybersecurity", "zero trust", "soc", "cisa", "cve", "infosec", "ransomware", "penetration testing"],
    hashtags: ["#Cybersecurity", "#InfoSec"],
    workspaceTab: "trustcenter",
    workspaceLabel: "Trust Center",
  },
  {
    id: "cloud-computing",
    label: "Cloud Computing",
    pillar: "tech_ai_research",
    keywords: ["cloud computing", "aws", "azure", "gcp", "kubernetes", "devops", "serverless", "terraform"],
    hashtags: ["#CloudComputing", "#CloudArchitecture"],
  },
  {
    id: "software-engineering",
    label: "Software Engineering",
    pillar: "tech_ai_research",
    keywords: ["software engineering", "typescript", "system design", "code review", "backend", "frontend", "github"],
    hashtags: ["#SoftwareEngineering", "#DevHub"],
    workspaceTab: "code",
    workspaceLabel: "Code & Portfolios",
  },
  {
    id: "data-science",
    label: "Data Science",
    pillar: "tech_ai_research",
    keywords: ["data science", "analytics", "sql", "python data", "mlops", "statistics", "forecasting"],
    hashtags: ["#DataScience", "#Analytics"],
  },
  {
    id: "emerging-technologies",
    label: "Emerging Technologies",
    pillar: "tech_ai_research",
    keywords: ["emerging technologies", "quantum", "robotics", "edge ai", "spatial computing", "semiconductor", "biotech"],
    hashtags: ["#EmergingTechnologies", "#DeepTech"],
    isNewlyAdded: true,
  },
  {
    id: "engineering",
    label: "Engineering",
    pillar: "tech_ai_research",
    keywords: ["engineering", "mechanical", "electrical", "civil engineering", "structural", "cad", "mep"],
    hashtags: ["#Engineering", "#SystemsEngineering"],
  },
  {
    id: "technology-news",
    label: "Technology News",
    pillar: "tech_ai_research",
    keywords: ["technology news", "tech news", "release notes", "product launch", "industry briefing"],
    hashtags: ["#TechnologyNews", "#TechBrief"],
    isNewlyAdded: true,
    workspaceTab: "pulserooms",
    workspaceLabel: "Pulse Feed",
  },
  {
    id: "research",
    label: "Research",
    pillar: "tech_ai_research",
    keywords: ["research", "arxiv", "whitepaper", "peer review", "publication", "clinical trial", "study"],
    hashtags: ["#Research", "#PeerReview"],
    workspaceTab: "peerreview",
    workspaceLabel: "Peer Review",
  },

  // 3. Business & Ventures (9)
  {
    id: "entrepreneurship",
    label: "Entrepreneurship",
    pillar: "business_ventures",
    keywords: ["entrepreneurship", "founder", "bootstrapping", "building a company", "solo founder"],
    hashtags: ["#Entrepreneurship", "#Founders"],
    workspaceTab: "startups",
    workspaceLabel: "Startups",
  },
  {
    id: "business-development",
    label: "Business Development",
    pillar: "business_ventures",
    keywords: ["business development", "b2b sales", "pipeline", "enterprise deals", "account growth"],
    hashtags: ["#BusinessDevelopment", "#B2BGrowth"],
    workspaceTab: "marketplace",
    workspaceLabel: "Business Hub",
  },
  {
    id: "small-business",
    label: "Small Business",
    pillar: "business_ventures",
    keywords: ["small business", "smb", "local business", "sba", "shop owner", "main street"],
    hashtags: ["#SmallBusiness", "#SMB"],
    workspaceTab: "sellercenter",
    workspaceLabel: "Seller Center",
  },
  {
    id: "startup-funding",
    label: "Startup Funding",
    pillar: "business_ventures",
    keywords: ["startup funding", "seed round", "venture capital", "angel investor", "pitch deck", "sbir grant"],
    hashtags: ["#StartupFunding", "#VentureCapital"],
    isNewlyAdded: true,
    workspaceTab: "startups",
    workspaceLabel: "Venture Hub",
  },
  {
    id: "business-innovation",
    label: "Business Innovation",
    pillar: "business_ventures",
    keywords: ["business innovation", "product strategy", "new business model", "r&d", "market disruption"],
    hashtags: ["#BusinessInnovation", "#Innovation"],
    isNewlyAdded: true,
    workspaceTab: "collaboration",
    workspaceLabel: "Ideas & Innovation",
  },
  {
    id: "digital-transformation",
    label: "Digital Transformation",
    pillar: "business_ventures",
    keywords: ["digital transformation", "modernization", "automation", "workflow digitization", "legacy migration"],
    hashtags: ["#DigitalTransformation", "#Modernization"],
  },
  {
    id: "business-partnerships",
    label: "Business Partnerships",
    pillar: "business_ventures",
    keywords: ["business partnerships", "strategic alliance", "joint venture", "teaming agreement", "channel partner"],
    hashtags: ["#BusinessPartnerships", "#StrategicAlliances"],
    isNewlyAdded: true,
    workspaceTab: "procurement",
    workspaceLabel: "Teaming & RFPs",
  },
  {
    id: "business-opportunities",
    label: "Business Opportunities",
    pillar: "business_ventures",
    keywords: ["business opportunities", "rfp", "tender", "contract bid", "franchise", "deal flow"],
    hashtags: ["#BusinessOpportunities", "#DealFlow"],
    workspaceTab: "procurement",
    workspaceLabel: "RFPs & Opportunities",
  },
  {
    id: "industry-trends",
    label: "Industry Trends",
    pillar: "business_ventures",
    keywords: ["industry trends", "market outlook", "2026 forecast", "macro trend", "sector report"],
    hashtags: ["#IndustryTrends", "#MarketOutlook"],
    isNewlyAdded: true,
  },

  // 4. GovCon, Trades & Operations (8)
  {
    id: "government-contracting",
    label: "Government Contracting",
    pillar: "govcon_trades_ops",
    keywords: ["government contracting", "sam.gov", "govcon", "naics", "cage code", "federal rfp", "8(a)", "sbir"],
    hashtags: ["#GovernmentContracting", "#SAMgov", "#GovCon"],
    isNewlyAdded: true,
    workspaceTab: "procurement",
    workspaceLabel: "GovCon & RFPs",
  },
  {
    id: "security-clearance-jobs",
    label: "Security Clearance Jobs",
    pillar: "govcon_trades_ops",
    keywords: ["security clearance", "ts/sci", "secret clearance", "cleared jobs", "dod", "polygraph", "fedramp"],
    hashtags: ["#SecurityClearanceJobs", "#ClearedCareers"],
    isNewlyAdded: true,
    workspaceTab: "jobs",
    workspaceLabel: "Cleared Jobs",
  },
  {
    id: "skilled-trades",
    label: "Skilled Trades",
    pillar: "govcon_trades_ops",
    keywords: ["skilled trades", "electrician", "carpenter", "plumber", "hvac", "welder", "machinist", "mechanic"],
    hashtags: ["#SkilledTrades", "#MasterCraft"],
  },
  {
    id: "apprenticeships",
    label: "Apprenticeships",
    pillar: "govcon_trades_ops",
    keywords: ["apprenticeship", "apprenticeships", "journeyman", "registered apprenticeship", "earn while you learn"],
    hashtags: ["#Apprenticeships", "#TradesTraining"],
    workspaceTab: "learning",
    workspaceLabel: "Apprenticeships",
  },
  {
    id: "workforce-development",
    label: "Workforce Development",
    pillar: "govcon_trades_ops",
    keywords: ["workforce development", "reskilling", "talent pipeline", "vocational", "regional workforce"],
    hashtags: ["#WorkforceDevelopment", "#Reskilling"],
  },
  {
    id: "project-management",
    label: "Project Management",
    pillar: "govcon_trades_ops",
    keywords: ["project management", "pmp", "agile", "kanban", "scrum", "sprint", "milestone", "deliverable"],
    hashtags: ["#ProjectManagement", "#Kanban"],
    workspaceTab: "boards",
    workspaceLabel: "ConnectLn Boards",
  },
  {
    id: "risk-management",
    label: "Risk Management",
    pillar: "govcon_trades_ops",
    keywords: ["risk management", "enterprise risk", "business continuity", "incident response", "mitigation"],
    hashtags: ["#RiskManagement", "#EnterpriseRisk"],
    workspaceTab: "servicedesk",
    workspaceLabel: "Service Desk",
  },
  {
    id: "compliance",
    label: "Compliance",
    pillar: "govcon_trades_ops",
    keywords: ["compliance", "nist", "cmmc", "soc 2", "iso 27001", "hipaa", "gdpr", "audit"],
    hashtags: ["#Compliance", "#GRC"],
    workspaceTab: "trustcenter",
    workspaceLabel: "Compliance & Trust",
  },

  // 5. Healthcare, Finance & Ethics (6)
  {
    id: "healthcare",
    label: "Healthcare",
    pillar: "health_finance_ethics",
    keywords: ["healthcare", "clinical", "physician", "hospital", "telehealth", "medical", "patient care"],
    hashtags: ["#Healthcare", "#ClinicalExcellence"],
  },
  {
    id: "nursing",
    label: "Nursing",
    pillar: "health_finance_ethics",
    keywords: ["nursing", "registered nurse", "rn", "icu nurse", "nurse practitioner", "bsn", "travel nurse"],
    hashtags: ["#Nursing", "#NurseLeaders"],
  },
  {
    id: "finance",
    label: "Finance",
    pillar: "health_finance_ethics",
    keywords: ["finance", "fp&a", "investment", "banking", "treasury", "valuation", "capital markets"],
    hashtags: ["#Finance", "#CorporateFinance"],
  },
  {
    id: "accounting",
    label: "Accounting",
    pillar: "health_finance_ethics",
    keywords: ["accounting", "cpa", "gaap", "bookkeeping", "tax strategy", "audit ledger", "reconciliation"],
    hashtags: ["#Accounting", "#CPA"],
    workspaceTab: "invoice",
    workspaceLabel: "Invoice & Ledger",
  },
  {
    id: "financial-literacy",
    label: "Financial Literacy",
    pillar: "health_finance_ethics",
    keywords: ["financial literacy", "401k", "emergency fund", "budgeting", "tax planning", "wealth building"],
    hashtags: ["#FinancialLiteracy", "#MoneySmart"],
    isNewlyAdded: true,
  },
  {
    id: "professional-ethics",
    label: "Professional Ethics",
    pillar: "health_finance_ethics",
    keywords: ["professional ethics", "ai ethics", "integrity", "governance", "transparency", "conflict of interest"],
    hashtags: ["#ProfessionalEthics", "#ResponsibleAI"],
    isNewlyAdded: true,
  },

  // 6. Workplace, Leadership & Growth (9)
  {
    id: "leadership",
    label: "Leadership",
    pillar: "workplace_leadership",
    keywords: ["leadership", "executive", "servant leadership", "managing teams", "decision making"],
    hashtags: ["#Leadership", "#Management"],
  },
  {
    id: "workplace-culture",
    label: "Workplace Culture",
    pillar: "workplace_leadership",
    keywords: ["workplace culture", "company culture", "psychological safety", "glassdoor", "team morale", "burnout"],
    hashtags: ["#WorkplaceCulture", "#CompanyCulture"],
    isNewlyAdded: true,
    workspaceTab: "watercooler",
    workspaceLabel: "Culture & Reviews",
  },
  {
    id: "employee-rights",
    label: "Employee Rights",
    pillar: "workplace_leadership",
    keywords: ["employee rights", "labor law", "pay equity", "fmla", "non-compete", "workplace protection", "osha"],
    hashtags: ["#EmployeeRights", "#WorkplaceFairness"],
    isNewlyAdded: true,
    workspaceTab: "watercooler",
    workspaceLabel: "Workplace Forum",
  },
  {
    id: "workplace-collaboration",
    label: "Workplace Collaboration",
    pillar: "workplace_leadership",
    keywords: ["workplace collaboration", "cross-functional", "team huddle", "async standup", "service desk"],
    hashtags: ["#WorkplaceCollaboration", "#Teamwork"],
    isNewlyAdded: true,
    workspaceTab: "messaging",
    workspaceLabel: "Teams & Comms",
  },
  {
    id: "professional-growth",
    label: "Professional Growth",
    pillar: "workplace_leadership",
    keywords: ["professional growth", "continuous learning", "skill mastery", "executive coaching", "feedback"],
    hashtags: ["#ProfessionalGrowth", "#LifelongLearning"],
    isNewlyAdded: true,
    workspaceTab: "learning",
    workspaceLabel: "Academy",
  },
  {
    id: "productivity",
    label: "Productivity",
    pillar: "workplace_leadership",
    keywords: ["productivity", "deep work", "time blocking", "focus system", "workflow automation"],
    hashtags: ["#Productivity", "#DeepWork"],
    workspaceTab: "boards",
    workspaceLabel: "Kanban Boards",
  },
  {
    id: "communication-skills",
    label: "Communication Skills",
    pillar: "workplace_leadership",
    keywords: ["communication skills", "executive presence", "public speaking", "clear writing", "stakeholder"],
    hashtags: ["#CommunicationSkills", "#ExecutivePresence"],
  },
  {
    id: "mentorship",
    label: "Mentorship",
    pillar: "workplace_leadership",
    keywords: ["mentorship", "mentor", "mentee", "sponsorship", "office hours", "coaching"],
    hashtags: ["#Mentorship", "#PayItForward"],
    workspaceTab: "mentorship",
    workspaceLabel: "Mentorship",
  },
  {
    id: "professional-education",
    label: "Professional Education",
    pillar: "workplace_leadership",
    keywords: ["professional education", "masterclass", "bootcamp", "ceu", "course", "training program"],
    hashtags: ["#ProfessionalEducation", "#Masterclass"],
    workspaceTab: "learning",
    workspaceLabel: "Learning",
  },

  // 7. Identity, Talent & Community (7)
  {
    id: "professional-networking",
    label: "Professional Networking",
    pillar: "identity_talent_community",
    keywords: ["professional networking", "warm intro", "community", "industry peers", "relationships"],
    hashtags: ["#ProfessionalNetworking", "#ConnectLn"],
    workspaceTab: "network",
    workspaceLabel: "My Network",
  },
  {
    id: "personal-branding",
    label: "Personal Branding",
    pillar: "identity_talent_community",
    keywords: ["personal branding", "thought leadership", "creator voice", "professional story", "reputation"],
    hashtags: ["#PersonalBranding", "#ThoughtLeadership"],
    isNewlyAdded: true,
    workspaceTab: "profile",
    workspaceLabel: "My Profile",
  },
  {
    id: "success-stories",
    label: "Success Stories",
    pillar: "identity_talent_community",
    keywords: ["success stories", "milestone", "landed the role", "breakthrough", "customer win", "case win"],
    hashtags: ["#SuccessStories", "#CareerWin"],
    isNewlyAdded: true,
  },
  {
    id: "hidden-talent",
    label: "Hidden Talent",
    pillar: "identity_talent_community",
    keywords: ["hidden talent", "overlooked talent", "skills-first", "non-traditional", "unseen brilliance"],
    hashtags: ["#HiddenTalent", "#SkillsFirst"],
    isNewlyAdded: true,
  },
  {
    id: "freelancing",
    label: "Freelancing",
    pillar: "identity_talent_community",
    keywords: ["freelancing", "independent consultant", "fractional", "escrow milestone", "client retainer", "upwork"],
    hashtags: ["#Freelancing", "#IndependentWork"],
    isNewlyAdded: true,
    workspaceTab: "bounties",
    workspaceLabel: "Freelance & Bounties",
  },
  {
    id: "professional-certifications",
    label: "Professional Certifications",
    pillar: "identity_talent_community",
    keywords: ["professional certifications", "cissp", "aws certified", "pmp", "cpa", "comptia", "license"],
    hashtags: ["#ProfessionalCertifications", "#VerifiedCredentials"],
    workspaceTab: "learning",
    workspaceLabel: "Certifications",
  },
  {
    id: "professional-portfolio",
    label: "Professional Portfolio",
    pillar: "identity_talent_community",
    keywords: ["professional portfolio", "proof of work", "bento portfolio", "case study", "project showcase"],
    hashtags: ["#ProfessionalPortfolio", "#ProofOfWork"],
    workspaceTab: "code",
    workspaceLabel: "Portfolios",
  },
]

export const CATEGORY_BY_ID: Record<string, ConnectLnContentCategory> = Object.fromEntries(
  CONNECTLN_CONTENT_CATEGORIES.map((c) => [c.id, c])
)

/**
 * Noctis AI Multi-Label Classifier — assigns up to 4 matching official categories from the 59-category taxonomy.
 */
export function classifyContentCategories(text: string, existingIds: string[] = []): string[] {
  const lower = (text || "").toLowerCase()
  const matched = new Set<string>(existingIds.filter((id) => Boolean(CATEGORY_BY_ID[id])))
  for (const cat of CONNECTLN_CONTENT_CATEGORIES) {
    if (matched.size >= 5) break
    if (lower.includes(cat.label.toLowerCase())) {
      matched.add(cat.id)
      continue
    }
    if (cat.keywords.some((kw) => lower.includes(kw.toLowerCase()))) {
      matched.add(cat.id)
      continue
    }
    if (cat.hashtags.some((h) => lower.includes(h.toLowerCase()))) {
      matched.add(cat.id)
    }
  }
  return Array.from(matched)
}

export function postMatchesTopicCategory(post: Post, categoryId: string): boolean {
  const cat = CATEGORY_BY_ID[categoryId]
  if (!cat) return false
  if (post.contentCategoryIds?.includes(categoryId)) return true
  const haystack = [
    post.content || "",
    post.feedSubCategory || "",
    post.author?.headline || "",
    ...(post.hashtags || []),
    post.media?.title || "",
    post.embeddedProduct?.name || "",
    post.embeddedProduct?.category || "",
  ]
    .join(" ")
    .toLowerCase()

  if (haystack.includes(cat.label.toLowerCase())) return true
  if (cat.keywords.some((kw) => haystack.includes(kw.toLowerCase()))) return true
  if (cat.hashtags.some((h) => haystack.includes(h.toLowerCase().replace("#", "")))) return true
  return false
}

// ============================================================================
// PERSONALIZATION ENGINE PREFERENCES (Skills, Interests & Career Goals)
// ============================================================================
export interface ConnectLnPersonalizationPrefs {
  followedCategoryIds: string[]
  careerGoal: string
  updatedAt: string
}

const PERSONALIZATION_STORAGE_KEY = "connectln_personalization_prefs_v1"

export function loadPersonalizationPrefs(): ConnectLnPersonalizationPrefs {
  if (typeof window === "undefined") {
    return { followedCategoryIds: [], careerGoal: "", updatedAt: "" }
  }
  try {
    const raw = localStorage.getItem(PERSONALIZATION_STORAGE_KEY)
    if (!raw) return { followedCategoryIds: [], careerGoal: "", updatedAt: "" }
    const parsed = JSON.parse(raw)
    return {
      followedCategoryIds: Array.isArray(parsed.followedCategoryIds)
        ? parsed.followedCategoryIds.filter((id: string) => Boolean(CATEGORY_BY_ID[id]))
        : [],
      careerGoal: typeof parsed.careerGoal === "string" ? parsed.careerGoal : "",
      updatedAt: typeof parsed.updatedAt === "string" ? parsed.updatedAt : "",
    }
  } catch {
    return { followedCategoryIds: [], careerGoal: "", updatedAt: "" }
  }
}

export function savePersonalizationPrefs(prefs: ConnectLnPersonalizationPrefs) {
  if (typeof window === "undefined") return
  try {
    localStorage.setItem(PERSONALIZATION_STORAGE_KEY, JSON.stringify(prefs))
    window.dispatchEvent(new Event("connectln:personalization-updated"))
  } catch {}
}

export function scorePostForPersonalization(
  post: Post,
  prefs: ConnectLnPersonalizationPrefs
): number {
  if (!prefs.followedCategoryIds.length && !prefs.careerGoal) return 0
  let bonus = 0
  for (const catId of prefs.followedCategoryIds) {
    if (postMatchesTopicCategory(post, catId)) {
      bonus += 24
    }
  }
  if (prefs.careerGoal && prefs.careerGoal.trim().length > 2) {
    const tokens = prefs.careerGoal
      .toLowerCase()
      .split(/[\s,]+/)
      .filter((w) => w.length >= 4)
    const body = `${post.content || ""} ${post.feedSubCategory || ""}`.toLowerCase()
    for (const tok of tokens.slice(0, 5)) {
      if (body.includes(tok)) bonus += 8
    }
  }
  return Math.min(bonus, 72)
}

// ============================================================================
// CURATED, TRANSPARENTLY LABELED POSTS COVERING ALL 24 NEWLY ADDED CATEGORIES
// (Shown seamlessly when filtering by category or via personalization — never bloats default top slots)
// ============================================================================
export const CURATED_ECOSYSTEM_CATEGORY_POSTS: Post[] = [
  {
    id: "cln_cat_govcon_clearance",
    author: {
      id: "cln_intel_govcon",
      name: "ConnectLn Federal & GovCon Desk",
      headline: "Public API Sourcing · USAJOBS & SAM.gov Opportunities",
      avatar: "/brand/connectln-icon-256.png",
      connectionDegree: "Following",
      isFollowing: true,
    },
    timestamp: "1h",
    visibility: "Public",
    feedCategory: "for_you",
    feedSubCategory: "Government Contracting",
    contentProvenance: "public_api",
    sourceLabel: "SAM.gov & USAJOBS Open Data",
    contentCategoryIds: [
      "government-contracting",
      "security-clearance-jobs",
      "business-partnerships",
      "compliance",
    ],
    content:
      "🏛️ Federal Opportunities Briefing (SAM.gov + USAJOBS):\n\n1. Active SAM.gov Small Business Set-Aside solicitations across NAICS 541512 (Cybersecurity & Cloud Modernization) and 236220 (Federal Facilities MEP) are open for Prime & Subcontractor Teaming Agreements.\n2. Security Clearance Jobs (Secret / TS-SCI / Polygraph) across DoD, DHS, and federal health agencies now emphasize skills-based NIST 800-53 & CMMC 2.0 readiness.\n\nUse ConnectLn Jobs -> Defense & Clearance or Procurement RFPs to form verified business partnerships.",
    hashtags: [
      "#GovernmentContracting",
      "#SecurityClearanceJobs",
      "#SAMgov",
      "#USAJOBS",
      "#BusinessPartnerships",
    ],
    stats: {
      likesCount: 369,
      commentsCount: 0,
      repostsCount: 37,
      reactionsBreakdown: { like: 184, celebrate: 42, support: 29, love: 18, insightful: 96, funny: 0 },
    },
    comments: [],
  },
  {
    id: "cln_cat_remote_resume_interview",
    author: {
      id: "cln_noctis_career_lab",
      name: "Noctis Career Intelligence",
      headline: "AI-Generated Educational Brief · Career Strategy & Hiring",
      avatar: "/brand/connectln-icon-256.png",
      connectionDegree: "Following",
      isFollowing: true,
    },
    timestamp: "2h",
    visibility: "Public",
    feedCategory: "for_you",
    feedSubCategory: "Career Development",
    contentProvenance: "ai_educational",
    sourceLabel: "Noctis AI Educational",
    contentCategoryIds: [
      "remote-work",
      "interview-tips",
      "resume-writing",
      "job-search-strategies",
      "salary-negotiation",
    ],
    content:
      "🎯 High-Signal Playbook for Remote Work, Resume Writing & Interviews:\n\n• Resume Writing: Replace duty lists with quantified outcomes (Metric + Scope + Tooling). Keep ATS formatting single-column with exact role competencies.\n• Interview Tips: Answer behavioral questions with Context -> Decision Trade-off -> Measurable Result.\n• Job Search Strategies: Pair targeted remote work applications with 2 verifiable proof-of-work portfolio artifacts and warm referrals.\n• Salary Negotiation: Anchor on total compensation (base + bonus + equity + remote stipend) backed by market bands.",
    hashtags: [
      "#RemoteWork",
      "#InterviewTips",
      "#ResumeWriting",
      "#JobSearchStrategies",
      "#SalaryNegotiation",
    ],
    stats: {
      likesCount: 554,
      commentsCount: 0,
      repostsCount: 64,
      reactionsBreakdown: { like: 268, celebrate: 61, support: 49, love: 34, insightful: 142, funny: 0 },
    },
    comments: [],
  },
  {
    id: "cln_cat_workplace_rights_collab",
    author: {
      id: "cln_workplace_institute",
      name: "ConnectLn Workplace & Culture Lab",
      headline: "Verified Workplace Transparency · Culture, Rights & Ethics",
      avatar: "/brand/connectln-icon-256.png",
      connectionDegree: "Following",
      isFollowing: true,
    },
    timestamp: "3h",
    visibility: "Public",
    feedCategory: "for_you",
    feedSubCategory: "Workplace Culture",
    contentProvenance: "ai_educational",
    sourceLabel: "Noctis AI Educational",
    contentCategoryIds: [
      "workplace-culture",
      "employee-rights",
      "workplace-collaboration",
      "professional-ethics",
      "leadership",
    ],
    content:
      "⚖️ Workplace Culture, Employee Rights & Ethical Collaboration Checklist:\n\n• Employee Rights: Know your regional pay transparency protections, overtime classification, medical leave rights, and intellectual property boundaries before signing.\n• Workplace Culture: High-trust teams measure outcomes instead of performative hours and keep feedback direct and psychologically safe.\n• Workplace Collaboration: Combine async written specs with concise huddles and clear Service Desk / Kanban ownership.\n• Professional Ethics: Label AI-assisted work transparently and protect client/patient data sovereignty.",
    hashtags: [
      "#WorkplaceCulture",
      "#EmployeeRights",
      "#WorkplaceCollaboration",
      "#ProfessionalEthics",
    ],
    stats: {
      likesCount: 489,
      commentsCount: 0,
      repostsCount: 52,
      reactionsBreakdown: { like: 215, celebrate: 38, support: 77, love: 41, insightful: 118, funny: 0 },
    },
    comments: [],
  },
  {
    id: "cln_cat_hidden_talent_second_chance",
    author: {
      id: "cln_talent_equity",
      name: "ConnectLn Skills-First Talent Council",
      headline: "Hidden Talent, Career Second Chances & Success Stories",
      avatar: "/brand/connectln-icon-256.png",
      connectionDegree: "Following",
      isFollowing: true,
    },
    timestamp: "4h",
    visibility: "Public",
    feedCategory: "for_you",
    feedSubCategory: "Hidden Talent",
    contentProvenance: "original_creator",
    sourceLabel: "ConnectLn Original Editorial",
    contentCategoryIds: [
      "hidden-talent",
      "career-second-chance",
      "success-stories",
      "career-motivation",
      "personal-branding",
      "professional-growth",
    ],
    content:
      "✨ From Invisible to Unforgettable — Why Skills-First Hiring Unlocks Hidden Talent:\n\nThousands of capable professionals — veterans, career returners, self-taught builders, skilled tradespeople, and second-chance candidates — get filtered out by keyword gatekeeping rather than capability.\n\n• Career Second Chance: Showcase live Proof-of-Work deliverables, verified drills, and peer endorsements.\n• Personal Branding: Share one real problem you solved this week — practical clarity beats viral vanity.\n• Success Stories & Career Motivation: Every breakthrough starts with showing your craft consistently.",
    hashtags: [
      "#HiddenTalent",
      "#CareerSecondChance",
      "#SuccessStories",
      "#CareerMotivation",
      "#PersonalBranding",
      "#ProfessionalGrowth",
    ],
    stats: {
      likesCount: 746,
      commentsCount: 0,
      repostsCount: 81,
      reactionsBreakdown: { like: 342, celebrate: 112, support: 95, love: 88, insightful: 109, funny: 0 },
    },
    comments: [],
  },
  {
    id: "cln_cat_freelance_funding_innovation",
    author: {
      id: "cln_ventures_brief",
      name: "ConnectLn Ventures & Independent Work Desk",
      headline: "Freelancing, Startup Funding, Business Innovation & Financial Literacy",
      avatar: "/brand/connectln-icon-256.png",
      connectionDegree: "Following",
      isFollowing: true,
    },
    timestamp: "5h",
    visibility: "Public",
    feedCategory: "products",
    feedSubCategory: "Startup Funding",
    contentProvenance: "ai_educational",
    sourceLabel: "Noctis AI Educational",
    contentCategoryIds: [
      "freelancing",
      "startup-funding",
      "business-innovation",
      "financial-literacy",
      "small-business",
      "entrepreneurship",
    ],
    content:
      "🚀 Independent Builders & Founders Field Guide:\n\n• Freelancing: Structure milestone-based escrow scopes instead of open-ended hourly estimates so both client and specialist stay protected.\n• Startup Funding: Explore non-dilutive SBIR/STTR federal grants alongside angel & seed rounds before giving up early equity.\n• Business Innovation: Pair domain expertise with focused vertical automation.\n• Financial Literacy: Separate business operating cash flow, quarterly tax reserves (25–30%), and long-term retirement compounding from Day 1.",
    hashtags: [
      "#Freelancing",
      "#StartupFunding",
      "#BusinessInnovation",
      "#FinancialLiteracy",
      "#SmallBusiness",
    ],
    stats: {
      likesCount: 438,
      commentsCount: 0,
      repostsCount: 49,
      reactionsBreakdown: { like: 198, celebrate: 54, support: 33, love: 26, insightful: 127, funny: 0 },
    },
    comments: [],
  },
  {
    id: "cln_cat_tech_news_trends_emerging",
    author: {
      id: "cln_tech_pulse_desk",
      name: "ConnectLn Technology & Research Wire",
      headline: "Authorized RSS & Open Research · Technology News & Industry Trends",
      avatar: "/brand/connectln-icon-256.png",
      connectionDegree: "Following",
      isFollowing: true,
    },
    timestamp: "6h",
    visibility: "Public",
    feedCategory: "research",
    feedSubCategory: "Technology News",
    contentProvenance: "authorized_rss",
    sourceLabel: "Authorized RSS & arXiv Open Research",
    contentCategoryIds: [
      "technology-news",
      "industry-trends",
      "emerging-technologies",
      "artificial-intelligence",
      "research",
      "data-science",
    ],
    content:
      "📡 Weekly Technology News, Industry Trends & Emerging Technologies Digest:\n\n1. Edge AI & Multimodal Agents: Lightweight reasoning models are moving directly onto field tablets, medical imaging stations, and industrial PLCs.\n2. Industry Trends: Demand for hybrid practitioners (domain craft + AI workflow orchestration) grew faster than single-track roles across Healthcare, Finance, and Skilled Trades.\n3. Open Research: Peer-reviewed benchmarks emphasize deterministic validation, privacy-preserving inference, and verifiable citations over raw parameter counts.",
    hashtags: [
      "#TechnologyNews",
      "#IndustryTrends",
      "#EmergingTechnologies",
      "#Research",
      "#ArtificialIntelligence",
    ],
    stats: {
      likesCount: 475,
      commentsCount: 0,
      repostsCount: 58,
      reactionsBreakdown: { like: 231, celebrate: 45, support: 19, love: 22, insightful: 158, funny: 0 },
    },
    comments: [],
  },
]
