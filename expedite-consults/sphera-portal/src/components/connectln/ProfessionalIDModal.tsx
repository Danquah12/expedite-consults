"use client"

import React, { useState, useMemo } from "react"
import {
  ShieldCheck,
  Copy,
  Check,
  Printer,
  CheckCircle2,
  X,
} from "lucide-react"
import { UserProfile } from "@/lib/connectln-data"
import {
  loadVerifiedProofs,
  buildVerificationQrUrl,
} from "@/lib/connectln-trust-engine"

interface ProfessionalIDModalProps {
  isOpen: boolean
  onClose: () => void
  currentUser: UserProfile
}

export function ProfessionalIDModal({
  isOpen,
  onClose,
  currentUser,
}: ProfessionalIDModalProps) {
  const [hasCopied, setHasCopied] = useState(false)
  const [qrImgFailed, setQrImgFailed] = useState(false)

  const customHandle = currentUser.name
    ? currentUser.name.toLowerCase().replace(/\s+/g, "-").replace(/[^a-z0-9-]/g, "")
    : "member"

  const verifiedProofs = useMemo(
    () =>
      loadVerifiedProofs({
        id: currentUser.id,
        name: currentUser.name,
        headline: currentUser.headline,
        profession: currentUser.profession,
      }),
    [currentUser.id, currentUser.name, currentUser.headline, currentUser.profession]
  )

  if (!isOpen) return null

  const primaryProofCode =
    verifiedProofs[0]?.verificationCode ||
    `CLN-ID-${(currentUser.id || "001").replace(/[^a-z0-9]/gi, "").slice(0, 6).toUpperCase()}`
  const verifyLink = `https://conectln.com/connectin?verifyId=${encodeURIComponent(customHandle)}&proof=${encodeURIComponent(primaryProofCode)}`
  const qrImageUrl = buildVerificationQrUrl(customHandle, primaryProofCode)

  const handleCopyLink = () => {
    navigator.clipboard?.writeText(verifyLink).catch(() => {})
    setHasCopied(true)
    setTimeout(() => setHasCopied(false), 2000)
  }

  const handlePrintJobSiteBadge = () => {
    if (typeof window === "undefined") return
    window.print()
  }

  return (
    <div
      data-testid="verified-qr-credential-pass-modal"
      className="fixed inset-0 z-[120] flex items-center justify-center bg-black/55 backdrop-blur-xs p-3 sm:p-4 animate-in fade-in duration-200"
    >
      <div className="relative w-full max-w-lg max-h-[90dvh] overflow-y-auto rounded-2xl sm:rounded-3xl border border-zinc-200 dark:border-zinc-800 bg-white dark:bg-zinc-900 p-4 sm:p-6 text-zinc-900 dark:text-zinc-100 shadow-2xl space-y-4 sm:space-y-5">
        {/* Header */}
        <div className="flex items-center justify-between border-b border-zinc-100 dark:border-zinc-800 pb-3.5 sm:pb-4">
          <div className="flex items-center gap-2.5 min-w-0">
            <span className="flex h-9 w-9 shrink-0 items-center justify-center rounded-xl bg-[#0B1F3A] text-[#E6C687] font-black text-xs shadow-xs">
              CL
            </span>
            <div className="min-w-0">
              <h3 className="font-extrabold text-xs sm:text-sm text-zinc-900 dark:text-zinc-100 flex items-center gap-1.5">
                <span className="truncate">ConnectLn Verified QR Credential Pass</span>
                <ShieldCheck className="h-4 w-4 text-emerald-600 shrink-0" />
              </h3>
              <p className="text-[11px] text-zinc-500 dark:text-zinc-400 truncate">
                Scannable Job-Site, Client &amp; Conference Badge
              </p>
            </div>
          </div>

          <button
            type="button"
            onClick={onClose}
            aria-label="Close Verified QR Pass"
            className="rounded-full p-1.5 text-zinc-400 hover:bg-zinc-100 hover:text-zinc-700 dark:hover:bg-zinc-800 dark:hover:text-zinc-200 transition-colors cursor-pointer shrink-0"
          >
            <X className="h-4 w-4" />
          </button>
        </div>

        {/* Executive Digital Wallet Pass Card */}
        <div className="rounded-2xl border border-[#D8CFC0] dark:border-zinc-700 bg-gradient-to-br from-[#0B1F3A] via-[#10294C] to-[#081529] p-4 sm:p-5 text-white shadow-lg space-y-4">
          <div className="flex flex-col sm:flex-row sm:items-start justify-between gap-4">
            <div className="flex items-center gap-3 min-w-0">
              <img
                src={currentUser.avatar}
                alt={currentUser.name}
                className="h-12 w-12 sm:h-14 sm:w-14 rounded-2xl object-cover ring-2 ring-[#E6C687]/70 shadow-sm shrink-0"
              />
              <div className="min-w-0">
                <span className="inline-flex items-center gap-1 rounded-full bg-emerald-500/20 border border-emerald-400/40 px-2 py-0.5 text-[9.5px] sm:text-[10px] font-extrabold text-emerald-300 mb-1">
                  <CheckCircle2 className="h-3 w-3 shrink-0" />
                  ACTIVE VERIFIED CREDENTIAL
                </span>
                <h4 className="font-black text-sm sm:text-base text-white truncate">
                  {currentUser.name}
                </h4>
                <p className="text-[11px] text-zinc-300 line-clamp-2 leading-snug">
                  {currentUser.headline}
                </p>
              </div>
            </div>

            {/* Real Scannable QR Code */}
            <div className="self-center sm:self-auto rounded-xl bg-white p-1.5 shrink-0 border-2 border-[#E6C687]/70 shadow-md flex flex-col items-center">
              {!qrImgFailed ? (
                <img
                  src={qrImageUrl}
                  alt={`Scan to verify ${currentUser.name} on ConnectLn`}
                  width={92}
                  height={92}
                  onError={() => setQrImgFailed(true)}
                  className="h-[92px] w-[92px] block rounded"
                />
              ) : (
                <div className="h-[92px] w-[92px] flex items-center justify-center bg-zinc-100 text-[#0B1F3A] font-mono text-[9px] font-bold text-center p-1">
                  {primaryProofCode}
                </div>
              )}
              <span className="text-[8.5px] font-black tracking-wider text-[#0B1F3A] mt-1">
                SCAN TO VERIFY
              </span>
            </div>
          </div>

          {/* Live Verified Licenses, OSHA & Insurance Proofs */}
          <div className="space-y-1.5 border-t border-white/15 pt-3">
            <div className="flex items-center justify-between text-[10px] font-bold uppercase tracking-wider text-[#E6C687]">
              <span>Verified Proof-of-Work &amp; Licenses ({verifiedProofs.length})</span>
              <span className="font-mono">{primaryProofCode}</span>
            </div>
            <div className="space-y-1.5">
              {verifiedProofs.slice(0, 3).map((pf) => (
                <div
                  key={pf.id}
                  className="rounded-xl bg-white/10 border border-white/10 px-3 py-2 flex items-center justify-between gap-2 text-[11px]"
                >
                  <div className="min-w-0">
                    <div className="font-bold text-white truncate">{pf.title}</div>
                    <div className="text-[10px] text-zinc-300 truncate">
                      {pf.issuer} · <span className="font-mono">{pf.credentialNumber}</span>
                    </div>
                  </div>
                  <span className="shrink-0 rounded-full bg-emerald-500/20 text-emerald-300 px-2 py-0.5 text-[9.5px] font-extrabold">
                    ✓ Valid
                  </span>
                </div>
              ))}
            </div>
          </div>

          {/* Verified Skills Footer */}
          <div className="flex items-center gap-1.5 flex-wrap pt-1">
            {(currentUser.skills && currentUser.skills.length > 0
              ? currentUser.skills.map((s) => (typeof s === "string" ? s : s.name))
              : ["Zero Trust", "Field Standards", "OSHA-30", "Enterprise Delivery"]
            )
              .slice(0, 5)
              .map((sk, i) => (
                <span
                  key={i}
                  className="rounded-full bg-white/10 px-2.5 py-0.5 text-[10.5px] font-semibold text-zinc-100 border border-white/15"
                >
                  {sk}
                </span>
              ))}
          </div>
        </div>

        {/* Action Buttons */}
        <div className="flex flex-col sm:flex-row items-stretch sm:items-center justify-between gap-2 pt-1">
          <button
            type="button"
            onClick={handleCopyLink}
            className="min-h-[40px] flex-1 rounded-full bg-[#0A66C2] hover:bg-[#004182] text-white font-bold py-2.5 px-4 text-xs shadow-xs transition-colors flex items-center justify-center gap-1.5 cursor-pointer"
          >
            {hasCopied ? <Check className="h-4 w-4" /> : <Copy className="h-4 w-4" />}
            <span>{hasCopied ? "Copied Verification URL!" : "Copy Verified Pass Link"}</span>
          </button>

          <div className="grid grid-cols-2 sm:flex items-center gap-2">
            <button
              type="button"
              onClick={handlePrintJobSiteBadge}
              className="min-h-[40px] rounded-full border border-zinc-300 dark:border-zinc-700 bg-zinc-50 dark:bg-zinc-800 hover:bg-zinc-100 dark:hover:bg-zinc-700 text-zinc-800 dark:text-zinc-100 font-bold px-4 py-2.5 text-xs transition-colors flex items-center justify-center gap-1.5 cursor-pointer"
            >
              <Printer className="h-3.5 w-3.5" />
              <span>Print Badge</span>
            </button>

            <button
              type="button"
              onClick={onClose}
              className="min-h-[40px] rounded-full border border-zinc-200 dark:border-zinc-700 bg-white dark:bg-zinc-800 hover:bg-zinc-100 text-zinc-700 dark:text-zinc-200 font-semibold px-4 py-2.5 text-xs transition-colors cursor-pointer"
            >
              Close
            </button>
          </div>
        </div>
      </div>
    </div>
  )
}
