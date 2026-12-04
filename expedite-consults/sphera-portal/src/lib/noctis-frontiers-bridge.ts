/**
 * ConnectLn <-> Noctis Sovereign Frontiers Bridge Catalog
 *
 * Channels the authentic 18 Sovereign Capability Matrix Engines (`NOCTIS-SOVEREIGN-v3.0`),
 * Frontier Engineering/Clinical/Quant/SCADA/Regulatory Studios, and Live Telemetry Feeds
 * from https://www.dstrike.app/noctis directly into ConnectLn.
 */

import type { Post } from "./connectln-data"

export const NOCTIS_FRONTIER_WEB_URL = "https://www.dstrike.app/noctis"

export type NoctisSovereignCategory = "cyber" | "crypto" | "epistemic" | "governance"

export interface NoctisSovereignEngineItem {
  key: string
  id: string
  name: string
  category: NoctisSovereignCategory
  categoryLabel: string
  badge: string
  summary: string
  samplePrompt: string
  targetEnclaves: string[]
  deliverables: string[]
}

export interface NoctisFrontierStudioTrack {
  id: string
  domain: string
  icon: string
  badge: string
  moduleCount: number
  summary: string
  highlights: string[]
  samplePrompt: string
  targetEnclaves: string[]
}

export interface NoctisLiveTelemetryItem {
  id: string
  source: "CISA KEV" | "NOCTIS FRONTIER" | "REGULATORY" | "MACRO TELEMETRY"
  severity: "CRITICAL" | "HIGH" | "INFO"
  title: string
  summary: string
  dateLabel: string
  cveId?: string
  enclaveId: string
  actionHint: string
  referenceUrl?: string
}

