import fs from "fs";
import path from "path";
import os from "os";
import type { ConnectLnStore, Job, CandidateApplication, AuditRequest } from "./types";

const SEED_DATA: ConnectLnStore = {
  jobs: [],
  applications: [
    {
      id: "app-01",
      jobId: "job-01",
      jobTitle: "Principal Distributed Systems Architect",
      company: "FinStack Clearing Corp.",
      candidateName: "Marcus Vance",
      candidateEmail: "candidate@connectln.app",
      candidatePhone: "+1 (415) 728-4490",
      currentCity: "San Francisco, CA",
      currentCompUsd: 235000,
      expectedCompUsd: 280000,
      experienceYears: 12,
      noticePeriodDays: 14,
      equitySignOnRequested: true,
      resumeSummary:
        "12+ years scaling real-time payment switches and high-throughput Go/Rust microservices. Led an 18-engineer clearing platform group at a Series D fintech; reduced settlement p99 latency by 44%.",
      linkedinUrl: "https://linkedin.com/in/marcusvance-arch",
      skills: ["Go", "Rust", "Kafka", "PostgreSQL", "FedNow / ACH"],
      stage: "Technical Interview",
      notes: "Cleared Principal Architect system design round with strong feedback on idempotency & ledger partitioning. Final CTO panel scheduled.",
      appliedAt: "2026-11-19T10:15:00Z",
      updatedAt: "2026-11-24T11:30:00Z",
    },
    {
      id: "app-02",
      jobId: "job-03",
      jobTitle: "Staff Frontend Platform Engineer",
      company: "PayBridge Treasury",
      candidateName: "Marcus Vance",
      candidateEmail: "candidate@connectln.app",
      candidatePhone: "+1 (415) 728-4490",
      currentCity: "San Francisco, CA",
      currentCompUsd: 235000,
      expectedCompUsd: 245000,
      experienceYears: 12,
      noticePeriodDays: 14,
      equitySignOnRequested: true,
      resumeSummary:
        "Full-stack staff architect with deep React/TypeScript platform experience alongside distributed financial systems.",
      linkedinUrl: "https://linkedin.com/in/marcusvance-arch",
      skills: ["React 19", "TypeScript", "Next.js", "Design Systems"],
      stage: "Screening",
      notes: "Recruiter screening completed; evaluating New York Hybrid relocation package vs San Francisco remote flexibility.",
      appliedAt: "2026-11-21T16:00:00Z",
      updatedAt: "2026-11-23T09:45:00Z",
    },
    {
      id: "app-03",
      jobId: "job-06",
      jobTitle: "Staff Cloud & FinOps Infrastructure Lead",
      company: "GridScale Cloud",
      candidateName: "Marcus Vance",
      candidateEmail: "candidate@connectln.app",
      candidatePhone: "+1 (415) 728-4490",
      currentCity: "San Francisco, CA",
      currentCompUsd: 205000,
      expectedCompUsd: 230000,
      experienceYears: 10,
      noticePeriodDays: 14,
      equitySignOnRequested: false,
      resumeSummary:
        "Kubernetes & AWS FinOps specialist managing 250+ production clusters across us-west-2, us-east-1, and eu-central-1.",
      linkedinUrl: "https://linkedin.com/in/marcusvance-arch",
      skills: ["Kubernetes", "Terraform", "AWS", "FinOps"],
      stage: "Offer",
      notes: "Offer extended at $225,000 base + $45,000/yr RSU grant + $20,000 sign-on bonus. Awaiting signed acceptance.",
      appliedAt: "2026-11-12T11:20:00Z",
      updatedAt: "2026-11-25T15:10:00Z",
    },
    {
      id: "app-04",
      jobId: "job-02",
      jobTitle: "VP of Engineering",
      company: "NovaCloud Enterprise",
      candidateName: "Elena Rostova",
      candidateEmail: "elena.rostova@execsearch.com",
      candidatePhone: "+1 (212) 604-8821",
      currentCity: "New York, NY",
      currentCompUsd: 310000,
      expectedCompUsd: 360000,
      experienceYears: 16,
      noticePeriodDays: 30,
      equitySignOnRequested: true,
      resumeSummary:
        "Former SVP Engineering at an enterprise SaaS leader; scaled a 160-engineer global R&D organization across New York and London over 5 years.",
      linkedinUrl: "https://linkedin.com/in/elenarostova-vp",
      skills: ["Engineering Leadership", "B2B SaaS Scaling", "Org Design", "Cloud Native"],
      stage: "Technical Interview",
      notes: "CEO & Board executive alignment round completed positively; partner reference checks in progress.",
      appliedAt: "2026-11-17T08:45:00Z",
      updatedAt: "2026-11-24T17:00:00Z",
    },
    {
      id: "app-05",
      jobId: "job-04",
      jobTitle: "Director of Global HR Compliance",
      company: "VerveHealth Diagnostics",
      candidateName: "Jordan Mercer",
      candidateEmail: "jordan.mercer@peopleops.com",
      candidatePhone: "+1 (617) 412-9034",
      currentCity: "Boston, MA",
      currentCompUsd: 162000,
      expectedCompUsd: 195000,
      experienceYears: 10,
      noticePeriodDays: 14,
      equitySignOnRequested: false,
      resumeSummary:
        "SHRM-SCP certified employment compliance director overseeing FLSA, EEOC, ERISA 401(k), and GDPR/CCPA workforce privacy across 1,400 US and EU staff.",
      linkedinUrl: "https://linkedin.com/in/jordanmercer-hr",
      skills: ["FLSA & EEOC", "ERISA / 401(k)", "GDPR / CCPA Privacy", "Multi-State EOR"],
      stage: "Offer",
      notes: "Final CHRO & General Counsel panel cleared. Preparing formal offer letter with RSU equity grant.",
      appliedAt: "2026-11-18T13:10:00Z",
      updatedAt: "2026-11-25T10:20:00Z",
    },
    {
      id: "app-06",
      jobId: "job-07",
      jobTitle: "Director of Applied AI & GenAI Systems",
      company: "Kinetix Intelligence",
      candidateName: "Dr. Claire Takahashi",
      candidateEmail: "claire.takahashi@ailabs.io",
      candidatePhone: "+1 (650) 881-3349",
      currentCity: "San Francisco, CA",
      currentCompUsd: 260000,
      expectedCompUsd: 315000,
      experienceYears: 12,
      noticePeriodDays: 21,
      equitySignOnRequested: true,
      resumeSummary:
        "PhD in Machine Learning (Stanford) with 12 years building production RAG/LLM pipelines and enterprise risk intelligence models.",
      linkedinUrl: "https://linkedin.com/in/clairetakahashi-ai",
      skills: ["LLM Systems", "RAG", "PyTorch", "MLOps"],
      stage: "Applied",
      notes: "New profile received via ConnectLn Talent Advisory executive referral desk; shortlisted for partner review.",
      appliedAt: "2026-11-25T09:05:00Z",
      updatedAt: "2026-11-25T09:05:00Z",
    },
  ],
  audits: [
    {
      id: "aud-01",
      companyName: "PulseCart Supply Systems Inc.",
      contactName: "David Sterling",
      contactEmail: "d.sterling@pulsecart.com",
      phone: "+1 (415) 555-0192",
      employeeCount: "50-200",
      city: "San Francisco, CA",
      complianceScore: 68,
      answers: {
        flsaStatus: "compliant",
        eeocStatus: "partial",
        erisaStatus: "compliant",
        multiStateEorStatus: "partial",
        dataPrivacyStatus: "non-compliant",
      },
      riskFlags: [
        "State-mandated anti-harassment training overdue in CA & NY jurisdictions",
        "Multi-state remote employee tax nexus & EOR registration gaps in 3 states",
        "Missing CCPA / GDPR employee data retention and DSAR processing notice",
      ],
      status: "Scheduled",
      submittedAt: "2026-11-20T11:30:00Z",
    },
    {
      id: "aud-02",
      companyName: "ZetaForge AI Corp.",
      contactName: "Hannah Lindqvist",
      contactEmail: "hannah@zetaforge.ai",
      phone: "+1 (212) 555-0148",
      employeeCount: "20-49",
      city: "New York, NY",
      complianceScore: 84,
      answers: {
        flsaStatus: "compliant",
        eeocStatus: "compliant",
        erisaStatus: "partial",
        multiStateEorStatus: "partial",
        dataPrivacyStatus: "compliant",
      },
      riskFlags: [
        "401(k) ERISA Form 5500 & non-discrimination testing schedule needs annual fiduciary review",
        "UK/EU contractor engagements require EOR conversion assessment",
      ],
      status: "Completed",
      submittedAt: "2026-11-15T14:20:00Z",
    },
  ],
};

