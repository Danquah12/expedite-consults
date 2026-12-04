import { NextRequest, NextResponse } from "next/server"
import {
  NOCTIS_SOVEREIGN_ENGINES,
  NOCTIS_FRONTIER_STUDIO_TRACKS,
  NOCTIS_FRONTIER_WEB_URL,
  type NoctisLiveTelemetryItem,
} from "@/lib/noctis-frontiers-bridge"

export const dynamic = "force-dynamic"
export const revalidate = 0
export const maxDuration = 30

const NOCTIS_UPSTREAM_API = process.env.NOCTIS_API_URL || "https://dstrike.app/api/noctis"
const TELEMETRY_CACHE_TTL_MS = 10 * 60 * 1000

const gCache = globalThis as unknown as {
  __noctisFrontierTelemetryCache?: {
    fetchedAtMs: number
    items: NoctisLiveTelemetryItem[]
    kevCount: number
  }
}

const BASELINE_FRONTIER_DISPATCHES: NoctisLiveTelemetryItem[] = [
  {
    id: "nf_pqc_fips203",
    source: "NOCTIS FRONTIER",
    severity: "HIGH",
    title: "Post-Quantum Migration (NIST FIPS 203/204): ML-KEM-768 & ML-DSA-65 Readiness",
    summary:
      "Under Mosca's Theorem (X + Y > Z), data requiring >7 years confidentiality is already exposed to Harvest-Now-Decrypt-Later. Prioritize hybrid TLS 1.3 + ML-KEM-768 on external gateways.",
    dateLabel: "NOCTIS-PQC-001",
    enclaveId: "tech_cybersecurity",
    actionHint: "Run Post-Quantum Migration Sentinel to audit cipher inventory.",
    referenceUrl: NOCTIS_FRONTIER_WEB_URL,
  },
  {
    id: "nf_reg_sec_nis2",
    source: "REGULATORY",
    severity: "HIGH",
    title: "Cross-Border Cyber Clock: SEC 4-Day (Item 1.05) vs GDPR 72h vs EU NIS2 24h Early Warning",
    summary:
      "Organizations operating across US & EU jurisdictions must synchronize triage clocks to the strictest 24-hour NIS2 early-warning threshold while preserving legal privilege.",
    dateLabel: "NOCTIS-LEX-001",
    enclaveId: "law_gov_defense",
    actionHint: "Run Cross-Border Regulatory Synthesizer for unified incident clock.",
    referenceUrl: NOCTIS_FRONTIER_WEB_URL,
  },
  {
    id: "nf_eng_grid_hvdc",
    source: "NOCTIS FRONTIER",
    severity: "INFO",
    title: "Frontier Engineering: Subsea HVDC & Solid-State Utility Storage Benchmarks",
    summary:
      "High-voltage DC interconnectors cut long-haul transmission loss below 3%/1,000 km while LFP/solid-state BESS smooths commercial peak-demand charges for industrial facilities.",
    dateLabel: "FRONTIER-ENG-007",
    enclaveId: "energy_utilities_environment",
    actionHint: "Explore 20 deterministic Frontier Engineering solvers inside Noctis.",
    referenceUrl: NOCTIS_FRONTIER_WEB_URL,
  },
  {
    id: "nf_ot_modbus_plc",
    source: "NOCTIS FRONTIER",
    severity: "HIGH",
    title: "OT / Building Automation Hardening: Modbus TCP & PLC Structured Text Audits",
    summary:
      "Unauthenticated Modbus TCP (port 502) remains the #1 lateral path into HVAC chillers, elevators, and CNC cells. Isolate OT VLANs behind unidirectional jump hosts and verify PLC bounds.",
    dateLabel: "NOCTIS-SCADA",
    enclaveId: "trades_construction",
    actionHint: "Run Industrial Robotics, PLC & SCADA Frontier audit checklist.",
    referenceUrl: NOCTIS_FRONTIER_WEB_URL,
  },
  {
    id: "nf_clin_health500",
    source: "NOCTIS FRONTIER",
    severity: "INFO",
    title: "Clinical Frontier: SMART-on-FHIR R4 & Acute Stroke ASPECTS / Sepsis Decision Support",
    summary:
      "Deterministic clinical guardrails pair rapid CT ASPECTS scoring, antimicrobial stewardship, and pharmacogenomics checks to reduce bedside diagnostic latency.",
    dateLabel: "HEALTH-500",
    enclaveId: "healthcare_medicine",
    actionHint: "Launch Clinical & Acute Medicine Frontiers briefing.",
    referenceUrl: NOCTIS_FRONTIER_WEB_URL,
  },
]

