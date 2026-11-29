export type WorkMode = "Remote" | "Hybrid" | "Onsite";

export type ApplicationStage =
  | "Applied"
  | "Screening"
  | "Technical Interview"
  | "Offer"
  | "Hired"
  | "Rejected";

export const APPLICATION_STAGES: ApplicationStage[] = [
  "Applied",
  "Screening",
  "Technical Interview",
  "Offer",
  "Hired",
  "Rejected",
];

export const ACTIVE_PIPELINE_STAGES: ApplicationStage[] = [
  "Applied",
  "Screening",
  "Technical Interview",
  "Offer",
  "Hired",
];

export interface Job {
  id: string;
  title: string;
  company: string;
  department: string;
  location: string;
  workMode: WorkMode;
  experienceMin: number;
  experienceMax: number;
  salaryMinUsd: number;
  salaryMaxUsd: number;
  equitySignOnAvailable: boolean;
  urgent: boolean;
  skills: string[];
  description: string;
  responsibilities: string[];
  postedAt: string;
  status: "Active" | "Paused" | "Closed";
  applyUrl?: string;
  source?: string;
  salaryDisclosed?: boolean;
  companyLogo?: string;
  isLive?: boolean;
}

export interface CandidateApplication {
  id: string;
  jobId: string;
  jobTitle: string;
  company: string;
  candidateName: string;
  candidateEmail: string;
  candidatePhone: string;
  currentCity: string;
  currentCompUsd: number;
  expectedCompUsd: number;
  experienceYears: number;
  noticePeriodDays: number;
  equitySignOnRequested: boolean;
  resumeSummary: string;
  linkedinUrl: string;
  skills: string[];
  stage: ApplicationStage;
  notes: string;
  appliedAt: string;
  updatedAt: string;
}

export interface AuditAnswers {
  flsaStatus: "compliant" | "partial" | "non-compliant" | "not-applicable";
  eeocStatus: "compliant" | "partial" | "non-compliant" | "not-applicable";
  erisaStatus: "compliant" | "partial" | "non-compliant" | "not-applicable";
  multiStateEorStatus: "compliant" | "partial" | "non-compliant";
  dataPrivacyStatus: "compliant" | "partial" | "non-compliant";
}

export interface AuditRequest {
  id: string;
  companyName: string;
  contactName: string;
  contactEmail: string;
  phone: string;
  employeeCount: string;
  city: string;
  complianceScore: number;
  answers: AuditAnswers;
  riskFlags: string[];
  status: "Pending Review" | "Scheduled" | "Completed";
  submittedAt: string;
}

export interface ConnectLnStore {
  jobs: Job[];
  applications: CandidateApplication[];
  audits: AuditRequest[];
}

export function formatUsd(amount: number): string {
  return new Intl.NumberFormat("en-US", {
    style: "currency",
    currency: "USD",
    maximumFractionDigits: 0,
  }).format(amount);
}

export function formatUsdRange(min: number, max: number): string {
  if (min <= 0 && max <= 0) {
    return "Compensation on Employer Site";
  }
  if (min <= 0 || max <= 0) {
    return formatUsd(Math.max(min, max));
  }
  if (min === max) {
    return formatUsd(min);
  }
  return `${formatUsd(min)} – ${formatUsd(max)}`;
}
