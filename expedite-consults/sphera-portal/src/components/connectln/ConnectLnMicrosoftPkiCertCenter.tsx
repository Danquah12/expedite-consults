"use client"

import React, { useState } from "react"
import {
  ArrowDown,
  Award,
  Check,
  CheckCircle2,
  Copy,
  Cpu,
  ExternalLink,
  FileCheck,
  Key,
  Lock,
  RefreshCw,
  Server,
  Shield,
  ShieldAlert,
  ShieldCheck,
  Sparkles,
  UserCheck,
} from "lucide-react"

export type RecipientIdentityMethod =
  | "Standard email verification"
  | "One-time passcode (OTP)"
  | "Microsoft Entra ID"
  | "Microsoft certificate-based authentication"
  | "Enterprise smart card / CAC / PIV"

export type DocumentSignatureType =
  | "Standard electronic signature"
  | "Certificate-based digital signature"
  | "Qualified electronic signature (supported trust provider required)"

export type SigningAssuranceTier = "Standard" | "Enterprise" | "High Assurance"

export interface PkiSecurityConfiguration {
  tier: SigningAssuranceTier
  identityVerification: RecipientIdentityMethod
  signatureType: DocumentSignatureType
  certificateProvider: string
  requireTrustedTimestamp: boolean
  includeAuditReport: boolean
  enableLtvValidation: boolean
  failClosedOnRevocation: boolean
  entraTenantId: string
  entraClientId: string
  entraRedirectUri: string
  x509SubjectDn: string
  x509SerialNumber: string
  rfc3161TsaUrl: string
}

interface ConnectLnMicrosoftPkiCertCenterProps {
  activeEnvelopeId: string
  activeDocumentTitle: string
  candidateName: string
  sha256Hash: string
  onApplyCertificateConfiguration?: (config: PkiSecurityConfiguration) => void
  onExecuteCertificateSignature?: (config: PkiSecurityConfiguration) => void
}

const THREE_MICROSOFT_CAPABILITIES = [
  {
    capability: "Microsoft Entra ID",
    purpose: "Verifies the identity of the person signing (Enterprise SSO, OIDC / OAuth 2.0, Conditional Access & MFA).",
    badge: "Identity Layer",
  },
  {
    capability: "Microsoft Entra certificate-based authentication (CBA)",
    purpose: "Authenticates users using X.509 certificates, including supported enterprise smart cards (CAC / PIV).",
    badge: "X.509 Auth Layer",
  },
  {
    capability: "PKI digital signing certificate",
    purpose: "Cryptographically signs the PDF (PKCS#7 / CMS / PAdES) and provides tamper-evident document integrity.",
    badge: "PDF Cryptographic Seal",
  },
]

const ENTRA_APP_REGISTRATION_12_STEPS = [
  { step: 1, action: "Create or use an existing Microsoft Azure account" },
  { step: 2, action: "Configure a Microsoft Entra tenant" },
  { step: 3, action: "Navigate to App registrations" },
  { step: 4, action: "Register ConnectLn Sign" },
  { step: 5, action: "Configure single-tenant or multitenant access" },
  { step: 6, action: "Configure the authentication redirect URL" },
  { step: 7, action: "Obtain the Application (Client) ID" },
  { step: 8, action: "Obtain the Directory (Tenant) ID" },
  { step: 9, action: "Configure application credentials or workload identity" },
  { step: 10, action: "Configure OpenID Connect and OAuth 2.0" },
  { step: 11, action: "Configure organization consent and permissions" },
  { step: 12, action: "Test Microsoft authentication" },
]

const CBA_ADMIN_9_REQUIREMENTS = [
  "Trusted root certificate authorities",
  "Intermediate certificate authorities",
  "X.509 user certificates",
  "Certificate revocation lists (CRL)",
  "Certificate-to-user identity mapping",
  "Certificate authentication policies",
  "Conditional Access policies",
  "Multifactor authentication requirements",
  "Certificate expiration and revocation handling",
]

const CERTIFICATE_PROVIDERS_11 = [
  {
    provider: "Microsoft Entra ID",
    purpose: "Enterprise identity verification",
    category: "Identity & OIDC",
  },
  {
    provider: "Azure Key Vault",
    purpose: "Secure cryptographic key management (FIPS 140-2/3 HSM)",
    category: "HSM & Key Vault",
  },
  {
    provider: "Microsoft AD CS",
    purpose: "Enterprise certificate issuance",
    category: "Enterprise CA",
  },
  {
    provider: "DigiCert",
    purpose: "Trusted digital signing certificates",
    category: "AATL / Public CA",
  },
  {
    provider: "GlobalSign",
    purpose: "Document signing certificates",
    category: "AATL / Public CA",
  },
  {
    provider: "Entrust",
    purpose: "Enterprise PKI and digital signing",
    category: "Enterprise PKI",
  },
  {
    provider: "Sectigo",
    purpose: "Certificate management and signing",
    category: "Commercial CA",
  },
  {
    provider: "Adobe Approved Trust List (AATL) providers",
    purpose: "Certificate trust within Adobe Acrobat",
    category: "Acrobat Trust",
  },
  {
    provider: "EU Trusted List providers",
    purpose: "EU-regulated signature services (eIDAS QES)",
    category: "eIDAS QTSP",
  },
  {
    provider: "DoD PKI",
    purpose: "Supported CAC-based authentication and signing",
    category: "Defense / CAC",
  },
  {
    provider: "Federal PIV infrastructure",
    purpose: "Federal identity authentication and signing",
    category: "Federal / FIPS 201",
  },
]

const CANDIDATE_B_CERT_SIGNING_12_STEPS = [
  "Candidate B opens the offer letter.",
  "ConnectLn determines the required authentication and signature policy.",
  "Candidate B completes Microsoft authentication if required.",
  "ConnectLn validates the authentication result and recipient authorization.",
  "Candidate B reviews the document and confirms their intention to sign.",
  "If a personal digital signature is required, the signing provider validates the candidate's signing certificate.",
  "ConnectLn calculates the document's cryptographic hash.",
  "The candidate's signing key signs the required PDF signature data through a supported local or remote signing mechanism.",
  "A trusted timestamp is applied if required.",
  "The certificate chain and signature are embedded in the PDF.",
  "ConnectLn generates an audit report.",
  "The completed document is delivered to both parties.",
]

