"use client"

import React, { useEffect, useState } from "react"
import Link from "next/link"
import { ConnectLnPdfStudioApp } from "@/components/connectln/ConnectLnPdfStudioApp"
import { ConnectInLogo } from "@/components/brand/ConnectInLogo"

export default function ConnectLnPdfStudioStandalonePage() {
  const [isScopedEsignEnvelope, setIsScopedEsignEnvelope] = useState(false)

  useEffect(() => {
    if (typeof window === "undefined") return
    const params = new URLSearchParams(window.location.search)
    const mode = (params.get("mode") || "").trim().toLowerCase()
    const scoped = (params.get("scoped") || "").trim()
    if (mode === "esign" || scoped === "1") {
      setIsScopedEsignEnvelope(true)
    }
  }, [])

  return (
    <div className="min-h-screen bg-[#FAF7F2] flex flex-col">
      <header className="bg-white border-b border-slate-200 px-4 py-2.5 flex items-center justify-between">
        <div className="flex items-center gap-3">
          <div className="flex items-center gap-2">
            <ConnectInLogo size="sm" showSubtitle={false} />
          </div>
          <span className="h-5 w-px bg-slate-200" />
          <span className="text-xs font-black uppercase tracking-wider text-rose-700">
            {isScopedEsignEnvelope
              ? "🔒 ConnectLn Document Cloud · Restricted Recipient E-Signature Envelope"
              : "ConnectLn PDF Studio & Document Cloud E-Sign"}
          </span>
        </div>
        {isScopedEsignEnvelope ? (
          <div className="flex items-center gap-2">
            <span className="px-3 py-1 rounded-full bg-emerald-50 border border-emerald-300 text-[11px] font-extrabold text-emerald-800">
              ✓ Scoped Access: Authorized Document &amp; E-Sign Only
            </span>
          </div>
        ) : (
          <div className="flex items-center gap-2">
            <Link
              href="/connectin?tab=messaging"
              className="px-3 py-1.5 rounded-full bg-slate-100 hover:bg-slate-200 text-xs font-bold text-slate-800"
            >
              📬 Open ConnectLn Inbox
            </Link>
            <Link
              href="/connectin"
              className="px-3.5 py-1.5 rounded-full bg-[#0A66C2] hover:bg-[#004182] text-xs font-extrabold text-white"
            >
              ← Back to ConnectLn
            </Link>
          </div>
        )}
      </header>
      <main className="flex-1 max-w-[1480px] w-full mx-auto p-3 sm:p-5">
        <ConnectLnPdfStudioApp />
      </main>
    </div>
  )
}
