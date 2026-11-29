import type {
  CaseStudy,
  ConsultationRecord,
  RoadmapStep,
  ServiceOffering,
  TechStackItem,
} from "./types";

export const SERVICES: ServiceOffering[] = [
  {
    id: "custom-software",
    title: "Custom Software Development",
    shortLabel: "Custom Software",
    tagline: "Resilient enterprise systems engineered for scale.",
    description:
      "Bespoke ERP platforms, internal orchestration tools, and legacy system modernizations built on fault-tolerant distributed architectures.",
    deliverables: [
      "Domain-driven microservices & APIs",
      "Role-based access & audit compliance",
      "Automated CI/CD & zero-downtime releases",
    ],
    baseMinUsd: 35000,
    baseMaxUsd: 75000,
    baseWeeks: 8,
    accentTag: "ENTERPRISE CORE",
  },
  {
    id: "mobile-engineering",
    title: "Mobile App Engineering",
    shortLabel: "Mobile Apps",
    tagline: "Native-feel iOS & Android products users love.",
    description:
      "High-frame-rate cross-platform and native mobile apps featuring biometric auth, offline-first sync, and real-time telemetry.",
    deliverables: [
      "Flutter & React Native universal builds",
      "Biometric security & encrypted local storage",
      "App Store & Play Store release governance",
    ],
    baseMinUsd: 25000,
    baseMaxUsd: 55000,
    baseWeeks: 7,
    accentTag: "IOS & ANDROID",
  },
  {
    id: "web-saas",
    title: "Web Solutions & SaaS",
    shortLabel: "Web & SaaS",
    tagline: "Multi-tenant platforms built for sub-100ms velocity.",
    description:
      "Full-stack SaaS portals, headless commerce engines, and executive dashboards engineered with React, Next.js, and cloud-native databases.",
    deliverables: [
      "Multi-tenant billing & tenant isolation",
      "Edge-cached SSR & interactive analytics",
      "WCAG AA accessible design systems",
    ],
    baseMinUsd: 18000,
    baseMaxUsd: 45000,
    baseWeeks: 6,
    accentTag: "CLOUD SAAS",
  },
  {
    id: "ai-llm",
    title: "AI & LLM Integration",
    shortLabel: "AI & LLM",
    tagline: "Production RAG pipelines & autonomous workflows.",
    description:
      "Custom LLM agents, semantic vector retrieval, document extraction, and predictive analytics embedded safely into enterprise operations.",
    deliverables: [
      "Private RAG pipelines & guardrails",
      "Multi-step agentic workflow automation",
      "Eval harnesses & token-cost telemetry",
    ],
    baseMinUsd: 22000,
    baseMaxUsd: 58000,
    baseWeeks: 6,
    accentTag: "APPLIED AI",
  },
  {
    id: "digital-marketing",
    title: "Performance Digital Marketing",
    shortLabel: "Digital Marketing",
    tagline: "Data-backed acquisition funnels that compound ROI.",
    description:
      "Full-funnel paid acquisition, technical SEO, conversion rate engineering, and revenue attribution engineered for predictable pipeline growth.",
    deliverables: [
      "Multi-channel paid search & social sprints",
      "Server-side tracking & cohort attribution",
      "Landing page CRO & A/B experimentation",
    ],
    baseMinUsd: 15000,
    baseMaxUsd: 35000,
    baseWeeks: 4,
    accentTag: "GROWTH ENGINE",
  },
  {
    id: "influencer-campaigns",
    title: "Influencer Campaigns",
    shortLabel: "Influencer Campaigns",
    tagline: "Creator partnerships backed by live attribution.",
    description:
      "End-to-end creator vetting, contract orchestration, campaign production, and real-time conversion analytics across B2B and consumer verticals.",
    deliverables: [
      "Tier-1 creator sourcing & audience audit",
      "Campaign brief & content rights management",
      "UTM & promo-code ROI attribution dashboards",
    ],
    baseMinUsd: 15000,
    baseMaxUsd: 35000,
    baseWeeks: 4,
    accentTag: "CREATOR OPS",
  },
];