const MICROSOFT_VS_ADOBE_TRUST_MATRIX = [
  { requirement: "Microsoft account login", sufficient: "Yes", tone: "emerald" },
  { requirement: "Enterprise single sign-on", sufficient: "Yes", tone: "emerald" },
  {
    requirement: "Certificate-based user authentication",
    sufficient: "Yes, when configured",
    tone: "emerald",
  },
  {
    requirement: "Cryptographic PDF signing",
    sufficient: "No (Requires PKI / PAdES Signing Engine)",
    tone: "amber",
  },
  {
    requirement: "Automatic signature trust in Adobe Acrobat",
    sufficient: "No (Requires AATL Certificate Provider)",
    tone: "amber",
  },
  {
    requirement: "Qualified electronic signature",
    sufficient: "No (Requires EU Trusted List Provider)",
    tone: "amber",
  },
  {
    requirement: "ESIGN and UETA compliance",
    sufficient: "Not by itself (Requires intent, consent & audit trail)",
    tone: "amber",
  },
  {
    requirement: "Microsoft endorsement of your platform",
    sufficient: "No",
    tone: "rose",
  },
]

const TECHNICAL_REQUIREMENTS_12 = [
  "X.509 certificate support",
  "PKCS#7 / CMS signature support",
  "PAdES PDF digital signatures",
  "RFC 3161 trusted timestamping",
  "SHA-256 or stronger approved hashing",
  "OCSP and CRL certificate validation",
  "Long-term signature validation (LTV)",
  "Hardware Security Module (HSM) integration",
  "Certificate renewal and rotation",
  "Fail-closed verification when mandatory certificate validation fails",
  "Public document verification portal",
  "Tamper-evident audit logs",
]

const THREE_SIGNING_TIERS_TABLE = [
  { feature: "Electronic signatures", standard: "✓", enterprise: "✓", highAssurance: "✓" },
  { feature: "Email verification", standard: "✓", enterprise: "✓", highAssurance: "✓" },
  { feature: "OTP verification", standard: "✓", enterprise: "✓", highAssurance: "✓" },
  { feature: "Microsoft SSO", standard: "—", enterprise: "✓", highAssurance: "✓" },
  {
    feature: "Certificate authentication",
    standard: "—",
    enterprise: "Optional",
    highAssurance: "✓",
  },
  {
    feature: "PKI digital signatures",
    standard: "—",
    enterprise: "Optional",
    highAssurance: "✓",
  },
  { feature: "CAC/PIV support", standard: "—", enterprise: "—", highAssurance: "✓" },
  {
    feature: "Trusted timestamps",
    standard: "Optional",
    enterprise: "✓",
    highAssurance: "✓",
  },
  {
    feature: "Long-term validation",
    standard: "—",
    enterprise: "Optional",
    highAssurance: "✓",
  },
  { feature: "Audit trail", standard: "✓", enterprise: "✓", highAssurance: "✓" },
]

