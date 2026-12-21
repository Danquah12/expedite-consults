"use client"

import React, { useCallback, useEffect, useState } from "react"
import { X, Send, RefreshCw, MessageSquareText, CheckCircle2, ArrowUpRight, ArrowDownLeft, Loader2 } from "lucide-react"

interface SmsRecord {
  id: string
  sid?: string
  direction: "outbound" | "inbound"
  from: string
  to: string
  recipientName?: string
  senderName?: string
  body: string
  status: string
  createdAt: string
}

interface ConnectLnSmsPanelModalProps {
  open: boolean
  onClose: () => void
  senderName?: string
  initialToPhone?: string
  initialRecipientName?: string
}

export function ConnectLnSmsPanelModal({
  open,
  onClose,
  senderName = "ConnectLn",
  initialToPhone = "",
  initialRecipientName = "",
}: ConnectLnSmsPanelModalProps) {
  const [fromNumber, setFromNumber] = useState("+18333022830")
  const [toPhone, setToPhone] = useState(initialToPhone)
  const [recipientName, setRecipientName] = useState(initialRecipientName)
  const [messageBody, setMessageBody] = useState("")
  const [messages, setMessages] = useState<SmsRecord[]>([])
  const [loading, setLoading] = useState(false)
  const [sending, setSending] = useState(false)
  const [errorMsg, setErrorMsg] = useState<string | null>(null)
  const [successMsg, setSuccessMsg] = useState<string | null>(null)

  const loadSmsLog = useCallback(async () => {
    setLoading(true)
    try {
      const res = await fetch("/api/connectin/sms", { cache: "no-store" })
      if (res.ok) {
        const data = await res.json()
        if (data?.fromNumber) setFromNumber(String(data.fromNumber))
        if (Array.isArray(data?.messages)) setMessages(data.messages)
      }
    } catch {
      // ignore transient error
    } finally {
      setLoading(false)
    }
  }, [])

  useEffect(() => {
    if (!open) return
    if (initialToPhone) setToPhone(initialToPhone)
    if (initialRecipientName) setRecipientName(initialRecipientName)
    void loadSmsLog()
    const timer = window.setInterval(() => {
      void loadSmsLog()
    }, 8000)
    return () => window.clearInterval(timer)
  }, [open, initialToPhone, initialRecipientName, loadSmsLog])

  if (!open) return null

  const handleSendSms = async (e: React.FormEvent) => {
    e.preventDefault()
    setErrorMsg(null)
    setSuccessMsg(null)
    if (!toPhone.trim() || !messageBody.trim()) {
      setErrorMsg("Enter both a recipient phone number and a message.")
      return
    }
    setSending(true)
    try {
      const res = await fetch("/api/connectin/sms", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          to: toPhone.trim(),
          message: messageBody.trim(),
          recipientName: recipientName.trim() || undefined,
          senderName,
        }),
      })
      const data = await res.json().catch(() => ({}))
      if (!res.ok || !data?.success) {
        setErrorMsg(data?.error || "Failed to send SMS.")
      } else {
        setSuccessMsg(`SMS dispatched via ${data.from || fromNumber} (SID: ${data.message?.sid || "queued"})`)
        setMessageBody("")
        if (data.message) {
          setMessages((prev) => [data.message, ...prev.filter((m) => m.id !== data.message.id)])
        }
      }
    } catch {
      setErrorMsg("Network error while sending SMS.")
    } finally {
      setSending(false)
    }
  }

  return (
    <div
      data-testid="connectln-sms-modal"
      className="fixed inset-0 z-[10000] flex items-center justify-center bg-black/55 backdrop-blur-xs p-3 sm:p-5"
      onClick={onClose}
    >
      <div
        onClick={(e) => e.stopPropagation()}
        className="w-full max-w-2xl max-h-[88vh] rounded-2xl border border-slate-200 bg-white shadow-2xl flex flex-col overflow-hidden animate-in fade-in zoom-in-95 duration-150"
      >
        {/* Header */}
        <div className="flex items-center justify-between gap-3 px-5 py-3.5 border-b border-slate-200 bg-slate-50">
          <div className="flex items-center gap-2.5 min-w-0">
            <div className="h-9 w-9 rounded-xl bg-emerald-600 text-white flex items-center justify-center shrink-0">
              <MessageSquareText className="h-4.5 w-4.5" />
            </div>
            <div className="min-w-0">
              <div className="flex items-center gap-2 flex-wrap">
                <h2 className="text-sm sm:text-base font-extrabold text-slate-900">
                  ConnectLn SMS Infrastructure
                </h2>
                <span className="inline-flex items-center gap-1 rounded-full bg-emerald-100 px-2 py-0.5 text-[10px] font-bold text-emerald-800">
                  <CheckCircle2 className="h-3 w-3" /> Verified SMS · {fromNumber}
                </span>
              </div>
              <p className="text-[11px] text-slate-500">
                Send &amp; track real SMS/MMS messages via Expedite Consults LLC ({fromNumber})
              </p>
            </div>
          </div>
          <button
            type="button"
            onClick={onClose}
            aria-label="Close SMS Console"
            className="rounded-full p-1.5 text-slate-500 hover:text-slate-900 hover:bg-slate-200/70 cursor-pointer"
          >
            <X className="h-5 w-5" />
          </button>
        </div>

        {/* Compose SMS Form */}
        <form onSubmit={handleSendSms} className="p-4 sm:p-5 border-b border-slate-200 space-y-3 bg-white">
          <div className="grid grid-cols-1 sm:grid-cols-2 gap-2.5">
            <div>
              <label className="block text-[11px] font-bold text-slate-600 mb-1">
                Recipient Phone Number
              </label>
              <input
                type="tel"
                data-testid="sms-to-input"
                value={toPhone}
                onChange={(e) => setToPhone(e.target.value)}
                placeholder="+1 (240) 555-1234"
                className="w-full rounded-xl border border-slate-200 bg-slate-50 px-3 py-2 text-xs text-slate-900 focus:outline-none focus:ring-2 focus:ring-emerald-500/30"
              />
            </div>
            <div>
              <label className="block text-[11px] font-bold text-slate-600 mb-1">
                Recipient Name (optional)
              </label>
              <input
                type="text"
                data-testid="sms-name-input"
                value={recipientName}
                onChange={(e) => setRecipientName(e.target.value)}
                placeholder="e.g. Jonathan Vance, JD"
                className="w-full rounded-xl border border-slate-200 bg-slate-50 px-3 py-2 text-xs text-slate-900 focus:outline-none focus:ring-2 focus:ring-emerald-500/30"
              />
            </div>
          </div>

          <div>
            <div className="flex items-center justify-between mb-1">
              <label className="text-[11px] font-bold text-slate-600">
                SMS Message
              </label>
              <span className="text-[10px] font-mono text-slate-400">
                {messageBody.length} chars · {Math.max(1, Math.ceil(messageBody.length / 160))} segment(s)
              </span>
            </div>
            <textarea
              data-testid="sms-body-input"
              value={messageBody}
              onChange={(e) => setMessageBody(e.target.value)}
              rows={3}
              placeholder="Write your SMS message..."
              className="w-full rounded-xl border border-slate-200 bg-slate-50 px-3 py-2 text-xs text-slate-900 focus:outline-none focus:ring-2 focus:ring-emerald-500/30"
            />
          </div>

          {errorMsg && (
            <div className="rounded-xl border border-rose-200 bg-rose-50 px-3 py-2 text-xs font-semibold text-rose-700">
              {errorMsg}
            </div>
          )}
          {successMsg && (
            <div className="rounded-xl border border-emerald-200 bg-emerald-50 px-3 py-2 text-xs font-semibold text-emerald-800">
              {successMsg}
            </div>
          )}

          <div className="flex items-center justify-between gap-2">
            <span className="text-[11px] text-slate-500">
              Sender: <span className="font-mono font-bold text-slate-700">{fromNumber}</span>
            </span>
            <button
              type="submit"
              data-testid="sms-send-btn"
              disabled={sending}
              className="inline-flex items-center gap-1.5 rounded-xl bg-emerald-600 hover:bg-emerald-700 disabled:opacity-60 px-4 py-2 text-xs font-bold text-white cursor-pointer transition-colors"
            >
              {sending ? <Loader2 className="h-3.5 w-3.5 animate-spin" /> : <Send className="h-3.5 w-3.5" />}
              <span>{sending ? "Sending..." : "Send SMS"}</span>
            </button>
          </div>
        </form>

        {/* SMS History / Live Log */}
        <div className="flex-1 overflow-y-auto p-4 sm:p-5 bg-slate-50/60 space-y-2.5">
          <div className="flex items-center justify-between">
            <h3 className="text-xs font-extrabold uppercase tracking-wider text-slate-500">
              Recent SMS Activity ({messages.length})
            </h3>
            <button
              type="button"
              onClick={() => void loadSmsLog()}
              disabled={loading}
              className="inline-flex items-center gap-1 rounded-lg border border-slate-200 bg-white px-2.5 py-1 text-[11px] font-semibold text-slate-700 hover:bg-slate-100 cursor-pointer"
            >
              <RefreshCw className={`h-3 w-3 ${loading ? "animate-spin" : ""}`} />
              <span>Refresh</span>
            </button>
          </div>

          {messages.length === 0 ? (
            <div className="rounded-xl border border-dashed border-slate-200 bg-white p-6 text-center text-xs text-slate-500">
              {loading ? "Loading SMS activity..." : "No SMS messages logged yet. Send your first message above."}
            </div>
          ) : (
            messages.map((m) => (
              <div
                key={m.id}
                className="rounded-xl border border-slate-200 bg-white p-3 space-y-1 shadow-2xs"
              >
                <div className="flex items-center justify-between gap-2 text-[11px]">
                  <div className="flex items-center gap-1.5 font-bold text-slate-800">
                    {m.direction === "inbound" ? (
                      <ArrowDownLeft className="h-3.5 w-3.5 text-sky-600" />
                    ) : (
                      <ArrowUpRight className="h-3.5 w-3.5 text-emerald-600" />
                    )}
                    <span>{m.direction === "inbound" ? `From ${m.from}` : `To ${m.recipientName ? `${m.recipientName} (${m.to})` : m.to}`}</span>
                  </div>
                  <div className="flex items-center gap-2">
                    <span className="rounded-full bg-slate-100 px-2 py-0.5 text-[10px] font-bold uppercase text-slate-600">
                      {m.status}
                    </span>
                    {m.direction === "inbound" && (
                      <button
                        type="button"
                        onClick={() => setToPhone(m.from)}
                        className="text-[11px] font-bold text-emerald-700 hover:underline cursor-pointer"
                      >
                        Reply
                      </button>
                    )}
                  </div>
                </div>
                <p className="text-xs text-slate-700 whitespace-pre-wrap">{m.body}</p>
                <p className="text-[10px] text-slate-400">
                  {new Date(m.createdAt).toLocaleString()} {m.sid ? `· ${m.sid}` : ""}
                </p>
              </div>
            ))
          )}
        </div>
      </div>
    </div>
  )
}
