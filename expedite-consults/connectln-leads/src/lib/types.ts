export type LeadSource = "Google Maps" | "LinkedIn" | "Yelp" | "Clutch";

export type PipelineStatus = "New" | "Contacted" | "Proposal Sent" | "Won";

export type TaskPriority = "High" | "Medium" | "Low";

export type DiscoveryDataSource = "OSM_LIVE" | "CURATED";

export type AuditSource = "LIVE_AUDIT" | "FALLBACK";

export interface MxRecordInfo {
  exchange: string;
  priority: number;
}

export interface DiscoveredLead {
  id: string;
  businessName: string;
  category: string;
  address: string;
  city: string;
  phone: string;
  website: string | null;
  hasWebsite: boolean;
  rating: number;
  reviewCount: number;
  leadScore: number;
  recommendedService: string;
  serviceSublabel: "General Digital Upgrade" | "Business appears active and growing";
  instagramHandle: string;
  source: LeadSource;
  queryTag: string;
  isLive?: boolean;
  dataSource?: DiscoveryDataSource;
}

export interface TechAuditReport {
  analyzedAt: string;
  cmsPlatform: string;
  mobileScore: number;
  seoScore: number;
  sslEnabled: boolean;
  hasGoogleAnalytics: boolean;
  hasMetaPixel: boolean;
  hasSchemaMarkup: boolean;
  detectedTools: string[];
  criticalGaps: string[];
  recommendedPitch: string;
  estimatedDealValue: string;
  auditSource?: AuditSource;
  domain?: string;
  title?: string | null;
  description?: string | null;
  httpStatus?: number | null;
  latencyMs?: number | null;
  techStack?: string[];
  mxRecords?: MxRecordInfo[];
  mailProvider?: string | null;
  hasSpf?: boolean;
  hasDmarc?: boolean;
  score?: number;
  recommendations?: string[];
}

export interface CrmLead extends DiscoveredLead {
  status: PipelineStatus;
  followUpDate: string;
  assignedTo: string;
  callNotes: string;
  savedAt: string;
  techAudit?: TechAuditReport | null;
}

export interface CrmList {
  id: string;
  name: string;
  createdAt: string;
  leads: CrmLead[];
}

export interface FollowUpTask {
  id: string;
  title: string;
  businessName: string;
  listName: string;
  dueDate: string;
  dueTime: string;
  priority: TaskPriority;
  assignedTo: string;
  completed: boolean;
  notes: string;
  createdAt: string;
}

export interface TeamMember {
  id: string;
  name: string;
  email: string;
  role: "Super Admin" | "Account Executive" | "SDR" | "Growth Strategist";
  monthlyQuota: number;
  wonDeals: number;
  status: "Active" | "Invited";
  avatarColor: string;
  joinedAt: string;
}

export interface AccessRequest {
  id: string;
  name: string;
  email: string;
  company: string;
  createdAt: string;
}

export interface ConnectLnDatabase {
  users: { email: string; name: string; role: string }[];
  discoveredLeads: DiscoveredLead[];
  crmLists: CrmList[];
  tasks: FollowUpTask[];
  team: TeamMember[];
  accessRequests: AccessRequest[];
}