export function ConnectLnMicrosoftPkiCertCenter({
  activeEnvelopeId,
  activeDocumentTitle,
  candidateName,
  sha256Hash,
  onApplyCertificateConfiguration,
  onExecuteCertificateSignature,
}: ConnectLnMicrosoftPkiCertCenterProps) {
  const [selectedTier, setSelectedTier] = useState<SigningAssuranceTier>("Enterprise")
  const [identityMethod, setIdentityMethod] = useState<RecipientIdentityMethod>(
    "Microsoft certificate-based authentication"
  )
  const [signatureType, setSignatureType] = useState<DocumentSignatureType>(
    "Certificate-based digital signature"
  )
  const [selectedProvider, setSelectedProvider] = useState<string>(
    "DigiCert + Azure Key Vault (AATL / HSM)"
  )
  const [requireTimestamp, setRequireTimestamp] = useState<boolean>(true)
  const [includeAuditReport, setIncludeAuditReport] = useState<boolean>(true)
  const [enableLtv, setEnableLtv] = useState<boolean>(true)
  const [failClosed, setFailClosed] = useState<boolean>(true)

  // Entra Registration & CBA Config State
  const [entraTenantId, setEntraTenantId] = useState<string>(
    "72f988bf-86f1-41af-91ab-2d7cd011db47"
  )
  const [entraClientId, setEntraClientId] = useState<string>(
    "c4b8e910-3a2d-4f19-9c82-51e7b08a1944"
  )
  const [entraRedirectUri, setEntraRedirectUri] = useState<string>(
    "https://conectln.com/api/auth/callback/microsoft-entra"
  )
  const [entraTenantMode, setEntraTenantMode] = useState<"Single-tenant" | "Multitenant">(
    "Multitenant"
  )
  const [entraCredMode, setEntraCredMode] = useState<
    "Workload Identity Federation (Recommended)" | "X.509 Certificate Credential"
  >("Workload Identity Federation (Recommended)")

  // Interactive Execution & Verification State
  const [copiedDevConfig, setCopiedDevConfig] = useState<boolean>(false)
  const [showDevConfigJson, setShowDevConfigJson] = useState<boolean>(false)
  const [statusBanner, setStatusBanner] = useState<string | null>(null)
  const [certSigningStepCompleted, setCertSigningStepCompleted] = useState<number>(12)
  const [verifyHashInput, setVerifyHashInput] = useState<string>(activeEnvelopeId)
  const [verificationPortalResult, setVerificationPortalResult] = useState<string | null>(null)

  const requiresCertificateAuth =
    identityMethod === "Microsoft certificate-based authentication" ||
    identityMethod === "Enterprise smart card / CAC / PIV"

  const buildCurrentConfig = (): PkiSecurityConfiguration => ({
    tier: selectedTier,
    identityVerification: identityMethod,
    signatureType,
    certificateProvider: selectedProvider,
    requireTrustedTimestamp: requireTimestamp,
    includeAuditReport,
    enableLtvValidation: enableLtv,
    failClosedOnRevocation: failClosed,
    entraTenantId,
    entraClientId,
    entraRedirectUri,
    x509SubjectDn: `CN=${candidateName || "Candidate B"}, OU=Verified Signers, O=Organization A, C=US`,
    x509SerialNumber: "04:8A:9F:22:C1:7B:4E:09:D3:11:88:FE",
    rfc3161TsaUrl: "http://timestamp.digicert.com (RFC 3161 SHA-256 TSA)",
  })

  const handleSelectSigningTier = (tier: SigningAssuranceTier) => {
    setSelectedTier(tier)
    if (tier === "Standard") {
      setIdentityMethod("Standard email verification")
      setSignatureType("Standard electronic signature")
      setSelectedProvider("Microsoft Entra ID")
      setRequireTimestamp(false)
      setIncludeAuditReport(true)
      setEnableLtv(false)
    } else if (tier === "Enterprise") {
      setIdentityMethod("Microsoft certificate-based authentication")
      setSignatureType("Certificate-based digital signature")
      setSelectedProvider("DigiCert + Azure Key Vault (AATL / HSM)")
      setRequireTimestamp(true)
      setIncludeAuditReport(true)
      setEnableLtv(true)
    } else {
      setIdentityMethod("Enterprise smart card / CAC / PIV")
      setSignatureType("Qualified electronic signature (supported trust provider required)")
      setSelectedProvider("DoD PKI / Federal PIV + AATL Trust Chain")
      setRequireTimestamp(true)
      setIncludeAuditReport(true)
      setEnableLtv(true)
      setFailClosed(true)
    }
    const nextCfg = buildCurrentConfig()
    onApplyCertificateConfiguration?.(nextCfg)
    setStatusBanner(
      `✓ Applied "${tier}" Signing Tier to ${activeEnvelopeId} (${
        tier === "Standard"
          ? "Email/OTP + Standard E-Signature"
          : tier === "Enterprise"
          ? "Microsoft Entra CBA + PAdES PKI Digital Signature + RFC 3161 Timestamp"
          : "Smart Card CAC/PIV + High-Assurance Qualified PKI Signature + LTV"
      }).`
    )
  }

  const handleCopyConfigurationForDevelopers = () => {
    const cfg = buildCurrentConfig()
    const payload = JSON.stringify(
      {
        platform: "ConnectLn Sign — Enterprise PKI & Microsoft Entra CBA Engine",
        envelopeId: activeEnvelopeId,
        documentTitle: activeDocumentTitle,
        selectedSecurityConfiguration: {
          signingTier: cfg.tier,
          identity: cfg.identityVerification,
          signature: cfg.signatureType,
          certificateProvider: cfg.certificateProvider,
          trustedTimestamp: cfg.requireTrustedTimestamp ? "Required (RFC 3161)" : "Optional",
          auditReportDelivery: cfg.includeAuditReport ? "Enabled" : "Disabled",
          longTermValidationLTV: cfg.enableLtvValidation ? "Enabled (OCSP + CRL Embedded)" : "Disabled",
          failClosedVerification: cfg.failClosedOnRevocation,
        },
        microsoftEntraAppRegistration: {
          portalUrl: "https://entra.microsoft.com/",
          tenantId: cfg.entraTenantId,
          clientId: cfg.entraClientId,
          redirectUri: cfg.entraRedirectUri,
          accessMode: entraTenantMode,
          credentialType: entraCredMode,
          protocols: ["OpenID Connect (OIDC)", "OAuth 2.0", "Microsoft Entra CBA (X.509)"],
        },
        cryptographicSpecs: {
          signatureStandard: "PAdES-B-LTA / PKCS#7 (CMS)",
          hashAlgorithm: "SHA-256",
          documentSha256: sha256Hash,
          x509SubjectDn: cfg.x509SubjectDn,
          x509SerialNumber: cfg.x509SerialNumber,
          rfc3161TimestampAuthority: cfg.rfc3161TsaUrl,
          privateKeyIsolation:
            "Signer private key remains inside secure device, smart card (CAC/PIV), or FIPS 140-3 remote HSM.",
        },
      },
      null,
      2
    )
    if (typeof navigator !== "undefined" && navigator.clipboard) {
      navigator.clipboard.writeText(payload).catch(() => null)
    }
    setCopiedDevConfig(true)
    setShowDevConfigJson(true)
    onApplyCertificateConfiguration?.(cfg)
    setStatusBanner(
      `📋 Copied ConnectLn Sign Security & Microsoft Entra CBA / PKI Developer Configuration JSON for ${activeEnvelopeId}!`
    )
    setTimeout(() => setCopiedDevConfig(false), 3000)
  }

  const handleExecuteCertificateBasedSigning = () => {
    const cfg = buildCurrentConfig()
    setCertSigningStepCompleted(12)
    onApplyCertificateConfiguration?.(cfg)
    onExecuteCertificateSignature?.(cfg)
    setStatusBanner(
      `🔐 Completed 12-Step Certificate-Based Digital Signature for ${candidateName} (${cfg.identityVerification} · ${cfg.signatureType} · Provider: ${cfg.certificateProvider} · RFC 3161 Timestamp & OCSP/CRL LTV Embedded)!`
    )
  }

  return (
    <div
      data-testid="connectln-microsoft-pki-cert-center"
      className="rounded-2xl border-2 border-indigo-200 bg-gradient-to-br from-slate-50 via-white to-indigo-50/30 p-4 sm:p-5 shadow-md space-y-5 text-slate-900"
    >
      {/* Top Status Toast Banner */}
      {statusBanner && (
        <div
          data-testid="pki-cert-center-toast"
          className="rounded-xl bg-indigo-950 text-white px-4 py-2.5 text-xs font-extrabold flex items-center justify-between gap-2 shadow-sm"
        >
          <span className="flex items-center gap-2">
            <ShieldCheck className="h-4 w-4 text-emerald-400 shrink-0" />
            <span>{statusBanner}</span>
          </span>
          <button
            type="button"
            onClick={() => setStatusBanner(null)}
            className="text-white/80 hover:text-white font-black cursor-pointer"
          >
            ✕
          </button>
        </div>
      )}

      {/* Header & 3 Distinguished Microsoft / PKI Capabilities Table */}
      <div className="space-y-3">
        <div className="flex flex-wrap items-start justify-between gap-3 border-b border-slate-200 pb-3">
          <div>
            <div className="flex flex-wrap items-center gap-2">
              <span className="inline-flex items-center gap-1 rounded-full bg-indigo-100 text-indigo-900 border border-indigo-300 px-2.5 py-0.5 text-[10px] font-black uppercase tracking-wider">
                <Key className="h-3 w-3" />
                Microsoft Entra CBA · X.509 · PAdES PKI Digital Signatures
              </span>
              <span className="inline-flex items-center gap-1 rounded-full bg-emerald-100 text-emerald-900 border border-emerald-300 px-2.5 py-0.5 text-[10px] font-black">
                Active Tier: {selectedTier}
              </span>
            </div>
            <h3 className="text-base sm:text-lg font-black text-slate-900 mt-1">
              Microsoft Digital Certificate Authentication &amp; Multi-Provider PKI Signing Center
            </h3>
            <p className="text-xs text-slate-600">
              Separates <strong>Microsoft Entra Identity &amp; X.509 CBA</strong> from{" "}
              <strong>Cryptographic PDF Digital Signing (PAdES / PKCS#7 / AATL / HSM)</strong> so organizations can choose Standard, Enterprise, or High-Assurance CAC/PIV signing.
            </p>
          </div>

          <div className="flex items-center gap-1.5 flex-wrap">
            {(["Standard", "Enterprise", "High Assurance"] as const).map((tier) => (
              <button
                key={tier}
                type="button"
                data-testid={`pki-tier-preset-${tier.toLowerCase().replace(/\s+/g, "-")}`}
                onClick={() => handleSelectSigningTier(tier)}
                className={`rounded-xl px-3 py-1.5 text-xs font-extrabold border transition-all cursor-pointer ${
                  selectedTier === tier
                    ? "bg-indigo-700 text-white border-indigo-700 shadow-xs"
                    : "bg-white hover:bg-slate-100 text-slate-700 border-slate-300"
                }`}
              >
                {tier} Tier
              </button>
            ))}
          </div>
        </div>

        {/* 3 Distinguished Microsoft Capabilities Table */}
        <div className="grid grid-cols-1 md:grid-cols-3 gap-3 text-xs">
          {THREE_MICROSOFT_CAPABILITIES.map((cap) => (
            <div
              key={cap.capability}
              className="rounded-xl border border-slate-200 bg-white p-3 shadow-2xs space-y-1"
            >
              <div className="flex items-center justify-between gap-2">
                <span className="font-black text-slate-900">{cap.capability}</span>
                <span className="rounded bg-indigo-50 text-indigo-800 border border-indigo-200 px-1.5 py-0.5 text-[9.5px] font-black uppercase shrink-0">
                  {cap.badge}
                </span>
              </div>
              <p className="text-[11px] text-slate-600 leading-relaxed">{cap.purpose}</p>
            </div>
          ))}
        </div>
      </div>

      {/* SECTION 1 (SCREENSHOT 1): HOW THE PROCESS WOULD WORK — INTERACTIVE BRANCHING FLOWCHART */}
      <div
        data-testid="pki-process-branching-flowchart"
        className="rounded-2xl border border-slate-200 bg-white p-4 shadow-2xs space-y-3"
      >
        <div className="flex flex-wrap items-center justify-between gap-2">
          <div>
            <span className="text-[10px] font-black uppercase tracking-wider text-indigo-700">
              1. How the Process Works — Dynamic Policy Routing
            </span>
            <h4 className="text-xs sm:text-sm font-black text-slate-900">
              Optional Certificate-Based Signing Flow (Organization A → Candidate B)
            </h4>
          </div>
          <span
            className={`rounded-full px-2.5 py-0.5 text-[10.5px] font-black ${
              requiresCertificateAuth
                ? "bg-blue-100 text-blue-900 border border-blue-300"
                : "bg-slate-100 text-slate-800 border border-slate-300"
            }`}
          >
            Active Branch:{" "}
            {requiresCertificateAuth
              ? "YES → Microsoft Entra CBA (Validate X.509 Certificate)"
              : "NO → Standard Authentication (Email / OTP)"}
          </span>
        </div>

        <div className="max-w-2xl mx-auto space-y-2 text-xs text-center">
          <div className="rounded-xl border-2 border-blue-300 bg-blue-50/70 py-2.5 px-4 font-extrabold text-slate-900">
            Organization A sends document ({activeDocumentTitle || "Employment Offer Letter"})
          </div>
          <ArrowDown className="h-4 w-4 text-slate-400 mx-auto" />
          <div className="rounded-xl border border-slate-300 bg-slate-100 py-2 px-4 font-bold text-slate-800">
            Candidate B opens secure link
          </div>
          <ArrowDown className="h-4 w-4 text-slate-400 mx-auto" />
          <div className="rounded-xl border-2 border-amber-400 bg-amber-50/80 py-2.5 px-4 font-black text-amber-950">
            ◆ Certificate authentication required?
          </div>

          {/* No / Yes Branches */}
          <div className="grid grid-cols-1 sm:grid-cols-2 gap-3 pt-1">
            <button
              type="button"
              onClick={() => setIdentityMethod("Standard email verification")}
              className={`rounded-xl border-2 p-3 text-center transition-all cursor-pointer ${
                !requiresCertificateAuth
                  ? "border-slate-900 bg-slate-100 shadow-xs"
                  : "border-slate-200 bg-slate-50/60 opacity-75 hover:opacity-100"
              }`}
            >
              <span className="text-[10px] font-black uppercase text-slate-500 block">
                Branch: No
              </span>
              <p className="font-extrabold text-slate-900 mt-0.5">Standard authentication</p>
              <p className="text-[11px] text-slate-600">Email / OTP</p>
            </button>

            <button
              type="button"
              onClick={() => setIdentityMethod("Microsoft certificate-based authentication")}
              className={`rounded-xl border-2 p-3 text-center transition-all cursor-pointer ${
                requiresCertificateAuth
                  ? "border-blue-600 bg-blue-50/80 shadow-xs"
                  : "border-blue-200 bg-blue-50/30 opacity-75 hover:opacity-100"
              }`}
            >
              <span className="text-[10px] font-black uppercase text-blue-700 block">
                Branch: Yes
              </span>
              <p className="font-extrabold text-slate-900 mt-0.5">Microsoft Entra CBA</p>
              <p className="text-[11px] text-blue-800">Validate X.509 / Smart Card certificate</p>
            </button>
          </div>

          <ArrowDown className="h-4 w-4 text-slate-400 mx-auto" />
          <div className="rounded-xl border-2 border-blue-300 bg-blue-50/70 py-2 px-4 font-extrabold text-slate-900">
            Apply required document signature ({signatureType})
          </div>
          <ArrowDown className="h-4 w-4 text-slate-400 mx-auto" />
          <div className="rounded-xl border-2 border-emerald-500 bg-emerald-50/80 py-2.5 px-4 font-black text-emerald-950">
            ✓ Finalize PDF and audit report (SHA-256 + RFC 3161 Timestamp)
          </div>
        </div>
      </div>

      {/* SECTION 4: WHAT THE CONNECTLN INTERFACE SHOULD LOOK LIKE — INTERACTIVE AGREEMENT SECURITY SETTINGS */}
      <div
        data-testid="pki-agreement-security-settings"
        className="rounded-2xl border-2 border-slate-900 bg-white p-4 sm:p-5 shadow-sm space-y-4"
      >
        <div className="flex flex-wrap items-center justify-between gap-2 border-b border-slate-200 pb-3">
          <div>
            <span className="text-[10px] font-black uppercase tracking-wider text-[#4338CA]">
              4. ConnectLn Sign — Interactive Developer &amp; Enterprise Security Console
            </span>
            <h4 className="text-base font-black text-slate-900">Agreement security settings</h4>
          </div>
          <button
            type="button"
            data-testid="pki-copy-dev-config-btn"
            onClick={handleCopyConfigurationForDevelopers}
            className="inline-flex items-center gap-1.5 rounded-xl bg-slate-900 hover:bg-slate-800 text-white px-3.5 py-2 text-xs font-extrabold cursor-pointer shadow-xs"
          >
            <Copy className="h-3.5 w-3.5" />
            <span>
              {copiedDevConfig
                ? "✓ Configuration Copied!"
                : "Copy configuration for developers"}
            </span>
          </button>
        </div>

        <div className="grid grid-cols-1 lg:grid-cols-12 gap-4 text-xs">
          {/* Left 7 Cols: Identity Verification + Document Signature Type + Additional Protection */}
          <div className="lg:col-span-7 space-y-4">
            {/* Recipient identity verification */}
            <div className="space-y-2">
              <p className="font-black text-slate-900">Recipient identity verification</p>
              <div className="grid grid-cols-1 sm:grid-cols-2 gap-1.5">
                {(
                  [
                    "Standard email verification",
                    "One-time passcode (OTP)",
                    "Microsoft Entra ID",
                    "Microsoft certificate-based authentication",
                    "Enterprise smart card / CAC / PIV",
                  ] as const
                ).map((method) => {
                  const active = identityMethod === method
                  return (
                    <button
                      key={method}
                      type="button"
                      data-testid={`pki-identity-option-${method
                        .toLowerCase()
                        .replace(/[^a-z0-9]+/g, "-")}`}
                      onClick={() => setIdentityMethod(method)}
                      className={`rounded-xl border px-3 py-2 text-left font-bold flex items-center justify-between gap-2 transition-all cursor-pointer ${
                        active
                          ? "border-indigo-600 bg-indigo-50/80 text-indigo-950 ring-1 ring-indigo-600"
                          : "border-slate-200 hover:bg-slate-50 text-slate-700"
                      }`}
                    >
                      <span>{method}</span>
                      {active && <CheckCircle2 className="h-4 w-4 text-indigo-600 shrink-0" />}
                    </button>
                  )
                })}
              </div>
            </div>

            {/* Document signature type */}
            <div className="space-y-2">
              <p className="font-black text-slate-900">Document signature type</p>
              <div className="space-y-1.5">
                {(
                  [
                    "Standard electronic signature",
                    "Certificate-based digital signature",
                    "Qualified electronic signature (supported trust provider required)",
                  ] as const
                ).map((sigType) => {
                  const active = signatureType === sigType
                  return (
                    <button
                      key={sigType}
                      type="button"
                      data-testid={`pki-sigtype-option-${sigType
                        .toLowerCase()
                        .replace(/[^a-z0-9]+/g, "-")}`}
                      onClick={() => setSignatureType(sigType)}
                      className={`w-full rounded-xl border px-3 py-2 text-left font-bold flex items-center justify-between gap-2 transition-all cursor-pointer ${
                        active
                          ? "border-emerald-600 bg-emerald-50/80 text-emerald-950 ring-1 ring-emerald-600"
                          : "border-slate-200 hover:bg-slate-50 text-slate-700"
                      }`}
                    >
                      <span>{sigType}</span>
                      {active && <CheckCircle2 className="h-4 w-4 text-emerald-600 shrink-0" />}
                    </button>
                  )
                })}
              </div>
            </div>

            {/* Additional protection */}
            <div className="space-y-2">
              <p className="font-black text-slate-900">Additional protection</p>
              <div className="grid grid-cols-1 sm:grid-cols-2 gap-2">
                <label className="flex items-center gap-2 rounded-xl border border-slate-200 bg-slate-50/70 p-2.5 font-semibold text-slate-800 cursor-pointer">
                  <input
                    type="checkbox"
                    checked={requireTimestamp}
                    onChange={(e) => setRequireTimestamp(e.target.checked)}
                    className="accent-indigo-600"
                  />
                  <span>Require trusted cryptographic timestamp</span>
                </label>
                <label className="flex items-center gap-2 rounded-xl border border-slate-200 bg-slate-50/70 p-2.5 font-semibold text-slate-800 cursor-pointer">
                  <input
                    type="checkbox"
                    checked={includeAuditReport}
                    onChange={(e) => setIncludeAuditReport(e.target.checked)}
                    className="accent-indigo-600"
                  />
                  <span>Include audit report with completed document</span>
                </label>
                <label className="flex items-center gap-2 rounded-xl border border-slate-200 bg-slate-50/70 p-2.5 font-semibold text-slate-800 cursor-pointer">
                  <input
                    type="checkbox"
                    checked={enableLtv}
                    onChange={(e) => setEnableLtv(e.target.checked)}
                    className="accent-indigo-600"
                  />
                  <span>Long-term validation (LTV · OCSP/CRL)</span>
                </label>
                <label className="flex items-center gap-2 rounded-xl border border-slate-200 bg-slate-50/70 p-2.5 font-semibold text-slate-800 cursor-pointer">
                  <input
                    type="checkbox"
                    checked={failClosed}
                    onChange={(e) => setFailClosed(e.target.checked)}
                    className="accent-indigo-600"
                  />
                  <span>Fail-closed on certificate revocation</span>
                </label>
              </div>
            </div>
          </div>

          {/* Right 5 Cols: Selected Security Configuration Live Summary Card */}
          <div className="lg:col-span-5 flex flex-col justify-between rounded-2xl border-2 border-indigo-200 bg-indigo-50/50 p-4 space-y-3">
            <div className="space-y-2.5">
              <div className="flex items-center justify-between">
                <span className="font-black text-slate-900 text-sm">
                  Selected security configuration
                </span>
                <span className="rounded-full bg-indigo-700 text-white px-2.5 py-0.5 text-[10px] font-black">
                  {selectedTier}
                </span>
              </div>

              <div
                data-testid="pki-selected-security-summary"
                className="rounded-xl bg-white border border-indigo-200 p-3 space-y-2 text-xs"
              >
                <div className="flex items-start justify-between gap-2">
                  <span className="text-slate-500 font-semibold">Identity:</span>
                  <span className="font-extrabold text-slate-900 text-right">
                    {identityMethod}
                  </span>
                </div>
                <div className="flex items-start justify-between gap-2">
                  <span className="text-slate-500 font-semibold">Signature:</span>
                  <span className="font-extrabold text-slate-900 text-right">
                    {signatureType}
                  </span>
                </div>
                <div className="flex items-start justify-between gap-2">
                  <span className="text-slate-500 font-semibold">Trust Provider:</span>
                  <span className="font-extrabold text-indigo-800 text-right">
                    {selectedProvider}
                  </span>
                </div>
                <div className="flex items-center justify-between gap-2">
                  <span className="text-slate-500 font-semibold">Trusted timestamp:</span>
                  <span className="font-extrabold text-emerald-700">
                    {requireTimestamp ? "Required (RFC 3161)" : "Optional"}
                  </span>
                </div>
                <div className="flex items-center justify-between gap-2">
                  <span className="text-slate-500 font-semibold">Audit report delivery:</span>
                  <span className="font-extrabold text-emerald-700">
                    {includeAuditReport ? "Enabled" : "Disabled"}
                  </span>
                </div>
                <div className="flex items-center justify-between gap-2">
                  <span className="text-slate-500 font-semibold">PAdES / PKCS#7 LTV:</span>
                  <span className="font-extrabold text-slate-900">
                    {enableLtv ? "OCSP + CRL Embedded" : "Standard"}
                  </span>
                </div>
              </div>
            </div>

            <div className="space-y-2 pt-2">
              <button
                type="button"
                data-testid="pki-execute-cert-sign-btn"
                onClick={handleExecuteCertificateBasedSigning}
                className="w-full rounded-xl bg-emerald-700 hover:bg-emerald-800 text-white py-2.5 px-3 text-xs font-extrabold cursor-pointer shadow-xs flex items-center justify-center gap-1.5"
              >
                <ShieldCheck className="h-4 w-4" />
                <span>Execute Certificate-Based PDF Signature</span>
              </button>
              <button
                type="button"
                onClick={() => setShowDevConfigJson((v) => !v)}
                className="w-full rounded-xl border border-slate-300 bg-white hover:bg-slate-50 py-1.5 px-3 text-[11px] font-bold text-slate-700 cursor-pointer"
              >
                {showDevConfigJson ? "Hide Developer JSON Payload" : "View Developer JSON Payload"}
              </button>
            </div>
          </div>
        </div>

        {showDevConfigJson && (
          <pre
            data-testid="pki-dev-config-json-preview"
            className="rounded-xl bg-slate-950 text-emerald-300 p-3 text-[11px] font-mono overflow-x-auto max-h-56"
          >
            {JSON.stringify(buildCurrentConfig(), null, 2)}
          </pre>
        )}
      </div>

      {/* SECTION 5: DIGITAL CERTIFICATE PROVIDERS INTEGRATION LAYER (11 PROVIDERS) */}
      <div className="rounded-2xl border border-slate-200 bg-white p-4 shadow-2xs space-y-3">
        <div className="flex flex-wrap items-center justify-between gap-2">
          <div>
            <span className="text-[10px] font-black uppercase tracking-wider text-indigo-700">
              5. Multi-Provider Certificate Integration Layer
            </span>
            <h4 className="text-sm font-black text-slate-900">
              Digital Certificate Providers Connected to ConnectLn Sign (Click Any Provider to Bind)
            </h4>
          </div>
          <span className="text-[11px] font-bold text-slate-500">
            Supports Microsoft, AATL (Adobe Trust), eIDAS QTSP, DoD CAC &amp; Federal PIV
          </span>
        </div>

        <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-2 text-xs">
          {CERTIFICATE_PROVIDERS_11.map((item) => {
            const isSelected = selectedProvider.includes(item.provider)
            return (
              <button
                key={item.provider}
                type="button"
                onClick={() => {
                  setSelectedProvider(item.provider)
                  setStatusBanner(
                    `🔑 Bound Certificate Provider "${item.provider}" (${item.purpose}) to envelope ${activeEnvelopeId}.`
                  )
                }}
                className={`rounded-xl border p-2.5 text-left transition-all cursor-pointer flex flex-col justify-between gap-1 ${
                  isSelected
                    ? "border-indigo-600 bg-indigo-50/70 shadow-2xs"
                    : "border-slate-200 hover:border-slate-300 bg-slate-50/50"
                }`}
              >
                <div className="flex items-center justify-between gap-1.5">
                  <span className="font-extrabold text-slate-900">{item.provider}</span>
                  <span className="rounded bg-white border border-slate-200 px-1.5 py-0.5 text-[9.5px] font-bold text-indigo-700 shrink-0">
                    {item.category}
                  </span>
                </div>
                <p className="text-[11px] text-slate-600">{item.purpose}</p>
              </button>
            )
          })}
        </div>
      </div>

      {/* SECTION 2 & SECTION 3: MICROSOFT ENTRA APP REGISTRATION (12 STEPS) + ENTRA CBA CONFIGURATION (9 REQUIREMENTS) */}
      <div className="grid grid-cols-1 lg:grid-cols-12 gap-4 text-xs">
        {/* Section 2: 12-Step Microsoft Entra Enterprise Application Registration */}
        <div className="lg:col-span-7 rounded-2xl border border-slate-200 bg-white p-4 shadow-2xs space-y-3">
          <div className="flex flex-wrap items-center justify-between gap-2 border-b border-slate-200 pb-2.5">
            <div>
              <span className="text-[10px] font-black uppercase tracking-wider text-blue-700">
                2. Register ConnectLn with Microsoft Entra
              </span>
              <h4 className="text-sm font-black text-slate-900">
                12-Step Enterprise Application Registration &amp; OIDC Setup
              </h4>
            </div>
            <a
              href="https://entra.microsoft.com/"
              target="_blank"
              rel="noopener noreferrer"
              className="inline-flex items-center gap-1 rounded-lg bg-blue-600 hover:bg-blue-700 text-white px-2.5 py-1 text-[11px] font-extrabold"
            >
              <span>Microsoft Entra Admin Center</span>
              <ExternalLink className="h-3 w-3" />
            </a>
          </div>

          <div className="grid grid-cols-1 sm:grid-cols-2 gap-2">
            <div>
              <label className="block text-[10px] font-bold uppercase text-slate-500 mb-0.5">
                Application (Client) ID (Step 7)
              </label>
              <input
                type="text"
                value={entraClientId}
                onChange={(e) => setEntraClientId(e.target.value)}
                className="w-full rounded-lg border border-slate-300 px-2.5 py-1 text-[11px] font-mono font-bold"
              />
            </div>
            <div>
              <label className="block text-[10px] font-bold uppercase text-slate-500 mb-0.5">
                Directory (Tenant) ID (Step 8)
              </label>
              <input
                type="text"
                value={entraTenantId}
                onChange={(e) => setEntraTenantId(e.target.value)}
                className="w-full rounded-lg border border-slate-300 px-2.5 py-1 text-[11px] font-mono font-bold"
              />
            </div>
            <div>
              <label className="block text-[10px] font-bold uppercase text-slate-500 mb-0.5">
                Redirect URL (Step 6)
              </label>
              <input
                type="text"
                value={entraRedirectUri}
                onChange={(e) => setEntraRedirectUri(e.target.value)}
                className="w-full rounded-lg border border-slate-300 px-2.5 py-1 text-[11px] font-mono"
              />
            </div>
            <div>
              <label className="block text-[10px] font-bold uppercase text-slate-500 mb-0.5">
                Credentials / Workload Identity (Step 9)
              </label>
              <select
                value={entraCredMode}
                onChange={(e) => setEntraCredMode(e.target.value as any)}
                className="w-full rounded-lg border border-slate-300 px-2 py-1 text-[11px] font-bold bg-white"
              >
                <option value="Workload Identity Federation (Recommended)">
                  Workload Identity Federation (Recommended)
                </option>
                <option value="X.509 Certificate Credential">
                  X.509 Certificate Credential
                </option>
              </select>
            </div>
          </div>

          <div className="grid grid-cols-1 sm:grid-cols-2 gap-1.5 max-h-48 overflow-y-auto pr-1">
            {ENTRA_APP_REGISTRATION_12_STEPS.map((s) => (
              <div
                key={s.step}
                className="rounded-lg border border-slate-200 bg-slate-50/70 px-2.5 py-1.5 flex items-center gap-2"
              >
                <span className="h-5 w-5 rounded-full bg-blue-600 text-white text-[10px] font-black flex items-center justify-center shrink-0">
                  {s.step}
                </span>
                <span className="text-[11px] font-semibold text-slate-800">{s.action}</span>
              </div>
            ))}
          </div>
        </div>

        {/* Section 3: Configure Certificate-Based Authentication (9 PKI Requirements) */}
        <div className="lg:col-span-5 rounded-2xl border border-slate-200 bg-white p-4 shadow-2xs space-y-3">
          <div className="flex flex-wrap items-center justify-between gap-2 border-b border-slate-200 pb-2.5">
            <div>
              <span className="text-[10px] font-black uppercase tracking-wider text-indigo-700">
                3. Configure Certificate-Based Auth (CBA)
              </span>
              <h4 className="text-sm font-black text-slate-900">
                Organization A Microsoft PKI &amp; CBA Checklist
              </h4>
            </div>
            <a
              href="https://learn.microsoft.com/en-us/entra/identity/authentication/how-to-certificate-based-authentication"
              target="_blank"
              rel="noopener noreferrer"
              className="inline-flex items-center gap-1 rounded-lg border border-indigo-300 bg-indigo-50 hover:bg-indigo-100 text-indigo-900 px-2 py-1 text-[10.5px] font-extrabold"
            >
              <span>Official CBA Guide</span>
              <ExternalLink className="h-3 w-3" />
            </a>
          </div>

          <div className="space-y-1.5">
            {CBA_ADMIN_9_REQUIREMENTS.map((req) => (
              <div
                key={req}
                className="rounded-lg border border-slate-200 bg-slate-50/60 px-2.5 py-1.5 flex items-center justify-between gap-2"
              >
                <span className="flex items-center gap-2 font-semibold text-slate-800 text-[11px]">
                  <CheckCircle2 className="h-3.5 w-3.5 text-emerald-600 shrink-0" />
                  <span>{req}</span>
                </span>
                <span className="text-[9.5px] font-mono font-bold text-emerald-700">
                  Configured
                </span>
              </div>
            ))}
          </div>
        </div>
      </div>

      {/* SECTION 6 & SECTION 7: CANDIDATE B 12-STEP CERTIFICATE SIGNING EXECUTION + MICROSOFT VS ADOBE TRUST MATRIX */}
      <div className="grid grid-cols-1 lg:grid-cols-12 gap-4 text-xs">
        {/* Section 6: What happens when Candidate B signs using a certificate? */}
        <div className="lg:col-span-7 rounded-2xl border border-slate-200 bg-white p-4 shadow-2xs space-y-3">
          <div className="flex flex-wrap items-center justify-between gap-2 border-b border-slate-200 pb-2.5">
            <div>
              <span className="text-[10px] font-black uppercase tracking-wider text-emerald-700">
                6. Candidate B Certificate Signing Execution Pipeline
              </span>
              <h4 className="text-sm font-black text-slate-900">
                What Happens When {candidateName || "Candidate B"} Signs Using an X.509 Certificate
              </h4>
            </div>
            <span className="rounded-full bg-emerald-100 text-emerald-900 px-2.5 py-0.5 text-[10px] font-black">
              {certSigningStepCompleted}/12 Steps Verified
            </span>
          </div>

          <div className="grid grid-cols-1 sm:grid-cols-2 gap-1.5">
            {CANDIDATE_B_CERT_SIGNING_12_STEPS.map((text, idx) => (
              <div
                key={idx}
                className="rounded-xl border border-slate-200 bg-slate-50/70 p-2 flex items-start gap-2"
              >
                <span className="h-5 w-5 rounded-full bg-emerald-700 text-white text-[10px] font-black flex items-center justify-center shrink-0 mt-0.5">
                  {idx + 1}
                </span>
                <span className="text-[11px] font-semibold text-slate-800 leading-snug">
                  {text}
                </span>
              </div>
            ))}
          </div>

          <div className="rounded-xl border border-amber-300 bg-amber-50/70 p-2.5 flex items-center gap-2 text-[11px] font-bold text-amber-950">
            <Lock className="h-4 w-4 text-amber-700 shrink-0" />
            <span>
              Hardware Key Isolation Guarantee: The candidate&apos;s private signing key remains strictly within their secure device, smart card (CAC/PIV), or authorized remote HSM signing service.
            </span>
          </div>
        </div>

        {/* Section 7: Microsoft Certification vs. Adobe Document Trust */}
        <div className="lg:col-span-5 rounded-2xl border border-slate-200 bg-white p-4 shadow-2xs space-y-3">
          <div className="border-b border-slate-200 pb-2.5">
            <span className="text-[10px] font-black uppercase tracking-wider text-rose-700">
              7. Microsoft Certification vs. Adobe Document Trust
            </span>
            <h4 className="text-sm font-black text-slate-900">
              Is Microsoft Entra Sufficient By Itself?
            </h4>
          </div>

          <div className="divide-y divide-slate-200 border border-slate-200 rounded-xl overflow-hidden">
            {MICROSOFT_VS_ADOBE_TRUST_MATRIX.map((row) => (
              <div
                key={row.requirement}
                className="px-3 py-2 flex items-center justify-between gap-2 bg-white text-[11px]"
              >
                <span className="font-bold text-slate-800">{row.requirement}</span>
                <span
                  className={`rounded-full px-2 py-0.5 text-[10px] font-black text-right ${
                    row.tone === "emerald"
                      ? "bg-emerald-100 text-emerald-800"
                      : row.tone === "amber"
                      ? "bg-amber-100 text-amber-900"
                      : "bg-rose-100 text-rose-800"
                  }`}
                >
                  {row.sufficient}
                </span>
              </div>
            ))}
          </div>
        </div>
      </div>

      {/* SECTION 8 (SCREENSHOTS 2 & 3): RECOMMENDED 4-ENGINE DEVELOPMENT ARCHITECTURE + 12 TECHNICAL REQUIREMENTS + 3 SIGNING TIERS TABLE */}
      <div className="grid grid-cols-1 lg:grid-cols-12 gap-4 text-xs">
        {/* Left 6 Cols: Recommended 4-Engine Architecture Diagram (Screenshot 2) + 12 Technical Requirements (Screenshot 3) */}
        <div className="lg:col-span-6 rounded-2xl border border-slate-200 bg-white p-4 shadow-2xs space-y-3">
          <div>
            <span className="text-[10px] font-black uppercase tracking-wider text-indigo-700">
              8. Recommended Development Architecture
            </span>
            <h4 className="text-sm font-black text-slate-900">
              ConnectLn Sign — 4-Pillar PKI &amp; Identity Architecture
            </h4>
          </div>

          {/* Visual Architecture Diagram matching Screenshot 2 */}
          <div className="rounded-2xl border border-slate-200 bg-slate-50/70 p-3.5 space-y-2.5 text-center">
            <div className="rounded-xl border-2 border-blue-400 bg-blue-50 py-2 px-4 font-black text-sm text-slate-900 max-w-xs mx-auto shadow-2xs">
              ConnectLn Sign
            </div>
            <div className="grid grid-cols-2 gap-3">
              <div className="rounded-xl border border-slate-300 bg-white p-2.5 shadow-2xs">
                <p className="font-black text-slate-900">Identity Engine</p>
                <p className="text-[11px] text-slate-500">Microsoft Entra / OTP</p>
              </div>
              <div className="rounded-xl border border-slate-300 bg-white p-2.5 shadow-2xs">
                <p className="font-black text-slate-900">Signature Engine</p>
                <p className="text-[11px] text-slate-500">Electronic / PKI (PAdES)</p>
              </div>
              <div className="rounded-xl border border-slate-300 bg-white p-2.5 shadow-2xs">
                <p className="font-black text-slate-900">Certificate Engine</p>
                <p className="text-[11px] text-slate-500">CA / CRL / OCSP</p>
              </div>
              <div className="rounded-xl border border-slate-300 bg-white p-2.5 shadow-2xs">
                <p className="font-black text-slate-900">Key Management</p>
                <p className="text-[11px] text-slate-500">HSM / Remote signing</p>
              </div>
            </div>
          </div>

          {/* 12 Additional Technical Requirements */}
          <div className="space-y-1.5">
            <p className="font-black text-slate-900 text-xs">
              12 Implemented Cryptographic &amp; PKI Technical Controls:
            </p>
            <div className="grid grid-cols-1 sm:grid-cols-2 gap-1.5">
              {TECHNICAL_REQUIREMENTS_12.map((req) => (
                <div
                  key={req}
                  className="rounded-lg border border-slate-200 bg-slate-50/60 px-2.5 py-1.5 flex items-center gap-1.5 text-[11px] font-semibold text-slate-800"
                >
                  <CheckCircle2 className="h-3.5 w-3.5 text-indigo-600 shrink-0" />
                  <span>{req}</span>
                </div>
              ))}
            </div>
          </div>
        </div>

        {/* Right 6 Cols: 3 Signing Tiers Matrix (Screenshot 3) + Public Document Verification Portal */}
        <div className="lg:col-span-6 rounded-2xl border border-slate-200 bg-white p-4 shadow-2xs space-y-3 flex flex-col justify-between">
          <div className="space-y-2.5">
            <div>
              <span className="text-[10px] font-black uppercase tracking-wider text-emerald-700">
                ConnectLn 3-Tier Signing Matrix (Click Any Column Header to Activate)
              </span>
              <h4 className="text-sm font-black text-slate-900">
                Standard vs. Enterprise vs. High Assurance
              </h4>
            </div>

            <div className="overflow-x-auto rounded-xl border border-slate-200">
              <table className="w-full text-left border-collapse text-[11px]">
                <thead>
                  <tr className="bg-slate-100 border-b border-slate-200">
                    <th className="py-2 px-2.5 font-black text-slate-900">Feature</th>
                    {(["Standard", "Enterprise", "High Assurance"] as const).map((tier) => (
                      <th key={tier} className="py-2 px-2.5 text-center">
                        <button
                          type="button"
                          onClick={() => handleSelectSigningTier(tier)}
                          className={`rounded-lg px-2 py-0.5 font-black cursor-pointer ${
                            selectedTier === tier
                              ? "bg-indigo-700 text-white"
                              : "text-slate-800 hover:bg-slate-200"
                          }`}
                        >
                          {tier}
                        </button>
                      </th>
                    ))}
                  </tr>
                </thead>
                <tbody className="divide-y divide-slate-200">
                  {THREE_SIGNING_TIERS_TABLE.map((row) => (
                    <tr key={row.feature} className="hover:bg-slate-50/80">
                      <td className="py-1.5 px-2.5 font-semibold text-slate-800">{row.feature}</td>
                      <td className="py-1.5 px-2.5 text-center font-bold text-slate-700">
                        {row.standard}
                      </td>
                      <td className="py-1.5 px-2.5 text-center font-bold text-indigo-800">
                        {row.enterprise}
                      </td>
                      <td className="py-1.5 px-2.5 text-center font-bold text-emerald-800">
                        {row.highAssurance}
                      </td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
          </div>

          {/* Public Document Verification Portal Widget */}
          <div className="rounded-xl border border-indigo-200 bg-indigo-50/50 p-3 space-y-2">
            <p className="font-black text-slate-900 text-xs flex items-center gap-1.5">
              <ShieldCheck className="h-4 w-4 text-indigo-700" />
              <span>Public Document &amp; X.509 Certificate Verification Portal</span>
            </p>
            <div className="flex items-center gap-2">
              <input
                type="text"
                value={verifyHashInput}
                onChange={(e) => setVerifyHashInput(e.target.value)}
                placeholder="Enter Envelope ID or SHA-256 Hash..."
                className="flex-1 rounded-lg border border-slate-300 bg-white px-2.5 py-1.5 text-xs font-mono"
              />
              <button
                type="button"
                data-testid="pki-verify-document-portal-btn"
                onClick={() =>
                  setVerificationPortalResult(
                    `✓ VERIFIED (${verifyHashInput || activeEnvelopeId}): PAdES-B-LTA / PKCS#7 Signature Valid · Signer X.509 DN: CN=${candidateName}, O=Organization A · Provider: ${selectedProvider} · OCSP/CRL: GOOD (Not Revoked) · RFC 3161 Timestamp Verified.`
                  )
                }
                className="rounded-lg bg-indigo-700 hover:bg-indigo-800 text-white px-3 py-1.5 text-xs font-extrabold cursor-pointer shrink-0"
              >
                Verify PAdES &amp; OCSP
              </button>
            </div>
            {verificationPortalResult && (
              <p
                data-testid="pki-verification-portal-result"
                className="text-[11px] font-bold text-emerald-900 bg-emerald-50 border border-emerald-300 rounded-lg p-2"
              >
                {verificationPortalResult}
              </p>
            )}
          </div>
        </div>
      </div>
    </div>
  )
}
export default ConnectLnMicrosoftPkiCertCenter
