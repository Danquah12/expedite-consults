import { NextRequest, NextResponse } from "next/server"
import zlib from "zlib"

export const dynamic = "force-dynamic"

/**
 * Strictly validates that a candidate string is genuine human-readable prose/clause text
 * and NOT raw compressed FlateDecode bytes, Base85 streams, or PDF font/operator tokens.
 */
function isCleanHumanReadableText(raw: string): boolean {
  const s = raw.trim()
  if (s.length < 4 || s.length > 400) return false

  // Reject any string containing binary/ASCII-85/compressed stream punctuation symbols
  if (/[\^~`{}|<>\\]/.test(s)) return false
  if (/\$[A-Za-z_*]/.test(s)) return false
  if (/[%*]{2,}/.test(s)) return false
  if (/[A-Za-z0-9]{18,}/.test(s)) return false // Unbroken token > 17 chars is a hash/encoded stream

  // Reject standalone font names & PDF dictionary tokens
  if (
    /^(Arial|Helvetica|Times|Times-Roman|Calibri|Cambria|Courier|Symbol|ZapfDingbats|Identity-H|Adobe|WinAnsiEncoding|MacRomanEncoding|BaseFont|Subtype|Type|Font|Creator|Producer|Parent|Resources|MediaBox|CropBox|Contents|Filter|FlateDecode|Length|StructTreeRoot|MarkInfo)$/i.test(
      s
    )
  ) {
    return false
  }
  if (/^(Arial|Helvetica|Times|Calibri)[-,]/i.test(s)) return false

  // At least 92% of characters must be standard letters, digits, spaces, or normal document punctuation
  let validChars = 0
  for (let i = 0; i < s.length; i++) {
    const ch = s[i]
    if (/[A-Za-z0-9\s.,:;'"()\-/&#?!@]/.test(ch)) {
      validChars++
    }
  }
  if (validChars / s.length < 0.92) return false

  // Must contain real words with vowels (not random consonant clusters like "kxwJak5" or "PKH8dItVTLuK2V")
  const tokens = s.split(/\s+/).filter(Boolean)
  let validWordCount = 0
  for (const tok of tokens) {
    const cleanTok = tok.replace(/[^A-Za-z]/g, "")
    if (cleanTok.length >= 2 && /[aeiouyAEIOUY]/.test(cleanTok)) {
      // Reject mixed-case random entropy like "PKH8dItVTLuK2V" or "XQPpktva"
      const caseTransitions = (cleanTok.match(/[a-z][A-Z]|[A-Z]{2,}[a-z][A-Z]/g) || []).length
      if (caseTransitions <= 1) {
        validWordCount++
      }
    }
  }

  return validWordCount >= 1 && (tokens.length === 1 ? validWordCount === 1 && s.length >= 6 : validWordCount >= Math.ceil(tokens.length * 0.5))
}

function inflatePdfStreams(buffer: Buffer): string[] {
  const rawLatin = buffer.toString("latin1")
  const decompressedChunks: string[] = []
  let searchPos = 0

  while (searchPos < rawLatin.length) {
    const streamIdx = rawLatin.indexOf("stream", searchPos)
    if (streamIdx === -1) break
    const endStreamIdx = rawLatin.indexOf("endstream", streamIdx + 6)
    if (endStreamIdx === -1) break

    let startByte = streamIdx + 6
    if (rawLatin[startByte] === "\r" && rawLatin[startByte + 1] === "\n") startByte += 2
    else if (rawLatin[startByte] === "\n" || rawLatin[startByte] === "\r") startByte += 1

    let endByte = endStreamIdx
    if (rawLatin[endByte - 2] === "\r" && rawLatin[endByte - 1] === "\n") endByte -= 2
    else if (rawLatin[endByte - 1] === "\n" || rawLatin[endByte - 1] === "\r") endByte -= 1

    if (endByte > startByte && endByte - startByte < 2_000_000) {
      const slice = buffer.subarray(startByte, endByte)
      try {
        const inflated = zlib.inflateSync(slice)
        decompressedChunks.push(inflated.toString("latin1"))
      } catch {
        try {
          const inflatedRaw = zlib.inflateRawSync(slice)
          decompressedChunks.push(inflatedRaw.toString("latin1"))
        } catch {
          // Not a valid deflate stream or uncompressed stream
        }
      }
    }
    searchPos = endStreamIdx + 9
  }

  return decompressedChunks
}

function parseToUnicodeMap(streams: string[]): Map<number, string> {
  const cmap = new Map<number, string>()
  for (const s of streams) {
    if (!s.includes("beginbfchar") && !s.includes("beginbfrange")) continue

    for (const m of s.matchAll(/<([0-9A-Fa-f]+)>\s*<([0-9A-Fa-f]+)>/g)) {
      const src = parseInt(m[1], 16)
      const dstHex = m[2]
      if (Number.isFinite(src) && dstHex.length >= 4) {
        let str = ""
        for (let i = 0; i < dstHex.length; i += 4) {
          const code = parseInt(dstHex.slice(i, i + 4), 16)
          if (code >= 32 && code < 0xd800) str += String.fromCharCode(code)
        }
        if (str) cmap.set(src, str)
      }
    }

    for (const m of s.matchAll(/<([0-9A-Fa-f]+)>\s*<([0-9A-Fa-f]+)>\s*<([0-9A-Fa-f]+)>/g)) {
      const start = parseInt(m[1], 16)
      const end = parseInt(m[2], 16)
      const targetStart = parseInt(m[3], 16)
      if (Number.isFinite(start) && Number.isFinite(end) && Number.isFinite(targetStart) && end >= start && end - start <= 512) {
        for (let c = start; c <= end; c++) {
          const code = targetStart + (c - start)
          if (code >= 32 && code < 0xd800) {
            cmap.set(c, String.fromCharCode(code))
          }
        }
      }
    }
  }
  return cmap
}

function decodePdfLiteralString(lit: string, cmap: Map<number, string>): string {
  const unescaped = lit
    .replace(/\\n/g, "\n")
    .replace(/\\r/g, " ")
    .replace(/\\t/g, " ")
    .replace(/\\\(/g, "(")
    .replace(/\\\)/g, ")")
    .replace(/\\\\/g, "\\")

  if (cmap.size > 0) {
    let mapped = ""
    let mappedCount = 0
    for (let i = 0; i < unescaped.length; i++) {
      const code = unescaped.charCodeAt(i)
      if (cmap.has(code)) {
        mapped += cmap.get(code)
        mappedCount++
      } else if (code >= 32 && code <= 126) {
        mapped += unescaped[i]
      }
    }
    if (mappedCount > 0 && isCleanHumanReadableText(mapped)) {
      return mapped.trim()
    }
  }

  return unescaped.replace(/[^\x20-\x7E]/g, "").trim()
}

export async function POST(req: NextRequest) {
  try {
    const formData = await req.formData()
    const file = formData.get("file") as File | null
    if (!file) {
      return NextResponse.json({ lines: [] })
    }

    const buf = Buffer.from(await file.arrayBuffer())
    const streams = inflatePdfStreams(buf)
    const cmap = parseToUnicodeMap(streams)

    const candidateLines: string[] = []

    for (const stream of streams) {
      if (stream.includes("beginbfchar") || stream.includes("beginbfrange")) continue

      // Extract TJ arrays: [(text) -12 (more text)] TJ
      for (const tjArr of stream.matchAll(/\[([^\]]{2,1500})\]\s*TJ/g)) {
        const inner = tjArr[1]
        let line = ""
        for (const lit of inner.matchAll(/\(([^()\\]*(?:\\.[^()\\]*)*)\)/g)) {
          line += decodePdfLiteralString(lit[1], cmap)
        }
        const cleaned = line.replace(/\s+/g, " ").trim()
        if (isCleanHumanReadableText(cleaned)) {
          candidateLines.push(cleaned)
        }
      }

      // Extract (text) Tj operators
      for (const tj of stream.matchAll(/\(([^()\\]*(?:\\.[^()\\]*)*)\)\s*Tj/g)) {
        const cleaned = decodePdfLiteralString(tj[1], cmap).replace(/\s+/g, " ").trim()
        if (isCleanHumanReadableText(cleaned)) {
          candidateLines.push(cleaned)
        }
      }
    }

    const uniqueLines = Array.from(new Set(candidateLines)).slice(0, 24)
    return NextResponse.json({
      lines: uniqueLines,
    })
  } catch (err: any) {
    return NextResponse.json({ lines: [], error: err?.message || "PDF parse error" })
  }
}
