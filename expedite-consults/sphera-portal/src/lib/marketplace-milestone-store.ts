import { firebaseKvGetItem, firebaseKvSetItem } from "@/lib/connectin-firebase-kv"

export interface MilestoneWebhookAuditEntry {
  timestamp: string
  event: string
  stage: 1 | 2 | 3
  amountUsd: number
  stripeReference: string
  detail: string
}

export interface MilestoneEngagementRecord {
  engagementId: string
  productId: string
  productName: string
  vendorName: string
  pricingTierCategory: string
  totalPriceUsd: number
  m1AmountUsd: number // 35% Kickoff
  m2AmountUsd: number // 30% Midpoint
  m3AmountUsd: number // 35% Final Delivery
  m1Paid: boolean
  m2Paid: boolean
  m3Paid: boolean
  currentStage: 1 | 2 | 3
  status:
    | "Stage 1: Awaiting 35% Kickoff"
    | "Stage 2: In Implementation (Awaiting 30% Midpoint)"
    | "Stage 3: Report Ready (Awaiting 35% Final Balance)"
    | "Completed & Report Delivered"
  buyerName: string
  buyerEmail: string
  buyerOrganization: string
  buyerPhone: string
  setupScopeNotes: string
  sowSignedBy: string
  sowSignedAt: string
  midpointChecklistCompleted: boolean
  finalReportUnlocked: boolean
  finalReportTitle: string
  finalReportUrl: string
  finalReportSummary: string
  stripeCheckoutUrl?: string | null
  hostedInvoicePreviewUrl: string
  createdAt: string
  updatedAt: string
  webhookAuditTrail: MilestoneWebhookAuditEntry[]
}

const KV_MAP = "connectin_marketplace_milestones"
const KV_KEY = "engagements_v1"

