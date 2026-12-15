"use client"

import React, { useCallback, useEffect, useState } from "react"
import { CheckCircle2, PhoneCall, Trash2, Voicemail } from "lucide-react"
import type { ConnectLnVoicemailItem } from "@/app/api/connectin/voicemail/route"
import { prettyClientPhone } from "./ConnectLnCellPhoneSoftphone"

export function ConnectLnVoicemailInbox({
  viewerName,
  viewerEmail,
  viewerPhone,
  onCallBack,
  onUnreadCountChange,
}: {
  viewerName?: string
  viewerEmail?: string
  viewerPhone?: string
  onCallBack: (targetNameOrPhone: string) => void
  onUnreadCountChange?: (count: number) => void
}) {
  const [items, setItems] = useState<ConnectLnVoicemailItem[]>([])
  const [loading, setLoading] = useState(true)
  const [editingVmId, setEditingVmId] = useState<string | null>(null)
  const [editingVmDraft, setEditingVmDraft] = useState<string>("")
  const [copiedVmId, setCopiedVmId] = useState<string | null>(null)

  const sanitizeVoicemailTranscript = (raw?: string): string => {
    const str = String(raw || "").trim()
    if (!str) return ""
    const vmMatch = /(?:https?:\/\/[^\s[\]]+?)?(?:\[\[)?VOICE\|(\d+)\|([^|\]]*)/.exec(str)
    if (vmMatch) return (vmMatch[2] || "").trim()
    return str
      .replace(/^(?:https?:\/\/[^\s[\]]+?)?(?:\[\[)?VOICE\|\d+\|/i, "")
      .replace(/\|data:audio\/[^\]]*(\]\])?$/s, "")
      .trim()
  }

  const saveEditedVoicemail = async (id: string) => {
    const clean = sanitizeVoicemailTranscript(editingVmDraft)
    if (!clean) return
    setItems((prev) => prev.map((v) => (v.id === id ? { ...v, transcript: clean } : v)))
    setEditingVmId(null)
    setEditingVmDraft("")
    await fetch("/api/connectin/voicemail", {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ action: "edit", id, transcript: clean }),
    }).catch(() => {})
  }

  const fetchVoicemails = useCallback(async () => {
    if (!viewerName && !viewerEmail && !viewerPhone) {
      setLoading(false)
      return
    }
    try {
      const qs = new URLSearchParams()
      if (viewerName) qs.set("viewerName", viewerName)
      if (viewerEmail) qs.set("viewerEmail", viewerEmail)
      if (viewerPhone) qs.set("viewerPhone", viewerPhone)
      const res = await fetch(`/api/connectin/voicemail?${qs.toString()}`, { cache: "no-store" })
      const data = await res.json()
      if (data?.ok && Array.isArray(data.voicemails)) {
        setItems(data.voicemails)
        onUnreadCountChange?.(Number(data.unreadCount) || 0)
      }
    } catch {
      // ignore
    } finally {
      setLoading(false)
    }
  }, [viewerName, viewerEmail, viewerPhone, onUnreadCountChange])

  useEffect(() => {
    void fetchVoicemails()
    const timer = setInterval(() => {
      if (typeof document !== 'undefined' && document.hidden) return
      void fetchVoicemails()
    }, 60000)
    return () => clearInterval(timer)
  }, [fetchVoicemails])

  const markRead = async (id: string) => {
    setItems((prev) => prev.map((v) => (v.id === id ? { ...v, read: true } : v)))
    await fetch("/api/connectin/voicemail", {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ action: "mark_read", id, read: true }),
    }).catch(() => {})
    void fetchVoicemails()
  }

  const removeItem = async (id: string) => {
    setItems((prev) => prev.filter((v) => v.id !== id))
    await fetch("/api/connectin/voicemail", {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ action: "delete", id }),
    }).catch(() => {})
    void fetchVoicemails()
  }

  if (loading) {
    return (
      <div className="p-6 text-center text-xs font-semibold text-[#78716C]">
        Loading voicemails...
      </div>
    )
  }

  if (items.length === 0) {
    return (
      <div className="p-6 text-center space-y-2">
        <div className="w-10 h-10 rounded-full bg-[#EFE8DA] text-[#7C4225] flex items-center justify-center mx-auto">
          <Voicemail className="h-5 w-5" />
        </div>
        <p className="text-xs font-bold text-[#1C1917]">No Voicemails Yet</p>
        <p className="text-[11px] text-[#78716C]">
          When callers leave a voice message while a call goes unanswered, audio &amp; transcripts appear here.
        </p>
      </div>
    )
  }

  const viewerNorm = (viewerName || "").trim().toLowerCase()

  return (
    <div className="space-y-2 p-2">
      {items.map((vm) => {
        const isOutgoingByMe =
          Boolean(viewerNorm) &&
          vm.callerName.trim().toLowerCase().replace(/[^a-z0-9]/g, "") ===
            viewerNorm.replace(/[^a-z0-9]/g, "")
        const fallbackTts = `/api/connectin/tts?text=${encodeURIComponent(
          vm.transcript || "Voicemail recorded on ConnectLn"
        )}&lang=en&speaker=${encodeURIComponent(vm.callerName || "Caller")}`
        const playableSrc =
          vm.audioDataUrl && vm.audioDataUrl.startsWith("data:audio/")
            ? vm.audioDataUrl
            : fallbackTts

        return (
          <div
            key={vm.id}
            className={`rounded-2xl border p-3 space-y-2 transition-colors ${
              vm.read || isOutgoingByMe
                ? "bg-[#FBF8F3] border-[#E0D6C5]"
                : "bg-amber-50/90 border-amber-300 shadow-2xs"
            }`}
          >
            <div className="flex items-start justify-between gap-2">
              <div className="min-w-0">
                <p className="text-xs font-extrabold text-[#1C1917] flex items-center gap-1.5 truncate">
                  {!vm.read && !isOutgoingByMe && (
                    <span className="h-2 w-2 rounded-full bg-[#7C4225] shrink-0" />
                  )}
                  <span>
                    {vm.messageType === "text"
                      ? isOutgoingByMe
                        ? `💬 Meeting Message → ${vm.recipientName}`
                        : `💬 Meeting Message from ${vm.callerName}`
                      : isOutgoingByMe
                      ? `🎙️ Your Recorded Voice → ${vm.recipientName}`
                      : `📥 From ${vm.callerName}`}
                  </span>
                </p>
                <p className="text-[10.5px] text-[#78716C]">
                  {vm.groupTitle ? `👥 ${vm.groupTitle} · ` : ""}
                  {vm.callerPhone ? `${prettyClientPhone(vm.callerPhone)} · ` : ""}
                  {vm.messageType === "text" ? "Text Note · " : `${vm.durationSec}s · `}
                  {vm.audioDataUrl && vm.audioDataUrl.startsWith("data:audio/")
                    ? "Live Microphone Recording · "
                    : ""}
                  {new Date(vm.createdAtIso).toLocaleString([], {
                    month: "short",
                    day: "numeric",
                    hour: "numeric",
                    minute: "2-digit",
                  })}
                </p>
              </div>
              <div className="flex items-center gap-1 shrink-0">
                <button
                  type="button"
                  onClick={() =>
                    onCallBack(
                      isOutgoingByMe
                        ? vm.recipientPhone || vm.recipientName
                        : vm.callerPhone || vm.callerName
                    )
                  }
                  className="rounded-lg bg-[#7C4225] hover:bg-[#5E3119] px-2 py-1 text-[10.5px] font-bold text-white flex items-center gap-1 cursor-pointer"
                  title="Call back"
                >
                  <PhoneCall className="h-3 w-3" />
                  <span>{isOutgoingByMe ? "Call Again" : "Call Back"}</span>
                </button>
                {!vm.read && !isOutgoingByMe && (
                  <button
                    type="button"
                    onClick={() => void markRead(vm.id)}
                    className="rounded-lg bg-[#EFE8DA] hover:bg-[#E2D9C8] p-1 text-[#5E3119] cursor-pointer"
                    title="Mark as read"
                  >
                    <CheckCircle2 className="h-3.5 w-3.5" />
                  </button>
                )}
                <button
                  type="button"
                  onClick={() => void removeItem(vm.id)}
                  className="rounded-lg bg-rose-50 hover:bg-rose-100 p-1 text-rose-700 cursor-pointer"
                  title="Delete voicemail"
                >
                  <Trash2 className="h-3.5 w-3.5" />
                </button>
              </div>
            </div>

            <audio
              controls
              preload="metadata"
              data-connectln-call-audio="true"
              data-connectln-voicemail="true"
              src={
                vm.audioDataUrl &&
                vm.audioDataUrl.startsWith("data:audio/webm") &&
                typeof document !== "undefined" &&
                !document.createElement("audio").canPlayType('audio/webm; codecs="opus"')
                  ? fallbackTts
                  : playableSrc
              }
              onError={(e) => {
                if (e.currentTarget.src !== fallbackTts) {
                  e.currentTarget.src = fallbackTts
                }
              }}
              onPlay={(e) => {
                if (typeof window !== "undefined") {
                  ;(window as any).__connectlnCallSilenceActive = false
                }
                e.currentTarget.muted = false
                e.currentTarget.volume = 1.0
                if (!vm.read) void markRead(vm.id)
              }}
              className="w-full h-8"
            />

            {editingVmId === vm.id ? (
              <div className="space-y-1.5">
                <input
                  type="text"
                  value={editingVmDraft}
                  onChange={(e) => setEditingVmDraft(e.target.value)}
                  onKeyDown={(e) => {
                    if (e.key === "Enter") {
                      e.preventDefault()
                      void saveEditedVoicemail(vm.id)
                    } else if (e.key === "Escape") {
                      setEditingVmId(null)
                    }
                  }}
                  className="w-full rounded-lg bg-white text-[#1C1917] px-2.5 py-1 text-xs border border-[#7C4225] focus:outline-none"
                  autoFocus
                />
                <div className="flex items-center justify-end gap-1.5">
                  <button
                    type="button"
                    onClick={() => setEditingVmId(null)}
                    className="px-2 py-0.5 rounded bg-[#EFE8DA] text-[10px] font-bold text-[#5E3119] cursor-pointer"
                  >
                    Cancel
                  </button>
                  <button
                    type="button"
                    onClick={() => void saveEditedVoicemail(vm.id)}
                    className="px-2 py-0.5 rounded bg-[#7C4225] text-[10px] font-extrabold text-white cursor-pointer"
                  >
                    Save
                  </button>
                </div>
              </div>
            ) : (
              vm.transcript && (
                <p className="text-[11.5px] text-[#3D3730] bg-white/80 rounded-xl px-2.5 py-1.5 border border-[#E0D6C5]/70">
                  &ldquo;{sanitizeVoicemailTranscript(vm.transcript)}&rdquo;
                </p>
              )
            )}

            {/* Action Bar: Copy | Edit | Delete | Seen */}
            <div className="pt-1 flex items-center justify-end gap-2.5 text-[10.5px] font-bold text-[#5E3119]">
              <button
                type="button"
                data-testid="copy-voicemail-btn"
                onClick={() => {
                  const cleanTxt = sanitizeVoicemailTranscript(vm.transcript) || `${vm.callerName} voicemail (${vm.durationSec}s)`
                  navigator.clipboard?.writeText(cleanTxt).catch(() => {})
                  setCopiedVmId(vm.id)
                  setTimeout(() => setCopiedVmId((prev) => (prev === vm.id ? null : prev)), 2000)
                }}
                className="hover:underline cursor-pointer"
                title="Copy voicemail transcript"
              >
                {copiedVmId === vm.id ? "✓ Copied" : "📋 Copy"}
              </button>
              <button
                type="button"
                data-testid="edit-voicemail-btn"
                onClick={() => {
                  setEditingVmId(vm.id)
                  setEditingVmDraft(sanitizeVoicemailTranscript(vm.transcript))
                }}
                className="hover:underline cursor-pointer"
                title="Edit voicemail transcript"
              >
                ✏️ Edit
              </button>
              <button
                type="button"
                data-testid="delete-voicemail-btn"
                onClick={() => void removeItem(vm.id)}
                className="hover:underline text-rose-700 cursor-pointer"
                title="Delete voicemail"
              >
                🗑️ Delete
              </button>
              <span className="font-extrabold text-emerald-700">✓✓ Seen</span>
            </div>
          </div>
        )
      })}
    </div>
  )
}
