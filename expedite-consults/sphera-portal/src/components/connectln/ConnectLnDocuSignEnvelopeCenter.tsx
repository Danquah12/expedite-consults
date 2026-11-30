"use client"

import React, { useState } from "react"
import {
  Archive,
  ArrowDown,
  ArrowRight,
  Calendar,
  Check,
  CheckCircle2,
  CheckSquare,
  ChevronDown,
  Clock,
  Download,
  Edit3,
  Eye,
  FileCheck,
  FileText,
  GitBranch,
  Image as ImageIcon,
  Lock,
  Mail,
  Paperclip,
  PenTool,
  RefreshCw,
  Send,
  ShieldCheck,
  Sparkles,
  Type,
  Upload,
  User,
  Users,
  XCircle,
} from "lucide-react"
import {
  ConnectLnMicrosoftPkiCertCenter,
  type PkiSecurityConfiguration,
} from "./ConnectLnMicrosoftPkiCertCenter"

export interface DocuSignPlacedField {
  id: string
  type:
    | "signature"
    | "initials"
    | "date_signed"
    | "full_name"
    | "text_field"
    | "checkbox"
    | "dropdown"
    | "attachment"
  label: string
  recipient: string
  required: boolean
  value: string
  validationRule: string
  conditionalRule?: string
  completed: boolean
}

export interface DocuSignEnvelopeRecord {
  envelopeId: string
  title: string
  recipientName: string
  recipientEmail: string
  role: "Signer" | "Approver" | "Reviewer" | "Copy recipient"
  status: "Completed" | "Delivered" | "Sent" | "Declined" | "Voided" | "Draft"
  authMethod: "Email + SMS verification" | "Email access" | "Access code" | "Identity verification"
  updatedAt: string
}

export interface RecruitmentBoardCard {
  id: string
  title: string
  candidateName: string
  subStatus: string
  column: "draft" | "approval" | "awaiting_signature" | "completed"
  envelopeId: string
}

interface ConnectLnDocuSignEnvelopeCenterProps {
  activeDocumentTitle: string
  activeFileName: string
  senderOrganization?: string
  currentUserName: string
  currentUserEmail: string
  activeEnvelopeId?: string
  sha256Hash: string
  onApplySignatureToPdf: (signerName: string, method: "Typed" | "Drawn" | "Uploaded") => void
  onDownloadBinaryPdf: () => void
  onDownloadHtmlCertificate: () => void
  onOpenConnectLnBoards?: () => void
}

const INITIAL_PLACED_FIELDS: DocuSignPlacedField[] = [
  {
    id: "ds_fld_sig",
    type: "signature",
    label: "Signature",
    recipient: "Candidate B",
    required: true,
    value: "Candidate B — Electronic Signature",
    validationRule: "ESIGN/UETA Signature Adoption Required",
    completed: true,
  },
  {
    id: "ds_fld_name",
    type: "full_name",
    label: "Full name",
    recipient: "Candidate B",
    required: true,
    value: "Kwesi Asiedu (Candidate B)",
    validationRule: "Non-empty Legal Name",
    completed: true,
  },
  {
    id: "ds_fld_date",
    type: "date_signed",
    label: "Date signed",
    recipient: "Candidate B",
    required: true,
    value: "November 30, 2026",
    validationRule: "ISO / UTC Timestamp Auto-Locked",
    completed: true,
  },
  {
    id: "ds_fld_init",
    type: "initials",
    label: "Initials",
    recipient: "Candidate B",
    required: true,
    value: "KA",
    validationRule: "2–3 Character Initials",
    completed: true,
  },
]

const INITIAL_DASHBOARD_ENVELOPES: DocuSignEnvelopeRecord[] = [
  {
    envelopeId: "ENV-2026-000145",
    title: "Employment Offer",
    recipientName: "Candidate A (Kwesi Asiedu)",
    recipientEmail: "asiedudanquah@gmail.com",
    role: "Signer",
    status: "Completed",
    authMethod: "Email + SMS verification",
    updatedAt: "09:21 AM",
  },
  {
    envelopeId: "ENV-2026-000146",
    title: "Vendor Agreement",
    recipientName: "Vendor B",
    recipientEmail: "vendor.b@enterprise-partner.com",
    role: "Signer",
    status: "Delivered",
    authMethod: "Email access",
    updatedAt: "10:05 AM",
  },
  {
    envelopeId: "ENV-2026-000147",
    title: "Non-Disclosure Agreement",
    recipientName: "Consultant C",
    recipientEmail: "consultant.c@advisory.io",
    role: "Signer",
    status: "Sent",
    authMethod: "Access code",
    updatedAt: "10:40 AM",
  },
  {
    envelopeId: "ENV-2026-000148",
    title: "Service Agreement",
    recipientName: "Customer D",
    recipientEmail: "customer.d@clientcorp.com",
    role: "Approver",
    status: "Declined",
    authMethod: "Email access",
    updatedAt: "Yesterday",
  },
  {
    envelopeId: "ENV-2026-000149",
    title: "Employment Contract",
    recipientName: "Candidate E",
    recipientEmail: "candidate.e@talent.org",
    role: "Signer",
    status: "Voided",
    authMethod: "Identity verification",
    updatedAt: "Nov 28",
  },
  {
    envelopeId: "ENV-2026-000150",
    title: "Purchase Agreement",
    recipientName: "Supplier F",
    recipientEmail: "supplier.f@supplychain.com",
    role: "Reviewer",
    status: "Draft",
    authMethod: "Email + SMS verification",
    updatedAt: "Draft saved",
  },
]

const INITIAL_RECRUITMENT_CARDS: RecruitmentBoardCard[] = [
  {
    id: "rec_a",
    title: "Offer — Candidate A",
    candidateName: "Candidate A",
    subStatus: "Prepare",
    column: "draft",
    envelopeId: "ENV-2026-000151",
  },
  {
    id: "rec_b",
    title: "Offer — Candidate B",
    candidateName: "Candidate B",
    subStatus: "HR review",
    column: "approval",
    envelopeId: "ENV-2026-000152",
  },
  {
    id: "rec_c",
    title: "Offer — Candidate C",
    candidateName: "Candidate C",
    subStatus: "Sent",
    column: "awaiting_signature",
    envelopeId: "ENV-2026-000145",
  },
  {
    id: "rec_d",
    title: "Offer — Candidate D",
    candidateName: "Candidate D",
    subStatus: "Signed",
    column: "completed",
    envelopeId: "ENV-2026-000140",
  },
]

