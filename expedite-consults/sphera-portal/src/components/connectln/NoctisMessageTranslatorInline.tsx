"use client"

import React, { useState, useEffect, useRef } from "react"
import { createPortal } from "react-dom"
import { Languages, Volume2, Loader2, X } from "lucide-react"

export const CHAT_TRANSLATION_LANGUAGES = [
  { code: "en", label: "English (EN)" },
  { code: "es", label: "Español (ES)" },
  { code: "fr", label: "Français (FR)" },
  { code: "pt", label: "Português (PT)" },
  { code: "de", label: "Deutsch (DE)" },
  { code: "it", label: "Italiano (IT)" },
  { code: "ar", label: "العربية (AR)" },
  { code: "hi", label: "हिन्दी (HI)" },
  { code: "zh", label: "中文 (ZH)" },
  { code: "ja", label: "日本語 (JA)" },
  { code: "ko", label: "한국어 (KO)" },
  { code: "ru", label: "Русский (RU)" },
  { code: "ak", label: "Twi / Akan (AK)" },
  { code: "yo", label: "Yorùbá (YO)" },
  { code: "ha", label: "Hausa (HA)" },
  { code: "ig", label: "Igbo (IG)" },
  { code: "sw", label: "Kiswahili (SW)" },
]

const MESSAGE_TRANSLATION_CACHE = new Map<string, string>()

function extractTranslatableChatText(raw: string): string {
  const str = String(raw || "")
  const vmMatch = /(?:https?:\/\/[^\s[\]]+?)?(?:\[\[)?VOICE\|(\d+)\|([^|\]]*)/.exec(str)
  if (vmMatch) {
    return (vmMatch[2] || "").trim()
  }
  return str
    .replace(/^\[\[REPLY\|[^|\]]*\|[^|\]]*\]\]\s*\n?/, "")
    .replace(/\|data:audio\/[^\]]*(\]\])?$/, "")
    .trim()
}

export async function translateChatText(
  text: string,
  targetLang: string
): Promise<string> {
  const cleaned = extractTranslatableChatText(text)
  if (!cleaned) return ""
  const cacheKey = `${targetLang}::${cleaned}`
  const hit = MESSAGE_TRANSLATION_CACHE.get(cacheKey)
  if (hit) return hit

  try {
    const res = await fetch("/api/connectin/translate", {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ text: cleaned, texts: [cleaned], targetLang }),
    })
    if (!res.ok) return cleaned
    const data = await res.json().catch(() => ({}))
    const rawOut =
      data?.translatedText ||
      data?.translation ||
      (Array.isArray(data?.translations) ? data.translations[0] : "") ||
      ""
    const translated = String(rawOut).trim()
    if (translated) {
      MESSAGE_TRANSLATION_CACHE.set(cacheKey, translated)
      return translated
    }
    return cleaned
  } catch {
    return cleaned
  }
}

interface NoctisMessageTranslatorInlineProps {
  messageId: string
  rawText: string
  senderName?: string
  isMe: boolean
  autoTargetLang?: string // "" when off, e.g. "es" / "ak" when thread auto-translate is active
}

