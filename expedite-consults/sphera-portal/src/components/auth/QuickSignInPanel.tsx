"use client"

import React, { useState } from "react"
import { Fingerprint, Mail, CheckCircle2, Loader2, ShieldCheck } from "lucide-react"

interface QuickSignInPanelProps {
  emailHint?: string
  rememberDevice: boolean
  onRememberDeviceChange: (val: boolean) => void
  onGoogle: () => void
  onMicrosoft: () => void
  isParentLoading?: boolean
  onSignedIn?: () => void
}

function b64UrlToUint8(b64: string): Uint8Array {
  const padded = b64.replace(/-/g, "+").replace(/_/g, "/") + "=".repeat((4 - (b64.length % 4)) % 4)
  const raw = atob(padded)
  const out = new Uint8Array(raw.length)
  for (let i = 0; i < raw.length; i++) out[i] = raw.charCodeAt(i)
  return out
}

function bufToB64Url(buf: ArrayBuffer): string {
  const bytes = new Uint8Array(buf)
  let s = ""
  for (let i = 0; i < bytes.length; i++) s += String.fromCharCode(bytes[i])
  return btoa(s).replace(/\+/g, "-").replace(/\//g, "_").replace(/=+$/, "")
}

export function QuickSignInPanel({
  emailHint = "",
  rememberDevice,
  onRememberDeviceChange,
  onGoogle,
  onMicrosoft,
  isParentLoading = false,
  onSignedIn,
}: QuickSignInPanelProps) {
  const [showMagicForm, setShowMagicForm] = useState(false)
  const [magicEmail, setMagicEmail] = useState(emailHint)
  const [busy, setBusy] = useState<"magic" | "passkey" | null>(null)
  const [statusMsg, setStatusMsg] = useState<{ kind: "ok" | "err"; text: string } | null>(null)

  const handleMagicLink = async (e: React.FormEvent) => {
    e.preventDefault()
    const targetEmail = (magicEmail || emailHint || "").trim()
    if (!targetEmail || !targetEmail.includes("@")) {
      setStatusMsg({ kind: "err", text: "Enter a valid email address for your 1-click link." })
      return
    }
    setBusy("magic")
    setStatusMsg(null)
    try {
      const res = await fetch("/api/connectin/auth/magic-link", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ email: targetEmail, rememberDevice }),
      })
      const data = await res.json().catch(() => ({}))
      if (!res.ok) {
        setStatusMsg({ kind: "err", text: data.error || "Could not send sign-in link." })
      } else {
        setStatusMsg({
          kind: "ok",
          text: data.message || `1-click sign-in link sent to ${targetEmail}.`,
        })
      }
    } catch {
      setStatusMsg({ kind: "err", text: "Network error sending sign-in link." })
    } finally {
      setBusy(null)
    }
  }

  const handlePasskeySignIn = async () => {
    if (typeof window === "undefined" || !("PublicKeyCredential" in window)) {
      setStatusMsg({
        kind: "err",
        text: "Passkeys aren't supported in this browser. Try Google, Microsoft, or Email Link.",
      })
      return
    }
    setBusy("passkey")
    setStatusMsg(null)
    try {
      const optRes = await fetch("/api/connectin/auth/passkey", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ action: "login-options", email: (magicEmail || emailHint || "").trim() }),
      })
      const opt = await optRes.json().catch(() => ({}))
      if (!optRes.ok || !opt.challenge) {
        throw new Error(opt.error || "Could not start passkey sign-in.")
      }
      const assertion = (await navigator.credentials.get({
        publicKey: {
          challenge: b64UrlToUint8(opt.challenge) as BufferSource,
          rpId: opt.rpId,
          userVerification: "preferred",
          allowCredentials: Array.isArray(opt.allowCredentials)
            ? opt.allowCredentials.map((c: { id: string }) => ({
                id: b64UrlToUint8(c.id) as BufferSource,
                type: "public-key" as const,
              }))
            : undefined,
          timeout: 60000,
        },
      })) as PublicKeyCredential | null
      if (!assertion) throw new Error("Passkey prompt was cancelled.")
      const resp = assertion.response as AuthenticatorAssertionResponse
      const verifyRes = await fetch("/api/connectin/auth/passkey", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          action: "login-verify",
          credentialId: bufToB64Url(assertion.rawId),
          clientDataJSON: bufToB64Url(resp.clientDataJSON),
          authenticatorData: bufToB64Url(resp.authenticatorData),
          signature: bufToB64Url(resp.signature),
          challengeToken: opt.challengeToken,
          rememberDevice,
        }),
      })
      const verifyData = await verifyRes.json().catch(() => ({}))
      if (!verifyRes.ok) {
        throw new Error(verifyData.error || "Passkey not recognized. Sign in once with email first.")
      }
      if (onSignedIn) onSignedIn()
      else window.location.href = "/connectin"
    } catch (err: any) {
      setStatusMsg({ kind: "err", text: err?.message || "Passkey sign-in failed." })
    } finally {
      setBusy(null)
    }
  }

  return (
    <div className="space-y-3">
      {/* Fast 1-Click SSO Buttons at Top */}
      <div className="grid grid-cols-1 sm:grid-cols-2 gap-2.5">
        <button
          type="button"
          onClick={onGoogle}
          disabled={isParentLoading || Boolean(busy)}
          className="w-full rounded-full border border-zinc-300 dark:border-zinc-700 bg-white dark:bg-zinc-800 hover:bg-zinc-50 dark:hover:bg-zinc-750 py-2.5 px-3.5 min-h-[44px] text-xs font-bold text-zinc-800 dark:text-zinc-100 transition flex items-center justify-center gap-2 cursor-pointer shadow-xs"
        >
          <span className="font-black text-[#4285F4]">G</span>
          <span>Continue with Google</span>
        </button>
        <button
          type="button"
          onClick={onMicrosoft}
          disabled={isParentLoading || Boolean(busy)}
          className="w-full rounded-full border border-zinc-300 dark:border-zinc-700 bg-white dark:bg-zinc-800 hover:bg-zinc-50 dark:hover:bg-zinc-750 py-2.5 px-3.5 min-h-[44px] text-xs font-bold text-zinc-800 dark:text-zinc-100 transition flex items-center justify-center gap-2 cursor-pointer shadow-xs"
        >
          <span className="inline-grid grid-cols-2 gap-[1.5px] w-3 h-3">
            <span className="bg-[#f25022]" />
            <span className="bg-[#7fba00]" />
            <span className="bg-[#00a4ef]" />
            <span className="bg-[#ffb900]" />
          </span>
          <span>Continue with Microsoft</span>
        </button>
      </div>

      {/* Passwordless Passkey & 1-Click Email Link Row */}
      <div className="grid grid-cols-2 gap-2">
        <button
          type="button"
          onClick={handlePasskeySignIn}
          disabled={isParentLoading || Boolean(busy)}
          className="rounded-xl border border-emerald-200 dark:border-emerald-900/60 bg-emerald-50/70 dark:bg-emerald-950/30 hover:bg-emerald-100/70 py-2 px-2.5 text-[11.5px] font-bold text-emerald-800 dark:text-emerald-300 flex items-center justify-center gap-1.5 cursor-pointer transition"
        >
          {busy === "passkey" ? (
            <Loader2 className="h-3.5 w-3.5 animate-spin" />
          ) : (
            <Fingerprint className="h-3.5 w-3.5" />
          )}
          <span>Passkey / Face ID</span>
        </button>
        <button
          type="button"
          onClick={() => {
            setShowMagicForm((v) => !v)
            if (!magicEmail && emailHint) setMagicEmail(emailHint)
            setStatusMsg(null)
          }}
          disabled={isParentLoading || Boolean(busy)}
          className="rounded-xl border border-sky-200 dark:border-sky-900/60 bg-sky-50/70 dark:bg-sky-950/30 hover:bg-sky-100/70 py-2 px-2.5 text-[11.5px] font-bold text-[#0A66C2] dark:text-sky-300 flex items-center justify-center gap-1.5 cursor-pointer transition"
        >
          <Mail className="h-3.5 w-3.5" />
          <span>1-Click Email Link</span>
        </button>
      </div>

      {showMagicForm && (
        <form onSubmit={handleMagicLink} className="flex gap-2">
          <input
            type="email"
            value={magicEmail}
            onChange={(e) => setMagicEmail(e.target.value)}
            placeholder="you@company.com"
            required
            className="flex-1 min-w-0 rounded-xl border border-zinc-300 dark:border-zinc-700 bg-white dark:bg-zinc-900 px-3 py-2 text-xs text-zinc-900 dark:text-zinc-100 focus:outline-none focus:ring-2 focus:ring-[#0A66C2]"
          />
          <button
            type="submit"
            disabled={busy === "magic"}
            className="rounded-xl bg-[#0A66C2] hover:bg-[#004182] text-white text-xs font-bold px-3.5 py-2 shrink-0 cursor-pointer disabled:opacity-60"
          >
            {busy === "magic" ? "Sending..." : "Send Link"}
          </button>
        </form>
      )}

      {statusMsg && (
        <div
          className={`rounded-xl px-3 py-2 text-[11.5px] font-medium flex items-start gap-2 ${
            statusMsg.kind === "ok"
              ? "bg-emerald-50 border border-emerald-200 text-emerald-800 dark:bg-emerald-950/40 dark:border-emerald-900 dark:text-emerald-300"
              : "bg-red-50 border border-red-200 text-red-700 dark:bg-red-950/40 dark:border-red-900 dark:text-red-300"
          }`}
        >
          {statusMsg.kind === "ok" && <CheckCircle2 className="h-3.5 w-3.5 mt-0.5 shrink-0" />}
          <span>{statusMsg.text}</span>
        </div>
      )}

      {/* 30-Day Trusted Device Toggle */}
      <label className="flex items-center gap-2 text-[11.5px] text-zinc-600 dark:text-zinc-400 cursor-pointer select-none pt-0.5">
        <input
          type="checkbox"
          checked={rememberDevice}
          onChange={(e) => onRememberDeviceChange(e.target.checked)}
          className="h-3.5 w-3.5 rounded accent-[#0A66C2]"
        />
        <ShieldCheck className="h-3.5 w-3.5 text-emerald-600 shrink-0" />
        <span>Remember this device for 30 days (skip 2FA on trusted device)</span>
      </label>

      <div className="relative flex py-1 items-center">
        <div className="flex-grow border-t border-zinc-200 dark:border-zinc-700" />
        <span className="shrink mx-3 text-[10.5px] font-semibold uppercase tracking-wide text-zinc-400">
          or sign in with email / phone
        </span>
        <div className="flex-grow border-t border-zinc-200 dark:border-zinc-700" />
      </div>
    </div>
  )
}
