"use client"

import React, { useState } from "react"
import { ShieldCheck, FileSignature, Lock, CheckCircle2, X, Briefcase, ArrowRight } from "lucide-react"
import {
  HireMilestoneDraft,
  saveHireMilestoneDraft,
} from "@/lib/connectln-trust-engine"

interface HireMilestoneEscrowModalProps {
  isOpen: boolean
  onClose: () => void
  specialist: {
    id?: string
    name: string
    headline?: string
    avatar?: string
    email?: string
  } | null
  buyerName: string
  buyerEmail?: string
  onLaunchPdfStudio?: (draft: HireMilestoneDraft) => void
  onLaunchWalletEscrow?: (draft: HireMilestoneDraft) => void
}

export function HireMilestoneEscrowModal({
  isOpen,
  onClose,
  specialist,
  buyerName,
  buyerEmail,
  onLaunchPdfStudio,
  onLaunchWalletEscrow,
}: HireMilestoneEscrowModalProps) {
  const [projectTitle, setProjectTitle] = useState("")
  const [scopeSummary, setScopeSummary] = useState("")
  const [totalBudget, setTotalBudget] = useState("4500")
  const [deliveryDays, setDeliveryDays] = useState("14")
  const [createdDraft, setCreatedDraft] = useState<HireMilestoneDraft | null>(null)

  if (!isOpen || !specialist) return null

  const numericBudget = Math.max(250, Number(String(totalBudget).replace(/[^0-9.]/g, "")) || 4500)
  const numericDays = Math.max(1, Math.min(365, Number(deliveryDays) || 14))
  const kickoffUsd = Math.round(numericBudget * 0.35)
  const midpointUsd = Math.round(numericBudget * 0.30)
  const deliveryUsd = Math.max(0, numericBudget - kickoffUsd - midpointUsd)

  const resolvedTitle =
    projectTitle.trim() ||
    `${specialist.name} — Verified ConnectLn Engagement & Delivery SOW`
  const resolvedScope =
    scopeSummary.trim() ||
    `Direct milestone engagement with ${specialist.name} (${specialist.headline || "Verified ConnectLn Specialist"}). Deliverables verified at each stage under ConnectLn Institutional Escrow protection.`

  const buildDraft = (status: HireMilestoneDraft["escrowStatus"]): HireMilestoneDraft => ({
    id: `CLN-SOW-${Date.now().toString(36).toUpperCase().slice(-6)}`,
    createdAtIso: new Date().toISOString(),
    specialistName: specialist.name,
    specialistHeadline: specialist.headline || "Verified ConnectLn Specialist",
    specialistAvatar: specialist.avatar,
    specialistEmail: specialist.email,
    buyerName,
    buyerEmail,
    projectTitle: resolvedTitle,
    scopeSummary: resolvedScope,
    totalBudgetUsd: numericBudget,
    kickoffPct: 35,
    midpointPct: 30,
    deliveryPct: 35,
    deliveryWindowDays: numericDays,
    escrowStatus: status,
  })

  const handleOpenSowPdfStudio = () => {
    const draft = buildDraft("sent_for_esign")
    saveHireMilestoneDraft(draft)
    setCreatedDraft(draft)
    if (onLaunchPdfStudio) {
      onLaunchPdfStudio(draft)
      onClose()
    }
  }

  const handleFundEscrowWallet = () => {
    const draft = buildDraft("escrow_funded")
    saveHireMilestoneDraft(draft)
    setCreatedDraft(draft)
    if (onLaunchWalletEscrow) {
      onLaunchWalletEscrow(draft)
      onClose()
    }
  }

  return (
    <div
      data-testid="hire-milestone-escrow-modal"
      className="fixed inset-0 z-[120] flex items-center justify-center bg-black/60 backdrop-blur-xs p-3 sm:p-4"
    >
      <div className="relative w-full max-w-xl max-h-[90dvh] overflow-y-auto rounded-2xl border border-zinc-200 dark:border-zinc-800 bg-white dark:bg-zinc-900 shadow-2xl text-zinc-900 dark:text-zinc-100">
        {/* Header */}
        <div className="sticky top-0 z-10 flex items-center justify-between gap-3 px-4 sm:px-5 py-3.5 sm:py-4 bg-[#0B1F3A] text-white">
          <div className="flex items-center gap-3 min-w-0">
            {specialist.avatar ? (
              <img
                src={specialist.avatar}
                alt={specialist.name}
                className="h-10 w-10 rounded-xl object-cover ring-2 ring-[#E6C687]/60 shrink-0"
              />
            ) : (
              <div className="h-10 w-10 rounded-xl bg-white/10 flex items-center justify-center shrink-0">
                <Briefcase className="h-5 w-5 text-[#E6C687]" />
              </div>
            )}
            <div className="min-w-0">
              <div className="flex items-center gap-1.5">
                <span className="text-[10px] font-black uppercase tracking-wider text-[#E6C687]">
                  ConnectLn 1-Click Hire → SOW → Escrow
                </span>
              </div>
              <h3 className="text-sm font-extrabold truncate">
                Hire {specialist.name}
              </h3>
              <p className="text-[11px] text-zinc-300 truncate">
                {specialist.headline || "Verified Specialist"}
              </p>
            </div>
          </div>

          <button
            type="button"
            onClick={onClose}
            aria-label="Close Hire Modal"
            className="rounded-full p-1.5 text-zinc-300 hover:bg-white/10 hover:text-white cursor-pointer"
          >
            <X className="h-4 w-4" />
          </button>
        </div>

        {/* Form Body */}
        <div className="p-5 space-y-4 text-xs">
          <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
            <div className="sm:col-span-2 space-y-1">
              <label className="font-bold text-zinc-700 dark:text-zinc-300">
                Project / Engagement Title
              </label>
              <input
                type="text"
                value={projectTitle}
                onChange={(e) => setProjectTitle(e.target.value)}
                placeholder={`e.g. ${specialist.name} — Field Architecture & Execution SOW`}
                className="w-full rounded-xl border border-zinc-300 dark:border-zinc-700 bg-zinc-50 dark:bg-zinc-800 px-3 py-2 text-xs text-zinc-900 dark:text-zinc-100 focus:border-[#0A66C2] focus:outline-none"
              />
            </div>

            <div className="space-y-1">
              <label className="font-bold text-zinc-700 dark:text-zinc-300">
                Total Contract Value (USD)
              </label>
              <input
                type="number"
                min={250}
                step={250}
                value={totalBudget}
                onChange={(e) => setTotalBudget(e.target.value)}
                className="w-full rounded-xl border border-zinc-300 dark:border-zinc-700 bg-zinc-50 dark:bg-zinc-800 px-3 py-2 text-xs font-bold text-zinc-900 dark:text-zinc-100 focus:border-[#0A66C2] focus:outline-none"
              />
            </div>

            <div className="space-y-1">
              <label className="font-bold text-zinc-700 dark:text-zinc-300">
                Target Delivery Window (Days)
              </label>
              <input
                type="number"
                min={1}
                max={365}
                value={deliveryDays}
                onChange={(e) => setDeliveryDays(e.target.value)}
                className="w-full rounded-xl border border-zinc-300 dark:border-zinc-700 bg-zinc-50 dark:bg-zinc-800 px-3 py-2 text-xs font-bold text-zinc-900 dark:text-zinc-100 focus:border-[#0A66C2] focus:outline-none"
              />
            </div>

            <div className="sm:col-span-2 space-y-1">
              <label className="font-bold text-zinc-700 dark:text-zinc-300">
                Deliverables &amp; Acceptance Criteria
              </label>
              <textarea
                rows={2}
                value={scopeSummary}
                onChange={(e) => setScopeSummary(e.target.value)}
                placeholder="Describe key deliverables, job-site milestones, or inspection criteria..."
                className="w-full rounded-xl border border-zinc-300 dark:border-zinc-700 bg-zinc-50 dark:bg-zinc-800 px-3 py-2 text-xs text-zinc-900 dark:text-zinc-100 focus:border-[#0A66C2] focus:outline-none resize-none"
              />
            </div>
          </div>

          {/* Automated 3-Stage ConnectLn Milestone Escrow Breakdown */}
          <div className="rounded-xl border border-emerald-200 dark:border-emerald-900/60 bg-emerald-50/70 dark:bg-emerald-950/30 p-3.5 space-y-2">
            <div className="flex items-center justify-between gap-2">
              <span className="font-extrabold text-emerald-900 dark:text-emerald-300 flex items-center gap-1.5">
                <Lock className="h-3.5 w-3.5 text-emerald-600" />
                ConnectLn Institutional Milestone Escrow Split
              </span>
              <span className="font-black text-emerald-800 dark:text-emerald-200">
                ${numericBudget.toLocaleString()} USD
              </span>
            </div>
            <div className="grid grid-cols-1 sm:grid-cols-3 gap-2 text-[11px]">
              <div className="rounded-lg bg-white dark:bg-zinc-900 border border-emerald-200/70 dark:border-emerald-800/60 p-2">
                <div className="text-[10px] font-bold text-zinc-500">Stage 1 · 35%</div>
                <div className="font-extrabold text-zinc-900 dark:text-zinc-100">${kickoffUsd.toLocaleString()}</div>
                <div className="text-[10px] text-zinc-500">Kickoff &amp; Setup</div>
              </div>
              <div className="rounded-lg bg-white dark:bg-zinc-900 border border-emerald-200/70 dark:border-emerald-800/60 p-2">
                <div className="text-[10px] font-bold text-zinc-500">Stage 2 · 30%</div>
                <div className="font-extrabold text-zinc-900 dark:text-zinc-100">${midpointUsd.toLocaleString()}</div>
                <div className="text-[10px] text-zinc-500">Midpoint Review</div>
              </div>
              <div className="rounded-lg bg-white dark:bg-zinc-900 border border-emerald-200/70 dark:border-emerald-800/60 p-2">
                <div className="text-[10px] font-bold text-zinc-500">Stage 3 · 35%</div>
                <div className="font-extrabold text-zinc-900 dark:text-zinc-100">${deliveryUsd.toLocaleString()}</div>
                <div className="text-[10px] text-zinc-500">Final Sign-Off</div>
              </div>
            </div>
          </div>

          {createdDraft && (
            <div className="rounded-xl bg-blue-50 dark:bg-blue-950/40 border border-blue-200 dark:border-blue-800 p-3 flex items-center gap-2 text-blue-900 dark:text-blue-200">
              <CheckCircle2 className="h-4 w-4 text-emerald-600 shrink-0" />
              <span>
                SOW <strong>{createdDraft.id}</strong> prepared for {createdDraft.specialistName} (${createdDraft.totalBudgetUsd.toLocaleString()}).
              </span>
            </div>
          )}

          {/* Primary Actions */}
          <div className="flex flex-col sm:flex-row items-stretch sm:items-center justify-end gap-2 pt-2 border-t border-zinc-200 dark:border-zinc-800">
            <button
              type="button"
              onClick={handleFundEscrowWallet}
              className="rounded-full border border-emerald-600 bg-emerald-50 hover:bg-emerald-100 dark:bg-emerald-950/40 dark:hover:bg-emerald-900/60 px-4 py-2 text-xs font-extrabold text-emerald-800 dark:text-emerald-300 flex items-center justify-center gap-1.5 cursor-pointer transition-colors"
            >
              <ShieldCheck className="h-3.5 w-3.5" />
              <span>Lock in Escrow Wallet</span>
            </button>

            <button
              type="button"
              onClick={handleOpenSowPdfStudio}
              className="rounded-full bg-[#0A66C2] hover:bg-[#004182] px-5 py-2 text-xs font-extrabold text-white shadow-sm flex items-center justify-center gap-1.5 cursor-pointer transition-colors"
            >
              <FileSignature className="h-3.5 w-3.5" />
              <span>Generate SOW in PDF Studio</span>
              <ArrowRight className="h-3.5 w-3.5" />
            </button>
          </div>
        </div>
      </div>
    </div>
  )
}
