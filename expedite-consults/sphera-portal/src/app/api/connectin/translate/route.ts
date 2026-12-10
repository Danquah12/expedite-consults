import { NextRequest, NextResponse } from "next/server"

const TRANSLATE_TARGET_MAP: Record<string, string> = {
  en: "en",
  ak: "ak",
  ee: "ee",
  gaa: "gaa",
  ha: "ha",
  yo: "yo",
  ig: "ig",
  sw: "sw",
  am: "am",
  om: "om",
  so: "so",
  zu: "zu",
  xh: "xh",
  rw: "rw",
  sn: "sn",
  wo: "wo",
  lg: "lg",
  he: "iw",
  zh: "zh-CN",
}

async function translateSingleText(text: string, targetLang: string): Promise<string> {
  const trimmed = (text || "").trim()
  if (!trimmed) return text

  const tl = TRANSLATE_TARGET_MAP[targetLang] || targetLang

  // Split very long paragraphs (>1100 chars) on sentence boundaries so Google Translate GET never truncates
  if (trimmed.length > 1100) {
    const sentences = trimmed.split(/(?<=[.!?])\s+/).filter(Boolean)
    if (sentences.length > 1) {
      const chunks: string[] = []
      let cur = ""
      for (const s of sentences) {
        if ((cur ? `${cur} ${s}` : s).length <= 950) {
          cur = cur ? `${cur} ${s}` : s
        } else {
          if (cur) chunks.push(cur)
          cur = s.slice(0, 1050)
        }
      }
      if (cur) chunks.push(cur)
      const parts = await Promise.all(chunks.map((c) => translateSingleText(c, targetLang)))
      return parts.join(" ").trim() || text
    }
  }

  try {
    // Use sl=auto so any source language (English or previously translated DOM text) translates cleanly to targetLang (including "en"!)
    const url = `https://translate.googleapis.com/translate_a/single?client=gtx&sl=auto&tl=${encodeURIComponent(
      tl
    )}&dt=t&q=${encodeURIComponent(trimmed)}`
    const res = await fetch(url, {
      headers: {
        "User-Agent":
          "Mozilla/5.0 (Windows NT 10.0; Win64; x64) AppleWebKit/537.36 (KHTML, like Gecko) Chrome/124.0.0.0 Safari/537.36",
      },
    })
    if (!res.ok) return text
    const data = await res.json()
    const translated = Array.isArray(data?.[0])
      ? data[0].map((seg: any) => seg?.[0] || "").join("")
      : ""
    return translated ? translated.trim() : text
  } catch {
    return text
  }
}

export async function POST(req: NextRequest) {
  try {
    const body = await req.json()
    const rawSingleText = typeof body?.text === "string" ? body.text : ""
    const texts: string[] = Array.isArray(body?.texts)
      ? body.texts.slice(0, 50)
      : rawSingleText.trim()
      ? [rawSingleText]
      : []
    const targetLang = String(body?.targetLang || body?.targetLanguage || "en").trim()

    if (!texts.length) {
      return NextResponse.json({ translations: [], translatedText: "", translation: "" })
    }

    // Batch with separator only when total URL payload is safely under GET limits; otherwise parallelize cleanly
    const joined = texts.join("\n ||| \n")
    if (texts.length > 1 && joined.length <= 2200 && texts.every((t) => (t || "").length <= 600)) {
      const batchResult = await translateSingleText(joined, targetLang)
      const splitParts = batchResult.split(/\s*\|\|\|\s*/)
      if (splitParts.length === texts.length) {
        const translations = splitParts.map((p, idx) => p.trim() || texts[idx])
        return NextResponse.json({
          translations,
          translatedText: translations[0] || "",
          translation: translations[0] || "",
        })
      }
    }

    const individual = await Promise.all(texts.map((t) => translateSingleText(t, targetLang)))
    return NextResponse.json({
      translations: individual,
      translatedText: individual[0] || "",
      translation: individual[0] || "",
    })
  } catch {
    return NextResponse.json({ translations: [], translatedText: "", translation: "" }, { status: 500 })
  }
}