const SEEDED_ENGAGEMENTS: MilestoneEngagementRecord[] = [
  {
    engagementId: "EXP-SOW-17RANSOM",
    productId: "prod_17_ransomware_recovery_platform",
    productName: "17 Ransomware Recovery Platform — Enterprise Clean-Room & Immutable Restore",
    vendorName: "Expedite Consults, LLC",
    pricingTierCategory: "Ransomware Clean-Room & Incident Readiness ($10,000 Standard)",
    totalPriceUsd: 10000,
    m1AmountUsd: 3500,
    m2AmountUsd: 3000,
    m3AmountUsd: 3500,
    m1Paid: true,
    m2Paid: false,
    m3Paid: false,
    currentStage: 2,
    status: "Stage 2: In Implementation (Awaiting 30% Midpoint)",
    buyerName: "Marcus Vance",
    buyerEmail: "asiedudanquah@gmail.com",
    buyerOrganization: "Apex Health Systems",
    buyerPhone: "+1 (240) 260-7898",
    setupScopeNotes:
      "Immutable snapshot air-gap validation, clean-room AD recovery runbook, and 24-hour RTO certification.",
    sowSignedBy: "Marcus Vance",
    sowSignedAt: "Nov 28, 2026, 2:15 PM",
    midpointChecklistCompleted: true,
    finalReportUnlocked: false,
    finalReportTitle: "17 Ransomware Recovery Clean-Room & RTO Certification Report (PDF)",
    finalReportUrl: "https://17-ransomware-recovery-platform.vercel.app",
    finalReportSummary:
      "Complete blast-radius isolation validation, immutable backup integrity hash ledger, and executive recovery SLA sign-off.",
    hostedInvoicePreviewUrl:
      "https://conectln.com/connectin?tab=marketplace&stripeMilestone=invoice&engId=EXP-SOW-17RANSOM&stage=2",
    createdAt: "2026-11-28T19:15:00.000Z",
    updatedAt: "2026-11-29T14:20:00.000Z",
    webhookAuditTrail: [
      {
        timestamp: "Nov 28, 2026, 2:18 PM",
        event: "checkout.session.completed",
        stage: 1,
        amountUsd: 3500,
        stripeReference: "cs_live_17ransom_m1_35pct",
        detail: "35% Kickoff ($3,500) paid via Stripe → Auto-advanced to Stage 2 (30% Midpoint)",
      },
    ],
  },
  {
    engagementId: "EXP-SOW-15THREAT",
    productId: "prod_15_threat_modeling_platform",
    productName: "15 Threat Modeling Platform — STRIDE, MITRE ATT&CK & Zero-Trust Architecture",
    vendorName: "Expedite Consults, LLC",
    pricingTierCategory: "STRIDE / MITRE ATT&CK Threat Modeling & Architecture ($9,500 Standard)",
    totalPriceUsd: 9500,
    m1AmountUsd: 3325,
    m2AmountUsd: 2850,
    m3AmountUsd: 3325,
    m1Paid: true,
    m2Paid: true,
    m3Paid: false,
    currentStage: 3,
    status: "Stage 3: Report Ready (Awaiting 35% Final Balance)",
    buyerName: "Elena Rostova",
    buyerEmail: "asiedudanquah@gmail.com",
    buyerOrganization: "Meridian FinTech Cloud",
    buyerPhone: "+1 (240) 260-7898",
    setupScopeNotes:
      "Zero-trust payment gateway STRIDE threat model, MITRE ATT&CK attack-tree simulation & SOC 2 control mapping.",
    sowSignedBy: "Elena Rostova",
    sowSignedAt: "Nov 26, 2026, 11:05 AM",
    midpointChecklistCompleted: true,
    finalReportUnlocked: false,
    finalReportTitle: "15 Threat Modeling STRIDE & MITRE ATT&CK Executive Dossier (PDF)",
    finalReportUrl: "https://15-threat-modeling-platform.vercel.app",
    finalReportSummary:
      "42 architectural trust boundaries analyzed, 14 high-priority attack vectors mitigated, and full SOC 2 Type II evidence matrix.",
    hostedInvoicePreviewUrl:
      "https://conectln.com/connectin?tab=marketplace&stripeMilestone=invoice&engId=EXP-SOW-15THREAT&stage=3",
    createdAt: "2026-11-26T16:05:00.000Z",
    updatedAt: "2026-11-29T16:40:00.000Z",
    webhookAuditTrail: [
      {
        timestamp: "Nov 26, 2026, 11:10 AM",
        event: "checkout.session.completed",
        stage: 1,
        amountUsd: 3325,
        stripeReference: "cs_live_15threat_m1_35pct",
        detail: "35% Kickoff ($3,325) paid via Stripe → Auto-advanced to Stage 2 (30% Midpoint)",
      },
      {
        timestamp: "Nov 28, 2026, 4:45 PM",
        event: "invoice.paid",
        stage: 2,
        amountUsd: 2850,
        stripeReference: "in_live_15threat_m2_30pct",
        detail: "30% Midpoint ($2,850) paid via Stripe → Auto-advanced to Stage 3 (35% Final Report Delivery)",
      },
    ],
  },
  {
    engagementId: "EXP-SOW-VERITAS",
    productId: "prod_veritaslens_enterprise_platform",
    productName: "VeritasLens Enterprise Intelligence & Media Forensics Platform",
    vendorName: "Expedite Consults, LLC",
    pricingTierCategory: "AI Media Forensics & Provenance Verification ($8,500 Standard)",
    totalPriceUsd: 8500,
    m1AmountUsd: 2975,
    m2AmountUsd: 2550,
    m3AmountUsd: 2975,
    m1Paid: true,
    m2Paid: true,
    m3Paid: true,
    currentStage: 3,
    status: "Completed & Report Delivered",
    buyerName: "Dr. Samuel Osei",
    buyerEmail: "asiedudanquah@gmail.com",
    buyerOrganization: "Atlantic Sovereign Media Group",
    buyerPhone: "+1 (240) 260-7898",
    setupScopeNotes:
      "C2PA cryptographic provenance pipeline setup, deepfake detection API integration, and compliance audit report.",
    sowSignedBy: "Dr. Samuel Osei",
    sowSignedAt: "Nov 22, 2026, 9:30 AM",
    midpointChecklistCompleted: true,
    finalReportUnlocked: true,
    finalReportTitle: "VeritasLens Cryptographic Provenance & Forensics Audit Report (Unlocked)",
    finalReportUrl: "https://expedite-consults.vercel.app/veritaslens",
    finalReportSummary:
      "100% milestones paid. Unwatermarked VeritasLens Enterprise Forensics & Provenance Report delivered and unlocked.",
    hostedInvoicePreviewUrl:
      "https://conectln.com/connectin?tab=marketplace&stripeMilestone=invoice&engId=EXP-SOW-VERITAS&stage=3",
    createdAt: "2026-11-22T14:30:00.000Z",
    updatedAt: "2026-11-29T10:15:00.000Z",
    webhookAuditTrail: [
      {
        timestamp: "Nov 22, 2026, 9:35 AM",
        event: "checkout.session.completed",
        stage: 1,
        amountUsd: 2975,
        stripeReference: "cs_live_veritas_m1_35pct",
        detail: "35% Kickoff ($2,975) paid via Stripe → Auto-advanced to Stage 2",
      },
      {
        timestamp: "Nov 25, 2026, 3:12 PM",
        event: "invoice.paid",
        stage: 2,
        amountUsd: 2550,
        stripeReference: "in_live_veritas_m2_30pct",
        detail: "30% Midpoint ($2,550) paid via Stripe → Auto-advanced to Stage 3",
      },
      {
        timestamp: "Nov 29, 2026, 10:15 AM",
        event: "payment_intent.succeeded",
        stage: 3,
        amountUsd: 2975,
        stripeReference: "pi_live_veritas_m3_35pct",
        detail: "35% Final Balance ($2,975) paid via Stripe → Final Executive Report Unlocked & Delivered!",
      },
    ],
  },
]