function getDataFilePath(): string {
  const localDir = path.join(process.cwd(), ".data");
  const localFile = path.join(localDir, "connectln-talent.json");
  try {
    if (!fs.existsSync(localDir)) {
      fs.mkdirSync(localDir, { recursive: true });
    }
    fs.accessSync(localDir, fs.constants.W_OK);
    return localFile;
  } catch {
    return path.join(os.tmpdir(), "connectln-talent.json");
  }
}

function cloneSeed(): ConnectLnStore {
  return JSON.parse(JSON.stringify(SEED_DATA)) as ConnectLnStore;
}

export function readStore(): ConnectLnStore {
  const filePath = getDataFilePath();
  try {
    if (!fs.existsSync(filePath)) {
      const initial = cloneSeed();
      fs.writeFileSync(filePath, JSON.stringify(initial, null, 2), "utf-8");
      return initial;
    }
    const raw = fs.readFileSync(filePath, "utf-8");
    const parsed = JSON.parse(raw) as Partial<ConnectLnStore>;
    const legacyFakeIds = /^job-0[1-9]$|^job-10$/;
    const filteredJobs = Array.isArray(parsed.jobs)
      ? parsed.jobs.filter((j) => !legacyFakeIds.test(j.id))
      : [];
    return {
      jobs: filteredJobs,
      applications: Array.isArray(parsed.applications) ? parsed.applications : cloneSeed().applications,
      audits: Array.isArray(parsed.audits) ? parsed.audits : cloneSeed().audits,
    };
  } catch {
    return cloneSeed();
  }
}

