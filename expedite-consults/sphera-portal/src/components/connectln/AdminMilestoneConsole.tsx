"use client"

import React, { useEffect, useState } from "react"
import {
  CheckCircle2,
  CreditCard,
  ExternalLink,
  FileCheck2,
  Lock,
  Mail,
  RefreshCw,
  Send,
  ShieldCheck,
  Unlock,
  Upload,
  Zap,
} from "lucide-react"
import type { MilestoneEngagementRecord } from "@/lib/marketplace-milestone-store"

interface AdminMilestoneConsoleProps {
  refreshTrigger?: number
  onOpenPdfStudio?: () => void
}

export function AdminMilestoneConsole({
  refreshTrigger = 0,
  onOpenPdfStudio,
}: AdminMilestoneConsoleProps) {
  const [engagements, setEngagements] = useState<MilestoneEngagementRecord[]>([])
  const [loading, setLoading] = useState(true)
  const [busyId, setBusyId] = useState<string | null>(null)
  const [notice, setNotice] = useState<string | null>(null)
  const [editingReportId, setEditingReportId] = useState<string | null>(null)
  const [reportTitleInput, setReportTitleInput] = useState("")
  const [reportUrlInput, setReportUrlInput] = useState("")
  const [reportSummaryInput, setReportSummaryInput] = useState("")

  const fetchEngagements = async () => {
    setLoading(true)
    try {
      const res = await fetch("/api/connectin/marketplace-checkout", { cache: "no-store" })
      const data = await res.json()
      if (Array.isArray(data?.engagements)) {
        setEngagements(data.engagements)
      }
    } catch {
      // keep existing
    } finally {
      setLoading(false)
    }
  }

  useEffect(() => {
    fetchEngagements()
  }, [refreshTrigger])

  const showToast = (msg: string) => {
    setNotice(msg)
    setTimeout(() => {
      setNotice((prev) => (prev === msg ? null : prev))
    }, 5500)
  }

  const handleSendStageInvoice = async (eng: MilestoneEngagementRecord, stage: 1 | 2 | 3) => {
    setBusyId(`${eng.engagementId}_inv_${stage}`)
    try {
      const res = await fetch("/api/connectin/marketplace-checkout", {
        method: "PATCH",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          action: "send_stage_invoice",
          engagementId: eng.engagementId,
          targetStage: stage,
        }),
      })
      const data = await res.json()
      if (Array.isArray(data?.engagements)) {
        setEngagements(data.engagements)
      }
      const amt =
        stage === 1 ? eng.m1AmountUsd : stage === 2 ? eng.m2AmountUsd : eng.m3AmountUsd
      showToast(
        `📨 Sent Stage ${stage} (${stage === 2 ? "30% Midpoint" : stage === 3 ? "35% Final Delivery" : "35% Kickoff"} — $${amt.toLocaleString()}) Stripe Invoice to ${eng.buyerName} (${eng.buyerEmail})!`
      )
    } catch {
      showToast("Failed to send stage invoice.")
    } finally {
      setBusyId(null)
    }
  }

  const handleTriggerStripeWebhook = async (eng: MilestoneEngagementRecord, stage: 1 | 2 | 3) => {
    setBusyId(`${eng.engagementId}_wh_${stage}`)
    try {
      const res = await fetch("/api/webhooks/stripe", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          type: stage === 3 ? "payment_intent.succeeded" : "checkout.session.completed",
          data: {
            object: {
              id: `cs_live_${eng.engagementId.toLowerCase()}_stage${stage}`,
              metadata: {
                engagementId: eng.engagementId,
                milestoneStage: String(stage),
              },
            },
          },
        }),
      })
      const data = await res.json()
      if (Array.isArray(data?.engagements)) {
        setEngagements(data.engagements)
      }
      showToast(
        stage === 3
          ? `🎉 Stripe Webhook Confirmed Stage 3 (35% Final Balance — $${eng.m3AmountUsd.toLocaleString()})! Final Unwatermarked Executive Report is now UNLOCKED for ${eng.buyerOrganization}.`
          : `✅ Stripe Webhook Confirmed Stage ${stage} Payment! Automatically advanced ${eng.engagementId} to Stage ${stage + 1}.`
      )
    } catch {
      showToast("Webhook simulation failed.")
    } finally {
      setBusyId(null)
    }
  }

  const handleSaveAndUnlockReport = async (eng: MilestoneEngagementRecord, unlockNow: boolean) => {
    setBusyId(`${eng.engagementId}_report`)
    try {
      const res = await fetch("/api/connectin/marketplace-checkout", {
        method: "PATCH",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          action: "upload_final_report",
          engagementId: eng.engagementId,
          finalReportTitle: reportTitleInput || eng.finalReportTitle,
          finalReportUrl: reportUrlInput || eng.finalReportUrl,
          finalReportSummary: reportSummaryInput || eng.finalReportSummary,
          unlockNow,
        }),
      })
      const data = await res.json()
      if (Array.isArray(data?.engagements)) {
        setEngagements(data.engagements)
      }
      setEditingReportId(null)
      showToast(
        unlockNow
          ? `🔓 Final Executive Report uploaded, unlocked & emailed to ${eng.buyerName} (${eng.buyerEmail})!`
          : `📄 Final Executive Report staged for ${eng.engagementId} (will auto-unlock when Stage 3 35% Stripe webhook fires).`
      )
    } catch {
      showToast("Failed to update final report.")
    } finally {
      setBusyId(null)
    }
  }

  const totalPipelineUsd = engagements.reduce((acc, e) => acc + (e.totalPriceUsd || 0), 0)
  const totalCollectedUsd = engagements.reduce(
    (acc, e) =>
      acc +
      (e.m1Paid ? e.m1AmountUsd : 0) +
      (e.m2Paid ? e.m2AmountUsd : 0) +
      (e.m3Paid ? e.m3AmountUsd : 0),
    0
  )
  const unlockedReportsCount = engagements.filter((e) => e.finalReportUnlocked).length

  return (
    <div
      data-testid="admin-milestone-billing-console"
      className="rounded-2xl border-2 border-[#0B5CAD] bg-white dark:bg-zinc-900 shadow-md overflow-hidden space-y-4 p-4 sm:p-5"
    >
      {/* Header Banner */}
      <div className="flex flex-wrap items-center justify-between gap-3 border-b border-slate-200 dark:border-zinc-800 pb-4">
        <div>
          <div className="flex items-center gap-2 flex-wrap">
            <span className="inline-flex items-center gap-1 rounded-full bg-blue-100 dark:bg-blue-950 text-[#0B5CAD] dark:text-sky-300 px-2.5 py-0.5 text-[10.5px] font-black uppercase tracking-wider">
              <ShieldCheck className="h-3.5 w-3.5" />
              Expedite Consults · Admin Milestone &amp; Stripe Webhook Console
            </span>
            <span className="inline-flex items-center gap-1 rounded-full bg-emerald-100 dark:bg-emerald-950 text-emerald-800 dark:text-emerald-300 px-2.5 py-0.5 text-[10.5px] font-extrabold">
              <Zap className="h-3 w-3" />
              Webhook: /api/webhooks/stripe Active
            </span>
          </div>
          <h2 className="text-base sm:text-lg font-black text-[#0B1F3A] dark:text-white mt-1">
            35% Kickoff · 30% Mid-Project · 35% Final Report Delivery Command Center
          </h2>
          <p className="text-xs text-slate-600 dark:text-zinc-400">
            Track client milestone payments, send Stage 2 (30%) and Stage 3 (35%) Stripe invoices with 1 click, auto-advance stages via Stripe webhooks, and unlock final reports.
          </p>
        </div>

        <button
          type="button"
          onClick={fetchEngagements}
          className="inline-flex items-center gap-1.5 rounded-xl border border-slate-300 dark:border-zinc-700 bg-white dark:bg-zinc-800 hover:bg-slate-50 px-3 py-1.5 text-xs font-bold text-slate-700 dark:text-zinc-200 cursor-pointer"
        >
          <RefreshCw className={`h-3.5 w-3.5 ${loading ? "animate-spin" : ""}`} />
          <span>Refresh Ledger</span>
        </button>
      </div>

      {/* Live Toast Notice */}
      {notice && (
        <div
          data-testid="admin-milestone-toast"
          className="rounded-xl border border-emerald-300 bg-emerald-50 dark:bg-emerald-950/60 px-4 py-2.5 text-xs font-extrabold text-emerald-900 dark:text-emerald-200 flex items-center justify-between gap-2"
        >
          <span>{notice}</span>
          <button
            type="button"
            onClick={() => setNotice(null)}
            className="text-emerald-700 hover:text-emerald-950 font-black cursor-pointer"
          >
            ✕
          </button>
        </div>
      )}

      {/* KPI Summary Cards */}
      <div className="grid grid-cols-2 lg:grid-cols-4 gap-3">
        <div className="rounded-xl border border-slate-200 dark:border-zinc-800 bg-[#FAF7F2] dark:bg-zinc-950/60 p-3">
          <p className="text-[10.5px] font-extrabold uppercase text-slate-500">Active Engagements</p>
          <p className="text-xl font-black text-[#0B1F3A] dark:text-white mt-0.5">
            {engagements.length}
          </p>
          <p className="text-[11px] text-slate-500">35% / 30% / 35% SOW Contracts</p>
        </div>
        <div className="rounded-xl border border-slate-200 dark:border-zinc-800 bg-[#FAF7F2] dark:bg-zinc-950/60 p-3">
          <p className="text-[10.5px] font-extrabold uppercase text-slate-500">Total Contract Pipeline</p>
          <p className="text-xl font-black text-[#0B5CAD] dark:text-sky-400 mt-0.5">
            ${totalPipelineUsd.toLocaleString()}
          </p>
          <p className="text-[11px] text-slate-500">Across all 3 milestone stages</p>
        </div>
        <div className="rounded-xl border border-emerald-200 dark:border-emerald-900/60 bg-emerald-50/60 dark:bg-emerald-950/30 p-3">
          <p className="text-[10.5px] font-extrabold uppercase text-emerald-800 dark:text-emerald-300">
            Stripe Collected Revenue
          </p>
          <p className="text-xl font-black text-emerald-700 dark:text-emerald-400 mt-0.5">
            ${totalCollectedUsd.toLocaleString()}
          </p>
          <p className="text-[11px] text-emerald-700/80">Verified by Stripe Webhook</p>
        </div>
        <div className="rounded-xl border border-indigo-200 dark:border-indigo-900/60 bg-indigo-50/60 dark:bg-indigo-950/30 p-3">
          <p className="text-[10.5px] font-extrabold uppercase text-indigo-800 dark:text-indigo-300">
            Final Reports Unlocked
          </p>
          <p className="text-xl font-black text-indigo-700 dark:text-indigo-400 mt-0.5">
            {unlockedReportsCount} / {engagements.length}
          </p>
          <p className="text-[11px] text-indigo-700/80">Auto-unlocked on Stage 3 (35%)</p>
        </div>
      </div>

      {/* Engagement Cards */}
      <div className="space-y-4">
        {engagements.map((eng) => {
          const nextUnpaidStage: 1 | 2 | 3 | null = !eng.m1Paid
            ? 1
            : !eng.m2Paid
            ? 2
            : !eng.m3Paid
            ? 3
            : null
          const isEditingReport = editingReportId === eng.engagementId

          return (
            <div
              key={eng.engagementId}
              data-testid={`milestone-engagement-card-${eng.engagementId}`}
              className="rounded-2xl border border-slate-200 dark:border-zinc-800 bg-[#FAF7F2]/50 dark:bg-zinc-950/50 p-4 space-y-3.5"
            >
              <div className="flex flex-wrap items-start justify-between gap-3">
                <div>
                  <div className="flex items-center gap-2 flex-wrap">
                    <span className="rounded-lg bg-[#0B1F3A] text-white px-2.5 py-0.5 text-xs font-black">
                      {eng.engagementId}
                    </span>
                    <span
                      className={`rounded-full px-2.5 py-0.5 text-[11px] font-extrabold ${
                        eng.finalReportUnlocked
                          ? "bg-emerald-100 text-emerald-800 border border-emerald-300"
                          : "bg-amber-100 text-amber-900 border border-amber-300"
                      }`}
                    >
                      {eng.status}
                    </span>
                    <span className="text-xs font-bold text-slate-500">
                      Client: <strong className="text-slate-800 dark:text-zinc-200">{eng.buyerName}</strong> ({eng.buyerOrganization} · {eng.buyerEmail})
                    </span>
                  </div>
                  <h3 className="text-sm sm:text-base font-black text-[#0B1F3A] dark:text-white mt-1">
                    {eng.productName}
                  </h3>
                  <p className="text-xs text-slate-600 dark:text-zinc-400">
                    Scope: {eng.setupScopeNotes} · Total Contract:{" "}
                    <strong className="text-[#0B1F3A] dark:text-white">
                      ${eng.totalPriceUsd.toLocaleString()} USD
                    </strong>
                  </p>
                </div>

                {/* 1-Click Stage Invoice & Webhook Auto-Advancement Actions */}
                <div className="flex flex-wrap items-center gap-2">
                  {!eng.m2Paid && (
                    <button
                      type="button"
                      data-testid={`send-stage2-invoice-btn-${eng.engagementId}`}
                      disabled={busyId === `${eng.engagementId}_inv_2`}
                      onClick={() => handleSendStageInvoice(eng, 2)}
                      className="inline-flex items-center gap-1.5 rounded-xl border border-blue-300 bg-blue-50 hover:bg-blue-100 text-[#0B5CAD] px-3 py-1.5 text-xs font-extrabold cursor-pointer"
                    >
                      <Send className="h-3.5 w-3.5" />
                      <span>Send 30% Midpoint Invoice (${eng.m2AmountUsd.toLocaleString()})</span>
                    </button>
                  )}

                  {!eng.m3Paid && (
                    <button
                      type="button"
                      data-testid={`send-stage3-invoice-btn-${eng.engagementId}`}
                      disabled={busyId === `${eng.engagementId}_inv_3`}
                      onClick={() => handleSendStageInvoice(eng, 3)}
                      className="inline-flex items-center gap-1.5 rounded-xl border border-indigo-300 bg-indigo-50 hover:bg-indigo-100 text-indigo-800 px-3 py-1.5 text-xs font-extrabold cursor-pointer"
                    >
                      <Mail className="h-3.5 w-3.5" />
                      <span>Send 35% Final Invoice (${eng.m3AmountUsd.toLocaleString()})</span>
                    </button>
                  )}

                  {nextUnpaidStage && (
                    <button
                      type="button"
                      data-testid={`simulate-webhook-btn-${eng.engagementId}`}
                      disabled={busyId === `${eng.engagementId}_wh_${nextUnpaidStage}`}
                      onClick={() => handleTriggerStripeWebhook(eng, nextUnpaidStage)}
                      className="inline-flex items-center gap-1.5 rounded-xl bg-emerald-600 hover:bg-emerald-700 text-white px-3.5 py-1.5 text-xs font-extrabold shadow-2xs cursor-pointer"
                    >
                      <Zap className="h-3.5 w-3.5" />
                      <span>
                        Confirm Stage {nextUnpaidStage} Stripe Webhook ($
                        {(nextUnpaidStage === 1
                          ? eng.m1AmountUsd
                          : nextUnpaidStage === 2
                          ? eng.m2AmountUsd
                          : eng.m3AmountUsd
                        ).toLocaleString()}
                        ) →
                      </span>
                    </button>
                  )}
                </div>
              </div>

              {/* 3-Stage Visual Milestone Tracker (35% -> 30% -> 35%) */}
              <div className="grid grid-cols-1 sm:grid-cols-3 gap-2.5">
                {[
                  {
                    stage: 1 as const,
                    title: "Stage 1: 35% Kickoff & Setup",
                    amount: eng.m1AmountUsd,
                    paid: eng.m1Paid,
                    desc: "SOW E-Signed & Expedite Consults Guided Setup",
                  },
                  {
                    stage: 2 as const,
                    title: "Stage 2: 30% Midpoint Review",
                    amount: eng.m2AmountUsd,
                    paid: eng.m2Paid,
                    desc: "Midpoint Environment & Draft Telemetry Walkthrough",
                  },
                  {
                    stage: 3 as const,
                    title: "Stage 3: 35% Final Report Delivery",
                    amount: eng.m3AmountUsd,
                    paid: eng.m3Paid,
                    desc: "Unlocks Unwatermarked Final Executive Report",
                  },
                ].map((st) => (
                  <div
                    key={st.stage}
                    data-testid={`engagement-${eng.engagementId}-stage-${st.stage}`}
                    className={`rounded-xl border p-3 flex flex-col justify-between gap-1.5 ${
                      st.paid
                        ? "border-emerald-300 bg-emerald-50/80 dark:bg-emerald-950/30"
                        : eng.currentStage === st.stage
                        ? "border-[#0B5CAD] bg-blue-50/70 dark:bg-blue-950/30"
                        : "border-slate-200 bg-white dark:bg-zinc-900"
                    }`}
                  >
                    <div className="flex items-center justify-between gap-2">
                      <span className="text-xs font-black text-[#0B1F3A] dark:text-white">
                        {st.title}
                      </span>
                      <span
                        className={`rounded-full px-2 py-0.5 text-[10px] font-black uppercase ${
                          st.paid
                            ? "bg-emerald-600 text-white"
                            : eng.currentStage === st.stage
                            ? "bg-[#0B5CAD] text-white"
                            : "bg-slate-200 text-slate-700"
                        }`}
                      >
                        {st.paid ? "✓ PAID" : eng.currentStage === st.stage ? "ACTIVE DUE" : "SCHEDULED"}
                      </span>
                    </div>
                    <div className="flex items-baseline justify-between">
                      <span className="text-base font-black text-[#0B1F3A] dark:text-white">
                        ${st.amount.toLocaleString()} USD
                      </span>
                      <span className="text-[10.5px] text-slate-500">{st.desc}</span>
                    </div>
                  </div>
                ))}
              </div>

              {/* Final Report Delivery & Unlock Bar */}
              <div className="rounded-xl border border-slate-200 dark:border-zinc-800 bg-white dark:bg-zinc-900 p-3 space-y-2.5">
                <div className="flex flex-wrap items-center justify-between gap-2">
                  <div className="flex items-center gap-2 min-w-0">
                    {eng.finalReportUnlocked ? (
                      <span className="inline-flex items-center gap-1 rounded-lg bg-emerald-100 text-emerald-800 px-2.5 py-1 text-xs font-black">
                        <Unlock className="h-3.5 w-3.5" />
                        Final Report Unlocked &amp; Delivered
                      </span>
                    ) : (
                      <span className="inline-flex items-center gap-1 rounded-lg bg-amber-100 text-amber-900 px-2.5 py-1 text-xs font-black">
                        <Lock className="h-3.5 w-3.5" />
                        Watermarked Preview (Unlocks on Stage 3 35% Payment)
                      </span>
                    )}
                    <span className="text-xs font-extrabold text-[#0B1F3A] dark:text-white truncate">
                      {eng.finalReportTitle}
                    </span>
                  </div>

                  <div className="flex items-center gap-2">
                    <button
                      type="button"
                      onClick={() => {
                        if (isEditingReport) {
                          setEditingReportId(null)
                        } else {
                          setEditingReportId(eng.engagementId)
                          setReportTitleInput(eng.finalReportTitle)
                          setReportUrlInput(eng.finalReportUrl)
                          setReportSummaryInput(eng.finalReportSummary)
                        }
                      }}
                      className="inline-flex items-center gap-1 rounded-lg border border-slate-300 dark:border-zinc-700 bg-slate-50 dark:bg-zinc-800 hover:bg-slate-100 px-2.5 py-1 text-xs font-bold text-slate-700 dark:text-zinc-200 cursor-pointer"
                    >
                      <Upload className="h-3.5 w-3.5" />
                      <span>{isEditingReport ? "Close Editor" : "Upload / Manage Final Report"}</span>
                    </button>

                    {eng.finalReportUnlocked && eng.finalReportUrl && (
                      <a
                        href={eng.finalReportUrl}
                        target="_blank"
                        rel="noopener noreferrer"
                        className="inline-flex items-center gap-1 rounded-lg bg-[#0B1F3A] hover:bg-[#0B5CAD] text-white px-3 py-1 text-xs font-bold"
                      >
                        <FileCheck2 className="h-3.5 w-3.5" />
                        <span>Open Delivered Report</span>
                        <ExternalLink className="h-3 w-3" />
                      </a>
                    )}
                  </div>
                </div>

                {isEditingReport && (
                  <div className="grid grid-cols-1 sm:grid-cols-2 gap-2.5 pt-2 border-t border-slate-200 dark:border-zinc-800">
                    <div>
                      <label className="block text-[10.5px] font-extrabold uppercase text-slate-500 mb-1">
                        Final Executive Report Title
                      </label>
                      <input
                        type="text"
                        value={reportTitleInput}
                        onChange={(e) => setReportTitleInput(e.target.value)}
                        className="w-full rounded-lg border border-slate-300 px-2.5 py-1.5 text-xs font-semibold"
                      />
                    </div>
                    <div>
                      <label className="block text-[10.5px] font-extrabold uppercase text-slate-500 mb-1">
                        Delivered Report / Portal URL
                      </label>
                      <input
                        type="text"
                        value={reportUrlInput}
                        onChange={(e) => setReportUrlInput(e.target.value)}
                        className="w-full rounded-lg border border-slate-300 px-2.5 py-1.5 text-xs font-semibold"
                      />
                    </div>
                    <div className="sm:col-span-2">
                      <label className="block text-[10.5px] font-extrabold uppercase text-slate-500 mb-1">
                        Executive Summary &amp; Deliverable Verification Note
                      </label>
                      <input
                        type="text"
                        value={reportSummaryInput}
                        onChange={(e) => setReportSummaryInput(e.target.value)}
                        className="w-full rounded-lg border border-slate-300 px-2.5 py-1.5 text-xs font-semibold"
                      />
                    </div>
                    <div className="sm:col-span-2 flex items-center justify-end gap-2">
                      <button
                        type="button"
                        onClick={() => handleSaveAndUnlockReport(eng, false)}
                        className="rounded-lg border border-slate-300 bg-white px-3 py-1.5 text-xs font-bold text-slate-700 cursor-pointer"
                      >
                        Stage Report (Wait for Stage 3 Payment)
                      </button>
                      <button
                        type="button"
                        onClick={() => handleSaveAndUnlockReport(eng, true)}
                        className="rounded-lg bg-emerald-600 hover:bg-emerald-700 text-white px-3.5 py-1.5 text-xs font-extrabold cursor-pointer"
                      >
                        🔓 Upload &amp; Unlock Final Report Now
                      </button>
                    </div>
                  </div>
                )}

                {/* Recent Stripe Webhook Events for this Engagement */}
                {eng.webhookAuditTrail && eng.webhookAuditTrail.length > 0 && (
                  <div className="pt-1.5 border-t border-slate-100 dark:border-zinc-800 space-y-1">
                    <p className="text-[10px] font-extrabold uppercase tracking-wider text-slate-400">
                      Stripe Webhook &amp; Billing Audit Log:
                    </p>
                    {eng.webhookAuditTrail.slice(0, 3).map((ev, idx) => (
                      <div
                        key={`${eng.engagementId}_ev_${idx}`}
                        className="flex flex-wrap items-center justify-between gap-2 text-[11px] text-slate-600 dark:text-zinc-400"
                      >
                        <span className="flex items-center gap-1.5">
                          <CheckCircle2 className="h-3.5 w-3.5 text-emerald-600 shrink-0" />
                          <strong className="text-slate-800 dark:text-zinc-200">[{ev.event}]</strong>{" "}
                          {ev.detail}
                        </span>
                        <span className="font-mono text-[10px] text-slate-400">
                          {ev.timestamp} · {ev.stripeReference}
                        </span>
                      </div>
                    ))}
                  </div>
                )}
              </div>
            </div>
          )
        })}
      </div>
    </div>
  )
}
