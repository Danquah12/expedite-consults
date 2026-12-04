import { NextRequest, NextResponse } from "next/server"
import { getConnectLnMongoDb } from "@/lib/connectln-mongodb"
import { detectNonEnglishLanguageFromText } from "@/lib/video-source-language"

export const runtime = "nodejs"
export const maxDuration = 30

export interface VerbatimCueSegment {
  timestamp: string
  startSec: number
  text: string
}

interface CachedTranscriptRecord {
  youtubeId: string
  sourceLang: string
  source: "youtube_captions" | "youtube_watch" | "gemini_verbatim"
  segments: VerbatimCueSegment[]
  cachedAt: number
}

const RAW_MEM_CACHE = new Map<string, CachedTranscriptRecord>()
const TRANSLATED_MEM_CACHE = new Map<string, VerbatimCueSegment[]>()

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
  tl: "tl",
}

function formatTs(sec: number): string {
  const safe = Math.max(0, Math.floor(sec))
  const m = Math.floor(safe / 60)
  const s = safe % 60
  return `${String(m).padStart(2, "0")}:${String(s).padStart(2, "0")}`
}

function decodeHtmlEntities(input: string): string {
  return (input || "")
    .replace(/&amp;/g, "&")
    .replace(/&lt;/g, "<")
    .replace(/&gt;/g, ">")
    .replace(/&quot;/g, '"')
    .replace(/&apos;/g, "'")
    .replace(/&#39;/g, "'")
    .replace(/&#x27;/gi, "'")
    .replace(/&#(\d+);/g, (_m, dec) => {
      const code = Number(dec)
      return Number.isFinite(code) ? String.fromCharCode(code) : ""
    })
    .replace(/&#x([0-9a-f]+);/gi, (_m, hex) => {
      const code = parseInt(hex, 16)
      return Number.isFinite(code) ? String.fromCharCode(code) : ""
    })
    .replace(/<[^>]+>/g, " ")
    .replace(/\[(?:music|applause|laughter|cheering|silence|inaudible|__)\]/gi, "")
    .replace(/\s+/g, " ")
    .trim()
}

function parseTimedTextXmlToCues(xml: string): Array<{ startSec: number; durSec: number; text: string }> {
  const cues: Array<{ startSec: number; durSec: number; text: string }> = []
  if (!xml || xml.length < 20) return cues

  // Format 3: <p t="1600" d="1000">...</p> (with optional nested <s> tags)
  const pRegex = /<p\b([^>]*)>([\s\S]*?)<\/p>/gi
  let match: RegExpExecArray | null
  while ((match = pRegex.exec(xml)) !== null) {
    const attrs = match[1] || ""
    const inner = match[2] || ""
    const tMatch = /\bt="(\d+)"/i.exec(attrs)
    const dMatch = /\bd="(\d+)"/i.exec(attrs)
    if (!tMatch) continue
    const startSec = Number(tMatch[1]) / 1000
    const durSec = dMatch ? Number(dMatch[1]) / 1000 : 2
    const clean = decodeHtmlEntities(inner)
    if (clean) {
      cues.push({ startSec, durSec, text: clean })
    }
  }

  if (cues.length > 0) return cues

  // Legacy Format 1: <text start="1.6" dur="1.0">...</text>
  const textRegex = /<text\b([^>]*)>([\s\S]*?)<\/text>/gi
  while ((match = textRegex.exec(xml)) !== null) {
    const attrs = match[1] || ""
    const inner = match[2] || ""
    const sMatch = /\bstart="([\d.]+)"/i.exec(attrs)
    const dMatch = /\bdur="([\d.]+)"/i.exec(attrs)
    if (!sMatch) continue
    const startSec = Number(sMatch[1])
    const durSec = dMatch ? Number(dMatch[1]) : 2
    const clean = decodeHtmlEntities(inner)
    if (clean) {
      cues.push({ startSec, durSec, text: clean })
    }
  }

  return cues
}

/**
 * Groups short 2–5 word YouTube caption cues into clean, complete verbatim spoken sentences
 * while preserving the exact `startSec` of the beginning of each sentence.
 */