export const NOCTIS_SOVEREIGN_ENGINES: NoctisSovereignEngineItem[] = [
  // 1. Cyber & Attack Defense
  {
    key: "canary",
    id: "NOCTIS-CANARY-001",
    name: "Canary Deception & Honeytokens",
    category: "cyber",
    categoryLabel: "Cyber Deception",
    badge: "0% False Positive",
    summary:
      "Synthetic AWS/Azure IAM keys, Active Directory Kerberos SPNs, and executive PDF beacon tripwires.",
    samplePrompt:
      "Deploy synthetic AWS IAM access key canary in our production VPC and design a zero-false-positive tripwire alert playbook",
    targetEnclaves: ["tech_cybersecurity", "tech_software", "telecom_digital_infrastructure"],
    deliverables: ["IAM Honeytoken Spec", "Kerberos SPN Decoy", "SOC Alert Playbook"],
  },
  {
    key: "war_room",
    id: "NOCTIS-WAR-001",
    name: "Autonomous War Room Sandbox",
    category: "cyber",
    categoryLabel: "Red vs Blue",
    badge: "Zero Payload",
    summary:
      "Red vs Blue autonomous duel generating Sigma rules, KQL hunting queries, and certified risk reduction.",
    samplePrompt:
      "Simulate unauthenticated API token exfiltration in the War Room and generate Blue Team Sigma detections and KQL hunts",
    targetEnclaves: ["tech_cybersecurity", "tech_software", "veterans_military"],
    deliverables: ["Sigma Detection Rule", "KQL Hunt Query", "Risk Delta Report"],
  },
  {
    key: "digital_twin",
    id: "NOCTIS-TWIN-001",
    name: "Topological Digital Twin",
    category: "cyber",
    categoryLabel: "Attack Graph",
    badge: "Blast Radius",
    summary:
      "Graph-theoretic lateral movement simulation across edge DMZs, VPCs, and isolated database choke points.",
    samplePrompt:
      "Map ransomware lateral traversal blast radius from edge VPN to internal database tier and identify minimal choke-point cuts",
    targetEnclaves: ["tech_cybersecurity", "telecom_digital_infrastructure", "energy_utilities_environment"],
    deliverables: ["Attack Path Graph", "Choke-Point Cuts", "Blast Radius Score"],
  },
  {
    key: "holodeck",
    id: "NOCTIS-HOLO-001",
    name: "3D Spatial Systems Holodeck",
    category: "cyber",
    categoryLabel: "Spatial Telemetry",
    badge: "3D Vector Space",
    summary:
      "3D node graph spatial engine visualizing infection propagation vectors and perimeter containment.",
    samplePrompt:
      "Structure a 3D spatial containment map for a multi-region cloud + on-prem hybrid cluster under active lateral threat",
    targetEnclaves: ["tech_cybersecurity", "telecom_digital_infrastructure", "creative_media_arts"],
    deliverables: ["Spatial Perimeter Map", "Propagation Vectors", "Containment Zones"],
  },
  {
    key: "auto_remediation",
    id: "NOCTIS-REMED-001",
    name: "Pre-Signed Auto-Remediation",
    category: "cyber",
    categoryLabel: "Remediation",
    badge: "Sub-Second Rollback",
    summary:
      "Deterministic forward remediation scripts paired with atomic one-click rollbacks for zero-downtime fixes.",
    samplePrompt:
      "Generate a pre-signed zero-downtime remediation runbook with atomic rollback checkpoints for a critical edge gateway CVE",
    targetEnclaves: ["tech_cybersecurity", "tech_software", "manufacturing_industrial"],
    deliverables: ["Forward Patch Script", "Atomic Rollback Plan", "Canary Health Gate"],
  },

  // 2. Quantum & Enclaves
  {
    key: "pqc",
    id: "NOCTIS-PQC-001",
    name: "Post-Quantum Migration Sentinel",
    category: "crypto",
    categoryLabel: "PQC Migration",
    badge: "NIST FIPS 203/204",
    summary:
      "Mosca's Theorem Y2Q exposure analysis, Kyber/ML-KEM-768 key exchange, and Dilithium/ML-DSA-65 signatures.",
    samplePrompt:
      "Audit enterprise TLS and long-lived archive ciphers for Harvest-Now-Decrypt-Later exposure under Mosca's Theorem with ML-KEM-768 migration steps",
    targetEnclaves: ["tech_cybersecurity", "finance_accounting", "law_gov_defense", "healthcare_medicine"],
    deliverables: ["Mosca Y2Q Audit", "ML-KEM-768 Plan", "ML-DSA-65 Signing Spec"],
  },
  {
    key: "enclave",
    id: "NOCTIS-ENCLAVE-001",
    name: "Confidential Enclave Attestation",
    category: "crypto",
    categoryLabel: "Hardware Root of Trust",
    badge: "SGX / SEV-SNP / CCA",
    summary:
      "Cryptographic quote verification with PCR measurement registers and untrusted host memory isolation.",
    samplePrompt:
      "Design an AMD SEV-SNP / Intel TDX confidential compute attestation checklist with PCR measurement verification",
    targetEnclaves: ["tech_cybersecurity", "tech_software", "healthcare_medicine", "finance_accounting"],
    deliverables: ["Attestation Policy", "PCR Baseline", "Host Isolation Spec"],
  },
  {
    key: "zk_proof",
    id: "NOCTIS-ZKPROOF-001",
    name: "Zero-Knowledge Audit Proofs",
    category: "crypto",
    categoryLabel: "zk-SNARK Groth16",
    badge: "Zero Disclosure",
    summary:
      "Mathematically prove solvency and patch compliance without disclosing internal asset values or hostnames.",
    samplePrompt:
      "Outline a Zero-Knowledge compliance proof showing 100% critical patch compliance and reserve solvency without leaking internal hostnames",
    targetEnclaves: ["finance_accounting", "tech_cybersecurity", "law_gov_defense"],
    deliverables: ["ZK Circuit Statement", "Public Verifier Spec", "Audit Compliance Receipt"],
  },
  {
    key: "steganography",
    id: "NOCTIS-STAG-001",
    name: "Steganographic Provenance Vault",
    category: "crypto",
    categoryLabel: "Forensic Watermark",
    badge: "Invisible & Tamper-Proof",
    summary:
      "Zero-width unicode cryptographic watermarking preserving document readability with instant tamper detection.",
    samplePrompt:
      "Explain how to embed an invisible tamper-evident cryptographic provenance watermark into executive PDFs and engineering blueprints",
    targetEnclaves: ["law_gov_defense", "tech_cybersecurity", "creative_media_arts", "trades_construction"],
    deliverables: ["Provenance Watermark", "Tamper Verification Steps", "Chain-of-Custody Log"],
  },
  {
    key: "air_gap",
    id: "NOCTIS-AIRGAP-001",
    name: "Sovereign Air-Gap Engine",
    category: "crypto",
    categoryLabel: "Local WebGPU / WASM",
    badge: "0 Outbound WAN Bytes",
    summary:
      "Strict zero-outbound hardware air-gap for classified, defense, and top-secret intelligence processing.",
    samplePrompt:
      "Build a zero-outbound air-gap verification protocol for running local AI/WASM workloads in classified or OT industrial facilities",
    targetEnclaves: ["veterans_military", "law_gov_defense", "energy_utilities_environment", "manufacturing_industrial"],
    deliverables: ["Zero-WAN Checklist", "Local WASM Manifest", "Egress Verification Gate"],
  },

  // 3. Epistemic Truth & Multi-Agent Intelligence
  {
    key: "circuit_breaker",
    id: "NOCTIS-CIRCUIT-001",
    name: "Epistemic Circuit Breaker",
    category: "epistemic",
    categoryLabel: "Hallucination Defense",
    badge: "Invariant Kill-Switch",
    summary:
      "Real-time mathematical and clinical invariant enforcer tripping an epistemic kill-switch on hallucinations.",
    samplePrompt:
      "Design deterministic mathematical and clinical invariant guardrails that trip an epistemic kill-switch before AI outputs reach production",
    targetEnclaves: ["healthcare_medicine", "finance_accounting", "tech_software", "science_laboratory_research"],
    deliverables: ["Invariant Ruleset", "Hallucination Tripwire", "Confidence Thresholds"],
  },
  {
    key: "truth_ledger",
    id: "NOCTIS-LEDGER-001",
    name: "Epistemic Truth Ledger",
    category: "epistemic",
    categoryLabel: "Merkle Proofs",
    badge: "SHA-256 Chain",
    summary:
      "Cryptographic Merkle tree verification tagging every claim with mathematical certainty and verifiable proofs.",
    samplePrompt:
      "Construct a SHA-256 Merkle truth ledger methodology to verify technical specifications, audit claims, and supply-chain records",
    targetEnclaves: ["finance_accounting", "law_gov_defense", "science_laboratory_research", "commerce_small_business"],
    deliverables: ["Merkle Claim Tree", "Citation Verification", "Immutable Audit Digest"],
  },
  {
    key: "work_swarm",
    id: "NOCTIS-SWARM-001",
    name: "Autonomous Work Swarm",
    category: "epistemic",
    categoryLabel: "Multi-Agent Swarm",
    badge: "4-Stage Pipeline",
    summary:
      "Collaborative 4-agent swarm: Telemetry Harvester, Quant Solver, Adversarial Challenger, and Executive Publisher.",
    samplePrompt:
      "Orchestrate a 4-stage Autonomous Work Swarm (Harvester -> Quant Solver -> Challenger -> Publisher) for an enterprise cloud & facility upgrade",
    targetEnclaves: ["tech_software", "commerce_small_business", "finance_accounting", "trades_construction"],
    deliverables: ["4-Agent Pipeline", "Adversarial Critique", "Executive Decision Brief"],
  },
  {
    key: "council",
    id: "NOCTIS-COUNCIL-001",
    name: "Council of Engines",
    category: "epistemic",
    categoryLabel: "Consensus Studio",
    badge: "Adversarial Debate",
    summary:
      "Multi-agent deliberative debate pitting cyber, financial, legal, and engineering engines for synthesized consensus.",
    samplePrompt:
      "Convene the Council of Engines (Cyber, Finance, Legal, Engineering) to weigh sovereign on-prem vs hybrid cloud infrastructure",
    targetEnclaves: ["finance_accounting", "law_gov_defense", "tech_cybersecurity", "franchise_networks"],
    deliverables: ["4-Pillar Debate Matrix", "Risk Tradeoffs", "Synthesized Consensus"],
  },
  {
    key: "cognitive_sandbox",
    id: "NOCTIS-SANDBOX-001",
    name: "Self-Evolving Cognitive Sandbox",
    category: "epistemic",
    categoryLabel: "DPO Training",
    badge: "Zero-Drift Tuning",
    summary:
      "Dynamic benchmark calibration synthesizing DPO pairs from corrections to eliminate model drift.",
    samplePrompt:
      "Create a zero-drift benchmark calibration and DPO preference pair workflow for domain-specific professional AI assistants",
    targetEnclaves: ["tech_software", "education_workforce", "science_laboratory_research"],
    deliverables: ["Calibration Suite", "DPO Pair Template", "Drift Alert Thresholds"],
  },

  // 4. Governance, Crisis & Live Telemetry
  {
    key: "crisis_negotiation",
    id: "NOCTIS-NASH-001",
    name: "Game-Theoretic Crisis Negotiation",
    category: "governance",
    categoryLabel: "Nash Equilibrium",
    badge: "OFAC Enforced",
    summary:
      "Empirical ransomware discount modeling, leak probability calibration, and strict OFAC sanctions compliance.",
    samplePrompt:
      "Provide an OFAC-compliant cyber incident crisis response and recovery decision framework comparing clean restore vs downtime exposure",
    targetEnclaves: ["tech_cybersecurity", "law_gov_defense", "finance_accounting", "community_civic_security"],
    deliverables: ["OFAC Compliance Gate", "Recovery Cost Matrix", "Executive Comms Plan"],
  },
  {
    key: "lex_synthesizer",
    id: "NOCTIS-LEX-001",
    name: "Cross-Border Regulatory Synthesizer",
    category: "governance",
    categoryLabel: "Conflict of Laws",
    badge: "EU AI Act / CLOUD Act / SEC",
    summary:
      "Synthesizes mutually irreconcilable cross-border regulations into legally defensible tier-1 compliance protocols.",
    samplePrompt:
      "Harmonize SEC 4-day cyber incident disclosure (Item 1.05) with GDPR Art. 33 72-hour breach notice and EU NIS2 reporting timelines",
    targetEnclaves: ["law_gov_defense", "finance_accounting", "tech_cybersecurity", "healthcare_medicine"],
    deliverables: ["Unified Reporting Clock", "Jurisdiction Matrix", "Defensible Protocol"],
  },
  {
    key: "live_feeds",
    id: "NOCTIS-FEEDS-001",
    name: "Live Telemetry Feeds",
    category: "governance",
    categoryLabel: "Market & Security",
    badge: "SEC EDGAR / FRED / KEV",
    summary:
      "Continuous streaming feeds for US Treasury yield curves, SEC EDGAR 10-K/8-K filings, and CISA KEV exploits.",
    samplePrompt:
      "Summarize today's highest-priority CISA Known Exploited Vulnerabilities and key operational risks for engineering & executive teams",
    targetEnclaves: ["tech_cybersecurity", "finance_accounting", "commerce_small_business", "energy_utilities_environment"],
    deliverables: ["Live CISA KEV Digest", "Macro Risk Signal", "Patch Priority Queue"],
  },
]

