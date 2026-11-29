import { promises as fs } from "fs";
import os from "os";
import path from "path";
import { evaluateAssessment } from "./assessment-engine";
import {
  AdvisoryArticle,
  AssessmentRecord,
  CareerOpening,
  ConnectLnShieldStoreData,
  ConsultationRequest,
  SecurityService,
} from "./types";

const PRIMARY_DATA_DIR = path.join(process.cwd(), ".data");
const PRIMARY_FILE = path.join(PRIMARY_DATA_DIR, "connectln-shield.json");
const FALLBACK_FILE = path.join(os.tmpdir(), "connectln-shield.json");

const SEED_SERVICES: SecurityService[] = [
  {
    slug: "managed-cyber-security",
    title: "Managed Cyber Security",
    shortDescription: "Ongoing 24/7 protection for your endpoints, network, email and cloud.",
    fullDescription:
      "24/7 continuous SOC monitoring, managed EDR, cloud posture hardening, and email security operations engineered for fast-growing US and global enterprises.",
    iconKey: "shield",
    timeline: "Onboarding in 5–7 business days",
    standards: ["SOC 2 Type II", "NIST CSF 2.0", "CIS Benchmarks", "Zero-Trust Access"],
    deliverables: [
      "Managed Endpoint Detection & Response (EDR) across laptops and servers",
      "Cloud Security Posture Management (AWS, Azure, GCP) with weekly drift alerts",
      "Microsoft 365 & Google Workspace phishing, DMARC & FIDO2 MFA enforcement",
      "Monthly executive posture summary and prioritised remediation queue",
    ],
  },
  {
    slug: "penetration-testing-vapt",
    title: "Penetration Testing & VAPT",
    shortDescription:
      "Manual, attacker-minded testing of your applications, APIs and cloud infrastructure.",
    fullDescription:
      "Human-led offensive security testing that uncovers business logic flaws, broken authorization (IDOR/BOLA), payment bypasses, and cloud privilege escalation automated scanners miss.",
    iconKey: "crosshair",
    timeline: "1–3 weeks per engagement + free re-test",
    standards: ["OWASP ASVS", "OWASP API Top 10", "PTES", "SOC 2 & PCI DSS Attestation"],
    deliverables: [
      "Web, mobile (iOS/Android), REST/GraphQL API and cloud infrastructure VAPT",
      "Proof-of-concept exploit walkthroughs & developer reproduction steps",
      "Executive risk summary + developer-ready Linear/Jira ticket payloads",
      "Complimentary verification re-test within 45 days of remediation",
    ],
  },
  {
    slug: "security-compliance-audit",
    title: "Security Compliance & Audit",
    shortDescription: "Get audit-ready for SOC 2 Type II, HIPAA, ISO 27001 and PCI DSS.",
    fullDescription:
      "Pragmatic gap analysis, policy drafting, technical control implementation, and evidence automation so enterprise buyers and external CPA/ISO auditors sign off without slowing engineering down.",
    iconKey: "badge",
    timeline: "6–12 weeks to audit readiness",
    standards: ["SOC 2 Type I & II", "HIPAA Security Rule", "ISO/IEC 27001:2022", "PCI DSS v4.0"],
    deliverables: [
      "Control gap assessment mapped directly to your production cloud & CI/CD stack",
      "Tailored ISMS policies, incident runbooks, BAA templates, and risk register",
      "Hands-on technical remediation guidance for AWS/GCP IAM and Kubernetes",
      "Mock audit review and direct coordination with AICPA/ISO certification auditors",
    ],
  },
  {
    slug: "gdpr-ccpa-privacy-compliance",
    title: "GDPR & CCPA Privacy Compliance",
    shortDescription:
      "Practical compliance for US state privacy laws (CCPA/CPRA) and global GDPR obligations.",
    fullDescription:
      "End-to-end readiness for CCPA/CPRA and EU/UK GDPR—helping product, legal, and engineering teams map personal data flows, deploy compliant consent managers, and automate DSARs.",
    iconKey: "scale",
    timeline: "3–6 weeks readiness sprint",
    standards: ["CCPA / CPRA", "EU & UK GDPR", "72-Hour Breach Readiness"],
    deliverables: [
      "Personal data discovery & data-flow mapping across apps, DBs & subprocessors",
      "GDPR & CCPA-compliant privacy notice, opt-out, and consent UI/API blueprints",
      "Automated Data Subject Access Request (DSAR) & deletion workflow setup",
      "Data Processing Addendum (DPA) safeguards & breach notification playbook",
    ],
  },
  {
    slug: "incident-response",
    title: "Incident Response",
    shortDescription:
      "Containment, root-cause forensics and recovery when an attack happens.",
    fullDescription:
      "Rapid-deployment incident containment for ransomware, compromised cloud credentials, business email compromise, or production breaches—available via our ConnectLn 24/7 SOC hotline +1 (415) 555-0199.",
    iconKey: "bolt",
    timeline: "Immediate triage (< 30 mins response)",
    standards: ["NIST SP 800-61", "SEC 4-Day & GDPR 72-Hour Reporting", "Forensic Chain of Custody"],
    deliverables: [
      "Immediate containment of compromised accounts, hosts, and API tokens",
      "Log timeline reconstruction & root-cause forensic investigation",
      "Clean recovery verification & hardening against re-entry",
      "Regulatory notification support (SEC, HHS/OCR, State AGs, GDPR) & post-incident report",
    ],
  },
  {
    slug: "devsecops-secure-code-review",
    title: "DevSecOps & Secure Code Review",
    shortDescription: "Catch vulnerabilities in your CI/CD pipelines before production.",
    fullDescription:
      "Embed security directly into GitHub Actions, GitLab CI, and engineering workflows alongside manual line-by-line secure code reviews for critical auth, billing, and cryptography modules.",
    iconKey: "code",
    timeline: "2-week pipeline hardening or sprint retainer",
    standards: ["OWASP SAMM", "SLSA Supply Chain", "CWE Top 25", "PCI DSS Secure Coding"],
    deliverables: [
      "Manual line-by-line review of authentication, multi-tenancy, and payment code",
      "Zero-noise SAST, secret detection, container scanning, and SBOM CI gates",
      "Hardened Dockerfiles, Kubernetes manifests, and Terraform IaC templates",
      "Developer security pairing & secure coding workshops tailored to your stack",
    ],
  },
];