function groupCuesIntoVerbatimSentences(
  cues: Array<{ startSec: number; durSec: number; text: string }>
): VerbatimCueSegment[] {
  if (!cues.length) return []

  const sentences: VerbatimCueSegment[] = []
  let bufText = ""
  let bufStartSec = cues[0].startSec
  let lastEndSec = cues[0].startSec

  const flush = () => {
    const cleaned = bufText.replace(/\s+/g, " ").trim()
    if (cleaned && cleaned.length >= 2) {
      sentences.push({
        timestamp: formatTs(bufStartSec),
        startSec: Math.max(0, Math.floor(bufStartSec)),
        text: cleaned,
      })
    }
    bufText = ""
  }

  for (let i = 0; i < cues.length; i++) {
    const cue = cues[i]
    const gap = cue.startSec - lastEndSec

    if (!bufText) {
      bufStartSec = cue.startSec
      bufText = cue.text
    } else if (gap > 2.2 || (bufText.length + cue.text.length + 1 > 185 && bufText.length >= 45)) {
      flush()
      bufStartSec = cue.startSec
      bufText = cue.text
    } else {
      bufText = `${bufText} ${cue.text}`
    }

    lastEndSec = cue.startSec + Math.max(0.5, cue.durSec || 1.5)

    // Flush naturally at sentence punctuation when we have a meaningful spoken clause
    if (/[.!?。！？]\s*$/.test(bufText) && bufText.length >= 28) {
      flush()
    }
  }

  flush()
  return sentences.slice(0, 90)
}

function pickBestCaptionTrack(tracks: any[], preferredSourceLang: string): any | null {
  if (!Array.isArray(tracks) || tracks.length === 0) return null
  const pref = (preferredSourceLang || "en").toLowerCase().split("-")[0]

  // 0. If caller passed default "en", check YouTube's auto-speech-recognition (ASR) track first:
  // YouTube creates ASR in the video's ACTUAL spoken audio language! If the ONLY ASR track is non-English
  // (e.g. "es", "fr", "pt", "ja"), the video is spoken in that language — pick it so we accurately detect
  // `detectedLang` (e.g. "es") and translate into English instead of assuming the video is English!
  if (pref === "en") {
    const asrTracks = tracks.filter((t) => t?.kind === "asr" && t?.baseUrl)
    const nonEnAsr = asrTracks.find(
      (t) => !String(t?.languageCode || "").toLowerCase().startsWith("en")
    )
    const hasEnAsr = asrTracks.some((t) =>
      String(t?.languageCode || "").toLowerCase().startsWith("en")
    )
    if (nonEnAsr && !hasEnAsr) {
      const asrCode = String(nonEnAsr.languageCode || "").toLowerCase().split("-")[0]
      const manualInAsrLang = tracks.find(
        (t) =>
          String(t?.languageCode || "").toLowerCase().split("-")[0] === asrCode &&
          t?.kind !== "asr" &&
          t?.baseUrl
      )
      return manualInAsrLang || nonEnAsr
    }
  }

  // 1. Exact manual captions in preferredSourceLang
  const exactManual = tracks.find(
    (t) => String(t?.languageCode || "").toLowerCase().split("-")[0] === pref && t?.kind !== "asr" && t?.baseUrl
  )
  if (exactManual) return exactManual

  // 2. Auto-generated ASR captions in preferredSourceLang
  const exactAsr = tracks.find(
    (t) => String(t?.languageCode || "").toLowerCase().split("-")[0] === pref && t?.baseUrl
  )
  if (exactAsr) return exactAsr

  // 3. English manual or ASR
  const enManual = tracks.find(
    (t) => String(t?.languageCode || "").toLowerCase().startsWith("en") && t?.kind !== "asr" && t?.baseUrl
  )
  if (enManual) return enManual

  const enAny = tracks.find(
    (t) => String(t?.languageCode || "").toLowerCase().startsWith("en") && t?.baseUrl
  )
  if (enAny) return enAny

  // 4. First valid track
  return tracks.find((t) => Boolean(t?.baseUrl)) || null
}

