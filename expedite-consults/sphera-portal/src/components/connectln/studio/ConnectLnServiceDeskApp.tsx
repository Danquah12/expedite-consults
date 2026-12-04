"use client"

import React, { useEffect, useMemo, useState } from "react"
import {
  AlertTriangle,
  BookOpen,
  CheckCircle2,
  Clock,
  Kanban,
  LifeBuoy,
  Plus,
  Search,
  ShieldCheck,
  SlidersHorizontal,
  UserCheck,
  X,
} from "lucide-react"
import type { UserProfile } from "@/lib/connectln-data"

export type ServiceTicketKind = "incident" | "service_request" | "change_request"
export type ServicePriority = "P1-Critical" | "P2-High" | "P3-Moderate" | "P4-Low"
export type ServiceTicketStatus = "New" | "Assigned" | "In Progress" | "Pending" | "Resolved"

export interface ConnectLnServiceTicket {
  id: string
  number: string
  kind: ServiceTicketKind
  title: string
  description: string
  category: string
  priority: ServicePriority
  status: ServiceTicketStatus
  requester: string
  assignee: string
  slaTargetHours: number
  createdAt: string
  resolutionNote?: string
}

const STORAGE_KEY = "connectln_service_desk_tickets_v1"

const DEFAULT_TICKETS: ConnectLnServiceTicket[] = [
  {
    id: "srv_inc_1001",
    number: "INC-001042",
    kind: "incident",
    title: "Production SSO OIDC token refresh intermittent latency",
    description:
      "Enterprise tenants in US-East reported occasional 4s token verification spikes during morning peak login window.",
    category: "Identity & Security",
    priority: "P1-Critical",
    status: "In Progress",
    requester: "Elena Vance",
    assignee: "SRE Identity Desk",
    slaTargetHours: 1,
    createdAt: "24m ago",
  },
  {
    id: "srv_req_2041",
    number: "REQ-002089",
    kind: "service_request",
    title: "Provision GovCon CMMC 2.0 compliance sandbox workspace",
    description:
      "New federal proposal team requires isolated document vault, NIST 800-171 audit logging, and 6 licensed seats.",
    category: "Workspace Provisioning",
    priority: "P2-High",
    status: "Assigned",
    requester: "Marcus Vance",
    assignee: "Enterprise Ops Team",
    slaTargetHours: 4,
    createdAt: "1h ago",
  },
  {
    id: "srv_chg_3012",
    number: "CHG-003017",
    kind: "change_request",
    title: "Scheduled Zero-Downtime Database Index & CDN Cache Policy Rollout",
    description:
      "Standard change approved by CAB to add composite feed-ranking indexes with automated rollback checkpoints.",
    category: "Infrastructure Change",
    priority: "P3-Moderate",
    status: "Pending",
    requester: "Platform Engineering",
    assignee: "Change Advisory Board",
    slaTargetHours: 24,
    createdAt: "3h ago",
  },
  {
    id: "srv_req_2048",
    number: "REQ-002094",
    kind: "service_request",
    title: "Onboard new clinical nursing contractor group (12 accounts)",
    description:
      "Bulk role-based access onboarding with HIPAA acknowledgement, shift calendar sync, and ConnectLn ID badges.",
    category: "HR & Access Onboarding",
    priority: "P3-Moderate",
    status: "Resolved",
    requester: "Dr. Amara Okafor",
    assignee: "IAM Provisioning",
    slaTargetHours: 8,
    createdAt: "Yesterday",
    resolutionNote: "All 12 accounts provisioned with verified role claims and audit trail logged.",
  },
]

const KNOWLEDGE_RUNBOOKS = [
  {
    id: "kb_1",
    code: "KB-00112",
    title: "Zero-Trust Incident Triage & P1 Escalation Runbook",
    category: "Security & Incident Response",
    readMin: "4 min",
    summary:
      "Standard operating procedure for verifying scope, isolating affected credentials, notifying stakeholders within 15 minutes, and capturing immutable audit logs.",
  },
  {
    id: "kb_2",
    code: "KB-00118",
    title: "Automated Employee Onboarding & Role-Based Provisioning",
    category: "HR & Access Onboarding",
    readMin: "3 min",
    summary:
      "Checklist for provisioning ConnectLn Workspace accounts, Teams calendars, Boards access, and compliance attestations in a single service request.",
  },
  {
    id: "kb_3",
    code: "KB-00125",
    title: "Change Advisory Board (CAB) Pre-Flight Risk Checklist",
    category: "Change Management",
    readMin: "5 min",
    summary:
      "Required rollback verification, canary telemetry thresholds, and maintenance window sign-off rules for P2/P3 production changes.",
  },
]