export function NoctisMessageTranslatorInline({
  messageId,
  rawText,
  senderName,
  isMe,
  autoTargetLang = "",
}: NoctisMessageTranslatorInlineProps) {
  const [selectedLang, setSelectedLang] = useState<string>(autoTargetLang || "")
  const [showPicker, setShowPicker] = useState<boolean>(false)
  const [pickerPos, setPickerPos] = useState<{ top?: number; bottom?: number; left: number } | null>(null)
  const [translatedText, setTranslatedText] = useState<string>("")
  const [isTranslating, setIsTranslating] = useState<boolean>(false)
  const [isSpeaking, setIsSpeaking] = useState<boolean>(false)
  const audioRef = useRef<HTMLAudioElement | null>(null)
  const btnRef = useRef<HTMLButtonElement | null>(null)
  const pickerRef = useRef<HTMLDivElement | null>(null)

  const cleanText = extractTranslatableChatText(rawText)

  useEffect(() => {
    if (!autoTargetLang) {
      setSelectedLang("")
      setTranslatedText("")
      setIsTranslating(false)
      return
    }
    let cancelled = false
    setSelectedLang(autoTargetLang)
    setIsTranslating(true)
    translateChatText(cleanText, autoTargetLang).then((out) => {
      if (!cancelled) {
        setTranslatedText(out)
        setIsTranslating(false)
      }
    })
    return () => {
      cancelled = true
    }
  }, [autoTargetLang, cleanText])

  useEffect(() => {
    return () => {
      try {
        audioRef.current?.pause()
      } catch {}
    }
  }, [])

  useEffect(() => {
    if (!showPicker) return
    const updatePosition = () => {
      const btn = btnRef.current
      if (!btn) return
      const rect = btn.getBoundingClientRect()
      const menuWidth = 192
      const menuHeight = 224
      const left = Math.max(12, Math.min(rect.right - menuWidth, window.innerWidth - menuWidth - 12))
      const spaceBelow = window.innerHeight - rect.bottom
      if (spaceBelow >= menuHeight + 12 || spaceBelow >= rect.top) {
        setPickerPos({ top: rect.bottom + 6, left })
      } else {
        setPickerPos({ bottom: window.innerHeight - rect.top + 6, left })
      }
    }
    updatePosition()

    const handleOutside = (e: MouseEvent | TouchEvent) => {
      const target = e.target as Node | null
      if (!target) return
      if (btnRef.current?.contains(target) || pickerRef.current?.contains(target)) return
      setShowPicker(false)
    }
    const handleKey = (e: KeyboardEvent) => {
      if (e.key === "Escape") setShowPicker(false)
    }
    window.addEventListener("resize", updatePosition)
    window.addEventListener("scroll", updatePosition, true)
    document.addEventListener("mousedown", handleOutside)
    document.addEventListener("touchstart", handleOutside)
    document.addEventListener("keydown", handleKey)
    return () => {
      window.removeEventListener("resize", updatePosition)
      window.removeEventListener("scroll", updatePosition, true)
      document.removeEventListener("mousedown", handleOutside)
      document.removeEventListener("touchstart", handleOutside)
      document.removeEventListener("keydown", handleKey)
    }
  }, [showPicker])

  if (!cleanText || cleanText.length < 2) return null

  const handleChooseLang = async (langCode: string) => {
    setShowPicker(false)
    setSelectedLang(langCode)
    setIsTranslating(true)
    const out = await translateChatText(cleanText, langCode)
    setTranslatedText(out)
    setIsTranslating(false)
  }

  const handleSpeakTranslated = () => {
    const textToSpeak = translatedText || cleanText
    const langToSpeak = selectedLang || "en"
    if (!textToSpeak) return
    try {
      if (audioRef.current) {
        audioRef.current.pause()
      }
      const audio = new Audio(
        `/api/connectin/tts?v=human5&lang=${encodeURIComponent(langToSpeak)}&speaker=${encodeURIComponent(
          senderName || "ConnectLn"
        )}&text=${encodeURIComponent(textToSpeak.slice(0, 260))}`
      )
      audioRef.current = audio
      setIsSpeaking(true)
      audio.onended = () => setIsSpeaking(false)
      audio.onerror = () => setIsSpeaking(false)
      audio.play().catch(() => setIsSpeaking(false))
    } catch {
      setIsSpeaking(false)
    }
  }

  const langLabel =
    CHAT_TRANSLATION_LANGUAGES.find((l) => l.code === selectedLang)?.label ||
    selectedLang.toUpperCase()

  return (
    <div className="inline-flex flex-col items-end">
      <div className="relative inline-flex items-center gap-1.5">
        <button
          ref={btnRef}
          type="button"
          data-testid={`translate-msg-btn-${messageId}`}
          onClick={() => setShowPicker((prev) => !prev)}
          className="hover:underline cursor-pointer font-semibold inline-flex items-center gap-0.5"
          title="Translate this message into 16+ global & African languages with Noctis Voice"
        >
          <Languages className="h-3 w-3" />
          <span>{selectedLang ? `🌐 ${selectedLang.toUpperCase()}` : "Translate"}</span>
        </button>

        {showPicker &&
          pickerPos &&
          typeof document !== "undefined" &&
          createPortal(
            <div
              ref={pickerRef}
              data-testid="noctis-msg-lang-picker"
              style={{
                position: "fixed",
                top: pickerPos.top !== undefined ? `${pickerPos.top}px` : undefined,
                bottom: pickerPos.bottom !== undefined ? `${pickerPos.bottom}px` : undefined,
                left: `${pickerPos.left}px`,
                zIndex: 9999,
              }}
              className="w-48 max-w-[calc(100vw-1.5rem)] max-h-56 overflow-y-auto rounded-xl bg-white dark:bg-zinc-900 border border-slate-200 dark:border-zinc-700 shadow-2xl p-1 text-[11px] font-semibold text-slate-800 dark:text-zinc-100"
            >
              <div className="px-2 py-1 text-[9.5px] font-black uppercase tracking-wider text-slate-400 border-b border-slate-100 dark:border-zinc-800">
                Noctis Live Translate
              </div>
              {CHAT_TRANSLATION_LANGUAGES.map((l) => (
                <button
                  key={l.code}
                  type="button"
                  onClick={() => void handleChooseLang(l.code)}
                  className="w-full text-left px-2 py-1.5 sm:py-1 rounded-lg hover:bg-sky-50 dark:hover:bg-zinc-800 hover:text-[#0A66C2] cursor-pointer transition-colors"
                >
                  {l.label}
                </button>
              ))}
            </div>,
            document.body
          )}
      </div>

      {(isTranslating || translatedText) && selectedLang && (
        <div
          data-testid="noctis-translated-chat-card"
          className={`mt-1.5 w-full max-w-full sm:max-w-[320px] rounded-xl px-2.5 py-1.5 text-left text-[11.5px] leading-snug border ${
            isMe
              ? "bg-black/20 border-white/25 text-white"
              : "bg-sky-50/90 dark:bg-sky-950/50 border-sky-200 dark:border-sky-800 text-slate-900 dark:text-zinc-100"
          }`}
        >
          <div className="flex items-center justify-between gap-2 mb-0.5 text-[9.5px] font-extrabold uppercase tracking-wider opacity-85">
            <span>🌐 Noctis · {langLabel}</span>
            <div className="flex items-center gap-1.5">
              {!isTranslating && translatedText && (
                <button
                  type="button"
                  onClick={handleSpeakTranslated}
                  className="inline-flex items-center gap-0.5 hover:underline cursor-pointer"
                  title="Listen in natural human voice"
                >
                  <Volume2 className="h-3 w-3" />
                  <span>{isSpeaking ? "Playing..." : "Listen"}</span>
                </button>
              )}
              <button
                type="button"
                onClick={() => {
                  setSelectedLang("")
                  setTranslatedText("")
                }}
                aria-label="Hide translation"
                className="opacity-75 hover:opacity-100 cursor-pointer"
              >
                <X className="h-3 w-3" />
              </button>
            </div>
          </div>
          {isTranslating ? (
            <div className="flex items-center gap-1.5 opacity-80">
              <Loader2 className="h-3 w-3 animate-spin" />
              <span>Translating...</span>
            </div>
          ) : (
            <p className="whitespace-pre-wrap break-words">{translatedText}</p>
          )}
        </div>
      )}
    </div>
  )
}