export const ROADMAP_STEPS: RoadmapStep[] = [
  {
    stepNumber: 1,
    title: "Discovery",
    subtitle: "Defining goals & requirements",
    duration: "Week 1",
    phaseBadge: "Phase 01",
    summary:
      "Stakeholder workshops, technical feasibility audits, and KPI alignment so every engineering decision ties directly to measurable business outcomes.",
    deliverables: [
      "Product Requirements Document (PRD)",
      "User Journey & Risk Matrix",
      "Success KPIs & Compliance Checklist",
    ],
    outcome: "Crystal-clear scope with zero hidden assumptions before writing a single line of code.",
    isMilestoneEndpoint: true,
  },
  {
    stepNumber: 2,
    title: "Planning",
    subtitle: "Architecture & Roadmap",
    duration: "Week 2",
    phaseBadge: "Phase 02",
    summary:
      "System blueprint design, database schema modeling, API contracts, and sprint milestone sequencing tailored to your target launch window.",
    deliverables: [
      "Cloud & Microservices Architecture Diagram",
      "Database Schema & API Specification",
      "Sprint Delivery & Resource Roadmap",
    ],
    outcome: "Scalable technical foundation engineered to handle 10x traffic growth.",
  },
  {
    stepNumber: 3,
    title: "Design",
    subtitle: "UI/UX Prototypes",
    duration: "Weeks 2–3",
    phaseBadge: "Phase 03",
    summary:
      "High-fidelity interactive Figma prototypes, reusable design tokens, and usability validation focused on conversion and executive clarity.",
    deliverables: [
      "Interactive Clickable Prototypes",
      "Component Token & Design System",
      "Responsive Desktop & Mobile Layouts",
    ],
    outcome: "Stakeholder-approved visual interface before frontend engineering begins.",
  },
  {
    stepNumber: 4,
    title: "Development",
    subtitle: "Code Implementation",
    duration: "Weeks 4–7",
    phaseBadge: "Phase 04",
    summary:
      "Agile two-week engineering sprints delivering clean, typed frontend, backend, mobile, and AI modules with continuous staging previews.",
    deliverables: [
      "Typed Production Codebase & APIs",
      "Bi-weekly Staging Demo Builds",
      "Automated Unit & Integration Tests",
    ],
    outcome: "Transparent weekly velocity with live preview environments you can test anytime.",
  },
  {
    stepNumber: 5,
    title: "Testing",
    subtitle: "QA & Bug fixing",
    duration: "Week 8",
    phaseBadge: "Phase 05",
    summary:
      "Comprehensive end-to-end QA, OWASP security hardening, cross-device compatibility sweeps, and load benchmarking under simulated peak traffic.",
    deliverables: [
      "Automated E2E & Regression Suite",
      "Security & Performance Audit Report",
      "Zero-Critical-Defect Sign-off",
    ],
    outcome: "Battle-tested release candidate verified across devices and edge cases.",
  },
  {
    stepNumber: 6,
    title: "Deployment",
    subtitle: "Cloud Launch",
    duration: "Week 9",
    phaseBadge: "Phase 06",
    summary:
      "Zero-downtime blue/green production rollout on AWS or edge infrastructure with SSL, observability alerts, and rollback safeguards.",
    deliverables: [
      "Production Infrastructure-as-Code",
      "Observability, Logging & Alerting",
      "App Store / Cloud Production Cutover",
    ],
    outcome: "Confident go-live with full telemetry and sub-second global edge delivery.",
  },
  {
    stepNumber: 7,
    title: "Support",
    subtitle: "Ongoing maintenance",
    duration: "Ongoing SLA",
    phaseBadge: "Phase 07",
    summary:
      "Dedicated post-launch SLA monitoring, dependency patching, feature iteration sprints, and growth optimization as your user base scales.",
    deliverables: [
      "24/7 Uptime & Error Telemetry",
      "Monthly Security & Performance Tuning",
      "Dedicated Feature Iteration Retainer",
    ],
    outcome: "Long-term engineering partnership keeping your platform fast, secure, and competitive.",
    isMilestoneEndpoint: true,
  },
];

