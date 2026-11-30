'use client'

import React, { useMemo, useRef, useState } from 'react'
import type { B2BConversationThread } from '@/lib/connectin-b2b-comms'
import { MiniMarkdown } from './MiniMarkdown'
import {
  useLiveCveIntelStream,
  CveIntelDossierModal,
  type CveIntelRecord,
} from './CveIntelStreamModal'

export interface NoctisTodoItem {
  thread: B2BConversationThread
  todoTitle: string
  todoExplanation: string
  dateStr: string
  dateKey: string
  timeOnly: string
  sortTimestamp: number
  attCount: number
  msgCount: number
  actionLabel: string
  actionIcon: string
}

export interface NoctisDateGroup {
  dateKey: string
  sortTimestamp: number
  items: NoctisTodoItem[]
  autoSummary: string
}

export interface NoctisTopicGroup {
  id: string
  title: string
  icon: string
  items: B2BConversationThread[]
  summary: string
}

type ConnectLnTodoCategory =
  | 'Direct Messages & Peers'
  | 'Recruiters & Career Matrix'
  | 'Market & 35/30/35 Milestones'
  | 'PDF Studio & Forge Sign'
  | 'Forge Boards, Docs & Invoices'
  | 'Cybersecurity & Zero-Day CVEs'
  | 'Guilds, Pulse & 360 Universe'

interface ConnectLnComprehensiveTodo {
  id: string
  title: string
  explanation: string
  category: ConnectLnTodoCategory
  sender: string
  dateStr: string
  linkLabel: string
  actionType: 'reply' | 'view' | 'open'
  actionCtaLabel: string
  targetHref?: string
  prefillReply?: string
  isNewBadge?: boolean
  citationCount: number
  threadId?: string
}

interface ConnectLnCatchUpTopicCard {
  id: string
  icon: string
  title: string
  summary: string
  bulletDetails: Array<{
    sender: string
    detail: string
    timeLabel: string
    actionPrompt: string
    threadId?: string
    targetHref?: string
  }>
}

/**
 * Synthesizes a rich, multi-sentence, action-oriented ConnectLn Suggested To-Do
 * directly from a real ConnectLn Mail & Chat conversation thread.
 */
function synthesizeComprehensiveTodoFromConnectLnThread(
  item: NoctisTodoItem,
  idx: number
): ConnectLnComprehensiveTodo {
  const t = item.thread
  const senderShort = t.title.split('(')[0].trim()
  const orgOrRole = t.subtitle || 'Verified ConnectLn Member'
  const cleanMsg = t.lastMessage.replace(/^Subject:\s*/i, '').trim()
  const isUnread = (t.unreadCount || 0) > 0

  // Gather any attachment file names from the thread
  const attachmentNames: string[] = []
  for (const m of t.messages || []) {
    for (const a of m.attachments || []) {
      if (a?.name && !attachmentNames.includes(a.name)) {
        attachmentNames.push(a.name)
      }
    }
  }
  const primaryAttachment = attachmentNames[0]

  if (t.channelType === 'Companies' || t.subType === 'Recruiter') {
    const companyName = t.companyMetadata?.companyName || orgOrRole
    const openJobs = t.companyMetadata?.openJobsCount
    return {
      id: t.id,
      threadId: t.id,
      title: `Reply to ${senderShort} regarding open leadership role & interview briefing`,
      explanation: `${senderShort} (${orgOrRole} at ${companyName}) messaged you in ConnectLn Mail & Chat: "${cleanMsg}".${
        openJobs ? ` ${companyName} currently has ${openJobs} active requisitions on ConnectLn Jobs.` : ''
      } You should reply with your availability for a ConnectLn Video Huddle or attach your cryptographically verified ConnectLn Skill Passport via the`,
      category: 'Recruiters & Career Matrix',
      sender: `${t.title} · ${companyName}`,
      dateStr: item.dateStr,
      linkLabel: 'recruiter conversation thread',
      actionType: 'reply',
      actionCtaLabel: 'Reply to Recruiter',
      isNewBadge: isUnread || idx === 0,
      citationCount: Math.max(1, item.msgCount),
      prefillReply: `Hi ${senderShort}, thank you for reaching out on ConnectLn! I reviewed the role details ("${cleanMsg.slice(
        0,
        70
      )}") and I am available for a ConnectLn Video Huddle or briefing call today.`,
    }
  }

  if (t.channelType === 'Products' || t.productMetadata) {
    const prodName = t.productMetadata?.productName || senderShort
    const price = t.productMetadata?.price || 'Commercial Tier'
    const license = t.productMetadata?.licenseType || 'Enterprise License'
    return {
      id: t.id,
      threadId: t.id,
      title: `Review commercial quote & license activation from ${senderShort}`,
      explanation: `${senderShort} (${orgOrRole}) updated your ConnectLn Market procurement thread for ${prodName} (${price} · ${license}): "${cleanMsg}". You can confirm delivery specifications, generate a trial/commercial key, or initiate a 35% / 30% / 35% milestone checkout via the`,
      category: 'Market & 35/30/35 Milestones',
      sender: `${t.title} · ConnectLn Market`,
      dateStr: item.dateStr,
      linkLabel: 'vendor quote thread',
      actionType: 'open',
      actionCtaLabel: 'Open Vendor Thread',
      isNewBadge: isUnread,
      citationCount: Math.max(1, item.msgCount),
      prefillReply: `Hello ${senderShort}, confirming receipt of the update for ${prodName} (${price}). Please share the final deployment checklist in our ConnectLn thread.`,
    }
  }

  if (t.channelType === 'Communities') {
    const membersCount = t.communityMetadata?.membersCount
    const topic = t.communityMetadata?.topic
    return {
      id: t.id,
      threadId: t.id,
      title: `Review peer technical briefing in ${t.title}`,
      explanation: `New activity was posted in ${t.title}${
        membersCount ? ` (${membersCount.toLocaleString()} verified ConnectLn members)` : ''
      }: "${cleanMsg}".${
        topic ? ` Active guild focus: ${topic}.` : ''
      } Open the enclave discussion to contribute your field notes or share a verified specification via the`,
      category: 'Guilds, Pulse & 360 Universe',
      sender: t.title,
      dateStr: item.dateStr,
      linkLabel: 'guild discussion channel',
      actionType: 'view',
      actionCtaLabel: 'View Guild Thread',
      isNewBadge: isUnread,
      citationCount: Math.max(1, item.msgCount),
      prefillReply: `Sharing our verified field telemetry and specifications with the ${t.title} channel.`,
    }
  }

  // Default: Direct Peer ('People') or Document/Huddle thread
  return {
    id: t.id,
    threadId: t.id,
    title: primaryAttachment
      ? `Review attached specification (${primaryAttachment}) from ${senderShort}`
      : `Reply to ${senderShort} regarding direct ConnectLn message`,
    explanation: `${senderShort} (${orgOrRole}) sent you a direct message in ConnectLn Mail & Chat on ${item.dateStr}: "${cleanMsg}".${
      primaryAttachment
        ? ` The thread includes attached file "${primaryAttachment}" ready for inspection or handoff into ConnectLn PDF Studio.`
        : ' You can send a direct reply, launch an E2EE Video Huddle, or share a ConnectLn Studio document via the'
    }`,
    category: 'Direct Messages & Peers',
    sender: `${t.title} · ${orgOrRole}`,
    dateStr: item.dateStr,
    linkLabel: primaryAttachment ? `Open ${primaryAttachment}` : 'direct message thread',
    actionType: 'reply',
    actionCtaLabel: 'Reply',
    isNewBadge: isUnread || idx === 0,
    citationCount: Math.max(1, item.attCount + item.msgCount),
    prefillReply: `Hi ${senderShort}, I reviewed your message${
      primaryAttachment ? ` and attached file (${primaryAttachment})` : ''
    } on ConnectLn — ready to proceed with next steps today.`,
  }
}

/**
 * ConnectLn-native platform to-dos synthesized strictly from ConnectLn modules
 * (PDF Studio, Forge Sign, Market 35/30/35 Milestones, Career Matrix, Forge Boards/Invoices, Pulse Zero-Day CVEs, 360 Social & Clinic).
 */