async function fetchYoutubeCaptionsViaInnertube(
  youtubeId: string,
  preferredSourceLang: string
): Promise<{ segments: VerbatimCueSegment[]; detectedLang: string } | null> {
  try {
    const res = await fetch("https://www.youtube.com/youtubei/v1/player?prettyPrint=false", {
      method: "POST",
      headers: {
        "Content-Type": "application/json",
        "User-Agent": "com.google.android.youtube/20.10.38 (Linux; U; Android 14)",
      },
      body: JSON.stringify({
        videoId: youtubeId,
        context: {
          client: {
            clientName: "ANDROID",
            clientVersion: "20.10.38",
            hl: "en",
            gl: "US",
          },
        },
      }),
      signal: AbortSignal.timeout(7000),
    })
    if (!res.ok) return null
    const data = await res.json().catch(() => null)
    const tracks = data?.captions?.playerCaptionsTracklistRenderer?.captionTracks
    const track = pickBestCaptionTrack(tracks, preferredSourceLang)
    if (!track?.baseUrl) return null

    const xmlRes = await fetch(track.baseUrl, {
      headers: {
        "User-Agent": "com.google.android.youtube/20.10.38 (Linux; U; Android 14)",
      },
      signal: AbortSignal.timeout(7000),
    })
    if (!xmlRes.ok) return null
    const xml = await xmlRes.text()
    const cues = parseTimedTextXmlToCues(xml)
    const segments = groupCuesIntoVerbatimSentences(cues)
    if (!segments.length) return null

    return {
      segments,
      detectedLang: String(track.languageCode || preferredSourceLang || "en").toLowerCase().split("-")[0],
    }
  } catch {
    return null
  }
}

async function fetchYoutubeCaptionsViaWatchPage(
  youtubeId: string,
  preferredSourceLang: string
): Promise<{ segments: VerbatimCueSegment[]; detectedLang: string } | null> {
  try {
    const htmlRes = await fetch(`https://www.youtube.com/watch?v=${encodeURIComponent(youtubeId)}&hl=en`, {
      headers: {
        "User-Agent":
          "Mozilla/5.0 (Windows NT 10.0; Win64; x64) AppleWebKit/537.36 (KHTML, like Gecko) Chrome/126.0.0.0 Safari/537.36",
        "Accept-Language": "en-US,en;q=0.9",
        Cookie: "CONSENT=YES+1",
      },
      signal: AbortSignal.timeout(7000),
    })
    if (!htmlRes.ok) return null
    const html = await htmlRes.text()
    const marker = '"captionTracks":'
    const idx = html.indexOf(marker)
    if (idx === -1) return null

    // Extract balanced JSON array starting at `[`
    const arrStart = html.indexOf("[", idx + marker.length)
    if (arrStart === -1) return null
    let depth = 0
    let inStr = false
    let escape = false
    let arrEnd = -1
    for (let i = arrStart; i < Math.min(html.length, arrStart + 40000); i++) {
      const ch = html[i]
      if (escape) {
        escape = false
        continue
      }
      if (ch === "\\") {
        escape = true
        continue
      }
      if (ch === '"') {
        inStr = !inStr
        continue
      }
      if (!inStr) {
        if (ch === "[") depth++
        else if (ch === "]") {
          depth--
          if (depth === 0) {
            arrEnd = i + 1
            break
          }
        }
      }
    }
    if (arrEnd === -1) return null
    const tracks = JSON.parse(html.slice(arrStart, arrEnd))
    const track = pickBestCaptionTrack(tracks, preferredSourceLang)
    if (!track?.baseUrl) return null

    const xmlRes = await fetch(track.baseUrl, {
      headers: {
        "User-Agent":
          "Mozilla/5.0 (Windows NT 10.0; Win64; x64) AppleWebKit/537.36 (KHTML, like Gecko) Chrome/126.0.0.0 Safari/537.36",
      },
      signal: AbortSignal.timeout(7000),
    })
    if (!xmlRes.ok) return null
    const xml = await xmlRes.text()
    const cues = parseTimedTextXmlToCues(xml)
    const segments = groupCuesIntoVerbatimSentences(cues)
    if (!segments.length) return null

    return {
      segments,
      detectedLang: String(track.languageCode || preferredSourceLang || "en").toLowerCase().split("-")[0],
    }
  } catch {
    return null
  }
}