export const CORE_STACK: TechStackItem[] = [
  {
    name: "React",
    category: "Frontend Architecture",
    experience: "Enterprise UI Systems",
    useCase: "Concurrent client dashboards, real-time trading & analytics portals, reusable component kits.",
    highlightMetric: "60fps Interactions",
  },
  {
    name: "Node.js",
    category: "Backend & APIs",
    experience: "High-Throughput Services",
    useCase: "Event-driven microservices, WebSocket telemetry, and B2B integration gateways.",
    highlightMetric: "50k+ req/min",
  },
  {
    name: "Flutter",
    category: "Cross-Platform Mobile",
    experience: "Single-Codebase Native",
    useCase: "Fintech wallets, logistics field apps, and patient-facing iOS & Android experiences.",
    highlightMetric: "99.4% Crash-Free",
  },
  {
    name: "AWS",
    category: "Cloud Infrastructure",
    experience: "Well-Architected Cloud",
    useCase: "ECS/EKS clusters, RDS multi-AZ, CloudFront edge distribution, and IAM zero-trust.",
    highlightMetric: "99.98% Uptime SLA",
  },
  {
    name: "Python",
    category: "AI & Data Engineering",
    experience: "Applied ML & Automation",
    useCase: "FastAPI inference gateways, RAG pipelines, LLM orchestration, and ETL workflows.",
    highlightMetric: "Sub-400ms RAG",
  },
  {
    name: "Laravel",
    category: "Enterprise Web Platforms",
    experience: "Rapid Secure Backends",
    useCase: "Multi-tenant SaaS backbones, ERP billing engines, and structured admin portals.",
    highlightMetric: "SOC2-Ready Auth",
  },
  {
    name: "Next.js",
    category: "Full-Stack Web",
    experience: "App Router & Edge SSR",
    useCase: "SEO-critical headless commerce, instant SaaS workspaces, and hybrid server rendering.",
    highlightMetric: "99 Lighthouse",
  },
  {
    name: "TypeScript",
    category: "Type-Safe Engineering",
    experience: "End-to-End Contracts",
    useCase: "Shared schema validation across client, server actions, and API endpoints.",
    highlightMetric: "-64% Runtime Bugs",
  },
  {
    name: "PostgreSQL",
    category: "Relational & Vector Data",
    experience: "ACID + pgvector",
    useCase: "Financial ledgers, multi-tenant row security, and hybrid semantic vector search.",
    highlightMetric: "<12ms P95 Query",
  },
];