const CONNECTLN_PLATFORM_TODOS: ConnectLnComprehensiveTodo[] = [
  {
    id: 'cln_todo_pdfstudio_reinstatement_50000000011128591',
    title: 'Review & seal Articles or Certificate of Reinstatement in ConnectLn PDF Studio',
    explanation:
      'ConnectLn PDF Studio indexed your official Maryland SDAT filing for EXPEDITE CONSULTS, LLC (Acknowledgment #50000000011128591 · Resident Agent: Kwesi Asiedu at 1 Oak Run Rd, Laurel, MD 20724). You can apply your 1-click electronic signature, download the 2-page tamper-evident binary PDF with SHA-256 Certificate of Completion, or open the clauses directly in ConnectLn Docs via the',
    category: 'PDF Studio & Forge Sign',
    sender: 'ConnectLn PDF Studio & Document Cloud',
    dateStr: 'Today · Active Filing',
    linkLabel: 'PDF Studio workspace',
    actionType: 'open',
    actionCtaLabel: 'Open PDF Studio',
    targetHref: '/connectin?tab=pdfstudio',
    isNewBadge: true,
    citationCount: 2,
  },
  {
    id: 'cln_todo_docusign_envelope_env_2026_000145',
    title: 'Complete DocuSign Envelope ENV-2026-000145 & auto-advance Recruitment Kanban Board',
    explanation:
      'Envelope ENV-2026-000145 in ConnectLn Forge Sign / DocuSign Envelope Studio is configured with sequential multi-signer routing (HR Manager → Department Director → Candidate B) and Microsoft Entra CBA / PAdES PKI digital signature options. Completing the envelope automatically moves the candidate card on the ConnectLn Recruitment Board from Awaiting Signature to Completed via the',
    category: 'PDF Studio & Forge Sign',
    sender: 'ConnectLn Forge Sign · DocuSign Envelope Studio',
    dateStr: 'Today · ENV-2026-000145',
    linkLabel: 'DocuSign Envelope Studio',
    actionType: 'open',
    actionCtaLabel: 'Review & Sign Envelope',
    targetHref: '/connectin?tab=sign',
    isNewBadge: true,
    citationCount: 2,
  },
  {
    id: 'cln_todo_esign_trepath_agr_2026_305672',
    title: 'Electronically sign TREPATH-POST-EXPLOITATION-REPORT-SCAN-2626022 (AGR-2026-305672)',
    explanation:
      'ConnectLn Document Cloud notified you that agreement AGR-2026-305672 (TREPATH-POST-EXPLOITATION-REPORT-SCAN-2626022) is awaiting your primary signature and ESIGN/UETA consent. Review the extracted post-exploitation clauses and seal the document with an RFC 3161 trusted timestamp via the',
    category: 'PDF Studio & Forge Sign',
    sender: 'ConnectLn Document Cloud (AGR-2026-305672)',
    dateStr: 'Today · Pending Signature',
    linkLabel: 'Review and Sign Online',
    actionType: 'open',
    actionCtaLabel: 'Sign in PDF Studio',
    targetHref: '/connectin?tab=pdfstudio',
    isNewBadge: true,
    citationCount: 2,
  },
  {
    id: 'cln_todo_market_stage3_17_ransomware_recovery',
    title: 'Complete Stage 3 final balance ($3,500) for 17-Ransomware Blast Radius & Recovery Platform',
    explanation:
      'ConnectLn Market Milestone Escrow confirmed receipt of Stage 1 (35% Kickoff) and Stage 2 ($3,000 Midpoint Telemetry Review) for the 17-Ransomware Blast Radius & Recovery Platform (78 Studios). Releasing the Stage 3 final balance of $3,500 USD via the 35% / 30% / 35% Milestone Console unlocks the certified unwatermarked Final Executive Report via the',
    category: 'Market & 35/30/35 Milestones',
    sender: 'ConnectLn Market · 35/30/35 Milestone Console',
    dateStr: 'Today · Stage 3 Active',
    linkLabel: 'ConnectLn Market Milestone Console',
    actionType: 'open',
    actionCtaLabel: 'Open Milestone Console',
    targetHref: '/connectin?tab=marketplace',
    isNewBadge: true,
    citationCount: 2,
  },
  {
    id: 'cln_todo_market_stage1_zero_trust_mcp_sow',
    title: 'Execute Milestone 1 kickoff ($35,000 USD) for Zero-Trust MCP & Cloud Guardrail Pack',
    explanation:
      'Engagement EXP-SOW-MX2ECCRX for the Expedite Consults Zero-Trust MCP & Cloud Guardrail Pack has Milestone 1 (35% Upfront Kickoff & Guided Setup · $35,000 USD) staged in ConnectLn Market. You can inspect the Statement of Work (SOW) in ConnectLn PDF Studio or dispatch the Stripe hosted milestone invoice via the',
    category: 'Market & 35/30/35 Milestones',
    sender: 'Expedite Consults · ConnectLn Market (EXP-SOW-MX2ECCRX)',
    dateStr: 'Today · SOW Ready',
    linkLabel: 'Market Solutions & Milestone Hub',
    actionType: 'open',
    actionCtaLabel: 'Review SOW & Milestone 1',
    targetHref: '/connectin?tab=marketplace',
    isNewBadge: true,
    citationCount: 2,
  },
  {
    id: 'cln_todo_market_stage3_fieldpro_takeoff',
    title: 'Release $3,500 Milestone 3 balance for FieldPro Takeoff & NEC/IBC Estimator Pack',
    explanation:
      'ConnectLn Market notified you that Milestone 3 (35% Final Balance · $3,500 USD) for the FieldPro Takeoff & NEC/IBC Estimator Pack contract (Engagement Reference: EXP-SOW-MX2DY4KA) is ready after midpoint walkthrough completion. Settle Stage 3 or trigger the Stripe webhook simulator in the Admin Milestone Console via the',
    category: 'Market & 35/30/35 Milestones',
    sender: 'ConnectLn Market · Skilled Trades Solutions (EXP-SOW-MX2DY4KA)',
    dateStr: 'Today · Stage 3 Pending',
    linkLabel: 'Market Milestone Console',
    actionType: 'open',
    actionCtaLabel: 'Pay $3,500 Balance',
    targetHref: '/connectin?tab=marketplace',
    citationCount: 1,
  },
  {
    id: 'cln_todo_career_matrix_skill_passport_98',
    title: 'Export 98% Verified Skill Passport & apply to Cleared Bounties on ConnectLn Career Matrix',
    explanation:
      'Your ConnectLn Skill Passport Match Score is 98% (Top 1% Candidate) across Zero-Trust Architecture, FIDO2 Passkeys, Next.js 16, LLM Agents, and AppSec. You have 4 high-match roles waiting in the ConnectLn Career Matrix Portal (including Lead Cybersecurity Architect at $185k–$225k and Autonomous AI Agent Systems Engineer at $170k–$210k) ready for 1-Click Direct Talent Escrow application via the',
    category: 'Recruiters & Career Matrix',
    sender: 'ConnectLn Career Matrix & Jobs Engine',
    dateStr: 'Today · 98% Match Score',
    linkLabel: 'ConnectLn Career Matrix Portal',
    actionType: 'open',
    actionCtaLabel: 'Open Career Matrix',
    targetHref: '/connectin?tab=jobs',
    isNewBadge: true,
    citationCount: 2,
  },
  {
    id: 'cln_todo_careertwin_25_question_interview_prep',
    title: 'Complete Noctis CareerTwin 25-Question Interview Simulation & download study guide',
    explanation:
      'Noctis CareerTwin generated 25 role-specific interview questions across 5 structured rounds (Screening, Technical Depth, Architecture Design, Behavioral Leadership, and Executive Compensation) for your saved ConnectLn Jobs. Launch the interactive voice/text simulator to receive real-time AI rubric scoring via the',
    category: 'Recruiters & Career Matrix',
    sender: 'Noctis CareerTwin · ConnectLn Jobs',
    dateStr: 'Today · 5 Rounds Ready',
    linkLabel: 'ConnectLn Jobs & CareerTwin',
    actionType: 'open',
    actionCtaLabel: 'Launch CareerTwin',
    targetHref: '/connectin?tab=jobs',
    citationCount: 1,
  },
  {
    id: 'cln_todo_forge_boards_client_delivery_sprint',
    title: 'Advance TASK-102 & TASK-103 on Client Delivery Sprint Board and bill 17.5h ($3,187.50) to Invoice',
    explanation:
      'On your ConnectLn Boards workspace ("Client Delivery Sprint Board" · CLN-BRD-2026-8102), TASK-102 ("Implement Core Integration Pipeline" · Urgent) is In Progress and TASK-103 ("Executive Security Sign-Off Packet") is in Client Review with 17.5 billable hours ($3,187.50) logged. Click Bill to Invoice to transfer all logged hours directly into ConnectLn Invoice via the',
    category: 'Forge Boards, Docs & Invoices',
    sender: 'ConnectLn Forge · Boards & Invoice Suite',
    dateStr: 'Today · 17.5h Logged',
    linkLabel: 'ConnectLn Boards workspace',
    actionType: 'open',
    actionCtaLabel: 'Open ConnectLn Boards',
    targetHref: '/connectin?tab=boards',
    isNewBadge: true,
    citationCount: 2,
  },
  {
    id: 'cln_todo_forge_docs_executive_proposal',
    title: 'Review synced PDF clauses in ConnectLn Docs, Sheets & Slides Studio',
    explanation:
      'Your active PDF Studio document has been automatically synchronized across ConnectLn Docs (editable rich specification), ConnectLn Sheets (clause & signatory formula ledger), and ConnectLn Slides (4-slide executive presentation deck). Open ConnectLn Docs to customize clauses or export to .docx/.html via the',
    category: 'Forge Boards, Docs & Invoices',
    sender: 'ConnectLn 360 Studio · Docs, Sheets & Slides',
    dateStr: 'Today · Auto-Synced',
    linkLabel: 'ConnectLn Docs Editor',
    actionType: 'open',
    actionCtaLabel: 'Open ConnectLn Docs',
    targetHref: '/connectin?tab=docs',
    citationCount: 1,
  },
  {
    id: 'cln_todo_market_launch_noctis_social_and_skillhands',
    title: 'Explore newly added Noctis Social (/start), SkillHands Client & VeritasLens in ConnectLn Market',
    explanation:
      'Four flagship platforms are newly featured at the top of ConnectLn Market: Noctis Social (Reels, Creator AI Studio & Live Audio Rooms), SkillHands Client (30-second licensed skilled trades booking), 17-Ransomware Recovery (78 Studios), and VeritasLens (Blindspot Radar & DeBERTa claim verification). Ask the Noctis Marketing & Sales Agent for an instant executive ROI pitch via the',
    category: 'Market & 35/30/35 Milestones',
    sender: 'ConnectLn Market · Noctis Sales Concierge',
    dateStr: 'Today · 18 Flagship Cards Live',
    linkLabel: 'ConnectLn Market Flagship Grid',
    actionType: 'open',
    actionCtaLabel: 'Explore in Market',
    targetHref: '/connectin?tab=marketplace',
    isNewBadge: true,
    citationCount: 4,
  },
  {
    id: 'cln_todo_360_clinic_and_social_check',
    title: 'Review Noctis Clinic 360 clinical triage telemetry & ConnectLn 360 Social feed',
    explanation:
      'Your ConnectLn Forge & 360 left rail provides 1-click access to Noctis Clinic (clinical diagnostics, MDCalc & patient triage telemetry) and ConnectLn 360 Social (creator reels, live streams & community enclaves). Open either workspace at the top of the viewport via the',
    category: 'Guilds, Pulse & 360 Universe',
    sender: 'ConnectLn 360 Universe · Social & Clinic',
    dateStr: 'Today · Live Telemetry',
    linkLabel: 'ConnectLn Forge & 360 Hub',
    actionType: 'open',
    actionCtaLabel: 'Open ConnectLn Forge',
    targetHref: '/connectin?tab=power',
    citationCount: 2,
  },
]

