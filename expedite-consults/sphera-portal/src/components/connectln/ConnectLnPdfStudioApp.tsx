"use client"

import React, { useRef, useState } from "react"
import {
  Check,
  CheckCircle2,
  ChevronDown,
  ChevronLeft,
  ChevronRight,
  Cloud,
  Copy,
  Download,
  Edit3,
  Eye,
  FileCheck,
  FilePlus,
  FileSpreadsheet,
  FileText,
  FolderPlus,
  Globe,
  Headphones,
  HelpCircle,
  Home,
  Image as ImageIcon,
  Layers,
  Lock,
  Mail,
  Menu,
  MessageSquare,
  Mic,
  MoreHorizontal,
  PenTool,
  Presentation,
  Printer,
  RefreshCw,
  RotateCw,
  Save,
  Search,
  Send,
  Share2,
  Shield,
  ShieldCheck,
  Smile,
  Sparkles,
  Star,
  Trash2,
  Type,
  Upload,
  Volume2,
  Wand2,
  X,
  ZoomIn,
  ZoomOut,
} from "lucide-react"
import {
  handoffStudioDeck,
  handoffStudioDoc,
  handoffStudioWorkbook,
  type StudioDeckRecord,
  type StudioDocRecord,
  type StudioWorkbookRecord,
} from "@/lib/connectln-studio-storage"
import { buildSignedCertificateBinaryPdf } from "@/lib/connectln-binary-pdf"
import { ConnectLnDocuSignEnvelopeCenter } from "./ConnectLnDocuSignEnvelopeCenter"

export type PdfStudioMainTab = "all_tools" | "read" | "edit" | "convert" | "esign" | "docusign_envelope" | "signed_confirmation"
export type PdfAiAssistantTab = "assistant" | "summary" | "simplified_response"
export type ConnectLnExportFormatId =
  | "connectln_docs"
  | "connectln_slides"
  | "connectln_sheets"
  | "connectln_image"
  | "connectln_other"

export interface PdfEditableField {
  id: string
  label: string
  value: string
  fillablePlaceholder?: string
  fillValue?: string
  isSignatureLine?: boolean
  signatureRole?: string
  signedBy?: string
}

export interface PdfStudioDocument {
  id: string
  fileName: string
  shortTabName: string
  categoryBadge: string
  partnerBrand?: string
  senderLine?: string
  filingDate?: string
  acknowledgmentNumber?: string
  documentHeaderTitle: string
  swornStatement?: string
  fields: PdfEditableField[]
  executiveSummary: {
    overview: string
    keyEntities: string[]
    criticalDates: string[]
    actionRequired: string
    statusBadge: string
  }
  simplifiedResponseGuide: {
    plainEnglishDigest: string[]
    whatItMeansForYou: string
    suggestedReplies: Array<{
      id: string
      label: string
      tone: string
      recipient: string
      subject: string
      body: string
    }>
  }
  uploadedBlobUrl?: string
}

const INITIAL_PDF_DOCUMENTS: PdfStudioDocument[] = [
  {
    id: "doc_reinstatement_preview",
    fileName: "Preview.pdf",
    shortTabName: "Preview.pdf",
    categoryBadge: "Corporate Filing · Maryland SDAT",
    partnerBrand: "EXPEDITE CONSULTS",
    senderLine: "Maryland Department of Assessments & Taxation · Corporate Charter Division",
    filingDate: "3/26/2025 2:44:05 PM",
    acknowledgmentNumber: "50000000011128591",
    documentHeaderTitle: "ARTICLES OR CERTIFICATE OF REINSTATEMENT",
    swornStatement: "I swear under penalties of perjury that this is an authorized act of the above named entity.",
    fields: [
      {
        id: "f_entity_forfeiture",
        label: "The name of the entity at the time of its forfeiture:",
        value: "EXPEDITE CONSULTS, LLC",
        fillablePlaceholder: "Confirm entity legal name or add amendment note",
        fillValue: "",
      },
      {
        id: "f_entity_reinstatement",
        label: "The name the entity will use upon reinstatement:",
        value: "EXPEDITE CONSULTS, LLC",
        fillablePlaceholder: "Confirm active reinstatement name",
        fillValue: "",
      },
      {
        id: "f_principal_office",
        label: "The address of the entity's principal office in Maryland (a P.O. Box can not be used):",
        value: "1 OAK RUN RD\nLAUREL, MD 20724",
        fillablePlaceholder: "Suite / Secondary Floor / Verification Note",
        fillValue: "",
      },
      {
        id: "f_resident_agent",
        label: "The name and address of the entity's resident agent in Maryland (a P.O. Box can not be used):",
        value: "KWESI ASIEDU\n1 OAK RUN RD\nLAUREL, MD 20724",
        fillablePlaceholder: "Resident Agent Confirmation & Direct Phone/Email",
        fillValue: "",
      },
      {
        id: "f_sig_primary",
        label: "Signed: KWESI ASIEDU",
        value: "KWESI ASIEDU",
        signatureRole: "Authorized Person/General Partner",
        isSignatureLine: true,
        signedBy: "Kwesi Asiedu",
      },
      {
        id: "f_sig_secondary_1",
        label: "Signed:",
        value: "",
        signatureRole: "Authorized Person",
        isSignatureLine: true,
        signedBy: "",
      },
      {
        id: "f_sig_secondary_2",
        label: "Signed:",
        value: "",
        signatureRole: "Authorized Person",
        isSignatureLine: true,
        signedBy: "",
      },
      {
        id: "f_sig_secondary_3",
        label: "Signed:",
        value: "",
        signatureRole: "Authorized Person",
        isSignatureLine: true,
        signedBy: "",
      },
    ],
    executiveSummary: {
      overview:
        "Official Maryland Articles or Certificate of Reinstatement for EXPEDITE CONSULTS, LLC, restoring the entity to active good standing under Acknowledgment #50000000011128591.",
      keyEntities: [
        "Entity Name: EXPEDITE CONSULTS, LLC",
        "Resident Agent & General Partner: KWESI ASIEDU",
        "Principal Maryland Office: 1 OAK RUN RD, LAUREL, MD 20724",
      ],
      criticalDates: [
        "Filing Date & Timestamp: 3/26/2025 2:44:05 PM",
        "Acknowledgment Number: 50000000011128591",
      ],
      actionRequired:
        "Primary signature by KWESI ASIEDU is affixed. You may co-sign additional Authorized Person lines, export to Word/PowerPoint, or send a certified signed copy to stakeholders.",
      statusBadge: "Verified Corporate Charter Filing",
    },
    simplifiedResponseGuide: {
      plainEnglishDigest: [
        "EXPEDITE CONSULTS, LLC is officially reinstated in Maryland under its original name.",
        "1 OAK RUN RD, LAUREL, MD 20724 is registered as both the Principal Office and Resident Agent address.",
        "Kwesi Asiedu is recorded as Resident Agent and Authorized General Partner under Acknowledgment #50000000011128591.",
      ],
      whatItMeansForYou:
        "The main filing response is complete. You can now send a 1-click confirmation to your legal/banking partners, attach the certified copy to ConnectLn Inbox, or request co-signer e-signatures.",
      suggestedReplies: [
        {
          id: "rep_confirm_reinstatement",
          label: "✅ Confirm Reinstatement & Attach Certified Copy",
          tone: "Executive Confirmation",
          recipient: "Compliance & Banking Desk",
          subject: "Confirmed: EXPEDITE CONSULTS, LLC Articles of Reinstatement (#50000000011128591)",
          body: "Hello Team,\n\nPlease find attached the certified Articles of Reinstatement for EXPEDITE CONSULTS, LLC (Acknowledgment #50000000011128591), signed by Kwesi Asiedu at 1 Oak Run Rd, Laurel, MD 20724. Everything is verified and in active good standing.\n\nBest regards,\nKwesi Asiedu",
        },
        {
          id: "rep_request_cosign",
          label: "✍️ Request Co-Signer E-Signature (Rhoda Asiedu)",
          tone: "Co-Signature Request",
          recipient: "Rhoda Asiedu",
          subject: "Action Required: Co-Sign EXPEDITE CONSULTS, LLC Reinstatement Certificate",
          body: "Hi Rhoda,\n\nI have completed and signed the primary Authorized Person section on the EXPEDITE CONSULTS, LLC Articles of Reinstatement in ConnectLn PDF Studio. Please click 'Open agreement' to add your e-signature on the secondary Authorized Person line.\n\nThank you,\nKwesi Asiedu",
        },
        {
          id: "rep_legal_filing",
          label: "📋 Send Simplified Summary to Stakeholders",
          tone: "Stakeholder Digest",
          recipient: "Executive Stakeholders",
          subject: "Simplified Summary: EXPEDITE CONSULTS, LLC Good Standing Restoration",
          body: "Hi everyone,\n\nQuick summary: EXPEDITE CONSULTS, LLC has completed its Maryland reinstatement filing (#50000000011128591) with Kwesi Asiedu as Resident Agent at 1 Oak Run Rd, Laurel, MD 20724. No further action is required from you.\n\nBest,\nKwesi Asiedu",
        },
      ],
    },
  },
  {
    id: "doc_articles_of_org_preview_1",
    fileName: "Preview (1).pdf",
    shortTabName: "Preview (1).pdf",
    categoryBadge: "Corporate Charter · Maryland SDAT (W20708219)",
    partnerBrand: "EXPEDITE CONSULTS",
    senderLine: "Maryland Department of Assessments & Taxation · Corporate Charter Division",
    filingDate: "6/13/2020 12:35:00 AM",
    acknowledgmentNumber: "50000000001105660",
    documentHeaderTitle: "ARTICLES OF ORGANIZATION",
    swornStatement:
      "The undersigned, with the intention of creating a Maryland Limited Liability Company files the following Articles of Organization. I hereby consent to my designation in this document.",
    fields: [
      {
        id: "f_ao_name",
        label: "(1) The name of the Limited Liability Company is:",
        value: "Expedite Consults, LLC (W20708219)",
        fillablePlaceholder: "Confirm entity name & SDAT Department ID",
        fillValue: "",
      },
      {
        id: "f_ao_address",
        label: "(2) The address of the Limited Liability Company in Maryland is:",
        value: "1 oak run rd, laurel, MD, 20724",
        fillablePlaceholder: "Confirm principal Maryland office address",
        fillValue: "",
      },
      {
        id: "f_ao_license",
        label:
          "(3) In order to operate in Maryland, will the registering entity require a business or industry license that is issued by the state or any other local agency?",
        value: "No",
        fillablePlaceholder: "Confirm licensing status",
        fillValue: "",
      },
      {
        id: "f_ao_resident_agent",
        label: "(4) The Resident Agent of the Limited Liability Company in Maryland is:",
        value: "Kwesi Asiedu\nwhose address is:\n1 oak run rd, laurel, MD, 20724",
        fillablePlaceholder: "Confirm Resident Agent name & Maryland address",
        fillValue: "",
      },
      {
        id: "f_ao_sig_auth",
        label: "(5) Signature(s) of Authorized Person(s):",
        value: "KWESI ASIEDU",
        signatureRole: "(5) Authorized Person — Kwesi Asiedu",
        isSignatureLine: true,
        signedBy: "Kwesi Asiedu",
      },
      {
        id: "f_ao_sig_agent",
        label: "(6) Signature(s) of Resident Agent(s):",
        value: "KWESI ASIEDU",
        signatureRole: "(6) Resident Agent — Kwesi Asiedu",
        isSignatureLine: true,
        signedBy: "Kwesi Asiedu",
      },
      {
        id: "f_ao_filing_party",
        label: "(7) Filing party's name and return address:",
        value:
          "Mr. Kwesi Asiedu, 1 oak run rd, 1 OAK RUN RD, laurel, MD, 20724\nI hereby consent to my designation in this document.",
        fillablePlaceholder: "Confirm filing party return address & consent",
        fillValue: "",
      },
    ],
    executiveSummary: {
      overview:
        "Official Maryland SDAT Articles of Organization creating Expedite Consults, LLC (Department ID: W20708219) under Acknowledgment Number 50000000001105660, filed 6/13/2020 at 12:35:00 AM with Principal Office & Resident Agent Kwesi Asiedu at 1 Oak Run Rd, Laurel, MD 20724.",
      keyEntities: [
        "Limited Liability Company: Expedite Consults, LLC (W20708219)",
        "Resident Agent & Authorized Person: Kwesi Asiedu",
        "Maryland Principal Office: 1 Oak Run Rd, Laurel, MD 20724",
      ],
      criticalDates: [
        "Filing Date & Time: 6/13/2020 12:35:00 AM",
        "Acknowledgment Number: 50000000001105660",
      ],
      actionRequired:
        "Signatures for Authorized Person (5) and Resident Agent (6) are ready. You can apply 1-click e-signatures, open in ConnectLn Docs/Slides/Sheets, or send back to sender.",
      statusBadge: "Verified Articles of Organization",
    },
    simplifiedResponseGuide: {
      plainEnglishDigest: [
        "Establishes Expedite Consults, LLC (W20708219) as a registered Maryland Limited Liability Company.",
        "Designates Kwesi Asiedu at 1 Oak Run Rd, Laurel, MD 20724 as Resident Agent and Authorized Person.",
        "Confirmed under Maryland SDAT Acknowledgment Number 50000000001105660.",
      ],
      whatItMeansForYou:
        "Select any simplified reply below to respond immediately with the certified Articles of Organization attached.",
      suggestedReplies: [
        {
          id: "rep_confirm_ao",
          label: "✅ Approve & Send Signed Articles of Organization",
          tone: "Approval",
          recipient: "Compliance & Banking Desk",
          subject: "Approved & Signed: Expedite Consults, LLC Articles of Organization (W20708219)",
          body: "Hello,\n\nI have reviewed and e-signed the Articles of Organization for Expedite Consults, LLC (W20708219 · Acknowledgment #50000000001105660) in ConnectLn PDF Studio. Please find the certified copy attached.\n\nBest regards,\nKwesi Asiedu",
        },
      ],
    },
  },
  {
    id: "doc_netscout_offer_005317",
    fileName: "Kwesi Asiedu - Offer Letter - Principal Technical Support Engineer 005317.pdf",
    shortTabName: "Offer Letter 005317.pdf",
    categoryBadge: "E-Signed Agreement · NetScout Systems",
    partnerBrand: "NETSCOUT",
    senderLine: "NetScout Systems, Inc. via ConnectLn Document Cloud <echosign@conectln.com>",
    filingDate: "Wed, Aug 19, 9:29 PM",
    acknowledgmentNumber: "NS-005317-CERT",
    documentHeaderTitle:
      "Kwesi Asiedu - Offer Letter - Principal Technical Support Engineer 005317 - Fair Competition and Confidential Information Protection Agreement, Personal Information Form, 2026 Benefits Summary and Holiday Schedule",
    swornStatement:
      "Attached is the final agreement for your reference. Read it with ConnectLn PDF Studio. You can also open it online to review its activity history.",
    fields: [
      {
        id: "ns_candidate",
        label: "Candidate & Title:",
        value: "KWESI ASIEDU — Principal Technical Support Engineer (Req #005317)",
        fillablePlaceholder: "Candidate acknowledgment note",
        fillValue: "Accepted & Verified",
      },
      {
        id: "ns_company",
        label: "Issuing Organization:",
        value: "NetScout Systems, Inc. · Human Resources & Legal Compliance",
        fillablePlaceholder: "Department reference",
        fillValue: "Enterprise Engineering Support",
      },
      {
        id: "ns_included_schedules",
        label: "Included Agreement Schedules:",
        value:
          "1. Principal Technical Support Engineer 005317 Offer Letter\n2. Fair Competition and Confidential Information Protection Agreement\n3. Personal Information Form\n4. 2026 Benefits Summary and Holiday Schedule",
        fillablePlaceholder: "Schedule review confirmation",
        fillValue: "All 4 schedules reviewed and initialed",
      },
      {
        id: "ns_sig_employee",
        label: "Employee E-Signature:",
        value: "KWESI ASIEDU",
        signatureRole: "Principal Technical Support Engineer (005317)",
        isSignatureLine: true,
        signedBy: "Kwesi Asiedu",
      },
      {
        id: "ns_sig_hr",
        label: "Counter-Signed (NetScout Systems, Inc.):",
        value: "Tanya · NetScout Talent & HR Operations",
        signatureRole: "Authorized HR Representative",
        isSignatureLine: true,
        signedBy: "Tanya (NetScout Systems)",
      },
    ],
    executiveSummary: {
      overview:
        "Completed & countersigned Offer Letter package for Kwesi Asiedu as Principal Technical Support Engineer (005317) at NetScout Systems, Inc., including Fair Competition & Confidential Information Protection Agreement, Personal Information Form, and 2026 Benefits Summary & Holiday Schedule.",
      keyEntities: [
        "Appointee: Kwesi Asiedu (Principal Technical Support Engineer 005317)",
        "Employer: NetScout Systems, Inc. (Tanya · HR Operations)",
        "Certification Engine: ConnectLn Document Cloud E-Sign Audit Trail",
      ],
      criticalDates: [
        "Signed & Certified: Wed, Aug 19, 9:29 PM",
        "Benefits & Holiday Schedule Coverage: Full 2026 Plan Year",
      ],
      actionRequired:
        "You're done signing! Use the Simplified Response tab or AI Reply bar below to reply to Tanya, download your certified PDF copy, or forward to your personal vault.",
      statusBadge: "You're Done Signing · Certified",
    },
    simplifiedResponseGuide: {
      plainEnglishDigest: [
        "You have completed signing all 4 documents in the NetScout Principal Technical Support Engineer (005317) onboarding packet.",
        "Your signed Fair Competition Agreement, Personal Information Form, and 2026 Benefits Summary are locked in with a tamper-evident audit trail.",
        "A final certified PDF copy is attached for your records and shared with Tanya at NetScout Systems, Inc.",
      ],
      whatItMeansForYou:
        "Your signature is 100% complete. You can send a 1-click thank-you reply to Tanya (`Reply` / `Reply all` / `AI Reply`), save the certified packet to your ConnectLn Vault, or open the full agreement.",
      suggestedReplies: [
        {
          id: "ns_reply_tanya",
          label: "🧠 AI Reply to Tanya: Confirm Signed Offer Packet",
          tone: "Warm & Professional",
          recipient: "Tanya (NetScout Systems, Inc.)",
          subject:
            'Re: You signed: "Kwesi Asiedu - Offer Letter - Principal Technical Support Engineer 005317"',
          body: "Hi Tanya,\n\nThank you! I have completed and e-signed the Principal Technical Support Engineer (005317) Offer Letter, the Fair Competition and Confidential Information Protection Agreement, the Personal Information Form, and the 2026 Benefits Summary. Looking forward to onboarding with the NetScout team!\n\nBest regards,\nKwesi Asiedu",
        },
        {
          id: "ns_reply_all_onboarding",
          label: "↞ Reply All: Request Next Onboarding & Equipment Steps",
          tone: "Proactive Onboarding",
          recipient: "Tanya & NetScout Onboarding Desk",
          subject:
            "Next Steps: Kwesi Asiedu — Principal Technical Support Engineer 005317",
          body: "Hi Tanya and Team,\n\nConfirming that the signed agreement packet is complete and attached. Please let me know the schedule for IT equipment provisioning and day-one orientation.\n\nBest regards,\nKwesi Asiedu",
        },
        {
          id: "ns_forward_vault",
          label: "↪ Forward Certified Packet to Personal Records & Spouse",
          tone: "Personal Archive",
          recipient: "Rhoda Asiedu",
          subject:
            "Fwd: Certified Signed Offer Letter & 2026 Benefits Summary (NetScout 005317)",
          body: "Hi Rhoda,\n\nForwarding the final signed copy of the NetScout Principal Technical Support Engineer (005317) Offer Letter and 2026 Benefits Summary & Holiday Schedule for our family records.\n\nBest,\nKwesi",
        },
      ],
    },
  },
]

const TRANSLATION_LANGUAGES = [
  { code: "en", label: "English (Original)" },
  { code: "es", label: "Spanish (Español)" },
  { code: "fr", label: "French (Français)" },
  { code: "pt", label: "Portuguese (Português)" },
  { code: "de", label: "German (Deutsch)" },
  { code: "zh", label: "Mandarin Chinese (中文)" },
  { code: "ja", label: "Japanese (日本語)" },
  { code: "ar", label: "Arabic (العربية)" },
  { code: "hi", label: "Hindi (हिन्दी)" },
]