async function fetchLiveCisaKevTelemetry(): Promise<{
  items: NoctisLiveTelemetryItem[]
  kevCount: number
}> {
  const now = Date.now()
  if (
    gCache.__noctisFrontierTelemetryCache &&
    now - gCache.__noctisFrontierTelemetryCache.fetchedAtMs < TELEMETRY_CACHE_TTL_MS
  ) {
    return {
      items: gCache.__noctisFrontierTelemetryCache.items,
      kevCount: gCache.__noctisFrontierTelemetryCache.kevCount,
    }
  }

  let kevItems: NoctisLiveTelemetryItem[] = []
  let kevCount = 0

  try {
    const res = await fetch(
      "https://www.cisa.gov/sites/default/files/feeds/known_exploited_vulnerabilities.json",
      {
        headers: { "User-Agent": "ConnectLnNoctisFrontiersBridge/1.0 (https://conectln.com)" },
        signal: AbortSignal.timeout(4500),
        cache: "no-store",
      }
    )
    if (res.ok) {
      const json: any = await res.json().catch(() => null)
      const vulns: any[] = Array.isArray(json?.vulnerabilities) ? json.vulnerabilities : []
      kevCount = vulns.length
      // Sort newest dateAdded descending
      const recent = [...vulns]
        .sort((a, b) => String(b?.dateAdded || "").localeCompare(String(a?.dateAdded || "")))
        .slice(0, 6)

      kevItems = recent.map((v) => {
        const cve = String(v?.cveID || "CVE").trim()
        const vendor = String(v?.vendorProject || "Enterprise").trim()
        const product = String(v?.product || "System").trim()
        const name = String(v?.vulnerabilityName || `${vendor} ${product} Vulnerability`).trim()
        const desc = String(v?.shortDescription || "").trim()
        const action = String(v?.requiredAction || "Apply vendor mitigations immediately.").trim()
        const due = String(v?.dueDate || "").trim()
        const ransomware = String(v?.knownRansomwareCampaignUse || "").toLowerCase() === "known"

        return {
          id: `kev_${cve}`,
          source: "CISA KEV",
          severity: ransomware ? "CRITICAL" : "HIGH",
          title: `${cve} · ${vendor} ${product}: ${name}`,
          summary: `${desc}${due ? ` (Federal remediation due: ${due})` : ""}`,
          dateLabel: String(v?.dateAdded || "Live"),
          cveId: cve,
          enclaveId: "tech_cybersecurity",
          actionHint: action,
          referenceUrl: `https://nvd.nist.gov/vuln/detail/${encodeURIComponent(cve)}`,
        } satisfies NoctisLiveTelemetryItem
      })
    }
  } catch {
    // Fallback cleanly to baseline Frontier dispatches
  }

  const combined = [...kevItems, ...BASELINE_FRONTIER_DISPATCHES]
  gCache.__noctisFrontierTelemetryCache = {
    fetchedAtMs: now,
    items: combined,
    kevCount,
  }
  return { items: combined, kevCount }
}

function cleanNoctisReply(raw: string): string {
  return String(raw || "")
    .replace(/\r\n/g, "\n")
    .replace(/<think>[\s\S]*?<\/think>/gi, "")
    .replace(/<\/?think>/gi, "")
    .replace(/```noctis-dashboard[\s\S]*?```/gi, "")
    .replace(/\$([^$\n]+)\$/g, (_, expr) => expr.trim())
    .trim()
}

function buildDeterministicFrontierBriefing(params: {
  engineId: string
  engineName: string
  categoryLabel: string
  summary: string
  deliverables: string[]
  prompt: string
  profession?: string
}): string {
  const deliverablesList =
    params.deliverables.length > 0
      ? params.deliverables.map((d, i) => `${i + 1}. **${d}** — verified operational checkpoint ready for team review.`).join("\n")
      : "1. **Architecture & Risk Baseline**\n2. **Verification & Compliance Controls**\n3. **Actionable Rollout Runbook**"

  return [
    `### ${params.engineName} (${params.engineId}) — Frontier Intelligence Brief`,
    `**Domain:** ${params.categoryLabel}${params.profession ? ` · Tailored for ${params.profession}` : ""}`,
    "",
    `#### Operational Assessment`,
    `${params.summary} Applied directly to your scenario: *"${params.prompt}"*.`,
    "",
    `#### Key Noctis Frontier Deliverables`,
    deliverablesList,
    "",
    `#### Recommended Immediate Actions`,
    `- **Verify & Measure:** Establish deterministic baselines and invariant checks before changing live systems or policies.`,
    `- **Contain & Harden:** Enforce least-privilege boundaries, cryptographic provenance, and zero-downtime rollback gates.`,
    `- **Share & Execute:** Publish this briefing to your ConnectLn network or launch the full interactive studio on Noctis Sovereign Systems Desk (${NOCTIS_FRONTIER_WEB_URL}).`,
  ].join("\n")
}

