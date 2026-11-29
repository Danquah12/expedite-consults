export type SeverityLevel = "Critical" | "High" | "Medium" | "Pass";

export interface AssessmentFinding {
  id: string;
  label: string;
  severity: SeverityLevel;
  recommendation: string;
}

export interface ControlDefinition {
  id: string;
  title: string;
  description: string;
  category: "Identity & Access" | "Infrastructure" | "Privacy & Compliance" | "AppSec & Ops";
  weight: number;
  missingSeverity: Exclude<SeverityLevel, "Pass">;
  missingLabel: string;
  passLabel: string;
  remediationHint: string;
}

export interface AssessmentRecord {
  id: string;
  organizationName: string;
  email?: string;
  controls: Record<string, boolean>;
  score: number;
  statusBadge: "Critical Exposure" | "Action Needed" | "Moderate Risk" | "Strong Posture";
  findings: AssessmentFinding[];
  nextStep: string;
  createdAt: string;
}

export interface SecurityService {
  slug: string;
  title: string;
  shortDescription: string;
  fullDescription: string;
  iconKey: "shield" | "crosshair" | "badge" | "scale" | "bolt" | "code";
  timeline: string;
  standards: string[];
  deliverables: string[];
}

export interface AdvisoryArticle {
  id: string;
  slug: string;
  title: string;
  category: "GDPR & CCPA" | "VAPT & AppSec" | "Cloud & DevSecOps" | "Incident Response";
  publishedAt: string;
  readTime: string;
  author: string;
  authorRole: string;
  severityTag: SeverityLevel;
  summary: string;
  keyTakeaways: string[];
  sections: {
    heading: string;
    body: string;
  }[];
  remediationChecklist: string[];
}

export interface CareerOpening {
  id: string;
  title: string;
  department: "Security Testing" | "Engineering" | "GRC & Compliance";
  location: string;
  experience: string;
  compensation: string;
  summary: string;
  responsibilities: string[];
  requirements: string[];
}

export interface CareerApplication {
  id: string;
  roleId: string;
  roleTitle: string;
  fullName: string;
  email: string;
  phone: string;
  linkedinUrl: string;
  portfolioUrl?: string;
  note: string;
  submittedAt: string;
}

export interface ConsultationRequest {
  id: string;
  name: string;
  email: string;
  company: string;
  phone: string;
  serviceFocus: string;
  urgency: "Standard" | "Urgent Incident";
  message: string;
  status: "Scheduled" | "Triaged" | "New";
  createdAt: string;
}

export interface ConnectLnShieldStoreData {
  services: SecurityService[];
  assessments: AssessmentRecord[];
  articles: AdvisoryArticle[];
  careers: CareerOpening[];
  applications: CareerApplication[];
  consultations: ConsultationRequest[];
}

export type SecurityHeaderName =
  | "strict-transport-security"
  | "content-security-policy"
  | "x-frame-options"
  | "x-content-type-options"
  | "referrer-policy"
  | "permissions-policy";

export interface SecurityHeaderResult {
  name: SecurityHeaderName;
  label: string;
  present: boolean;
  value: string | null;
}

export interface TlsInspectionResult {
  available: boolean;
  issuer: string | null;
  subject: string | null;
  protocol: string | null;
  validFrom: string | null;
  validTo: string | null;
  daysRemaining: number | null;
  authorized: boolean;
  authorizationError: string | null;
}

export interface DnsInspectionResult {
  spf: {
    present: boolean;
    record: string | null;
  };
  dmarc: {
    present: boolean;
    policy: string | null;
    record: string | null;
  };
  mx: {
    present: boolean;
    hosts: { exchange: string; priority: number }[];
  };
}

export type ScanFindingStatus = "pass" | "warn" | "fail";

export interface ScanFinding {
  id: string;
  category: "HTTPS & Headers" | "TLS Certificate" | "DNS & Email Auth";
  title: string;
  status: ScanFindingStatus;
  detail: string;
  recommendation?: string;
}

export type ScanGrade = "A+" | "A" | "B" | "C" | "D" | "F";

export interface LiveScanResponse {
  ok: true;
  source: "LIVE_SCAN";
  domain: string;
  scannedAt: string;
  score: number;
  grade: ScanGrade;
  httpStatus: number | null;
  latencyMs: number;
  headers: SecurityHeaderResult[];
  tls: TlsInspectionResult;
  dns: DnsInspectionResult;
  findings: ScanFinding[];
}

export interface CisaKevVulnerability {
  cveID: string;
  vendorProject: string;
  product: string;
  vulnerabilityName: string;
  dateAdded: string;
  dueDate: string;
  shortDescription: string;
}

export interface ThreatsFeedResponse {
  ok: true;
  source: "CISA_KEV_LIVE";
  catalogVersion: string;
  dateReleased: string;
  totalCount: number;
  recentCves: CisaKevVulnerability[];
}