const globalForMilestones = globalThis as unknown as {
  __connectlnMilestoneEngagements?: MilestoneEngagementRecord[]
}

export async function loadMilestoneEngagements(): Promise<MilestoneEngagementRecord[]> {
  try {
    const stored = await firebaseKvGetItem<MilestoneEngagementRecord[]>(KV_MAP, KV_KEY)
    if (Array.isArray(stored) && stored.length > 0) {
      globalForMilestones.__connectlnMilestoneEngagements = stored
      return stored
    }
  } catch {}
  if (
    Array.isArray(globalForMilestones.__connectlnMilestoneEngagements) &&
    globalForMilestones.__connectlnMilestoneEngagements.length > 0
  ) {
    return globalForMilestones.__connectlnMilestoneEngagements
  }
  globalForMilestones.__connectlnMilestoneEngagements = [...SEEDED_ENGAGEMENTS]
  return globalForMilestones.__connectlnMilestoneEngagements
}

export async function saveMilestoneEngagements(
  list: MilestoneEngagementRecord[]
): Promise<MilestoneEngagementRecord[]> {
  globalForMilestones.__connectlnMilestoneEngagements = list
  try {
    await firebaseKvSetItem(KV_MAP, KV_KEY, list)
  } catch {}
  return list
}

export async function upsertMilestoneEngagement(
  record: MilestoneEngagementRecord
): Promise<MilestoneEngagementRecord[]> {
  const current = await loadMilestoneEngagements()
  const exists = current.some((e) => e.engagementId === record.engagementId)
  const next = exists
    ? current.map((e) => (e.engagementId === record.engagementId ? record : e))
    : [record, ...current]
  return saveMilestoneEngagements(next)
}

export async function applyStripeWebhookToEngagement(opts: {
  engagementId: string
  paidStage: 1 | 2 | 3
  stripeReference?: string
  eventType?: string
}): Promise<{
  updated: MilestoneEngagementRecord | null
  all: MilestoneEngagementRecord[]
}> {
  const list = await loadMilestoneEngagements()
  const target =
    list.find((e) => e.engagementId === opts.engagementId) || list[0] || null
  if (!target) {
    return { updated: null, all: list }
  }

  const stage = opts.paidStage
  const m1Paid = stage >= 1 ? true : target.m1Paid
  const m2Paid = stage >= 2 ? true : target.m2Paid
  const m3Paid = stage === 3 ? true : target.m3Paid

  const nextStage: 1 | 2 | 3 = m3Paid ? 3 : m2Paid ? 3 : m1Paid ? 2 : 1
  const nextStatus: MilestoneEngagementRecord["status"] = m3Paid
    ? "Completed & Report Delivered"
    : m2Paid
    ? "Stage 3: Report Ready (Awaiting 35% Final Balance)"
    : m1Paid
    ? "Stage 2: In Implementation (Awaiting 30% Midpoint)"
    : "Stage 1: Awaiting 35% Kickoff"

  const paidAmount =
    stage === 1
      ? target.m1AmountUsd
      : stage === 2
      ? target.m2AmountUsd
      : target.m3AmountUsd

  const timestamp = new Date().toLocaleString("en-US", {
    month: "short",
    day: "numeric",
    year: "numeric",
    hour: "numeric",
    minute: "2-digit",
  })

  const auditEntry: MilestoneWebhookAuditEntry = {
    timestamp,
    event: opts.eventType || "checkout.session.completed",
    stage,
    amountUsd: paidAmount,
    stripeReference:
      opts.stripeReference || `evt_stripe_${stage}_${Date.now().toString(36)}`,
    detail:
      stage === 1
        ? `35% Kickoff ($${paidAmount.toLocaleString()}) confirmed via Stripe Webhook → Auto-advanced to Stage 2 (30% Midpoint)`
        : stage === 2
        ? `30% Midpoint ($${paidAmount.toLocaleString()}) confirmed via Stripe Webhook → Auto-advanced to Stage 3 (35% Final Report)`
        : `35% Final Balance ($${paidAmount.toLocaleString()}) confirmed via Stripe Webhook → Final Unwatermarked Report Unlocked!`,
  }

  const updated: MilestoneEngagementRecord = {
    ...target,
    m1Paid,
    m2Paid,
    m3Paid,
    currentStage: nextStage,
    status: nextStatus,
    midpointChecklistCompleted: stage >= 2 ? true : target.midpointChecklistCompleted,
    finalReportUnlocked: m3Paid ? true : target.finalReportUnlocked,
    updatedAt: new Date().toISOString(),
    webhookAuditTrail: [auditEntry, ...(target.webhookAuditTrail || [])],
  }

  const nextList = list.map((e) =>
    e.engagementId === updated.engagementId ? updated : e
  )
  await saveMilestoneEngagements(nextList)
  return { updated, all: nextList }
}