const SEED_ARTICLES: AdvisoryArticle[] = [
  {
    id: "art-gdpr-ccpa-2026",
    slug: "gdpr-ccpa-engineering-checklist-us-global-saas",
    title: "GDPR & CCPA/CPRA Engineering Checklist: What SaaS Teams Must Build Now",
    category: "GDPR & CCPA",
    publishedAt: "2026-11-12",
    readTime: "7 min read",
    author: "Elena Vance",
    authorRole: "Principal Security Architect, ConnectLn Shield",
    severityTag: "High",
    summary:
      "Translating US state privacy laws (CCPA/CPRA) and global GDPR obligations into concrete database schemas, consent ledgers, retention TTLs, and DSAR pipelines.",
    keyTakeaways: [
      "Dark-pattern cookie banners and bundled consent are non-compliant—opt-out signals like Global Privacy Control (GPC) must be honored automatically.",
      "Maintain an immutable Consent & Preference Ledger recording timestamp, policy version, jurisdiction, and revocation events.",
      "Automated deletion workflows must purge personal data across warehouses, backups, or cryptographic key-shredding indexes within statutory windows.",
    ],
    sections: [
      {
        heading: "1. Honor Global Privacy Control (GPC) & granular consent",
        body: "Most web apps store a single boolean `accepted_terms = true`. Under CCPA/CPRA and GDPR, engineering teams must detect browser `Sec-GPC: 1` headers, display clear notice at collection, and persist versioned consent artifacts that can be audited by enterprise buyers and regulators.",
      },
      {
        heading: "2. Map shadow PII in logs, analytics & third-party webhooks",
        body: "During VAPT engagements for San Francisco and New York SaaS teams, we routinely discover SSN fragments, phone numbers, and customer emails leaking into application debug logs, APM traces, and unencrypted S3 exports. Mask PII at the logger middleware layer before it ever reaches external sinks.",
      },
      {
        heading: "3. Prepare for the 72-hour GDPR & 4-day SEC breach window",
        body: "When an incident occurs, engineering teams lose critical hours figuring out which tenant tables and jurisdictions were affected. Pre-build database audit trails and incident severity matrices so legal and security leaders can notify within statutory timelines.",
      },
    ],
    remediationChecklist: [
      "Audit all APIs, warehouses, and SaaS subprocessors for undocumented PII/PHI",
      "Implement versioned Consent Ledger with automatic Global Privacy Control (GPC) support",
      "Scrub PII from application logs, Sentry/Datadog payloads, and staging snapshots",
      "Publish privacy request portal & automated DSAR export/deletion pipeline",
    ],
  },
  {
    id: "art-exposed-admin",
    slug: "why-exposed-admin-panels-remain-top-ransomware-entry",
    title: "Exposed Admin Panels & Missing MFA: Anatomy of 70% of Mid-Market Breaches",
    category: "Incident Response",
    publishedAt: "2026-10-28",
    readTime: "5 min read",
    author: "Marcus Sterling",
    authorRole: "Head of Incident Response, ConnectLn Shield",
    severityTag: "Critical",
    summary:
      "How internet-facing `/admin` portals, stale staging subdomains, and single-factor email logins turn routine credential stuffing into full infrastructure takeover.",
    keyTakeaways: [
      "Automated scanners discover newly deployed admin interfaces on public IPs within 18 minutes.",
      "Enforcing VPN or Zero-Trust SSO in front of internal panels eliminates 90%+ of opportunistic attacks.",
      "Immutable, offline-tested backups are the deciding factor between a 4-hour recovery and a multi-week outage.",
    ],
    sections: [
      {
        heading: "The 15-minute exposure window",
        body: "In three recent incident response engagements, attackers gained initial access not via zero-days, but through forgotten database admin interfaces (pgAdmin, Retool self-hosted, or custom Django/Next.js admin panels) left reachable on port 443 without IP allowlisting.",
      },
      {
        heading: "Why MFA on email comes before everything else",
        body: "Once an attacker compromises a single executive or IT admin mailbox lacking MFA, they trigger password resets across cloud providers, domain registrars, and payment dashboards. Enabling FIDO2 hardware keys or authenticator-app MFA blocks credential-stuffing immediately.",
      },
    ],
    remediationChecklist: [
      "Place every admin route, SSH port, and DB UI behind WireGuard/Tailscale or Zero-Trust SSO",
      "Audit all DNS subdomains for forgotten staging/UAT deployments",
      "Enforce FIDO2/app MFA with legacy IMAP/SMTP protocols disabled",
      "Verify backup restoration into an isolated sandbox every quarter for SOC 2 & HIPAA",
    ],
  },
  {
    id: "art-api-bola",
    slug: "securing-multi-tenant-apis-against-bola-idor",
    title: "Multi-Tenant API Security: Preventing BOLA & Privilege Escalation in Node & Go",
    category: "VAPT & AppSec",
    publishedAt: "2026-10-09",
    readTime: "6 min read",
    author: "David Chen",
    authorRole: "Lead Offensive Security Researcher, ConnectLn Shield",
    severityTag: "High",
    summary:
      "Why automated vulnerability scanners miss Broken Object Level Authorization (BOLA) and how to enforce tenant isolation at the repository layer.",
    keyTakeaways: [
      "Never trust `organizationId` or `userId` passed in request bodies or query parameters—derive tenant scope strictly from verified session claims.",
      "Centralize tenant scoping inside database query helpers rather than repeating `WHERE org_id = ?` in every controller.",
    ],
    sections: [
      {
        heading: "Where multi-tenant SaaS apps break",
        body: "During manual VAPT, the single highest-impact finding we report is cross-tenant data access via predictable UUIDs or numeric invoice IDs. Scanners see a valid `200 OK` response and move on; only contextual offensive testing catches cross-account leaks.",
      },
      {
        heading: "Architectural fix: Scoped Data Access Objects",
        body: "Design your backend repository layer so every query requires a `TenantContext` object created by authentication middleware. Without a valid `TenantContext`, TypeScript or Go refuses to compile the query.",
      },
    ],
    remediationChecklist: [
      "Require verified session tenant context on all resource-fetching queries",
      "Add automated integration tests asserting cross-tenant `403/404` responses",
      "Strip internal error stack traces and sensitive fields via explicit response DTOs",
    ],
  },
  {
    id: "art-dmarc-spoofing",
    slug: "closing-ceo-fraud-with-strict-dmarc-p-reject",
    title: "Stopping Vendor Invoice Fraud with Strict DMARC (p=reject) & BIMI",
    category: "Cloud & DevSecOps",
    publishedAt: "2026-09-21",
    readTime: "4 min read",
    author: "Claire Gallagher",
    authorRole: "Cloud Security Consultant, ConnectLn Shield",
    severityTag: "Medium",
    summary:
      "Moving safely from `p=none` monitoring to `p=reject` without breaking transactional emails from SendGrid, Postmark, or AWS SES.",
    keyTakeaways: [
      "Over 60% of mid-market enterprises have SPF records but leave DMARC on `p=none`, allowing executive and vendor domain spoofing.",
      "Roll out DMARC incrementally: `p=none` audit -> DKIM alignment on all SaaS senders -> `pct=25` quarantine -> `p=reject`.",
    ],
    sections: [
      {
        heading: "Why p=none gives false confidence",
        body: "Publishing `v=DMARC1; p=none;` only collects aggregate XML reports—it does not instruct receiving mail servers to block spoofed wire-transfer requests sent from your domain. Attackers regularly exploit this gap to target finance teams.",
      },
    ],
    remediationChecklist: [
      "Inventory all legitimate mail senders (M365/Google, CRM, billing, AWS SES)",
      "Configure custom DKIM selectors for every third-party mail tool",
      "Transition DMARC policy to `p=reject` after 14 days of clean aggregate reports",
    ],
  },
];

