export type PortfolioCategory =
  | "Web & SaaS"
  | "Mobile Apps"
  | "AI & Data"
  | "Growth & Marketing";

export type ServiceId =
  | "custom-software"
  | "mobile-engineering"
  | "web-saas"
  | "ai-llm"
  | "digital-marketing"
  | "influencer-campaigns";

export interface ServiceOffering {
  id: ServiceId;
  title: string;
  shortLabel: string;
  tagline: string;
  description: string;
  deliverables: string[];
  baseMinUsd: number;
  baseMaxUsd: number;
  baseWeeks: number;
  accentTag: string;
}

export interface PortfolioMetric {
  label: string;
  value: string;
}

export interface CaseStudy {
  id: string;
  slug: string;
  title: string;
  client: string;
  location: string;
  budgetTier: string;
  industry: string;
  category: PortfolioCategory;
  summary: string;
  challenge: string;
  solution: string;
  architectureHighlights: string[];
  techStack: string[];
  timeline: string;
  metrics: PortfolioMetric[];
  previewVariant:
    | "saas-erp"
    | "mobile-fintech"
    | "ai-workflow"
    | "ecommerce-headless"
    | "healthcare-portal"
    | "influencer-analytics";
  featured?: boolean;
}

export interface RoadmapStep {
  stepNumber: number;
  title: string;
  subtitle: string;
  duration: string;
  phaseBadge: string;
  summary: string;
  deliverables: string[];
  outcome: string;
  isMilestoneEndpoint?: boolean;
}

export interface TechStackItem {
  name: string;
  category: string;
  experience: string;
  useCase: string;
  highlightMetric: string;
}

export type ConsultationStatus =
  | "New"
  | "In Review"
  | "Scheduled"
  | "Proposal Sent"
  | "Archived";

export type ProjectComplexity = "Growth MVP" | "Enterprise Scale" | "Mission-Critical";
export type DeliveryVelocity = "Standard" | "Accelerated";

export interface ConsultationRecord {
  id: string;
  referenceCode: string;
  fullName: string;
  email: string;
  company: string;
  phone: string;
  services: string[];
  complexity: ProjectComplexity;
  velocity: DeliveryVelocity;
  estimatedBudgetRange: string;
  estimatedTimeline: string;
  projectBrief: string;
  source: "Consultation Form" | "Live Desk Quick Brief" | "Modal Booking";
  status: ConsultationStatus;
  createdAt: string;
  notes?: string;
}

export interface ConnectLnDatabase {
  caseStudies: CaseStudy[];
  consultations: ConsultationRecord[];
}