export const NOCTIS_FRONTIER_STUDIO_TRACKS: NoctisFrontierStudioTrack[] = [
  {
    id: "frontier-engineering",
    domain: "Frontier Engineering Solvers",
    icon: "⚙️",
    badge: "20 Deterministic Solvers",
    moduleCount: 20,
    summary:
      "Physics-verified solvers from Noctis Frontiers covering SMR thermal hydraulics, fusion tokamaks, subsea HVDC grids, solid-state batteries, semiconductor cleanrooms, and direct air capture.",
    highlights: [
      "SMR Thermal Hydraulics & Fusion Tokamak Divertor",
      "Subsea HVDC Power Grid & Floating Wind Mooring",
      "Solid-State Battery Electrochemistry & Cleanroom ISO-1",
      "Supercritical Geothermal & Hypersonic Aeroheating",
    ],
    samplePrompt:
      "Give an engineering design brief comparing Subsea HVDC grid transmission losses vs Solid-State Battery utility storage for grid resilience",
    targetEnclaves: [
      "energy_utilities_environment",
      "manufacturing_industrial",
      "aviation_aerospace_maritime",
      "trades_construction",
      "science_laboratory_research",
    ],
  },
  {
    id: "clinical-acute-frontiers",
    domain: "Clinical & Acute Medicine Frontiers",
    icon: "🏥",
    badge: "Health-500 · 24 Modules",
    moduleCount: 24,
    summary:
      "Evidence-validated clinical decision support studios covering Health-500 benchmarks, DICOM CT/CXR vision, SMART-on-FHIR, ECG, mechanical ventilation, stroke reperfusion, toxicology, and antimicrobial stewardship.",
    highlights: [
      "DICOM Vision (Head CT Hemorrhage & ASPECTS Score)",
      "ICU Telemetry: Mechanical Ventilation, CRRT & Vasoactives",
      "Acute Resuscitation: Stroke, Sepsis, Burn & PALS",
      "SMART-on-FHIR R4 & Pharmacogenomics Safety",
    ],
    samplePrompt:
      "Provide a concise clinical reference brief on acute ischemic stroke reperfusion triage (ASPECTS scoring, imaging window, and key safety checks)",
    targetEnclaves: ["healthcare_medicine", "science_laboratory_research", "community_civic_security"],
  },
  {
    id: "quant-risk-frontiers",
    domain: "Quantitative Risk & Capital Frontiers",
    icon: "📈",
    badge: "Black-Scholes · VaR · Markowitz",
    moduleCount: 6,
    summary:
      "Institutional quantitative finance calculators covering Black-Scholes option Greeks, Monte Carlo Value-at-Risk (VaR), Markowitz tangency portfolio optimization, and macro yield curve telemetry.",
    highlights: [
      "Black-Scholes Option Pricing & Volatility Greeks",
      "Monte Carlo Value-at-Risk (95% / 99% CVaR)",
      "Markowitz Tangency Efficient Frontier Portfolio",
      "SEC EDGAR & Treasury Yield Macro Signals",
    ],
    samplePrompt:
      "Explain how corporate treasurers combine Monte Carlo VaR and Markowitz tangency allocation to hedge interest-rate and commodity cost swings",
    targetEnclaves: ["finance_accounting", "commerce_small_business", "franchise_networks"],
  },
  {
    id: "robotics-scada-frontiers",
    domain: "Industrial Robotics, PLC & SCADA Frontiers",
    icon: "🤖",
    badge: "IEC 61131-3 · Modbus TCP",
    moduleCount: 8,
    summary:
      "Operational-technology engineering tools for auditing PLC Structured Text, inspecting Modbus TCP industrial frames, and computing 6-DOF robotic arm forward kinematics.",
    highlights: [
      "PLC Structured Text Security & Logic Auditor",
      "Modbus TCP Frame & OT Perimeter Inspector",
      "Robotic Arm Forward Kinematics & Safety Zones",
      "Air-Gapped Industrial Controls Hardening",
    ],
    samplePrompt:
      "List the top 5 safety and security checks when auditing PLC Structured Text and Modbus TCP controllers on a manufacturing or HVAC building automation floor",
    targetEnclaves: [
      "manufacturing_industrial",
      "trades_construction",
      "automotive_mechanics",
      "energy_utilities_environment",
      "telecom_digital_infrastructure",
    ],
  },
  {
    id: "regulatory-fda-frontiers",
    domain: "Regulatory, FDA & Compliance Frontiers",
    icon: "⚖️",
    badge: "FDA 510(k) · HIPAA · EU AI Act",
    moduleCount: 10,
    summary:
      "Automated regulatory dossier & governance frameworks covering FDA 510(k) substantial equivalence, FDA eSTAR software documentation levels, HIPAA technical safeguards, and cross-border AI compliance.",
    highlights: [
      "FDA 510(k) Substantial Equivalence & eSTAR Binder",
      "HIPAA Technical Safeguards & Encryption Audit",
      "EU AI Act High-Risk Classification & NIST RMF",
      "SEC / GDPR / NIS2 Cross-Border Harmonization",
    ],
    samplePrompt:
      "Summarize the core documentation milestones required for FDA 510(k) software-as-a-medical-device (SaMD) and HIPAA technical safeguard readiness",
    targetEnclaves: ["law_gov_defense", "healthcare_medicine", "tech_cybersecurity", "education_workforce"],
  },
]

