import { NextRequest, NextResponse } from "next/server"

export const runtime = "nodejs"
export const maxDuration = 25

function parseAudioDataUrl(raw: string): { mimeType: string; base64: string } | null {
  const trimmed = String(raw || "").trim()
  if (!trimmed.startsWith("data:audio/")) return null
  const commaIdx = trimmed.indexOf(",")
  if (commaIdx <= 0) return null
  const header = trimmed.slice(0, commaIdx)
  const base64 = trimmed.slice(commaIdx + 1).replace(/\s+/g, "")
  if (!base64 || base64.length < 64) return null
  const mimeMatch = /^data:(audio\/[a-z0-9.+-]+)/i.exec(header)
  let mimeType = (mimeMatch ? mimeMatch[1] : "audio/wav").toLowerCase()
  if (mimeType === "audio/x-wav" || mimeType === "audio/wave") mimeType = "audio/wav"
  if (mimeType === "audio/x-m4a" || mimeType === "audio/m4a") mimeType = "audio/mp4"
  return { mimeType, base64 }
}

export async function POST(req: NextRequest) {
  try {
    const body = await req.json().catch(() => ({}))
    const audioDataUrl = typeof body?.audioDataUrl === "string" ? body.audioDataUrl : ""
    const parsed = parseAudioDataUrl(audioDataUrl)
    if (!parsed) {
      return NextResponse.json({ ok: false, transcript: "", error: "No valid audio data URL provided" })
    }

    const geminiKey = (process.env.GEMINI_API_KEY || "").trim()
    if (!geminiKey) {
      return NextResponse.json({ ok: false, transcript: "", error: "Transcription key not configured" })
    }

    const models = ["gemini-2.5-flash", "gemini-2.0-flash", "gemini-1.5-flash"]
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
                      text: "Transcribe the exact spoken words in this voice recording verbatim into plain text. Return ONLY the spoken words with no quotes, no labels, no timestamps, and no commentary. If there is no intelligible human speech, return an empty string.",
                    },
                    {
                      inline_data: {
                        mime_type: parsed.mimeType,
                        data: parsed.base64,
                      },
                    },
                  ],
                },
              ],
              generationConfig: {
                temperature: 0.0,
                maxOutputTokens: 600,
              },
            }),
          }
        )
        if (!res.ok) continue
        const data = await res.json().catch(() => null)
        const textOut = String(
          data?.candidates?.[0]?.content?.parts
            ?.map((p: any) => (typeof p?.text === "string" ? p.text : ""))
            .join(" ") || ""
        )
          .replace(/^["'“”‘’]+|["'“”‘’]+$/g, "")
          .trim()

        if (
          textOut &&
          !/^(no intelligible|no speech|empty string|silence|\[silence\]|n\/a)$/i.test(textOut)
        ) {
          return NextResponse.json({ ok: true, transcript: textOut, model })
        }
      } catch {
        // Try next model fallback
      }
    }

    return NextResponse.json({ ok: false, transcript: "" })
  } catch (err: any) {
    return NextResponse.json({ ok: false, transcript: "", error: String(err?.message || "Transcription failed") })
  }
}