async function fetchYoutubeVerbatimViaGemini(
  youtubeId: string
): Promise<{ segments: VerbatimCueSegment[]; detectedLang: string } | null> {
  const geminiKey = (process.env.GEMINI_API_KEY || "").trim()
  if (!geminiKey) return null

  const models = ["gemini-2.5-flash", "gemini-2.0-flash"]
  for (const model of models) {
    try {
      const res = await fetch(
        `https://generativelanguage.googleapis.com/v1beta/models/${model}:generateContent?key=${encodeURIComponent(
          geminiKey
        )}`,
        {
          method: "POST",
          headers: { "Content-Type": "application/json" },
          body: JSON.stringify({
            contents: [
              {
                parts: [
                  {
                    file_data: {
                      file_uri: `https://www.youtube.com/watch?v=${youtubeId}`,
                    },
                  },
                  {
                    text: [
                      "Listen to the actual spoken audio of this video and transcribe EVERY spoken sentence VERBATIM word-for-word from 0:00 to the end in its original spoken language.",
                      "CRITICAL RULES:",
                      "1. Output ONLY the exact words spoken by the narrator/speaker in the video.",
                      "2. NEVER comment on the video, NEVER summarize, NEVER describe what is happening visually, and NEVER invent phrases like 'Welcome to this video' unless the speaker literally speaks those exact words.",
                      "3. Identify the 2-letter ISO-639-1 code of the primary spoken language (e.g. 'es' for Spanish, 'fr' for French, 'en' for English, 'pt' for Portuguese, 'ja' for Japanese, 'zh' for Chinese).",
                      '4. Return strictly valid JSON (no markdown fences) as an object: {"detectedLang": "es", "segments": [{"startSec": 0, "text": "exact spoken sentence"}]}.',
                    ].join("\n"),
                  },
                ],
              },
            ],
            generationConfig: {
              temperature: 0.0,
              maxOutputTokens: 4096,
              responseMimeType: "application/json",
            },
          }),
          signal: AbortSignal.timeout(20000),
        }
      )
      if (!res.ok) continue
      const data = await res.json().catch(() => null)
      const rawText = String(
        data?.candidates?.[0]?.content?.parts
          ?.map((p: any) => (typeof p?.text === "string" ? p.text : ""))
          .join("") || ""
      ).trim()
      if (!rawText) continue

      const cleanedJson = rawText.replace(/^```json\s*/i, "").replace(/```$/i, "").trim()
      const parsed = JSON.parse(cleanedJson)
      const rawItems = Array.isArray(parsed)
        ? parsed
        : Array.isArray(parsed?.segments)
        ? parsed.segments
        : []
      if (rawItems.length === 0) continue

      const segments: VerbatimCueSegment[] = rawItems
        .map((item: any, idx: number) => {
          const text = String(item?.text || "").replace(/\s+/g, " ").trim()
          const startSec = Number.isFinite(Number(item?.startSec)) ? Math.max(0, Math.floor(Number(item.startSec))) : idx * 8
          return {
            timestamp: formatTs(startSec),
            startSec,
            text,
          }
        })
        .filter((s: VerbatimCueSegment) => s.text.length >= 3)
        .slice(0, 90)

      if (segments.length >= 2) {
        const geminiDeclaredLang =
          !Array.isArray(parsed) && typeof parsed?.detectedLang === "string"
            ? parsed.detectedLang.trim().toLowerCase().split("-")[0]
            : ""
        const textSample = segments.slice(0, 12).map((s) => s.text).join(" ")
        const inferredFromText = detectNonEnglishLanguageFromText(textSample)
        const finalLang =
          (geminiDeclaredLang && geminiDeclaredLang !== "en" ? geminiDeclaredLang : null) ||
          inferredFromText ||
          geminiDeclaredLang ||
          "en"
        return { segments, detectedLang: finalLang }
      }
    } catch {
      // try next model
    }
  }
  return null
}