const SEED_CAREERS: CareerOpening[] = [
  {
    id: "role-senior-pentester",
    title: "Senior Penetration Tester (Web, API & Cloud)",
    department: "Security Testing",
    location: "New York, NY / Remote (US/Global)",
    experience: "3–6 years",
    compensation: "$160k – $195k",
    summary:
      "Lead manual attacker-minded VAPT engagements across enterprise SaaS platforms, fintech APIs, mobile apps, and AWS/GCP environments.",
    responsibilities: [
      "Execute deep manual penetration tests across web apps, REST/GraphQL APIs, iOS/Android, and cloud IAM.",
      "Write clear, developer-ready proof-of-concept reports and guide engineering teams through fixes.",
      "Contribute custom Nuclei templates, Burp extensions, and internal attack-path playbooks.",
    ],
    requirements: [
      "Proven track record in manual application & API pentesting (OSCP, BSCP, or CRTP preferred).",
      "Strong fluency in HTTP internals, OAuth/OIDC/JWT flaws, and cloud privilege escalation.",
      "Clear written communication for both CISOs, CTOs, and product engineers.",
    ],
  },
  {
    id: "role-sec-software-eng",
    title: "Senior Full-Stack Engineer (Security by Design)",
    department: "Engineering",
    location: "San Francisco, CA / Remote (US/Global)",
    experience: "4–7 years",
    compensation: "$175k – $210k",
    summary:
      "Architect and build high-assurance web platforms, privacy consent engines, and security tooling using TypeScript, Next.js, Go, and Postgres.",
    responsibilities: [
      "Build production software for ConnectLn Shield clients with threat modeling and secure defaults baked into every PR.",
      "Design zero-trust authentication, tenant-isolated APIs, and encrypted audit pipelines.",
      "Conduct peer secure code reviews and harden CI/CD release workflows.",
    ],
    requirements: [
      "Deep production expertise with TypeScript, React/Next.js, Node.js or Go, and PostgreSQL.",
      "Hands-on understanding of OWASP ASVS, cryptographic primitives, and cloud networking.",
      "Passion for clean architecture and pragmatic developer ergonomics.",
    ],
  },
  {
    id: "role-privacy-grc",
    title: "SOC 2, ISO 27001 & GDPR/CCPA Consultant",
    department: "GRC & Compliance",
    location: "Austin, TX / London, UK / Hybrid",
    experience: "3–5 years",
    compensation: "$130k – $165k",
    summary:
      "Help high-growth US and global enterprises achieve practical readiness for SOC 2 Type II, HIPAA, ISO 27001:2022, and GDPR/CCPA.",
    responsibilities: [
      "Lead data mapping workshops, privacy impact assessments, and consent architecture reviews.",
      "Partner with engineering leads to translate compliance controls into real cloud and app configurations.",
      "Guide clients cleanly through external SOC 2 Type II, HIPAA, and ISO 27001 audits.",
    ],
    requirements: [
      "ISO 27001 Lead Implementer/Auditor or CIPP/US & CIPP/E background with strong technical fluency.",
      "Deep familiarity with AICPA SOC 2 Trust Services Criteria, HIPAA, GDPR, and CCPA/CPRA.",
      "Ability to write concise, jargon-free policies engineers actually follow.",
    ],
  },
  {
    id: "role-devsecops",
    title: "Cloud & DevSecOps Security Engineer",
    department: "Engineering",
    location: "Remote (US/Global)",
    experience: "3–5 years",
    compensation: "$150k – $185k",
    summary:
      "Harden AWS/GCP/Kubernetes infrastructure and embed automated security gates into client CI/CD pipelines.",
    responsibilities: [
      "Audit and remediate Terraform, Kubernetes, IAM, and VPC architectures across client cloud accounts.",
      "Implement automated SAST, SCA, secret scanning, and SBOM pipelines with low false-positive rates.",
      "Support managed cyber security onboarding and centralized SIEM/EDR alerting.",
    ],
    requirements: [
      "Strong hands-on experience with AWS/GCP IAM, Terraform, Docker, and GitHub Actions/GitLab CI.",
      "Familiarity with Trivy, Semgrep, Falco, or Wiz/Prowler.",
    ],
  },
];