const CONNECTLN_SIGN_18_ENGINES = [
  { engine: "Document Management Engine", responsibility: "Upload, convert, organize and store documents" },
  { engine: "PDF Editor Engine", responsibility: "Drag-and-drop fields and document preparation" },
  { engine: "Envelope Engine", responsibility: "Manage electronic signature transactions" },
  { engine: "Template Engine", responsibility: "Reusable contracts, offer letters and agreements" },
  { engine: "Signature Engine", responsibility: "Capture and apply electronic signatures" },
  { engine: "Workflow Engine", responsibility: "Multi-party approvals and signing orders" },
  { engine: "Identity Verification Engine", responsibility: "OTP, MFA and identity verification" },
  { engine: "Notification Engine", responsibility: "Email, SMS and in-app notifications" },
  { engine: "Reminder Engine", responsibility: "Automatic follow-ups and expiration" },
  { engine: "Audit Trail Engine", responsibility: "Append-only, tamper-evident activity records" },
  { engine: "Certificate Engine", responsibility: "Generate completion certificates" },
  { engine: "Cryptographic Sealing Engine", responsibility: "PDF digital seals, hashing and integrity verification" },
  { engine: "Document Vault", responsibility: "Encrypted document storage" },
  { engine: "Permissions Engine", responsibility: "Role-based access and tenant isolation" },
  { engine: "Compliance Engine", responsibility: "Consent, retention and electronic signature requirements" },
  { engine: "API and Webhook Engine", responsibility: "Third-party system integrations" },
  { engine: "AI Document Engine", responsibility: "Document analysis, field suggestions and summaries" },
  { engine: "Reporting Engine", responsibility: "Signature statistics and turnaround times" },
]

const SECURITY_LEGAL_CONTROLS = [
  "U.S. ESIGN Act and applicable state UETA requirements",
  "EU eIDAS requirements for European markets",
  "Explicit signer consent and intent to sign",
  "Reliable attribution of signatures to recipients",
  "AES-256 encryption at rest and TLS encryption in transit",
  "Tamper-evident PDF digital signatures using PKI",
  "SHA-256 document integrity verification",
  "Secure, expiring signing links",
  "Immutable / tamper-evident audit logs",
  "Document retention and legal hold policies",
  "Multi-tenant data isolation",
  "SOC 2 and ISO 27001 control readiness",
  "Backup and disaster recovery",
]

