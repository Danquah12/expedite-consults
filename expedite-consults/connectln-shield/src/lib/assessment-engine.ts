import { AssessmentFinding, AssessmentRecord, ControlDefinition } from "./types";

export const SECURITY_CONTROLS: ControlDefinition[] = [
  {
    id: "admin_vpn",
    title: "Restrict admin panels & SSH to VPN / Zero-Trust",
    description:
      "Management consoles, database UIs, and SSH ports are blocked from the public internet and gated behind VPN or SSO.",
    category: "Infrastructure",
    weight: 22,
    missingSeverity: "Critical",
    missingLabel: "Admin panel exposed to the internet",
    passLabel: "Admin surfaces restricted behind VPN",
    remediationHint: "Restrict the admin panel and SSH access to corporate VPN / zero-trust tunnels.",
  },
  {
    id: "mfa_email",
    title: "Enforce phishing-resistant MFA on email & cloud admins",
    description:
      "Every Google Workspace / Microsoft 365 mailbox and AWS/GCP/Azure root or IAM admin requires hardware or app-based MFA.",
    category: "Identity & Access",
    weight: 16,
    missingSeverity: "High",
    missingLabel: "MFA missing on privileged email & cloud accounts",
    passLabel: "MFA enforced across email & cloud consoles",
    remediationHint: "Enforce app-based or FIDO2 MFA across all email and cloud admin accounts this week.",
  },
  {
    id: "immutable_backups",
    title: "Maintain immutable backups with verified restore drills",
    description:
      "Critical databases and SaaS data have encrypted, immutable snapshots tested via documented restore drills for SOC 2 & HIPAA resilience.",
    category: "Infrastructure",
    weight: 14,
    missingSeverity: "High",
    missingLabel: "Backups unverified or vulnerable to ransomware",
    passLabel: "Backups restored successfully",
    remediationHint: "Enable object-lock immutable backups and run a documented restore drill.",
  },
  {
    id: "dmarc_spf",
    title: "Enforce DMARC (p=reject), DKIM & SPF on primary domains",
    description:
      "Anti-spoofing DNS policies actively reject forged executive emails and protect customers from brand impersonation.",
    category: "Identity & Access",
    weight: 10,
    missingSeverity: "Medium",
    missingLabel: "DMARC policy not enforced",
    passLabel: "DMARC & SPF email authentication enforced",
    remediationHint: "Publish DMARC with p=quarantine/reject and verify DKIM alignment.",
  },
  {
    id: "vapt_annual",
    title: "Conduct manual VAPT on web apps, mobile apps & APIs",
    description:
      "Independent manual penetration testing for SOC 2 Type II, PCI DSS, and ISO 27001 beyond automated scanners on production releases.",
    category: "AppSec & Ops",
    weight: 12,
    missingSeverity: "High",
    missingLabel: "No recent manual VAPT on public APIs & apps",
    passLabel: "Recent manual VAPT & remediation verified",
    remediationHint: "Schedule a manual application & API VAPT before your next SOC 2 or enterprise release.",
  },
  {
    id: "privacy_consent",
    title: "GDPR & CCPA/CPRA consent flows, data inventory & DSARs",
    description:
      "Purpose-bound consent controls, vendor subprocessor mapping, and automated Data Subject Access / Deletion workflows for US & EU users.",
    category: "Privacy & Compliance",
    weight: 10,
    missingSeverity: "Medium",
    missingLabel: "GDPR & CCPA consent and data mapping gaps",
    passLabel: "GDPR & CCPA privacy and DSAR controls active",
    remediationHint: "Establish personal data inventory, subprocessor register, and CCPA/GDPR consent controls.",
  },
  {
    id: "cicd_sast",
    title: "Run SAST, secret scanning & SCA checks in CI/CD pipelines",
    description:
      "Pull requests are automatically checked for leaked API keys, vulnerable dependencies, and OWASP Top 10 flaws before deploy.",
    category: "AppSec & Ops",
    weight: 8,
    missingSeverity: "Medium",
    missingLabel: "CI/CD pipelines lack secret & dependency gates",
    passLabel: "Automated DevSecOps gates active in CI/CD",
    remediationHint: "Add secret scanning and SAST checks to pull requests before merging to main.",
  },
  {
    id: "edr_logging",
    title: "Deploy 24/7 Endpoint EDR & centralized audit logging",
    description:
      "Workstations and servers run managed EDR with 365-day tamper-proof security logs aligned with SOC 2 Type II, HIPAA, and NIST CSF.",
    category: "Infrastructure",
    weight: 8,
    missingSeverity: "Medium",
    missingLabel: "Endpoint EDR & SOC 2/HIPAA audit logging incomplete",
    passLabel: "Managed EDR & centralized audit logging active",
    remediationHint: "Enable centralized 365-day log retention and EDR telemetry across all endpoints.",
  },
];

const SEVERITY_ORDER: Record<AssessmentFinding["severity"], number> = {
  Critical: 0,
  High: 1,
  Medium: 2,
  Pass: 3,
};

export function evaluateAssessment(
  controls: Record<string, boolean>,
  organizationName: string,
  email?: string
): Omit<AssessmentRecord, "id" | "createdAt"> {
  let score = 0;
  const findings: AssessmentFinding[] = [];
  const missingControls: ControlDefinition[] = [];

  for (const ctrl of SECURITY_CONTROLS) {
    const enabled = Boolean(controls[ctrl.id]);
    if (enabled) {
      score += ctrl.weight;
      findings.push({
        id: ctrl.id,
        label: ctrl.passLabel,
        severity: "Pass",
        recommendation: "Keep monitoring and verify quarterly.",
      });
    } else {
      missingControls.push(ctrl);
      findings.push({
        id: ctrl.id,
        label: ctrl.missingLabel,
        severity: ctrl.missingSeverity,
        recommendation: ctrl.remediationHint,
      });
    }
  }

  findings.sort((a, b) => SEVERITY_ORDER[a.severity] - SEVERITY_ORDER[b.severity]);

  const hasCritical = missingControls.some((c) => c.missingSeverity === "Critical");
  let statusBadge: AssessmentRecord["statusBadge"] = "Strong Posture";
  if (hasCritical || score < 45) {
    statusBadge = "Critical Exposure";
  } else if (score < 70) {
    statusBadge = "Action Needed";
  } else if (score < 90) {
    statusBadge = "Moderate Risk";
  }

  let nextStep =
    "Maintain continuous monitoring, schedule quarterly VAPT re-testing, and review SOC 2 & GDPR/CCPA vendor DPAs.";
  if (missingControls.length > 0) {
    const sortedMissing = [...missingControls].sort(
      (a, b) => SEVERITY_ORDER[a.missingSeverity] - SEVERITY_ORDER[b.missingSeverity]
    );
    const topTwo = sortedMissing.slice(0, 2);
    if (topTwo.length === 1) {
      nextStep = `Next step: ${topTwo[0].remediationHint.charAt(0).toLowerCase()}${topTwo[0].remediationHint.slice(1)}`;
    } else {
      nextStep = `Next step: address ${topTwo[0].missingLabel.toLowerCase()} and resolve ${topTwo[1].missingLabel.toLowerCase()} this week.`;
    }
  }

  return {
    organizationName: organizationName.trim() || "Unspecified Organization",
    email: email?.trim() || undefined,
    controls,
    score,
    statusBadge,
    findings,
    nextStep,
  };
}