export function writeStore(store: ConnectLnStore): void {
  const filePath = getDataFilePath();
  try {
    const dir = path.dirname(filePath);
    if (!fs.existsSync(dir)) {
      fs.mkdirSync(dir, { recursive: true });
    }
    fs.writeFileSync(filePath, JSON.stringify(store, null, 2), "utf-8");
  } catch {
    const fallbackPath = path.join(os.tmpdir(), "connectln-talent.json");
    fs.writeFileSync(fallbackPath, JSON.stringify(store, null, 2), "utf-8");
  }
}

export function addJob(job: Job): Job {
  const store = readStore();
  store.jobs.unshift(job);
  writeStore(store);
  return job;
}

export function addApplication(application: CandidateApplication): CandidateApplication {
  const store = readStore();
  store.applications.unshift(application);
  writeStore(store);
  return application;
}

export function updateApplication(
  id: string,
  updates: Partial<Pick<CandidateApplication, "stage" | "notes">>
): CandidateApplication | null {
  const store = readStore();
  const idx = store.applications.findIndex((a) => a.id === id);
  if (idx === -1) return null;
  store.applications[idx] = {
    ...store.applications[idx],
    ...updates,
    updatedAt: new Date().toISOString(),
  };
  writeStore(store);
  return store.applications[idx];
}

export function addAudit(audit: AuditRequest): AuditRequest {
  const store = readStore();
  store.audits.unshift(audit);
  writeStore(store);
  return audit;
}