function createSeedAssessments(): AssessmentRecord[] {
  const first = evaluateAssessment(
    {
      admin_vpn: false,
      mfa_email: false,
      immutable_backups: true,
      dmarc_spf: false,
      vapt_annual: true,
      privacy_consent: true,
      cicd_sast: false,
      edr_logging: true,
    },
    "FinBridge Payments Corp",
    "cto@finbridge-demo.com"
  );

  const second = evaluateAssessment(
    {
      admin_vpn: true,
      mfa_email: true,
      immutable_backups: true,
      dmarc_spf: true,
      vapt_annual: true,
      privacy_consent: false,
      cicd_sast: true,
      edr_logging: true,
    },
    "Kestrel HealthTech Inc.",
    "security@kestrelhealth-demo.com"
  );

  return [
    {
      ...first,
      id: "asm-seed-01",
      createdAt: "2026-11-24T10:15:00.000Z",
    },
    {
      ...second,
      id: "asm-seed-02",
      createdAt: "2026-11-20T14:40:00.000Z",
    },
  ];
}

const SEED_CONSULTATIONS: ConsultationRequest[] = [
  {
    id: "con-seed-01",
    name: "Nathaniel Brooks",
    email: "nbrooks@meridianpay-demo.com",
    company: "Meridian Paystack North America",
    phone: "+1 (415) 555-0142",
    serviceFocus: "Penetration Testing & VAPT",
    urgency: "Standard",
    message:
      "Looking for a manual VAPT of our merchant onboarding APIs and dashboard ahead of SOC 2 Type II & PCI DSS partner review.",
    status: "Scheduled",
    createdAt: "2026-11-23T09:30:00.000Z",
  },
  {
    id: "con-seed-02",
    name: "Hannah Mercer",
    email: "hannah@cliniqgrid-demo.com",
    company: "CliniqGrid Health Systems",
    phone: "+1 (212) 555-0184",
    serviceFocus: "GDPR & CCPA Privacy Compliance",
    urgency: "Standard",
    message:
      "Need a HIPAA & GDPR/CCPA data-flow audit and consent architecture review for our patient portal across 120 clinics.",
    status: "Triaged",
    createdAt: "2026-11-21T16:10:00.000Z",
  },
];