interface ConnectLnServiceDeskAppProps {
  user: UserProfile
  onEscalateToBoards?: () => void
}

export function ConnectLnServiceDeskApp({
  user,
  onEscalateToBoards,
}: ConnectLnServiceDeskAppProps) {
  const [tickets, setTickets] = useState<ConnectLnServiceTicket[]>(DEFAULT_TICKETS)
  const [activeQueue, setActiveQueue] = useState<"all" | ServiceTicketKind | "kb">("all")
  const [statusFilter, setStatusFilter] = useState<"all" | ServiceTicketStatus>("all")
  const [searchQuery, setSearchQuery] = useState("")
  const [selectedId, setSelectedId] = useState<string>(DEFAULT_TICKETS[0].id)
  const [showNewModal, setShowNewModal] = useState(false)
  const [toast, setToast] = useState<string | null>(null)

  // New ticket form state
  const [newKind, setNewKind] = useState<ServiceTicketKind>("incident")
  const [newTitle, setNewTitle] = useState("")
  const [newDesc, setNewDesc] = useState("")
  const [newCategory, setNewCategory] = useState("IT & Workspace Support")
  const [newPriority, setNewPriority] = useState<ServicePriority>("P2-High")

  useEffect(() => {
    try {
      const saved = localStorage.getItem(STORAGE_KEY)
      if (saved) {
        const parsed = JSON.parse(saved)
        if (Array.isArray(parsed) && parsed.length > 0) {
          setTickets(parsed)
          setSelectedId(parsed[0].id)
        }
      }
    } catch {}
  }, [])

  const persistTickets = (next: ConnectLnServiceTicket[]) => {
    setTickets(next)
    try {
      localStorage.setItem(STORAGE_KEY, JSON.stringify(next))
    } catch {}
  }

  const notify = (msg: string) => {
    setToast(msg)
    window.setTimeout(() => setToast(null), 3200)
  }

  const filteredTickets = useMemo(() => {
    const q = searchQuery.trim().toLowerCase()
    return tickets.filter((t) => {
      if (activeQueue !== "all" && activeQueue !== "kb" && t.kind !== activeQueue) return false
      if (statusFilter !== "all" && t.status !== statusFilter) return false
      if (!q) return true
      return (
        t.number.toLowerCase().includes(q) ||
        t.title.toLowerCase().includes(q) ||
        t.category.toLowerCase().includes(q) ||
        t.assignee.toLowerCase().includes(q)
      )
    })
  }, [tickets, activeQueue, statusFilter, searchQuery])

  const selectedTicket = useMemo(
    () => tickets.find((t) => t.id === selectedId) || filteredTickets[0] || null,
    [tickets, selectedId, filteredTickets]
  )

  const stats = useMemo(() => {
    const open = tickets.filter((t) => t.status !== "Resolved").length
    const critical = tickets.filter(
      (t) => t.priority === "P1-Critical" && t.status !== "Resolved"
    ).length
    const resolved = tickets.filter((t) => t.status === "Resolved").length
    return { open, critical, resolved, total: tickets.length }
  }, [tickets])

  const handleCreateTicket = (e: React.FormEvent) => {
    e.preventDefault()
    if (!newTitle.trim()) return
    const prefix =
      newKind === "incident" ? "INC" : newKind === "change_request" ? "CHG" : "REQ"
    const num = `${prefix}-${String(1050 + tickets.length).padStart(6, "0")}`
    const sla =
      newPriority === "P1-Critical"
        ? 1
        : newPriority === "P2-High"
        ? 4
        : newPriority === "P3-Moderate"
        ? 12
        : 24
    const created: ConnectLnServiceTicket = {
      id: `srv_${Date.now()}`,
      number: num,
      kind: newKind,
      title: newTitle.trim(),
      description: newDesc.trim() || "Submitted via ConnectLn Enterprise Service Desk.",
      category: newCategory,
      priority: newPriority,
      status: "New",
      requester: user?.name || "ConnectLn Member",
      assignee: "Service Desk Triage",
      slaTargetHours: sla,
      createdAt: "Just now",
    }
    const next = [created, ...tickets]
    persistTickets(next)
    setSelectedId(created.id)
    setActiveQueue("all")
    setNewTitle("")
    setNewDesc("")
    setShowNewModal(false)
    notify(`✓ Created ${created.number} (${created.priority})`)
  }

  const updateTicketStatus = (ticketId: string, nextStatus: ServiceTicketStatus) => {
    const next = tickets.map((t) =>
      t.id === ticketId
        ? {
            ...t,
            status: nextStatus,
            assignee:
              nextStatus === "In Progress" && t.assignee === "Service Desk Triage"
                ? user?.name || "Assigned Engineer"
                : t.assignee,
            resolutionNote:
              nextStatus === "Resolved" && !t.resolutionNote
                ? `Resolved by ${user?.name || "Service Desk"} with SLA met.`
                : t.resolutionNote,
          }
        : t
    )
    persistTickets(next)
    notify(`✓ Updated status to ${nextStatus}`)
  }

  const priorityBadge = (p: ServicePriority) => {
    if (p === "P1-Critical")
      return "bg-red-50 text-red-700 border-red-200 dark:bg-red-950/50 dark:text-red-300 dark:border-red-900"
    if (p === "P2-High")
      return "bg-amber-50 text-amber-700 border-amber-200 dark:bg-amber-950/50 dark:text-amber-300 dark:border-amber-900"
    if (p === "P3-Moderate")
      return "bg-sky-50 text-[#0A66C2] border-sky-200 dark:bg-sky-950/40 dark:text-sky-300 dark:border-sky-900"
    return "bg-zinc-100 text-zinc-600 border-zinc-200 dark:bg-zinc-800 dark:text-zinc-300 dark:border-zinc-700"
  }

  const statusBadge = (s: ServiceTicketStatus) => {
    if (s === "Resolved")
      return "bg-emerald-50 text-emerald-700 dark:bg-emerald-950/50 dark:text-emerald-300"
    if (s === "In Progress")
      return "bg-blue-50 text-[#0A66C2] dark:bg-blue-950/50 dark:text-sky-300"
    if (s === "Pending")
      return "bg-amber-50 text-amber-700 dark:bg-amber-950/50 dark:text-amber-300"
    return "bg-zinc-100 text-zinc-700 dark:bg-zinc-800 dark:text-zinc-300"
  }

  return (
    <div
      data-testid="connectln-service-desk-app"
      className="rounded-2xl border border-[#E7E2DA] dark:border-zinc-800 bg-white dark:bg-zinc-900 shadow-xs overflow-hidden"
    >
      {/* Top Bar */}
      <div className="flex flex-wrap items-center justify-between gap-3 px-5 py-4 border-b border-zinc-200 dark:border-zinc-800 bg-zinc-50/70 dark:bg-zinc-950/60">
        <div className="flex items-center gap-3 min-w-0">
          <div className="h-10 w-10 rounded-xl bg-teal-600 text-white flex items-center justify-center shrink-0 shadow-xs">
            <LifeBuoy className="h-5 w-5" />
          </div>
          <div className="min-w-0">
            <div className="flex items-center gap-2 flex-wrap">
              <h2 className="text-base font-bold text-zinc-900 dark:text-zinc-100">
                ConnectLn Service Desk
              </h2>
              <span className="rounded-full bg-teal-50 dark:bg-teal-950/50 border border-teal-200 dark:border-teal-800 px-2 py-0.5 text-[10px] font-bold text-teal-700 dark:text-teal-300">
                Enterprise Service Management (ITSM)
              </span>
            </div>
            <p className="text-xs text-zinc-500 dark:text-zinc-400">
              Incidents, Service Requests, Change Control &amp; SLA Workflows
            </p>
          </div>
        </div>

        <div className="flex items-center gap-2 flex-wrap">
          {toast && (
            <span className="rounded-full bg-emerald-50 dark:bg-emerald-950/50 border border-emerald-200 dark:border-emerald-800 px-3 py-1 text-xs font-semibold text-emerald-700 dark:text-emerald-300">
              {toast}
            </span>
          )}
          <button
            type="button"
            data-testid="service-desk-new-ticket-btn"
            onClick={() => setShowNewModal(true)}
            className="inline-flex items-center gap-1.5 rounded-xl bg-[#0A66C2] hover:bg-[#004182] px-3.5 py-2 text-xs font-bold text-white shadow-xs cursor-pointer"
          >
            <Plus className="h-3.5 w-3.5" />
            <span>New Ticket</span>
          </button>
        </div>
      </div>

      {/* Compact Metrics + Queue Tabs */}
      <div className="px-5 py-3 border-b border-zinc-200 dark:border-zinc-800 flex flex-wrap items-center justify-between gap-3">
        <div className="flex items-center gap-1.5 overflow-x-auto">
          {(
            [
              { id: "all", label: `All Queues (${stats.total})` },
              { id: "incident", label: "Incidents" },
              { id: "service_request", label: "Service Requests" },
              { id: "change_request", label: "Changes" },
              { id: "kb", label: "Runbooks & KB" },
            ] as const
          ).map((tab) => (
            <button
              key={tab.id}
              type="button"
              onClick={() => setActiveQueue(tab.id)}
              className={`rounded-lg px-3 py-1.5 text-xs font-semibold whitespace-nowrap transition-colors cursor-pointer ${
                activeQueue === tab.id
                  ? "bg-zinc-900 text-white dark:bg-zinc-100 dark:text-zinc-900"
                  : "text-zinc-600 dark:text-zinc-300 hover:bg-zinc-100 dark:hover:bg-zinc-800"
              }`}
            >
              {tab.label}
            </button>
          ))}
        </div>

        <div className="flex items-center gap-3 text-xs">
          <span className="inline-flex items-center gap-1 font-semibold text-zinc-700 dark:text-zinc-300">
            <Clock className="h-3.5 w-3.5 text-[#0A66C2]" />
            {stats.open} Open
          </span>
          <span className="inline-flex items-center gap-1 font-semibold text-red-600 dark:text-red-400">
            <AlertTriangle className="h-3.5 w-3.5" />
            {stats.critical} P1
          </span>
          <span className="inline-flex items-center gap-1 font-semibold text-emerald-600 dark:text-emerald-400">
            <CheckCircle2 className="h-3.5 w-3.5" />
            {stats.resolved} Resolved
          </span>
        </div>
      </div>

      {/* Body: Knowledge Base OR Split Ticket Queue + Inspector */}
      {activeQueue === "kb" ? (
        <div className="p-5 grid grid-cols-1 md:grid-cols-3 gap-4">
          {KNOWLEDGE_RUNBOOKS.map((kb) => (
            <div
              key={kb.id}
              className="rounded-xl border border-zinc-200 dark:border-zinc-800 bg-zinc-50/50 dark:bg-zinc-950/40 p-4 space-y-2"
            >
              <div className="flex items-center justify-between text-[11px] font-mono text-zinc-500">
                <span className="font-bold text-[#0A66C2]">{kb.code}</span>
                <span>{kb.readMin} read</span>
              </div>
              <h3 className="text-sm font-bold text-zinc-900 dark:text-zinc-100 flex items-start gap-1.5">
                <BookOpen className="h-4 w-4 text-teal-600 shrink-0 mt-0.5" />
                <span>{kb.title}</span>
              </h3>
              <p className="text-xs text-zinc-600 dark:text-zinc-400 leading-relaxed">
                {kb.summary}
              </p>
              <span className="inline-block rounded-full bg-white dark:bg-zinc-900 border border-zinc-200 dark:border-zinc-700 px-2.5 py-0.5 text-[10px] font-semibold text-zinc-600 dark:text-zinc-300">
                {kb.category}
              </span>
            </div>
          ))}
        </div>
      ) : (
        <div className="grid grid-cols-1 lg:grid-cols-12 min-h-[420px]">
          {/* Left Queue List */}
          <div className="lg:col-span-5 border-b lg:border-b-0 lg:border-r border-zinc-200 dark:border-zinc-800 flex flex-col">
            <div className="p-3 border-b border-zinc-100 dark:border-zinc-800 flex items-center gap-2">
              <div className="relative flex-1">
                <Search className="h-3.5 w-3.5 text-zinc-400 absolute left-2.5 top-1/2 -translate-y-1/2" />
                <input
                  type="text"
                  value={searchQuery}
                  onChange={(e) => setSearchQuery(e.target.value)}
                  placeholder="Search INC, REQ, CHG or category..."
                  className="w-full rounded-lg border border-zinc-200 dark:border-zinc-700 bg-zinc-50 dark:bg-zinc-950 pl-8 pr-2.5 py-1.5 text-xs focus:outline-none focus:border-[#0A66C2]"
                />
              </div>
              <select
                aria-label="Filter ticket status"
                value={statusFilter}
                onChange={(e) => setStatusFilter(e.target.value as any)}
                className="rounded-lg border border-zinc-200 dark:border-zinc-700 bg-white dark:bg-zinc-900 px-2 py-1.5 text-xs text-zinc-700 dark:text-zinc-200"
              >
                <option value="all">All Status</option>
                <option value="New">New</option>
                <option value="Assigned">Assigned</option>
                <option value="In Progress">In Progress</option>
                <option value="Pending">Pending</option>
                <option value="Resolved">Resolved</option>
              </select>
            </div>

            <div className="divide-y divide-zinc-100 dark:divide-zinc-800/80 overflow-y-auto max-h-[460px]">
              {filteredTickets.map((t) => {
                const isSelected = selectedTicket?.id === t.id
                return (
                  <button
                    key={t.id}
                    type="button"
                    onClick={() => setSelectedId(t.id)}
                    className={`w-full text-left p-3.5 transition-colors cursor-pointer ${
                      isSelected
                        ? "bg-blue-50/70 dark:bg-blue-950/30"
                        : "hover:bg-zinc-50 dark:hover:bg-zinc-800/50"
                    }`}
                  >
                    <div className="flex items-center justify-between gap-2 mb-1">
                      <span className="font-mono text-[11px] font-bold text-[#0A66C2] dark:text-sky-400">
                        {t.number}
                      </span>
                      <span
                        className={`rounded-full border px-2 py-0.5 text-[10px] font-bold ${priorityBadge(
                          t.priority
                        )}`}
                      >
                        {t.priority}
                      </span>
                    </div>
                    <p className="text-xs font-bold text-zinc-900 dark:text-zinc-100 line-clamp-1">
                      {t.title}
                    </p>
                    <div className="mt-1.5 flex items-center justify-between text-[11px] text-zinc-500">
                      <span className={`rounded px-1.5 py-0.5 font-semibold ${statusBadge(t.status)}`}>
                        {t.status}
                      </span>
                      <span>
                        SLA {t.slaTargetHours}h · {t.createdAt}
                      </span>
                    </div>
                  </button>
                )
              })}
            </div>
          </div>

          {/* Right Ticket Inspector */}
          <div className="lg:col-span-7 p-5 flex flex-col justify-between gap-4">
            {selectedTicket ? (
              <>
                <div className="space-y-4">
                  <div className="flex flex-wrap items-center justify-between gap-2">
                    <div className="flex items-center gap-2">
                      <span className="font-mono text-xs font-extrabold text-[#0A66C2]">
                        {selectedTicket.number}
                      </span>
                      <span
                        className={`rounded-full border px-2.5 py-0.5 text-[11px] font-bold ${priorityBadge(
                          selectedTicket.priority
                        )}`}
                      >
                        {selectedTicket.priority}
                      </span>
                      <span
                        className={`rounded-full px-2.5 py-0.5 text-[11px] font-bold ${statusBadge(
                          selectedTicket.status
                        )}`}
                      >
                        {selectedTicket.status}
                      </span>
                    </div>
                    <span className="text-xs text-zinc-500 flex items-center gap-1">
                      <ShieldCheck className="h-3.5 w-3.5 text-teal-600" />
                      SLA Target: {selectedTicket.slaTargetHours}h
                    </span>
                  </div>

                  <div>
                    <h3 className="text-base font-bold text-zinc-900 dark:text-zinc-100">
                      {selectedTicket.title}
                    </h3>
                    <p className="mt-1.5 text-xs text-zinc-600 dark:text-zinc-300 leading-relaxed">
                      {selectedTicket.description}
                    </p>
                  </div>

                  <div className="grid grid-cols-2 sm:grid-cols-3 gap-3 rounded-xl border border-zinc-200 dark:border-zinc-800 bg-zinc-50/70 dark:bg-zinc-950/40 p-3 text-xs">
                    <div>
                      <span className="text-[10px] font-bold uppercase text-zinc-400 block">
                        Category
                      </span>
                      <span className="font-semibold text-zinc-800 dark:text-zinc-200">
                        {selectedTicket.category}
                      </span>
                    </div>
                    <div>
                      <span className="text-[10px] font-bold uppercase text-zinc-400 block">
                        Requester
                      </span>
                      <span className="font-semibold text-zinc-800 dark:text-zinc-200">
                        {selectedTicket.requester}
                      </span>
                    </div>
                    <div>
                      <span className="text-[10px] font-bold uppercase text-zinc-400 block">
                        Assigned Desk
                      </span>
                      <span className="font-semibold text-zinc-800 dark:text-zinc-200 flex items-center gap-1">
                        <UserCheck className="h-3 w-3 text-teal-600" />
                        {selectedTicket.assignee}
                      </span>
                    </div>
                  </div>

                  {selectedTicket.resolutionNote && (
                    <div className="rounded-xl border border-emerald-200 dark:border-emerald-900/60 bg-emerald-50/60 dark:bg-emerald-950/30 p-3 text-xs text-emerald-800 dark:text-emerald-200">
                      <strong>Resolution Summary:</strong> {selectedTicket.resolutionNote}
                    </div>
                  )}
                </div>

                {/* Workflow Action Bar */}
                <div className="pt-4 border-t border-zinc-200 dark:border-zinc-800 flex flex-wrap items-center justify-between gap-2">
                  <div className="flex items-center gap-1.5 flex-wrap">
                    <SlidersHorizontal className="h-3.5 w-3.5 text-zinc-400 mr-1" />
                    {(["Assigned", "In Progress", "Pending", "Resolved"] as ServiceTicketStatus[]).map(
                      (st) => (
                        <button
                          key={st}
                          type="button"
                          onClick={() => updateTicketStatus(selectedTicket.id, st)}
                          className={`rounded-lg px-2.5 py-1.5 text-xs font-semibold transition-colors cursor-pointer ${
                            selectedTicket.status === st
                              ? "bg-[#0A66C2] text-white"
                              : "border border-zinc-200 dark:border-zinc-700 text-zinc-700 dark:text-zinc-200 hover:bg-zinc-100 dark:hover:bg-zinc-800"
                          }`}
                        >
                          {st}
                        </button>
                      )
                    )}
                  </div>
                  {onEscalateToBoards && (
                    <button
                      type="button"
                      onClick={onEscalateToBoards}
                      className="inline-flex items-center gap-1.5 rounded-lg border border-amber-300 dark:border-amber-800 bg-amber-50/80 dark:bg-amber-950/30 px-3 py-1.5 text-xs font-bold text-amber-800 dark:text-amber-200 hover:bg-amber-100 cursor-pointer"
                    >
                      <Kanban className="h-3.5 w-3.5" />
                      <span>Link to Kanban Board</span>
                    </button>
                  )}
                </div>
              </>
            ) : (
              <div className="text-center py-12 text-xs text-zinc-500">
                Select a ticket to inspect workflow &amp; SLA controls.
              </div>
            )}
          </div>
        </div>
      )}

      {/* Create Ticket Modal */}
      {showNewModal && (
        <div
          className="fixed inset-0 z-[130] flex items-center justify-center bg-black/50 backdrop-blur-xs p-4"
          onClick={() => setShowNewModal(false)}
        >
          <form
            onSubmit={handleCreateTicket}
            onClick={(e) => e.stopPropagation()}
            className="w-full max-w-md rounded-2xl border border-zinc-200 dark:border-zinc-800 bg-white dark:bg-zinc-950 p-5 shadow-2xl space-y-3.5"
          >
            <div className="flex items-center justify-between">
              <h3 className="text-sm font-bold text-zinc-900 dark:text-zinc-100">
                New Enterprise Service Ticket
              </h3>
              <button
                type="button"
                onClick={() => setShowNewModal(false)}
                className="rounded-full p-1 text-zinc-400 hover:bg-zinc-100 dark:hover:bg-zinc-800 cursor-pointer"
              >
                <X className="h-4 w-4" />
              </button>
            </div>

            <div className="grid grid-cols-2 gap-2">
              <div>
                <label className="block text-[11px] font-semibold text-zinc-600 dark:text-zinc-400 mb-1">
                  Record Type
                </label>
                <select
                  value={newKind}
                  onChange={(e) => setNewKind(e.target.value as ServiceTicketKind)}
                  className="w-full rounded-lg border border-zinc-200 dark:border-zinc-700 bg-white dark:bg-zinc-900 px-2.5 py-1.5 text-xs"
                >
                  <option value="incident">Incident (INC)</option>
                  <option value="service_request">Service Request (REQ)</option>
                  <option value="change_request">Change Request (CHG)</option>
                </select>
              </div>
              <div>
                <label className="block text-[11px] font-semibold text-zinc-600 dark:text-zinc-400 mb-1">
                  Priority / SLA
                </label>
                <select
                  value={newPriority}
                  onChange={(e) => setNewPriority(e.target.value as ServicePriority)}
                  className="w-full rounded-lg border border-zinc-200 dark:border-zinc-700 bg-white dark:bg-zinc-900 px-2.5 py-1.5 text-xs"
                >
                  <option value="P1-Critical">P1-Critical (1h SLA)</option>
                  <option value="P2-High">P2-High (4h SLA)</option>
                  <option value="P3-Moderate">P3-Moderate (12h SLA)</option>
                  <option value="P4-Low">P4-Low (24h SLA)</option>
                </select>
              </div>
            </div>

            <div>
              <label className="block text-[11px] font-semibold text-zinc-600 dark:text-zinc-400 mb-1">
                Summary
              </label>
              <input
                type="text"
                required
                value={newTitle}
                onChange={(e) => setNewTitle(e.target.value)}
                placeholder="Brief description of incident, request, or change..."
                className="w-full rounded-lg border border-zinc-200 dark:border-zinc-700 bg-white dark:bg-zinc-900 px-3 py-2 text-xs"
              />
            </div>

            <div>
              <label className="block text-[11px] font-semibold text-zinc-600 dark:text-zinc-400 mb-1">
                Category
              </label>
              <input
                type="text"
                value={newCategory}
                onChange={(e) => setNewCategory(e.target.value)}
                className="w-full rounded-lg border border-zinc-200 dark:border-zinc-700 bg-white dark:bg-zinc-900 px-3 py-1.5 text-xs"
              />
            </div>

            <div>
              <label className="block text-[11px] font-semibold text-zinc-600 dark:text-zinc-400 mb-1">
                Details
              </label>
              <textarea
                rows={3}
                value={newDesc}
                onChange={(e) => setNewDesc(e.target.value)}
                placeholder="Impact, affected workspace/users, and desired outcome..."
                className="w-full rounded-lg border border-zinc-200 dark:border-zinc-700 bg-white dark:bg-zinc-900 px-3 py-2 text-xs"
              />
            </div>

            <div className="flex justify-end gap-2 pt-1">
              <button
                type="button"
                onClick={() => setShowNewModal(false)}
                className="rounded-lg border border-zinc-200 dark:border-zinc-700 px-3 py-1.5 text-xs font-semibold text-zinc-600 dark:text-zinc-300 cursor-pointer"
              >
                Cancel
              </button>
              <button
                type="submit"
                className="rounded-lg bg-[#0A66C2] hover:bg-[#004182] px-4 py-1.5 text-xs font-bold text-white cursor-pointer"
              >
                Create Ticket
              </button>
            </div>
          </form>
        </div>
      )}
    </div>
  )
}
