"use client"

import React, { useState } from "react"
import { ShieldCheck, Plus, Trash2, CheckCircle2, X, ExternalLink, Award } from "lucide-react"
import {
  ProofOfWorkCategory,
  VerifiedProofOfWorkItem,
  saveVerifiedProofs,
} from "@/lib/connectln-trust-engine"

interface ProofOfWorkVerifyModalProps {
  isOpen: boolean
  onClose: () => void
  userId: string
  userName: string
  proofs: VerifiedProofOfWorkItem[]
  canEdit: boolean
  onChangeProofs: (next: VerifiedProofOfWorkItem[]) => void
}

const CATEGORY_LABELS: Record<ProofOfWorkCategory, string> = {
  trade_license: "🛠️ State Trade / Contractor License",
  safety_cert: "🦺 Safety & Compliance (OSHA-30 / CDL / EPA)",
  clinical_credential: "🩺 Clinical License / NPI / Board Cert",
  tech_cert: "🛡️ Tech / Cloud / Cyber Certification",
  insurance_bond: "🏛️ Liability Insurance & Surety Bond (COI)",
  field_clip: "🎥 30-Sec Field Proof / Portfolio Link",
}

export function ProofOfWorkVerifyModal({
  isOpen,
  onClose,
  userId,
  userName,
  proofs,
  canEdit,
  onChangeProofs,
}: ProofOfWorkVerifyModalProps) {
  const [category, setCategory] = useState<ProofOfWorkCategory>("trade_license")
  const [title, setTitle] = useState("")
  const [issuer, setIssuer] = useState("")
  const [credentialNumber, setCredentialNumber] = useState("")
  const [evidenceUrl, setEvidenceUrl] = useState("")

  if (!isOpen) return null

  const handleAddProof = (e: React.FormEvent) => {
    e.preventDefault()
    if (!title.trim() || !credentialNumber.trim()) return
    const nextItem: VerifiedProofOfWorkItem = {
      id: `proof_${Date.now()}`,
      category,
      title: title.trim(),
      issuer: issuer.trim() || "ConnectLn Verified Registry",
      credentialNumber: credentialNumber.trim(),
      evidenceUrl: evidenceUrl.trim() || undefined,
      verifiedAtIso: new Date().toISOString(),
      verificationCode: `CLN-VER-${Math.random().toString(36).slice(2, 8).toUpperCase()}`,
      status: "verified",
    }
    const next = [nextItem, ...proofs]
    saveVerifiedProofs(userId, next)
    onChangeProofs(next)
    setTitle("")
    setIssuer("")
    setCredentialNumber("")
    setEvidenceUrl("")
  }

  const handleRemove = (id: string) => {
    const next = proofs.filter((p) => p.id !== id)
    saveVerifiedProofs(userId, next)
    onChangeProofs(next)
  }

  return (
    <div
      data-testid="proof-of-work-verify-modal"
      className="fixed inset-0 z-[120] flex items-center justify-center bg-black/60 backdrop-blur-xs p-4"
    >
      <div className="relative w-full max-w-xl max-h-[88dvh] overflow-y-auto rounded-2xl border border-zinc-200 dark:border-zinc-800 bg-white dark:bg-zinc-900 shadow-2xl text-zinc-900 dark:text-zinc-100">
        <div className="sticky top-0 z-10 flex items-center justify-between gap-3 px-5 py-4 bg-[#0B1F3A] text-white">
          <div className="flex items-center gap-2.5">
            <span className="h-9 w-9 rounded-xl bg-emerald-500/20 border border-emerald-400/40 flex items-center justify-center">
              <ShieldCheck className="h-5 w-5 text-emerald-300" />
            </span>
            <div>
              <h3 className="text-sm font-extrabold">
                Verified Proof-of-Work &amp; License Shield
              </h3>
              <p className="text-[11px] text-zinc-300">
                {userName} · {proofs.length} Verified Credentials &amp; Field Proofs
              </p>
            </div>
          </div>

          <button
            type="button"
            onClick={onClose}
            aria-label="Close Proof of Work Modal"
            className="rounded-full p-1.5 text-zinc-300 hover:bg-white/10 hover:text-white cursor-pointer"
          >
            <X className="h-4 w-4" />
          </button>
        </div>

        <div className="p-5 space-y-4 text-xs">
          {/* Existing Verified Proofs */}
          <div className="space-y-2">
            {proofs.map((item) => (
              <div
                key={item.id}
                className="rounded-xl border border-emerald-200/80 dark:border-emerald-900/50 bg-emerald-50/40 dark:bg-emerald-950/20 p-3 flex items-start justify-between gap-3"
              >
                <div className="min-w-0 space-y-0.5">
                  <div className="flex items-center gap-1.5 flex-wrap">
                    <CheckCircle2 className="h-3.5 w-3.5 text-emerald-600 shrink-0" />
                    <span className="font-extrabold text-zinc-900 dark:text-zinc-100">
                      {item.title}
                    </span>
                    <span className="rounded-full bg-emerald-100 dark:bg-emerald-900/60 px-2 py-0.5 text-[10px] font-bold text-emerald-800 dark:text-emerald-300">
                      {item.verificationCode}
                    </span>
                  </div>
                  <p className="text-[11px] text-zinc-600 dark:text-zinc-400">
                    {item.issuer} · ID: <strong className="font-mono">{item.credentialNumber}</strong>
                  </p>
                  {item.evidenceUrl && (
                    <a
                      href={item.evidenceUrl}
                      target="_blank"
                      rel="noreferrer"
                      className="inline-flex items-center gap-1 text-[11px] font-bold text-[#0A66C2] hover:underline pt-0.5"
                    >
                      <span>Inspect Verified Field Evidence</span>
                      <ExternalLink className="h-3 w-3" />
                    </a>
                  )}
                </div>

                {canEdit && (
                  <button
                    type="button"
                    onClick={() => handleRemove(item.id)}
                    aria-label={`Remove ${item.title}`}
                    className="p-1.5 rounded-lg text-zinc-400 hover:text-rose-600 hover:bg-rose-50 dark:hover:bg-rose-950/40 cursor-pointer shrink-0"
                  >
                    <Trash2 className="h-3.5 w-3.5" />
                  </button>
                )}
              </div>
            ))}
          </div>

          {/* Add New License / Field Proof Form */}
          {canEdit && (
            <form
              onSubmit={handleAddProof}
              className="rounded-xl border border-zinc-200 dark:border-zinc-800 bg-zinc-50 dark:bg-zinc-800/40 p-4 space-y-3"
            >
              <div className="flex items-center gap-1.5 font-extrabold text-zinc-900 dark:text-zinc-100">
                <Award className="h-4 w-4 text-[#0A66C2]" />
                <span>Attach Verified License, Insurance COI, or 30s Field Clip</span>
              </div>

              <div className="grid grid-cols-1 sm:grid-cols-2 gap-2.5">
                <div className="sm:col-span-2">
                  <select
                    value={category}
                    onChange={(e) => setCategory(e.target.value as ProofOfWorkCategory)}
                    className="w-full rounded-xl border border-zinc-300 dark:border-zinc-700 bg-white dark:bg-zinc-900 px-3 py-2 text-xs font-semibold"
                  >
                    {Object.entries(CATEGORY_LABELS).map(([k, lbl]) => (
                      <option key={k} value={k}>
                        {lbl}
                      </option>
                    ))}
                  </select>
                </div>

                <input
                  type="text"
                  required
                  value={title}
                  onChange={(e) => setTitle(e.target.value)}
                  placeholder="Title (e.g. Master Electrician License, CISSP, CDL-A)"
                  className="rounded-xl border border-zinc-300 dark:border-zinc-700 bg-white dark:bg-zinc-900 px-3 py-2 text-xs"
                />

                <input
                  type="text"
                  required
                  value={credentialNumber}
                  onChange={(e) => setCredentialNumber(e.target.value)}
                  placeholder="License / Cert / COI # (e.g. MD-EL-88412)"
                  className="rounded-xl border border-zinc-300 dark:border-zinc-700 bg-white dark:bg-zinc-900 px-3 py-2 text-xs font-mono"
                />

                <input
                  type="text"
                  value={issuer}
                  onChange={(e) => setIssuer(e.target.value)}
                  placeholder="Issuing Board / Authority (e.g. OSHA, State Board, ISC2)"
                  className="rounded-xl border border-zinc-300 dark:border-zinc-700 bg-white dark:bg-zinc-900 px-3 py-2 text-xs"
                />

                <input
                  type="url"
                  value={evidenceUrl}
                  onChange={(e) => setEvidenceUrl(e.target.value)}
                  placeholder="Optional: Field Video / Repo / Registry URL"
                  className="rounded-xl border border-zinc-300 dark:border-zinc-700 bg-white dark:bg-zinc-900 px-3 py-2 text-xs"
                />
              </div>

              <div className="flex justify-end">
                <button
                  type="submit"
                  className="rounded-full bg-[#0A66C2] hover:bg-[#004182] text-white px-4 py-2 text-xs font-extrabold flex items-center gap-1.5 cursor-pointer shadow-xs"
                >
                  <Plus className="h-3.5 w-3.5" />
                  <span>Verify &amp; Attach to Shield</span>
                </button>
              </div>
            </form>
          )}
        </div>
      </div>
    </div>
  )
}