export async function GET(req: NextRequest) {
  try {
    const { searchParams } = new URL(req.url)
    const enclave = (searchParams.get("enclave") || "").trim()

    const telemetry = await fetchLiveCisaKevTelemetry()
    const engines = enclave
      ? [
          ...NOCTIS_SOVEREIGN_ENGINES.filter((e) => e.targetEnclaves.includes(enclave)),
          ...NOCTIS_SOVEREIGN_ENGINES.filter((e) => !e.targetEnclaves.includes(enclave)),
        ]
      : NOCTIS_SOVEREIGN_ENGINES

    return NextResponse.json(
      {
        ok: true,
        architecture: "NOCTIS-SOVEREIGN-v3.0",
        noctisOriginUrl: NOCTIS_FRONTIER_WEB_URL,
        totalSovereignEngines: NOCTIS_SOVEREIGN_ENGINES.length,
        totalFrontierModules: NOCTIS_FRONTIER_STUDIO_TRACKS.reduce((s, t) => s + t.moduleCount, 0),
        liveKevCatalogTotal: telemetry.kevCount,
        syncedAtIso: new Date().toISOString(),
        sovereignEngines: engines,
        frontierTracks: NOCTIS_FRONTIER_STUDIO_TRACKS,
        liveTelemetry: telemetry.items,
      },
      { headers: { "Cache-Control": "no-store, max-age=0" } }
    )
  } catch (err: any) {
    console.error("[GET /api/connectin/noctis-frontiers] error:", err)
    return NextResponse.json(
      { ok: false, error: err?.message || "Failed to load Noctis Frontiers intelligence" },
      { status: 500 }
    )
  }
}

export async function POST(req: NextRequest) {
  try {
    const body = await req.json().catch(() => ({}))
    const engineId = String(body?.engineId || "NOCTIS-FRONTIER").trim()
    const prompt = String(body?.prompt || "").trim()
    const profession = String(body?.profession || "").trim()

    const matchedEngine = NOCTIS_SOVEREIGN_ENGINES.find(
      (e) => e.id === engineId || e.key === engineId
    )
    const matchedTrack = NOCTIS_FRONTIER_STUDIO_TRACKS.find((t) => t.id === engineId)

    const engineName =
      String(body?.engineName || "").trim() ||
      matchedEngine?.name ||
      matchedTrack?.domain ||
      "Noctis Sovereign Frontier"
    const categoryLabel =
      matchedEngine?.categoryLabel || matchedTrack?.badge || "Sovereign Intelligence"
    const finalPrompt =
      prompt ||
      matchedEngine?.samplePrompt ||
      matchedTrack?.samplePrompt ||
      "Provide a practical executive and engineering intelligence briefing."

    let liveReply = ""
    let servedBy: "noctis_live_upstream" | "noctis_sovereign_fallback" = "noctis_sovereign_fallback"

    try {
      const systemContext = `You are Noctis Sovereign Systems Desk (${engineId} — ${engineName}, ${categoryLabel}) channeling an actionable, concise, real-world intelligence briefing into ConnectLn${profession ? ` for a ${profession}` : ""}. Use clear headings and bullet points (max 260 words). No fluff.`
      const upstreamRes = await fetch(NOCTIS_UPSTREAM_API, {
        method: "POST",
        headers: {
          "Content-Type": "application/json",
          "User-Agent": "ConnectLnNoctisFrontiersBridge/1.0",
        },
        body: JSON.stringify({
          message: `${systemContext}\n\nUser Scenario: ${finalPrompt}`,
          prompt: `${systemContext}\n\nUser Scenario: ${finalPrompt}`,
          messages: [
            { role: "system", content: systemContext },
            { role: "user", content: finalPrompt },
          ],
          engine: matchedEngine?.key || engineId,
          mode: "frontier",
        }),
        signal: AbortSignal.timeout(12000),
      })

      if (upstreamRes.ok) {
        const rawText = await upstreamRes.text()
        try {
          const parsed = JSON.parse(rawText)
          const candidate =
            parsed?.reply ||
            parsed?.response ||
            parsed?.answer ||
            parsed?.content ||
            parsed?.text ||
            parsed?.message ||
            ""
          if (typeof candidate === "string" && candidate.trim().length > 40) {
            liveReply = cleanNoctisReply(candidate)
            servedBy = "noctis_live_upstream"
          }
        } catch {
          if (rawText.trim().length > 40 && !rawText.trim().startsWith("<")) {
            liveReply = cleanNoctisReply(rawText)
            servedBy = "noctis_live_upstream"
          }
        }
      }
    } catch {
      // Fall back cleanly to deterministic Sovereign Frontier briefing
    }

    if (!liveReply) {
      liveReply = buildDeterministicFrontierBriefing({
        engineId,
        engineName,
        categoryLabel,
        summary:
          matchedEngine?.summary ||
          matchedTrack?.summary ||
          "Sovereign multi-domain frontier defense, cryptographic attestation, and engineering verification.",
        deliverables: matchedEngine?.deliverables || matchedTrack?.highlights || [],
        prompt: finalPrompt,
        profession,
      })
    }

    return NextResponse.json(
      {
        ok: true,
        engineId,
        engineName,
        categoryLabel,
        prompt: finalPrompt,
        briefing: liveReply,
        servedBy,
        noctisOriginUrl: NOCTIS_FRONTIER_WEB_URL,
        generatedAtIso: new Date().toISOString(),
      },
      { headers: { "Cache-Control": "no-store, max-age=0" } }
    )
  } catch (err: any) {
    console.error("[POST /api/connectin/noctis-frontiers] error:", err)
    return NextResponse.json(
      { ok: false, error: err?.message || "Failed to run Noctis Frontier engine" },
      { status: 500 }
    )
  }
}
