"use client"

import React, { useState } from "react"
import {
  Activity,
  AlertTriangle,
  ArrowDown,
  ArrowRight,
  CheckCircle2,
  Database,
  GitBranch,
  GitPullRequest,
  Kanban,
  Layers,
  Lock,
  Play,
  Server,
  ShieldAlert,
  ShieldCheck,
  Sparkles,
  Ticket,
  Workflow,
} from "lucide-react"

interface ConnectLnForgeItsmSuiteProps {
  onCreateIncidentTicket: () => void
  onCreateChangeRequest: () => void
  onSwitchToKanbanFilter: (filter: "all" | "incident" | "change" | "request" | "task") => void
}

const ITSM_SIDEBAR_SECTIONS = [
  "Overview",
  "My Work",
  "Kanban Boards",
  "All Tickets",
  "Incidents",
  "Service Requests",
  "Problems",
  "Change Requests",
  "Change Calendar",
  "CAB Approvals",
  "Service Catalog",
  "Knowledge Base",
  "Assets & CMDB",
  "SLA Management",
  "Workflow Designer",
  "Reports",
  "Administration",
] as const

export function ConnectLnForgeItsmSuite({
  onCreateIncidentTicket,
  onCreateChangeRequest,
  onSwitchToKanbanFilter,
}: ConnectLnForgeItsmSuiteProps) {
  const [activeItsmNav, setActiveItsmNav] = useState<string>("Overview")
  const [selectedLifecycleStage, setSelectedLifecycleStage] = useState<string>("CAB Authorization")
  const [simulatedP1, setSimulatedP1] = useState<boolean>(true)
  const [simulationNotice, setSimulationNotice] = useState<string | null>(null)
  const [selectedCmdbNode, setSelectedCmdbNode] = useState<"Web Server" | "API Server" | "Database">(
    "Database"
  )

  const handleNavClick = (item: string) => {
    setActiveItsmNav(item)
    if (item === "Kanban Boards") onSwitchToKanbanFilter("all")
    if (item === "Incidents") onSwitchToKanbanFilter("incident")
    if (item === "Change Requests" || item === "CAB Approvals") onSwitchToKanbanFilter("change")
    if (item === "Service Requests") onSwitchToKanbanFilter("request")
  }

  const runWorkflowSimulation = (isP1: boolean) => {
    setSimulatedP1(isP1)
    setSimulationNotice(
      isP1
        ? "⚡ Workflow Executed (P1 Critical = YES): On-call engineering & security team notified via SMS/Push + Escalation SLA activated!"
        : "✅ Workflow Executed (P1 Critical = NO): Added card automatically to Team Kanban Board & started standard 4h SLA timer."
    )
  }

  return (
    <div
      data-testid="connectln-forge-itsm-suite"
      className="rounded-2xl border border-[#E7E2DA] dark:border-zinc-800 bg-white dark:bg-zinc-900 shadow-xs overflow-hidden"
    >
      <div className="flex flex-col lg:flex-row">
        {/* Left 17-Item ITSM Workspace Navigation Rail (Matches Screen 6 Mockup!) */}
        <aside className="w-full lg:w-52 shrink-0 border-b lg:border-b-0 lg:border-r border-[#E7E2DA] dark:border-zinc-800 bg-[#FAF7F2]/80 dark:bg-zinc-950 p-2.5">
          <p className="px-2.5 py-1 text-[10px] font-black uppercase tracking-wider text-zinc-400">
            Forge ITSM Workspace
          </p>
          <div className="flex lg:flex-col gap-1 overflow-x-auto lg:overflow-x-visible no-scrollbar">
            {ITSM_SIDEBAR_SECTIONS.map((item) => {
              const active = activeItsmNav === item
              return (
                <button
                  key={item}
                  type="button"
                  onClick={() => handleNavClick(item)}
                  className={`px-3 py-1.5 rounded-xl text-left text-xs font-bold whitespace-nowrap transition-colors cursor-pointer ${
                    active
                      ? "bg-[#6D28D9] text-white shadow-2xs"
                      : "text-zinc-700 dark:text-zinc-300 hover:bg-zinc-200/70 dark:hover:bg-zinc-800"
                  }`}
                >
                  {item}
                </button>
              )
            })}
          </div>
        </aside>

        {/* Main ITSM Command Center Content */}
        <div className="flex-1 min-w-0 p-4 sm:p-5 space-y-6">
          {/* 1. ORGANIZATION OVERVIEW KPI CARDS + INCIDENT TRENDS DUAL-LINE CHART + ASSIGNMENT QUEUES (Screen 6) */}
          <div className="space-y-4">
            <div className="flex flex-wrap items-center justify-between gap-2">
              <div>
                <span className="text-[10.5px] font-black uppercase tracking-wider text-[#6D28D9]">
                  ConnectLn Forge · Service Management &amp; ITSM Command Center
                </span>
                <h3 className="text-base font-black text-[#0B1F3A] dark:text-white">
                  Organization Overview — {activeItsmNav}
                </h3>
              </div>
              <div className="flex items-center gap-2">
                <button
                  type="button"
                  onClick={onCreateIncidentTicket}
                  className="rounded-xl bg-rose-600 hover:bg-rose-700 text-white px-3 py-1.5 text-xs font-extrabold cursor-pointer"
                >
                  + New Incident Ticket
                </button>
                <button
                  type="button"
                  onClick={onCreateChangeRequest}
                  className="rounded-xl bg-[#6D28D9] hover:bg-[#5B21B6] text-white px-3 py-1.5 text-xs font-extrabold cursor-pointer"
                >
                  + New Change Request (RFC)
                </button>
              </div>
            </div>

            {/* 4 KPI Cards from Screen 6 */}
            <div className="grid grid-cols-2 lg:grid-cols-4 gap-3">
              <div className="rounded-xl border border-slate-200 dark:border-zinc-800 bg-white dark:bg-zinc-950 p-3.5">
                <p className="text-xs text-slate-500 font-semibold">Open tickets</p>
                <p className="text-2xl font-black text-[#0B1F3A] dark:text-white mt-1">248</p>
              </div>
              <div className="rounded-xl border border-rose-200 dark:border-rose-900/50 bg-rose-50/40 dark:bg-rose-950/20 p-3.5">
                <p className="text-xs text-rose-700 dark:text-rose-300 font-semibold">
                  Critical incidents
                </p>
                <p className="text-2xl font-black text-rose-700 dark:text-rose-400 mt-1">7</p>
              </div>
              <div className="rounded-xl border border-violet-200 dark:border-violet-900/50 bg-violet-50/40 dark:bg-violet-950/20 p-3.5">
                <p className="text-xs text-[#6D28D9] dark:text-violet-300 font-semibold">
                  Pending changes
                </p>
                <p className="text-2xl font-black text-[#6D28D9] dark:text-violet-300 mt-1">16</p>
              </div>
              <div className="rounded-xl border border-emerald-200 dark:border-emerald-900/50 bg-emerald-50/40 dark:bg-emerald-950/20 p-3.5">
                <p className="text-xs text-emerald-700 dark:text-emerald-300 font-semibold">
                  SLA compliance
                </p>
                <p className="text-2xl font-black text-emerald-700 dark:text-emerald-400 mt-1">
                  96.4%
                </p>
              </div>
            </div>

            {/* Incident Trends SVG Chart + Assignment Queues */}
            <div className="grid grid-cols-1 xl:grid-cols-2 gap-4">
              <div className="rounded-2xl border border-slate-200 dark:border-zinc-800 bg-white dark:bg-zinc-950 p-4 space-y-2">
                <div className="flex items-center justify-between">
                  <h4 className="text-xs font-extrabold text-[#0B1F3A] dark:text-white">
                    Incident trends (Mon – Fri)
                  </h4>
                  <div className="flex items-center gap-3 text-[11px] font-bold">
                    <span className="inline-flex items-center gap-1 text-blue-600">
                      <span className="h-2 w-2 rounded-full bg-blue-500" /> Opened
                    </span>
                    <span className="inline-flex items-center gap-1 text-emerald-600">
                      <span className="h-2 w-2 rounded-full bg-emerald-500" /> Resolved
                    </span>
                  </div>
                </div>
                <svg viewBox="0 0 460 170" className="w-full h-40">
                  {[30, 65, 100, 135].map((y, idx) => (
                    <g key={y}>
                      <line
                        x1="36"
                        y1={y}
                        x2="435"
                        y2={y}
                        stroke="#E2E8F0"
                        strokeDasharray="3 3"
                      />
                      <text x="8" y={y + 4} fontSize="10" fill="#94A3B8">
                        {48 - idx * 6}
                      </text>
                    </g>
                  ))}
                  {/* Opened Line (Blue): Mon 32, Tue 41, Wed 29, Thu 36, Fri 24 */}
                  <polyline
                    fill="none"
                    stroke="#3B82F6"
                    strokeWidth="2.5"
                    points="55,112 145,58 240,130 335,88 425,148"
                  />
                  {[
                    [55, 112],
                    [145, 58],
                    [240, 130],
                    [335, 88],
                    [425, 148],
                  ].map(([cx, cy], i) => (
                    <circle key={`o_${i}`} cx={cx} cy={cy} r="3.5" fill="#3B82F6" />
                  ))}
                  {/* Resolved Line (Green): Mon 25, Tue 31, Wed 35, Thu 39, Fri 34 */}
                  <polyline
                    fill="none"
                    stroke="#22C55E"
                    strokeWidth="2.5"
                    points="55,144 145,116 240,94 335,70 425,100"
                  />
                  {[
                    [55, 144],
                    [145, 116],
                    [240, 94],
                    [335, 70],
                    [425, 100],
                  ].map(([cx, cy], i) => (
                    <circle key={`r_${i}`} cx={cx} cy={cy} r="3.5" fill="#22C55E" />
                  ))}
                  {[
                    [55, "Mon"],
                    [145, "Tue"],
                    [240, "Wed"],
                    [335, "Thu"],
                    [425, "Fri"],
                  ].map(([x, label]) => (
                    <text
                      key={String(label)}
                      x={Number(x)}
                      y="165"
                      textAnchor="middle"
                      fontSize="10.5"
                      fill="#64748B"
                    >
                      {label}
                    </text>
                  ))}
                </svg>
              </div>

              {/* Assignment Queues Horizontal Bars */}
              <div className="rounded-2xl border border-slate-200 dark:border-zinc-800 bg-white dark:bg-zinc-950 p-4 space-y-3">
                <h4 className="text-xs font-extrabold text-[#0B1F3A] dark:text-white">
                  Assignment queues
                </h4>
                <div className="space-y-3">
                  {[
                    { name: "Infrastructure", count: 78, pct: 86 },
                    { name: "Service Desk", count: 64, pct: 71 },
                    { name: "Cybersecurity", count: 48, pct: 54 },
                    { name: "Applications", count: 32, pct: 36 },
                  ].map((q) => (
                    <div key={q.name} className="space-y-1 text-xs">
                      <div className="flex items-center justify-between font-bold">
                        <span className="text-slate-700 dark:text-zinc-200">{q.name}</span>
                        <span className="font-mono text-slate-500">{q.count}</span>
                      </div>
                      <div className="h-2.5 w-full rounded-full bg-slate-100 dark:bg-zinc-800 overflow-hidden">
                        <div
                          className="h-full rounded-full bg-[#7C3AED]"
                          style={{ width: `${q.pct}%` }}
                        />
                      </div>
                    </div>
                  ))}
                </div>
              </div>
            </div>
          </div>

          {/* 2. NORMAL CHANGE LIFECYCLE STATE MACHINE + CAB AUTHORIZATION GUARDRAIL (Screen 2) */}
          <div className="rounded-2xl border border-violet-200 dark:border-violet-900/60 bg-[#FAF7F2]/60 dark:bg-zinc-950 p-4 space-y-3">
            <div className="flex flex-wrap items-center justify-between gap-2">
              <div>
                <span className="text-[10px] font-black uppercase tracking-wider text-[#6D28D9]">
                  Normal Change Lifecycle &amp; CAB Guardrail Engine
                </span>
                <h4 className="text-sm font-black text-[#0B1F3A] dark:text-white">
                  8-Stage Change Control State Machine (Prevents Unauthorized Implementation)
                </h4>
              </div>
              <span className="rounded-full bg-amber-100 border border-amber-300 text-amber-900 px-2.5 py-0.5 text-[10.5px] font-extrabold">
                🔒 CAB Gate Active: Blocks Unapproved Changes on Kanban, API &amp; Ticketing
              </span>
            </div>

            <div className="grid grid-cols-2 sm:grid-cols-4 lg:grid-cols-8 gap-2">
              {[
                { label: "New / Draft", tone: "border-violet-300 bg-violet-50 text-violet-900" },
                {
                  label: "Risk & Impact Assessment",
                  tone: "border-violet-300 bg-violet-50 text-violet-900",
                  branch: "Reassess / Reject",
                },
                { label: "Technical Review", tone: "border-violet-300 bg-violet-50 text-violet-900" },
                {
                  label: "CAB Authorization",
                  tone: "border-amber-400 bg-amber-50 text-amber-900",
                  branch: "Mandatory Gate",
                },
                { label: "Scheduled", tone: "border-violet-300 bg-violet-50 text-violet-900" },
                {
                  label: "Implementation",
                  tone: "border-blue-300 bg-blue-50 text-blue-900",
                  branch: "Rollback Ready",
                },
                {
                  label: "Post-Implementation Review",
                  tone: "border-violet-300 bg-violet-50 text-violet-900",
                },
                { label: "Closed", tone: "border-emerald-400 bg-emerald-50 text-emerald-900" },
              ].map((st, idx) => (
                <button
                  key={st.label}
                  type="button"
                  onClick={() => setSelectedLifecycleStage(st.label)}
                  className={`rounded-xl border-2 p-2.5 text-left transition-all cursor-pointer flex flex-col justify-between ${
                    st.tone
                  } ${selectedLifecycleStage === st.label ? "ring-2 ring-[#6D28D9] shadow-sm" : ""}`}
                >
                  <div className="flex items-center justify-between text-[10px] font-mono opacity-75">
                    <span>0{idx + 1}</span>
                    {st.branch && (
                      <span className="rounded bg-white/80 px-1 py-0.2 text-[8.5px] font-extrabold">
                        {st.branch}
                      </span>
                    )}
                  </div>
                  <p className="text-[11px] font-extrabold leading-tight mt-1.5">{st.label}</p>
                </button>
              ))}
            </div>
          </div>

          {/* 3. SHARED WORKFLOW AUTOMATION ENGINE + CMDB DEPENDENCY CHANGE IMPACT ANALYSIS (Screens 4 & 5) */}
          <div className="grid grid-cols-1 xl:grid-cols-2 gap-4">
            {/* Screen 4: Shared Workflow Automation Engine */}
            <div className="rounded-2xl border border-slate-200 dark:border-zinc-800 bg-white dark:bg-zinc-950 p-4 space-y-3">
              <div className="flex items-center justify-between gap-2">
                <div>
                  <span className="text-[10px] font-black uppercase tracking-wider text-[#6D28D9]">
                    8. Shared Workflow Automation Engine
                  </span>
                  <h4 className="text-xs font-black text-[#0B1F3A] dark:text-white">
                    Visual No-Code Incident &amp; SLA Escalation Workflow
                  </h4>
                </div>
                <div className="flex items-center gap-1.5">
                  <button
                    type="button"
                    onClick={() => runWorkflowSimulation(true)}
                    className="rounded-lg bg-rose-600 hover:bg-rose-700 text-white px-2.5 py-1 text-[10.5px] font-extrabold cursor-pointer"
                  >
                    ▶ Test P1 Critical
                  </button>
                  <button
                    type="button"
                    onClick={() => runWorkflowSimulation(false)}
                    className="rounded-lg bg-teal-600 hover:bg-teal-700 text-white px-2.5 py-1 text-[10.5px] font-extrabold cursor-pointer"
                  >
                    ▶ Test Normal SLA
                  </button>
                </div>
              </div>

              <div className="flex flex-col items-center space-y-2 text-xs py-1">
                <div className="w-64 rounded-xl border-2 border-violet-300 bg-violet-50/80 px-3 py-2 text-center">
                  <p className="text-[10px] font-bold text-[#6D28D9]">Trigger</p>
                  <p className="font-extrabold text-[#0B1F3A]">Incident created</p>
                </div>
                <ArrowDown className="h-3.5 w-3.5 text-slate-400" />
                <div className="w-64 rounded-xl border-2 border-violet-300 bg-violet-50/80 px-3 py-2 text-center">
                  <p className="text-[10px] font-bold text-[#6D28D9]">Business rule</p>
                  <p className="font-extrabold text-[#0B1F3A]">Calculate priority</p>
                </div>
                <ArrowDown className="h-3.5 w-3.5 text-slate-400" />
                <div className="w-64 rounded-xl border-2 border-violet-300 bg-violet-50/80 px-3 py-2 text-center">
                  <p className="text-[10px] font-bold text-[#6D28D9]">Routing rule</p>
                  <p className="font-extrabold text-[#0B1F3A]">Assign appropriate team</p>
                </div>
                <ArrowDown className="h-3.5 w-3.5 text-slate-400" />
                <div className="rounded-xl border-2 border-amber-400 bg-amber-50 px-5 py-2 text-center">
                  <p className="font-black text-amber-900">◆ P1 Critical?</p>
                </div>
                <div className="grid grid-cols-2 gap-3 w-full pt-1">
                  <div
                    className={`rounded-xl border-2 p-2.5 text-center ${
                      simulatedP1
                        ? "border-rose-500 bg-rose-50 ring-2 ring-rose-300"
                        : "border-rose-200 bg-rose-50/50"
                    }`}
                  >
                    <p className="text-[10px] font-black uppercase text-rose-700">Yes (P1)</p>
                    <p className="font-extrabold text-[#0B1F3A] text-[11px]">
                      Notify on-call team &amp; Activate escalation
                    </p>
                  </div>
                  <div
                    className={`rounded-xl border-2 p-2.5 text-center ${
                      !simulatedP1
                        ? "border-teal-500 bg-teal-50 ring-2 ring-teal-300"
                        : "border-teal-200 bg-teal-50/50"
                    }`}
                  >
                    <p className="text-[10px] font-black uppercase text-teal-700">No (P2–P4)</p>
                    <p className="font-extrabold text-[#0B1F3A] text-[11px]">
                      Add to team Kanban &amp; Start normal SLA
                    </p>
                  </div>
                </div>
              </div>

              {simulationNotice && (
                <div className="rounded-xl border border-violet-200 bg-violet-50 px-3 py-2 text-[11px] font-bold text-[#6D28D9]">
                  {simulationNotice}
                </div>
              )}
            </div>

            {/* Screen 5 & Screen 1: CMDB Dependency Change Impact Analysis + ConnectLn Forge Architecture */}
            <div className="space-y-4">
              <div className="rounded-2xl border border-slate-200 dark:border-zinc-800 bg-white dark:bg-zinc-950 p-4 space-y-3">
                <div>
                  <span className="text-[10px] font-black uppercase tracking-wider text-amber-700">
                    Assets &amp; CMDB Dependency Graph
                  </span>
                  <h4 className="text-xs font-black text-[#0B1F3A] dark:text-white">
                    Dependency-Based Change Impact Analysis
                  </h4>
                </div>

                <div className="flex flex-col items-center space-y-2.5 text-xs">
                  <div className="rounded-xl border-2 border-violet-400 bg-violet-50 px-5 py-2 font-black text-[#0B1F3A]">
                    ConnectLn Application
                  </div>
                  <div className="grid grid-cols-3 gap-2 w-full">
                    {(["Web Server", "API Server", "Database"] as const).map((node) => (
                      <button
                        key={node}
                        type="button"
                        onClick={() => setSelectedCmdbNode(node)}
                        className={`rounded-xl border-2 py-2 px-2.5 font-extrabold text-center cursor-pointer transition-all ${
                          selectedCmdbNode === node
                            ? "border-amber-500 bg-amber-50 text-amber-950 shadow-2xs"
                            : "border-slate-300 bg-slate-50 text-slate-700"
                        }`}
                      >
                        {node}
                      </button>
                    ))}
                  </div>
                  <div className="w-full rounded-xl border-2 border-amber-400 bg-amber-50/90 p-2.5 text-center font-extrabold text-amber-950">
                    {selectedCmdbNode === "Database"
                      ? "CHG00032: Database upgrade (PostgreSQL Cluster)"
                      : selectedCmdbNode === "API Server"
                      ? "CHG00033: Firewall & API Gateway policy update"
                      : "CHG00035: Edge CDN & Web Server TLS rotation"}
                  </div>
                  <div className="w-full rounded-xl border-2 border-rose-400 bg-rose-50 p-2.5 text-center font-black text-rose-900">
                    ⚠️ Potential application impact on ConnectLn Application (CAB Approval Required)
                  </div>
                </div>
              </div>

              {/* Screen 1: ConnectLn Forge Service Management API Architecture */}
              <div className="rounded-2xl border border-slate-200 dark:border-zinc-800 bg-white dark:bg-zinc-950 p-4 space-y-2 text-[11px]">
                <p className="text-[10px] font-black uppercase tracking-wider text-[#6D28D9]">
                  ConnectLn Forge · Unified Service Management Stack
                </p>
                <div className="grid grid-cols-3 gap-1.5 text-center font-bold">
                  <div className="rounded-lg border border-slate-300 bg-slate-50 py-1.5">
                    Employee portal
                  </div>
                  <div className="rounded-lg border border-slate-300 bg-slate-50 py-1.5">
                    Agent workspace
                  </div>
                  <div className="rounded-lg border border-slate-300 bg-slate-50 py-1.5">
                    Admin portal
                  </div>
                </div>
                <div className="rounded-xl border-2 border-violet-300 bg-violet-50 py-1.5 text-center font-black text-[#0B1F3A]">
                  ConnectLn Forge — Service management API
                </div>
                <div className="grid grid-cols-3 gap-1.5 text-center font-extrabold text-teal-900">
                  <div className="rounded-lg border border-teal-400 bg-teal-50 py-1.5">
                    Ticket engine
                  </div>
                  <div className="rounded-lg border border-teal-400 bg-teal-50 py-1.5">
                    Change engine
                  </div>
                  <div className="rounded-lg border border-teal-400 bg-teal-50 py-1.5">
                    Kanban engine
                  </div>
                </div>
                <div className="rounded-xl border-2 border-violet-300 bg-violet-50 py-1.5 text-center">
                  <p className="font-black text-[#0B1F3A]">Shared workflow engine</p>
                  <p className="text-[10px] text-slate-600">
                    Approvals · SLA · Events · RBAC · Audit
                  </p>
                </div>
                <div className="grid grid-cols-3 gap-1.5 text-center font-bold">
                  <div className="rounded-lg border border-slate-300 bg-slate-50 py-1.5">
                    PostgreSQL · Record
                  </div>
                  <div className="rounded-lg border border-slate-300 bg-slate-50 py-1.5">
                    Noctis AI · Intel
                  </div>
                  <div className="rounded-lg border border-slate-300 bg-slate-50 py-1.5">
                    Event service · Sync
                  </div>
                </div>
              </div>
            </div>
          </div>
        </div>
      </div>
    </div>
  )
}