export const SEED_CASE_STUDIES: CaseStudy[] = [
  {
    id: "cs-vanguard-erp",
    slug: "vanguard-erp-cloud",
    title: "Vanguard ERP & Treasury Cloud",
    client: "Vanguard Logistics Group",
    location: "New York, NY",
    budgetTier: "$75k+",
    industry: "Supply Chain & Enterprise SaaS",
    category: "Web & SaaS",
    summary:
      "Multi-tenant enterprise resource planning and automated invoice reconciliation SaaS handling $420M+ in annual North American freight settlement.",
    challenge:
      "Legacy on-premise ERP spreadsheets caused 6-day month-end reconciliation delays across 18 US and Canadian distribution hubs with zero live margin visibility.",
    solution:
      "Engineered a Next.js + Node.js multi-tenant SaaS platform backed by PostgreSQL row-level isolation and automated ACH/banking webhooks on AWS.",
    architectureHighlights: [
      "Event-sourced USD ledger with real-time reconciliation queues",
      "Granular RBAC across 1,400+ enterprise operators",
      "Sub-second multi-warehouse inventory & P&L rollups",
    ],
    techStack: ["Next.js", "TypeScript", "Node.js", "PostgreSQL", "AWS"],
    timeline: "14 Weeks",
    metrics: [
      { label: "Close Cycle Reduction", value: "-78%" },
      { label: "Annual Volume", value: "$420M+" },
      { label: "Platform Uptime", value: "99.99%" },
    ],
    previewVariant: "saas-erp",
    featured: true,
  },
  {
    id: "cs-paypulse-fintech",
    slug: "paypulse-treasury-mobile",
    title: "PayPulse Cross-Border FinTech App",
    client: "PayPulse Financial Technologies",
    location: "London, UK",
    budgetTier: "$35k–$75k",
    industry: "FinTech & B2B Payments",
    category: "Mobile Apps",
    summary:
      "Biometric iOS & Android treasury wallet enabling instant USD, GBP, and EUR FX swaps, virtual corporate cards, and real-time approval flows.",
    challenge:
      "Mid-market CFOs across London and New York struggled with fragmented desktop banking portals and 48-hour wire approvals while traveling.",
    solution:
      "Built a Flutter mobile suite with hardware-backed biometric signing, WebSocket FX rate streaming, and instant virtual card freeze controls.",
    architectureHighlights: [
      "FaceID / Biometric hardware-key transaction signing",
      "Real-time WebSocket FX spread engine (<80ms latency)",
      "Offline-resilient receipt capture & NetSuite ERP sync",
    ],
    techStack: ["Flutter", "Node.js", "PostgreSQL", "AWS"],
    timeline: "12 Weeks",
    metrics: [
      { label: "Active Business Users", value: "64,000+" },
      { label: "Approval Speed", value: "18 sec" },
      { label: "App Store Rating", value: "4.9 ★" },
    ],
    previewVariant: "mobile-fintech",
    featured: true,
  },
  {
    id: "cs-nexusflow-ai",
    slug: "nexusflow-ai-workflow-engine",
    title: "NexusFlow AI Workflow Orchestrator",
    client: "NexusFlow Legal & Ops",
    location: "San Francisco, CA",
    budgetTier: "$35k–$75k",
    industry: "Enterprise AI & Automation",
    category: "AI & Data",
    summary:
      "Production LLM orchestration & RAG pipeline automating contract clause extraction, SOC2 compliance scoring, and Salesforce ticket routing.",
    challenge:
      "Bay Area legal and operations analysts manually reviewed 14,000+ vendor MSAs monthly, creating severe enterprise deal-desk bottlenecks.",
    solution:
      "Deployed a Python FastAPI + pgvector RAG architecture with deterministic schema validation, citation grounding, and human-in-the-loop review.",
    architectureHighlights: [
      "Hybrid semantic + keyword retrieval with strict source citations",
      "Automated PII redaction layer before model inference",
      "Real-time accuracy & token-cost telemetry dashboard in USD",
    ],
    techStack: ["Python", "React", "TypeScript", "PostgreSQL", "AWS"],
    timeline: "10 Weeks",
    metrics: [
      { label: "Manual Review Saved", value: "84%" },
      { label: "Extraction Precision", value: "97.6%" },
      { label: "Docs Processed/Mo", value: "28,500" },
    ],
    previewVariant: "ai-workflow",
    featured: true,
  },
  {
    id: "cs-auracommerce-headless",
    slug: "auracommerce-headless-platform",
    title: "AuraCommerce Headless Suite",
    client: "Aura Retail Collective",
    location: "Toronto, ON",
    budgetTier: "$35k–$75k",
    industry: "Omnichannel E-Commerce",
    category: "Web & SaaS",
    summary:
      "High-concurrency headless storefront and merchant operations hub engineered to sustain 40,000+ concurrent North American flash-sale shoppers.",
    challenge:
      "Monolithic storefront crashed during Black Friday and seasonal drops, causing high cart abandonment and sluggish 4.2s mobile page loads.",
    solution:
      "Re-architected onto edge-cached Next.js storefronts paired with a Laravel inventory & fulfillment core and unified Stripe one-tap checkout.",
    architectureHighlights: [
      "Edge-rendered catalog with sub-120ms TTFB across US & Canada",
      "Distributed Redis inventory locking for high-volume drops",
      "Unified loyalty wallet & multi-currency USD/CAD checkout",
    ],
    techStack: ["Next.js", "React", "Laravel", "PostgreSQL", "AWS"],
    timeline: "11 Weeks",
    metrics: [
      { label: "Checkout Conversion", value: "+42%" },
      { label: "Mobile LCP Speed", value: "0.9s" },
      { label: "Peak Concurrency", value: "45k/sec" },
    ],
    previewVariant: "ecommerce-headless",
  },
  {
    id: "cs-medcore-portal",
    slug: "medcore-healthcare-portal",
    title: "MedCore Telehealth & EHR Portal",
    client: "MedCore Diagnostics Network",
    location: "Austin, TX",
    budgetTier: "$75k+",
    industry: "Healthcare & Life Sciences",
    category: "AI & Data",
    summary:
      "HIPAA-ready patient intake, encrypted HD teleconsultation, and AI-assisted symptom triage portal serving 32 clinics across Texas and the US.",
    challenge:
      "Disconnected clinic scheduling and paper intake forms led to 26% appointment no-shows and delayed diagnostic lab delivery.",
    solution:
      "Delivered a unified React + Node.js clinical portal with automated SMS & patient portal reminders, encrypted WebRTC consults, and smart triage.",
    architectureHighlights: [
      "End-to-end encrypted patient records & HIPAA audit trails",
      "AI-assisted pre-visit intake summarization for clinicians",
      "Automated HL7/FHIR lab sync & instant patient alerts",
    ],
    techStack: ["React", "TypeScript", "Node.js", "Python", "AWS"],
    timeline: "13 Weeks",
    metrics: [
      { label: "No-Show Reduction", value: "-51%" },
      { label: "Clinics Onboarded", value: "32" },
      { label: "Patient CSAT", value: "96.8%" },
    ],
    previewVariant: "healthcare-portal",
  },
  {
    id: "cs-pulsereach-influencer",
    slug: "pulsereach-influencer-analytics",
    title: "PulseReach Influencer & Growth Engine",
    client: "PulseReach Consumer Brands",
    location: "Berlin, DE",
    budgetTier: "$15k–$35k",
    industry: "Creator Economy & Growth",
    category: "Growth & Marketing",
    summary:
      "Full-funnel creator campaign management and server-side attribution platform scaling 180+ simultaneous creator partnerships across US and EU.",
    challenge:
      "Brand marketing teams lacked visibility into true ROAS per creator, overpaying on vanity impressions instead of verified USD conversions.",
    solution:
      "Combined our Performance Digital Marketing & Influencer Campaign stack with a custom attribution dashboard tracking live CAC and LTV.",
    architectureHighlights: [
      "Automated creator fraud & audience authenticity scoring",
      "Server-side UTM, webhook & promo code attribution",
      "Live ROAS leaderboard & automated Stripe payout triggers",
    ],
    techStack: ["Next.js", "React", "Node.js", "Laravel", "PostgreSQL"],
    timeline: "8 Weeks",
    metrics: [
      { label: "Blended Campaign ROAS", value: "4.8x" },
      { label: "CAC Reduction", value: "-37%" },
      { label: "Creator Activations", value: "180+" },
    ],
    previewVariant: "influencer-analytics",
  },
];