export function getRecommendedEnginesForEnclave(enclaveId?: string): NoctisSovereignEngineItem[] {
  if (!enclaveId) return NOCTIS_SOVEREIGN_ENGINES.slice(0, 4)
  const matched = NOCTIS_SOVEREIGN_ENGINES.filter((e) => e.targetEnclaves.includes(enclaveId))
  if (matched.length >= 3) return matched.slice(0, 4)
  return Array.from(new Set([...matched, ...NOCTIS_SOVEREIGN_ENGINES])).slice(0, 4)
}

/**
 * Converts a live Noctis Frontier briefing (or user-run Sovereign Engine output)
 * into a clean, verifiable ConnectLn Home Feed Post with transparent provenance.
 */
export function buildConnectLnPostFromNoctisBriefing(params: {
  engineId: string
  engineName: string
  categoryLabel: string
  prompt: string
  briefingText: string
  enclaveId?: string
  authorName?: string
  authorHeadline?: string
  authorAvatar?: string
}): Post {
  const cleanBody = String(params.briefingText || "").trim()
  return {
    id: `noctis_frontier_post_${params.engineId.toLowerCase().replace(/[^a-z0-9]+/g, "_")}_${Date.now()}`,
    isUserCreated: true,
    feedCategory: "research",
    feedSubCategory: params.categoryLabel || "Noctis Frontiers",
    professionEnclave: params.enclaveId || "tech_cybersecurity",
    contentProvenance: "public_api",
    sourceLabel: `Noctis Frontier · ${params.engineId}`,
    author: {
      id: "noctis_sovereign_bridge",
      name: params.authorName || "Noctis Sovereign Intelligence",
      headline:
        params.authorHeadline ||
        `${params.engineName} (${params.engineId}) · Channeled from dstrike.app/noctis`,
      avatar: params.authorAvatar || "/brand/connectln-icon-256.png",
      connectionDegree: "You",
    },
    timestamp: "Just now",
    visibility: "Public",
    postType: "standard",
    content: `⚡ [${params.engineId} · ${params.engineName}]\nPrompt: ${params.prompt}\n\n${cleanBody}\n\n🔗 Powered by Noctis Sovereign Systems Desk (${NOCTIS_FRONTIER_WEB_URL})`,
    hashtags: [
      "#NoctisFrontiers",
      `#${params.engineId.replace(/[^a-zA-Z0-9]+/g, "")}`,
      "#SovereignIntelligence",
      "#ConnectLn",
    ],
    stats: {
      likesCount: 1,
      commentsCount: 0,
      repostsCount: 0,
      reactionsBreakdown: {
        like: 1,
        celebrate: 0,
        support: 0,
        love: 0,
        insightful: 0,
        funny: 0,
      },
    },
    userReaction: "like",
    isSaved: false,
    comments: [],
  }
}