function buildInitialStore(): ConnectLnShieldStoreData {
  return {
    services: SEED_SERVICES,
    assessments: createSeedAssessments(),
    articles: SEED_ARTICLES,
    careers: SEED_CAREERS,
    applications: [],
    consultations: SEED_CONSULTATIONS,
  };
}

let resolvedPath: string | null = null;

async function getWritableStorePath(): Promise<string> {
  if (resolvedPath) return resolvedPath;

  try {
    await fs.mkdir(PRIMARY_DATA_DIR, { recursive: true });
    const testProbe = path.join(PRIMARY_DATA_DIR, ".write-probe");
    await fs.writeFile(testProbe, "ok", "utf-8");
    await fs.unlink(testProbe);
    resolvedPath = PRIMARY_FILE;
    return resolvedPath;
  } catch {
    resolvedPath = FALLBACK_FILE;
    return resolvedPath;
  }
}

export async function readStore(): Promise<ConnectLnShieldStoreData> {
  const filePath = await getWritableStorePath();
  try {
    const raw = await fs.readFile(filePath, "utf-8");
    const parsed = JSON.parse(raw) as Partial<ConnectLnShieldStoreData>;
    const seed = buildInitialStore();
    return {
      services: parsed.services && parsed.services.length > 0 ? parsed.services : seed.services,
      assessments: parsed.assessments ?? seed.assessments,
      articles: parsed.articles && parsed.articles.length > 0 ? parsed.articles : seed.articles,
      careers: parsed.careers && parsed.careers.length > 0 ? parsed.careers : seed.careers,
      applications: parsed.applications ?? seed.applications,
      consultations: parsed.consultations ?? seed.consultations,
    };
  } catch {
    const seed = buildInitialStore();
    await writeStore(seed);
    return seed;
  }
}

export async function writeStore(data: ConnectLnShieldStoreData): Promise<void> {
  const filePath = await getWritableStorePath();
  await fs.writeFile(filePath, JSON.stringify(data, null, 2), "utf-8");
}
