"use client"

import React, { useRef, useState } from "react"
import {
  Sparkles,
  Send,
  ExternalLink,
  Volume2,
  VolumeX,
  Loader2,
  Bot,
  Wand2,
} from "lucide-react"

export interface NoctisVideoHelperContext {
  surface: "masterclass" | "commercial_factory" | "home_video"
  videoTitle: string
  professionOrTopic: string
  moduleTitle?: string
  stepTitle?: string
  specSummary?: string
  safetyRule?: string
  toolsRequired?: string
}

interface NoctisVideoHelperPanelProps {
  context: NoctisVideoHelperContext
  variant?: "light" | "dark"
  onApplyScriptSuggestion?: (suggestionText: string) => void
}

interface ChatMsg {
  role: "user" | "assistant"
  content: string
  source?: string
}

const NOCTIS_URL = "https://www.dstrike.app/noctis"

export function NoctisVideoHelperPanel({
  context,
  variant = "light",
  onApplyScriptSuggestion,
}: NoctisVideoHelperPanelProps) {
  const [messages, setMessages] = useState<ChatMsg[]>([])
  const [input, setInput] = useState("")
  const [loading, setLoading] = useState(false)
  const [errorMsg, setErrorMsg] = useState<string | null>(null)
  const [speakingIdx, setSpeakingIdx] = useState<number | null>(null)
  const audioRef = useRef<HTMLAudioElement | null>(null)

  const quickPrompts =
    context.surface === "commercial_factory"
      ? [
          {
            label: "Write a stronger 5-second scroll-stopping hook",
            prompt: `Write 3 punchy, scroll-stopping 5-second commercial opening hooks for a ConnectLn video about ${context.professionOrTopic}. Keep each under 18 words.`,
          },
          {
            label: "Sharpen voiceover script for higher conversion",
            prompt: `Rewrite a crisp 25-second 5-beat commercial voiceover script (Hook, Gap, Craft in Action, Standards Proof, ConnectLn CTA) for ${context.professionOrTopic}.`,
          },
          {
            label: "Suggest visual shots & lower-third stats",
            prompt: `Suggest 5 high-impact video shots and authentic salary/standards lower-third proof points for a commercial featuring ${context.professionOrTopic}.`,
          },
        ]
      : context.surface === "masterclass"
      ? [
          {
            label: `Explain ${context.stepTitle ? "this step" : "this lesson"} simply`,
            prompt: `I am watching "${context.videoTitle}" (${context.moduleTitle || ""} — ${context.stepTitle || ""}). Explain how to perform this step in clear, practical step-by-step language for a hands-on learner.`,
          },
          {
            label: "Common mistakes & how to avoid them",
            prompt: `What are the top 3 real-world mistakes beginners make during "${context.stepTitle || context.videoTitle}" (${context.specSummary || ""}), and how do master professionals prevent them?`,
          },
          {
            label: "Walk through safety & quality check",
            prompt: `Give me a practical field safety and quality verification checklist for "${context.stepTitle || context.videoTitle}". Key safety rule: ${context.safetyRule || "standard PPE & code"}. Tools: ${context.toolsRequired || "standard trade kit"}.`,
          },
          {
            label: "Give me a live jobsite troubleshooting scenario",
            prompt: `Give me one realistic jobsite troubleshooting scenario related to "${context.moduleTitle || context.videoTitle}" and walk me through the exact diagnostic steps to solve it.`,
          },
        ]
      : [
          {
            label: "How do I learn this work step by step?",
            prompt: `I just watched the ConnectLn video "${context.videoTitle}" about ${context.professionOrTopic}. Give me a clear step-by-step beginner-to-pro breakdown of how to perform this work safely and correctly.`,
          },
          {
            label: "Tools, licenses & pay range",
            prompt: `What exact tools, certifications/licenses, and typical compensation range apply to ${context.professionOrTopic} shown in "${context.videoTitle}"?`,
          },
          {
            label: "Key safety standards to know",
            prompt: `Summarize the most important industry safety codes and inspection checks for ${context.professionOrTopic}.`,
          },
        ]

  const stopVoice = () => {
    if (audioRef.current) {
      try {
        audioRef.current.pause()
      } catch {}
    }
    setSpeakingIdx(null)
  }

  const readAloudWithHumanVoice = (text: string, idx: number) => {
    if (speakingIdx === idx) {
      stopVoice()
      return
    }
    stopVoice()
    const el = audioRef.current
    if (!el) return
    const clean = text.replace(/[#*_`>-]+/g, " ").replace(/\s+/g, " ").trim().slice(0, 880)
    const url = `/api/connectin/tts?text=${encodeURIComponent(clean)}&lang=en&gender=female`
    try {
      el.src = url
      el.currentTime = 0
      el.onended = () => setSpeakingIdx(null)
      el.play().catch(() => setSpeakingIdx(null))
      setSpeakingIdx(idx)
    } catch {
      setSpeakingIdx(null)
    }
  }

  const askNoctis = async (rawQuestion: string) => {
    const q = rawQuestion.trim()
    if (!q || loading) return
    setErrorMsg(null)
    setLoading(true)
    const nextHistory = [...messages, { role: "user" as const, content: q }]
    setMessages(nextHistory)
    setInput("")

    const contextPrefix = `[Noctis Video Helper Context — Video: "${context.videoTitle}" | Profession: ${context.professionOrTopic}${
      context.moduleTitle ? ` | Module: ${context.moduleTitle}` : ""
    }${context.stepTitle ? ` | Active Step: ${context.stepTitle}` : ""}${
      context.specSummary ? ` | Spec: ${context.specSummary}` : ""
    }]\n\nUser request: ${q}`

    try {
      const res = await fetch("/api/connectin/noctis", {
        method: "POST",
        headers: { "content-type": "application/json" },
        body: JSON.stringify({
          question: contextPrefix,
          history: messages.slice(-4).map((m) => ({ role: m.role, content: m.content })),
          language: "English",
        }),
      })
      const data = await res.json().catch(() => ({}))
      if (!res.ok || !data?.text) {
        setErrorMsg(
          data?.error ||
            "Noctis is busy right now — you can also open the live Noctis terminal directly at dstrike.app/noctis."
        )
      } else {
        const cleanReply = String(data.text)
          .replace(/<think>[\s\S]*?<\/think>/gi, "")
          .trim() || String(data.text).trim()
        setMessages((prev) => [
          ...prev,
          { role: "assistant", content: cleanReply, source: data.source || "noctis" },
        ])
      }
    } catch {
      setErrorMsg("Could not reach Noctis right now. Try again or launch dstrike.app/noctis directly.")
    } finally {
      setLoading(false)
    }
  }

  const isDark = variant === "dark"
  const noctisDeepLink = `${NOCTIS_URL}?source=connectln_video&topic=${encodeURIComponent(
    `${context.professionOrTopic}: ${context.stepTitle || context.videoTitle}`
  )}`

  return (
    <div
      data-testid="noctis-video-helper-panel"
      className={`rounded-xl border p-3.5 sm:p-4 space-y-3 ${
        isDark
          ? "border-sky-500/30 bg-[#0A1222] text-white"
          : "border-zinc-200 dark:border-zinc-800 bg-zinc-50/70 dark:bg-zinc-900/70 text-zinc-900 dark:text-zinc-100"
      }`}
    >
      <audio ref={audioRef} preload="none" className="hidden" />

      {/* Header */}
      <div className="flex flex-wrap items-center justify-between gap-2">
        <div className="flex items-center gap-2 min-w-0">
          <span className="h-7 w-7 rounded-lg bg-gradient-to-br from-sky-500 to-indigo-600 flex items-center justify-center text-white shrink-0 shadow-xs">
            <Bot className="h-4 w-4" />
          </span>
          <div className="min-w-0">
            <div className="flex items-center gap-1.5">
              <span className="text-xs font-bold">Noctis Video Helper</span>
              <span className="rounded-full bg-emerald-500/15 border border-emerald-500/30 px-2 py-0.2 text-[9.5px] font-bold text-emerald-600 dark:text-emerald-300">
                Connected · dstrike.app/noctis
              </span>
            </div>
            <p className={`text-[11px] truncate ${isDark ? "text-slate-400" : "text-zinc-500 dark:text-zinc-400"}`}>
              Live AI co-pilot for {context.stepTitle || context.videoTitle}
            </p>
          </div>
        </div>

        <a
          href={noctisDeepLink}
          target="_blank"
          rel="noopener noreferrer"
          data-testid="noctis-external-launch-link"
          className={`inline-flex items-center gap-1 rounded-full px-3 py-1 text-[11px] font-semibold border transition shrink-0 ${
            isDark
              ? "border-sky-400/40 bg-sky-500/15 hover:bg-sky-500/25 text-sky-200"
              : "border-zinc-300 dark:border-zinc-700 bg-white dark:bg-zinc-800 hover:border-[#0A66C2] text-zinc-800 dark:text-zinc-200"
          }`}
        >
          <span>Open Noctis</span>
          <ExternalLink className="h-3 w-3" />
        </a>
      </div>

      {/* Quick Context-Aware Helper Chips */}
      <div className="flex flex-wrap gap-1.5">
        {quickPrompts.map((qp, i) => (
          <button
            key={i}
            type="button"
            disabled={loading}
            onClick={() => askNoctis(qp.prompt)}
            className={`inline-flex items-center gap-1 rounded-full px-2.5 py-1 text-[11px] font-medium border transition cursor-pointer disabled:opacity-50 ${
              isDark
                ? "border-white/15 bg-white/5 hover:border-sky-400 text-slate-200"
                : "border-zinc-200 dark:border-zinc-700 bg-white dark:bg-zinc-800 hover:border-[#0A66C2] text-zinc-700 dark:text-zinc-200"
            }`}
          >
            <Sparkles className="h-3 w-3 text-sky-500 shrink-0" />
            <span>{qp.label}</span>
          </button>
        ))}
      </div>

      {/* Conversation Feed */}
      {messages.length > 0 && (
        <div className="space-y-2.5 max-h-64 overflow-y-auto pr-1">
          {messages.map((m, idx) => (
            <div
              key={idx}
              className={`rounded-xl px-3 py-2.5 text-xs leading-relaxed ${
                m.role === "user"
                  ? isDark
                    ? "bg-sky-600/25 border border-sky-500/30 text-sky-100 ml-6"
                    : "bg-blue-50 dark:bg-blue-950/40 border border-blue-200/70 dark:border-blue-800 text-zinc-900 dark:text-zinc-100 ml-6"
                  : isDark
                  ? "bg-white/5 border border-white/10 text-slate-200 mr-2"
                  : "bg-white dark:bg-zinc-900 border border-zinc-200 dark:border-zinc-700 text-zinc-800 dark:text-zinc-200 mr-2"
              }`}
            >
              <div className="whitespace-pre-wrap">{m.content}</div>
              {m.role === "assistant" && (
                <div className="mt-2 pt-1.5 border-t border-black/5 dark:border-white/10 flex flex-wrap items-center gap-2">
                  <button
                    type="button"
                    onClick={() => readAloudWithHumanVoice(m.content, idx)}
                    className="inline-flex items-center gap-1 text-[10.5px] font-semibold text-[#0A66C2] dark:text-sky-400 hover:underline cursor-pointer"
                  >
                    {speakingIdx === idx ? (
                      <>
                        <VolumeX className="h-3 w-3" />
                        <span>Stop Voice</span>
                      </>
                    ) : (
                      <>
                        <Volume2 className="h-3 w-3" />
                        <span>Listen (Human Voice)</span>
                      </>
                    )}
                  </button>
                  {onApplyScriptSuggestion && (
                    <button
                      type="button"
                      onClick={() => onApplyScriptSuggestion(m.content)}
                      className="inline-flex items-center gap-1 text-[10.5px] font-semibold text-amber-500 hover:underline cursor-pointer"
                    >
                      <Wand2 className="h-3 w-3" />
                      <span>Apply to Active Scene</span>
                    </button>
                  )}
                </div>
              )}
            </div>
          ))}
        </div>
      )}

      {errorMsg && (
        <div className="rounded-lg border border-amber-400/40 bg-amber-500/10 px-3 py-2 text-[11px] text-amber-700 dark:text-amber-300">
          {errorMsg}
        </div>
      )}

      {/* Ask Input Bar */}
      <form
        onSubmit={(e) => {
          e.preventDefault()
          askNoctis(input)
        }}
        className="flex items-center gap-2"
      >
        <input
          type="text"
          data-testid="noctis-video-helper-input"
          value={input}
          onChange={(e) => setInput(e.target.value)}
          placeholder={
            context.surface === "commercial_factory"
              ? "Ask Noctis to write hooks, scenes, or CTAs..."
              : "Ask Noctis anything about this video or step..."
          }
          className={`flex-1 rounded-full border px-3.5 py-2 text-xs focus:outline-none focus:border-[#0A66C2] ${
            isDark
              ? "border-white/15 bg-[#060B15] text-white placeholder:text-slate-500"
              : "border-zinc-300 dark:border-zinc-700 bg-white dark:bg-zinc-950 text-zinc-900 dark:text-zinc-100 placeholder:text-zinc-400"
          }`}
        />
        <button
          type="submit"
          data-testid="noctis-video-helper-submit"
          disabled={loading || !input.trim()}
          className="inline-flex items-center gap-1.5 rounded-full bg-[#0A66C2] hover:bg-[#004182] disabled:opacity-50 px-4 py-2 text-xs font-semibold text-white transition cursor-pointer shrink-0"
        >
          {loading ? <Loader2 className="h-3.5 w-3.5 animate-spin" /> : <Send className="h-3.5 w-3.5" />}
          <span>Ask</span>
        </button>
      </form>
    </div>
  )
}