async function translateTextSingle(text: string, targetLang: string): Promise<string> {
  const trimmed = (text || "").trim()
  if (!trimmed) return text
  const tl = TRANSLATE_TARGET_MAP[targetLang] || targetLang
  try {
    const url = `https://translate.googleapis.com/translate_a/single?client=gtx&sl=auto&tl=${encodeURIComponent(
      tl
    )}&dt=t&q=${encodeURIComponent(trimmed)}`
    const res = await fetch(url, {
      headers: {
        "User-Agent":
          "Mozilla/5.0 (Windows NT 10.0; Win64; x64) AppleWebKit/537.36 (KHTML, like Gecko) Chrome/126.0.0.0 Safari/537.36",
      },
      signal: AbortSignal.timeout(8000),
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

async function translateSegmentsVerbatim(
  segments: VerbatimCueSegment[],
  targetLang: string
): Promise<VerbatimCueSegment[]> {
  if (!segments.length) return []
  const chunkSize = 10
  const chunks: VerbatimCueSegment[][] = []
  for (let i = 0; i < segments.length; i += chunkSize) {
    chunks.push(segments.slice(i, i + chunkSize))
  }

  const translatedChunks = await Promise.all(
    chunks.map(async (chunk) => {
      const texts = chunk.map((c) => c.text)
      const joined = texts.join("\n ||| \n")
      const batchOut = await translateTextSingle(joined, targetLang)
      const parts = batchOut.split(/\s*\|\|\|\s*/)
      if (parts.length === chunk.length) {
        return chunk.map((c, idx) => ({
          ...c,
          text: parts[idx].trim() || c.text,
        }))
      }
      const individual = await Promise.all(texts.map((t) => translateTextSingle(t, targetLang)))
      return chunk.map((c, idx) => ({
        ...c,
        text: individual[idx] || c.text,
      }))
    })
  )

  return translatedChunks.flat()
}

export async function GET(req: NextRequest) {
  try {
    const { searchParams } = new URL(req.url)
    const youtubeId = (searchParams.get("youtubeId") || "").trim()
    const sourceLang = (searchParams.get("sourceLang") || "en").trim().toLowerCase()
    const targetLang = (searchParams.get("targetLang") || sourceLang).trim().toLowerCase()

    if (!/^[a-zA-Z0-9_-]{11}$/.test(youtubeId)) {
      return NextResponse.json({ ok: false, error: "Invalid youtubeId" }, { status: 400 })
    }

    const rawCacheKey = `${youtubeId}::${sourceLang}`
    let rawRecord = RAW_MEM_CACHE.get(rawCacheKey) || null

    // 1. Try MongoDB persistent cache if not in warm lambda memory
    if (!rawRecord) {
      try {
        const db = await getConnectLnMongoDb()
        if (db) {
          const doc = await db.collection("connectln_video_transcripts").findOne({ _id: rawCacheKey as any })
          if (doc && Array.isArray(doc.segments) && doc.segments.length > 0) {
            rawRecord = {
              youtubeId,
              sourceLang: String(doc.sourceLang || sourceLang),
              source: (doc.source as any) || "youtube_captions",
              segments: doc.segments as VerbatimCueSegment[],
              cachedAt: Number(doc.cachedAt || Date.now()),
            }
            RAW_MEM_CACHE.set(rawCacheKey, rawRecord)
          }
        }
      } catch {
        // ignore Mongo read error
      }
    }

    // 2. Extract real verbatim spoken transcript (Innertube ANDROID -> Watch Page -> Gemini YouTube Verbatim)
    if (!rawRecord) {
      let extracted = await fetchYoutubeCaptionsViaInnertube(youtubeId, sourceLang)
      let sourceKind: CachedTranscriptRecord["source"] = "youtube_captions"

      if (!extracted) {
        extracted = await fetchYoutubeCaptionsViaWatchPage(youtubeId, sourceLang)
        sourceKind = "youtube_watch"
      }

      if (!extracted) {
        extracted = await fetchYoutubeVerbatimViaGemini(youtubeId)
        sourceKind = "gemini_verbatim"
      }

      if (!extracted || !extracted.segments.length) {
        return NextResponse.json({
          ok: false,
          youtubeId,
          isRealVerbatim: false,
          sourceSegments: [],
          translatedSegments: [],
        })
      }

      rawRecord = {
        youtubeId,
        sourceLang: extracted.detectedLang || sourceLang,
        source: sourceKind,
        segments: extracted.segments,
        cachedAt: Date.now(),
      }
      RAW_MEM_CACHE.set(rawCacheKey, rawRecord)

      // Persist raw verbatim transcript in MongoDB Atlas asynchronously
      getConnectLnMongoDb()
        .then((db) => {
          if (!db || !rawRecord) return
          return db.collection("connectln_video_transcripts").updateOne(
            { _id: rawCacheKey as any },
            {
              $set: {
                youtubeId: rawRecord.youtubeId,
                sourceLang: rawRecord.sourceLang,
                source: rawRecord.source,
                segments: rawRecord.segments,
                cachedAt: rawRecord.cachedAt,
              },
            },
            { upsert: true }
          )
        })
        .catch(() => {})
    }

    // 3. Auto-verify actual spoken language from the transcript text itself so previously cached Spanish/foreign
    // transcripts marked as "en" are ALWAYS recognized as non-English and translated cleanly into `targetLang`!
    const textSample = rawRecord.segments.slice(0, 12).map((s) => s.text).join(" ")
    const textDetectedLang = detectNonEnglishLanguageFromText(textSample)
    if (textDetectedLang && rawRecord.sourceLang === "en" && textDetectedLang !== "en") {
      rawRecord = { ...rawRecord, sourceLang: textDetectedLang }
      RAW_MEM_CACHE.set(rawCacheKey, rawRecord)
    }

    // 4. Translate verbatim spoken sentences into targetLang if needed
    const needsTranslation = Boolean(targetLang && targetLang !== rawRecord.sourceLang)
    if (!needsTranslation) {
      return NextResponse.json({
        ok: true,
        youtubeId,
        source: rawRecord.source,
        sourceLang: rawRecord.sourceLang,
        targetLang: rawRecord.sourceLang,
        isRealVerbatim: true,
        sourceSegments: rawRecord.segments,
        translatedSegments: rawRecord.segments,
      })
    }

    const transCacheKey = `${youtubeId}::${rawRecord.sourceLang}::${targetLang}`
    let translatedSegments = TRANSLATED_MEM_CACHE.get(transCacheKey) || null

    if (!translatedSegments) {
      try {
        const db = await getConnectLnMongoDb()
        if (db) {
          const doc = await db.collection("connectln_video_transcripts").findOne({ _id: transCacheKey as any })
          if (doc && Array.isArray(doc.segments) && doc.segments.length === rawRecord.segments.length) {
            translatedSegments = doc.segments as VerbatimCueSegment[]
            TRANSLATED_MEM_CACHE.set(transCacheKey, translatedSegments)
          }
        }
      } catch {
        // ignore
      }
    }

    if (!translatedSegments) {
      translatedSegments = await translateSegmentsVerbatim(rawRecord.segments, targetLang)
      TRANSLATED_MEM_CACHE.set(transCacheKey, translatedSegments)

      getConnectLnMongoDb()
        .then((db) => {
          if (!db || !translatedSegments) return
          return db.collection("connectln_video_transcripts").updateOne(
            { _id: transCacheKey as any },
            {
              $set: {
                youtubeId,
                sourceLang: rawRecord!.sourceLang,
                targetLang,
                source: rawRecord!.source,
                segments: translatedSegments,
                cachedAt: Date.now(),
              },
            },
            { upsert: true }
          )
        })
        .catch(() => {})
    }

    return NextResponse.json({
      ok: true,
      youtubeId,
      source: rawRecord.source,
      sourceLang: rawRecord.sourceLang,
      targetLang,
      isRealVerbatim: true,
      sourceSegments: rawRecord.segments,
      translatedSegments,
    })
  } catch (err: any) {
    return NextResponse.json(
      { ok: false, error: String(err?.message || "Transcript extraction failed") },
      { status: 500 }
    )
  }
}