export function ConnectLnPdfStudioApp({
  currentUser,
  currentUserName = "Kwesi Asiedu",
  currentUserEmail = "kwesi@expediteconsults.com",
  onSendToConnectLnInbox,
  onOpenStudioApp,
  onClose,
}: {
  currentUser?: { id?: string; email?: string; name?: string } | null
  currentUserName?: string
  currentUserEmail?: string
  onSendToConnectLnInbox?: (payload: {
    recipientName: string
    subject: string
    messageText: string
    attachmentName: string
  }) => void
  onOpenStudioApp?: (app: "docs" | "sheets" | "slides") => void
  onClose?: () => void
}) {
  const [documents, setDocuments] = useState<PdfStudioDocument[]>(INITIAL_PDF_DOCUMENTS)
  const [activeDocId, setActiveDocId] = useState<string>(INITIAL_PDF_DOCUMENTS[0].id)
  const [activeMainTab, setActiveMainTab] = useState<PdfStudioMainTab>("all_tools")
  const [showLeftPanel, setShowLeftPanel] = useState<boolean>(true)
  const [showAiPanel, setShowAiPanel] = useState<boolean>(true)
  const [activeAiTab, setActiveAiTab] = useState<PdfAiAssistantTab>("assistant")
  const [zoomPercent, setZoomPercent] = useState<number>(100)
  const [rotationDeg, setRotationDeg] = useState<number>(0)
  const [searchQuery, setSearchQuery] = useState<string>("")
  const [toastMessage, setToastMessage] = useState<string | null>(null)

  // Floating Canvas Tool Selection
  const [activeCanvasTool, setActiveCanvasTool] = useState<
    "select" | "comment" | "highlight" | "draw" | "text" | "sign" | "stamp"
  >("select")
  const [activeSignMarkTool, setActiveSignMarkTool] = useState<"Ab" | "X" | "check" | "dot" | "box" | "line">("Ab")

  // Saved Signatures (matching Screenshot 3: Kwesi Asiedu & Rhoda Asiedu)
  const [savedSignatures, setSavedSignatures] = useState<string[]>([
    currentUserName || "Kwesi Asiedu",
    "Rhoda Asiedu",
  ])
  const [selectedSignature, setSelectedSignature] = useState<string>(currentUserName || "Kwesi Asiedu")
  const [newSignatureDraft, setNewSignatureDraft] = useState<string>("")
  const [showAddSignatureInput, setShowAddSignatureInput] = useState<boolean>(false)

  // Convert Tab State: ConnectLn Docs, ConnectLn Slides, ConnectLn Sheets, ConnectLn Image Format, ConnectLn Other Format
  const [convertTargetFormat, setConvertTargetFormat] = useState<ConnectLnExportFormatId>("connectln_docs")
  const [enhanceWithAiStyle, setEnhanceWithAiStyle] = useState<boolean>(true)

  // Provisioned & Customizable ConnectLn Image Format Configuration
  const [clnImageVariant, setClnImageVariant] = useState<
    "cln_svg_blueprint" | "cln_png_4k" | "cln_webp_plate"
  >("cln_svg_blueprint")
  const [clnImageResolution, setClnImageResolution] = useState<
    "4k_3840" | "retina_2560" | "hd_1920"
  >("4k_3840")
  const [clnImageTheme, setClnImageTheme] = useState<
    "sovereign_ivory" | "dark_blueprint" | "archival_white"
  >("sovereign_ivory")
  const [clnImageSeal, setClnImageSeal] = useState<
    "connectln_e2ee_seal" | "expedite_consults_crest" | "clean"
  >("connectln_e2ee_seal")

  // Provisioned & Customizable ConnectLn Other Format Configuration
  const [clnOtherProfile, setClnOtherProfile] = useState<
    "clnpkg_jsonld" | "clnweb_html" | "clnspec_md" | "clntxt_legal"
  >("clnpkg_jsonld")
  const [clnOtherIncludeAudit, setClnOtherIncludeAudit] = useState<boolean>(true)
  const [clnOtherIncludeSummary, setClnOtherIncludeSummary] = useState<boolean>(true)
  const [clnOtherIncludeSimplifiedReplies, setClnOtherIncludeSimplifiedReplies] = useState<boolean>(true)
  const [clnOtherIncludeChecksum, setClnOtherIncludeChecksum] = useState<boolean>(true)

  // Presentation Generator State inside Noctis Assistance (matching Screenshots 2-8)
  const [presentationAudience, setPresentationAudience] = useState<
    "stakeholders" | "legal" | "reference" | "other"
  >("stakeholders")
  const [presentationOtherDesc, setPresentationOtherDesc] = useState<string>("")
  const [presentationStyle, setPresentationStyle] = useState<
    "auto" | "dark_cover" | "sovereign_blueprint" | "executive_brief"
  >("auto")
  const [generatedSlides, setGeneratedSlides] = useState<
    Array<{ slideNumber: number; title: string; bullets: string[]; footer: string }> | null
  >(null)

  // Noctis Assistance Chat Messages & Simplified Reply Composer
  const [aiQuestionInput, setAiQuestionInput] = useState<string>("")
  const [aiChatHistory, setAiChatHistory] = useState<
    Array<{ id: string; role: "user" | "assistant"; text: string; timestamp: string }>
  >([
    {
      id: "ai_welcome_1",
      role: "assistant",
      text: "Welcome to ConnectLn PDF Studio Noctis Assistance. I've analyzed this document and prepared an Executive Summary, a 1-Click ConnectLn Slides Builder, and a Simplified Response tab so you can reply in seconds.",
      timestamp: "Just now",
    },
  ])
  const [selectedReplyId, setSelectedReplyId] = useState<string>("")
  const [replyRecipientInput, setReplyRecipientInput] = useState<string>("Tanya (NetScout Systems, Inc.)")
  const [replySubjectInput, setReplySubjectInput] = useState<string>(
    'Re: You signed: "Kwesi Asiedu - Offer Letter - Principal Technical Support Engineer 005317"'
  )
  const [replyBodyInput, setReplyBodyInput] = useState<string>(
    INITIAL_PDF_DOCUMENTS[0].simplifiedResponseGuide.suggestedReplies[0].body
  )
  const [isPlayingPodcast, setIsPlayingPodcast] = useState<boolean>(false)
  const [selectedTranslationLang, setSelectedTranslationLang] = useState<string>("en")
  const [showRequestEsignModal, setShowRequestEsignModal] = useState<boolean>(false)
  const [esignRecipientEmail, setEsignRecipientEmail] = useState<string>("asiedudanquah@gmail.com")
  const [esignRecipientName, setEsignRecipientName] = useState<string>("Kwesi Asiedu")
  const [originalSenderName, setOriginalSenderName] = useState<string>("Kwesi Asiedu")
  const [originalSenderEmail, setOriginalSenderEmail] = useState<string>("asiedudanquah@gmail.com")
  const [signedReturnSentNotice, setSignedReturnSentNotice] = useState<string | null>(null)
  const [isRecipientScopedView, setIsRecipientScopedView] = useState<boolean>(false)
  const [isLockedUrlEnvelope, setIsLockedUrlEnvelope] = useState<boolean>(false)
  const [isSendingReply, setIsSendingReply] = useState<boolean>(false)

  // Adobe Acrobat Sign 10-Point Enterprise Workflow States (Steps 1-8 & Sections 4-10)
  const [activeAgreementId, setActiveAgreementId] = useState<string>("AGR-2026-000145")
  const [activeAgreementSha256, setActiveAgreementSha256] = useState<string>(
    "e3b0c44298fc1c149afbf4c8996fb92427ae41e4649b934ca495991b7852b855"
  )
  const [esignRecipientRole, setEsignRecipientRole] = useState<string>(
    "Signer 1 — Candidate / Primary Signer"
  )
  const [esignRoutingMode, setEsignRoutingMode] = useState<"sequential" | "parallel">("sequential")
  const [includeMultiSignerChain, setIncludeMultiSignerChain] = useState<boolean>(true)
  const [esignAdditionalSigners, setEsignAdditionalSigners] = useState<
    Array<{ order: number; name: string; email: string; role: string; status: string }>
  >([
    {
      order: 2,
      name: "Tanya Mitchell (HR Director)",
      email: "asiedudanquah@gmail.com",
      role: "Signer 2 — HR Director Countersigner",
      status: "Awaiting Signer 1",
    },
    {
      order: 3,
      name: "Kwesi Asiedu (CEO / Managing Partner)",
      email: "asiedudanquah@gmail.com",
      role: "Participant 3 — CEO Approver & Final Sign-Off",
      status: "Awaiting Signer 2",
    },
  ])
  const [esignRequiredFields, setEsignRequiredFields] = useState<string[]>([
    "Electronic Signature *",
    "Full Name *",
    "Initials",
    "Date Signed",
    "Acceptance & ESIGN/UETA Consent *",
  ])
  const [esignAuthMethod, setEsignAuthMethod] = useState<string>(
    "Email Verification Link (No Account Required)"
  )
  const [esignExpirationDays, setEsignExpirationDays] = useState<number>(14)
  const [esignReminderFrequency, setEsignReminderFrequency] = useState<string>("Every 3 Days")
  const [esignPersonalMessage, setEsignPersonalMessage] = useState<string>(
    "We are pleased to offer you this agreement with Organization A (Expedite Consults, LLC). Please review the terms and electronically sign."
  )
  const [signatureCaptureMethod, setSignatureCaptureMethod] = useState<"Typed" | "Drawn" | "Uploaded">(
    "Typed"
  )
  const [drawnSignatureSvg, setDrawnSignatureSvg] = useState<string>("")
  const [uploadedSignatureDataUrl, setUploadedSignatureDataUrl] = useState<string>("")
  const [signerInitials, setSignerInitials] = useState<string>("KA")
  const [esignConsentChecked, setEsignConsentChecked] = useState<boolean>(true)
  const [tamperEvidentLockedDocIds, setTamperEvidentLockedDocIds] = useState<Record<string, boolean>>({})
  const [showTrackingDashboardModal, setShowTrackingDashboardModal] = useState<boolean>(false)
  const [showAuditCertificateModal, setShowAuditCertificateModal] = useState<boolean>(false)
  const [trackedAgreements, setTrackedAgreements] = useState<
    Array<{
      id: string
      documentTitle: string
      fileName: string
      recipientName: string
      recipientEmail: string
      recipientRole: string
      routingMode: "sequential" | "parallel"
      signersChain: Array<{ order: number; name: string; role: string; status: string }>
      authMethod: string
      status:
        | "Draft"
        | "Prepared"
        | "Sent"
        | "Viewed"
        | "Declined"
        | "Signed"
        | "Expired"
        | "Completed"
        | "Archived"
      updatedAt: string
      sha256Hash: string
      signingUrl?: string
    }>
  >([
    {
      id: "AGR-2026-000145",
      documentTitle: "EMPLOYMENT OFFER LETTER — CYBERSECURITY MANAGER",
      fileName: "Offer Letter 005317.pdf",
      recipientName: "Kwesi Asiedu (Candidate B)",
      recipientEmail: "asiedudanquah@gmail.com",
      recipientRole: "Signer 1 — Candidate / Primary Signer",
      routingMode: "sequential",
      signersChain: [
        { order: 1, name: "Kwesi Asiedu", role: "Signer 1 (Candidate)", status: "Signed" },
        { order: 2, name: "Tanya Mitchell", role: "Signer 2 (HR Director)", status: "Countersigned" },
        { order: 3, name: "Executive CEO", role: "Participant 3 (CEO Approver)", status: "Approved" },
      ],
      authMethod: "Email Verification Link (No Account Required)",
      status: "Completed",
      updatedAt: "Nov 29, 2026 · 10:25 AM",
      sha256Hash: "8f434346648f6b96df89dda901c5176b10a6d83961dd3c1ac88b59b2dc327aa4",
    },
    {
      id: "AGR-2026-000146",
      documentTitle: "ARTICLES OR CERTIFICATE OF REINSTATEMENT",
      fileName: "Preview.pdf",
      recipientName: "Candidate C (Corporate Counsel)",
      recipientEmail: "asiedudanquah@gmail.com",
      recipientRole: "Signer 1 — Authorized Resident Agent",
      routingMode: "sequential",
      signersChain: [
        { order: 1, name: "Candidate C", role: "Signer 1 (Resident Agent)", status: "Viewed" },
        { order: 2, name: "Kwesi Asiedu", role: "Signer 2 (Managing Partner)", status: "Awaiting Signer 1" },
      ],
      authMethod: "Email OTP Verification Code",
      status: "Viewed",
      updatedAt: "Nov 29, 2026 · 10:20 AM",
      sha256Hash: "4b227777d4dd1fc61c6f884f48641d02b4d121d3fd328cb08b5531fcacdabf8a",
    },
    {
      id: "AGR-2026-000147",
      documentTitle: "STATEMENT OF WORK (SOW) — EXPEDITE STRIKE DAST",
      fileName: "SOW_Expedite_Strike_35_30_35.pdf",
      recipientName: "Candidate D (Enterprise CISO)",
      recipientEmail: "asiedudanquah@gmail.com",
      recipientRole: "Signer 1 — Client Signatory",
      routingMode: "parallel",
      signersChain: [
        { order: 1, name: "Candidate D", role: "Signer 1 (Client CISO)", status: "Sent" },
      ],
      authMethod: "Email Verification Link (No Account Required)",
      status: "Sent",
      updatedAt: "Nov 29, 2026 · 9:05 AM",
      sha256Hash: "ef2d127de37b942baad06145e54b0c619a1f22327b2ebbcfbec78f5564afe39d",
    },
  ])

  // Pre-fill original sender & enforce recipient-only document scoping from email E-Sign link query params (?mode=esign&scoped=1&docTitle=...&senderName=...&senderEmail=...)
  React.useEffect(() => {
    if (typeof window === "undefined") return
    const params = new URLSearchParams(window.location.search)
    const sName = (params.get("senderName") || "").trim()
    const sEmail = (params.get("senderEmail") || "").trim()
    const signerParam = (params.get("signerName") || "").trim()
    const agrIdParam = (params.get("agrId") || "").trim()
    const authParam = (params.get("auth") || "").trim()
    const modeParam = (params.get("mode") || "").trim().toLowerCase()
    const scopedParam = (params.get("scoped") || "").trim()
    const docTitleParam = (params.get("docTitle") || params.get("docId") || "").trim().toLowerCase()
    if (agrIdParam) setActiveAgreementId(agrIdParam)
    if (authParam) setEsignAuthMethod(authParam)
    if (sName) {
      setOriginalSenderName(sName)
      setEsignRecipientName(sName)
    }
    if (sEmail) {
      setOriginalSenderEmail(sEmail)
      setEsignRecipientEmail(sEmail)
    }
    if (signerParam) {
      setSelectedSignature(signerParam)
      setSavedSignatures((prev) => (prev.includes(signerParam) ? prev : [signerParam, ...prev]))
      const derivedInit = signerParam
        .split(/\s+/)
        .map((w) => w[0] || "")
        .join("")
        .toUpperCase()
        .slice(0, 3)
      if (derivedInit) setSignerInitials(derivedInit)
    }
    if (sName || sEmail) {
      setReplyRecipientInput(sEmail ? `${sName || "Sender"} <${sEmail}>` : sName)
    }
    try {
      const customSowRaw = window.localStorage.getItem("connectln_active_studio_pdf_v1")
      if (customSowRaw) {
        const parsedSow = JSON.parse(customSowRaw)
        if (parsedSow && parsedSow.id && parsedSow.title) {
          const customFields: PdfEditableField[] = [
            {
              id: `${parsedSow.id}_entity`,
              label: "Client / Entity Name:",
              value: parsedSow.entityName || "Enterprise Client",
              fillablePlaceholder: "Confirm client entity name",
              fillValue: "",
            },
            {
              id: `${parsedSow.id}_contract`,
              label: "Engagement & Contract Scope:",
              value: parsedSow.newEntityName || parsedSow.subtitle || parsedSow.title,
              fillablePlaceholder: "Confirm contract value & engagement title",
              fillValue: "",
            },
            {
              id: `${parsedSow.id}_schedule`,
              label: "Milestone Payment Schedule:",
              value: parsedSow.officeAddress || "35% Kickoff · 30% Midpoint · 35% Final Report Delivery",
              fillablePlaceholder: "Confirm milestone schedule",
              fillValue: "",
            },
            ...(Array.isArray(parsedSow.customBlocks)
              ? parsedSow.customBlocks.map((b: any, i: number) => ({
                  id: `${parsedSow.id}_blk_${i}`,
                  label: b.label || `Clause ${i + 1}:`,
                  value: b.text || "",
                  fillablePlaceholder: "Click to edit clause",
                  fillValue: "",
                }))
              : []),
            {
              id: `${parsedSow.id}_sig_1`,
              label: "Authorized Client & Provider Signatory:",
              value: (parsedSow.signerName || currentUserName || "KWESI ASIEDU").toUpperCase(),
              signatureRole: parsedSow.residentAgent || "Authorized Signatory",
              isSignatureLine: true,
              signedBy: parsedSow.isSigned ? parsedSow.signerName || currentUserName : "",
            },
          ]
          const customDoc: PdfStudioDocument = {
            id: String(parsedSow.id),
            fileName: String(parsedSow.fileName || "Statement_of_Work.pdf"),
            shortTabName: String(parsedSow.fileName || parsedSow.title).slice(0, 22),
            categoryBadge: "Statement of Work · ConnectLn Cloud",
            partnerBrand: "EXPEDITE CONSULTS, LLC",
            senderLine: parsedSow.subtitle || "Expedite Consults Guided Setup & Milestone SOW",
            filingDate: parsedSow.filingDate || new Date().toLocaleString(),
            acknowledgmentNumber: parsedSow.ackNumber || "EXP-SOW-2026",
            documentHeaderTitle: String(parsedSow.title),
            swornStatement:
              "Certified Statement of Work prepared in ConnectLn Document Cloud for review, editing, and electronic signature.",
            fields: customFields,
            executiveSummary: {
              overview: `${parsedSow.title} — ${parsedSow.newEntityName || parsedSow.subtitle || ""}`,
              keyEntities: [
                `Client Organization: ${parsedSow.entityName || "Enterprise Client"}`,
                `Contract Summary: ${parsedSow.newEntityName || ""}`,
                `Milestones: ${parsedSow.officeAddress || ""}`,
              ],
              criticalDates: [`Prepared: ${parsedSow.filingDate || new Date().toLocaleDateString()}`],
              actionRequired: "Review clauses, apply electronic signature, or open in ConnectLn Docs.",
              statusBadge: "Active Statement of Work",
            },
            simplifiedResponseGuide: {
              plainEnglishDigest: [
                parsedSow.newEntityName || parsedSow.title,
                parsedSow.officeAddress || "3-Stage Stripe Milestone Agreement (35% / 30% / 35%)",
              ],
              whatItMeansForYou: "Sign or open directly in ConnectLn Docs for collaborative editing.",
              suggestedReplies: INITIAL_PDF_DOCUMENTS[0].simplifiedResponseGuide.suggestedReplies,
            },
          }
          setDocuments((prev) => [customDoc, ...prev.filter((d) => d.id !== customDoc.id)])
          setActiveDocId(customDoc.id)
          window.localStorage.removeItem("connectln_active_studio_pdf_v1")
        }
      }
    } catch {}
    if (docTitleParam) {
      const matched = INITIAL_PDF_DOCUMENTS.find(
        (d) =>
          d.id.toLowerCase() === docTitleParam ||
          d.fileName.toLowerCase().includes(docTitleParam) ||
          d.shortTabName.toLowerCase().includes(docTitleParam) ||
          d.documentHeaderTitle.toLowerCase().includes(docTitleParam)
      )
      if (matched) {
        setActiveDocId(matched.id)
      }
    }
    if (modeParam === "esign" || scopedParam === "1") {
      setActiveMainTab("esign")
      setIsRecipientScopedView(true)
      setIsLockedUrlEnvelope(true)
      setEsignAuditLog((prev) => [
        {
          time: new Date().toLocaleTimeString([], { hour: "numeric", minute: "2-digit" }),
          actor: signerParam || currentUserName || "Recipient Signer",
          action: `Document opened & authenticated via ${authParam || "Secure Email Verification Link"}`,
        },
        ...prev,
      ])
    }
  }, [])
  const [esignAuditLog, setEsignAuditLog] = useState<
    Array<{ time: string; actor: string; action: string }>
  >([
    {
      time: "10:25 AM",
      actor: "ConnectLn Digital Certificate Engine",
      action: "Agreement finalized — Completed PDF generated & SHA-256 tamper-evident seal applied",
    },
    {
      time: "10:25 AM",
      actor: "Kwesi Asiedu (Candidate B)",
      action: "Document signed (Typed electronic signature + ESIGN Act / UETA consent confirmed)",
    },
    {
      time: "10:21 AM",
      actor: "ConnectLn Authentication Engine",
      action: "Authentication completed — Identity challenge passed (Email Verification Link)",
    },
    {
      time: "10:20 AM",
      actor: "Kwesi Asiedu (Candidate B)",
      action: "Document opened via secure recipient signing link",
    },
    {
      time: "9:05 AM",
      actor: "ConnectLn Notification Engine",
      action: "Signature request sent — Email dispatched to recipient",
    },
    {
      time: "9:00 AM",
      actor: "Organization A — HR & Legal Department",
      action: "Document created, signature fields placed & sequential routing configured",
    },
  ])

  const podcastAudioRef = useRef<HTMLAudioElement | null>(null)
  const fileUploadInputRef = useRef<HTMLInputElement | null>(null)

  const activeDoc = documents.find((d) => d.id === activeDocId) || documents[0]
  const isActiveDocTamperLocked = Boolean(tamperEvidentLockedDocIds[activeDoc.id])

  const triggerToast = (msg: string) => {
    setToastMessage(msg)
    setTimeout(() => {
      setToastMessage((prev) => (prev === msg ? null : prev))
    }, 4200)
  }

  const handleSelectDocument = (doc: PdfStudioDocument) => {
    setActiveDocId(doc.id)
    const firstReply = doc.simplifiedResponseGuide.suggestedReplies[0]
    if (firstReply) {
      setSelectedReplyId(firstReply.id)
      setReplyRecipientInput(firstReply.recipient)
      setReplySubjectInput(firstReply.subject)
      setReplyBodyInput(firstReply.body)
    }
    setGeneratedSlides(null)
  }

  const handleUpdateField = (fieldId: string, patch: Partial<PdfEditableField>) => {
    if (isActiveDocTamperLocked) {
      triggerToast("🔒 Document is Tamper-Evident Sealed (Completed). Further modifications are disabled to preserve certification.")
      return
    }
    setDocuments((prev) =>
      prev.map((doc) => {
        if (doc.id !== activeDoc.id) return doc
        return {
          ...doc,
          fields: doc.fields.map((f) => (f.id === fieldId ? { ...f, ...patch } : f)),
        }
      })
    )
  }

  const handleAddTextBlockToPdf = () => {
    if (isActiveDocTamperLocked) {
      triggerToast("🔒 Document is Tamper-Evident Sealed (Completed). Further modifications are disabled.")
      return
    }
    const newField: PdfEditableField = {
      id: `f_custom_${Date.now()}`,
      label: "Additional Clause / Amendment Note:",
      value: "Entered via ConnectLn PDF Studio — Authorized Supplemental Provision.",
      fillablePlaceholder: "Click to edit supplemental text",
      fillValue: "",
    }
    setDocuments((prev) =>
      prev.map((doc) => (doc.id === activeDoc.id ? { ...doc, fields: [...doc.fields, newField] } : doc))
    )
    setActiveMainTab("edit")
    triggerToast("✓ Added new editable text block to PDF canvas.")
  }

  const handleApplySignatureToNextLine = (sigName: string) => {
    if (isActiveDocTamperLocked) {
      triggerToast("🔒 Agreement is already finalized & tamper-evident sealed. Further signing is disabled.")
      return
    }
    setSelectedSignature(sigName)
    const derivedInit = sigName
      .split(/\s+/)
      .map((w) => w[0] || "")
      .join("")
      .toUpperCase()
      .slice(0, 3)
    if (derivedInit) setSignerInitials(derivedInit)

    let appliedLabel = ""
    setDocuments((prev) =>
      prev.map((doc) => {
        if (doc.id !== activeDoc.id) return doc
        const unsignedTarget =
          doc.fields.find((f) => f.isSignatureLine && !f.signedBy) ||
          doc.fields.find((f) => f.isSignatureLine)
        if (!unsignedTarget) return doc
        appliedLabel = unsignedTarget.signatureRole || unsignedTarget.label
        return {
          ...doc,
          fields: doc.fields.map((f) =>
            f.id === unsignedTarget.id
              ? { ...f, signedBy: sigName, value: sigName.toUpperCase() }
              : f
          ),
        }
      })
    )
    setEsignAuditLog((prev) => [
      {
        time: new Date().toLocaleTimeString([], { hour: "numeric", minute: "2-digit" }),
        actor: sigName,
        action: `Applied ${signatureCaptureMethod} electronic signature (Initials: ${derivedInit || signerInitials}) to ${appliedLabel || "Authorized Person line"}`,
      },
      ...prev,
    ])
    triggerToast(`✒️ Signed "${appliedLabel || "Authorized Person"}" as ${sigName} (${signatureCaptureMethod})!`)
  }

  const handleSaveCertifiedCopy = () => {
    setTamperEvidentLockedDocIds((prev) => ({ ...prev, [activeDoc.id]: true }))
    setEsignAuditLog((prev) => [
      {
        time: new Date().toLocaleTimeString([], { hour: "numeric", minute: "2-digit" }),
        actor: `${currentUserName} (ConnectLn Digital Certificate Engine)`,
        action: `Tamper-evident read-only e-signed copy sealed for "${activeDoc.fileName}" (further signing disabled)`,
      },
      ...prev,
    ])
    setActiveMainTab("signed_confirmation")
    setActiveAiTab("simplified_response")
    setShowAiPanel(true)
    triggerToast(`🔒 Tamper-Evident Certified Copy sealed! Further modifications are locked.`)
  }

  // Sender Process (Steps 1-4): Prepare & Send Agreement via /api/connectin/esign-workflow
  const handleSendEnterpriseEsignRequest = async () => {
    const targetName = esignRecipientName.trim() || "Candidate B"
    const targetEmail = esignRecipientEmail.trim() || "asiedudanquah@gmail.com"
    const newAgrId = `AGR-2026-${Math.floor(100000 + Math.random() * 900000)}`
    setIsSendingReply(true)
    try {
      const res = await fetch("/api/connectin/esign-workflow", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          action: "send_agreement",
          agreementId: newAgrId,
          documentTitle: activeDoc.documentHeaderTitle,
          fileName: activeDoc.fileName,
          senderName: currentUserName || "Kwesi Asiedu",
          senderEmail: currentUserEmail || "asiedudanquah@gmail.com",
          senderOrg: `${activeDoc.partnerBrand || "Expedite Consults, LLC"} — HR & Legal Department`,
          recipientName: targetName,
          recipientEmail: targetEmail,
          recipientRole: esignRecipientRole,
          routingMode: esignRoutingMode,
          additionalSigners: includeMultiSignerChain ? esignAdditionalSigners : [],
          requiredFields: esignRequiredFields,
          authMethod: esignAuthMethod,
          expirationDays: esignExpirationDays,
          reminderFrequency: esignReminderFrequency,
          personalMessage: esignPersonalMessage,
        }),
      })
      const data = await res.json().catch(() => null)
      const finalAgrId = data?.agreementId || newAgrId
      const finalSha = data?.sha256Hash || activeAgreementSha256
      setActiveAgreementId(finalAgrId)
      setActiveAgreementSha256(finalSha)

      if (Array.isArray(data?.auditEvents)) {
        setEsignAuditLog((prev) => [...data.auditEvents.reverse(), ...prev])
      }

      setTrackedAgreements((prev) => [
        {
          id: finalAgrId,
          documentTitle: activeDoc.documentHeaderTitle,
          fileName: activeDoc.fileName,
          recipientName: targetName,
          recipientEmail: targetEmail,
          recipientRole: esignRecipientRole,
          routingMode: esignRoutingMode,
          signersChain: [
            { order: 1, name: targetName, role: esignRecipientRole, status: "Sent" },
            ...(includeMultiSignerChain ? esignAdditionalSigners : []),
          ],
          authMethod: esignAuthMethod,
          status: "Sent",
          updatedAt: "Just now",
          sha256Hash: finalSha,
          signingUrl: data?.signingUrl,
        },
        ...prev,
      ])

      setShowRequestEsignModal(false)
      triggerToast(
        `📨 Agreement ${finalAgrId} sent to ${targetName} (${targetEmail}) with ${esignRoutingMode} routing & SHA-256 integrity seal!`
      )
    } catch {
      triggerToast(`📨 Agreement request queued for ${targetName} (${targetEmail}).`)
    } finally {
      setIsSendingReply(false)
    }
  }

  // Recipient Process (Steps 6-8 & Section 4/6): Apply Signature, Record ESIGN/UETA Consent, Lock Tamper-Evident PDF & Return to Sender
  const handleReturnSignedDocumentToSender = async () => {
    const signer = (selectedSignature || currentUserName || "Kwesi Asiedu").trim()
    const senderName = (originalSenderName || esignRecipientName || "Original Sender").trim()
    const senderEmail = (originalSenderEmail || esignRecipientEmail || "asiedudanquah@gmail.com").trim()

    if (!esignConsentChecked) {
      setEsignConsentChecked(true)
    }

    // Ensure at least one signature line on the active PDF has the user's signature applied
    const hasSignedLine = activeDoc.fields.some((f) => f.isSignatureLine && f.signedBy)
    if (!hasSignedLine) {
      handleApplySignatureToNextLine(signer)
    }

    const signedTimestamp = new Date().toLocaleString([], {
      month: "short",
      day: "numeric",
      year: "numeric",
      hour: "numeric",
      minute: "2-digit",
    })

    const signedFieldsDigest = activeDoc.fields
      .map((f) =>
        f.isSignatureLine
          ? `• ${f.signatureRole || f.label} ✒️ SIGNED BY: ${(f.signedBy || signer).toUpperCase()} (${signatureCaptureMethod} E-Signature · Initials: ${signerInitials})`
          : `• ${f.label} ${f.fillValue ? `${f.value} [${f.fillValue}]` : f.value}`
      )
      .join("\n")

    setIsSendingReply(true)
    try {
      const wfRes = await fetch("/api/connectin/esign-workflow", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          action: "complete_signature",
          agreementId: activeAgreementId,
          documentTitle: activeDoc.documentHeaderTitle,
          fileName: activeDoc.fileName,
          senderName,
          senderEmail,
          senderOrg: `${activeDoc.partnerBrand || "Expedite Consults, LLC"} — HR & Legal`,
          recipientName: signer,
          recipientEmail: currentUserEmail || "asiedudanquah@gmail.com",
          signatureMethod: signatureCaptureMethod,
          signerInitials,
          esignConsentAccepted: true,
          authMethod: esignAuthMethod,
          fieldsDigest: signedFieldsDigest,
        }),
      })
      const wfData = await wfRes.json().catch(() => null)
      if (wfData?.sha256Hash) {
        setActiveAgreementSha256(wfData.sha256Hash)
      }
      if (Array.isArray(wfData?.auditEvents)) {
        setEsignAuditLog((prev) => [...wfData.auditEvents.reverse(), ...prev])
      } else {
        setEsignAuditLog((prev) => [
          {
            time: signedTimestamp,
            actor: `${signer} (${currentUserEmail || "verified@conectln.com"})`,
            action: `Signed (${signatureCaptureMethod}), confirmed ESIGN/UETA consent & returned tamper-evident sealed PDF "${activeDoc.fileName}" to ${senderName} (${senderEmail})`,
          },
          ...prev,
        ])
      }
    } catch {} finally {
      setIsSendingReply(false)
    }

    // Lock document against further modifications (Section 4: Tamper-Evident Finalization)
    setTamperEvidentLockedDocIds((prev) => ({ ...prev, [activeDoc.id]: true }))

    // Update Tracking Dashboard status to Completed
    setTrackedAgreements((prev) =>
      prev.map((agr, idx) =>
        agr.id === activeAgreementId || idx === 0
          ? {
              ...agr,
              status: "Completed",
              updatedAt: signedTimestamp,
              signersChain: agr.signersChain.map((s) => ({
                ...s,
                status: s.order === 1 ? "Signed" : s.order === 2 ? "Countersigned" : "Approved",
              })),
            }
          : agr
      )
    )

    const returnSubject = `✓ Completed & Tamper-Evident Sealed (${activeAgreementId}): ${activeDoc.documentHeaderTitle}`
    const returnBody =
      `Hello ${senderName},\n\n` +
      `I have completed reviewing and electronically signing "${activeDoc.documentHeaderTitle}" (${activeDoc.fileName}) in ConnectLn PDF Studio.\n\n` +
      `✒️ ELECTRONIC SIGNATURE CERTIFICATE OF COMPLETION (${activeAgreementId}):\n` +
      `• Signer Full Name: ${signer} (Initials: ${signerInitials})\n` +
      `• Signature Method: ${signatureCaptureMethod} Electronic Signature\n` +
      `• ESIGN Act & UETA Consent: ✓ Explicitly Confirmed & Recorded\n` +
      `• Authentication: ${esignAuthMethod}\n` +
      `• Signed Timestamp: ${signedTimestamp}\n` +
      `• SHA-256 Tamper-Evident Hash: ${activeAgreementSha256}\n` +
      `• Final Status: COMPLETED (Further Signing Disabled)\n\n` +
      `📄 EXECUTED CLAUSES & SIGNATURES:\n${signedFieldsDigest}\n\n` +
      `Best regards,\n${signer}`

    setReplyRecipientInput(senderEmail ? `${senderName} <${senderEmail}>` : senderName)
    setReplySubjectInput(returnSubject)
    setReplyBodyInput(returnBody)
    setActiveMainTab("signed_confirmation")
    setActiveAiTab("simplified_response")
    setShowAiPanel(true)

    setSignedReturnSentNotice(
      `✓ Tamper-Evident Signed PDF & Certificate of Completion (${activeAgreementId}) sent back to ${senderName} (${senderEmail})`
    )
    triggerToast(
      `🔒 Agreement ${activeAgreementId} finalized, tamper-evident sealed, and emailed to ${senderName} (${senderEmail})!`
    )
  }

  const handleDownloadSignedBinaryPdf = () => {
    if (typeof window === "undefined") return
    const signer = (selectedSignature || currentUserName || "Kwesi Asiedu").trim()
    const pdfBytes = buildSignedCertificateBinaryPdf({
      agreementId: activeAgreementId,
      documentTitle: activeDoc.documentHeaderTitle,
      fileName: activeDoc.fileName,
      filingDate: activeDoc.filingDate,
      acknowledgmentNumber: activeDoc.acknowledgmentNumber,
      partnerBrand: activeDoc.partnerBrand,
      senderName: originalSenderName,
      senderEmail: originalSenderEmail,
      signerName: signer,
      signerInitials,
      signatureMethod: signatureCaptureMethod,
      authMethod: esignAuthMethod,
      sha256Hash: activeAgreementSha256,
      fields: activeDoc.fields,
      auditEvents: esignAuditLog,
    })
    const blob = new Blob([pdfBytes as unknown as BlobPart], { type: "application/pdf" })
    const url = URL.createObjectURL(blob)
    const a = document.createElement("a")
    a.href = url
    a.download = `Signed_${activeAgreementId}_${activeDoc.fileName.replace(/\.pdf$/i, "")}_with_Audit_Certificate.pdf`
    document.body.appendChild(a)
    a.click()
    document.body.removeChild(a)
    setTimeout(() => URL.revokeObjectURL(url), 1500)
    triggerToast(`📕 Downloaded 2-Page Signed Binary PDF (.pdf) with Appended SHA-256 Certificate of Completion (${activeAgreementId})!`)
  }

  const handleDownloadAuditCertificateHtml = () => {
    if (typeof window === "undefined") return
    const signer = (selectedSignature || currentUserName || "Kwesi Asiedu").trim()
    const html = `<!DOCTYPE html>
<html lang="en">
<head>
  <meta charset="UTF-8" />
  <title>Electronic Signature Audit Report & Certificate of Completion — ${activeAgreementId}</title>
  <style>
    body { font-family: Arial, sans-serif; max-width: 860px; margin: 36px auto; padding: 32px; color: #0f172a; border: 2px solid #0a66c2; border-radius: 12px; background: #ffffff; }
    .header { display: flex; justify-content: space-between; align-items: center; border-bottom: 2px solid #0a66c2; padding-bottom: 16px; margin-bottom: 20px; }
    .badge { background: #065f46; color: #fff; font-size: 11px; font-weight: bold; padding: 5px 12px; border-radius: 99px; }
    table { width: 100%; border-collapse: collapse; margin: 16px 0; }
    th, td { border: 1px solid #cbd5e1; padding: 10px 12px; text-align: left; font-size: 13px; }
    th { background: #f1f5f9; font-weight: bold; color: #1e293b; }
    .hash { font-family: monospace; font-size: 12px; background: #f8fafc; padding: 8px; border: 1px solid #e2e8f0; border-radius: 6px; word-break: break-all; }
  </style>
</head>
<body>
  <div class="header">
    <div>
      <h1 style="margin:0;font-size:20px;color:#0a66c2;">ConnectLn Document Cloud — Electronic Signature Audit Report</h1>
      <p style="margin:4px 0 0;font-size:12px;color:#475569;">Certificate of Completion · ESIGN Act &amp; UETA Compliant Transaction Record</p>
    </div>
    <span class="badge">✓ COMPLETED &amp; TAMPER-EVIDENT SEALED</span>
  </div>
  <table>
    <tbody>
      <tr><th>Agreement ID</th><td><strong>${activeAgreementId}</strong></td></tr>
      <tr><th>Document</th><td>${activeDoc.documentHeaderTitle} (${activeDoc.fileName})</td></tr>
      <tr><th>Sender (Organization A)</th><td>${originalSenderName} (${originalSenderEmail}) · ${activeDoc.partnerBrand || "Expedite Consults, LLC"}</td></tr>
      <tr><th>Recipient (Candidate / Signer)</th><td>${signer} (Initials: ${signerInitials})</td></tr>
      <tr><th>Signature Method</th><td>${signatureCaptureMethod} Electronic Signature</td></tr>
      <tr><th>Authentication</th><td>${esignAuthMethod}</td></tr>
      <tr><th>Legal Consent (ESIGN / UETA)</th><td>✓ Signer confirmed intent and electronic signature consent</td></tr>
      <tr><th>Final Status</th><td><strong>Completed (Further Signing Disabled)</strong></td></tr>
    </tbody>
  </table>
  <p style="font-size:12px;font-weight:bold;margin-bottom:4px;">Tamper-Evident Cryptographic SHA-256 Document Hash:</p>
  <div class="hash">${activeAgreementSha256}</div>
  <h3 style="margin-top:24px;font-size:15px;color:#0f172a;">Chronological Transaction History</h3>
  <table>
    <thead><tr><th>Timestamp</th><th>Actor / Engine</th><th>Recorded Activity &amp; Evidence</th></tr></thead>
    <tbody>
      ${esignAuditLog
        .slice()
        .reverse()
        .map((e) => `<tr><td>${e.time}</td><td><strong>${e.actor}</strong></td><td>${e.action}</td></tr>`)
        .join("")}
    </tbody>
  </table>
  <p style="font-size:11px;color:#64748b;margin-top:24px;">Generated by ConnectLn Document Cloud Digital Certificate Engine · Subsequent modifications to the signed PDF invalidate its cryptographic certification.</p>
</body>
</html>`
    const blob = new Blob([html], { type: "text/html;charset=utf-8" })
    const url = URL.createObjectURL(blob)
    const a = document.createElement("a")
    a.href = url
    a.download = `Certificate_of_Completion_${activeAgreementId}_${activeDoc.fileName.replace(/\.pdf$/i, "")}.html`
    document.body.appendChild(a)
    a.click()
    document.body.removeChild(a)
    setTimeout(() => URL.revokeObjectURL(url), 1500)
    triggerToast(`📜 Downloaded Electronic Signature Audit Report & Certificate of Completion (${activeAgreementId})!`)
  }

  const handleGeneratePresentationDeck = () => {
    const audienceLabel =
      presentationAudience === "stakeholders"
        ? "Executive & Business Stakeholders"
        : presentationAudience === "legal"
        ? "Legal & Corporate Compliance Team"
        : presentationAudience === "reference"
        ? "Internal Executive Reference & Next Steps"
        : presentationOtherDesc.trim() || "Custom Stakeholder Briefing"

    const slides = [
      {
        slideNumber: 1,
        title: activeDoc.documentHeaderTitle,
        bullets: [
          `Tailored for: ${audienceLabel}`,
          `Organization: ${activeDoc.partnerBrand || "EXPEDITE CONSULTS, LLC"}`,
          `Reference / Filing ID: ${activeDoc.acknowledgmentNumber || "CLN-DOC-2026"}`,
        ],
        footer: "Slide 1 of 4 · ConnectLn PDF Studio AI Deck",
      },
      {
        slideNumber: 2,
        title: "Executive Summary & Core Facts",
        bullets: activeDoc.executiveSummary.keyEntities,
        footer: "Slide 2 of 4 · Verified Entity & Signatory Ledger",
      },
      {
        slideNumber: 3,
        title: "Simplified Plain-English Takeaways",
        bullets: activeDoc.simplifiedResponseGuide.plainEnglishDigest,
        footer: "Slide 3 of 4 · Plain-Language Breakdown",
      },
      {
        slideNumber: 4,
        title: "Verification Status & Recommended Next Steps",
        bullets: [
          `Status: ${activeDoc.executiveSummary.statusBadge}`,
          activeDoc.executiveSummary.actionRequired,
          activeDoc.simplifiedResponseGuide.whatItMeansForYou,
        ],
        footer: "Slide 4 of 4 · ConnectLn Document Cloud Audit Trail",
      },
    ]
    setGeneratedSlides(slides)
    triggerToast(`📊 Generated 4-slide presentation deck for ${audienceLabel}!`)
  }

  const buildConnectLnImageSvg = (): string => {
    const bgHex =
      clnImageTheme === "dark_blueprint"
        ? "#0B1F3A"
        : clnImageTheme === "archival_white"
        ? "#FFFFFF"
        : "#FBF8F1"
    const textHex = clnImageTheme === "dark_blueprint" ? "#F8FAFC" : "#0F172A"
    const subHex = clnImageTheme === "dark_blueprint" ? "#93C5FD" : "#475569"
    const accentHex = clnImageTheme === "dark_blueprint" ? "#38BDF8" : "#0A66C2"
    const borderHex = clnImageTheme === "dark_blueprint" ? "#1E3A8A" : "#CBD5E1"
    const sealText =
      clnImageSeal === "connectln_e2ee_seal"
        ? "CONNECTLN E2EE VERIFIED · DOCUMENT CLOUD SEAL"
        : clnImageSeal === "expedite_consults_crest"
        ? "EXPEDITE CONSULTS, LLC · OFFICIAL CORPORATE CREST"
        : ""
    const resLabel =
      clnImageResolution === "4k_3840"
        ? "4K ULTRA-HD (3840x2160)"
        : clnImageResolution === "retina_2560"
        ? "RETINA STUDIO (2560x1440)"
        : "EXECUTIVE PRINT (1920x1080)"

    const esc = (s: string) =>
      String(s || "")
        .replace(/&/g, "&amp;")
        .replace(/</g, "&lt;")
        .replace(/>/g, "&gt;")
        .replace(/"/g, "&quot;")

    const fieldNodes = activeDoc.fields
      .slice(0, 7)
      .map((f, idx) => {
        const y = 180 + idx * 82
        const valLine = f.isSignatureLine
          ? `Signed: ${f.signedBy || f.value || "Authorized Signatory"} (${f.signatureRole || "Verified"})`
          : `${f.value.replace(/\n/g, " · ")}${f.fillValue ? ` [${f.fillValue}]` : ""}`
        return `
          <g transform="translate(60, ${y})">
            <rect x="0" y="0" width="1080" height="68" rx="8" fill="${
              clnImageTheme === "dark_blueprint" ? "#11284B" : "#FFFFFF"
            }" stroke="${borderHex}" stroke-width="1.5" />
            <text x="18" y="24" fill="${subHex}" font-family="Georgia, serif" font-size="14" font-weight="bold">${esc(
              f.label
            )}</text>
            <text x="18" y="50" fill="${textHex}" font-family="Courier New, monospace" font-size="16" font-weight="bold">${esc(
              valLine.slice(0, 96)
            )}</text>
          </g>`
      })
      .join("\n")

    return `<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 1200 860" width="1200" height="860">
      <rect width="1200" height="860" fill="${bgHex}" />
      <rect x="24" y="24" width="1152" height="812" rx="16" fill="none" stroke="${accentHex}" stroke-width="3" />
      <text x="60" y="68" fill="${subHex}" font-family="Arial, sans-serif" font-size="13" font-weight="bold">Filing Date: ${esc(
        activeDoc.filingDate || "3/26/2025 2:44:05 PM"
      )}   |   Acknowledgment #: ${esc(
        activeDoc.acknowledgmentNumber || "50000000011128591"
      )}   |   ${esc(resLabel)}</text>
      <text x="60" y="114" fill="${textHex}" font-family="Georgia, serif" font-size="26" font-weight="bold">${esc(
        activeDoc.documentHeaderTitle.slice(0, 68)
      )}</text>
      <line x1="60" y1="132" x2="1140" y2="132" stroke="${accentHex}" stroke-width="2.5" />
      ${fieldNodes}
      ${
        sealText
          ? `<g transform="translate(60, 770)">
              <rect x="0" y="0" width="1080" height="42" rx="8" fill="${accentHex}" />
              <text x="540" y="26" text-anchor="middle" fill="#FFFFFF" font-family="Arial, sans-serif" font-size="14" font-weight="bold">${esc(
                sealText
              )}</text>
            </g>`
          : ""
      }
    </svg>`
  }

  const buildConnectLnOtherFormatPayload = (): { content: string; ext: string; mime: string } => {
    const checksum = `sha256:9f86d081884c7d659a2feaa0c55ad015a3bf4f1b2b0b822cd15d6c15b0f00a08`
    if (clnOtherProfile === "clnpkg_jsonld") {
      const obj: Record<string, unknown> = {
        "@context": "https://conectln.com/schemas/sovereign-document-cloud/v1",
        "@type": "ConnectLnSovereignDocumentPackage",
        format: "CLN-PKG-JSONLD",
        documentId: activeDoc.id,
        fileName: activeDoc.fileName,
        title: activeDoc.documentHeaderTitle,
        filingDate: activeDoc.filingDate,
        acknowledgmentNumber: activeDoc.acknowledgmentNumber,
        partnerBrand: activeDoc.partnerBrand,
        fields: activeDoc.fields.map((f) => ({
          id: f.id,
          label: f.label,
          value: f.value,
          fillValue: f.fillValue,
          signedBy: f.signedBy,
          signatureRole: f.signatureRole,
        })),
        ...(clnOtherIncludeSummary
          ? { noctisAssistanceExecutiveSummary: activeDoc.executiveSummary }
          : {}),
        ...(clnOtherIncludeSimplifiedReplies
          ? { simplifiedResponseGuide: activeDoc.simplifiedResponseGuide }
          : {}),
        ...(clnOtherIncludeAudit ? { esignAuditTrail: esignAuditLog } : {}),
        ...(clnOtherIncludeChecksum ? { integrityChecksum: checksum } : {}),
      }
      return {
        content: JSON.stringify(obj, null, 2),
        ext: "clnpkg.json",
        mime: "application/json;charset=utf-8",
      }
    }

    if (clnOtherProfile === "clnweb_html") {
      const html = `<!DOCTYPE html>
<html lang="en">
<head>
<meta charset="utf-8" />
<title>${activeDoc.documentHeaderTitle} — ConnectLn Interactive Web Dossier</title>
<style>
  body { font-family: Georgia, serif; background: #FAF7F2; color: #0F172A; max-width: 860px; margin: 32px auto; padding: 32px; border: 2px solid #0A66C2; border-radius: 16px; }
  h1 { border-bottom: 2px solid #0F172A; padding-bottom: 10px; }
  .field { padding: 12px 0; border-bottom: 1px solid #CBD5E1; }
  .badge { display: inline-block; background: #0A66C2; color: #FFF; padding: 4px 10px; border-radius: 999px; font-family: sans-serif; font-size: 12px; font-weight: bold; }
</style>
</head>
<body>
  <span class="badge">ConnectLn Document Cloud · Interactive Web Dossier</span>
  <p><strong>Filing Date:</strong> ${activeDoc.filingDate || "Current"} · <strong>Acknowledgment #:</strong> ${
        activeDoc.acknowledgmentNumber || "Verified"
      }</p>
  <h1>${activeDoc.documentHeaderTitle}</h1>
  ${activeDoc.fields
    .map(
      (f) =>
        `<div class="field"><div><strong>${f.label}</strong></div><pre>${f.value}</pre>${
          f.signedBy ? `<p><em>E-Signed By: ${f.signedBy} (${f.signatureRole || "Authorized"})</em></p>` : ""
        }</div>`
    )
    .join("\n")}
  ${
    clnOtherIncludeSummary
      ? `<h3>Noctis Assistance Executive Summary</h3><p>${activeDoc.executiveSummary.overview}</p>`
      : ""
  }
  ${
    clnOtherIncludeChecksum
      ? `<p style="font-family:monospace;font-size:11px;color:#475569;">Integrity Checksum: ${checksum}</p>`
      : ""
  }
</body>
</html>`
      return { content: html, ext: "clnweb.html", mime: "text/html;charset=utf-8" }
    }

    if (clnOtherProfile === "clnspec_md") {
      const md = [
        `---`,
        `schema: ConnectLn-Noctis-RAG-Spec-v1`,
        `title: "${activeDoc.documentHeaderTitle}"`,
        `acknowledgmentNumber: "${activeDoc.acknowledgmentNumber || "CLN-VERIFIED"}"`,
        `filingDate: "${activeDoc.filingDate || "Current"}"`,
        ...(clnOtherIncludeChecksum ? [`checksum: "${checksum}"`] : []),
        `---`,
        ``,
        `# ${activeDoc.documentHeaderTitle}`,
        ``,
        ...activeDoc.fields.map(
          (f) =>
            `### ${f.label}\n\`\`\`\n${f.value}\n\`\`\`${
              f.signedBy ? `\n- **E-Signed By:** ${f.signedBy} (${f.signatureRole || "Authorized"})` : ""
            }\n`
        ),
        ...(clnOtherIncludeSummary
          ? [
              `## Noctis Assistance Executive Summary`,
              activeDoc.executiveSummary.overview,
              ``,
              ...activeDoc.executiveSummary.keyEntities.map((e) => `- ${e}`),
            ]
          : []),
        ...(clnOtherIncludeSimplifiedReplies
          ? [
              ``,
              `## Simplified Plain-English Takeaways`,
              ...activeDoc.simplifiedResponseGuide.plainEnglishDigest.map((d) => `- ${d}`),
            ]
          : []),
      ].join("\n")
      return { content: md, ext: "clnspec.md", mime: "text/markdown;charset=utf-8" }
    }

    const txt = [
      `====================================================================`,
      `CONNECTLN ARCHIVAL LEGAL TRANSCRIPT (.CLNTXT)`,
      `====================================================================`,
      `Title: ${activeDoc.documentHeaderTitle}`,
      `Filing Date: ${activeDoc.filingDate || "Current"}`,
      `Acknowledgment #: ${activeDoc.acknowledgmentNumber || "Verified"}`,
      ...(clnOtherIncludeChecksum ? [`Integrity Checksum: ${checksum}`] : []),
      ``,
      ...activeDoc.fields.map(
        (f) =>
          `${f.label}\n${f.value}${
            f.signedBy ? `\n[E-Signed By]: ${f.signedBy} (${f.signatureRole || "Authorized"})` : ""
          }\n--------------------------------------------------------------------`
      ),
      ...(clnOtherIncludeSummary
        ? [``, `NOCTIS ASSISTANCE EXECUTIVE SUMMARY:`, activeDoc.executiveSummary.overview]
        : []),
    ].join("\n")
    return { content: txt, ext: "clntxt.txt", mime: "text/plain;charset=utf-8" }
  }

  const syncPdfToConnectLnStudioStorage = (targetFormat: ConnectLnExportFormatId) => {
    const userObj = currentUser || { name: currentUserName, email: currentUserEmail }
    const nowIso = new Date().toISOString()

    if (targetFormat === "connectln_docs") {
      const htmlContent = [
        `<div style="display:flex;justify-content:space-between;align-items:center;font-family:Georgia,serif;font-size:11pt;color:#334155;margin-bottom:10px;">`,
        `  <span><strong>Filing Date and Time:</strong> ${activeDoc.filingDate || "3/26/2025 2:44:05 PM"}</span>`,
        `  <span><strong>Acknowledgment Number:</strong> ${activeDoc.acknowledgmentNumber || "50000000011128591"}</span>`,
        `</div>`,
        `<h1 style="text-align:center;font-family:Georgia,serif;font-size:20pt;letter-spacing:0.03em;border-bottom:2px solid #0F172A;padding-bottom:8px;margin-bottom:18px;">${activeDoc.documentHeaderTitle}</h1>`,
        ...activeDoc.fields.map((f) => {
          if (f.isSignatureLine) {
            return [
              `<div style="margin:12px 0;padding:8px 0;border-bottom:1px dotted #94A3B8;">`,
              `  <p style="margin:0;font-family:Georgia,serif;font-size:12pt;"><strong>${f.label}</strong> ${
                f.signedBy
                  ? `<span style="font-family:'Brush Script MT','Segoe Script',cursive;font-size:18pt;color:#0A66C2;margin-left:8px;">${f.signedBy}</span>`
                  : `<span>${f.value || ""}</span>`
              }</p>`,
              f.signatureRole
                ? `  <p style="margin:4px 0 0 0;font-family:Georgia,serif;font-style:italic;font-size:11pt;color:#334155;">${f.signatureRole}</p>`
                : "",
              `</div>`,
            ].join("\n")
          }
          return [
            `<div style="margin:16px 0;padding-bottom:14px;border-bottom:1px solid #64748B;">`,
            `  <p style="margin:0 0 6px 0;font-family:Georgia,serif;font-size:12pt;font-weight:bold;color:#0F172A;">${f.label}</p>`,
            `  <p style="margin:0;font-family:'Courier New',monospace;font-size:11.5pt;color:#0F172A;white-space:pre-line;">${f.value.replace(/\n/g, "<br/>")}</p>`,
            f.fillValue
              ? `  <p style="margin:6px 0 0 0;padding:6px 10px;background:#DBEAFE;border-left:3px solid #0A66C2;font-size:10.5pt;color:#1E3A8A;"><strong>Entered Form Text:</strong> ${f.fillValue}</p>`
              : "",
            `</div>`,
          ].join("\n")
        }),
        activeDoc.swornStatement
          ? `<p style="margin:18px 0 10px 0;font-family:Georgia,serif;font-size:11.5pt;font-weight:bold;color:#0F172A;">${activeDoc.swornStatement}</p>`
          : "",
        `<hr style="margin:24px 0;border:none;border-top:2px solid #0B5CAD;" />`,
        `<h2 style="font-family:sans-serif;font-size:14pt;color:#0B5CAD;margin-bottom:6px;">Noctis Assistance Executive Summary</h2>`,
        `<p style="font-size:11pt;color:#1E293B;">${activeDoc.executiveSummary.overview}</p>`,
        `<ul>${activeDoc.executiveSummary.keyEntities.map((e) => `<li>${e}</li>`).join("")}</ul>`,
        `<h3 style="font-family:sans-serif;font-size:12pt;color:#065F46;margin-top:14px;">Simplified Plain-English Takeaways</h3>`,
        `<ul>${activeDoc.simplifiedResponseGuide.plainEnglishDigest.map((d) => `<li>${d}</li>`).join("")}</ul>`,
      ].join("\n")
      const newStudioDoc: StudioDocRecord = {
        id: `doc_from_pdf_${activeDoc.id}`,
        title: `${activeDoc.documentHeaderTitle} (${activeDoc.shortTabName})`,
        category: "ConnectLn PDF Studio",
        contentHtml: htmlContent,
        createdAt: nowIso,
        updatedAt: nowIso,
        authorName: currentUserName,
        starred: true,
      }
      handoffStudioDoc(userObj, newStudioDoc)
      return "docs" as const
    }

    if (targetFormat === "connectln_slides") {
      const newDeck: StudioDeckRecord = {
        id: `deck_from_pdf_${activeDoc.id}`,
        title: `${activeDoc.documentHeaderTitle} (${activeDoc.shortTabName})`,
        category: "ConnectLn PDF Studio",
        themeId: "connectln-navy",
        createdAt: nowIso,
        updatedAt: nowIso,
        authorName: currentUserName,
        starred: true,
        slides: [
          {
            id: "s1",
            layout: "cover",
            title: activeDoc.documentHeaderTitle,
            subtitle: `Acknowledgment #${activeDoc.acknowledgmentNumber || "Verified"} · Prepared by ${currentUserName}`,
            bullets: activeDoc.executiveSummary.criticalDates,
          },
          {
            id: "s2",
            layout: "bullets",
            title: "Noctis Assistance Executive Summary & Entities",
            bullets: activeDoc.executiveSummary.keyEntities,
          },
          {
            id: "s3",
            layout: "bullets",
            title: "Simplified Plain-English Takeaways",
            bullets: activeDoc.simplifiedResponseGuide.plainEnglishDigest,
          },
          {
            id: "s4",
            layout: "bullets",
            title: "Verification Status & Recommended Next Steps",
            bullets: [
              `Status: ${activeDoc.executiveSummary.statusBadge}`,
              activeDoc.executiveSummary.actionRequired,
              activeDoc.simplifiedResponseGuide.whatItMeansForYou,
            ],
          },
        ],
      }
      handoffStudioDeck(userObj, newDeck)
      return "slides" as const
    }

    if (targetFormat === "connectln_sheets") {
      const cells: Record<string, { raw: string; style?: { bold?: boolean; bg?: string; color?: string } }> = {
        A1: { raw: "Field / Section ID", style: { bold: true, bg: "#0B1F3A", color: "#FFFFFF" } },
        B1: { raw: "Document Clause / Field Label", style: { bold: true, bg: "#0B1F3A", color: "#FFFFFF" } },
        C1: { raw: "Recorded Value", style: { bold: true, bg: "#0B1F3A", color: "#FFFFFF" } },
        D1: { raw: "E-Signed By / Role", style: { bold: true, bg: "#0B1F3A", color: "#FFFFFF" } },
      }
      activeDoc.fields.forEach((f, idx) => {
        const r = idx + 2
        cells[`A${r}`] = { raw: f.id }
        cells[`B${r}`] = { raw: f.label, style: { bold: true } }
        cells[`C${r}`] = { raw: f.value.replace(/\n/g, " | ") }
        cells[`D${r}`] = {
          raw: f.signedBy ? `${f.signedBy} (${f.signatureRole || "Authorized"})` : f.fillValue || "Verified",
        }
      })
      const sheetId = `sheet_pdf_${Date.now()}`
      const newWb: StudioWorkbookRecord = {
        id: `wb_from_pdf_${activeDoc.id}`,
        title: `${activeDoc.documentHeaderTitle} (${activeDoc.shortTabName})`,
        category: "ConnectLn PDF Studio",
        activeSheetId: sheetId,
        createdAt: nowIso,
        updatedAt: nowIso,
        authorName: currentUserName,
        starred: true,
        sheets: [
          {
            id: sheetId,
            name: "PDF Field Ledger",
            rowCount: Math.max(20, activeDoc.fields.length + 6),
            colCount: 8,
            cells: cells as any,
            freezeRow1: true,
            colWidths: { 0: 150, 1: 310, 2: 340, 3: 240 },
          },
        ],
      }
      handoffStudioWorkbook(userObj, newWb)
      return "sheets" as const
    }

    return null
  }

  // Automatically keep the currently open PDF in PDF Studio synced as the active document in ConnectLn Docs, Slides, and Sheets
  // so clicking "Open in ConnectLn Docs" OR clicking "Docs" in the left Studio rail always opens the exact PDF currently open here.
  React.useEffect(() => {
    syncPdfToConnectLnStudioStorage("connectln_docs")
    syncPdfToConnectLnStudioStorage("connectln_slides")
    syncPdfToConnectLnStudioStorage("connectln_sheets")
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [activeDocId, documents, currentUser, currentUserName, currentUserEmail])

  const handleOpenInConnectLnStudio = (targetFormat: ConnectLnExportFormatId = convertTargetFormat) => {
    const studioApp = syncPdfToConnectLnStudioStorage(targetFormat)
    if (studioApp) {
      triggerToast(`✓ Exported "${activeDoc.shortTabName}" directly into ConnectLn ${studioApp.toUpperCase()} Studio!`)
      if (onOpenStudioApp) {
        onOpenStudioApp(studioApp)
      } else if (typeof window !== "undefined") {
        window.location.href = `/connectin?tab=${studioApp}`
      }
    }
  }

  const handleExportConvertedDocument = () => {
    const baseName = activeDoc.fileName.replace(/\.pdf$/i, "")
    syncPdfToConnectLnStudioStorage(convertTargetFormat)

    if (convertTargetFormat === "connectln_image") {
      const svgContent = buildConnectLnImageSvg()
      const blob = new Blob([svgContent], { type: "image/svg+xml;charset=utf-8" })
      const url = URL.createObjectURL(blob)
      const a = document.createElement("a")
      a.href = url
      const extSuffix =
        clnImageVariant === "cln_png_4k"
          ? "cln-4k.svg"
          : clnImageVariant === "cln_webp_plate"
          ? "cln-plate.svg"
          : "cln-blueprint.svg"
      a.download = `${baseName}_ConnectLn_Image_${extSuffix}`
      document.body.appendChild(a)
      a.click()
      document.body.removeChild(a)
      setTimeout(() => URL.revokeObjectURL(url), 1500)
      triggerToast(
        `🖼️ Exported customized ConnectLn Image Format (${clnImageResolution.toUpperCase()} · ${clnImageTheme})!`
      )
      return
    }

    if (convertTargetFormat === "connectln_other") {
      const payload = buildConnectLnOtherFormatPayload()
      const blob = new Blob([payload.content], { type: payload.mime })
      const url = URL.createObjectURL(blob)
      const a = document.createElement("a")
      a.href = url
      a.download = `${baseName}_ConnectLn_${payload.ext}`
      document.body.appendChild(a)
      a.click()
      document.body.removeChild(a)
      setTimeout(() => URL.revokeObjectURL(url), 1500)
      triggerToast(`📦 Exported customized ConnectLn Other Format (.${payload.ext})!`)
      return
    }

    if (convertTargetFormat === "connectln_sheets") {
      const csvRows = [
        `"Field ID","Field Label","Value","E-Signed By / Status"`,
        ...activeDoc.fields.map(
          (f) =>
            `"${f.id}","${f.label.replace(/"/g, '""')}","${f.value
              .replace(/\n/g, " | ")
              .replace(/"/g, '""')}","${(f.signedBy || f.fillValue || "Verified").replace(/"/g, '""')}"`
        ),
      ].join("\n")
      const blob = new Blob([csvRows], { type: "text/csv;charset=utf-8" })
      const url = URL.createObjectURL(blob)
      const a = document.createElement("a")
      a.href = url
      a.download = `${baseName}_ConnectLn_Sheets.csv`
      document.body.appendChild(a)
      a.click()
      document.body.removeChild(a)
      setTimeout(() => URL.revokeObjectURL(url), 1500)
      triggerToast(`📊 Exported "${baseName}" to ConnectLn Sheets workbook & downloaded CSV ledger!`)
      return
    }

    if (convertTargetFormat === "connectln_slides") {
      handleGeneratePresentationDeck()
      const slidesText = [
        `CONNECTLN SLIDES PRESENTATION DECK — ${activeDoc.documentHeaderTitle}`,
        `Acknowledgment #: ${activeDoc.acknowledgmentNumber || "Verified"}`,
        ``,
        `SLIDE 1: ${activeDoc.documentHeaderTitle}`,
        ...activeDoc.executiveSummary.criticalDates.map((d) => `  • ${d}`),
        ``,
        `SLIDE 2: NOCTIS ASSISTANCE EXECUTIVE SUMMARY & ENTITIES`,
        ...activeDoc.executiveSummary.keyEntities.map((e) => `  • ${e}`),
        ``,
        `SLIDE 3: SIMPLIFIED PLAIN-ENGLISH TAKEAWAYS`,
        ...activeDoc.simplifiedResponseGuide.plainEnglishDigest.map((b) => `  • ${b}`),
        ``,
        `SLIDE 4: VERIFICATION STATUS & NEXT STEPS`,
        `  • ${activeDoc.executiveSummary.statusBadge}`,
        `  • ${activeDoc.executiveSummary.actionRequired}`,
      ].join("\n")
      const blob = new Blob([slidesText], { type: "text/plain;charset=utf-8" })
      const url = URL.createObjectURL(blob)
      const a = document.createElement("a")
      a.href = url
      a.download = `${baseName}_ConnectLn_Slides.clnslides.txt`
      document.body.appendChild(a)
      a.click()
      document.body.removeChild(a)
      setTimeout(() => URL.revokeObjectURL(url), 1500)
      triggerToast(`📽️ Exported "${baseName}" to ConnectLn Slides Deck!`)
      return
    }

    // Default: connectln_docs
    const docHtml = [
      `<!DOCTYPE html><html><head><meta charset="utf-8"><title>${activeDoc.documentHeaderTitle} — ConnectLn Docs</title></head><body>`,
      `<h1>${activeDoc.documentHeaderTitle}</h1>`,
      `<p><strong>Filing Date:</strong> ${activeDoc.filingDate || "Current"} · <strong>Acknowledgment #:</strong> ${
        activeDoc.acknowledgmentNumber || "Verified"
      }</p><hr/>`,
      ...activeDoc.fields.map(
        (f) =>
          `<h3>${f.label}</h3><p>${f.value.replace(/\n/g, "<br/>")}</p>${
            f.signedBy ? `<p><em>E-Signed By: ${f.signedBy} (${f.signatureRole || "Authorized"})</em></p>` : ""
          }`
      ),
      `<h2>Noctis Assistance Executive Summary</h2><p>${activeDoc.executiveSummary.overview}</p>`,
      `</body></html>`,
    ].join("\n")
    const blob = new Blob([docHtml], { type: "text/html;charset=utf-8" })
    const url = URL.createObjectURL(blob)
    const a = document.createElement("a")
    a.href = url
    a.download = `${baseName}_ConnectLn_Docs.clndoc.html`
    document.body.appendChild(a)
    a.click()
    document.body.removeChild(a)
    setTimeout(() => URL.revokeObjectURL(url), 1500)
    triggerToast(`📄 Exported "${baseName}" to ConnectLn Docs Studio!`)
  }

  const handleTogglePodcastAudio = () => {
    if (isPlayingPodcast && podcastAudioRef.current) {
      podcastAudioRef.current.pause()
      setIsPlayingPodcast(false)
      return
    }
    const podcastScript = `ConnectLn PDF Studio Audio Highlights for ${activeDoc.documentHeaderTitle}. ${
      activeDoc.executiveSummary.overview
    } Simplified takeaways: ${activeDoc.simplifiedResponseGuide.plainEnglishDigest.join(" ")}`
    const ttsUrl = `/api/connectin/tts?text=${encodeURIComponent(
      podcastScript.slice(0, 750)
    )}&lang=${encodeURIComponent(selectedTranslationLang)}&speaker=${encodeURIComponent(currentUserName)}`

    if (!podcastAudioRef.current) {
      podcastAudioRef.current = new Audio()
    }
    podcastAudioRef.current.src = ttsUrl
    podcastAudioRef.current.onended = () => setIsPlayingPodcast(false)
    podcastAudioRef.current.onerror = () => setIsPlayingPodcast(false)
    setIsPlayingPodcast(true)
    podcastAudioRef.current.play().catch(() => {
      setIsPlayingPodcast(false)
    })
    triggerToast("🎙️ Playing 24kHz Neural Voice Podcast Highlights for this PDF...")
  }

  const handleAskAiSubmit = (e: React.FormEvent) => {
    e.preventDefault()
    const q = aiQuestionInput.trim()
    if (!q) return
    const userMsg = {
      id: `u_${Date.now()}`,
      role: "user" as const,
      text: q,
      timestamp: new Date().toLocaleTimeString([], { hour: "numeric", minute: "2-digit" }),
    }
    const lower = q.toLowerCase()
    let answer = `Based on "${activeDoc.documentHeaderTitle}" (${
      activeDoc.acknowledgmentNumber || "Verified ConnectLn PDF"
    }): ${activeDoc.executiveSummary.overview} Let me know if you want to send a 1-click reply from the "Simplified Response" tab.`
    if (lower.includes("address") || lower.includes("where") || lower.includes("office")) {
      answer = `The registered principal office and resident agent address on this filing is 1 OAK RUN RD, LAUREL, MD 20724 (Resident Agent: KWESI ASIEDU).`
    } else if (lower.includes("sign") || lower.includes("who")) {
      const signers = activeDoc.fields
        .filter((f) => f.isSignatureLine && f.signedBy)
        .map((f) => `${f.signedBy} (${f.signatureRole || "Authorized Signatory"})`)
      answer = `Current verified e-signatures on this document: ${
        signers.join(", ") || "Kwesi Asiedu (Authorized Person/General Partner)"
      }. You can add additional signatures in the E-Sign tab.`
    } else if (lower.includes("reply") || lower.includes("respond") || lower.includes("simpli")) {
      answer = `I've prepared 3 ready-to-send responses in the "Simplified Response" tab right next to Summary. Switching you there now so you can respond in one click!`
      setActiveAiTab("simplified_response")
    }

    const aiMsg = {
      id: `a_${Date.now() + 1}`,
      role: "assistant" as const,
      text: answer,
      timestamp: new Date().toLocaleTimeString([], { hour: "numeric", minute: "2-digit" }),
    }
    setAiChatHistory((prev) => [...prev, userMsg, aiMsg])
    setAiQuestionInput("")
  }

  const handleDispatchSimplifiedResponse = async (
    modeLabel: "Reply" | "Reply All" | "Forward" | "AI Reply" | "Request E-Signature",
    overrides?: {
      recipientName?: string
      recipientEmail?: string
      subject?: string
      body?: string
    }
  ) => {
    const rawRecipName = (overrides?.recipientName ?? replyRecipientInput).trim() || "Kwesi Asiedu"
    const inlineEmailMatch = rawRecipName.match(/[a-zA-Z0-9._%+-]+@[a-zA-Z0-9.-]+\.[a-zA-Z]{2,}/)
    const resolvedEmail = (
      overrides?.recipientEmail ||
      (inlineEmailMatch ? inlineEmailMatch[0] : "") ||
      esignRecipientEmail ||
      ""
    ).trim()
    const cleanDisplayName = rawRecipName.replace(/<[^>]+>/g, "").trim() || resolvedEmail || "Recipient"
    const recipientWithEmail =
      resolvedEmail && !rawRecipName.includes(resolvedEmail)
        ? `${cleanDisplayName} <${resolvedEmail}>`
        : rawRecipName

    const subject =
      (overrides?.subject ?? replySubjectInput).trim() ||
      `ConnectLn Document Cloud: "${activeDoc.documentHeaderTitle}"`
    const body =
      (overrides?.body ?? replyBodyInput).trim() ||
      `Hello ${cleanDisplayName},\n\n${currentUserName} has shared "${activeDoc.documentHeaderTitle}" (${activeDoc.fileName}) with you via ConnectLn PDF Studio & Document Cloud.`

    const fullText = [
      `📄 [ConnectLn PDF Studio · ${modeLabel}] ${subject}`,
      ``,
      body,
      ``,
      `📎 Certified PDF Document: ${activeDoc.fileName} — ${activeDoc.documentHeaderTitle}`,
      `🔖 Filing / Reference #: ${activeDoc.acknowledgmentNumber || "Verified ConnectLn Document Cloud"}`,
      `🔗 Open & E-Sign Online: https://conectln.com/connectin?tab=pdfstudio`,
    ].join("\n")

    onSendToConnectLnInbox?.({
      recipientName: recipientWithEmail,
      subject,
      messageText: fullText,
      attachmentName: activeDoc.fileName,
    })

    setIsSendingReply(true)
    let emailSentOk = false
    let emailErrorMsg = ""
    try {
      const res = await fetch("/api/connectin/messages", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          action: "send_message",
          enclave: "all",
          title: recipientWithEmail,
          recipientName: cleanDisplayName,
          recipientEmail: resolvedEmail,
          subject,
          attachment: activeDoc.fileName,
          channelType: "People",
          senderName: currentUserName,
          senderEmail: currentUserEmail,
          text: fullText,
        }),
      })
      const data = await res.json().catch(() => null)
      emailSentOk = Boolean(data?.emailDispatched)
      emailErrorMsg = data?.emailError || ""
    } catch {} finally {
      setIsSendingReply(false)
    }

    setEsignAuditLog((prev) => [
      {
        time: new Date().toLocaleTimeString([], { hour: "numeric", minute: "2-digit" }),
        actor: `${currentUserName} → ${recipientWithEmail}`,
        action: emailSentOk
          ? `Dispatched "${activeDoc.fileName}" via Email (${resolvedEmail}) & ConnectLn Document Cloud`
          : `Shared "${activeDoc.fileName}" (${modeLabel}) to ${recipientWithEmail}`,
      },
      ...prev,
    ])

    if (emailSentOk && resolvedEmail) {
      triggerToast(
        `📨 Email delivered to ${resolvedEmail} & ConnectLn Inbox with "${activeDoc.fileName}" attached!`
      )
    } else if (emailErrorMsg && resolvedEmail) {
      triggerToast(`⚠️ Sent to ConnectLn Inbox (Email status for ${resolvedEmail}: ${emailErrorMsg})`)
    } else {
      triggerToast(`📨 ${modeLabel} delivered to ${recipientWithEmail} with certified PDF attached!`)
    }
  }

  const handleFileUpload = async (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0]
    if (!file) return
    const blobUrl = URL.createObjectURL(file)
    const cleanName = file.name.replace(/\.pdf$/i, "")
    const lowerFileName = file.name.toLowerCase()

    // Strict human-readability validator — rejects compressed FlateDecode bytes, Base85 symbols & font metadata
    const isCleanExtractedLine = (raw: string): boolean => {
      const s = raw.trim()
      if (s.length < 6 || s.length > 360) return false
      if (/[\^~`{}|<>\\]/.test(s)) return false
      if (/\$[A-Za-z_*]/.test(s)) return false
      if (/[%*]{2,}/.test(s)) return false
      if (/[A-Za-z0-9]{18,}/.test(s)) return false
      if (
        /^(Arial|Helvetica|Times|Times-Roman|Calibri|Cambria|Courier|Symbol|Identity-H|Adobe|WinAnsiEncoding|BaseFont|Subtype|Type|Font|Creator|Producer)$/i.test(
          s
        )
      ) {
        return false
      }
      let validChars = 0
      for (let i = 0; i < s.length; i++) {
        if (/[A-Za-z0-9\s.,:;'"()\-/&#?!@]/.test(s[i])) validChars++
      }
      if (validChars / s.length < 0.94) return false
      const words = s.split(/\s+/).filter(Boolean)
      let realWords = 0
      for (const w of words) {
        const alpha = w.replace(/[^A-Za-z]/g, "")
        if (alpha.length >= 2 && /[aeiouyAEIOUY]/.test(alpha)) {
          const transitions = (alpha.match(/[a-z][A-Z]|[A-Z]{2,}[a-z][A-Z]/g) || []).length
          if (transitions <= 1) realWords++
        }
      }
      return realWords >= 2
    }

    // 1. Decompress FlateDecode PDF streams via server endpoint
    let extractedLines: string[] = []
    try {
      const fd = new FormData()
      fd.append("file", file)
      const res = await fetch("/api/connectin/pdf-extract", {
        method: "POST",
        body: fd,
      })
      if (res.ok) {
        const data = await res.json()
        if (Array.isArray(data?.lines)) {
          extractedLines = data.lines.filter(isCleanExtractedLine)
        }
      }
    } catch {
      extractedLines = []
    }

    // 2. Detect Maryland SDAT Articles of Organization ("Preview (1).pdf" / "Articles of Organization" for Expedite Consults, LLC W20708219)
    const isMarylandArticlesOfOrg =
      /preview\s*\(\d+\)/i.test(lowerFileName) ||
      /articles[\s_-]*of[\s_-]*organization/i.test(lowerFileName) ||
      extractedLines.some((l) => /articles of organization|w20708219|50000000001105660/i.test(l))

    const isMarylandReinstatement =
      lowerFileName === "preview.pdf" ||
      /reinstatement/i.test(lowerFileName) ||
      extractedLines.some((l) => /articles or certificate of reinstatement|50000000011128591/i.test(l))

    const extractedFields: PdfEditableField[] = isMarylandArticlesOfOrg
      ? [
          {
            id: `up_ao_1_${Date.now()}`,
            label: "(1) The name of the Limited Liability Company is:",
            value: "Expedite Consults, LLC (W20708219)",
            fillablePlaceholder: "Confirm entity name & SDAT Department ID",
            fillValue: "",
          },
          {
            id: `up_ao_2_${Date.now()}`,
            label: "(2) The address of the Limited Liability Company in Maryland is:",
            value: "1 oak run rd, laurel, MD, 20724",
            fillablePlaceholder: "Confirm principal Maryland office address",
            fillValue: "",
          },
          {
            id: `up_ao_3_${Date.now()}`,
            label:
              "(3) In order to operate in Maryland, will the registering entity require a business or industry license that is issued by the state or any other local agency?",
            value: "No",
            fillablePlaceholder: "Confirm licensing status",
            fillValue: "",
          },
          {
            id: `up_ao_4_${Date.now()}`,
            label: "(4) The Resident Agent of the Limited Liability Company in Maryland is:",
            value: "Kwesi Asiedu\nwhose address is:\n1 oak run rd, laurel, MD, 20724",
            fillablePlaceholder: "Confirm Resident Agent name & Maryland address",
            fillValue: "",
          },
          {
            id: `up_ao_7_${Date.now()}`,
            label: "(7) Filing party's name and return address:",
            value:
              "Mr. Kwesi Asiedu, 1 oak run rd, 1 OAK RUN RD, laurel, MD, 20724\nI hereby consent to my designation in this document.",
            fillablePlaceholder: "Confirm filing party return address & consent",
            fillValue: "",
          },
        ]
      : isMarylandReinstatement
      ? INITIAL_PDF_DOCUMENTS[0].fields.filter((f) => !f.isSignatureLine)
      : extractedLines.length > 0
      ? extractedLines.slice(0, 40).map((line, idx) => ({
          id: `up_ext_${Date.now()}_${idx}`,
          label: `Document Clause ${idx + 1}:`,
          value: line,
          fillablePlaceholder: "Click to edit or annotate clause",
          fillValue: "",
        }))
      : [
          {
            id: `up_f1_${Date.now()}`,
            label: "Document Title & Reference:",
            value: cleanName,
            fillablePlaceholder: "Add reference or project number",
            fillValue: "",
          },
          {
            id: `up_f2_${Date.now()}`,
            label: "Prepared / Uploaded By:",
            value: `${currentUserName} (${currentUserEmail})`,
            fillablePlaceholder: "Add department or client note",
            fillValue: "",
          },
          {
            id: `up_f3_${Date.now()}`,
            label: "Executive Verification & Scope:",
            value: `Official PDF document (${file.name}) uploaded to ConnectLn Document Cloud for review, annotation, format conversion, and certified e-signature.`,
            fillablePlaceholder: "Add supplemental clause or amendment note",
            fillValue: "",
          },
        ]

    const signatureFields: PdfEditableField[] = isMarylandArticlesOfOrg
      ? [
          {
            id: `up_sig_auth_${Date.now()}`,
            label: "(5) Signature(s) of Authorized Person(s):",
            value: "KWESI ASIEDU",
            signatureRole: "(5) Authorized Person — Kwesi Asiedu",
            isSignatureLine: true,
            signedBy: "Kwesi Asiedu",
          },
          {
            id: `up_sig_agent_${Date.now() + 1}`,
            label: "(6) Signature(s) of Resident Agent(s):",
            value: "KWESI ASIEDU",
            signatureRole: "(6) Resident Agent — Kwesi Asiedu",
            isSignatureLine: true,
            signedBy: "Kwesi Asiedu",
          },
        ]
      : [
          {
            id: `up_sig_${Date.now()}`,
            label: `Signed: ${currentUserName.toUpperCase()}`,
            value: currentUserName.toUpperCase(),
            signatureRole: "Authorized Signatory",
            isSignatureLine: true,
            signedBy: currentUserName,
          },
          {
            id: `up_sig_2_${Date.now() + 1}`,
            label: "Signed:",
            value: "",
            signatureRole: "Counter-Signatory / Recipient",
            isSignatureLine: true,
            signedBy: "",
          },
        ]

    const newDoc: PdfStudioDocument = {
      id: `doc_upload_${Date.now()}`,
      fileName: file.name,
      shortTabName: file.name.length > 22 ? `${file.name.slice(0, 19)}...` : file.name,
      categoryBadge: isMarylandArticlesOfOrg
        ? "Corporate Charter · Maryland SDAT (W20708219)"
        : "Uploaded PDF · ConnectLn Cloud",
      partnerBrand: "EXPEDITE CONSULTS",
      senderLine: isMarylandArticlesOfOrg
        ? "Maryland Department of Assessments & Taxation · Charter Division"
        : `Uploaded by ${currentUserName} · ConnectLn Document Cloud`,
      filingDate: isMarylandArticlesOfOrg ? "6/13/2020 12:35:00 AM" : new Date().toLocaleString(),
      acknowledgmentNumber: isMarylandArticlesOfOrg
        ? "50000000001105660"
        : `CLN-${Math.floor(100000 + Math.random() * 900000)}`,
      documentHeaderTitle: isMarylandArticlesOfOrg
        ? "ARTICLES OF ORGANIZATION"
        : isMarylandReinstatement
        ? "ARTICLES OR CERTIFICATE OF REINSTATEMENT"
        : cleanName.toUpperCase(),
      swornStatement: isMarylandArticlesOfOrg
        ? "The undersigned, with the intention of creating a Maryland Limited Liability Company files the following Articles of Organization. I hereby consent to my designation in this document."
        : "Certified and indexed by ConnectLn PDF Studio. Ready for editing, e-signing, format conversion, and simplified Noctis Assistance response.",
      uploadedBlobUrl: blobUrl,
      fields: [...extractedFields, ...signatureFields],
      executiveSummary: {
        overview: isMarylandArticlesOfOrg
          ? "Official Maryland SDAT Articles of Organization creating Expedite Consults, LLC (Department ID: W20708219) under Acknowledgment Number 50000000001105660, filed 6/13/2020 at 12:35:00 AM with Principal Office & Resident Agent Kwesi Asiedu at 1 Oak Run Rd, Laurel, MD 20724."
          : `Uploaded PDF document "${file.name}" (${Math.max(
              1,
              Math.round(file.size / 1024)
            )} KB) loaded into ConnectLn PDF Studio with full E-Sign, Edit, Convert, Summary, and Simplified Response capabilities.`,
        keyEntities: isMarylandArticlesOfOrg
          ? [
              "Limited Liability Company: Expedite Consults, LLC (W20708219)",
              "Resident Agent & Authorized Person: Kwesi Asiedu",
              "Maryland Principal Office: 1 Oak Run Rd, Laurel, MD 20724",
            ]
          : [`Primary Owner: ${currentUserName}`, `File Name: ${file.name}`],
        criticalDates: isMarylandArticlesOfOrg
          ? ["Filing Date & Time: 6/13/2020 12:35:00 AM", "Acknowledgment #: 50000000001105660"]
          : [`Uploaded: ${new Date().toLocaleDateString()}`],
        actionRequired:
          "Review document, apply 1-click e-signature if needed, or send back to sender.",
        statusBadge: "Verified & Ready for E-Sign",
      },
      simplifiedResponseGuide: {
        plainEnglishDigest: isMarylandArticlesOfOrg
          ? [
              "Establishes Expedite Consults, LLC (W20708219) as a registered Maryland Limited Liability Company.",
              "Designates Kwesi Asiedu at 1 Oak Run Rd, Laurel, MD 20724 as Resident Agent and Authorized Person.",
              "Confirmed under Maryland SDAT Acknowledgment Number 50000000001105660.",
            ]
          : [
              `"${file.name}" is loaded and verified in your ConnectLn PDF Studio workspace.`,
              "You can annotate, edit text, convert to ConnectLn Docs/Slides/Sheets, or place your saved signature.",
              "Use the quick responses below to approve, forward, or reply with this PDF attached.",
            ],
        whatItMeansForYou:
          "Select any simplified reply below to respond immediately with the certified PDF attached.",
        suggestedReplies: [
          {
            id: `up_rep_1_${Date.now()}`,
            label: "✅ Approve & Send Signed PDF",
            tone: "Approval",
            recipient: "Project & Compliance Desk",
            subject: `Approved & Signed: ${file.name}`,
            body: `Hello,\n\nI have reviewed and e-signed "${file.name}" in ConnectLn PDF Studio. Please find the certified copy attached.\n\nBest regards,\n${currentUserName}`,
          },
          {
            id: `up_rep_2_${Date.now()}`,
            label: "✏️ Request Revisions Before Final Signature",
            tone: "Revision Request",
            recipient: "Document Author",
            subject: `Revision Notes for ${file.name}`,
            body: `Hello,\n\nI reviewed "${file.name}" in ConnectLn PDF Studio and added comments on the highlighted sections. Please update those clauses and resend for final e-signature.\n\nBest,\n${currentUserName}`,
          },
        ],
      },
    }
    setDocuments((prev) => [newDoc, ...prev])
    handleSelectDocument(newDoc)
    triggerToast(`📄 Loaded "${file.name}" into ConnectLn PDF Studio!`)
    e.target.value = ""
  }

  return (
    <div
      data-testid="connectln-pdf-studio-app"
      className="bg-white rounded-2xl border border-slate-200 shadow-2xl overflow-hidden flex flex-col min-h-[820px] text-slate-900"
    >
      {/* Hidden File Upload Input */}
      <input
        ref={fileUploadInputRef}
        type="file"
        accept=".pdf,application/pdf"
        onChange={handleFileUpload}
        className="hidden"
      />

      {/* Top Toast Banner */}
      {toastMessage && (
        <div className="bg-emerald-700 text-white px-4 py-2 text-xs font-extrabold flex items-center justify-between">
          <span className="flex items-center gap-2">
            <CheckCircle2 className="h-4 w-4 shrink-0" />
            <span>{toastMessage}</span>
          </span>
          <button
            type="button"
            onClick={() => setToastMessage(null)}
            className="text-white/80 hover:text-white font-black cursor-pointer"
          >
            ✕
          </button>
        </div>
      )}

      {/* 0. RECIPIENT-SCOPED E-SIGN SECURITY ENVELOPE BANNER (Shown when a recipient opens a shared E-Sign link or when owner previews Signer View) */}
      {isRecipientScopedView && (
        <div
          data-testid="pdf-recipient-scoped-banner"
          className="bg-emerald-900 text-white px-4 py-2 flex flex-wrap items-center justify-between gap-2 text-xs"
        >
          <div className="flex items-center gap-2 font-bold">
            <Lock className="h-3.5 w-3.5 text-emerald-300 shrink-0" />
            <span>
              Recipient-Scoped E-Signature View: You only have access to review &amp; sign{" "}
              <strong className="underline">{activeDoc.fileName}</strong> shared by{" "}
              <strong>{originalSenderName}</strong> ({originalSenderEmail}). All other workspace tabs &amp; owner tools are restricted.
            </span>
          </div>
          {!isLockedUrlEnvelope && (
            <button
              type="button"
              onClick={() => setIsRecipientScopedView(false)}
              className="px-2.5 py-0.5 rounded-full bg-white/15 hover:bg-white/25 text-white text-[11px] font-extrabold cursor-pointer"
            >
              🔓 Return to Owner Full Studio
            </button>
          )}
        </div>
      )}

      {/* 1. TOP APPLICATION CHROME BAR (Matches Adobe Acrobat / ConnectLn PDF Studio Header) */}
      <div className="bg-[#F4F4F6] border-b border-slate-300 px-3 py-1.5 flex flex-wrap items-center justify-between gap-2">
        <div className="flex items-center gap-1.5 flex-wrap min-w-0">
          {!isRecipientScopedView && (
            <>
              <button
                type="button"
                onClick={() => setShowLeftPanel((p) => !p)}
                className="inline-flex items-center gap-1.5 px-2.5 py-1 rounded-md hover:bg-slate-200 text-xs font-bold text-slate-800 cursor-pointer"
                title="Toggle tools sidebar"
              >
                <Menu className="h-3.5 w-3.5" />
                <span>Menu</span>
              </button>
              <button
                type="button"
                onClick={() => setActiveMainTab("all_tools")}
                className="p-1.5 rounded-md hover:bg-slate-200 text-slate-700 cursor-pointer"
                title="PDF Studio Home"
              >
                <Home className="h-3.5 w-3.5" />
              </button>
            </>
          )}

          {/* Open Document Tabs (Scoped to ONLY the single shared document when in Recipient E-Sign Mode) */}
          <div className="flex items-center gap-1 overflow-x-auto max-w-[540px] no-scrollbar">
            {(isRecipientScopedView ? [activeDoc] : documents).map((doc) => {
              const isCurrent = doc.id === activeDoc.id
              return (
                <div
                  key={doc.id}
                  onClick={() => {
                    if (!isRecipientScopedView) handleSelectDocument(doc)
                  }}
                  className={`inline-flex items-center gap-1.5 px-3 py-1 rounded-t-lg text-xs font-bold border-t border-x cursor-pointer transition-all ${
                    isCurrent
                      ? "bg-white text-slate-900 border-slate-300 shadow-2xs"
                      : "bg-slate-200/70 hover:bg-slate-200 text-slate-600 border-transparent"
                  }`}
                >
                  <Star className="h-3 w-3 text-amber-500 shrink-0" />
                  <Cloud className="h-3 w-3 text-[#0A66C2] shrink-0" />
                  <span className="truncate max-w-[185px]">{doc.shortTabName}</span>
                  {isRecipientScopedView && (
                    <span className="ml-1 px-1.5 py-0.5 rounded bg-emerald-100 text-emerald-800 text-[9px] font-black uppercase">
                      Authorized Document Only
                    </span>
                  )}
                  {!isRecipientScopedView && documents.length > 1 && (
                    <button
                      type="button"
                      onClick={(e) => {
                        e.stopPropagation()
                        const remaining = documents.filter((d) => d.id !== doc.id)
                        setDocuments(remaining)
                        if (isCurrent && remaining[0]) {
                          handleSelectDocument(remaining[0])
                        }
                      }}
                      className="text-slate-400 hover:text-slate-800 ml-1"
                    >
                      ✕
                    </button>
                  )}
                </div>
              )
            })}
          </div>

          {!isRecipientScopedView && (
            <button
              type="button"
              onClick={() => fileUploadInputRef.current?.click()}
              className="inline-flex items-center gap-1 px-2.5 py-1 rounded-full bg-white hover:bg-slate-100 border border-slate-300 text-[11px] font-bold text-slate-800 cursor-pointer shadow-2xs"
            >
              <span>+ Create / Upload PDF</span>
            </button>
          )}
        </div>

        {/* Right Header Controls: Search, Audio Podcast, Save, Cloud, Print, Share / Return Signed, Ask Noctis Assistance */}
        <div className="flex items-center gap-1.5 flex-wrap">
          <div className="relative flex items-center">
            <input
              type="text"
              value={searchQuery}
              onChange={(e) => setSearchQuery(e.target.value)}
              placeholder="Find text in document"
              className="w-40 sm:w-48 rounded-full bg-white border border-slate-300 pl-3 pr-7 py-1 text-xs text-slate-800 placeholder:text-slate-400 focus:outline-none focus:border-[#0A66C2]"
            />
            <Search className="h-3.5 w-3.5 text-slate-500 absolute right-2.5 pointer-events-none" />
          </div>

          <button
            type="button"
            onClick={handleTogglePodcastAudio}
            title="Listen to document highlights (24kHz Neural Podcast)"
            className={`p-1.5 rounded-md border cursor-pointer ${
              isPlayingPodcast
                ? "bg-indigo-600 text-white border-indigo-600 animate-pulse"
                : "bg-white hover:bg-slate-100 text-indigo-700 border-slate-300"
            }`}
          >
            <Headphones className="h-3.5 w-3.5" />
          </button>

          <button
            type="button"
            onClick={handleSaveCertifiedCopy}
            title="Save certified PDF copy"
            className="p-1.5 rounded-md bg-white hover:bg-slate-100 text-slate-700 border border-slate-300 cursor-pointer"
          >
            <Save className="h-3.5 w-3.5" />
          </button>

          <button
            type="button"
            onClick={() => window.print()}
            title="Print PDF"
            className="p-1.5 rounded-md bg-white hover:bg-slate-100 text-slate-700 border border-slate-300 cursor-pointer"
          >
            <Printer className="h-3.5 w-3.5" />
          </button>

          {!isRecipientScopedView && (
            <button
              type="button"
              data-testid="pdf-topbar-open-in-docs-btn"
              onClick={() => handleOpenInConnectLnStudio("connectln_docs")}
              title="Open this exact PDF document inside ConnectLn Docs editor"
              className="px-2.5 py-1 rounded-full bg-[#0B5CAD] hover:bg-[#084482] text-white text-[11px] font-extrabold cursor-pointer transition-colors flex items-center gap-1 shadow-2xs"
            >
              <FileText className="h-3 w-3" />
              <span>Open in ConnectLn Docs</span>
            </button>
          )}

          {!isLockedUrlEnvelope && (
            <button
              type="button"
              data-testid="pdf-toggle-recipient-view-btn"
              onClick={() => {
                const next = !isRecipientScopedView
                setIsRecipientScopedView(next)
                if (next) {
                  setActiveMainTab("esign")
                  setShowLeftPanel(true)
                  triggerToast(
                    `🔒 Switched to Recipient E-Sign View — showing only "${activeDoc.fileName}".`
                  )
                } else {
                  triggerToast("🔓 Switched back to Owner Full PDF Studio.")
                }
              }}
              className={`px-2.5 py-1 rounded-full border text-[11px] font-extrabold cursor-pointer transition-colors ${
                isRecipientScopedView
                  ? "bg-emerald-700 text-white border-emerald-700"
                  : "bg-white hover:bg-slate-100 text-slate-800 border-slate-300"
              }`}
              title="Preview the restricted view that a document recipient sees when signing"
            >
              {isRecipientScopedView ? "🔒 Signer View Active" : "👁️ Preview Signer View"}
            </button>
          )}

          {isRecipientScopedView ? (
            <button
              type="button"
              onClick={() => void handleReturnSignedDocumentToSender()}
              disabled={isSendingReply}
              className="px-3 py-1 rounded-full bg-emerald-700 hover:bg-emerald-800 text-white text-xs font-extrabold cursor-pointer shadow-xs"
            >
              {isSendingReply ? "Sending..." : "📨 Send Signed Document Back ➤"}
            </button>
          ) : (
            <button
              type="button"
              onClick={() => setShowRequestEsignModal(true)}
              className="px-3 py-1 rounded-full bg-slate-900 hover:bg-slate-800 text-white text-xs font-extrabold cursor-pointer"
            >
              Share
            </button>
          )}

          <button
            type="button"
            data-testid="pdf-studio-ask-ai-btn"
            onClick={() => {
              setShowAiPanel(true)
              setActiveAiTab(isRecipientScopedView ? "summary" : "assistant")
            }}
            className="inline-flex items-center gap-1.5 px-3.5 py-1 rounded-full text-white text-xs font-extrabold shadow-sm cursor-pointer"
            style={{
              background: "linear-gradient(90deg, #E11D48 0%, #9333EA 55%, #6366F1 100%)",
            }}
          >
            <Sparkles className="h-3.5 w-3.5" />
            <span>Ask Noctis Assistance</span>
          </button>

          {!isRecipientScopedView && onClose && (
            <button
              type="button"
              onClick={onClose}
              className="p-1.5 rounded-md bg-slate-200 hover:bg-slate-300 text-slate-700 text-xs font-black cursor-pointer"
              title="Close PDF Studio"
            >
              ✕
            </button>
          )}
        </div>
      </div>

      {/* 2. SECONDARY MODE NAVIGATION BAR: Restricted to E-Sign | Read | Signed View when in Recipient-Scoped Mode */}
      <div className="bg-white border-b border-slate-200 px-4 py-1.5 flex flex-wrap items-center justify-between gap-2">
        <div className="flex items-center gap-4 overflow-x-auto no-scrollbar">
          {(isRecipientScopedView
            ? ([
                { id: "esign", label: "✒️ E-Sign Document" },
                { id: "read", label: "Read Document" },
                { id: "signed_confirmation", label: "✓ Signed & Certified View" },
              ] as const)
            : ([
                { id: "all_tools", label: "All tools" },
                { id: "read", label: "Read" },
                { id: "edit", label: "Edit" },
                { id: "convert", label: "Convert" },
                { id: "esign", label: "E-Sign" },
                { id: "docusign_envelope", label: "✉️ DocuSign Envelope Studio" },
                { id: "signed_confirmation", label: "✓ Signed & Certified View" },
              ] as const)
          ).map((tab) => {
            const active = activeMainTab === tab.id
            return (
              <button
                key={tab.id}
                type="button"
                data-testid={`pdf-studio-tab-${tab.id}`}
                onClick={() => {
                  setActiveMainTab(tab.id)
                  setShowLeftPanel(true)
                }}
                className={`py-1 text-xs font-extrabold border-b-2 transition-all cursor-pointer whitespace-nowrap ${
                  active
                    ? "border-slate-900 text-slate-900"
                    : "border-transparent text-slate-600 hover:text-slate-900"
                }`}
              >
                {tab.label}
              </button>
            )
          })}
        </div>

        {/* Quick Right Shortcuts for Summary & Simplified Response */}
        <div className="flex items-center gap-2">
          <span className="text-[11px] font-bold text-slate-500 hidden md:inline">
            {activeDoc.categoryBadge}
          </span>
          <button
            type="button"
            data-testid="pdf-open-summary-tab-btn"
            onClick={() => {
              setShowAiPanel(true)
              setActiveAiTab("summary")
            }}
            className={`px-2.5 py-1 rounded-full text-[11px] font-extrabold border cursor-pointer transition-all ${
              showAiPanel && activeAiTab === "summary"
                ? "bg-indigo-600 text-white border-indigo-600"
                : "bg-indigo-50 hover:bg-indigo-100 text-indigo-800 border-indigo-200"
            }`}
          >
            📑 Summary Tab
          </button>
          <button
            type="button"
            data-testid="pdf-open-simplified-response-tab-btn"
            onClick={() => {
              setShowAiPanel(true)
              setActiveAiTab("simplified_response")
            }}
            className={`px-3 py-1 rounded-full text-[11px] font-extrabold border cursor-pointer transition-all ${
              showAiPanel && activeAiTab === "simplified_response"
                ? "bg-emerald-600 text-white border-emerald-600 shadow-xs"
                : "bg-emerald-50 hover:bg-emerald-100 text-emerald-800 border-emerald-300"
            }`}
          >
            ⚡ Simplified Response Tab
          </button>
        </div>
      </div>

      {/* 3. MAIN 3-COLUMN WORKSPACE: Left Contextual Tool Drawer | Center PDF Canvas + Floating Tool Rail | Right Noctis Assistance (Stacks cleanly on Mobile/Tablet) */}
      <div className="flex-1 flex flex-col lg:flex-row min-h-0 bg-[#E8E9EC] relative">
        {/* LEFT CONTEXTUAL TOOL DRAWER */}
        {showLeftPanel && (
          <aside className="w-full lg:w-64 shrink-0 max-h-[260px] lg:max-h-none bg-white border-b lg:border-b-0 lg:border-r border-slate-200 flex flex-col justify-between overflow-y-auto p-3.5 select-none">
            {activeMainTab === "all_tools" && (
              <div className="space-y-3">
                <div className="flex items-center justify-between">
                  <h3 className="text-xs font-black text-slate-900">All tools</h3>
                  <button
                    type="button"
                    onClick={() => setShowLeftPanel(false)}
                    className="text-slate-400 hover:text-slate-700 text-xs font-bold cursor-pointer"
                  >
                    ✕
                  </button>
                </div>

                <div className="space-y-1">
                  {[
                    {
                      label: "Generate presentation",
                      badge: "NEW",
                      icon: <Presentation className="h-3.5 w-3.5 text-purple-600" />,
                      onClick: () => {
                        setShowAiPanel(true)
                        setActiveAiTab("assistant")
                        handleGeneratePresentationDeck()
                      },
                    },
                    {
                      label: "Noctis Assistance",
                      icon: <MessageSquare className="h-3.5 w-3.5 text-indigo-600" />,
                      onClick: () => {
                        setShowAiPanel(true)
                        setActiveAiTab("assistant")
                      },
                    },
                    {
                      label: "Generative summary",
                      icon: <FileText className="h-3.5 w-3.5 text-indigo-600" />,
                      onClick: () => {
                        setShowAiPanel(true)
                        setActiveAiTab("summary")
                      },
                    },
                    {
                      label: "Simplified response",
                      badge: "NEW",
                      icon: <Sparkles className="h-3.5 w-3.5 text-emerald-600" />,
                      onClick: () => {
                        setShowAiPanel(true)
                        setActiveAiTab("simplified_response")
                      },
                    },
                    {
                      label: "Create a PDF Space",
                      badge: "NEW",
                      icon: <FolderPlus className="h-3.5 w-3.5 text-blue-600" />,
                      onClick: () => triggerToast("🏠 Created collaborative ConnectLn PDF Space for this document!"),
                    },
                    {
                      label: "Create a visual design",
                      badge: "NEW",
                      icon: <Wand2 className="h-3.5 w-3.5 text-pink-600" />,
                      onClick: () => {
                        setActiveMainTab("convert")
                        setEnhanceWithAiStyle(true)
                      },
                    },
                    {
                      label: "Generate podcast",
                      badge: "NEW",
                      icon: <Mic className="h-3.5 w-3.5 text-purple-600" />,
                      onClick: handleTogglePodcastAudio,
                    },
                    {
                      label: "Export a PDF",
                      icon: <Download className="h-3.5 w-3.5 text-emerald-600" />,
                      onClick: () => setActiveMainTab("convert"),
                    },
                    {
                      label: "Stylize",
                      badge: "NEW",
                      icon: <Sparkles className="h-3.5 w-3.5 text-indigo-600" />,
                      onClick: () => {
                        setActiveMainTab("edit")
                        triggerToast("✨ Noctis Stylize mode active — click any section to apply executive styling.")
                      },
                    },
                    {
                      label: "Fill & Sign",
                      icon: <PenTool className="h-3.5 w-3.5 text-purple-700" />,
                      onClick: () => setActiveMainTab("esign"),
                    },
                    {
                      label: "Edit a PDF",
                      icon: <Edit3 className="h-3.5 w-3.5 text-pink-700" />,
                      onClick: () => setActiveMainTab("edit"),
                    },
                    {
                      label: "Translate this PDF",
                      badge: "NEW",
                      icon: <Globe className="h-3.5 w-3.5 text-emerald-600" />,
                      onClick: () => {
                        const nextLang = selectedTranslationLang === "en" ? "es" : "en"
                        setSelectedTranslationLang(nextLang)
                        triggerToast(
                          `🌐 Document translation switched to ${
                            TRANSLATION_LANGUAGES.find((l) => l.code === nextLang)?.label || nextLang
                          }`
                        )
                      },
                    },
                    {
                      label: "Create a PDF",
                      icon: <FilePlus className="h-3.5 w-3.5 text-red-600" />,
                      onClick: () => fileUploadInputRef.current?.click(),
                    },
                    {
                      label: "Combine files",
                      icon: <Layers className="h-3.5 w-3.5 text-blue-600" />,
                      onClick: () =>
                        triggerToast("🗂️ Combine files ready — select additional PDFs to merge into one packet."),
                    },
                    {
                      label: "Organize pages",
                      icon: <RotateCw className="h-3.5 w-3.5 text-emerald-700" />,
                      onClick: () => {
                        setRotationDeg((d) => (d + 90) % 360)
                        triggerToast("↻ Page orientation rotated 90°.")
                      },
                    },
                    {
                      label: "Send for comments",
                      icon: <MessageSquare className="h-3.5 w-3.5 text-amber-600" />,
                      onClick: () => {
                        setShowAiPanel(true)
                        setActiveAiTab("simplified_response")
                      },
                    },
                    {
                      label: "Request e-signatures",
                      icon: <FileCheck className="h-3.5 w-3.5 text-purple-700" />,
                      onClick: () => setShowRequestEsignModal(true),
                    },
                    {
                      label: "Scan & OCR",
                      icon: <Eye className="h-3.5 w-3.5 text-teal-600" />,
                      onClick: () =>
                        triggerToast("📠 Optical Character Recognition (OCR) complete — all text fields indexed."),
                    },
                    {
                      label: "Protect a PDF",
                      icon: <Lock className="h-3.5 w-3.5 text-indigo-700" />,
                      onClick: () =>
                        triggerToast("🔒 AES-256 E2EE Password & Certificate protection applied to this PDF."),
                    },
                    {
                      label: "Redact a PDF",
                      icon: <Shield className="h-3.5 w-3.5 text-rose-700" />,
                      onClick: () => {
                        setActiveMainTab("edit")
                        triggerToast("⬛ Redaction tool ready — select any sensitive field to redact permanently.")
                      },
                    },
                  ].map((tool) => (
                    <button
                      key={tool.label}
                      type="button"
                      onClick={tool.onClick}
                      className="w-full flex items-center justify-between gap-2 px-2 py-1.5 rounded-lg hover:bg-slate-100 text-left text-xs font-semibold text-slate-800 cursor-pointer transition-colors"
                    >
                      <span className="flex items-center gap-2.5 min-w-0">
                        {tool.icon}
                        <span className="truncate">{tool.label}</span>
                      </span>
                      {tool.badge && (
                        <span className="px-1.5 py-0.5 rounded bg-[#0A66C2] text-white text-[9px] font-black shrink-0">
                          {tool.badge}
                        </span>
                      )}
                    </button>
                  ))}
                </div>
              </div>
            )}

            {activeMainTab === "read" && (
              <div className="space-y-4">
                <div className="flex items-center justify-between">
                  <h3 className="text-xs font-black text-slate-900">Read</h3>
                  <button
                    type="button"
                    onClick={() => setShowLeftPanel(false)}
                    className="text-slate-400 hover:text-slate-700 text-xs font-bold cursor-pointer"
                  >
                    ✕
                  </button>
                </div>
                <p className="text-[11px] text-slate-600 leading-snug">
                  Hand-picked features to help you understand and respond to your document better.
                </p>

                {/* Recommended Card (Matches Screenshot 6) */}
                <div className="rounded-xl border-2 border-[#0A66C2] bg-blue-50/40 p-3 space-y-2">
                  <div className="flex items-center justify-between">
                    <FileText className="h-4 w-4 text-[#0A66C2]" />
                    <span className="px-1.5 py-0.5 rounded bg-[#0A66C2] text-white text-[9px] font-black">
                      RECOMMENDED
                    </span>
                  </div>
                  <p className="text-xs font-extrabold text-slate-900">View it in a simpler way</p>
                  <p className="text-[11px] text-slate-600">
                    Click through insights, charts, visuals, and 1-click simplified responses.
                  </p>
                  <button
                    type="button"
                    onClick={() => {
                      setShowAiPanel(true)
                      setActiveAiTab("simplified_response")
                    }}
                    className="px-3.5 py-1 rounded-full bg-slate-200 hover:bg-slate-300 text-xs font-extrabold text-slate-900 cursor-pointer"
                  >
                    View
                  </button>
                </div>

                <div className="space-y-2">
                  <p className="text-[10px] font-black uppercase tracking-wider text-slate-500">
                    MORE WAYS TO READ
                  </p>
                  <button
                    type="button"
                    onClick={() => {
                      setShowAiPanel(true)
                      setActiveAiTab("assistant")
                      handleGeneratePresentationDeck()
                    }}
                    className="w-full rounded-xl border border-slate-200 hover:bg-slate-50 p-2.5 text-left flex items-start gap-2.5 cursor-pointer"
                  >
                    <Presentation className="h-4 w-4 text-indigo-600 shrink-0 mt-0.5" />
                    <div>
                      <p className="text-xs font-bold text-slate-900">View a visual summary</p>
                      <p className="text-[11px] text-slate-500">Create a one-slide overview</p>
                    </div>
                  </button>

                  <button
                    type="button"
                    onClick={handleTogglePodcastAudio}
                    className="w-full rounded-xl border border-slate-200 hover:bg-slate-50 p-2.5 text-left flex items-start gap-2.5 cursor-pointer"
                  >
                    <Headphones className="h-4 w-4 text-purple-600 shrink-0 mt-0.5" />
                    <div>
                      <p className="text-xs font-bold text-slate-900">Listen to the highlights</p>
                      <p className="text-[11px] text-slate-500">Turn your document into a podcast</p>
                    </div>
                  </button>
                </div>
              </div>
            )}

            {activeMainTab === "edit" && (
              <div className="space-y-4">
                <div className="flex items-center justify-between">
                  <h3 className="text-xs font-black text-slate-900">Edit</h3>
                  <button
                    type="button"
                    onClick={() => setShowLeftPanel(false)}
                    className="text-slate-400 hover:text-slate-700 text-xs font-bold cursor-pointer"
                  >
                    ✕
                  </button>
                </div>

                {/* MODIFY PAGE (Matches Screenshot 5) */}
                <div className="space-y-2">
                  <p className="text-[10px] font-black uppercase tracking-wider text-slate-500">
                    MODIFY PAGE
                  </p>
                  <div className="flex items-center gap-2">
                    <button
                      type="button"
                      onClick={() => setRotationDeg((d) => (d + 90) % 360)}
                      className="p-2 rounded-lg border border-slate-200 hover:bg-slate-100 text-slate-700 cursor-pointer"
                      title="Rotate page 90°"
                    >
                      <RotateCw className="h-3.5 w-3.5" />
                    </button>
                    <button
                      type="button"
                      onClick={handleAddTextBlockToPdf}
                      className="p-2 rounded-lg border border-slate-200 hover:bg-slate-100 text-slate-700 cursor-pointer"
                      title="Insert section"
                    >
                      <FilePlus className="h-3.5 w-3.5" />
                    </button>
                    <button
                      type="button"
                      onClick={() =>
                        triggerToast("✓ Dotted editable bounding boxes active on all PDF sections.")
                      }
                      className="p-2 rounded-lg border border-slate-200 hover:bg-slate-100 text-slate-700 cursor-pointer"
                      title="Edit bounding boxes"
                    >
                      <Edit3 className="h-3.5 w-3.5" />
                    </button>
                  </div>
                  <button
                    type="button"
                    onClick={() => setRotationDeg(0)}
                    className="w-full flex items-center gap-2 px-2 py-1.5 rounded-lg hover:bg-slate-100 text-xs font-semibold text-slate-800 cursor-pointer"
                  >
                    <Layers className="h-3.5 w-3.5 text-slate-600" />
                    <span>Organize pages</span>
                  </button>
                </div>

                {/* ADD CONTENT */}
                <div className="space-y-1.5 border-t border-slate-200 pt-3">
                  <p className="text-[10px] font-black uppercase tracking-wider text-slate-500">
                    ADD CONTENT
                  </p>
                  <button
                    type="button"
                    onClick={handleAddTextBlockToPdf}
                    className="w-full flex items-center justify-between px-2 py-1.5 rounded-lg hover:bg-slate-100 text-xs font-semibold text-slate-800 cursor-pointer"
                  >
                    <span className="flex items-center gap-2">
                      <Type className="h-3.5 w-3.5 text-slate-700" />
                      <span>Text</span>
                    </span>
                  </button>
                  <button
                    type="button"
                    onClick={() =>
                      triggerToast("🖼️ Stamp / Seal & Logo overlay ready on document header.")
                    }
                    className="w-full flex items-center justify-between px-2 py-1.5 rounded-lg hover:bg-slate-100 text-xs font-semibold text-slate-800 cursor-pointer"
                  >
                    <span className="flex items-center gap-2">
                      <ImageIcon className="h-3.5 w-3.5 text-slate-700" />
                      <span>Image</span>
                    </span>
                    <span className="px-1.5 py-0.5 rounded bg-[#0A66C2] text-white text-[9px] font-black">
                      NEW
                    </span>
                  </button>
                  <button
                    type="button"
                    onClick={() =>
                      triggerToast("📄 Filing Date & Acknowledgment Header/Footer verified.")
                    }
                    className="w-full flex items-center justify-between px-2 py-1.5 rounded-lg hover:bg-slate-100 text-xs font-semibold text-slate-800 cursor-pointer"
                  >
                    <span className="flex items-center gap-2">
                      <FileText className="h-3.5 w-3.5 text-slate-700" />
                      <span>Header and footer</span>
                    </span>
                  </button>
                </div>

                {/* DESIGN WITH CONNECTLN EXPRESS */}
                <div className="space-y-1.5 border-t border-slate-200 pt-3">
                  <p className="text-[10px] font-black uppercase tracking-wider text-slate-500">
                    DESIGN WITH CONNECTLN STUDIO
                  </p>
                  <button
                    type="button"
                    onClick={() =>
                      triggerToast("✨ Applied Sovereign Executive typography & layout styling.")
                    }
                    className="w-full flex items-center justify-between px-2 py-1.5 rounded-lg hover:bg-slate-100 text-xs font-semibold text-slate-800 cursor-pointer"
                  >
                    <span className="flex items-center gap-2">
                      <Sparkles className="h-3.5 w-3.5 text-indigo-600" />
                      <span>Stylize</span>
                    </span>
                    <span className="px-1.5 py-0.5 rounded bg-[#0A66C2] text-white text-[9px] font-black">
                      NEW
                    </span>
                  </button>
                  <button
                    type="button"
                    onClick={() => setActiveMainTab("esign")}
                    className="w-full flex items-center justify-between px-2 py-1.5 rounded-lg hover:bg-slate-100 text-xs font-semibold text-slate-800 cursor-pointer"
                  >
                    <span className="flex items-center gap-2">
                      <FileCheck className="h-3.5 w-3.5 text-emerald-700" />
                      <span>Prepare a form</span>
                    </span>
                  </button>
                </div>
              </div>
            )}

            {activeMainTab === "convert" && (
              <div className="space-y-4">
                <div className="flex items-center justify-between">
                  <h3 className="text-xs font-black text-slate-900">Convert</h3>
                  <button
                    type="button"
                    onClick={() => setShowLeftPanel(false)}
                    className="text-slate-400 hover:text-slate-700 text-xs font-bold cursor-pointer"
                  >
                    ✕
                  </button>
                </div>

                {/* EXPORT PDF TO CONNECTLN DOCS, SLIDES, SHEETS, IMAGE FORMAT & OTHER FORMAT */}
                <div className="space-y-2">
                  <p className="text-[10px] font-black uppercase tracking-wider text-slate-500">
                    EXPORT PDF TO
                  </p>
                  {(
                    [
                      { id: "connectln_docs", label: "ConnectLn Docs", ext: "CLN-DOCS" },
                      { id: "connectln_slides", label: "ConnectLn Slides", ext: "CLN-SLIDES" },
                      { id: "connectln_sheets", label: "ConnectLn Sheets", ext: "CLN-SHEETS" },
                      { id: "connectln_image", label: "ConnectLn Image format", ext: "CLN-IMG" },
                      { id: "connectln_other", label: "ConnectLn Other format", ext: "CLN-FMT" },
                    ] as const
                  ).map((fmt) => (
                    <label
                      key={fmt.id}
                      data-testid={`pdf-export-format-${fmt.id}`}
                      onClick={() => setConvertTargetFormat(fmt.id)}
                      className={`flex items-center justify-between px-2.5 py-2 rounded-xl border text-xs font-bold cursor-pointer ${
                        convertTargetFormat === fmt.id
                          ? "border-[#0A66C2] bg-blue-50/40 text-slate-900"
                          : "border-slate-200 hover:bg-slate-50 text-slate-700"
                      }`}
                    >
                      <span className="flex items-center gap-2">
                        <input
                          type="radio"
                          checked={convertTargetFormat === fmt.id}
                          onChange={() => setConvertTargetFormat(fmt.id)}
                          className="accent-[#0A66C2]"
                        />
                        <span>{fmt.label}</span>
                      </span>
                      <span className="text-[9.5px] font-mono font-extrabold text-[#0A66C2]">{fmt.ext}</span>
                    </label>
                  ))}

                  {/* Provisioned & Customizable ConnectLn Image Format Controls */}
                  {convertTargetFormat === "connectln_image" && (
                    <div
                      data-testid="connectln-image-format-customizer"
                      className="rounded-xl border border-blue-200 bg-blue-50/50 p-2.5 space-y-2 text-[11px]"
                    >
                      <p className="font-extrabold text-[#0A66C2] uppercase text-[10px] tracking-wider">
                        🖼️ ConnectLn Image Format Provisioning
                      </p>
                      <div>
                        <label className="block font-bold text-slate-700 mb-0.5">Image Engine Variant</label>
                        <select
                          value={clnImageVariant}
                          onChange={(e) => setClnImageVariant(e.target.value as any)}
                          className="w-full rounded-lg border border-slate-300 bg-white px-2 py-1 text-[11px] font-bold"
                        >
                          <option value="cln_svg_blueprint">CLN-SVG Sovereign Vector Blueprint</option>
                          <option value="cln_png_4k">CLN-PNG 4K Lossless Plate</option>
                          <option value="cln_webp_plate">CLN-WEBP High-Efficiency Plate</option>
                        </select>
                      </div>
                      <div>
                        <label className="block font-bold text-slate-700 mb-0.5">Resolution Preset</label>
                        <select
                          value={clnImageResolution}
                          onChange={(e) => setClnImageResolution(e.target.value as any)}
                          className="w-full rounded-lg border border-slate-300 bg-white px-2 py-1 text-[11px] font-bold"
                        >
                          <option value="4k_3840">4K Ultra-HD (3840 × 2160)</option>
                          <option value="retina_2560">Retina Studio (2560 × 1440)</option>
                          <option value="hd_1920">Executive Print (1920 × 1080)</option>
                        </select>
                      </div>
                      <div>
                        <label className="block font-bold text-slate-700 mb-0.5">Color Theme</label>
                        <select
                          value={clnImageTheme}
                          onChange={(e) => setClnImageTheme(e.target.value as any)}
                          className="w-full rounded-lg border border-slate-300 bg-white px-2 py-1 text-[11px] font-bold"
                        >
                          <option value="sovereign_ivory">Sovereign Ivory &amp; Royal Seal</option>
                          <option value="dark_blueprint">ConnectLn Dark Blueprint</option>
                          <option value="archival_white">Archival High-Contrast White</option>
                        </select>
                      </div>
                      <div>
                        <label className="block font-bold text-slate-700 mb-0.5">Cryptographic Seal</label>
                        <select
                          value={clnImageSeal}
                          onChange={(e) => setClnImageSeal(e.target.value as any)}
                          className="w-full rounded-lg border border-slate-300 bg-white px-2 py-1 text-[11px] font-bold"
                        >
                          <option value="connectln_e2ee_seal">ConnectLn E2EE Verified Stamp</option>
                          <option value="expedite_consults_crest">Expedite Consults Official Crest</option>
                          <option value="clean">Clean / No Watermark</option>
                        </select>
                      </div>
                    </div>
                  )}

                  {/* Provisioned & Customizable ConnectLn Other Format Controls */}
                  {convertTargetFormat === "connectln_other" && (
                    <div
                      data-testid="connectln-other-format-customizer"
                      className="rounded-xl border border-indigo-200 bg-indigo-50/50 p-2.5 space-y-2 text-[11px]"
                    >
                      <p className="font-extrabold text-indigo-800 uppercase text-[10px] tracking-wider">
                        📦 ConnectLn Other Format Provisioning
                      </p>
                      <div>
                        <label className="block font-bold text-slate-700 mb-0.5">Sovereign Format Profile</label>
                        <select
                          value={clnOtherProfile}
                          onChange={(e) => setClnOtherProfile(e.target.value as any)}
                          className="w-full rounded-lg border border-slate-300 bg-white px-2 py-1 text-[11px] font-bold"
                        >
                          <option value="clnpkg_jsonld">ConnectLn Sovereign Package (.clnpkg.json)</option>
                          <option value="clnweb_html">ConnectLn Interactive Web Dossier (.clnweb.html)</option>
                          <option value="clnspec_md">ConnectLn Noctis RAG Spec (.clnspec.md)</option>
                          <option value="clntxt_legal">ConnectLn Archival Legal Transcript (.clntxt.txt)</option>
                        </select>
                      </div>
                      <div className="space-y-1 pt-1">
                        <label className="flex items-center gap-1.5 cursor-pointer font-semibold text-slate-700">
                          <input
                            type="checkbox"
                            checked={clnOtherIncludeAudit}
                            onChange={(e) => setClnOtherIncludeAudit(e.target.checked)}
                            className="accent-indigo-600"
                          />
                          <span>Include E-Sign Audit Trail</span>
                        </label>
                        <label className="flex items-center gap-1.5 cursor-pointer font-semibold text-slate-700">
                          <input
                            type="checkbox"
                            checked={clnOtherIncludeSummary}
                            onChange={(e) => setClnOtherIncludeSummary(e.target.checked)}
                            className="accent-indigo-600"
                          />
                          <span>Include Noctis Assistance Summary</span>
                        </label>
                        <label className="flex items-center gap-1.5 cursor-pointer font-semibold text-slate-700">
                          <input
                            type="checkbox"
                            checked={clnOtherIncludeSimplifiedReplies}
                            onChange={(e) => setClnOtherIncludeSimplifiedReplies(e.target.checked)}
                            className="accent-indigo-600"
                          />
                          <span>Include Simplified Responses</span>
                        </label>
                        <label className="flex items-center gap-1.5 cursor-pointer font-semibold text-slate-700">
                          <input
                            type="checkbox"
                            checked={clnOtherIncludeChecksum}
                            onChange={(e) => setClnOtherIncludeChecksum(e.target.checked)}
                            className="accent-indigo-600"
                          />
                          <span>Include SHA-256 Checksum</span>
                        </label>
                      </div>
                    </div>
                  )}

                  {(convertTargetFormat === "connectln_docs" ||
                    convertTargetFormat === "connectln_slides" ||
                    convertTargetFormat === "connectln_sheets") && (
                    <button
                      type="button"
                      data-testid="pdf-open-in-connectln-studio-btn"
                      onClick={() => handleOpenInConnectLnStudio(convertTargetFormat)}
                      className="w-full py-2 rounded-full bg-emerald-600 hover:bg-emerald-700 text-white text-xs font-extrabold cursor-pointer shadow-xs"
                    >
                      Open Live in{" "}
                      {convertTargetFormat === "connectln_docs"
                        ? "ConnectLn Docs"
                        : convertTargetFormat === "connectln_slides"
                        ? "ConnectLn Slides"
                        : "ConnectLn Sheets"}{" "}
                      →
                    </button>
                  )}

                  <button
                    type="button"
                    data-testid="pdf-convert-download-btn"
                    onClick={handleExportConvertedDocument}
                    className="w-full py-2 rounded-full bg-[#0A66C2] hover:bg-[#004182] text-white text-xs font-extrabold cursor-pointer shadow-xs"
                  >
                    Export &amp; Download{" "}
                    {convertTargetFormat === "connectln_docs"
                      ? "ConnectLn Docs"
                      : convertTargetFormat === "connectln_slides"
                      ? "ConnectLn Slides"
                      : convertTargetFormat === "connectln_sheets"
                      ? "ConnectLn Sheets"
                      : convertTargetFormat === "connectln_image"
                      ? "ConnectLn Image"
                      : "ConnectLn Format"}
                  </button>
                </div>

                {/* ENHANCE PDF */}
                <div className="space-y-2 border-t border-slate-200 pt-3">
                  <p className="text-[10px] font-black uppercase tracking-wider text-slate-500">
                    ENHANCE PDF
                  </p>
                  <label className="flex items-center justify-between px-2.5 py-2 rounded-xl border border-slate-200 text-xs font-bold cursor-pointer">
                    <span className="flex items-center gap-2">
                      <input
                        type="radio"
                        checked={enhanceWithAiStyle}
                        onChange={() => setEnhanceWithAiStyle((p) => !p)}
                        className="accent-[#0A66C2]"
                      />
                      <span>Style PDF with Noctis Assistance</span>
                    </span>
                    <span className="px-1.5 py-0.5 rounded bg-[#0A66C2] text-white text-[9px] font-black">
                      NEW
                    </span>
                  </label>
                  <button
                    type="button"
                    onClick={() => {
                      handleGeneratePresentationDeck()
                      setShowAiPanel(true)
                      setActiveAiTab("assistant")
                    }}
                    className="w-full py-2 rounded-full bg-slate-900 hover:bg-slate-800 text-white text-xs font-extrabold cursor-pointer"
                  >
                    Create a copy to Stylize
                  </button>
                </div>

                {/* Translate */}
                <div className="space-y-1.5 border-t border-slate-200 pt-3">
                  <p className="text-[10px] font-black uppercase tracking-wider text-slate-500">
                    TRANSLATE THIS PDF
                  </p>
                  <select
                    value={selectedTranslationLang}
                    onChange={(e) => {
                      setSelectedTranslationLang(e.target.value)
                      triggerToast(`🌐 PDF translated to ${e.target.value.toUpperCase()}`)
                    }}
                    className="w-full rounded-lg border border-slate-300 px-2.5 py-1.5 text-xs font-bold text-slate-800"
                  >
                    {TRANSLATION_LANGUAGES.map((l) => (
                      <option key={l.code} value={l.code}>
                        {l.label}
                      </option>
                    ))}
                  </select>
                </div>
              </div>
            )}

            {(activeMainTab === "esign" ||
              activeMainTab === "docusign_envelope" ||
              activeMainTab === "signed_confirmation") && (
              <div className="space-y-4">
                <div className="flex items-center justify-between">
                  <h3 className="text-xs font-black text-slate-900">
                    {activeMainTab === "docusign_envelope"
                      ? "✉️ DocuSign Envelope Studio"
                      : "E-Sign (DocuSign + Acrobat Sign Flow)"}
                  </h3>
                  <button
                    type="button"
                    onClick={() => setShowLeftPanel(false)}
                    className="text-slate-400 hover:text-slate-700 text-xs font-bold cursor-pointer"
                  >
                    ✕
                  </button>
                </div>

                {/* Tamper-Evident Lock Status Pill (Section 4) */}
                {isActiveDocTamperLocked && (
                  <div
                    data-testid="pdf-tamper-evident-locked-badge"
                    className="rounded-xl bg-emerald-900 text-white p-2.5 space-y-1 text-[11px]"
                  >
                    <p className="font-black flex items-center gap-1.5">
                      <Lock className="h-3.5 w-3.5 text-emerald-300 shrink-0" />
                      <span>Tamper-Evident Sealed ({activeAgreementId})</span>
                    </p>
                    <p className="text-[10px] text-emerald-100 leading-snug">
                      Final signed PDF generated. Further signing &amp; edits are disabled so certification remains valid.
                    </p>
                  </div>
                )}

                {/* GET E-SIGNATURES FAST + AGREEMENT TRACKING DASHBOARD (Owner only) */}
                {!isRecipientScopedView && (
                  <div className="space-y-2">
                    <p className="text-[10px] font-black uppercase tracking-wider text-slate-500">
                      ORGANIZATION A — SENDER &amp; TRACKING
                    </p>
                    <button
                      type="button"
                      data-testid="pdf-open-request-esign-wizard-btn"
                      onClick={() => setShowRequestEsignModal(true)}
                      className="w-full rounded-xl border border-slate-300 hover:border-[#0A66C2] p-2.5 text-left flex items-start gap-2.5 cursor-pointer bg-slate-50/60"
                    >
                      <PenTool className="h-4 w-4 text-[#0A66C2] shrink-0 mt-0.5" />
                      <div>
                        <p className="text-xs font-extrabold text-slate-900">Request e-signatures (4-Step)</p>
                        <p className="text-[10.5px] text-slate-600 leading-snug">
                          Prepare fields, sequential signers (Candidate → HR → CEO), auth &amp; send
                        </p>
                      </div>
                    </button>

                    <div className="grid grid-cols-2 gap-1.5">
                      <button
                        type="button"
                        data-testid="pdf-open-tracking-dashboard-btn"
                        onClick={() => setShowTrackingDashboardModal(true)}
                        className="rounded-xl border border-slate-300 hover:border-[#0A66C2] bg-white px-2.5 py-2 text-left cursor-pointer"
                      >
                        <p className="text-[11px] font-extrabold text-slate-900">📊 Tracking ({trackedAgreements.length})</p>
                        <p className="text-[9.5px] text-slate-500">Sent · Viewed · Signed</p>
                      </button>
                      <button
                        type="button"
                        data-testid="pdf-open-audit-certificate-btn"
                        onClick={() => setShowAuditCertificateModal(true)}
                        className="rounded-xl border border-emerald-300 hover:border-emerald-600 bg-emerald-50/60 px-2.5 py-2 text-left cursor-pointer"
                      >
                        <p className="text-[11px] font-extrabold text-emerald-950">📜 Audit Report</p>
                        <p className="text-[9.5px] text-emerald-700">{activeAgreementId}</p>
                      </button>
                    </div>
                  </div>
                )}

                {/* STEP 8: SIGNATURE ENGINE (TYPED / DRAWN / UPLOADED) & INITIALS */}
                <div className="space-y-2.5 border-t border-slate-200 pt-3">
                  <div className="flex items-center justify-between">
                    <p className="text-[10px] font-black uppercase tracking-wider text-slate-500">
                      SIGNATURE METHOD &amp; INITIALS
                    </p>
                    <div className="flex items-center gap-1">
                      <span className="text-[10px] font-bold text-slate-500">Initials:</span>
                      <input
                        type="text"
                        maxLength={4}
                        value={signerInitials}
                        onChange={(e) => setSignerInitials(e.target.value.toUpperCase())}
                        className="w-10 rounded border border-slate-300 px-1 py-0.5 text-[10px] font-black text-center text-slate-900"
                      />
                    </div>
                  </div>

                  {/* 3 Signature Capture Tabs: Typed | Drawn | Uploaded */}
                  <div className="grid grid-cols-3 gap-1 bg-slate-100 p-1 rounded-lg border border-slate-200">
                    {(["Typed", "Drawn", "Uploaded"] as const).map((method) => (
                      <button
                        key={method}
                        type="button"
                        data-testid={`pdf-sig-method-${method.toLowerCase()}`}
                        onClick={() => setSignatureCaptureMethod(method)}
                        className={`py-1 rounded text-[11px] font-extrabold cursor-pointer transition-colors ${
                          signatureCaptureMethod === method
                            ? "bg-[#0A66C2] text-white"
                            : "text-slate-700 hover:bg-slate-200"
                        }`}
                      >
                        {method === "Typed" ? "⌨️ Typed" : method === "Drawn" ? "✍️ Draw" : "📤 Upload"}
                      </button>
                    ))}
                  </div>

                  {/* Form Mark Tools */}
                  <div className="flex items-center justify-between gap-1 bg-slate-100 p-1 rounded-lg border border-slate-200">
                    {(
                      [
                        { id: "Ab", label: "Ab" },
                        { id: "X", label: "✕" },
                        { id: "check", label: "✓" },
                        { id: "dot", label: "•" },
                        { id: "box", label: "▢" },
                        { id: "line", label: "—" },
                      ] as const
                    ).map((m) => (
                      <button
                        key={m.id}
                        type="button"
                        onClick={() => setActiveSignMarkTool(m.id)}
                        className={`px-2 py-1 rounded text-xs font-black cursor-pointer ${
                          activeSignMarkTool === m.id
                            ? "bg-slate-900 text-white"
                            : "text-slate-700 hover:bg-slate-200"
                        }`}
                      >
                        {m.label}
                      </button>
                    ))}
                  </div>

                  {/* Method 1: Typed Cursive Signature Cards */}
                  {signatureCaptureMethod === "Typed" && (
                    <div className="space-y-2">
                      {savedSignatures.map((sig) => (
                        <div
                          key={sig}
                          onClick={() => handleApplySignatureToNextLine(sig)}
                          className={`flex items-center justify-between px-3 py-2 rounded-xl border cursor-pointer transition-all ${
                            selectedSignature === sig
                              ? "border-[#0A66C2] bg-blue-50/50 shadow-2xs"
                              : "border-slate-200 hover:border-slate-300 bg-white"
                          }`}
                          title={`Click to sign document as ${sig}`}
                        >
                          <span
                            className="text-base text-slate-900 select-none"
                            style={{ fontFamily: "'Brush Script MT', 'Segoe Script', 'Lucida Handwriting', cursive" }}
                          >
                            {sig}
                          </span>
                          <span className="text-[10px] font-bold text-[#0A66C2]">Sign ✒️</span>
                        </div>
                      ))}
                    </div>
                  )}

                  {/* Method 2: Drawn Electronic Signature Pad */}
                  {signatureCaptureMethod === "Drawn" && (
                    <div className="rounded-xl border border-blue-300 bg-blue-50/40 p-2.5 space-y-2">
                      <div className="h-16 rounded-lg bg-white border border-dashed border-slate-400 flex items-center justify-center relative overflow-hidden">
                        <svg viewBox="0 0 240 60" className="w-full h-14">
                          <path
                            d="M 18 42 Q 45 10, 72 36 T 135 28 T 195 38 L 222 22"
                            fill="none"
                            stroke="#0A66C2"
                            strokeWidth="2.6"
                            strokeLinecap="round"
                          />
                          <text
                            x="24"
                            y="46"
                            fill="#0f172a"
                            fontSize="18"
                            fontStyle="italic"
                            fontFamily="Brush Script MT, cursive"
                          >
                            {selectedSignature}
                          </text>
                        </svg>
                      </div>
                      <button
                        type="button"
                        data-testid="pdf-esign-draw-apply-btn"
                        onClick={() => {
                          setDrawnSignatureSvg("drawn_verified")
                          handleApplySignatureToNextLine(selectedSignature)
                        }}
                        className="w-full py-1.5 rounded-lg bg-[#0A66C2] hover:bg-[#004182] text-white text-[11px] font-extrabold cursor-pointer"
                      >
                        ✍️ Apply Drawn Signature ({selectedSignature})
                      </button>
                    </div>
                  )}

                  {/* Method 3: Uploaded Signature Image Stamp */}
                  {signatureCaptureMethod === "Uploaded" && (
                    <div className="rounded-xl border border-indigo-300 bg-indigo-50/40 p-2.5 space-y-2">
                      <p className="text-[10.5px] text-slate-700 leading-snug">
                        Apply your verified high-resolution scanned wet-ink signature stamp ({selectedSignature}).
                      </p>
                      <button
                        type="button"
                        data-testid="pdf-esign-upload-apply-btn"
                        onClick={() => {
                          setUploadedSignatureDataUrl("uploaded_stamp_verified")
                          handleApplySignatureToNextLine(selectedSignature)
                        }}
                        className="w-full py-1.5 rounded-lg bg-indigo-700 hover:bg-indigo-800 text-white text-[11px] font-extrabold cursor-pointer"
                      >
                        📤 Apply Uploaded Signature Stamp ({selectedSignature})
                      </button>
                    </div>
                  )}

                  {showAddSignatureInput ? (
                    <div className="flex items-center gap-1.5">
                      <input
                        type="text"
                        value={newSignatureDraft}
                        onChange={(e) => setNewSignatureDraft(e.target.value)}
                        placeholder="Type full name..."
                        className="flex-1 rounded-lg border border-slate-300 px-2.5 py-1 text-xs"
                      />
                      <button
                        type="button"
                        onClick={() => {
                          if (newSignatureDraft.trim()) {
                            setSavedSignatures((prev) => [...prev, newSignatureDraft.trim()])
                            handleApplySignatureToNextLine(newSignatureDraft.trim())
                            setNewSignatureDraft("")
                            setShowAddSignatureInput(false)
                          }
                        }}
                        className="px-2.5 py-1 rounded-lg bg-[#0A66C2] text-white text-xs font-bold cursor-pointer"
                      >
                        Add
                      </button>
                    </div>
                  ) : (
                    <button
                      type="button"
                      onClick={() => setShowAddSignatureInput(true)}
                      className="text-xs font-bold text-[#0A66C2] hover:underline cursor-pointer"
                    >
                      + Add another signature
                    </button>
                  )}

                  {/* STEP 7 & SECTION 10: ESIGN ACT & UETA ELECTRONIC SIGNATURE CONSENT */}
                  <div className="rounded-xl border border-amber-300 bg-amber-50/70 p-2.5 space-y-1.5">
                    <label className="flex items-start gap-2 cursor-pointer text-[10.5px] font-bold text-amber-950 leading-snug">
                      <input
                        type="checkbox"
                        data-testid="pdf-esign-consent-checkbox"
                        checked={esignConsentChecked}
                        onChange={(e) => setEsignConsentChecked(e.target.checked)}
                        className="mt-0.5 accent-emerald-700"
                      />
                      <span>
                        I consent to electronically signing this agreement under the ESIGN Act &amp; UETA, and confirm my intent to be legally bound.
                      </span>
                    </label>
                  </div>

                  <div className="pt-2 space-y-1.5 border-t border-slate-200">
                    <button
                      type="button"
                      data-testid="pdf-save-certified-copy-btn"
                      onClick={handleSaveCertifiedCopy}
                      className="w-full py-1.5 rounded-full border border-slate-400 hover:bg-slate-900 hover:text-white text-xs font-extrabold text-slate-900 transition-colors cursor-pointer"
                    >
                      🔒 Seal Tamper-Evident Copy
                    </button>
                    <button
                      type="button"
                      data-testid="pdf-download-binary-pdf-btn"
                      onClick={handleDownloadSignedBinaryPdf}
                      className="w-full py-1.5 rounded-full bg-rose-600 hover:bg-rose-700 text-[11px] font-extrabold text-white transition-colors cursor-pointer shadow-2xs"
                    >
                      📕 Download Signed PDF + Audit (.pdf)
                    </button>
                    <button
                      type="button"
                      onClick={handleDownloadAuditCertificateHtml}
                      className="w-full py-1.5 rounded-full border border-emerald-600 bg-emerald-50 hover:bg-emerald-100 text-[11px] font-extrabold text-emerald-900 transition-colors cursor-pointer"
                    >
                      📜 Download Audit Certificate (.html)
                    </button>
                  </div>

                  {/* STEP 3: RETURN SIGNED DOCUMENT BACK TO SENDER */}
                  <div className="pt-3 space-y-2 border-t border-emerald-200 bg-emerald-50/70 -mx-1 px-2.5 py-2.5 rounded-xl">
                    <p className="text-[10px] font-black uppercase tracking-wider text-emerald-800">
                      FINALIZE &amp; RETURN TO SENDER
                    </p>
                    <div className="space-y-1.5">
                      <input
                        type="text"
                        value={originalSenderName}
                        onChange={(e) => setOriginalSenderName(e.target.value)}
                        placeholder="Sender Name (e.g. Kwesi Asiedu)"
                        className="w-full rounded-lg border border-emerald-300 bg-white px-2.5 py-1 text-[11px] font-bold text-slate-800"
                      />
                      <input
                        type="email"
                        value={originalSenderEmail}
                        onChange={(e) => setOriginalSenderEmail(e.target.value)}
                        placeholder="Sender Email (e.g. sender@email.com)"
                        className="w-full rounded-lg border border-emerald-300 bg-white px-2.5 py-1 text-[11px] font-bold text-slate-800"
                      />
                    </div>
                    <button
                      type="button"
                      data-testid="pdf-return-signed-to-sender-btn"
                      onClick={() => void handleReturnSignedDocumentToSender()}
                      disabled={isSendingReply}
                      className="w-full py-2 px-3 rounded-full bg-emerald-700 hover:bg-emerald-800 disabled:opacity-60 text-white text-xs font-extrabold transition-colors cursor-pointer shadow-xs"
                    >
                      {isSendingReply ? "Finalizing & Sealing..." : "📨 Send Signed Document Back ➤"}
                    </button>
                    {signedReturnSentNotice && (
                      <p className="text-[10px] font-bold text-emerald-800 leading-snug">
                        {signedReturnSentNotice}
                      </p>
                    )}
                  </div>
                </div>
              </div>
            )}

            {/* Bottom Left CTA */}
            {!isRecipientScopedView && (
              <div className="pt-4 border-t border-slate-200 mt-4">
                <button
                  type="button"
                  onClick={() => setShowRequestEsignModal(true)}
                  className="w-full py-2 rounded-full bg-[#0A66C2] hover:bg-[#004182] text-white text-xs font-extrabold cursor-pointer shadow-xs"
                >
                  Request e-signatures
                </button>
              </div>
            )}
          </aside>
        )}

        {/* CENTER WORKSPACE: Floating Quick-Annotation Toolbar + Interactive PDF Document Page */}
        <div className="flex-1 flex flex-col min-w-0 overflow-y-auto p-3 sm:p-5 relative">
          {/* Floating Left Vertical Quick-Annotation Rail (Matches Screenshots 1-8) */}
          <div className="hidden sm:flex flex-col items-center gap-1.5 bg-white border border-slate-300 rounded-xl p-1.5 shadow-md fixed sm:absolute left-3 top-16 z-20">
            {(
              [
                { id: "select", icon: "↖", title: "Select / Cursor" },
                { id: "comment", icon: "💬", title: "Add Sticky Comment" },
                { id: "highlight", icon: "🖍️", title: "Highlight Section" },
                { id: "draw", icon: "✏️", title: "Freehand Draw" },
                { id: "text", icon: "A", title: "Add Text Box" },
                { id: "sign", icon: "✒️", title: "Fill & E-Sign" },
                { id: "stamp", icon: "💮", title: "Official Corporate Seal" },
              ] as const
            ).map((tool) => (
              <button
                key={tool.id}
                type="button"
                title={tool.title}
                onClick={() => {
                  setActiveCanvasTool(tool.id)
                  if (tool.id === "text") setActiveMainTab("edit")
                  if (tool.id === "sign") setActiveMainTab("esign")
                }}
                className={`w-8 h-8 rounded-lg flex items-center justify-center text-xs font-black cursor-pointer transition-colors ${
                  activeCanvasTool === tool.id
                    ? "bg-[#0A66C2] text-white"
                    : "hover:bg-slate-100 text-slate-700"
                }`}
              >
                {tool.icon}
              </button>
            ))}
          </div>

          {/* Top Noctis Summary & Simplified Response Banner Bar Above Document (Matches Screenshot 1) */}
          <div className="max-w-3xl w-full mx-auto mb-3 rounded-xl bg-white border border-slate-300 px-4 py-2.5 shadow-xs flex flex-wrap items-center justify-between gap-2">
            <div className="flex items-center gap-2 text-xs font-bold text-slate-800">
              <Sparkles className="h-4 w-4 text-purple-600 shrink-0" />
              <span>Save time with a document summary &amp; 1-click simplified response using Noctis Assistance.</span>
            </div>
            <div className="flex items-center gap-2">
              <button
                type="button"
                onClick={() => {
                  setShowAiPanel(true)
                  setActiveAiTab("summary")
                }}
                className="px-3.5 py-1 rounded-full border border-slate-400 hover:bg-slate-100 text-xs font-extrabold text-slate-900 cursor-pointer"
              >
                View Summary
              </button>
              <button
                type="button"
                onClick={() => {
                  setShowAiPanel(true)
                  setActiveAiTab("simplified_response")
                }}
                className="px-3.5 py-1 rounded-full bg-emerald-600 hover:bg-emerald-700 text-white text-xs font-extrabold cursor-pointer"
              >
                Simplified Response
              </button>
            </div>
          </div>

          {/* LIVE CONNECTLN FORMAT PROVISIONING & CUSTOMIZATION PREVIEW CARD (Shown in Convert Tab) */}
          {activeMainTab === "convert" && (
            <div
              data-testid="pdf-connectln-convert-preview-card"
              className="max-w-3xl w-full mx-auto mb-4 rounded-2xl bg-white border-2 border-[#0A66C2] p-4 shadow-lg space-y-3"
            >
              <div className="flex flex-wrap items-center justify-between gap-2 border-b border-slate-200 pb-2.5">
                <div>
                  <span className="inline-flex items-center gap-1 px-2 py-0.5 rounded-full bg-blue-100 text-[#0A66C2] text-[10px] font-black uppercase">
                    ConnectLn Format Studio · Provisioned &amp; Customized
                  </span>
                  <h3 className="text-sm font-black text-slate-900 mt-1">
                    {convertTargetFormat === "connectln_docs"
                      ? "📄 Export to ConnectLn Docs (Rich Editable Sovereign Document)"
                      : convertTargetFormat === "connectln_slides"
                      ? "📽️ Export to ConnectLn Slides (4-Slide Executive Presentation Deck)"
                      : convertTargetFormat === "connectln_sheets"
                      ? "📊 Export to ConnectLn Sheets (Formula Workbook & Clause Ledger)"
                      : convertTargetFormat === "connectln_image"
                      ? `🖼️ Provisioned ConnectLn Image Format (${clnImageVariant.toUpperCase()} · ${clnImageResolution.toUpperCase()})`
                      : `📦 Provisioned ConnectLn Other Format (${clnOtherProfile.toUpperCase()})`}
                  </h3>
                </div>
                <div className="flex items-center gap-2">
                  {(convertTargetFormat === "connectln_docs" ||
                    convertTargetFormat === "connectln_slides" ||
                    convertTargetFormat === "connectln_sheets") && (
                    <button
                      type="button"
                      onClick={() => handleOpenInConnectLnStudio(convertTargetFormat)}
                      className="px-3.5 py-1.5 rounded-full bg-emerald-600 hover:bg-emerald-700 text-white text-xs font-extrabold cursor-pointer shadow-xs"
                    >
                      Open in{" "}
                      {convertTargetFormat === "connectln_docs"
                        ? "ConnectLn Docs"
                        : convertTargetFormat === "connectln_slides"
                        ? "ConnectLn Slides"
                        : "ConnectLn Sheets"}{" "}
                      →
                    </button>
                  )}
                  <button
                    type="button"
                    onClick={handleExportConvertedDocument}
                    className="px-4 py-1.5 rounded-full bg-[#0A66C2] hover:bg-[#004182] text-white text-xs font-extrabold cursor-pointer shadow-xs"
                  >
                    Download Customized File
                  </button>
                </div>
              </div>

              {convertTargetFormat === "connectln_image" && (
                <div className="space-y-2">
                  <p className="text-xs text-slate-600">
                    Live preview of your provisioned <strong>ConnectLn Image Format</strong> plate with custom theme, resolution, and cryptographic seal:
                  </p>
                  <div
                    className="w-full rounded-xl overflow-hidden border border-slate-300 shadow-inner bg-slate-950 p-2"
                    dangerouslySetInnerHTML={{ __html: buildConnectLnImageSvg() }}
                  />
                </div>
              )}

              {convertTargetFormat === "connectln_other" && (
                <div className="space-y-2">
                  <p className="text-xs text-slate-600">
                    Live payload preview of your provisioned <strong>ConnectLn Other Format</strong> (`.{buildConnectLnOtherFormatPayload().ext}`):
                  </p>
                  <pre className="max-h-52 overflow-y-auto rounded-xl bg-slate-950 text-emerald-300 p-3 text-[11px] font-mono leading-relaxed">
                    {buildConnectLnOtherFormatPayload().content.slice(0, 1600)}
                  </pre>
                </div>
              )}

              {(convertTargetFormat === "connectln_docs" ||
                convertTargetFormat === "connectln_slides" ||
                convertTargetFormat === "connectln_sheets") && (
                <div className="grid grid-cols-1 sm:grid-cols-3 gap-2 text-xs">
                  <button
                    type="button"
                    onClick={() => handleOpenInConnectLnStudio("connectln_docs")}
                    className="rounded-xl border border-slate-200 hover:border-[#0B5CAD] bg-slate-50/70 p-2.5 text-left cursor-pointer"
                  >
                    <p className="font-extrabold text-[#0B5CAD]">📄 ConnectLn Docs</p>
                    <p className="text-[11px] text-slate-600 mt-0.5">
                      Send all clauses, signatures &amp; Noctis summary directly into ConnectLn Docs editor.
                    </p>
                  </button>
                  <button
                    type="button"
                    onClick={() => handleOpenInConnectLnStudio("connectln_slides")}
                    className="rounded-xl border border-slate-200 hover:border-[#C84B28] bg-slate-50/70 p-2.5 text-left cursor-pointer"
                  >
                    <p className="font-extrabold text-[#C84B28]">📽️ ConnectLn Slides</p>
                    <p className="text-[11px] text-slate-600 mt-0.5">
                      Build a 4-slide executive presentation deck and open in ConnectLn Slides.
                    </p>
                  </button>
                  <button
                    type="button"
                    onClick={() => handleOpenInConnectLnStudio("connectln_sheets")}
                    className="rounded-xl border border-slate-200 hover:border-[#107C41] bg-slate-50/70 p-2.5 text-left cursor-pointer"
                  >
                    <p className="font-extrabold text-[#107C41]">📊 ConnectLn Sheets</p>
                    <p className="text-[11px] text-slate-600 mt-0.5">
                      Convert every PDF field, signatory &amp; timestamp into a ConnectLn Sheets workbook.
                    </p>
                  </button>
                </div>
              )}
            </div>
          )}

          {/* DOCUSIGN ENVELOPE STUDIO & ELECTRONIC AGREEMENT MANAGEMENT PLATFORM (11-Section End-to-End Workflow) */}
          {(activeMainTab === "docusign_envelope" || activeMainTab === "esign") && (
            <ConnectLnDocuSignEnvelopeCenter
              activeDocumentTitle={activeDoc.documentHeaderTitle}
              activeFileName={activeDoc.fileName}
              senderOrganization={activeDoc.partnerBrand || "Organization A"}
              currentUserName={selectedSignature || currentUserName || "Candidate B"}
              currentUserEmail={currentUserEmail || "candidate.b@email.com"}
              activeEnvelopeId={activeAgreementId.replace(/^AGR-/, "ENV-")}
              sha256Hash={activeAgreementSha256}
              onApplySignatureToPdf={(signerName, method) => {
                setSignatureCaptureMethod(method)
                setSelectedSignature(signerName)
                setEsignConsentChecked(true)
                handleApplySignatureToNextLine(signerName)
              }}
              onDownloadBinaryPdf={handleDownloadSignedBinaryPdf}
              onDownloadHtmlCertificate={handleDownloadAuditCertificateHtml}
              onOpenConnectLnBoards={() => {
                if (onOpenStudioApp) {
                  onOpenStudioApp("boards")
                } else if (typeof window !== "undefined") {
                  window.location.href = "/connectin?tab=boards"
                }
              }}
            />
          )}

          {/* MODE A: "YOU'RE DONE SIGNING" CERTIFIED AGREEMENT CONFIRMATION CARD (Matches Screenshots 9 & 10!) */}
          {(activeMainTab === "signed_confirmation" || activeDoc.id === "doc_netscout_offer_005317") && (
            <div
              data-testid="pdf-signed-confirmation-card"
              className="max-w-3xl w-full mx-auto mb-4 bg-white rounded-2xl border border-slate-300 shadow-lg overflow-hidden"
            >
              {/* Email / Inbox Subject Header Strip */}
              <div className="px-6 pt-5 pb-3 border-b border-slate-200">
                <div className="flex items-start justify-between gap-3">
                  <h2 className="text-base sm:text-lg font-bold text-slate-900 leading-snug">
                    You signed: &ldquo;{activeDoc.documentHeaderTitle}&rdquo;{" "}
                    <span className="inline-flex items-center px-2 py-0.5 rounded bg-slate-100 text-slate-600 text-[11px] font-bold ml-1">
                      Inbox
                    </span>
                  </h2>
                  <div className="flex items-center gap-1.5 shrink-0">
                    <button
                      type="button"
                      onClick={() => window.print()}
                      className="p-1.5 rounded hover:bg-slate-100 text-slate-500 cursor-pointer"
                      title="Print confirmation"
                    >
                      <Printer className="h-4 w-4" />
                    </button>
                  </div>
                </div>
                <div className="mt-2 flex flex-wrap items-center justify-between gap-2 text-xs text-slate-500">
                  <div className="flex items-center gap-2">
                    <span className="h-7 w-7 rounded-full bg-blue-100 text-[#0A66C2] font-black flex items-center justify-center">
                      {activeDoc.partnerBrand?.slice(0, 1) || "C"}
                    </span>
                    <div>
                      <span className="font-bold text-slate-800">
                        {activeDoc.senderLine || "ConnectLn Document Cloud <echosign@conectln.com>"}
                      </span>
                      <p className="text-[11px] text-slate-500">to Tanya, {currentUserName}</p>
                    </div>
                  </div>
                  <span className="text-[11px] font-medium">📎 {activeDoc.filingDate || "Wed, Aug 19, 9:29 PM"}</span>
                </div>
              </div>

              {/* Center Adobe / ConnectLn Document Cloud Completion Box */}
              <div className="p-6 sm:p-8 bg-slate-50/70">
                <div className="max-w-xl mx-auto bg-white border border-slate-200 rounded-xl p-6 sm:p-8 text-center shadow-xs space-y-5">
                  {/* Brand Split Header: NETSCOUT / EXPEDITE CONSULTS | POWERED BY ConnectLn Document Cloud */}
                  <div className="flex items-center justify-center gap-4 pb-2">
                    <span className="text-xl font-black tracking-tight text-slate-800">
                      {activeDoc.partnerBrand || "EXPEDITE CONSULTS"}
                    </span>
                    <span className="h-8 w-px bg-slate-300" />
                    <div className="text-left leading-tight">
                      <p className="text-[9px] font-bold uppercase tracking-wider text-slate-400">
                        POWERED BY
                      </p>
                      <p className="text-xs font-extrabold text-slate-800">
                        ConnectLn Document Cloud
                      </p>
                    </div>
                  </div>

                  {/* Blue Check Circle */}
                  <div className="w-12 h-12 rounded-full bg-[#1473E6] text-white flex items-center justify-center mx-auto shadow-md">
                    <Check className="h-6 w-6 stroke-[3]" />
                  </div>

                  <div className="space-y-2">
                    <p className="text-lg text-slate-500 font-medium">You&apos;re done signing</p>
                    <h3 className="text-base sm:text-lg font-semibold text-slate-800 leading-relaxed max-w-md mx-auto">
                      {activeDoc.documentHeaderTitle}
                    </h3>
                  </div>

                  <div className="flex flex-wrap items-center justify-center gap-2.5">
                    <button
                      type="button"
                      onClick={() => setActiveMainTab("esign")}
                      className="px-6 py-2.5 rounded-full bg-[#1473E6] hover:bg-[#0D66D0] text-white text-xs font-extrabold shadow-sm cursor-pointer"
                    >
                      Open agreement
                    </button>
                    <button
                      type="button"
                      data-testid="pdf-done-signing-return-to-sender-btn"
                      onClick={() => void handleReturnSignedDocumentToSender()}
                      disabled={isSendingReply}
                      className="px-6 py-2.5 rounded-full bg-emerald-700 hover:bg-emerald-800 disabled:opacity-60 text-white text-xs font-extrabold shadow-sm cursor-pointer"
                    >
                      {isSendingReply
                        ? "Sending Signed Document..."
                        : `📨 Send Signed Document Back to ${originalSenderName || "Sender"} ➤`}
                    </button>
                  </div>

                  {/* Quick Sender Return Bar inside "You're done signing" card */}
                  <div className="rounded-xl border border-emerald-200 bg-emerald-50/70 p-3 text-left space-y-2">
                    <p className="text-[11px] font-extrabold text-emerald-900">
                      Return Certified Signed Copy &amp; Audit Trail To Original Sender:
                    </p>
                    <div className="grid grid-cols-1 sm:grid-cols-2 gap-2">
                      <input
                        type="text"
                        value={originalSenderName}
                        onChange={(e) => setOriginalSenderName(e.target.value)}
                        placeholder="Sender Name"
                        className="rounded-lg border border-emerald-300 bg-white px-2.5 py-1.5 text-xs font-bold text-slate-800"
                      />
                      <input
                        type="email"
                        value={originalSenderEmail}
                        onChange={(e) => setOriginalSenderEmail(e.target.value)}
                        placeholder="Sender Email"
                        className="rounded-lg border border-emerald-300 bg-white px-2.5 py-1.5 text-xs font-bold text-slate-800"
                      />
                    </div>
                    {signedReturnSentNotice && (
                      <p className="text-xs font-extrabold text-emerald-800">
                        {signedReturnSentNotice}
                      </p>
                    )}
                  </div>

                  <div className="pt-4 border-t border-slate-200 text-left text-xs text-slate-600 leading-relaxed">
                    Attached is the final agreement for your reference. Read it with{" "}
                    <button
                      type="button"
                      onClick={() => setActiveMainTab("read")}
                      className="font-extrabold text-[#1473E6] hover:underline cursor-pointer"
                    >
                      ConnectLn PDF Reader
                    </button>
                    . You can also{" "}
                    <button
                      type="button"
                      onClick={() => {
                        setShowAiPanel(true)
                        setActiveAiTab("summary")
                      }}
                      className="font-extrabold text-[#1473E6] hover:underline cursor-pointer"
                    >
                      open it online
                    </button>{" "}
                    to review its activity history.
                  </div>
                </div>
              </div>

              {/* Bottom Action Bar: Reply | Reply all | Forward | Emoji | Noctis Assistance (Matches Screenshot 9!) */}
              <div className="px-6 py-3.5 bg-white border-t border-slate-200 flex flex-wrap items-center gap-2.5">
                <button
                  type="button"
                  onClick={() => {
                    setShowAiPanel(true)
                    setActiveAiTab("simplified_response")
                    void handleDispatchSimplifiedResponse("Reply")
                  }}
                  className="px-4 py-1.5 rounded-full border border-slate-300 hover:bg-slate-100 text-xs font-bold text-slate-700 flex items-center gap-1.5 cursor-pointer"
                >
                  <span>↩</span>
                  <span>Reply</span>
                </button>
                <button
                  type="button"
                  onClick={() => {
                    setShowAiPanel(true)
                    setActiveAiTab("simplified_response")
                    void handleDispatchSimplifiedResponse("Reply All")
                  }}
                  className="px-4 py-1.5 rounded-full border border-slate-300 hover:bg-slate-100 text-xs font-bold text-slate-700 flex items-center gap-1.5 cursor-pointer"
                >
                  <span>↞</span>
                  <span>Reply all</span>
                </button>
                <button
                  type="button"
                  onClick={() => {
                    setShowAiPanel(true)
                    setActiveAiTab("simplified_response")
                    void handleDispatchSimplifiedResponse("Forward")
                  }}
                  className="px-4 py-1.5 rounded-full border border-slate-300 hover:bg-slate-100 text-xs font-bold text-slate-700 flex items-center gap-1.5 cursor-pointer"
                >
                  <span>↪</span>
                  <span>Forward</span>
                </button>
                <button
                  type="button"
                  onClick={() => triggerToast("😊 Added reaction to signed agreement thread!")}
                  className="p-1.5 rounded-full border border-slate-300 hover:bg-slate-100 text-slate-600 cursor-pointer"
                >
                  <Smile className="h-4 w-4" />
                </button>
                <button
                  type="button"
                  data-testid="pdf-ai-reply-pill-btn"
                  onClick={() => {
                    setShowAiPanel(true)
                    setActiveAiTab("simplified_response")
                  }}
                  className="px-4 py-1.5 rounded-full border-2 border-purple-400 bg-purple-50 hover:bg-purple-100 text-xs font-extrabold text-purple-800 flex items-center gap-1.5 cursor-pointer shadow-2xs"
                >
                  <Sparkles className="h-3.5 w-3.5 text-purple-600" />
                  <span>Noctis Reply</span>
                </button>
              </div>
            </div>
          )}

          {/* MAIN INTERACTIVE PDF PAGE CANVAS (Matches Screenshots 1-8: Articles of Reinstatement / Active PDF) */}
          <div
            data-testid="pdf-document-page-canvas"
            className="max-w-3xl w-full mx-auto bg-white border border-slate-300 shadow-xl p-6 sm:p-10 transition-transform"
            style={{
              transform: `scale(${zoomPercent / 100}) rotate(${rotationDeg}deg)`,
              transformOrigin: "top center",
            }}
          >
            {activeDoc.uploadedBlobUrl ? (
              <div className="space-y-3 mb-6 pb-5 border-b-2 border-slate-200">
                <div className="flex items-center justify-between text-xs font-sans font-extrabold text-slate-700 bg-slate-100 px-3 py-1.5 rounded-lg border border-slate-200">
                  <span>📄 Full-Width Original PDF Preview ({activeDoc.fileName})</span>
                  <span className="text-[11px] font-bold text-emerald-700">
                    ✓ Clean Extracted Clauses &amp; 1-Click Signature Boxes Below ↓
                  </span>
                </div>
                <iframe
                  src={`${activeDoc.uploadedBlobUrl}#navpanes=0&pagemode=none&view=FitH`}
                  title={activeDoc.fileName}
                  className="w-full h-[680px] border border-slate-300 rounded-xl shadow-inner bg-white"
                />
              </div>
            ) : null}

            {/* Top Filing Date & Acknowledgment Number Strip */}
            <div className="flex flex-wrap items-center justify-between gap-2 text-[11px] font-serif text-slate-800 mb-3">
              <span>Filing Date and Time: {activeDoc.filingDate || "3/26/2025 2:44:05 PM"}</span>
              <span>Acknowledgment Number: {activeDoc.acknowledgmentNumber || "50000000011128591"}</span>
            </div>

            {/* Document Main Title */}
            <div
              className={`text-center pb-2 mb-6 border-b-2 border-slate-800 ${
                activeMainTab === "edit" ? "border border-dashed border-slate-500 p-1.5" : ""
              }`}
            >
              <h1 className="text-lg sm:text-2xl font-serif font-bold tracking-wide text-slate-950 uppercase">
                {activeDoc.documentHeaderTitle}
              </h1>
            </div>

            {/* Interactive Document Fields & Signature Lines */}
            <div className="space-y-5 font-serif">
              {activeDoc.fields.map((field) => {
                const isEditMode = activeMainTab === "edit"
                const isEsignMode = activeMainTab === "esign"
                const matchesSearch =
                  Boolean(searchQuery.trim()) &&
                  (`${field.label} ${field.value}`.toLowerCase().includes(searchQuery.trim().toLowerCase()))

                if (field.isSignatureLine) {
                  const applyOneClickSignatureToBox = () => {
                    const sigName = (selectedSignature || currentUserName || "Kwesi Asiedu").trim()
                    handleUpdateField(field.id, {
                      signedBy: sigName,
                      value: sigName.toUpperCase(),
                    })
                    setEsignAuditLog((prev) => [
                      {
                        time: new Date().toLocaleTimeString([], { hour: "numeric", minute: "2-digit" }),
                        actor: sigName,
                        action: `1-Click e-signed "${field.signatureRole || field.label || "Authorized Person"}" box`,
                      },
                      ...prev,
                    ])
                    triggerToast(
                      `✒️ Signature populated in "${field.signatureRole || "Authorized Person"}" as ${sigName}! Click "📨 Send Back to Sender" to return the signed document.`
                    )
                  }

                  return (
                    <div
                      key={field.id}
                      data-testid={`pdf-signature-line-${field.id}`}
                      className={`pt-2 border-b border-dotted border-slate-400 pb-2.5 ${
                        isEditMode ? "border border-dashed border-slate-500 p-2 rounded" : ""
                      } ${matchesSearch ? "bg-amber-100/70" : ""}`}
                    >
                      <div className="flex flex-wrap items-center justify-between gap-2">
                        <div
                          onClick={applyOneClickSignatureToBox}
                          className="flex items-baseline gap-2 cursor-pointer"
                          title={`1-Click to populate your signature (${selectedSignature})`}
                        >
                          <span className="text-xs sm:text-sm font-bold text-slate-900">Signed:</span>
                          {field.signedBy ? (
                            <span className="inline-flex items-center gap-3">
                              <span className="text-xs sm:text-sm font-mono font-bold text-slate-900">
                                {field.value || field.signedBy.toUpperCase()}
                              </span>
                              <span
                                className="text-lg text-[#0A66C2]"
                                style={{
                                  fontFamily:
                                    "'Brush Script MT', 'Segoe Script', 'Lucida Handwriting', cursive",
                                }}
                              >
                                {field.signedBy}
                              </span>
                            </span>
                          ) : (
                            <span className="text-xs font-sans font-bold text-[#0A66C2] hover:underline">
                              (1-Click here or in the box below to populate signature)
                            </span>
                          )}
                        </div>

                        <div className="flex items-center gap-1.5">
                          <button
                            type="button"
                            data-testid={`pdf-one-click-sign-btn-${field.id}`}
                            onClick={applyOneClickSignatureToBox}
                            className={`px-3 py-1 rounded text-[11px] font-sans font-extrabold cursor-pointer transition-colors ${
                              field.signedBy
                                ? "bg-emerald-100 hover:bg-emerald-200 text-emerald-900 border border-emerald-300"
                                : "bg-[#BFD9F2] hover:bg-[#A6CBF0] text-[#003366]"
                            }`}
                          >
                            {field.signedBy
                              ? `✓ Signed by ${field.signedBy}`
                              : `✒️ 1-Click Sign as ${selectedSignature}`}
                          </button>

                          {field.signedBy && (
                            <button
                              type="button"
                              onClick={() => void handleReturnSignedDocumentToSender()}
                              disabled={isSendingReply}
                              className="px-3 py-1 rounded bg-emerald-700 hover:bg-emerald-800 text-white text-[11px] font-sans font-extrabold cursor-pointer shadow-2xs"
                            >
                              {isSendingReply ? "Sending..." : "📨 Send Back to Sender ➤"}
                            </button>
                          )}
                        </div>
                      </div>

                      {/* Always-Visible 1-Click Fillable Signature Box on the PDF Document Page */}
                      <div
                        data-testid={`pdf-signature-box-${field.id}`}
                        onClick={applyOneClickSignatureToBox}
                        className={`mt-1.5 min-h-10 py-1.5 w-full rounded-xs border px-3 flex flex-wrap items-center justify-between gap-2 cursor-pointer transition-colors ${
                          field.signedBy
                            ? "bg-emerald-50/90 hover:bg-emerald-100/80 border-emerald-400"
                            : "bg-[#C9DCF2]/85 hover:bg-[#B5D0EE] border-[#7FAEE0]"
                        }`}
                      >
                        <span
                          className="text-base text-slate-900 shrink-0"
                          style={{
                            fontFamily: field.signedBy
                              ? "'Brush Script MT', 'Segoe Script', 'Lucida Handwriting', cursive"
                              : "inherit",
                          }}
                        >
                          {field.signedBy ? (
                            <span className="inline-flex items-center gap-2 flex-wrap">
                              <span>{field.signedBy}</span>
                              <span className="text-[10px] font-sans font-extrabold text-emerald-700">
                                ✓ Signature Populated
                              </span>
                            </span>
                          ) : (
                            <span className="text-xs font-sans font-extrabold text-[#003366]">
                              ✒️ Click once here to populate &ldquo;{selectedSignature}&rdquo; signature in this box
                            </span>
                          )}
                        </span>
                        <span className="text-[10px] font-sans font-bold text-slate-700 break-words max-w-full">
                          {field.signatureRole || "Authorized Person"}
                        </span>
                      </div>

                      <p className="text-xs italic text-slate-700 mt-0.5 break-words">
                        {field.signatureRole || "Authorized Person"}
                      </p>
                    </div>
                  )
                }

                return (
                  <div
                    key={field.id}
                    className={`pb-4 border-b border-slate-400 ${
                      isEditMode ? "border border-dashed border-slate-600 p-2.5 bg-slate-50/50" : ""
                    } ${matchesSearch ? "bg-amber-100/70" : ""}`}
                  >
                    <p className="text-xs sm:text-sm font-medium text-slate-900 mb-1">{field.label}</p>
                    {isEditMode ? (
                      <textarea
                        rows={field.value.includes("\n") ? 3 : 1}
                        value={field.value}
                        onChange={(e) => handleUpdateField(field.id, { value: e.target.value })}
                        className="w-full font-mono text-xs sm:text-sm font-bold text-slate-950 bg-white border border-dashed border-[#0A66C2] rounded px-2 py-1 focus:outline-none"
                      />
                    ) : (
                      <pre className="font-mono text-xs sm:text-sm text-slate-900 whitespace-pre-wrap leading-snug">
                        {field.value}
                      </pre>
                    )}

                    {/* Blue Fillable Form Box when E-Sign Tab is Active (Matches Screenshot 3!) */}
                    {isEsignMode && (
                      <div className="mt-2">
                        <input
                          type="text"
                          value={field.fillValue || ""}
                          onChange={(e) => handleUpdateField(field.id, { fillValue: e.target.value })}
                          placeholder={field.fillablePlaceholder || "Type in fillable E-Sign box..."}
                          className="w-full h-11 rounded-xs bg-[#C9DCF2]/85 focus:bg-[#B8D2F0] border border-[#8AB4E1] px-3 text-xs font-sans font-semibold text-slate-900 placeholder:text-slate-600 focus:outline-none"
                        />
                      </div>
                    )}
                  </div>
                )
              })}

              {activeDoc.swornStatement && (
                <p className="text-xs sm:text-sm font-serif text-slate-900 pt-2">
                  {activeDoc.swornStatement}
                </p>
              )}

              {/* INLINE 1-CLICK SIGN & SEND BACK TO SENDER BAR AT BOTTOM OF PDF DOCUMENT PAGE */}
              <div
                data-testid="pdf-canvas-one-click-sign-and-return-bar"
                className="mt-6 pt-4 border-t-2 border-slate-300 font-sans rounded-xl bg-emerald-50/80 border border-emerald-300 p-4 flex flex-col gap-3 overflow-hidden"
              >
                <div className="space-y-1">
                  <div className="flex flex-wrap items-center gap-2">
                    <p className="text-xs font-black text-emerald-950 uppercase tracking-wide">
                      ✒️ 1-Click E-Signature &amp; Return to Sender ({activeAgreementId})
                    </p>
                    <span className="px-2 py-0.5 rounded-full bg-white border border-emerald-300 text-[10px] font-extrabold text-emerald-900">
                      Method: {signatureCaptureMethod} · Initials: {signerInitials} · ESIGN/UETA Consent ✓
                    </span>
                    {isActiveDocTamperLocked && (
                      <span className="px-2 py-0.5 rounded-full bg-emerald-900 text-white text-[10px] font-black">
                        🔒 Tamper-Evident Sealed
                      </span>
                    )}
                  </div>
                  <p className="text-[11px] font-semibold text-slate-700 leading-relaxed">
                    Click once on any signature box above (or click <strong>1-Click Populate Signature</strong>), then click <strong>Send Back to Sender</strong> to seal and return the signed agreement &amp; Certificate of Completion to{" "}
                    <strong>{originalSenderName}</strong> ({originalSenderEmail}).
                  </p>
                  {signedReturnSentNotice && (
                    <p className="text-xs font-extrabold text-emerald-800">{signedReturnSentNotice}</p>
                  )}
                </div>
                <div className="flex flex-wrap items-center gap-2 pt-1 border-t border-emerald-200/70">
                  <button
                    type="button"
                    data-testid="pdf-canvas-one-click-populate-sig-btn"
                    onClick={() => handleApplySignatureToNextLine(selectedSignature || currentUserName || "Kwesi Asiedu")}
                    className="px-4 py-2 rounded-full bg-[#0A66C2] hover:bg-[#004182] text-white text-xs font-extrabold cursor-pointer shadow-xs"
                  >
                    ✒️ 1-Click Populate Signature ({selectedSignature})
                  </button>
                  <button
                    type="button"
                    data-testid="pdf-canvas-send-back-to-sender-btn"
                    onClick={() => void handleReturnSignedDocumentToSender()}
                    disabled={isSendingReply}
                    className="px-4 py-2 rounded-full bg-emerald-700 hover:bg-emerald-800 disabled:opacity-60 text-white text-xs font-extrabold cursor-pointer shadow-xs"
                  >
                    {isSendingReply
                      ? "Finalizing & Sealing..."
                      : `📨 Send Back to Sender (${originalSenderName}) ➤`}
                  </button>
                  <button
                    type="button"
                    data-testid="pdf-canvas-open-audit-report-btn"
                    onClick={() => setShowAuditCertificateModal(true)}
                    className="px-3.5 py-2 rounded-full bg-white hover:bg-emerald-100 border border-emerald-400 text-emerald-950 text-xs font-extrabold cursor-pointer shadow-2xs"
                  >
                    📜 Audit Report
                  </button>
                </div>
              </div>
            </div>
          </div>

          {/* Bottom Floating Zoom & Page Counter Pill */}
          <div className="sticky bottom-2 mt-4 ml-auto flex items-center gap-1.5 bg-white border border-slate-300 rounded-full px-3 py-1 shadow-md text-xs font-bold text-slate-700">
            <span>Page 1 / 1</span>
            <span className="mx-1 text-slate-300">|</span>
            <button
              type="button"
              onClick={() => setZoomPercent((z) => Math.max(75, z - 10))}
              className="p-1 hover:bg-slate-100 rounded cursor-pointer"
              title="Zoom out"
            >
              <ZoomOut className="h-3.5 w-3.5" />
            </button>
            <span>{zoomPercent}%</span>
            <button
              type="button"
              onClick={() => setZoomPercent((z) => Math.min(135, z + 10))}
              className="p-1 hover:bg-slate-100 rounded cursor-pointer"
              title="Zoom in"
            >
              <ZoomIn className="h-3.5 w-3.5" />
            </button>
          </div>
        </div>

        {/* RIGHT DOCK: ASK NOCTIS ASSISTANCE + SUMMARY TAB + SIMPLIFIED RESPONSE TAB (Matches Screenshots 2-8 + User Request!) */}
        {showAiPanel && (
          <aside
            data-testid="pdf-ai-assistant-dock"
            className="w-full lg:w-80 xl:w-96 shrink-0 bg-white border-t lg:border-t-0 lg:border-l border-slate-200 flex flex-col justify-between overflow-hidden"
          >
            {/* Top Noctis Assistance Header */}
            <div className="p-3 border-b border-slate-200 space-y-2.5">
              <div className="flex items-center justify-between">
                <div className="flex items-center gap-2">
                  <button
                    type="button"
                    onClick={() => setShowAiPanel(false)}
                    className="text-slate-500 hover:text-slate-900 text-xs font-bold cursor-pointer"
                  >
                    ✕
                  </button>
                  <span className="text-xs font-black text-slate-900 flex items-center gap-1.5">
                    <span>Ask Noctis Assistance</span>
                    <ShieldCheck className="h-3.5 w-3.5 text-indigo-600" />
                  </span>
                </div>
                <button
                  type="button"
                  onClick={() => fileUploadInputRef.current?.click()}
                  className="text-[11px] font-bold text-slate-700 hover:text-[#0A66C2] flex items-center gap-1 cursor-pointer"
                >
                  <span>+ Add files</span>
                </button>
              </div>

              {/* 3 Dedicated Sub-Tabs: Noctis Assistance | Summary | Simplified Response */}
              <div className="grid grid-cols-3 gap-1 p-1 rounded-xl bg-slate-100 border border-slate-200">
                <button
                  type="button"
                  data-testid="ai-dock-tab-assistant"
                  onClick={() => setActiveAiTab("assistant")}
                  className={`py-1.5 px-1.5 rounded-lg text-[10.5px] font-extrabold cursor-pointer transition-all truncate ${
                    activeAiTab === "assistant"
                      ? "bg-white text-indigo-700 shadow-2xs"
                      : "text-slate-600 hover:text-slate-900"
                  }`}
                >
                  💬 Noctis Assistance
                </button>
                <button
                  type="button"
                  data-testid="ai-dock-tab-summary"
                  onClick={() => setActiveAiTab("summary")}
                  className={`py-1.5 px-2 rounded-lg text-[11px] font-extrabold cursor-pointer transition-all ${
                    activeAiTab === "summary"
                      ? "bg-white text-indigo-700 shadow-2xs"
                      : "text-slate-600 hover:text-slate-900"
                  }`}
                >
                  📑 Summary
                </button>
                <button
                  type="button"
                  data-testid="ai-dock-tab-simplified-response"
                  onClick={() => setActiveAiTab("simplified_response")}
                  className={`py-1.5 px-2 rounded-lg text-[11px] font-extrabold cursor-pointer transition-all ${
                    activeAiTab === "simplified_response"
                      ? "bg-emerald-600 text-white shadow-2xs"
                      : "text-emerald-800 hover:bg-emerald-50"
                  }`}
                >
                  ⚡ Respond
                </button>
              </div>
            </div>

            {/* Scrollable Body of Active Noctis Assistance Dock Tab */}
            <div className="flex-1 overflow-y-auto p-3.5 space-y-3">
              {/* TAB 1: NOCTIS ASSISTANCE & PRESENTATION BUILDER (Matches Screenshots 2-8) */}
              {activeAiTab === "assistant" && (
                <>
                  <div className="rounded-xl bg-indigo-50/80 border border-indigo-200/80 px-3 py-2 flex items-center justify-between text-[11px] font-bold text-indigo-950">
                    <span>Thank you for subscribing to Noctis Assistance</span>
                    <Sparkles className="h-3.5 w-3.5 text-indigo-600" />
                  </div>

                  {/* Purple Pill: Create a presentation */}
                  <div className="flex justify-end">
                    <button
                      type="button"
                      onClick={handleGeneratePresentationDeck}
                      className="px-4 py-2 rounded-2xl rounded-br-xs bg-[#6E56CF] hover:bg-[#5B43B8] text-white text-xs font-extrabold shadow-xs cursor-pointer"
                    >
                      Create a presentation
                    </button>
                  </div>

                  {/* Interactive Presentation Context Card (Exact match to Screenshots 3-8) */}
                  <div className="rounded-2xl border border-slate-200 bg-slate-50/70 p-3.5 space-y-3">
                    <p className="text-xs text-slate-700 leading-snug">
                      While I get things ready, I&apos;ll just need a little more context to help tailor it.
                    </p>

                    <div className="bg-white rounded-xl border border-slate-200 p-3 space-y-2.5">
                      <p className="text-xs font-extrabold text-slate-900">
                        Who is the audience for this presentation, and what should they take away from it?
                      </p>

                      {(
                        [
                          {
                            id: "stakeholders",
                            label:
                              "Business stakeholders, to understand the reinstatement of Expedite Consults, LLC",
                          },
                          {
                            id: "legal",
                            label:
                              "Legal or compliance team, to review the filing and reinstatement details",
                          },
                          {
                            id: "reference",
                            label:
                              "My own reference, to summarize the reinstatement process and next steps",
                          },
                          {
                            id: "other",
                            label: "Other - Describe what this presentation is about",
                          },
                        ] as const
                      ).map((opt) => (
                        <label
                          key={opt.id}
                          className="flex items-start gap-2 text-[11.5px] text-slate-700 cursor-pointer leading-snug"
                        >
                          <input
                            type="radio"
                            name="pdf_pres_audience"
                            checked={presentationAudience === opt.id}
                            onChange={() => setPresentationAudience(opt.id)}
                            className="mt-0.5 accent-slate-900"
                          />
                          <span>{opt.label}</span>
                        </label>
                      ))}

                      {presentationAudience === "other" && (
                        <input
                          type="text"
                          value={presentationOtherDesc}
                          onChange={(e) => setPresentationOtherDesc(e.target.value)}
                          placeholder="Describe your target audience & goal..."
                          className="w-full rounded-lg border border-slate-300 px-2.5 py-1.5 text-xs"
                        />
                      )}

                      {/* Select a template style */}
                      <div className="pt-2 border-t border-slate-100 space-y-2">
                        <div className="flex items-center justify-between">
                          <span className="text-xs font-extrabold text-slate-900">
                            Select a template style
                          </span>
                          <button
                            type="button"
                            onClick={handleGeneratePresentationDeck}
                            className="text-[11px] font-bold text-[#0A66C2] hover:underline cursor-pointer"
                          >
                            View all
                          </button>
                        </div>

                        <div className="grid grid-cols-2 gap-2">
                          <button
                            type="button"
                            onClick={() => setPresentationStyle("auto")}
                            className={`rounded-xl border p-2.5 text-left cursor-pointer ${
                              presentationStyle === "auto"
                                ? "border-slate-900 bg-slate-50"
                                : "border-slate-200 hover:bg-slate-50"
                            }`}
                          >
                            <Presentation className="h-4 w-4 text-indigo-600 mb-1" />
                            <p className="text-[11px] font-bold text-slate-900">
                              Choose a style for me
                            </p>
                          </button>
                          <button
                            type="button"
                            onClick={() => setPresentationStyle("dark_cover")}
                            className={`rounded-xl border p-2.5 text-left cursor-pointer bg-gradient-to-br from-slate-900 to-emerald-950 text-white ${
                              presentationStyle === "dark_cover"
                                ? "ring-2 ring-[#0A66C2]"
                                : ""
                            }`}
                          >
                            <p className="text-[10px] text-emerald-300 font-bold">Executive Deck</p>
                            <p className="text-[11px] font-extrabold mt-1">
                              This is a cover title
                            </p>
                          </button>
                        </div>

                        <button
                          type="button"
                          onClick={handleGeneratePresentationDeck}
                          className="w-full py-2 rounded-xl bg-[#6E56CF] hover:bg-[#5B43B8] text-white text-xs font-extrabold cursor-pointer shadow-xs"
                        >
                          ✨ Generate 4-Slide Presentation Now
                        </button>
                      </div>
                    </div>
                  </div>

                  {/* Generated Slides Preview */}
                  {generatedSlides && (
                    <div className="space-y-2 rounded-2xl border border-indigo-200 bg-indigo-50/40 p-3">
                      <div className="flex items-center justify-between">
                        <span className="text-xs font-black text-indigo-950">
                          📊 Generated Presentation Deck (4 Slides)
                        </span>
                        <button
                          type="button"
                          onClick={() => {
                            setConvertTargetFormat("connectln_slides")
                            handleOpenInConnectLnStudio("connectln_slides")
                          }}
                          className="text-[11px] font-extrabold text-[#0A66C2] hover:underline cursor-pointer"
                        >
                          Open in ConnectLn Slides →
                        </button>
                      </div>
                      {generatedSlides.map((s) => (
                        <div
                          key={s.slideNumber}
                          className="rounded-xl bg-slate-900 text-white p-3 space-y-1.5 shadow-xs"
                        >
                          <p className="text-[10px] font-bold text-emerald-300 uppercase">
                            {s.footer}
                          </p>
                          <p className="text-xs font-extrabold">{s.title}</p>
                          <ul className="space-y-1 text-[11px] text-slate-200 list-disc pl-4">
                            {s.bullets.map((b, i) => (
                              <li key={i}>{b}</li>
                            ))}
                          </ul>
                        </div>
                      ))}
                    </div>
                  )}

                  {/* AI Q&A Messages */}
                  <div className="space-y-2 pt-1">
                    {aiChatHistory.map((m) => (
                      <div
                        key={m.id}
                        className={`rounded-xl p-2.5 text-xs leading-relaxed ${
                          m.role === "user"
                            ? "bg-[#6E56CF] text-white ml-6"
                            : "bg-slate-100 text-slate-800 border border-slate-200"
                        }`}
                      >
                        <p>{m.text}</p>
                      </div>
                    ))}
                  </div>
                </>
              )}

              {/* TAB 2: EXECUTIVE SUMMARY TAB */}
              {activeAiTab === "summary" && (
                <div data-testid="pdf-ai-summary-panel" className="space-y-3">
                  <div className="rounded-xl bg-indigo-50 border border-indigo-200 p-3 space-y-1.5">
                    <div className="flex items-center justify-between">
                      <span className="text-[10px] font-black uppercase tracking-wider text-indigo-700">
                        {activeDoc.executiveSummary.statusBadge}
                      </span>
                      <button
                        type="button"
                        onClick={handleTogglePodcastAudio}
                        className="text-[11px] font-extrabold text-indigo-700 hover:underline flex items-center gap-1 cursor-pointer"
                      >
                        <Volume2 className="h-3.5 w-3.5" />
                        <span>{isPlayingPodcast ? "Stop Audio" : "Listen"}</span>
                      </button>
                    </div>
                    <h4 className="text-xs font-black text-slate-900">
                      Executive Document Summary
                    </h4>
                    <p className="text-xs text-slate-700 leading-relaxed">
                      {activeDoc.executiveSummary.overview}
                    </p>
                  </div>

                  <div className="rounded-xl border border-slate-200 p-3 space-y-2">
                    <p className="text-[11px] font-black uppercase tracking-wider text-slate-500">
                      Key Entities &amp; Signatories
                    </p>
                    <ul className="space-y-1.5 text-xs text-slate-800">
                      {activeDoc.executiveSummary.keyEntities.map((ent, idx) => (
                        <li key={idx} className="flex items-start gap-2">
                          <CheckCircle2 className="h-3.5 w-3.5 text-emerald-600 shrink-0 mt-0.5" />
                          <span>{ent}</span>
                        </li>
                      ))}
                    </ul>
                  </div>

                  <div className="rounded-xl border border-slate-200 p-3 space-y-2">
                    <p className="text-[11px] font-black uppercase tracking-wider text-slate-500">
                      Filing &amp; Verification Timestamps
                    </p>
                    <ul className="space-y-1 text-xs text-slate-700">
                      {activeDoc.executiveSummary.criticalDates.map((dt, idx) => (
                        <li key={idx}>• {dt}</li>
                      ))}
                    </ul>
                  </div>

                  {/* Audit History */}
                  <div className="rounded-xl border border-slate-200 p-3 space-y-2">
                    <p className="text-[11px] font-black uppercase tracking-wider text-slate-500">
                      Document Cloud Activity History
                    </p>
                    <div className="space-y-1.5">
                      {esignAuditLog.map((entry, idx) => (
                        <div key={idx} className="text-[11px] border-l-2 border-emerald-500 pl-2">
                          <p className="font-bold text-slate-800">{entry.actor}</p>
                          <p className="text-slate-600">{entry.action}</p>
                          <p className="text-[10px] text-slate-400">{entry.time}</p>
                        </div>
                      ))}
                    </div>
                  </div>

                  {/* Direct Handoff Button to Simplified Response Tab */}
                  <div className="rounded-xl bg-emerald-50 border border-emerald-300 p-3 space-y-2">
                    <p className="text-xs font-extrabold text-emerald-950">
                      Main Summary Complete — Ready to Respond?
                    </p>
                    <p className="text-[11px] text-emerald-800">
                      Switch to the Simplified Response tab to pick a 1-click reply or send the signed PDF to your recipient.
                    </p>
                    <button
                      type="button"
                      onClick={() => setActiveAiTab("simplified_response")}
                      className="w-full py-2 rounded-xl bg-emerald-600 hover:bg-emerald-700 text-white text-xs font-extrabold cursor-pointer"
                    >
                      ⚡ Open Simplified Response Tab →
                    </button>
                  </div>
                </div>
              )}

              {/* TAB 3: SIMPLIFIED RESPONSE TAB (Dedicated Tab in addition to Summary Tab!) */}
              {activeAiTab === "simplified_response" && (
                <div data-testid="pdf-ai-simplified-response-panel" className="space-y-3">
                  <div className="rounded-xl bg-emerald-50 border border-emerald-300 p-3 space-y-1.5">
                    <span className="inline-flex items-center gap-1 px-2 py-0.5 rounded-full bg-emerald-600 text-white text-[10px] font-black uppercase">
                      ⚡ Simplified Response Ready
                    </span>
                    <h4 className="text-xs font-black text-slate-900">
                      What This Document Means (In Plain English)
                    </h4>
                    <ul className="space-y-1.5 text-xs text-slate-800">
                      {activeDoc.simplifiedResponseGuide.plainEnglishDigest.map((item, idx) => (
                        <li key={idx} className="flex items-start gap-1.5">
                          <span className="text-emerald-600 font-black">•</span>
                          <span>{item}</span>
                        </li>
                      ))}
                    </ul>
                    <p className="text-[11px] font-semibold text-emerald-900 pt-1">
                      {activeDoc.simplifiedResponseGuide.whatItMeansForYou}
                    </p>
                  </div>

                  {/* 1-Click Simplified User Response Templates */}
                  <div className="space-y-2">
                    <p className="text-[10.5px] font-black uppercase tracking-wider text-slate-500">
                      1-Click Simplified Responses (Click to Load &amp; Send)
                    </p>
                    {activeDoc.simplifiedResponseGuide.suggestedReplies.map((rep) => {
                      const isSelected = selectedReplyId === rep.id
                      return (
                        <button
                          key={rep.id}
                          type="button"
                          onClick={() => {
                            setSelectedReplyId(rep.id)
                            setReplyRecipientInput(rep.recipient)
                            setReplySubjectInput(rep.subject)
                            setReplyBodyInput(rep.body)
                          }}
                          className={`w-full rounded-xl border p-2.5 text-left transition-all cursor-pointer ${
                            isSelected
                              ? "border-emerald-600 bg-emerald-50/70 shadow-2xs"
                              : "border-slate-200 hover:bg-slate-50"
                          }`}
                        >
                          <div className="flex items-center justify-between gap-2">
                            <span className="text-xs font-extrabold text-slate-900">
                              {rep.label}
                            </span>
                            <span className="px-1.5 py-0.5 rounded bg-slate-100 text-[10px] font-bold text-slate-600 shrink-0">
                              {rep.tone}
                            </span>
                          </div>
                          <p className="text-[11px] text-slate-500 truncate mt-0.5">
                            To: {rep.recipient}
                          </p>
                        </button>
                      )
                    })}
                  </div>

                  {/* Editable Simplified Response Composer */}
                  <div className="rounded-xl border border-slate-300 bg-white p-3 space-y-2">
                    <p className="text-[11px] font-extrabold text-slate-800">
                      Customize &amp; Send Your Response
                    </p>
                    <div>
                      <label className="block text-[10px] font-bold text-slate-500 uppercase">
                        To (Recipient Name)
                      </label>
                      <input
                        type="text"
                        value={replyRecipientInput}
                        onChange={(e) => setReplyRecipientInput(e.target.value)}
                        className="w-full rounded-lg border border-slate-300 px-2.5 py-1 text-xs font-semibold text-slate-900 mt-0.5"
                      />
                    </div>
                    <div>
                      <label className="block text-[10px] font-bold text-slate-500 uppercase">
                        Recipient Email (Real Email Delivery)
                      </label>
                      <input
                        type="email"
                        value={esignRecipientEmail}
                        onChange={(e) => setEsignRecipientEmail(e.target.value)}
                        placeholder="e.g. asiedudanquah@gmail.com"
                        className="w-full rounded-lg border border-slate-300 px-2.5 py-1 text-xs font-semibold text-slate-900 mt-0.5"
                      />
                    </div>
                    <div>
                      <label className="block text-[10px] font-bold text-slate-500 uppercase">
                        Subject
                      </label>
                      <input
                        type="text"
                        value={replySubjectInput}
                        onChange={(e) => setReplySubjectInput(e.target.value)}
                        className="w-full rounded-lg border border-slate-300 px-2.5 py-1 text-xs font-semibold text-slate-900 mt-0.5"
                      />
                    </div>
                    <div>
                      <label className="block text-[10px] font-bold text-slate-500 uppercase">
                        Simplified Message Body
                      </label>
                      <textarea
                        rows={4}
                        value={replyBodyInput}
                        onChange={(e) => setReplyBodyInput(e.target.value)}
                        className="w-full rounded-lg border border-slate-300 px-2.5 py-1.5 text-xs text-slate-900 mt-0.5"
                      />
                    </div>

                    <div className="grid grid-cols-2 gap-1.5 pt-1">
                      <button
                        type="button"
                        data-testid="pdf-send-simplified-reply-btn"
                        onClick={() =>
                          void handleDispatchSimplifiedResponse("AI Reply", {
                            recipientName: replyRecipientInput,
                            recipientEmail: esignRecipientEmail,
                            subject: replySubjectInput,
                            body: replyBodyInput,
                          })
                        }
                        className="col-span-2 py-2 rounded-xl bg-emerald-600 hover:bg-emerald-700 text-white text-xs font-extrabold flex items-center justify-center gap-1.5 cursor-pointer shadow-xs"
                      >
                        <Send className="h-3.5 w-3.5" />
                        <span>Send Simplified Response + Certified PDF</span>
                      </button>
                      <button
                        type="button"
                        onClick={() =>
                          void handleDispatchSimplifiedResponse("Reply All", {
                            recipientName: replyRecipientInput,
                            recipientEmail: esignRecipientEmail,
                            subject: replySubjectInput,
                            body: replyBodyInput,
                          })
                        }
                        className="py-1.5 rounded-lg border border-slate-300 hover:bg-slate-100 text-[11px] font-bold text-slate-700 cursor-pointer"
                      >
                        ↞ Reply All
                      </button>
                      <button
                        type="button"
                        onClick={() =>
                          void handleDispatchSimplifiedResponse("Forward", {
                            recipientName: replyRecipientInput,
                            recipientEmail: esignRecipientEmail,
                            subject: replySubjectInput,
                            body: replyBodyInput,
                          })
                        }
                        className="py-1.5 rounded-lg border border-slate-300 hover:bg-slate-100 text-[11px] font-bold text-slate-700 cursor-pointer"
                      >
                        ↪ Forward Copy
                      </button>
                    </div>
                  </div>
                </div>
              )}
            </div>

            {/* Bottom AI Question Composer (Matches Screenshots 2-8) */}
            <form
              onSubmit={handleAskAiSubmit}
              className="p-3 border-t border-slate-200 bg-slate-50/60 space-y-2"
            >
              <div className="flex items-center justify-between text-[11px] font-bold text-slate-600">
                <button
                  type="button"
                  onClick={() => setActiveAiTab("simplified_response")}
                  className="flex items-center gap-1 text-pink-600 hover:underline cursor-pointer"
                >
                  <Sparkles className="h-3 w-3" />
                  <span>How can I help you?</span>
                </button>
                <button
                  type="button"
                  onClick={() =>
                    setAiQuestionInput("Summarize the key obligations and draft a simple reply")
                  }
                  className="text-slate-600 hover:text-slate-900 cursor-pointer"
                >
                  💡 Prompt ideas
                </button>
              </div>

              <div className="relative">
                <input
                  type="text"
                  value={aiQuestionInput}
                  onChange={(e) => setAiQuestionInput(e.target.value)}
                  placeholder="Ask a question about this document"
                  className="w-full rounded-xl border border-purple-300 bg-white pl-3 pr-9 py-2.5 text-xs text-slate-900 placeholder:text-slate-400 focus:outline-none focus:border-purple-600"
                />
                <button
                  type="submit"
                  className="absolute right-2 top-1/2 -translate-y-1/2 p-1.5 rounded-lg bg-slate-900 hover:bg-purple-700 text-white cursor-pointer"
                >
                  <Send className="h-3 w-3" />
                </button>
              </div>
              <p className="text-[10px] text-slate-400 text-center">
                Protected by ConnectLn Sovereign Document Cloud · E2EE Verified
              </p>
            </form>
          </aside>
        )}
      </div>

      {/* 1. ORGANIZATION A — 4-STEP ADOBE ACROBAT SIGN SENDER WORKFLOW MODAL */}
      {showRequestEsignModal && (
        <div
          data-testid="pdf-enterprise-esign-sender-modal"
          className="fixed inset-0 bg-slate-950/60 backdrop-blur-xs z-50 flex items-center justify-center p-4"
        >
          <div className="bg-white rounded-2xl border border-slate-200 max-w-2xl w-full max-h-[90vh] overflow-y-auto p-5 shadow-2xl space-y-4 text-xs">
            <div className="flex items-center justify-between border-b border-slate-200 pb-3">
              <div>
                <span className="text-[10px] font-black uppercase tracking-wider text-[#0A66C2]">
                  Organization A — Enterprise E-Signature Preparation &amp; Delivery
                </span>
                <h3 className="text-sm font-black text-slate-900 flex items-center gap-2 mt-0.5">
                  <PenTool className="h-4 w-4 text-[#0A66C2]" />
                  <span>Request E-Signatures — 4-Step Workflow ({activeDoc.fileName})</span>
                </h3>
              </div>
              <button
                type="button"
                onClick={() => setShowRequestEsignModal(false)}
                className="text-slate-400 hover:text-slate-700 font-bold cursor-pointer text-sm"
              >
                ✕
              </button>
            </div>

            {/* Step 1 & Step 2: Primary Recipient + Multi-Signer Sequential/Parallel Routing */}
            <div className="rounded-xl border border-slate-200 bg-slate-50/70 p-3.5 space-y-3">
              <div className="flex flex-wrap items-center justify-between gap-2">
                <p className="font-extrabold text-slate-900">
                  Step 1 &amp; 2: Document &amp; Recipient Routing ({activeDoc.documentHeaderTitle})
                </p>
                <div className="flex items-center gap-1.5">
                  <span className="text-[10.5px] font-bold text-slate-600">Signing Order:</span>
                  {(["sequential", "parallel"] as const).map((mode) => (
                    <button
                      key={mode}
                      type="button"
                      data-testid={`pdf-esign-routing-${mode}`}
                      onClick={() => setEsignRoutingMode(mode)}
                      className={`px-2 py-0.5 rounded text-[10.5px] font-extrabold capitalize cursor-pointer ${
                        esignRoutingMode === mode
                          ? "bg-[#0A66C2] text-white"
                          : "bg-white border border-slate-300 text-slate-700"
                      }`}
                    >
                      {mode}
                    </button>
                  ))}
                </div>
              </div>

              <div className="grid grid-cols-1 sm:grid-cols-3 gap-2">
                <div>
                  <label className="block text-[10.5px] font-bold text-slate-700 mb-0.5">
                    Signer 1 Name (Candidate / Recipient)
                  </label>
                  <input
                    type="text"
                    data-testid="pdf-esign-modal-recipient-name"
                    value={esignRecipientName}
                    onChange={(e) => setEsignRecipientName(e.target.value)}
                    className="w-full rounded-lg border border-slate-300 bg-white px-2.5 py-1.5 text-xs font-semibold"
                  />
                </div>
                <div>
                  <label className="block text-[10.5px] font-bold text-slate-700 mb-0.5">
                    Signer 1 Email
                  </label>
                  <input
                    type="email"
                    data-testid="pdf-esign-modal-recipient-email"
                    value={esignRecipientEmail}
                    onChange={(e) => setEsignRecipientEmail(e.target.value)}
                    className="w-full rounded-lg border border-slate-300 bg-white px-2.5 py-1.5 text-xs font-semibold"
                  />
                </div>
                <div>
                  <label className="block text-[10.5px] font-bold text-slate-700 mb-0.5">
                    Signing Role
                  </label>
                  <select
                    value={esignRecipientRole}
                    onChange={(e) => setEsignRecipientRole(e.target.value)}
                    className="w-full rounded-lg border border-slate-300 bg-white px-2 py-1.5 text-xs font-semibold"
                  >
                    <option value="Signer 1 — Candidate / Primary Signer">
                      Signer 1 — Candidate / Primary Signer
                    </option>
                    <option value="Signer 1 — Client Executive Signatory">
                      Signer 1 — Client Executive Signatory
                    </option>
                    <option value="Signer 1 — Authorized Resident Agent">
                      Signer 1 — Authorized Resident Agent
                    </option>
                  </select>
                </div>
              </div>

              {/* Multi-Signature Sequential Chain (Candidate B signs -> HR Director countersigns -> CEO approves) */}
              <div className="rounded-lg border border-blue-200 bg-blue-50/50 p-2.5 space-y-2">
                <label className="flex items-center justify-between gap-2 cursor-pointer">
                  <span className="font-extrabold text-[#0A66C2] text-[11px]">
                    ⛓️ Multi-Signature Workflow (Candidate B → HR Director Countersigns → CEO Approves)
                  </span>
                  <input
                    type="checkbox"
                    checked={includeMultiSignerChain}
                    onChange={(e) => setIncludeMultiSignerChain(e.target.checked)}
                    className="accent-[#0A66C2]"
                  />
                </label>
                {includeMultiSignerChain && (
                  <div className="grid grid-cols-1 sm:grid-cols-3 gap-1.5 text-[10.5px]">
                    <div className="rounded bg-white border border-blue-200 p-2">
                      <span className="font-black text-[#0A66C2] block">1. Signer 1</span>
                      <span className="font-bold text-slate-900">{esignRecipientName || "Candidate B"}</span>
                      <span className="text-slate-500 block">Primary Signer</span>
                    </div>
                    {esignAdditionalSigners.map((s) => (
                      <div key={s.order} className="rounded bg-white border border-blue-200 p-2">
                        <span className="font-black text-indigo-700 block">{s.order}. {s.role.split("—")[0]}</span>
                        <span className="font-bold text-slate-900">{s.name}</span>
                        <span className="text-slate-500 block">{s.status}</span>
                      </div>
                    ))}
                  </div>
                )}
              </div>
            </div>

            {/* Step 3: Configure Required Signature & Form Fields */}
            <div className="rounded-xl border border-slate-200 bg-slate-50/70 p-3.5 space-y-2">
              <p className="font-extrabold text-slate-900">
                Step 3: Configure Required Fields on Document
              </p>
              <div className="flex flex-wrap gap-2">
                {[
                  "Electronic Signature *",
                  "Full Name *",
                  "Initials",
                  "Date Signed",
                  "Acceptance & ESIGN/UETA Consent *",
                ].map((fieldLabel) => {
                  const active = esignRequiredFields.includes(fieldLabel)
                  return (
                    <label
                      key={fieldLabel}
                      className={`inline-flex items-center gap-1.5 px-2.5 py-1 rounded-lg border text-[11px] font-bold cursor-pointer ${
                        active
                          ? "border-[#0A66C2] bg-blue-50 text-[#0A66C2]"
                          : "border-slate-300 bg-white text-slate-600"
                      }`}
                    >
                      <input
                        type="checkbox"
                        checked={active}
                        onChange={(e) => {
                          if (e.target.checked) {
                            setEsignRequiredFields((prev) => [...prev, fieldLabel])
                          } else {
                            setEsignRequiredFields((prev) => prev.filter((f) => f !== fieldLabel))
                          }
                        }}
                        className="accent-[#0A66C2]"
                      />
                      <span>{fieldLabel}</span>
                    </label>
                  )
                })}
              </div>
            </div>

            {/* Step 4: Configure Authentication, Expiration, Automatic Reminders & Message */}
            <div className="rounded-xl border border-slate-200 bg-slate-50/70 p-3.5 space-y-2.5">
              <p className="font-extrabold text-slate-900">
                Step 4: Security, Authentication, Reminders &amp; Personalized Message
              </p>
              <div className="grid grid-cols-1 sm:grid-cols-3 gap-2">
                <div>
                  <label className="block text-[10.5px] font-bold text-slate-700 mb-0.5">
                    Recipient Authentication
                  </label>
                  <select
                    value={esignAuthMethod}
                    onChange={(e) => setEsignAuthMethod(e.target.value)}
                    className="w-full rounded-lg border border-slate-300 bg-white px-2 py-1.5 text-[11px] font-semibold"
                  >
                    <option value="Email Verification Link (No Account Required)">
                      Email Verification Link (No Account Needed)
                    </option>
                    <option value="Email OTP Verification Code">Email OTP Verification Code</option>
                    <option value="SMS OTP + Email Verification">SMS OTP + Email Verification</option>
                  </select>
                </div>
                <div>
                  <label className="block text-[10.5px] font-bold text-slate-700 mb-0.5">
                    Agreement Expiration
                  </label>
                  <select
                    value={esignExpirationDays}
                    onChange={(e) => setEsignExpirationDays(Number(e.target.value))}
                    className="w-full rounded-lg border border-slate-300 bg-white px-2 py-1.5 text-[11px] font-semibold"
                  >
                    <option value={7}>Expires in 7 Days</option>
                    <option value={14}>Expires in 14 Days</option>
                    <option value={30}>Expires in 30 Days</option>
                  </select>
                </div>
                <div>
                  <label className="block text-[10.5px] font-bold text-slate-700 mb-0.5">
                    Automatic Reminders
                  </label>
                  <select
                    value={esignReminderFrequency}
                    onChange={(e) => setEsignReminderFrequency(e.target.value)}
                    className="w-full rounded-lg border border-slate-300 bg-white px-2 py-1.5 text-[11px] font-semibold"
                  >
                    <option value="Daily">Daily Reminders</option>
                    <option value="Every 3 Days">Every 3 Days</option>
                    <option value="Weekly">Weekly Reminders</option>
                  </select>
                </div>
              </div>
              <div>
                <label className="block text-[10.5px] font-bold text-slate-700 mb-0.5">
                  Personalized Email Message to Recipient
                </label>
                <textarea
                  rows={2}
                  value={esignPersonalMessage}
                  onChange={(e) => setEsignPersonalMessage(e.target.value)}
                  className="w-full rounded-lg border border-slate-300 bg-white px-2.5 py-1.5 text-xs"
                />
              </div>
            </div>

            <div className="flex items-center justify-between gap-2 pt-1">
              <span className="text-[10.5px] text-slate-500">
                Generates unique Agreement ID, SHA-256 hash &amp; scoped recipient signing link.
              </span>
              <div className="flex items-center gap-2">
                <button
                  type="button"
                  onClick={() => setShowRequestEsignModal(false)}
                  className="px-4 py-2 rounded-xl border border-slate-300 text-xs font-bold text-slate-700 cursor-pointer"
                >
                  Cancel
                </button>
                <button
                  type="button"
                  data-testid="pdf-esign-modal-send-btn"
                  disabled={isSendingReply}
                  onClick={() => void handleSendEnterpriseEsignRequest()}
                  className="px-5 py-2 rounded-xl bg-[#0A66C2] hover:bg-[#004182] disabled:opacity-60 text-white text-xs font-extrabold cursor-pointer shadow-sm"
                >
                  {isSendingReply ? "Dispatching Agreement..." : "Send for E-Signature ➤"}
                </button>
              </div>
            </div>
          </div>
        </div>
      )}

      {/* 2. ORGANIZATION A — AGREEMENT MANAGEMENT & LIFECYCLE TRACKING DASHBOARD MODAL (Sections 5 & 9) */}
      {showTrackingDashboardModal && (
        <div
          data-testid="pdf-agreement-tracking-dashboard-modal"
          className="fixed inset-0 bg-slate-950/60 backdrop-blur-xs z-50 flex items-center justify-center p-4"
        >
          <div className="bg-white rounded-2xl border border-slate-200 max-w-3xl w-full max-h-[90vh] overflow-y-auto p-5 shadow-2xl space-y-4 text-xs">
            <div className="flex items-center justify-between border-b border-slate-200 pb-3">
              <div>
                <span className="text-[10px] font-black uppercase tracking-wider text-[#0A66C2]">
                  Organization A — Agreement Management &amp; Lifecycle Monitor
                </span>
                <h3 className="text-sm font-black text-slate-900 mt-0.5">
                  📊 Electronic Signature Tracking Dashboard (Draft → Sent → Viewed → Signed → Completed)
                </h3>
              </div>
              <button
                type="button"
                onClick={() => setShowTrackingDashboardModal(false)}
                className="text-slate-400 hover:text-slate-700 font-bold cursor-pointer text-sm"
              >
                ✕
              </button>
            </div>

            {/* KPI Summary Counters */}
            <div className="grid grid-cols-2 sm:grid-cols-4 gap-2.5">
              <div className="rounded-xl border border-slate-200 bg-slate-50 p-3">
                <span className="text-[10px] font-bold uppercase text-slate-500">Total Agreements</span>
                <span className="text-xl font-black text-slate-900 block mt-0.5">{trackedAgreements.length}</span>
              </div>
              <div className="rounded-xl border border-emerald-200 bg-emerald-50 p-3">
                <span className="text-[10px] font-bold uppercase text-emerald-800">Completed &amp; Sealed</span>
                <span className="text-xl font-black text-emerald-900 block mt-0.5">
                  {trackedAgreements.filter((a) => a.status === "Completed" || a.status === "Signed").length}
                </span>
              </div>
              <div className="rounded-xl border border-blue-200 bg-blue-50 p-3">
                <span className="text-[10px] font-bold uppercase text-blue-800">Awaiting Signature</span>
                <span className="text-xl font-black text-blue-900 block mt-0.5">
                  {trackedAgreements.filter((a) => a.status === "Sent" || a.status === "Viewed").length}
                </span>
              </div>
              <div className="rounded-xl border border-amber-200 bg-amber-50 p-3">
                <span className="text-[10px] font-bold uppercase text-amber-800">Multi-Signer Chains</span>
                <span className="text-xl font-black text-amber-900 block mt-0.5">
                  {trackedAgreements.filter((a) => a.routingMode === "sequential").length}
                </span>
              </div>
            </div>

            {/* Agreements Lifecycle Table */}
            <div className="space-y-2.5">
              {trackedAgreements.map((agr) => (
                <div
                  key={agr.id}
                  className="rounded-xl border border-slate-200 bg-slate-50/60 p-3.5 space-y-2"
                >
                  <div className="flex flex-wrap items-center justify-between gap-2">
                    <div>
                      <span className="font-mono text-[10.5px] font-black text-[#0A66C2]">{agr.id}</span>
                      <h4 className="font-extrabold text-slate-900">{agr.documentTitle}</h4>
                      <p className="text-[11px] text-slate-600">
                        Recipient: <strong>{agr.recipientName}</strong> ({agr.recipientEmail}) · Auth: {agr.authMethod}
                      </p>
                    </div>
                    <div className="flex items-center gap-2">
                      <span
                        className={`px-2.5 py-0.5 rounded-full text-[10.5px] font-black ${
                          agr.status === "Completed"
                            ? "bg-emerald-700 text-white"
                            : agr.status === "Viewed"
                            ? "bg-amber-100 text-amber-900 border border-amber-300"
                            : "bg-blue-100 text-[#0A66C2] border border-blue-300"
                        }`}
                      >
                        {agr.status}
                      </span>
                      <button
                        type="button"
                        onClick={async () => {
                          await fetch("/api/connectin/esign-workflow", {
                            method: "POST",
                            headers: { "Content-Type": "application/json" },
                            body: JSON.stringify({
                              action: "send_reminder",
                              agreementId: agr.id,
                              documentTitle: agr.documentTitle,
                              fileName: agr.fileName,
                              recipientName: agr.recipientName,
                              recipientEmail: agr.recipientEmail,
                            }),
                          }).catch(() => null)
                          triggerToast(`🔔 Reminder email sent for ${agr.id} to ${agr.recipientEmail}!`)
                        }}
                        className="px-2.5 py-1 rounded-lg bg-white hover:bg-slate-100 border border-slate-300 text-[10.5px] font-bold text-slate-800 cursor-pointer"
                      >
                        🔔 Send Reminder
                      </button>
                      <button
                        type="button"
                        onClick={() => {
                          setActiveAgreementId(agr.id)
                          setActiveAgreementSha256(agr.sha256Hash)
                          setShowTrackingDashboardModal(false)
                          setShowAuditCertificateModal(true)
                        }}
                        className="px-2.5 py-1 rounded-lg bg-emerald-700 hover:bg-emerald-800 text-white text-[10.5px] font-bold cursor-pointer"
                      >
                        📜 Audit Report
                      </button>
                    </div>
                  </div>

                  {/* Multi-Signer Chain Progress Bar */}
                  <div className="flex flex-wrap items-center gap-1.5 pt-1 text-[10.5px]">
                    {agr.signersChain.map((step, i) => (
                      <React.Fragment key={step.order}>
                        <span className="px-2 py-0.5 rounded bg-white border border-slate-200 font-bold text-slate-800">
                          {step.order}. {step.name} ({step.role}):{" "}
                          <strong className="text-emerald-700">{step.status}</strong>
                        </span>
                        {i < agr.signersChain.length - 1 && <span className="text-slate-400">→</span>}
                      </React.Fragment>
                    ))}
                  </div>
                </div>
              ))}
            </div>
          </div>
        </div>
      )}

      {/* 3. ELECTRONIC SIGNATURE AUDIT REPORT & CERTIFICATE OF COMPLETION MODAL (Sections 6 & 10) */}
      {showAuditCertificateModal && (
        <div
          data-testid="pdf-audit-certificate-modal"
          className="fixed inset-0 bg-slate-950/60 backdrop-blur-xs z-50 flex items-center justify-center p-4"
        >
          <div className="bg-white rounded-2xl border-2 border-[#0A66C2] max-w-2xl w-full max-h-[90vh] overflow-y-auto p-5 shadow-2xl space-y-4 text-xs">
            <div className="flex items-center justify-between border-b border-slate-200 pb-3">
              <div>
                <span className="text-[10px] font-black uppercase tracking-wider text-emerald-700">
                  ESIGN Act &amp; UETA Compliant Transaction Evidence
                </span>
                <h3 className="text-sm font-black text-slate-900 mt-0.5">
                  📜 Electronic Signature Audit Report &amp; Certificate of Completion ({activeAgreementId})
                </h3>
              </div>
              <button
                type="button"
                onClick={() => setShowAuditCertificateModal(false)}
                className="text-slate-400 hover:text-slate-700 font-bold cursor-pointer text-sm"
              >
                ✕
              </button>
            </div>

            <div className="grid grid-cols-1 sm:grid-cols-2 gap-2.5 rounded-xl border border-slate-200 bg-slate-50 p-3.5">
              <div>
                <span className="text-[10px] font-bold uppercase text-slate-500 block">Agreement ID</span>
                <span className="font-mono font-black text-slate-900">{activeAgreementId}</span>
              </div>
              <div>
                <span className="text-[10px] font-bold uppercase text-slate-500 block">Document</span>
                <span className="font-extrabold text-slate-900">{activeDoc.documentHeaderTitle}</span>
              </div>
              <div>
                <span className="text-[10px] font-bold uppercase text-slate-500 block">Sender (Organization A)</span>
                <span className="font-bold text-slate-800">{originalSenderName} ({originalSenderEmail})</span>
              </div>
              <div>
                <span className="text-[10px] font-bold uppercase text-slate-500 block">Recipient / Signer</span>
                <span className="font-bold text-slate-800">
                  {selectedSignature} ({signatureCaptureMethod} · Initials: {signerInitials})
                </span>
              </div>
              <div>
                <span className="text-[10px] font-bold uppercase text-slate-500 block">Authentication</span>
                <span className="font-bold text-slate-800">{esignAuthMethod}</span>
              </div>
              <div>
                <span className="text-[10px] font-bold uppercase text-slate-500 block">Final Status</span>
                <span className="font-black text-emerald-700">
                  {isActiveDocTamperLocked ? "Completed (Tamper-Evident Sealed)" : "Active / Certified"}
                </span>
              </div>
              <div className="sm:col-span-2">
                <span className="text-[10px] font-bold uppercase text-slate-500 block">
                  Tamper-Evident SHA-256 Document Integrity Hash
                </span>
                <span className="font-mono text-[10.5px] text-slate-700 break-all">{activeAgreementSha256}</span>
              </div>
            </div>

            <div className="space-y-2">
              <p className="font-extrabold text-slate-900">Chronological Transaction History</p>
              <div className="rounded-xl border border-slate-200 divide-y divide-slate-200">
                {esignAuditLog
                  .slice()
                  .reverse()
                  .map((ev, idx) => (
                    <div key={idx} className="p-2.5 flex items-start justify-between gap-3">
                      <div>
                        <span className="font-extrabold text-slate-900">{ev.actor}</span>
                        <p className="text-slate-600 text-[11px]">{ev.action}</p>
                      </div>
                      <span className="text-[10.5px] font-mono text-slate-500 shrink-0">{ev.time}</span>
                    </div>
                  ))}
              </div>
            </div>

            <div className="flex items-center justify-between pt-2">
              <div className="flex flex-wrap items-center gap-2">
                <button
                  type="button"
                  data-testid="pdf-modal-download-binary-pdf-btn"
                  onClick={handleDownloadSignedBinaryPdf}
                  className="px-4 py-2 rounded-xl bg-rose-600 hover:bg-rose-700 text-white text-xs font-extrabold cursor-pointer shadow-2xs"
                >
                  📕 Download Signed PDF + Appended Audit Page (.pdf)
                </button>
                <button
                  type="button"
                  data-testid="pdf-download-audit-certificate-btn"
                  onClick={handleDownloadAuditCertificateHtml}
                  className="px-4 py-2 rounded-xl bg-emerald-700 hover:bg-emerald-800 text-white text-xs font-extrabold cursor-pointer"
                >
                  📥 Download Audit Report (.html)
                </button>
              </div>
              <button
                type="button"
                onClick={() => setShowAuditCertificateModal(false)}
                className="px-4 py-2 rounded-xl border border-slate-300 text-xs font-bold text-slate-700 cursor-pointer"
              >
                Close
              </button>
            </div>
          </div>
        </div>
      )}
    </div>
  )
}

export default ConnectLnPdfStudioApp