export const SEED_CONSULTATIONS: ConsultationRecord[] = [
  {
    id: "cons-1001",
    referenceCode: "CL-2026-841",
    fullName: "Elena Rostova",
    email: "elena.rostova@northstarlogistics.io",
    company: "NorthStar Freight Systems (San Francisco, CA)",
    phone: "+1 (415) 555-0134",
    services: ["Custom Software Development", "AI & LLM Integration"],
    complexity: "Enterprise Scale",
    velocity: "Standard",
    estimatedBudgetRange: "$35k–$75k",
    estimatedTimeline: "12–15 Weeks",
    projectBrief:
      "Looking to modernize our customs brokerage portal with automated LLM document parsing and live ERP inventory webhooks.",
    source: "Consultation Form",
    status: "Scheduled",
    createdAt: "2026-11-24T14:20:00.000Z",
    notes: "Architecture discovery call scheduled with Principal Solutions Architect.",
  },
  {
    id: "cons-1002",
    referenceCode: "CL-2026-842",
    fullName: "Marcus Vance",
    email: "m.vance@vervehealth.co",
    company: "Verve Digital Health (London, UK)",
    phone: "+44 20 7946 0821",
    services: ["Mobile App Engineering", "Web Solutions & SaaS"],
    complexity: "Mission-Critical",
    velocity: "Accelerated",
    estimatedBudgetRange: "$75k+",
    estimatedTimeline: "9–11 Weeks",
    projectBrief:
      "Need a Flutter clinician companion app paired with a HIPAA-compliant web dashboard for remote patient telemetry.",
    source: "Modal Booking",
    status: "Proposal Sent",
    createdAt: "2026-11-25T09:45:00.000Z",
    notes: "SOW & security compliance addendum delivered.",
  },
  {
    id: "cons-1003",
    referenceCode: "CL-2026-843",
    fullName: "Hannah Brooks",
    email: "hannah@kinetixconsumer.com",
    company: "Kinetix Lifestyle Labs (Austin, TX)",
    phone: "+1 (512) 555-0194",
    services: ["Performance Digital Marketing", "Influencer Campaigns"],
    complexity: "Growth MVP",
    velocity: "Accelerated",
    estimatedBudgetRange: "$15k–$35k",
    estimatedTimeline: "4–6 Weeks",
    projectBrief:
      "Launching Q1 D2C expansion across North America & UK. Need 40 vetted tech/fitness creators plus paid acquisition attribution.",
    source: "Live Desk Quick Brief",
    status: "In Review",
    createdAt: "2026-11-26T08:15:00.000Z",
  },
];
