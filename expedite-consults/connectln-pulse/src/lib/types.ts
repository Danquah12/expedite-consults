export type SiteStatus = "up" | "degraded" | "down";

export type CheckSource = "LIVE_CHECK" | "SEED";

export interface BrokenLinkDetail {
  path: string;
  statusCode: number;
  sourcePage: string;
}

export interface SiteMonitor {
  id: string;
  url: string;
  sublabel: string;
  projectTag: string;
  status: SiteStatus;
  httpStatus?: number | null;
  checkSource?: CheckSource;
  latencyMs: number;
  uptime24h: number;
  uptime30d: number;
  sslDaysRemaining: number;
  sslDaysLeft?: number | null;
  sslIssuer: string;
  sslValidTo?: string | null;
  lastError?: string | null;
  speedScore: number;
  seoScore: number;
  a11yScore: number;
  brokenLinksCount: number;
  brokenLinks: BrokenLinkDetail[];
  recommendations: string[];
  lastCheckedAt: string;
  latencyHistory: number[];
}

export interface DomainRecord {
  id: string;
  domain: string;
  expiresAt: string;
  daysRemaining: number;
  registrar: string;
  dnsHost: string;
  autoRenew: boolean;
  linkedSiteCount: number;
  checkSource?: CheckSource;
  aRecords?: string[];
  mxRecords?: string[];
  nsRecords?: string[];
  sslDaysLeft?: number | null;
  sslIssuer?: string | null;
  sslValidTo?: string | null;
  lastVerifiedAt?: string | null;
}

export type ProjectStage = "Discovery" | "Building" | "QA & Audit" | "Live";

export interface StudioProject {
  id: string;
  name: string;
  client: string;
  domainUrl: string;
  stage: ProjectStage;
  progress: number;
  launchReadiness: "Ready" | "Needs Fixes" | "In Progress";
  lead: string;
  targetLaunch: string;
  summary: string;
}

export interface DailyLogEntry {
  id: string;
  date: string;
  author: string;
  category: "Ship" | "Fix" | "Infra" | "Client";
  project: string;
  summary: string;
  impactMetric?: string;
  createdAt: string;
}

export type TaskPriority = "Urgent" | "High" | "Medium" | "Low";
export type TaskStatus = "Todo" | "In Progress" | "Blocked" | "Done";

export interface TrackerTask {
  id: string;
  title: string;
  project: string;
  priority: TaskPriority;
  status: TaskStatus;
  dueDate: string;
  assignee: string;
}

export type ProspectStage = "New Lead" | "Outreach Sent" | "Audit Call" | "Proposal" | "Won";

export interface ProspectLead {
  id: string;
  company: string;
  contactName: string;
  website: string;
  stage: ProspectStage;
  dealValueUsd: number;
  auditNote: string;
  nextFollowUp: string;
}

export interface MarketingCampaign {
  id: string;
  name: string;
  channel: "LinkedIn" | "Cold Email" | "SEO Content" | "Product Hunt" | "Referral";
  status: "Active" | "Paused" | "Scheduled";
  leadsGenerated: number;
  conversionRate: number;
  monthlySpendUsd: number;
  targetAudience: string;
}

export interface AdminSettings {
  latencyAlertMs: number;
  uptimeAlertThreshold: number;
  sslWarningDays: number;
  pingIntervalSeconds: number;
  slackWebhookUrl: string;
  pagerEmail: string;
  autoAuditBrokenLinks: boolean;
}

export interface NotificationItem {
  id: string;
  title: string;
  detail: string;
  severity: "critical" | "warning" | "info";
  timestamp: string;
  read: boolean;
  href: string;
}

export interface ConnectLnDatabase {
  sites: SiteMonitor[];
  domains: DomainRecord[];
  projects: StudioProject[];
  logs: DailyLogEntry[];
  tasks: TrackerTask[];
  prospects: ProspectLead[];
  campaigns: MarketingCampaign[];
  admin: AdminSettings;
  notifications: NotificationItem[];
  lastGlobalCheckAt: string;
}