interface NoctisAIInboxViewProps {
  firstName: string
  threads: B2BConversationThread[]
  activeNoctisTodos: NoctisTodoItem[]
  dateGroups: NoctisDateGroup[]
  noctisTopics: NoctisTopicGroup[]
  noctisUnreadFilterMode: 'unread_and_pending' | 'strict_unread' | 'all'
  setNoctisUnreadFilterMode: (mode: 'unread_and_pending' | 'strict_unread' | 'all') => void
  unreadAndPendingCount: number
  strictUnreadThreadsCount: number
  isNoctisLoading: boolean
  noctisUpdatedAtLabel: string
  noctisBriefingText: string
  noctisCustomAnswer: string | null
  setNoctisCustomAnswer: (val: string | null) => void
  noctisQuestionInput: string
  setNoctisQuestionInput: (val: string) => void
  fetchNoctisInboxBriefing: (customQuestion?: string) => void
  completedNoctisTodoIds: string[]
  onRestoreCompletedTodos: () => void
  markNoctisTodoDone: (threadId: string) => void
  toggleSnoozeThread: (threadId: string, e?: React.MouseEvent) => void
  onOpenThread: (threadId: string, prefillDraft?: string) => void
}

export function NoctisAIInboxView({
  firstName,
  threads,
  activeNoctisTodos,
  dateGroups,
  noctisTopics,
  noctisUnreadFilterMode,
  setNoctisUnreadFilterMode,
  unreadAndPendingCount,
  strictUnreadThreadsCount,
  isNoctisLoading,
  noctisUpdatedAtLabel,
  noctisBriefingText,
  noctisCustomAnswer,
  setNoctisCustomAnswer,
  noctisQuestionInput,
  setNoctisQuestionInput,
  fetchNoctisInboxBriefing,
  completedNoctisTodoIds,
  onRestoreCompletedTodos,
  markNoctisTodoDone,
  toggleSnoozeThread,
  onOpenThread,
}: NoctisAIInboxViewProps) {
  const scrollContainerRef = useRef<HTMLDivElement | null>(null)
  const {
    activeZeroDays,
    records: cveRecords,
    lastSyncedAt: cveSyncedAt,
    announceNewZeroDay,
  } = useLiveCveIntelStream()
  const [selectedZeroDayCve, setSelectedZeroDayCve] = useState<CveIntelRecord | null>(null)
  const [showAllTodos, setShowAllTodos] = useState(true)
  const [selectedTodoCategory, setSelectedTodoCategory] = useState<string>('All')
  const [showFilterTray, setShowFilterTray] = useState(false)
  const [showDateBreakdown, setShowDateBreakdown] = useState(false)
  const [responseSubTab, setResponseSubTab] = useState<'summary' | 'simplified_response'>('summary')
  const [dismissedTopicIds, setDismissedTopicIds] = useState<string[]>([])
  const [openMenuThreadId, setOpenMenuThreadId] = useState<string | null>(null)
  const [activeTodoDetailModal, setActiveTodoDetailModal] =
    useState<ConnectLnComprehensiveTodo | null>(null)

  const askFromTopicsCard = (promptText: string) => {
    setNoctisQuestionInput(promptText)
    fetchNoctisInboxBriefing(promptText)
    scrollContainerRef.current?.scrollTo({ top: 0, behavior: 'smooth' })
  }

  // Build 100% ConnectLn-driven Suggested To-Dos:
  // 1) Real ConnectLn Mailbox threads (`activeNoctisTodos`) synthesized with rich multi-sentence explanations
  // 2) Live Zero-Day CVEs from ConnectLn's CISA KEV stream
  // 3) ConnectLn Platform & Workspace To-Dos (PDF Studio, Forge Sign, Market 35/30/35 Milestones, Career Matrix, Forge Boards/Invoices, 360 Social/Clinic)
  const allConnectLnTodos: ConnectLnComprehensiveTodo[] = useMemo(() => {
    const mailTodos = activeNoctisTodos
      .filter((item) => !completedNoctisTodoIds.includes(item.thread.id))
      .map((item, idx) => synthesizeComprehensiveTodoFromConnectLnThread(item, idx))

    const zeroDayTodos: ConnectLnComprehensiveTodo[] = (
      activeZeroDays.length > 0 ? activeZeroDays : cveRecords.slice(0, 2)
    )
      .slice(0, 2)
      .filter((zd) => !completedNoctisTodoIds.includes(`cln_zd_${zd.cveId}`))
      .map((zd) => ({
        id: `cln_zd_${zd.cveId}`,
        title: `Inspect & patch ${zd.cveId} (${zd.severity}) in ConnectLn Zero-Day Threat Stream`,
        explanation: `ConnectLn Noctis Threat Intelligence flagged ${zd.cveId} ("${zd.title}"): ${zd.whatItIs} Review the Exploit-DB (${zd.edbId}), Metasploit, and NVD advisories and apply the recommended mitigation steps via the`,
        category: 'Cybersecurity & Zero-Day CVEs',
        sender: 'ConnectLn Noctis Zero-Day & CISA KEV Stream',
        dateStr: zd.publishedAt || 'Live Stream',
        linkLabel: `${zd.cveId} remediation dossier`,
        actionType: 'view',
        actionCtaLabel: 'Inspect CVE Dossier',
        isNewBadge: true,
        citationCount: 3,
      }))

    const platformTodos = CONNECTLN_PLATFORM_TODOS.filter(
      (item) => !completedNoctisTodoIds.includes(item.id)
    )

    return [...mailTodos, ...platformTodos, ...zeroDayTodos]
  }, [activeNoctisTodos, activeZeroDays, cveRecords, completedNoctisTodoIds])

  const filteredTodos = useMemo(() => {
    if (selectedTodoCategory === 'All') return allConnectLnTodos
    return allConnectLnTodos.filter((t) => t.category === selectedTodoCategory)
  }, [allConnectLnTodos, selectedTodoCategory])

  const visibleTodos = showAllTodos ? filteredTodos : filteredTodos.slice(0, 6)
  const hiddenTodoCount = Math.max(0, filteredTodos.length - 6)

  // Build 100% ConnectLn-driven "Topics to catch up on" dynamically from live ConnectLn threads + ConnectLn workspaces
  const connectLnCatchUpTopics: ConnectLnCatchUpTopicCard[] = useMemo(() => {
    const peopleThreads = threads.filter((t) => t.channelType === 'People')
    const recruiterThreads = threads.filter((t) => t.channelType === 'Companies')
    const productThreads = threads.filter((t) => t.channelType === 'Products')
    const communityThreads = threads.filter((t) => t.channelType === 'Communities')

    const topPeerNames =
      peopleThreads
        .slice(0, 3)
        .map((t) => t.title.split('(')[0].trim())
        .join(', ') || 'your verified ConnectLn peers'
    const topRecruiterNames =
      recruiterThreads
        .slice(0, 3)
        .map((t) => t.title.split('(')[0].trim())
        .join(', ') || 'ConnectLn hiring partners'
    const topVendorNames =
      productThreads
        .slice(0, 2)
        .map((t) => t.title.split('(')[0].trim())
        .join(' and ') || 'ConnectLn Market vendors'

    return [
      {
        id: 'cln_topic_direct_messages',
        icon: '✉️',
        title: 'ConnectLn Direct Messages & Peer Collaboration',
        summary: `${peopleThreads.length} active 1-on-1 ConnectLn conversations with ${topPeerNames}. Review attached engineering specifications, PE-stamped calculations, and peer review updates.`,
        bulletDetails: peopleThreads.slice(0, 3).map((t) => ({
          sender: `${t.title} (${t.subtitle})`,
          detail: `"${t.lastMessage}" — Click to open the conversation in ConnectLn Mail & Chat, reply with a Noctis draft, or start an E2EE Video Huddle.`,
          timeLabel: t.lastMessageTime || 'Recent',
          actionPrompt: `Summarize my ConnectLn conversation with ${t.title} and draft a reply.`,
          threadId: t.id,
        })),
      },
      {
        id: 'cln_topic_career_recruiters',
        icon: '💼',
        title: 'ConnectLn Jobs, Career Matrix & Recruiter Outreach',
        summary: `${topRecruiterNames} sent role briefings in ConnectLn Mail & Chat. Your ConnectLn Career Matrix Skill Passport is verified at 98% match compatibility with 25-question CareerTwin interview prep ready.`,
        bulletDetails: [
          ...recruiterThreads.slice(0, 2).map((t) => ({
            sender: `${t.title} · ${t.companyMetadata?.companyName || t.subtitle}`,
            detail: `"${t.lastMessage}" — Reply with your availability or attach your verified ConnectLn Skill Passport.`,
            timeLabel: t.lastMessageTime || 'Active Role',
            actionPrompt: `Draft an executive reply to recruiter ${t.title} regarding "${t.lastMessage}".`,
            threadId: t.id,
          })),
          {
            sender: 'ConnectLn Career Matrix Portal (portal.expediteconsults.com/career)',
            detail:
              'High-impact tech, defense bounties, and cleared careers (TS/SCI, Secret, Public Trust) with 98% Skill Passport Match Score and 1-Click Direct Talent Escrow.',
            timeLabel: '98% Match',
            actionPrompt:
              'Summarize my top matched roles in the ConnectLn Career Matrix and CareerTwin 25-Question Interview Prep.',
            targetHref: '/connectin?tab=jobs',
          },
        ],
      },
      {
        id: 'cln_topic_market_milestones',
        icon: '💳',
        title: 'ConnectLn Market & 35% / 30% / 35% Milestone Billing',
        summary: `Active milestone engagements open for 17-Ransomware Recovery ($3,500 Stage 3), Zero-Trust MCP ($35,000 Stage 1), and FieldPro Takeoff ($3,500 Stage 3), plus commercial quotes from ${topVendorNames}.`,
        bulletDetails: [
          {
            sender: 'ConnectLn Market — 35% / 30% / 35% Milestone & Webhook Console',
            detail:
              'Stage 3 final balance ($3,500) for 17-Ransomware Recovery Platform (78 Studios) and FieldPro Takeoff ($3,500) are ready to unlock certified unwatermarked Final Executive Reports. Stage 1 ($35,000) is active for Zero-Trust MCP (EXP-SOW-MX2ECCRX).',
            timeLabel: '3 Active SOWs',
            actionPrompt:
              'Summarize my active 35% / 30% / 35% milestone engagements in ConnectLn Market.',
            targetHref: '/connectin?tab=marketplace',
          },
          ...productThreads.slice(0, 1).map((t) => ({
            sender: `${t.title} (${t.productMetadata?.price || 'Verified Vendor'})`,
            detail: `"${t.lastMessage}" — Open your vendor inquiry thread in ConnectLn Mail & Chat.`,
            timeLabel: t.lastMessageTime || 'Active Quote',
            actionPrompt: `Summarize my commercial vendor thread with ${t.title}.`,
            threadId: t.id,
          })),
        ],
      },
      {
        id: 'cln_topic_pdf_studio_forge_sign',
        icon: '✒️',
        title: 'ConnectLn PDF Studio & Forge Sign Agreements',
        summary:
          'EXPEDITE CONSULTS, LLC Articles of Reinstatement (Ack #50000000011128591), DocuSign Envelope ENV-2026-000145, and Agreement AGR-2026-305672 are active with Microsoft Entra CBA & PAdES PKI digital signing.',
        bulletDetails: [
          {
            sender: 'ConnectLn PDF Studio — Articles of Reinstatement & AGR-2026-305672',
            detail:
              'Review and e-sign Maryland SDAT Articles of Reinstatement (50000000011128591) and TREPATH-POST-EXPLOITATION-REPORT-SCAN-2626022 (AGR-2026-305672), or export clauses to ConnectLn Docs.',
            timeLabel: 'Ready to Sign',
            actionPrompt:
              'Summarize my active documents in ConnectLn PDF Studio and Forge Sign.',
            targetHref: '/connectin?tab=pdfstudio',
          },
          {
            sender: 'DocuSign Envelope Studio & Microsoft Entra CBA / PAdES PKI Center',
            detail:
              'Envelope ENV-2026-000145 supports Standard, Enterprise (Microsoft Entra CBA + PAdES), and High Assurance (Smart Card CAC/PIV) signing tiers and auto-updates the ConnectLn Recruitment Kanban Board.',
            timeLabel: 'ENV-2026-000145',
            actionPrompt:
              'How do the 11-section DocuSign Envelope Studio and Microsoft Entra CBA / PAdES PKI signing tiers work in ConnectLn?',
            targetHref: '/connectin?tab=sign',
          },
        ],
      },
      {
        id: 'cln_topic_forge_boards_studio',
        icon: '🛠️',
        title: 'ConnectLn Forge — Boards, Invoices, Docs, Sheets & Slides',
        summary:
          'Client Delivery Sprint Board (CLN-BRD-2026-8102) has 2 active tasks in flight with 17.5 billable hours ($3,187.50) ready for 1-click transfer to ConnectLn Invoice. Active PDFs are synced with ConnectLn Docs.',
        bulletDetails: [
          {
            sender: 'ConnectLn Boards — Client Delivery Sprint Board (33% Complete)',
            detail:
              'TASK-102 ("Implement Core Integration Pipeline" · Urgent) is In Progress; TASK-103 ("Executive Security Sign-Off Packet") is in Client Review; TASK-101 ("Kickoff Architecture & Access Audit") is Done & Approved.',
            timeLabel: '$3,187.50 Billable',
            actionPrompt:
              'Summarize my tasks and billable hours on ConnectLn Boards and how to bill them to ConnectLn Invoice.',
            targetHref: '/connectin?tab=boards',
          },
          {
            sender: 'ConnectLn Forge Platform (12 Forge Pillars & 7 Domain Folders)',
            detail:
              'Build apps, automate workflows, deploy Noctis AI agents, analyze data in ConnectLn Sheets, and edit rich documents in ConnectLn Docs.',
            timeLabel: 'Forge Suite',
            actionPrompt:
              'Explain the 12 ConnectLn Forge platform pillars and how Docs, Sheets, Slides, Sign, Invoice, Boards, and Forms work together.',
            targetHref: '/connectin?tab=power',
          },
        ],
      },
      {
        id: 'cln_topic_cybersecurity_zeroday',
        icon: '🛡️',
        title: 'ConnectLn Cybersecurity, Zero-Day CVEs & AST Fleet',
        summary: `${activeZeroDays.length} active Zero-Day CVEs are tracked in the CISA KEV stream. 17-Ransomware Recovery (78 Studios), EXPEDITE STRIKE™ DAST (/engine), Aagiis DoD RMF, and VeritasLens are live in ConnectLn Market.`,
        bulletDetails: [
          {
            sender: 'Noctis Live Zero-Day & CISA KEV Threat Intelligence Stream',
            detail:
              'Real-time CVE monitoring with direct NVD, Exploit-DB, Metasploit, and SearchSploit links plus 1-click remediation dossiers.',
            timeLabel: `Synced ${cveSyncedAt}`,
            actionPrompt:
              'Report all active Zero-Day CVEs, CISA KEV advisories, and remediation steps in ConnectLn.',
          },
          {
            sender: 'Expedite Consults Security Fleet (17-Ransomware, DAST /engine, Aagiis, Trepath 2.0)',
            detail:
              'Direct single-click launch and in-app embedding for 17-Ransomware Recovery, 15-Threat Modeling, EXPEDITE STRIKE DAST Engine, 05-SAST, and Aagiis Federal RMF.',
            timeLabel: '18 Flagship Cards',
            actionPrompt:
              'Summarize the cybersecurity platforms available in ConnectLn Market and Launchpad.',
            targetHref: '/connectin?tab=marketplace',
          },
        ],
      },
      {
        id: 'cln_topic_guilds_pulse_360',
        icon: '🌐',
        title: 'ConnectLn Guilds, Pulse Audio Rooms, 360 Social & Noctis Clinic',
        summary: `${communityThreads.length} active Profession Enclave Guild channels in Mail & Chat, live multi-speaker Pulse Audio Rooms, plus 1-click access to Noctis Social (/start), SkillHands Client, and Noctis Clinic 360.`,
        bulletDetails: [
          ...communityThreads.slice(0, 1).map((t) => ({
            sender: `${t.title} (${t.subtitle})`,
            detail: `"${t.lastMessage}" — Click to open the guild discussion channel in ConnectLn Mail & Chat.`,
            timeLabel: t.lastMessageTime || 'Live Guild',
            actionPrompt: `Summarize the latest peer discussion in ${t.title}.`,
            threadId: t.id,
          })),
          {
            sender: 'ConnectLn 360 Social, Noctis Clinic & Pulse Audio Rooms',
            detail:
              'Switch between ConnectLn 360 Social, Noctis Clinic, and live Pulse Audio Rooms directly from the left navigation rail or ConnectLn Forge.',
            timeLabel: 'Live Rooms',
            actionPrompt:
              'How do ConnectLn 360 Social, Noctis Clinic, and Pulse Audio Rooms work together?',
            targetHref: '/connectin?tab=pulserooms',
          },
        ],
      },
    ]
  }, [threads, activeZeroDays.length, cveSyncedAt])

  const handleTriggerTodoAction = (item: ConnectLnComprehensiveTodo) => {
    if (item. id.startsWith('cln_zd_')) {
      const cveId = item.id.replace('cln_zd_', '')
      const found =
        activeZeroDays.find((z) => z.cveId === cveId) ||
        cveRecords.find((z) => z.cveId === cveId)
      if (found) {
        setSelectedZeroDayCve(found)
        return
      }
    }
    if (item.threadId) {
      onOpenThread(item.threadId, item.prefillReply)
      return
    }
    if (item.targetHref && typeof window !== 'undefined') {
      window.location.href = item.targetHref
      return
    }
    setActiveTodoDetailModal(item)
  }

  return (
    <div
      ref={scrollContainerRef}
      data-testid="noctis-ai-inbox-view"
      className="flex-1 bg-white overflow-y-auto h-full flex flex-col justify-between"
    >
      {/* TOP WORKSPACE: ASK NOCTIS SEARCH BAR + HI KWESI + SUGGESTED TO-DOS */}
      <div className="px-6 sm:px-10 pt-5 pb-6 max-w-4xl w-full mx-auto">
        {/* 1. TOP "ASK NOCTIS" SEARCH BAR */}
        <form
          onSubmit={(e) => {
            e.preventDefault()
            if (!noctisQuestionInput.trim()) return
            fetchNoctisInboxBriefing(noctisQuestionInput.trim())
          }}
          className="relative mb-6"
        >
          <div className="w-full rounded-full bg-[#EAF1FB] hover:bg-[#E2ECF9] focus-within:bg-white focus-within:ring-2 focus-within:ring-[#0B57D0]/30 border border-transparent focus-within:border-[#0B57D0]/40 px-4 py-2.5 flex items-center gap-3 transition-all shadow-2xs">
            <div className="flex items-center text-slate-700 shrink-0">
              <svg
                className="w-5 h-5 text-slate-700"
                viewBox="0 0 24 24"
                fill="none"
                stroke="currentColor"
                strokeWidth={2}
              >
                <circle cx="11" cy="11" r="7" />
                <line x1="20" y1="20" x2="16.2" y2="16.2" />
                <path d="M11 7v4m-2-2h4" strokeLinecap="round" />
              </svg>
            </div>

            <input
              type="text"
              value={noctisQuestionInput}
              onChange={(e) => setNoctisQuestionInput(e.target.value)}
              placeholder="Ask Noctis anything about your ConnectLn inbox, PDF Studio E-Sign, Market milestones, Boards, or Jobs..."
              className="flex-1 bg-transparent text-sm font-medium text-slate-900 placeholder:text-slate-600 focus:outline-none"
            />

            {noctisQuestionInput.trim() && (
              <button
                type="submit"
                disabled={isNoctisLoading}
                className="rounded-full bg-[#0B57D0] hover:bg-[#0842A0] text-white px-3.5 py-1 text-xs font-bold transition-all cursor-pointer shrink-0"
              >
                {isNoctisLoading ? 'Asking...' : 'Ask →'}
              </button>
            )}

            <button
              type="button"
              onClick={() => setShowFilterTray((prev) => !prev)}
              title="Filter Noctis AI ConnectLn Inbox scope & arrival dates"
              className="w-8 h-8 rounded-full hover:bg-slate-300/60 flex items-center justify-center text-slate-700 transition-colors cursor-pointer shrink-0"
            >
              <svg
                className="w-4 h-4"
                viewBox="0 0 24 24"
                fill="none"
                stroke="currentColor"
                strokeWidth={2}
              >
                <line x1="4" y1="6" x2="20" y2="6" />
                <circle cx="9" cy="6" r="2" fill="currentColor" />
                <line x1="4" y1="12" x2="20" y2="12" />
                <circle cx="15" cy="12" r="2" fill="currentColor" />
                <line x1="4" y1="18" x2="20" y2="18" />
                <circle cx="10" cy="18" r="2" fill="currentColor" />
              </svg>
            </button>
          </div>

          {showFilterTray && (
            <div className="mt-2 rounded-2xl bg-[#F8FAFD] border border-[#D3E3FD] p-3.5 shadow-sm space-y-2.5 animate-in fade-in">
              <div className="flex flex-wrap items-center justify-between gap-2">
                <div className="flex flex-wrap items-center gap-1.5">
                  <span className="text-[11px] font-bold text-slate-500 mr-1">ConnectLn Scope:</span>
                  <button
                    type="button"
                    onClick={() => setNoctisUnreadFilterMode('unread_and_pending')}
                    className={`rounded-full px-3 py-1 text-xs font-bold cursor-pointer ${
                      noctisUnreadFilterMode === 'unread_and_pending'
                        ? 'bg-[#0B57D0] text-white'
                        : 'bg-white text-slate-700 border border-slate-200'
                    }`}
                  >
                    Suggested &amp; Pending ({allConnectLnTodos.length})
                  </button>
                  <button
                    type="button"
                    onClick={() => setNoctisUnreadFilterMode('strict_unread')}
                    className={`rounded-full px-3 py-1 text-xs font-bold cursor-pointer ${
                      noctisUnreadFilterMode === 'strict_unread'
                        ? 'bg-[#0B57D0] text-white'
                        : 'bg-white text-slate-700 border border-slate-200'
                    }`}
                  >
                    Unread Mailbox Threads ({strictUnreadThreadsCount})
                  </button>
                  <button
                    type="button"
                    onClick={() => setNoctisUnreadFilterMode('all')}
                    className={`rounded-full px-3 py-1 text-xs font-bold cursor-pointer ${
                      noctisUnreadFilterMode === 'all'
                        ? 'bg-[#0B57D0] text-white'
                        : 'bg-white text-slate-700 border border-slate-200'
                    }`}
                  >
                    All ConnectLn Threads ({threads.length})
                  </button>
                </div>
                <button
                  type="button"
                  onClick={() => fetchNoctisInboxBriefing()}
                  className="text-xs font-bold text-[#0B57D0] hover:underline cursor-pointer"
                >
                  ↻ Refresh ({noctisUpdatedAtLabel})
                </button>
              </div>
            </div>
          )}

          {/* Always-visible 1-click ConnectLn Quick Prompt Pills */}
          <div className="mt-2.5 flex flex-wrap items-center gap-1.5 px-1">
            {[
              {
                label: '🚨 Report Active Zero-Days',
                prompt:
                  'Report active Zero-Day CVEs, CISA KEV advisories, Exploit-DB/Metasploit details, and remediation steps',
                urgent: true,
              },
              {
                label: '📬 Summarize All ConnectLn To-Dos',
                prompt:
                  'Summarize all my active ConnectLn Mail & Chat threads, PDF Studio E-Sign envelopes, Market 35/30/35 milestones, and Forge Boards tasks',
                urgent: false,
              },
              {
                label: '✒️ PDF Studio & DocuSign Envelopes',
                prompt:
                  'Summarize my pending ConnectLn PDF Studio documents, ENV-2026-000145, AGR-2026-305672, and Microsoft Entra CBA / PAdES signing options',
                urgent: false,
              },
              {
                label: '💳 Market 35% / 30% / 35% Milestones',
                prompt:
                  'Summarize my active ConnectLn Market milestone engagements for 17-Ransomware Recovery, Zero-Trust MCP, and FieldPro Takeoff',
                urgent: false,
              },
              {
                label: '💼 Recruiters & 98% Skill Passport',
                prompt:
                  'Summarize my ConnectLn recruiter messages and top matched roles in the ConnectLn Career Matrix Portal',
                urgent: false,
              },
            ].map((pill) => (
              <button
                key={pill.label}
                type="button"
                disabled={isNoctisLoading}
                onClick={() => {
                  setNoctisQuestionInput(pill.prompt)
                  fetchNoctisInboxBriefing(pill.prompt)
                }}
                className={
                  pill.urgent
                    ? 'rounded-full bg-red-600 hover:bg-red-700 text-white border border-red-700 px-3 py-1 text-[11px] font-bold transition-colors cursor-pointer disabled:opacity-60 shadow-2xs'
                    : 'rounded-full bg-[#F0F4F9] hover:bg-[#D3E3FD] text-[#041E49] border border-[#D3E3FD]/80 px-3 py-1 text-[11px] font-semibold transition-colors cursor-pointer disabled:opacity-60'
                }
              >
                {pill.label}
              </button>
            ))}
          </div>
        </form>

        {/* Live Noctis Answer Callout if the user asked a custom question */}
        {noctisCustomAnswer && (
          <div className="mb-5 rounded-2xl bg-[#F8FAFD] border border-[#D3E3FD] p-4 shadow-2xs space-y-3">
            <div className="flex flex-wrap items-center justify-between gap-2">
              <div className="flex items-center gap-1.5">
                <span className="text-xs font-extrabold text-[#0B57D0] flex items-center gap-1.5 mr-2">
                  <span>✨</span> Noctis AI ConnectLn Response
                </span>
                <button
                  type="button"
                  onClick={() => setResponseSubTab('summary')}
                  className={`px-3 py-1 rounded-full text-[11px] font-extrabold cursor-pointer transition-all ${
                    responseSubTab === 'summary'
                      ? 'bg-[#0B57D0] text-white shadow-2xs'
                      : 'bg-white text-slate-700 border border-slate-200 hover:bg-blue-50'
                  }`}
                >
                  📑 Summary
                </button>
                <button
                  type="button"
                  onClick={() => setResponseSubTab('simplified_response')}
                  className={`px-3 py-1 rounded-full text-[11px] font-extrabold cursor-pointer transition-all ${
                    responseSubTab === 'simplified_response'
                      ? 'bg-emerald-600 text-white shadow-2xs'
                      : 'bg-emerald-50 text-emerald-800 border border-emerald-300 hover:bg-emerald-100'
                  }`}
                >
                  ⚡ Simplified Response (1-Click Action)
                </button>
              </div>
              <button
                type="button"
                onClick={() => setNoctisCustomAnswer(null)}
                className="text-xs font-bold text-slate-400 hover:text-slate-700 cursor-pointer"
              >
                Dismiss ✕
              </button>
            </div>

            {responseSubTab === 'summary' ? (
              <div className="text-xs sm:text-sm text-slate-800 leading-relaxed bg-white rounded-xl border border-blue-100 p-3">
                <MiniMarkdown text={noctisCustomAnswer} />
                <div className="mt-3 pt-2.5 border-t border-slate-100 flex items-center justify-between">
                  <span className="text-[11px] font-bold text-slate-500">
                    Main response complete — ready to reply in ConnectLn?
                  </span>
                  <button
                    type="button"
                    onClick={() => setResponseSubTab('simplified_response')}
                    className="px-3 py-1 rounded-full bg-emerald-600 hover:bg-emerald-700 text-white text-[11px] font-extrabold cursor-pointer"
                  >
                    ⚡ Open Simplified Response Tab →
                  </button>
                </div>
              </div>
            ) : (
              <div className="rounded-xl bg-white border border-emerald-300 p-3.5 space-y-2.5">
                <p className="text-xs font-extrabold text-emerald-950">
                  ⚡ Simplified ConnectLn Response Options (1-Click Reply)
                </p>
                <div className="grid grid-cols-1 sm:grid-cols-2 gap-2">
                  {allConnectLnTodos.slice(0, 4).map((item) => (
                    <button
                      key={item.id}
                      type="button"
                      onClick={() => handleTriggerTodoAction(item)}
                      className="rounded-xl border border-emerald-200 bg-emerald-50/60 hover:bg-emerald-100/80 p-2.5 text-left cursor-pointer transition-colors"
                    >
                      <p className="text-xs font-extrabold text-slate-900">
                        ↩ {item.title}
                      </p>
                      <p className="text-[11px] text-slate-600 line-clamp-2 mt-0.5">
                        &ldquo;{item.prefillReply || item.explanation}&rdquo;
                      </p>
                    </button>
                  ))}
                </div>
              </div>
            )}
          </div>
        )}

        {/* 2. GREETING & HEADLINE WITH BLUE "VIEW" PILL BUTTON */}
        <div className="mb-5">
          <span className="inline-block rounded-md bg-[#E8F0FE] text-[#1967D2] px-2 py-0.5 text-[11px] font-bold mb-1.5">
            ConnectLn Sovereign Inbox Intelligence · Powered by Noctis AI
          </span>
          <div className="flex flex-wrap items-end justify-between gap-3">
            <div>
              <h1
                data-testid="noctis-greeting-heading"
                className="text-xl sm:text-2xl font-bold text-slate-900 tracking-tight leading-snug"
              >
                Hi {firstName || 'Kwesi'} 👋
              </h1>
              <h2
                data-testid="noctis-updated-todos-heading"
                className="text-lg sm:text-[22px] font-bold text-slate-900 tracking-tight leading-snug"
              >
                Updated to-dos and topics available
              </h2>
            </div>

            <div className="flex items-center gap-2">
              <button
                type="button"
                onClick={() => setShowAllTodos((prev) => !prev)}
                className="rounded-full border border-[#D3E3FD] bg-[#EAF1FB] hover:bg-[#D3E3FD] text-[#041E49] px-3.5 py-1.5 text-xs font-bold transition-all cursor-pointer"
              >
                {showAllTodos
                  ? `Showing All (${filteredTodos.length})`
                  : `Show All (${filteredTodos.length})`}
              </button>
              <button
                type="button"
                onClick={() => {
                  setShowDateBreakdown((prev) => !prev)
                  fetchNoctisInboxBriefing()
                }}
                className="rounded-full bg-[#0B57D0] hover:bg-[#0842A0] text-white px-4 py-1.5 text-xs font-bold shadow-2xs transition-all cursor-pointer shrink-0"
              >
                {showDateBreakdown ? 'Hide Date Summary' : 'View'}
              </button>
            </div>
          </div>
        </div>

        {/* Optional Collapsible Date-Grouped Summary Box when clicking "View" */}
        {showDateBreakdown && (
          <div className="mb-6 rounded-2xl bg-[#F8FAFD] border border-[#D3E3FD] p-4 animate-in fade-in space-y-3">
            <div className="flex flex-wrap items-center justify-between gap-2">
              <span className="text-xs font-extrabold text-[#041E49]">
                📅 Noctis ConnectLn Unread Email Briefing ({dateGroups.length}{' '}
                {dateGroups.length === 1 ? 'date' : 'dates'})
              </span>
              <button
                type="button"
                onClick={() => setShowDateBreakdown(false)}
                className="text-xs font-bold text-slate-500 hover:text-slate-800 cursor-pointer"
              >
                Close ✕
              </button>
            </div>
            <div className="text-xs text-slate-800 leading-relaxed bg-white rounded-xl border border-blue-100 p-3">
              <MiniMarkdown
                text={
                  noctisBriefingText ||
                  dateGroups
                    .map(
                      (g) =>
                        `#### 📅 ${g.dateKey} (${g.items.length} ConnectLn messages)\n` +
                        g.items
                          .map((i) => `- **${i.thread.title}** (${i.timeOnly}): "${i.thread.lastMessage}"`)
                          .join('\n')
                    )
                    .join('\n\n')
                }
              />
            </div>
          </div>
        )}

        {/* 3. SUGGESTED TO-DOS SECTION (100% CONNECTLN THREADS & WORKSPACES) */}
        <div data-testid="noctis-suggested-todos-section" className="mb-4">
          <div className="flex flex-wrap items-center justify-between gap-2 mb-3">
            <div className="flex items-center gap-2">
              <h3 className="text-xs sm:text-sm font-bold text-slate-700">
                Suggested to-dos
              </h3>
              <span className="rounded-full bg-[#E8F0FE] text-[#1967D2] px-2.5 py-0.5 text-[11px] font-extrabold">
                {filteredTodos.length} ConnectLn actions
              </span>
            </div>
            {completedNoctisTodoIds.length > 0 && (
              <button
                type="button"
                onClick={onRestoreCompletedTodos}
                className="text-xs font-bold text-[#0B57D0] hover:underline cursor-pointer"
              >
                Restore {completedNoctisTodoIds.length} completed
              </button>
            )}
          </div>

          {/* ConnectLn Category Filter Pills */}
          <div className="flex items-center gap-1.5 overflow-x-auto no-scrollbar pb-2.5">
            {[
              'All',
              'Direct Messages & Peers',
              'Recruiters & Career Matrix',
              'Market & 35/30/35 Milestones',
              'PDF Studio & Forge Sign',
              'Forge Boards, Docs & Invoices',
              'Cybersecurity & Zero-Day CVEs',
              'Guilds, Pulse & 360 Universe',
            ].map((cat) => {
              const active = selectedTodoCategory === cat
              return (
                <button
                  key={cat}
                  type="button"
                  onClick={() => setSelectedTodoCategory(cat)}
                  className={`rounded-full px-3 py-1 text-[11px] font-bold whitespace-nowrap transition-colors cursor-pointer ${
                    active
                      ? 'bg-[#0B57D0] text-white shadow-2xs'
                      : 'bg-[#F0F4F9] hover:bg-[#E2ECF9] text-slate-700'
                  }`}
                >
                  {cat}
                </button>
              )
            })}
          </div>

          {visibleTodos.length === 0 ? (
            <div className="rounded-2xl bg-[#F0F4F9] p-6 text-center">
              <p className="text-sm font-bold text-slate-800 mb-1">
                All ConnectLn suggested to-dos in this category completed!
              </p>
              <button
                type="button"
                onClick={() => {
                  setSelectedTodoCategory('All')
                  onRestoreCompletedTodos()
                }}
                className="mt-2 rounded-full bg-[#0B57D0] text-white px-4 py-1.5 text-xs font-bold cursor-pointer"
              >
                Show All ConnectLn To-Dos
              </button>
            </div>
          ) : (
            <div className="space-y-1.5">
              {visibleTodos.map((item, idx) => {
                const isFirst = idx === 0
                const isLast = idx === visibleTodos.length - 1
                const roundedClass =
                  visibleTodos.length === 1
                    ? 'rounded-2xl'
                    : isFirst
                    ? 'rounded-t-2xl rounded-b-md'
                    : isLast
                    ? 'rounded-t-md rounded-b-2xl'
                    : 'rounded-md'

                return (
                  <div
                    key={item.id}
                    data-testid={`noctis-todo-card-${item.id}`}
                    className={`${roundedClass} bg-[#F0F4F9] hover:bg-[#E7EDF6] transition-colors px-5 py-4 flex flex-col sm:flex-row sm:items-center justify-between gap-4 relative`}
                  >
                    <div className="flex-1 min-w-0">
                      <div className="flex flex-wrap items-center gap-2 mb-1">
                        <h4 className="text-xs sm:text-[13.5px] font-bold text-slate-900">
                          {item.title}
                        </h4>
                        {item.isNewBadge && (
                          <span className="rounded-md bg-[#0B57D0] text-white px-1.5 py-0.2 text-[10px] font-bold">
                            New
                          </span>
                        )}
                        <span className="rounded-md bg-white/80 border border-slate-200/80 text-slate-600 px-2 py-0.5 text-[10px] font-semibold">
                          {item.category}
                        </span>
                      </div>

                      <p className="text-xs sm:text-[13px] text-slate-700 leading-relaxed">
                        {item.explanation}{' '}
                        {item.linkLabel && (
                          <button
                            type="button"
                            onClick={() => handleTriggerTodoAction(item)}
                            className="underline text-[#0B57D0] hover:text-[#0842A0] font-semibold cursor-pointer"
                          >
                            {item.linkLabel}
                          </button>
                        )}
                        .
                        <button
                          type="button"
                          onClick={() => setActiveTodoDetailModal(item)}
                          title={`Inspect ConnectLn source details (${item.sender} · ${item.dateStr})`}
                          className="inline-flex items-center gap-0.5 text-[11px] font-semibold text-slate-500 hover:text-[#0B57D0] ml-1.5 align-baseline cursor-pointer"
                        >
                          <span>🔗</span>
                          <span>{item.citationCount}</span>
                        </button>
                      </p>
                    </div>

                    {/* Right-side Action Pills */}
                    <div className="flex items-center gap-1.5 shrink-0">
                      <button
                        type="button"
                        onClick={() => handleTriggerTodoAction(item)}
                        className="inline-flex items-center gap-1.5 rounded-full bg-[#D3E3FD] hover:bg-[#C2E7FF] text-[#041E49] px-3.5 py-1.5 text-xs font-bold transition-colors cursor-pointer"
                      >
                        <span>
                          {item.actionType === 'reply'
                            ? '✏️'
                            : item.actionType === 'view'
                            ? '👁️'
                            : '🔗'}
                        </span>
                        <span>{item.actionCtaLabel}</span>
                      </button>

                      {/* Snooze Clock Icon */}
                      <button
                        type="button"
                        onClick={(e) => toggleSnoozeThread(item.id, e)}
                        title="Snooze to-do"
                        className="w-8 h-8 rounded-full hover:bg-slate-300/60 flex items-center justify-center text-slate-600 transition-colors cursor-pointer"
                      >
                        <svg
                          className="w-4 h-4"
                          viewBox="0 0 24 24"
                          fill="none"
                          stroke="currentColor"
                          strokeWidth={2}
                        >
                          <circle cx="12" cy="12" r="9" />
                          <polyline points="12 7 12 12 15 15" />
                        </svg>
                      </button>

                      {/* Mark Done Checkmark Icon */}
                      <button
                        type="button"
                        onClick={() => markNoctisTodoDone(item.id)}
                        title="Mark to-do complete"
                        className="w-8 h-8 rounded-full hover:bg-emerald-100 flex items-center justify-center text-slate-600 hover:text-emerald-700 transition-colors cursor-pointer"
                      >
                        <svg
                          className="w-4 h-4"
                          viewBox="0 0 24 24"
                          fill="none"
                          stroke="currentColor"
                          strokeWidth={2}
                        >
                          <polyline points="20 6 9 17 4 12" />
                        </svg>
                      </button>

                      {/* 3-Dots More Menu */}
                      <div className="relative">
                        <button
                          type="button"
                          onClick={() =>
                            setOpenMenuThreadId((prev) =>
                              prev === item.id ? null : item.id
                            )
                          }
                          title="More actions"
                          className="w-8 h-8 rounded-full hover:bg-slate-300/60 flex items-center justify-center text-slate-600 font-bold text-sm transition-colors cursor-pointer"
                        >
                          ⋮
                        </button>

                        {openMenuThreadId === item.id && (
                          <div className="absolute right-0 top-9 z-30 w-52 rounded-xl bg-white border border-slate-200 shadow-lg py-1 text-xs text-slate-800">
                            <button
                              type="button"
                              onClick={() => {
                                askFromTopicsCard(
                                  `Give me a full ConnectLn breakdown and recommended response for: "${item.title}" — ${item.explanation}`
                                )
                                setOpenMenuThreadId(null)
                              }}
                              className="w-full text-left px-3 py-2 hover:bg-slate-100 font-semibold"
                            >
                              ✨ Ask Noctis AI About This
                            </button>
                            <button
                              type="button"
                              onClick={() => {
                                handleTriggerTodoAction(item)
                                setOpenMenuThreadId(null)
                              }}
                              className="w-full text-left px-3 py-2 hover:bg-slate-100"
                            >
                              📬 Open in ConnectLn
                            </button>
                            <button
                              type="button"
                              onClick={() => {
                                markNoctisTodoDone(item.id)
                                setOpenMenuThreadId(null)
                              }}
                              className="w-full text-left px-3 py-2 hover:bg-slate-100 text-emerald-700"
                            >
                              ✓ Mark To-Do Done
                            </button>
                          </div>
                        )}
                      </div>
                    </div>
                  </div>
                )
              })}
            </div>
          )}

          {filteredTodos.length > 6 && (
            <button
              type="button"
              onClick={() => setShowAllTodos((prev) => !prev)}
              className="mt-3 inline-flex items-center gap-2 text-xs font-semibold text-slate-700 hover:text-slate-950 px-2 py-1 rounded-lg hover:bg-slate-100 transition-colors cursor-pointer"
            >
              <span>{showAllTodos ? '⌃' : '⌄'}</span>
              <span>
                {showAllTodos
                  ? 'Show compact view (top 6)'
                  : `Show ${hiddenTodoCount} more ConnectLn to-dos`}
              </span>
            </button>
          )}
        </div>
      </div>

      {/* 4. SCALLOPED WAVY DIVIDER + "TOPICS TO CATCH UP ON" SECTION (100% CONNECTLN DOMAINS & LIVE THREADS) */}
      <div data-testid="noctis-topics-to-catch-up-section" className="w-full mt-2">
        <div className="w-full overflow-hidden leading-none">
          <svg
            viewBox="0 0 1200 28"
            preserveAspectRatio="none"
            className="w-full h-5 text-[#F3F6FC] fill-current block"
          >
            <path d="M0,28 L0,14 Q30,0 60,14 T120,14 T180,14 T240,14 T300,14 T360,14 T420,14 T480,14 T540,14 T600,14 T660,14 T720,14 T780,14 T840,14 T900,14 T960,14 T1020,14 T1080,14 T1140,14 T1200,14 L1200,28 Z" />
          </svg>
        </div>

        <div className="bg-[#F3F6FC] px-6 sm:px-10 pt-4 pb-10">
          <div className="max-w-4xl mx-auto">
            <div className="flex items-center justify-between mb-3">
              <h3 className="text-xs sm:text-sm font-bold text-slate-700">
                Topics to catch up on
              </h3>
              {dismissedTopicIds.length > 0 && (
                <button
                  type="button"
                  onClick={() => setDismissedTopicIds([])}
                  className="text-xs font-bold text-[#0B57D0] hover:underline cursor-pointer"
                >
                  Restore {dismissedTopicIds.length} caught-up topics
                </button>
              )}
            </div>

            {/* 7 COMPREHENSIVE CONNECTLN TOPIC CARDS */}
            <div className="grid grid-cols-1 md:grid-cols-2 gap-3.5 mb-5">
              {connectLnCatchUpTopics
                .filter((t) => !dismissedTopicIds.includes(t.id))
                .map((topic) => (
                  <div
                    key={topic.id}
                    data-testid={`noctis-catchup-topic-${topic.id}`}
                    className="rounded-2xl bg-white border border-slate-200/90 p-5 shadow-2xs flex flex-col justify-between space-y-3.5 hover:border-blue-300 transition-all"
                  >
                    <div className="space-y-2.5">
                      <div className="flex items-center justify-between gap-2">
                        <div className="flex items-center gap-2.5">
                          <span className="w-7 h-7 rounded-lg bg-[#E8F0FE] flex items-center justify-center text-base shrink-0">
                            {topic.icon}
                          </span>
                          <h4 className="text-sm font-extrabold text-slate-900">
                            {topic.title}
                          </h4>
                        </div>
                        <div className="flex items-center gap-1 text-slate-500">
                          <button
                            type="button"
                            onClick={() =>
                              askFromTopicsCard(
                                `Provide a comprehensive ConnectLn briefing and action plan for ${topic.title}: ${topic.summary}`
                              )
                            }
                            className="rounded-full bg-[#D3E3FD] hover:bg-[#C2E7FF] text-[#041E49] px-2.5 py-1 text-[10.5px] font-bold transition-colors cursor-pointer"
                          >
                            ✨ Ask Noctis
                          </button>
                          <button
                            type="button"
                            onClick={() =>
                              setDismissedTopicIds((p) => [...p, topic.id])
                            }
                            title="Mark topic caught up"
                            className="w-7 h-7 rounded-full hover:bg-slate-100 flex items-center justify-center cursor-pointer"
                          >
                            ✓
                          </button>
                        </div>
                      </div>

                      <p className="text-xs sm:text-[13.5px] font-semibold text-slate-800 leading-relaxed bg-[#F8FAFD] border border-[#E2ECF9] rounded-xl p-3">
                        {topic.summary}
                      </p>

                      <div className="space-y-2 pt-1">
                        {topic.bulletDetails.map((b, bIdx) => (
                          <div
                            key={bIdx}
                            onClick={() => {
                              if (b.threadId) {
                                onOpenThread(b.threadId)
                              } else if (b.targetHref && typeof window !== 'undefined') {
                                window.location.href = b.targetHref
                              } else {
                                askFromTopicsCard(b.actionPrompt)
                              }
                            }}
                            className="rounded-xl border border-slate-100 hover:border-blue-200 hover:bg-blue-50/30 p-2.5 transition-colors cursor-pointer"
                          >
                            <div className="flex items-center justify-between gap-2 mb-0.5">
                              <span className="text-xs font-bold text-slate-900">
                                {b.sender}
                              </span>
                              <span className="text-[10px] font-bold text-[#0B57D0] shrink-0">
                                {b.timeLabel}
                              </span>
                            </div>
                            <p className="text-[11.5px] text-slate-600 leading-snug">
                              {b.detail}
                            </p>
                          </div>
                        ))}
                      </div>
                    </div>
                  </div>
                ))}
            </div>

            {/* DYNAMIC TOPIC CARDS FROM REAL CONNECTLN MAILBOX THREADS */}
            <div className="space-y-4">
              {noctisTopics
                .filter(
                  (topic) =>
                    topic.items.length > 0 && !dismissedTopicIds.includes(topic.id)
                )
                .map((topic) => (
                  <div
                    key={topic.id}
                    className="rounded-2xl bg-white border border-slate-200/80 p-5 shadow-2xs"
                  >
                    <div className="flex items-center justify-between mb-3.5">
                      <div className="flex items-center gap-2.5">
                        <span className="w-6 h-6 rounded-md bg-blue-50 flex items-center justify-center text-sm">
                          {topic.icon}
                        </span>
                        <h4 className="text-xs sm:text-sm font-bold text-slate-900">
                          {topic.title}
                        </h4>
                      </div>
                      <button
                        type="button"
                        onClick={() =>
                          setDismissedTopicIds((p) => [...p, topic.id])
                        }
                        title="Mark topic caught up"
                        className="w-7 h-7 rounded-full hover:bg-slate-100 flex items-center justify-center cursor-pointer text-slate-500"
                      >
                        ✓
                      </button>
                    </div>

                    <div className="space-y-3.5 text-xs sm:text-[13px] text-slate-700 leading-relaxed">
                      {topic.items.slice(0, 3).map((t) => {
                        const senderShort = t.title.split('(')[0].trim()
                        return (
                          <div
                            key={t.id}
                            onClick={() => onOpenThread(t.id)}
                            className="flex flex-col sm:flex-row sm:items-start justify-between gap-3 cursor-pointer group"
                          >
                            <p className="flex-1">
                              <strong className="text-slate-900 group-hover:text-[#0B57D0] transition-colors">
                                {senderShort}
                              </strong>{' '}
                              — {t.subtitle}: &ldquo;{t.lastMessage}&rdquo;. Click to open the{' '}
                              <span className="underline text-slate-800 group-hover:text-[#0B57D0]">
                                ConnectLn conversation thread
                              </span>
                              .{' '}
                              <span className="inline-flex items-center gap-0.5 text-[11px] text-slate-500 ml-1">
                                🔗 {(t.messages || []).length || 1}
                              </span>
                            </p>
                            <span className="text-[11px] text-slate-500 shrink-0">
                              {t.lastMessageTime || 'Recent'}
                            </span>
                          </div>
                        )
                      })}
                    </div>
                  </div>
                ))}
            </div>
          </div>
        </div>
      </div>

      {/* Interactive ConnectLn To-Do Detail Modal */}
      {activeTodoDetailModal && (
        <div
          role="dialog"
          aria-label="ConnectLn Noctis To-Do Dossier"
          className="fixed inset-0 z-50 bg-slate-950/60 backdrop-blur-xs flex items-center justify-center p-4"
        >
          <div className="bg-white rounded-2xl border border-slate-200 max-w-xl w-full p-5 shadow-2xl space-y-4 text-xs">
            <div className="flex items-start justify-between gap-3 border-b border-slate-200 pb-3">
              <div>
                <span className="rounded-md bg-[#E8F0FE] text-[#1967D2] px-2 py-0.5 text-[10px] font-extrabold uppercase">
                  {activeTodoDetailModal.category}
                </span>
                <h3 className="text-base font-black text-slate-900 mt-1">
                  {activeTodoDetailModal.title}
                </h3>
                <p className="text-[11px] text-slate-500 mt-0.5">
                  Source: <strong>{activeTodoDetailModal.sender}</strong> ·{' '}
                  {activeTodoDetailModal.dateStr}
                </p>
              </div>
              <button
                type="button"
                onClick={() => setActiveTodoDetailModal(null)}
                className="text-slate-400 hover:text-slate-700 font-bold text-sm cursor-pointer"
              >
                ✕
              </button>
            </div>

            <div className="rounded-xl bg-[#F8FAFD] border border-[#D3E3FD] p-3.5 text-xs sm:text-sm text-slate-800 leading-relaxed">
              {activeTodoDetailModal.explanation} {activeTodoDetailModal.linkLabel}.
            </div>

            {activeTodoDetailModal.prefillReply && (
              <div className="rounded-xl border border-emerald-200 bg-emerald-50/70 p-3 space-y-1.5">
                <p className="text-[11px] font-extrabold text-emerald-950">
                  ✨ Noctis Suggested ConnectLn Reply:
                </p>
                <p className="text-xs text-slate-700 italic">
                  &ldquo;{activeTodoDetailModal.prefillReply}&rdquo;
                </p>
              </div>
            )}

            <div className="flex flex-wrap items-center justify-between gap-2 pt-2 border-t border-slate-200">
              <button
                type="button"
                onClick={() => {
                  markNoctisTodoDone(activeTodoDetailModal.id)
                  setActiveTodoDetailModal(null)
                }}
                className="rounded-xl border border-emerald-300 bg-emerald-50 hover:bg-emerald-100 text-emerald-900 px-3.5 py-2 text-xs font-extrabold cursor-pointer"
              >
                ✓ Mark Completed
              </button>
              <div className="flex items-center gap-2">
                <button
                  type="button"
                  onClick={() => {
                    const item = activeTodoDetailModal
                    setActiveTodoDetailModal(null)
                    askFromTopicsCard(
                      `Provide full ConnectLn details and next steps for "${item.title}": ${item.explanation}`
                    )
                  }}
                  className="rounded-xl bg-[#0B57D0] hover:bg-[#0842A0] text-white px-4 py-2 text-xs font-extrabold cursor-pointer"
                >
                  ✨ Ask Noctis AI
                </button>
                {(activeTodoDetailModal.targetHref || activeTodoDetailModal.threadId) && (
                  <button
                    type="button"
                    onClick={() => {
                      const item = activeTodoDetailModal
                      setActiveTodoDetailModal(null)
                      handleTriggerTodoAction(item)
                    }}
                    className="rounded-xl bg-slate-900 hover:bg-slate-800 text-white px-4 py-2 text-xs font-extrabold cursor-pointer"
                  >
                    {activeTodoDetailModal.actionCtaLabel} →
                  </button>
                )}
              </div>
            </div>
          </div>
        </div>
      )}

      {/* Zero-Day / CVE Dossier Inspector Modal */}
      <CveIntelDossierModal
        record={selectedZeroDayCve}
        onClose={() => setSelectedZeroDayCve(null)}
      />
    </div>
  )
}