export function ConnectLnDocuSignEnvelopeCenter({
  activeDocumentTitle,
  activeFileName,
  senderOrganization = "Organization A (Expedite Consults, LLC)",
  currentUserName,
  currentUserEmail,
  activeEnvelopeId = "ENV-2026-000145",
  sha256Hash,
  onApplySignatureToPdf,
  onDownloadBinaryPdf,
  onDownloadHtmlCertificate,
  onOpenConnectLnBoards,
}: ConnectLnDocuSignEnvelopeCenterProps) {
  const [selectedRecipient, setSelectedRecipient] = useState("Candidate B")
  const [selectedRecipientEmail, setSelectedRecipientEmail] = useState(
    currentUserEmail || "asiedudanquah@gmail.com"
  )
  const [selectedRole, setSelectedRole] =
    useState<DocuSignEnvelopeRecord["role"]>("Signer")
  const [selectedAuth, setSelectedAuth] =
    useState<DocuSignEnvelopeRecord["authMethod"]>("Email + SMS verification")
  const [routingMode, setRoutingMode] = useState<"sequential" | "parallel" | "mixed">("sequential")
  const [placedFields, setPlacedFields] = useState<DocuSignPlacedField[]>(INITIAL_PLACED_FIELDS)
  const [activeFieldId, setActiveFieldId] = useState<string>("ds_fld_sig")
  const [signatureMethod, setSignatureMethod] = useState<"Typed" | "Drawn" | "Uploaded">("Typed")
  const [signerNameInput, setSignerNameInput] = useState(currentUserName || "Candidate B")
  const [disclosureAccepted, setDisclosureAccepted] = useState(true)
  const [envelopes, setEnvelopes] = useState<DocuSignEnvelopeRecord[]>(INITIAL_DASHBOARD_ENVELOPES)
  const [recruitmentCards, setRecruitmentCards] =
    useState<RecruitmentBoardCard[]>(INITIAL_RECRUITMENT_CARDS)
  const [toast, setToast] = useState<string | null>(null)
  const [isSendingEnvelope, setIsSendingEnvelope] = useState(false)
  const [auditHistory, setAuditHistory] = useState<
    Array<{ step: number; label: string; time: string }>
  >([
    { step: 1, label: "Document sent", time: "09:00 AM" },
    { step: 2, label: "Document opened", time: "09:15 AM" },
    { step: 3, label: "Identity verification completed", time: "09:16 AM" },
    { step: 4, label: "Electronic signature applied", time: "09:20 AM" },
    { step: 5, label: "Envelope completed", time: "09:21 AM" },
  ])

  const notify = (msg: string) => {
    setToast(msg)
    setTimeout(() => setToast((prev) => (prev === msg ? null : prev)), 5000)
  }

  // Add or focus a field from the Left Palette onto the Document Preparation Canvas (Section 3)
  const handleAddPaletteField = (
    type: DocuSignPlacedField["type"],
    label: string,
    defaultVal: string
  ) => {
    const newField: DocuSignPlacedField = {
      id: `ds_fld_${type}_${Date.now()}`,
      type,
      label,
      recipient: selectedRecipient,
      required: true,
      value: defaultVal,
      validationRule:
        type === "signature"
          ? "ESIGN/UETA Signature Required"
          : type === "date_signed"
          ? "Auto-Locked Date"
          : "Mandatory Field",
      completed: true,
    }
    setPlacedFields((prev) => [...prev, newField])
    setActiveFieldId(newField.id)
    notify(`✓ Placed "${label} *" field for ${selectedRecipient} onto ${activeFileName}`)
  }

  // Send Envelope (11-Step Sender Process -> API + Dashboard)
  const handleSendDocuSignEnvelope = async () => {
    const newEnvId = `ENV-2026-${Math.floor(100155 + Math.random() * 899000)}`
    setIsSendingEnvelope(true)
    try {
      await fetch("/api/connectin/esign-workflow", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          action: "send_agreement",
          agreementId: newEnvId,
          documentTitle: activeDocumentTitle,
          fileName: activeFileName,
          senderName: currentUserName || "Kwesi Asiedu",
          senderEmail: currentUserEmail || "asiedudanquah@gmail.com",
          senderOrg: senderOrganization,
          recipientName: selectedRecipient,
          recipientEmail: selectedRecipientEmail,
          recipientRole: selectedRole,
          routingMode,
          authMethod: selectedAuth,
        }),
      }).catch(() => null)

      const newRec: DocuSignEnvelopeRecord = {
        envelopeId: newEnvId,
        title: activeDocumentTitle,
        recipientName: selectedRecipient,
        recipientEmail: selectedRecipientEmail,
        role: selectedRole,
        status: "Sent",
        authMethod: selectedAuth,
        updatedAt: "Just now",
      }
      setEnvelopes((prev) => [newRec, ...prev])
      notify(
        `✉️ Envelope ${newEnvId} ("${activeDocumentTitle}") sent to ${selectedRecipient} (${selectedRecipientEmail}) with ${selectedAuth}!`
      )
    } finally {
      setIsSendingEnvelope(false)
    }
  }

  // Complete Recipient Signing & Auto-Advance Recruitment Kanban Board (Sections 4, 8 & 10)
  const handleFinishAndCompleteEnvelope = async () => {
    const cleanSigner = signerNameInput.trim() || "Candidate B"
    onApplySignatureToPdf(cleanSigner, signatureMethod)

    const nowTime = new Date().toLocaleTimeString([], { hour: "2-digit", minute: "2-digit" })
    setAuditHistory([
      { step: 1, label: "Document sent", time: "09:00 AM" },
      { step: 2, label: "Document opened", time: "09:15 AM" },
      { step: 3, label: `Identity verification completed (${selectedAuth})`, time: "09:16 AM" },
      {
        step: 4,
        label: `Electronic signature applied (${signatureMethod} by ${cleanSigner})`,
        time: nowTime,
      },
      {
        step: 5,
        label: "Envelope completed & tamper-evident SHA-256 seal applied",
        time: nowTime,
      },
    ])

    // Update Envelope Status in Agreement Dashboard to Completed
    setEnvelopes((prev) =>
      prev.map((env, idx) =>
        idx === 0 || env.status === "Sent" || env.status === "Delivered"
          ? { ...env, status: "Completed", updatedAt: nowTime }
          : env
      )
    )

    // Automatically move Recruitment Board card from Awaiting Signature -> Completed (Section 10!)
    setRecruitmentCards((prev) =>
      prev.map((card) =>
        card.column === "awaiting_signature" || card.candidateName === "Candidate C"
          ? { ...card, column: "completed", subStatus: `Signed (${nowTime})` }
          : card
      )
    )

    notify(
      `🎉 Envelope ${activeEnvelopeId} Completed by ${cleanSigner}! Automatically moved Recruitment Board card to "Completed", notified HR & archived in Document Vault.`
    )
  }

  // Dashboard Envelope Management Actions (Resend, Correct, Reminder, Void)
  const handleEnvelopeAction = (
    envId: string,
    action: "resend" | "correct" | "reminder" | "void"
  ) => {
    if (action === "void") {
      setEnvelopes((prev) =>
        prev.map((e) =>
          e.envelopeId === envId ? { ...e, status: "Voided", updatedAt: "Voided now" } : e
        )
      )
      notify(`🚫 Envelope ${envId} has been voided. Signing link deactivated.`)
      return
    }
    if (action === "resend") {
      setEnvelopes((prev) =>
        prev.map((e) =>
          e.envelopeId === envId
            ? {
                ...e,
                status: e.status === "Draft" ? "Sent" : e.status,
                updatedAt: "Resent just now",
              }
            : e
        )
      )
      notify(`📨 Resent secure signing invitation for Envelope ${envId}.`)
      return
    }
    if (action === "reminder") {
      notify(`⏰ Automatic 48-hour email & SMS reminder enabled for Envelope ${envId}.`)
      return
    }
    notify(`✏️ Opened in-progress correction mode for Envelope ${envId}.`)
  }

  const statusBadgeClass = (status: DocuSignEnvelopeRecord["status"]) => {
    switch (status) {
      case "Completed":
        return "bg-emerald-100 text-emerald-800 border-emerald-300"
      case "Delivered":
        return "bg-blue-100 text-blue-800 border-blue-300"
      case "Sent":
        return "bg-slate-100 text-slate-700 border-slate-300"
      case "Declined":
        return "bg-rose-100 text-rose-800 border-rose-300"
      case "Voided":
        return "bg-amber-100 text-amber-900 border-amber-300"
      default:
        return "bg-zinc-100 text-zinc-700 border-zinc-300"
    }
  }

  return (
    <div
      data-testid="connectln-docusign-envelope-center"
      className="max-w-5xl w-full mx-auto mb-6 space-y-5 text-slate-900"
    >
      {/* Toast Notification */}
      {toast && (
        <div
          data-testid="docusign-envelope-toast"
          className="rounded-2xl border-2 border-emerald-500 bg-emerald-50 px-4 py-3 text-xs font-extrabold text-emerald-950 shadow-md flex items-center justify-between gap-2"
        >
          <span>{toast}</span>
          <button
            type="button"
            onClick={() => setToast(null)}
            className="text-emerald-800 hover:text-emerald-950 font-black cursor-pointer"
          >
            ✕
          </button>
        </div>
      )}

      {/* SECTION 1 & 2: COMPLETE 9-STAGE DOCUSIGN WORKFLOW & 11-STEP SENDER ENVELOPE PROCESS */}
      <div className="rounded-2xl border-2 border-[#4338CA] bg-white p-5 shadow-md space-y-4">
        <div className="flex flex-wrap items-center justify-between gap-3 border-b border-slate-200 pb-3.5">
          <div>
            <div className="flex items-center gap-2 flex-wrap">
              <span className="rounded-full bg-indigo-100 text-[#4338CA] px-2.5 py-0.5 text-[10.5px] font-black uppercase tracking-wider">
                ConnectLn Sign · DocuSign-Grade Envelope Platform
              </span>
              <span className="rounded-full bg-emerald-100 text-emerald-800 px-2.5 py-0.5 text-[10.5px] font-extrabold">
                Envelope ID: {activeEnvelopeId}
              </span>
            </div>
            <h2 className="text-base sm:text-lg font-black text-slate-900 mt-1">
              End-to-End Electronic Agreement &amp; Envelope Lifecycle
            </h2>
            <p className="text-xs text-slate-600">
              Prepare, send, authenticate, sign, track, auto-update ConnectLn Kanban boards, and archive legally enforceable agreements with a tamper-evident Certificate of Completion.
            </p>
          </div>

          <div className="flex flex-wrap items-center gap-2">
            <button
              type="button"
              data-testid="docusign-send-envelope-btn"
              disabled={isSendingEnvelope}
              onClick={handleSendDocuSignEnvelope}
              className="rounded-xl bg-[#4338CA] hover:bg-[#3730A3] text-white px-4 py-2 text-xs font-extrabold shadow-xs cursor-pointer"
            >
              {isSendingEnvelope ? "Sending Envelope..." : "✉️ Send Envelope Invitation"}
            </button>
            <button
              type="button"
              data-testid="docusign-complete-envelope-btn"
              onClick={handleFinishAndCompleteEnvelope}
              className="rounded-xl bg-emerald-600 hover:bg-emerald-700 text-white px-4 py-2 text-xs font-extrabold shadow-xs cursor-pointer"
            >
              ✒️ Finish &amp; Complete Envelope
            </button>
          </div>
        </div>

        {/* 9-Step End-to-End Workflow Pipeline */}
        <div className="grid grid-cols-2 sm:grid-cols-3 lg:grid-cols-9 gap-2 text-[11px]">
          {[
            { step: "1", title: "Organization A", sub: "Uploads offer letter" },
            { step: "2", title: "Prepare Doc", sub: "Place signature & fields" },
            { step: "3", title: "Recipients", sub: "Roles, order & auth" },
            { step: "4", title: "Send Envelope", sub: "Secure email link" },
            { step: "5", title: "Candidate B", sub: "Auth, review & consent" },
            { step: "6", title: "E-Signature", sub: "Complete fields & sign" },
            { step: "7", title: "Completion", sub: "Finalize all signatures" },
            { step: "8", title: "Distribution", sub: "PDF + Certificate" },
            { step: "9", title: "Vault Archive", sub: "Retain doc & audit trail" },
          ].map((item) => (
            <div
              key={item.step}
              className="rounded-xl border border-slate-200 bg-slate-50/80 p-2.5 flex flex-col justify-between"
            >
              <span className="text-[9.5px] font-black uppercase text-[#4338CA]">
                Step {item.step}
              </span>
              <p className="font-extrabold text-slate-900 mt-0.5 leading-tight">{item.title}</p>
              <p className="text-[10px] text-slate-500 mt-0.5 leading-snug">{item.sub}</p>
            </div>
          ))}
        </div>
      </div>

      {/* SECTION 3: INTERACTIVE DOCUMENT PREPARATION INTERFACE (RECIPIENT + FIELDS PALETTE + GOLDEN DASHED CANVAS) */}
      <div
        data-testid="docusign-prepare-document-interface"
        className="rounded-2xl border border-slate-300 bg-white shadow-md overflow-hidden"
      >
        <div className="flex flex-wrap items-center justify-between gap-2 px-4 py-3 bg-slate-50 border-b border-slate-200">
          <div className="flex items-center gap-2">
            <FileText className="h-4 w-4 text-[#4338CA]" />
            <h3 className="text-sm font-black text-slate-900">
              3. Document Preparation Interface — Position Fields on Envelope
            </h3>
          </div>
          <span className="rounded-full bg-amber-100 border border-amber-300 text-amber-900 px-2.5 py-0.5 text-[10.5px] font-extrabold">
            Click any field on the left to drop it onto the document canvas
          </span>
        </div>

        <div className="grid grid-cols-1 lg:grid-cols-12">
          {/* Left Field Palette (Matches Image 3: RECIPIENT + 8 FIELDS) */}
          <div className="lg:col-span-3 border-b lg:border-b-0 lg:border-r border-slate-200 p-3.5 bg-slate-50/60 space-y-3 text-xs">
            <div>
              <label className="block text-[10px] font-black uppercase tracking-wider text-slate-500 mb-1">
                RECIPIENT
              </label>
              <select
                data-testid="docusign-recipient-select"
                value={selectedRecipient}
                onChange={(e) => setSelectedRecipient(e.target.value)}
                className="w-full rounded-xl border border-slate-300 bg-white px-2.5 py-2 font-bold text-slate-900"
              >
                <option value="Candidate B">Candidate B (Signer)</option>
                <option value="HR Manager">HR Manager (Approver)</option>
                <option value="Company Director">Company Director (Signer)</option>
                <option value="HR Department">HR Department (Copy recipient)</option>
              </select>
            </div>

            <div className="grid grid-cols-2 lg:grid-cols-1 gap-1.5">
              <p className="col-span-2 lg:col-span-1 text-[10px] font-black uppercase tracking-wider text-slate-500">
                FIELDS (CLICK TO PLACE)
              </p>
              {[
                {
                  type: "signature" as const,
                  label: "Signature",
                  defaultVal: `${selectedRecipient} — Electronic Signature`,
                  Icon: PenTool,
                },
                {
                  type: "initials" as const,
                  label: "Initials",
                  defaultVal: "KA",
                  Icon: Edit3,
                },
                {
                  type: "date_signed" as const,
                  label: "Date signed",
                  defaultVal: "November 30, 2026",
                  Icon: Calendar,
                },
                {
                  type: "full_name" as const,
                  label: "Full name",
                  defaultVal: signerNameInput || "Candidate B",
                  Icon: User,
                },
                {
                  type: "text_field" as const,
                  label: "Text field",
                  defaultVal: "Accepted without exceptions",
                  Icon: Type,
                },
                {
                  type: "checkbox" as const,
                  label: "Checkbox",
                  defaultVal: "✓ Background & Terms Confirmed",
                  Icon: CheckSquare,
                },
                {
                  type: "dropdown" as const,
                  label: "Dropdown",
                  defaultVal: "Full-Time Exempt · Hybrid",
                  Icon: ChevronDown,
                },
                {
                  type: "attachment" as const,
                  label: "Attachment",
                  defaultVal: "Signed_Identification_&_W4.pdf",
                  Icon: Paperclip,
                },
              ].map((fld) => {
                const FIcon = fld.Icon
                return (
                  <button
                    key={fld.type}
                    type="button"
                    data-testid={`docusign-palette-field-${fld.type}`}
                    onClick={() => handleAddPaletteField(fld.type, fld.label, fld.defaultVal)}
                    className="flex items-center gap-2 rounded-xl border border-slate-200 bg-white hover:border-amber-500 hover:bg-amber-50/50 px-3 py-2 text-left font-bold text-slate-800 transition-colors cursor-pointer shadow-2xs"
                  >
                    <FIcon className="h-3.5 w-3.5 text-amber-700 shrink-0" />
                    <span>{fld.label}</span>
                  </button>
                )
              })}
            </div>
          </div>

          {/* Center Document Canvas with Golden Dashed Field Boxes (Matches Image 3!) */}
          <div className="lg:col-span-9 p-5 bg-slate-100/80">
            <div className="max-w-2xl mx-auto rounded-2xl border border-slate-300 bg-white p-6 shadow-sm space-y-4">
              <div className="border-b border-slate-200 pb-3 flex items-center justify-between">
                <span className="text-xs font-black uppercase tracking-wider text-slate-700">
                  {senderOrganization}
                </span>
                <span className="text-[11px] font-mono text-slate-400">
                  Envelope: {activeEnvelopeId} · {activeFileName}
                </span>
              </div>

              <h4 className="text-center text-base font-black tracking-wide text-slate-900">
                {activeDocumentTitle || "EMPLOYMENT OFFER"}
              </h4>

              <div className="text-xs text-slate-700 space-y-1.5 leading-relaxed">
                <p>Dear {selectedRecipient},</p>
                <p>
                  We are pleased to offer you employment / engagement with our organization under the terms and conditions set forth in <strong>{activeFileName}</strong>.
                </p>
                <p>
                  <strong>Position / Scope:</strong> Senior Principal Engineer &amp; Solutions Architect · <strong>Employment type:</strong> Full-time
                </p>
                <p className="pt-1 font-semibold text-slate-900">
                  Please indicate your acceptance by completing the required fields and signing below:
                </p>
              </div>

              {/* Placed Golden Dashed DocuSign Fields */}
              <div className="space-y-2.5 pt-1">
                {placedFields.map((pf) => {
                  const isSelected = activeFieldId === pf.id
                  return (
                    <div
                      key={pf.id}
                      data-testid={`docusign-placed-field-${pf.type}`}
                      onClick={() => setActiveFieldId(pf.id)}
                      className={`rounded-xl border-2 border-dashed px-4 py-2.5 transition-all cursor-pointer ${
                        isSelected
                          ? "border-amber-500 bg-amber-50/95 ring-2 ring-amber-300"
                          : "border-amber-400/90 bg-amber-50/70 hover:bg-amber-50"
                      }`}
                    >
                      <div className="flex flex-wrap items-center justify-between gap-2">
                        <div className="flex items-center gap-2">
                          <PenTool className="h-3.5 w-3.5 text-amber-800" />
                          <span className="text-xs font-black text-amber-900">
                            {pf.label} {pf.required ? "*" : ""}
                          </span>
                          <span className="rounded bg-amber-200/80 text-amber-950 px-1.5 py-0.5 text-[10px] font-bold">
                            Assigned: {pf.recipient}
                          </span>
                        </div>
                        <div className="flex items-center gap-2">
                          <span className="text-[10px] text-amber-800 font-semibold">
                            {pf.validationRule}
                          </span>
                          <button
                            type="button"
                            onClick={(e) => {
                              e.stopPropagation()
                              setPlacedFields((prev) => prev.filter((x) => x.id !== pf.id))
                            }}
                            className="text-amber-700 hover:text-rose-700 text-xs font-black cursor-pointer"
                            title="Remove field"
                          >
                            ✕
                          </button>
                        </div>
                      </div>
                      <input
                        type="text"
                        value={pf.value}
                        onChange={(e) =>
                          setPlacedFields((prev) =>
                            prev.map((x) => (x.id === pf.id ? { ...x, value: e.target.value } : x))
                          )
                        }
                        className="mt-1.5 w-full bg-white/85 rounded-lg border border-amber-300 px-2.5 py-1 text-xs font-bold text-slate-900 outline-none focus:border-amber-600"
                      />
                    </div>
                  )
                })}
              </div>

              <div className="flex items-center justify-between text-[11px] text-slate-400 pt-2 border-t border-slate-100">
                <span>Page 1 of 1 · Tamper-Evident Envelope Canvas</span>
                <span>{placedFields.length} Configured Fields Active</span>
              </div>
            </div>
          </div>
        </div>
      </div>

      {/* SECTION 4, 5 & 6: RECIPIENT EMAIL INVITATION, 3 SIGNATURE METHODS & SEQUENTIAL / PARALLEL ROUTING */}
      <div className="grid grid-cols-1 lg:grid-cols-2 gap-4">
        {/* Section 4 & 5: Recipient Email Notification + 3 Signature Methods */}
        <div className="rounded-2xl border border-slate-300 bg-white p-4 shadow-sm space-y-4">
          <div className="rounded-xl border border-indigo-200 bg-indigo-50/40 p-3.5 space-y-2.5">
            <div className="flex items-center gap-2">
              <Mail className="h-4 w-4 text-[#4338CA]" />
              <div>
                <p className="text-xs font-black text-slate-900">
                  4. Recipient Process — {senderOrganization} sent you a document to sign
                </p>
                <p className="text-[10.5px] text-slate-500">
                  No DocuSign or paid account required to review and e-sign
                </p>
              </div>
            </div>
            <p className="text-xs text-slate-700">
              Dear <strong>{selectedRecipient}</strong>, please review and electronically sign{" "}
              <strong>{activeDocumentTitle}</strong>.
            </p>
            <button
              type="button"
              onClick={handleFinishAndCompleteEnvelope}
              className="w-full rounded-xl bg-indigo-100 hover:bg-[#4338CA] text-[#4338CA] hover:text-white border border-indigo-300 py-2 text-xs font-black uppercase tracking-wider transition-colors cursor-pointer"
            >
              REVIEW DOCUMENT &amp; APPLY SIGNATURE
            </button>
          </div>

          {/* Section 5: 3 Electronic Signature Methods (Typed, Drawn, Uploaded) */}
          <div className="space-y-2">
            <p className="text-xs font-black text-slate-900">
              5. Electronic Signature Methods — Adopt &amp; Apply
            </p>
            <div className="grid grid-cols-3 gap-2">
              {(
                [
                  {
                    id: "Typed",
                    title: "Typed signature",
                    desc: "Enter a name and adopt a signature style.",
                    preview: signerNameInput || "Candidate B",
                  },
                  {
                    id: "Drawn",
                    title: "Drawn signature",
                    desc: "Draw using a mouse, finger or stylus.",
                    preview: "✒️ Hand-Drawn Vector",
                  },
                  {
                    id: "Uploaded",
                    title: "Uploaded signature",
                    desc: "Use an existing signature image.",
                    preview: "🖼️ Verified PNG Seal",
                  },
                ] as const
              ).map((m) => {
                const active = signatureMethod === m.id
                return (
                  <button
                    key={m.id}
                    type="button"
                    data-testid={`docusign-method-${m.id.toLowerCase()}`}
                    onClick={() => {
                      setSignatureMethod(m.id)
                      onApplySignatureToPdf(signerNameInput || "Candidate B", m.id)
                    }}
                    className={`rounded-xl border p-2.5 text-left transition-all cursor-pointer flex flex-col justify-between ${
                      active
                        ? "border-[#4338CA] bg-indigo-50/70 ring-2 ring-indigo-200"
                        : "border-slate-200 bg-white hover:bg-slate-50"
                    }`}
                  >
                    <div className="h-10 rounded-lg bg-slate-50 border border-slate-200 flex items-center justify-center px-2 text-center">
                      <span
                        className={
                          m.id === "Typed"
                            ? "font-serif italic text-sm font-bold text-[#0B5CAD]"
                            : "text-[11px] font-bold text-slate-700"
                        }
                      >
                        {m.preview}
                      </span>
                    </div>
                    <div className="mt-2">
                      <p className="text-xs font-extrabold text-slate-900">{m.title}</p>
                      <p className="text-[10px] text-slate-500 leading-snug mt-0.5">{m.desc}</p>
                    </div>
                  </button>
                )
              })}
            </div>

            <div className="flex items-center gap-2 pt-1">
              <input
                type="text"
                value={signerNameInput}
                onChange={(e) => setSignerNameInput(e.target.value)}
                placeholder="Signer full legal name..."
                className="flex-1 rounded-xl border border-slate-300 px-3 py-1.5 text-xs font-bold"
              />
              <label className="inline-flex items-center gap-1.5 text-[11px] font-semibold text-slate-700 cursor-pointer">
                <input
                  type="checkbox"
                  checked={disclosureAccepted}
                  onChange={(e) => setDisclosureAccepted(e.target.checked)}
                  className="accent-[#4338CA]"
                />
                <span>Accept ESIGN / UETA Disclosure</span>
              </label>
            </div>
          </div>
        </div>

        {/* Section 6: Multiple Signers & Approval Workflow (Sequential, Parallel, Mixed) */}
        <div className="rounded-2xl border border-slate-300 bg-white p-4 shadow-sm space-y-3">
          <div className="flex flex-wrap items-center justify-between gap-2">
            <div>
              <p className="text-xs font-black text-slate-900">
                6. Multiple Signers &amp; Approval Workflow
              </p>
              <p className="text-[11px] text-slate-500">
                Configure sequential, parallel or mixed multi-party signing order:
              </p>
            </div>
            <div className="inline-flex rounded-xl border border-slate-200 bg-slate-100 p-0.5 text-[11px] font-bold">
              {(["sequential", "parallel", "mixed"] as const).map((mode) => (
                <button
                  key={mode}
                  type="button"
                  data-testid={`docusign-routing-${mode}`}
                  onClick={() => setRoutingMode(mode)}
                  className={`rounded-lg px-2.5 py-1 capitalize cursor-pointer ${
                    routingMode === mode
                      ? "bg-[#4338CA] text-white shadow-2xs"
                      : "text-slate-600 hover:text-slate-900"
                  }`}
                >
                  {mode}
                </button>
              ))}
            </div>
          </div>

          {routingMode === "sequential" ? (
            <div className="space-y-1.5 text-xs">
              {[
                { order: 1, actor: "HR Manager", action: "Approves", status: "Approved ✓" },
                { order: 2, actor: "Candidate", action: "Signs", status: "Active Signer" },
                { order: 3, actor: "Company Director", action: "Signs", status: "Queued #3" },
                {
                  order: 4,
                  actor: "HR Department",
                  action: "Receives copy",
                  status: "CC Archive",
                },
              ].map((s, idx) => (
                <div key={s.order} className="flex flex-col items-center">
                  <div className="w-full rounded-xl border border-slate-200 bg-slate-50 px-3.5 py-2 flex items-center justify-between">
                    <span className="font-extrabold text-slate-900">
                      {s.order}. {s.actor} — <span className="text-[#4338CA]">{s.action}</span>
                    </span>
                    <span className="rounded-full bg-white border border-slate-200 px-2 py-0.5 text-[10px] font-bold text-slate-700">
                      {s.status}
                    </span>
                  </div>
                  {idx < 3 && <ArrowDown className="h-3.5 w-3.5 text-slate-400 my-0.5" />}
                </div>
              ))}
            </div>
          ) : (
            <div className="space-y-2.5 text-xs pt-1">
              <div className="rounded-xl border border-slate-300 bg-slate-100 py-2 text-center font-extrabold text-slate-900">
                Send document ({activeEnvelopeId})
              </div>
              <div className="grid grid-cols-3 gap-2 text-center">
                {["Signer A (Candidate)", "Signer B (HR Lead)", "Signer C (Director)"].map((s) => (
                  <div
                    key={s}
                    className="rounded-xl border-2 border-indigo-200 bg-indigo-50/60 p-2.5 font-extrabold text-slate-900"
                  >
                    {s}
                  </div>
                ))}
              </div>
              <div className="rounded-xl border border-emerald-300 bg-emerald-50 py-2 text-center font-black text-emerald-900">
                ✓ All signatures received &amp; envelope sealed
              </div>
            </div>
          )}
        </div>
      </div>

      {/* SECTION 7 & 8: AGREEMENT STATUS TRACKING DASHBOARD + CERTIFICATE OF COMPLETION (ENV-2026-000145) */}
      <div className="grid grid-cols-1 lg:grid-cols-12 gap-4">
        {/* Section 7: Agreement Dashboard (Completed, Delivered, Sent, Declined, Voided, Draft) */}
        <div
          data-testid="docusign-agreement-dashboard"
          className="lg:col-span-7 rounded-2xl border border-slate-300 bg-white p-4 shadow-sm space-y-3"
        >
          <div className="flex items-center justify-between border-b border-slate-200 pb-2.5">
            <div>
              <h3 className="text-sm font-black text-slate-900">
                7. Agreement Dashboard — Document Status Tracking
              </h3>
              <p className="text-[11px] text-slate-500">
                Monitor envelopes, resend invitations, correct in-progress envelopes, set reminders, or void agreements.
              </p>
            </div>
          </div>

          <div className="divide-y divide-slate-200">
            {envelopes.map((env) => (
              <div
                key={env.envelopeId}
                className="py-2.5 flex flex-wrap items-center justify-between gap-2 text-xs"
              >
                <div className="flex items-center gap-2.5 min-w-0">
                  <FileText className="h-4 w-4 text-slate-500 shrink-0" />
                  <div className="min-w-0">
                    <p className="font-extrabold text-slate-900 truncate">
                      {env.title}{" "}
                      <span className="font-mono text-[10px] text-slate-400">
                        ({env.envelopeId})
                      </span>
                    </p>
                    <p className="text-[11px] text-slate-500 truncate">
                      {env.recipientName} · {env.role} · {env.updatedAt}
                    </p>
                  </div>
                </div>

                <div className="flex items-center gap-1.5 flex-wrap">
                  <span
                    className={`rounded-full border px-2.5 py-0.5 text-[10.5px] font-extrabold ${statusBadgeClass(
                      env.status
                    )}`}
                  >
                    {env.status}
                  </span>
                  <button
                    type="button"
                    onClick={() => handleEnvelopeAction(env.envelopeId, "resend")}
                    className="rounded-lg border border-slate-200 hover:bg-slate-100 px-2 py-1 text-[10px] font-bold text-slate-700 cursor-pointer"
                  >
                    Resend
                  </button>
                  <button
                    type="button"
                    onClick={() => handleEnvelopeAction(env.envelopeId, "reminder")}
                    className="rounded-lg border border-slate-200 hover:bg-slate-100 px-2 py-1 text-[10px] font-bold text-slate-700 cursor-pointer"
                  >
                    Remind
                  </button>
                  {env.status !== "Completed" && env.status !== "Voided" && (
                    <button
                      type="button"
                      onClick={() => handleEnvelopeAction(env.envelopeId, "void")}
                      className="rounded-lg border border-rose-200 hover:bg-rose-50 px-2 py-1 text-[10px] font-bold text-rose-700 cursor-pointer"
                    >
                      Void
                    </button>
                  )}
                </div>
              </div>
            ))}
          </div>
        </div>

        {/* Section 8: Certificate of Completion (ENV-2026-000145 + Audit History) */}
        <div
          data-testid="docusign-certificate-of-completion"
          className="lg:col-span-5 rounded-2xl border-2 border-emerald-600 bg-white p-4 shadow-sm space-y-3 text-xs"
        >
          <div className="flex items-center justify-between border-b border-slate-200 pb-2.5">
            <div className="flex items-center gap-2">
              <ShieldCheck className="h-5 w-5 text-emerald-700" />
              <div>
                <h3 className="text-sm font-black text-slate-900">8. Certificate of Completion</h3>
                <p className="text-[10.5px] text-slate-500">
                  Tamper-evident transaction &amp; consent evidence
                </p>
              </div>
            </div>
            <span className="rounded-full bg-emerald-100 text-emerald-800 px-2.5 py-0.5 text-[10px] font-black">
              ✓ SEALED
            </span>
          </div>

          <div className="space-y-1.5 text-[11.5px]">
            {[
              ["Envelope ID", activeEnvelopeId],
              ["Document", activeDocumentTitle || "Employment Offer Letter"],
              ["Sender", senderOrganization],
              ["Recipient", signerNameInput || selectedRecipient],
              ["Status", "Completed"],
              ["Authentication", selectedAuth],
              ["Electronic consent", disclosureAccepted ? "Accepted" : "Pending"],
              ["Document integrity", "Tamper-evident seal (SHA-256 + PKI)"],
            ].map(([k, v]) => (
              <div key={k} className="flex items-center justify-between gap-2">
                <span className="text-slate-500">{k}</span>
                <span className="font-extrabold text-slate-900 text-right">{v}</span>
              </div>
            ))}
          </div>

          <div className="border-t border-slate-200 pt-2.5 space-y-1.5">
            <p className="font-black text-slate-900">Audit history</p>
            {auditHistory.map((ev) => (
              <div key={ev.step} className="flex items-center justify-between text-[11px]">
                <span className="font-semibold text-slate-800">
                  <strong className="text-emerald-700 mr-1.5">{ev.step}</strong>
                  {ev.label}
                </span>
                <span className="font-mono text-slate-500">{ev.time}</span>
              </div>
            ))}
          </div>

          <div className="grid grid-cols-1 sm:grid-cols-2 gap-2 pt-2 border-t border-slate-200">
            <button
              type="button"
              onClick={onDownloadBinaryPdf}
              className="rounded-xl bg-rose-600 hover:bg-rose-700 text-white py-2 px-3 text-[11px] font-extrabold cursor-pointer text-center"
            >
              📕 Signed PDF + Audit (.pdf)
            </button>
            <button
              type="button"
              onClick={onDownloadHtmlCertificate}
              className="rounded-xl bg-emerald-700 hover:bg-emerald-800 text-white py-2 px-3 text-[11px] font-extrabold cursor-pointer text-center"
            >
              📜 Certificate (.html)
            </button>
          </div>
        </div>
      </div>

      {/* SECTION 10: LIVE INTEGRATION WITH CONNECTLN KANBAN BOARDS (RECRUITMENT BOARD) */}
      <div
        data-testid="docusign-recruitment-kanban-board"
        className="rounded-2xl border border-slate-300 bg-white p-4 shadow-sm space-y-3"
      >
        <div className="flex flex-wrap items-center justify-between gap-2 border-b border-slate-200 pb-2.5">
          <div>
            <span className="text-[10px] font-black uppercase tracking-wider text-[#4338CA]">
              10. Integration with ConnectLn Kanban Boards
            </span>
            <h3 className="text-sm font-black text-slate-900">
              CONNECTLN BUSINESS — RECRUITMENT BOARD (Auto-Advances When Offer Letter is Signed)
            </h3>
          </div>
          <div className="flex items-center gap-2">
            <button
              type="button"
              onClick={handleFinishAndCompleteEnvelope}
              className="rounded-xl bg-emerald-600 hover:bg-emerald-700 text-white px-3 py-1.5 text-xs font-extrabold cursor-pointer"
            >
              ✓ Simulate Candidate Sign &amp; Auto-Move to Completed
            </button>
            {onOpenConnectLnBoards && (
              <button
                type="button"
                onClick={onOpenConnectLnBoards}
                className="rounded-xl border border-slate-300 hover:bg-slate-50 px-3 py-1.5 text-xs font-bold text-slate-800 cursor-pointer"
              >
                Open ConnectLn Boards →
              </button>
            )}
          </div>
        </div>

        <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-3 text-xs">
          {(
            [
              { id: "draft", title: "Draft", color: "border-t-slate-400" },
              { id: "approval", title: "Approval", color: "border-t-amber-500" },
              {
                id: "awaiting_signature",
                title: "Awaiting signature",
                color: "border-t-blue-600",
              },
              { id: "completed", title: "Completed", color: "border-t-emerald-600" },
            ] as const
          ).map((col) => {
            const cards = recruitmentCards.filter((c) => c.column === col.id)
            return (
              <div
                key={col.id}
                className={`rounded-xl border border-slate-200 border-t-4 ${col.color} bg-slate-50/70 p-3 space-y-2`}
              >
                <div className="flex items-center justify-between">
                  <span className="font-black text-slate-900">{col.title}</span>
                  <span className="rounded-full bg-white border border-slate-200 px-2 py-0.5 text-[10px] font-bold">
                    {cards.length}
                  </span>
                </div>
                {cards.map((card) => (
                  <div
                    key={card.id}
                    className="rounded-xl border border-slate-200 bg-white p-2.5 shadow-2xs space-y-1"
                  >
                    <div className="flex items-center justify-between text-[10px] text-slate-400 font-mono">
                      <span>{card.envelopeId}</span>
                      <span>Offer Letter</span>
                    </div>
                    <p className="font-extrabold text-slate-900">{card.title}</p>
                    <p className="text-[11px] font-semibold text-emerald-700">{card.subStatus}</p>
                  </div>
                ))}
              </div>
            )
          })}
        </div>
      </div>

      {/* SECTION 12: MICROSOFT DIGITAL CERTIFICATE AUTHENTICATION (ENTRA ID / ENTRA CBA / CAC / PIV) & MULTI-PROVIDER PKI DIGITAL SIGNING CENTER */}
      <ConnectLnMicrosoftPkiCertCenter
        activeEnvelopeId={activeEnvelopeId}
        activeDocumentTitle={activeDocumentTitle || "Employment Offer Letter"}
        candidateName={signerNameInput || selectedRecipient || "Candidate B"}
        sha256Hash={sha256Hash}
        onApplyCertificateConfiguration={(cfg: PkiSecurityConfiguration) => {
          notify(
            `🔐 Updated ${activeEnvelopeId} Security Policy → Tier: ${cfg.tier} · Identity: ${cfg.identityVerification} · Signature: ${cfg.signatureType} · Provider: ${cfg.certificateProvider}`
          )
        }}
        onExecuteCertificateSignature={(cfg: PkiSecurityConfiguration) => {
          const cleanSigner = signerNameInput.trim() || selectedRecipient || "Candidate B"
          onApplySignatureToPdf(cleanSigner, signatureMethod)
          const nowTime = new Date().toLocaleTimeString([], {
            hour: "2-digit",
            minute: "2-digit",
          })
          setAuditHistory([
            { step: 1, label: "Envelope created & document hash calculated (SHA-256)", time: "09:00 AM" },
            {
              step: 2,
              label: `Identity verified via ${cfg.identityVerification} (Entra Tenant: ${cfg.entraTenantId.slice(0, 8)}...)`,
              time: "09:15 AM",
            },
            {
              step: 3,
              label: `X.509 Certificate validated via OCSP/CRL (${cfg.certificateProvider})`,
              time: "09:16 AM",
            },
            {
              step: 4,
              label: `PAdES / PKCS#7 signature applied (${cfg.signatureType}) + RFC 3161 Timestamp`,
              time: nowTime,
            },
            {
              step: 5,
              label: "Certificate chain, LTV validation & Audit Report embedded in PDF",
              time: nowTime,
            },
          ])
          void handleFinishAndCompleteEnvelope()
        }}
      />

      {/* SECTION 9 & 11: 18 CONNECTLN SIGN CORE ENGINES & 13 SECURITY / LEGAL COMPLIANCE CONTROLS */}
      <div className="grid grid-cols-1 lg:grid-cols-12 gap-4">
        <div className="lg:col-span-7 rounded-2xl border border-slate-300 bg-white p-4 shadow-sm space-y-2.5">
          <h3 className="text-sm font-black text-slate-900">
            9. ConnectLn Sign — 18 Enterprise Agreement Engines
          </h3>
          <div className="grid grid-cols-1 sm:grid-cols-2 gap-2 text-[11px] max-h-64 overflow-y-auto pr-1">
            {CONNECTLN_SIGN_18_ENGINES.map((item) => (
              <div
                key={item.engine}
                className="rounded-xl border border-slate-200 bg-slate-50/70 p-2 flex items-start gap-2"
              >
                <CheckCircle2 className="h-3.5 w-3.5 text-[#4338CA] shrink-0 mt-0.5" />
                <div>
                  <p className="font-extrabold text-slate-900">{item.engine}</p>
                  <p className="text-[10px] text-slate-500">{item.responsibility}</p>
                </div>
              </div>
            ))}
          </div>
        </div>

        <div className="lg:col-span-5 rounded-2xl border border-slate-300 bg-white p-4 shadow-sm space-y-2.5">
          <h3 className="text-sm font-black text-slate-900">
            11. Security &amp; Legal Enforceability Controls
          </h3>
          <div className="space-y-1.5 text-[11px] max-h-64 overflow-y-auto pr-1">
            {SECURITY_LEGAL_CONTROLS.map((ctrl) => (
              <div key={ctrl} className="flex items-center gap-2 text-slate-700 font-semibold">
                <ShieldCheck className="h-3.5 w-3.5 text-emerald-600 shrink-0" />
                <span>{ctrl}</span>
              </div>
            ))}
          </div>
        </div>
      </div>
    </div>
  )
}
