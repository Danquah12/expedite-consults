"use client"

import { useEffect, useState } from "react"

const VOICE_WAV_SAMPLE_RATE = 8000 // 8 kHz wideband telephony mono 16-bit PCM WAV (~16 KB/s, crystal clear voice & <650 KB for 40s)

/**
 * Encodes 16-bit signed mono PCM samples into a standard 44-byte RIFF WAVE
 * `data:audio/wav;base64,...` data URL.
 * Supported natively on 100% of browsers & devices:
 * iPhone (iOS Safari, iOS Chrome), iPad, Mac (Safari, Chrome, Firefox), Windows, and Android.
 */
export function encodeInt16PcmToWavDataUrl(samples: Int16Array, sampleRate = VOICE_WAV_SAMPLE_RATE): string {
  const numSamples = samples.length
  const dataBytes = numSamples * 2
  const buffer = new ArrayBuffer(44 + dataBytes)
  const view = new DataView(buffer)

  const writeAscii = (offset: number, str: string) => {
    for (let i = 0; i < str.length; i++) {
      view.setUint8(offset + i, str.charCodeAt(i))
    }
  }

  writeAscii(0, "RIFF")
  view.setUint32(4, 36 + dataBytes, true)
  writeAscii(8, "WAVE")
  writeAscii(12, "fmt ")
  view.setUint32(16, 16, true) // PCM chunk size
  view.setUint16(20, 1, true) // AudioFormat = 1 (Linear PCM)
  view.setUint16(22, 1, true) // NumChannels = 1 (Mono)
  view.setUint32(24, sampleRate, true) // SampleRate
  view.setUint32(28, sampleRate * 2, true) // ByteRate (SampleRate * NumChannels * 2)
  view.setUint16(32, 2, true) // BlockAlign (NumChannels * 2)
  view.setUint16(34, 16, true) // BitsPerSample = 16
  writeAscii(36, "data")
  view.setUint32(40, dataBytes, true)

  let offset = 44
  for (let i = 0; i < numSamples; i++) {
    view.setInt16(offset, samples[i], true)
    offset += 2
  }

  const bytes = new Uint8Array(buffer)
  const chunkSize = 0x8000
  let binary = ""
  for (let i = 0; i < bytes.length; i += chunkSize) {
    const slice = bytes.subarray(i, Math.min(bytes.length, i + chunkSize))
    binary += String.fromCharCode.apply(null, Array.from(slice))
  }
  const b64 = typeof window !== "undefined" ? window.btoa(binary) : ""
  return b64 ? `data:audio/wav;base64,${b64}` : ""
}

/**
 * Normalizes and converts float32 audio chunks into a clean 16-bit mono WAV data URL.
 */
function buildNormalizedWavFromFloatChunks(chunks: Float32Array[], sampleRate = VOICE_WAV_SAMPLE_RATE): string {
  let totalLen = 0
  for (const c of chunks) totalLen += c.length
  if (totalLen < 256) return ""

  // Compute peak and RMS so quiet iPhone/Mac microphones play back clear and audible
  let peak = 0
  let sumSq = 0
  for (const c of chunks) {
    for (let i = 0; i < c.length; i++) {
      const v = c[i]
      const a = Math.abs(v)
      if (a > peak) peak = a
      sumSq += v * v
    }
  }
  const rms = Math.sqrt(sumSq / totalLen)
  const targetGain =
    peak < 0.0005
      ? 1.0
      : rms > 0.001
      ? Math.min(6.0, Math.max(1.35, 0.24 / rms))
      : Math.min(4.0, 0.85 / Math.max(0.05, peak))

  const int16 = new Int16Array(totalLen)
  let writeIdx = 0
  for (const c of chunks) {
    for (let i = 0; i < c.length; i++) {
      // Soft limiter via tanh so boosted voice never clips harshly
      const boosted = Math.tanh(c[i] * targetGain)
      int16[writeIdx++] = Math.max(-32767, Math.min(32767, Math.round(boosted * 32767)))
    }
  }
  return encodeInt16PcmToWavDataUrl(int16, sampleRate)
}

function blobToCleanAudioDataUrl(blob: Blob): Promise<string> {
  return new Promise((resolve) => {
    if (!blob || blob.size === 0) {
      resolve("")
      return
    }
    const reader = new FileReader()
    reader.onload = () => {
      const raw = String(reader.result || "")
      resolve(raw.replace(/^data:audio\/([a-z0-9.+-]+);[^,]*;base64,/i, "data:audio/$1;base64,"))
    }
    reader.onerror = () => resolve("")
    reader.readAsDataURL(blob)
  })
}

export interface UniversalSpeechRecognizerHandle {
  stop: () => string
  getLatestTranscript: () => string
}

/**
 * Starts Web Speech API (`SpeechRecognition` / `webkitSpeechRecognition`) configured
 * specifically so Mac Safari, iPhone iOS Safari, Chrome, and Edge all capture speech in real time.
 *
 * Key Safari/iOS fixes:
 * 1. Captures BOTH `isFinal` AND interim (`!isFinal`) results immediately — on macOS/iOS Safari,
 *    `isFinal` stays `false` for the entire utterance until several seconds after silence.
 * 2. Explicitly sets `sr.lang = navigator.language || "en-US"` (required by WebKit on iOS/macOS).
 * 3. Automatically commits current session text and restarts on `sr.onend` if the user pauses while speaking.
 */
export function startUniversalLiveSpeechRecognition(opts: {
  initialText?: string
  onTranscriptChange: (fullTranscript: string) => void
}): UniversalSpeechRecognizerHandle {
  let committedText = String(opts.initialText || "").trim()
  let currentSessionText = ""
  let stopped = false
  let srInstance: any = null

  const getCombined = () => {
    const a = committedText.trim()
    const b = currentSessionText.trim()
    if (!a) return b
    if (!b) return a
    if (a.toLowerCase().endsWith(b.toLowerCase())) return a
    return `${a} ${b}`.replace(/\s+/g, " ").trim()
  }

  if (typeof window === "undefined") {
    return {
      stop: () => getCombined(),
      getLatestTranscript: () => getCombined(),
    }
  }

  const SpeechRec = (window as any).SpeechRecognition || (window as any).webkitSpeechRecognition
  if (!SpeechRec) {
    return {
      stop: () => getCombined(),
      getLatestTranscript: () => getCombined(),
    }
  }

  const launchSession = () => {
    if (stopped) return
    try {
      const sr = new SpeechRec()
      sr.continuous = true
      sr.interimResults = true
      sr.maxAlternatives = 1
      sr.lang = (typeof navigator !== "undefined" && navigator.language) || "en-US"

      sr.onresult = (ev: any) => {
        if (!ev?.results) return
        let sessionFinal = ""
        let sessionInterim = ""
        for (let i = 0; i < ev.results.length; i++) {
          const res = ev.results[i]
          const piece = String(res?.[0]?.transcript || "").trim()
          if (!piece) continue
          if (res.isFinal) {
            sessionFinal = sessionFinal ? `${sessionFinal} ${piece}` : piece
          } else {
            sessionInterim = sessionInterim ? `${sessionInterim} ${piece}` : piece
          }
        }
        currentSessionText = [sessionFinal, sessionInterim].filter(Boolean).join(" ").trim()
        const full = getCombined()
        if (full) {
          opts.onTranscriptChange(full)
        }
      }

      sr.onerror = () => {
        // Ignore transient WebKit speech errors; onend handles restart if still recording
      }

      sr.onend = () => {
        if (currentSessionText.trim()) {
          committedText = getCombined()
          currentSessionText = ""
        }
        if (!stopped) {
          setTimeout(() => {
            if (!stopped) launchSession()
          }, 180)
        }
      }

      sr.start()
      srInstance = sr
    } catch {
      // Ignore if SpeechRecognition cannot start
    }
  }

  launchSession()

  return {
    stop: () => {
      stopped = true
      const finalCombined = getCombined()
      try {
        srInstance?.stop?.()
      } catch {}
      srInstance = null
      return finalCombined
    },
    getLatestTranscript: () => getCombined(),
  }
}

export interface UniversalVoiceSessionHandle {
  stream: MediaStream
  stop: () => Promise<{ audioDataUrl: string; transcript: string }>
  cancel: () => void
  getLatestTranscript: () => string
}

/**
 * Universal microphone voice recorder + live speech recognizer for Mac, iPhone, Windows, and Android.
 *
 * 1. Captures mono 16-bit PCM WAV (`data:audio/wav;base64,...`) directly via Web Audio API so the
 *    resulting audio plays natively on 100% of iPhones, iPads, Macs, Windows PCs, and Android phones.
 * 2. Runs a secondary `MediaRecorder` backup (without timeslice on Safari `audio/mp4` so iOS/macOS
 *    MP4 containers are never fragmented).
 * 3. Runs `startUniversalLiveSpeechRecognition` capturing both interim and final speech results on Safari/iOS,
 *    and automatically falls back to `POST /api/connectin/transcribe` (Gemini Flash) when stopping if
 *    the browser (e.g. iPhone Chrome or iOS Safari with concurrent mic stream) did not emit Web Speech text.
 */
export async function startUniversalVoiceCapture(opts: {
  existingStream?: MediaStream | null
  initialTranscript?: string
  onTranscriptChange: (text: string) => void
  stopStreamOnFinish?: boolean
}): Promise<UniversalVoiceSessionHandle> {
  if (typeof window !== "undefined") {
    ;(window as any).__connectlnCallSilenceActive = false
  }

  let stream = opts.existingStream || null
  const ownsStream = !stream || opts.stopStreamOnFinish !== false

  if (!stream || stream.getAudioTracks().filter((t) => t.readyState === "live").length === 0) {
    try {
      stream = await navigator.mediaDevices.getUserMedia({
        audio: {
          echoCancellation: true,
          noiseSuppression: true,
          autoGainControl: true,
        },
        video: false,
      })
    } catch {
      // Fallback for iOS/macOS audio devices that reject constraint objects
      stream = await navigator.mediaDevices.getUserMedia({
        audio: true,
        video: false,
      })
    }
  }

  // Ensure all audio tracks are enabled and unmuted
  stream.getAudioTracks().forEach((t) => {
    t.enabled = true
  })

  // 1. Direct Web Audio API PCM WAV capture (100% universal across iPhone, Mac, Windows, Android)
  const pcmFloatChunks: Float32Array[] = []
  let audioCtx: AudioContext | null = null
  let sourceNode: MediaStreamAudioSourceNode | null = null
  let processorNode: ScriptProcessorNode | null = null
  let silentGainNode: GainNode | null = null
  let pcmStopped = false

  try {
    const Ctx =
      window.AudioContext ||
      (window as unknown as { webkitAudioContext: typeof AudioContext }).webkitAudioContext
    if (Ctx) {
      audioCtx = new Ctx()
      if (audioCtx.state === "suspended") {
        await audioCtx.resume().catch(() => {})
      }
      const inputRate = audioCtx.sampleRate || 48000
      const ratio = Math.max(1, inputRate / VOICE_WAV_SAMPLE_RATE)
      let resampleCursor = 0

      sourceNode = audioCtx.createMediaStreamSource(stream)
      processorNode = audioCtx.createScriptProcessor(4096, 1, 1)
      silentGainNode = audioCtx.createGain()
      silentGainNode.gain.value = 0

      processorNode.onaudioprocess = (ev) => {
        if (pcmStopped) return
        const input = ev.inputBuffer.getChannelData(0)
        if (!input || input.length === 0) return
        const outLen = Math.max(1, Math.floor((input.length - resampleCursor) / ratio))
        const downsampled = new Float32Array(outLen)
        let outIdx = 0
        while (resampleCursor < input.length && outIdx < outLen) {
          const srcIdx = Math.min(input.length - 1, Math.floor(resampleCursor))
          downsampled[outIdx++] = input[srcIdx]
          resampleCursor += ratio
        }
        resampleCursor -= input.length
        if (resampleCursor < 0) resampleCursor = 0
        if (outIdx > 0) {
          pcmFloatChunks.push(outIdx === outLen ? downsampled : downsampled.subarray(0, outIdx))
        }
      }

      sourceNode.connect(processorNode)
      processorNode.connect(silentGainNode)
      silentGainNode.connect(audioCtx.destination)
    }
  } catch {
    // Web Audio fallback handled by MediaRecorder below
  }

  // 2. Secondary MediaRecorder backup (never use timeslice on Safari audio/mp4)
  let mr: MediaRecorder | null = null
  const mrChunks: BlobPart[] = []
  try {
    if (typeof MediaRecorder !== "undefined") {
      const supportsOpusWebm = Boolean(MediaRecorder.isTypeSupported?.("audio/webm;codecs=opus"))
      const supportsMp4 = Boolean(MediaRecorder.isTypeSupported?.("audio/mp4"))
      const preferredMime = supportsOpusWebm
        ? "audio/webm;codecs=opus"
        : supportsMp4
        ? "audio/mp4"
        : undefined
      mr = preferredMime ? new MediaRecorder(stream, { mimeType: preferredMime }) : new MediaRecorder(stream)
      mr.ondataavailable = (e) => {
        if (e.data && e.data.size > 0) mrChunks.push(e.data)
      }
      // On Safari (audio/mp4), calling start() WITHOUT a 200ms timeslice prevents corrupt fragmented MP4 headers
      if (supportsOpusWebm) {
        mr.start(250)
      } else {
        mr.start()
      }
    }
  } catch {
    mr = null
  }

  // 3. Universal Live Speech Recognition (captures interim + final results on Mac/iPhone Safari)
  let latestTranscript = String(opts.initialTranscript || "").trim()
  const speechHandle = startUniversalLiveSpeechRecognition({
    initialText: latestTranscript,
    onTranscriptChange: (txt) => {
      latestTranscript = txt
      opts.onTranscriptChange(txt)
    },
  })

  let finishedResult: { audioDataUrl: string; transcript: string } | null = null
  let stopPromise: Promise<{ audioDataUrl: string; transcript: string }> | null = null

  const stop = (): Promise<{ audioDataUrl: string; transcript: string }> => {
    if (finishedResult) return Promise.resolve(finishedResult)
    if (stopPromise) return stopPromise

    stopPromise = (async () => {
      pcmStopped = true

      const liveSpeechText = speechHandle.stop() || latestTranscript

      // Disconnect Web Audio nodes cleanly
      try {
        processorNode?.disconnect()
        sourceNode?.disconnect()
        silentGainNode?.disconnect()
      } catch {}
      if (audioCtx && audioCtx.state !== "closed") {
        try {
          await audioCtx.close()
        } catch {}
      }

      // Build universal `data:audio/wav;base64,...` first!
      let finalAudioDataUrl = buildNormalizedWavFromFloatChunks(pcmFloatChunks, VOICE_WAV_SAMPLE_RATE)

      // Stop secondary MediaRecorder backup
      if (mr && mr.state !== "inactive") {
        const mrDataUrl = await new Promise<string>((resolve) => {
          let settled = false
          const finishMr = async () => {
            if (settled) return
            settled = true
            if (finalAudioDataUrl) {
              resolve(finalAudioDataUrl)
              return
            }
            const cleanMime = (mr?.mimeType || "audio/mp4").split(";")[0] || "audio/mp4"
            const blob = new Blob(mrChunks, { type: cleanMime })
            const url = await blobToCleanAudioDataUrl(blob)
            resolve(url)
          }
          mr.onstop = () => {
            void finishMr()
          }
          try {
            mr.stop()
          } catch {
            void finishMr()
          }
          setTimeout(() => void finishMr(), 350)
        })
        if (!finalAudioDataUrl && mrDataUrl) {
          finalAudioDataUrl = mrDataUrl
        }
      } else if (!finalAudioDataUrl && mrChunks.length > 0) {
        const blob = new Blob(mrChunks, { type: "audio/mp4" })
        finalAudioDataUrl = await blobToCleanAudioDataUrl(blob)
      }

      if (ownsStream && stream) {
        try {
          stream.getTracks().forEach((t) => t.stop())
        } catch {}
      }

      // 4. Server-side AI transcription fallback for iPhone/Mac/Windows when Web Speech API did not emit text
      let finalTranscript = liveSpeechText.trim()
      if (!finalTranscript && finalAudioDataUrl && finalAudioDataUrl.startsWith("data:audio/")) {
        const serverTranscript = await transcribeAudioViaServer(finalAudioDataUrl)
        if (serverTranscript) {
          finalTranscript = serverTranscript
          latestTranscript = serverTranscript
          opts.onTranscriptChange(serverTranscript)
        }
      }

      finishedResult = {
        audioDataUrl: finalAudioDataUrl,
        transcript: finalTranscript,
      }
      return finishedResult
    })()

    return stopPromise
  }

  const cancel = () => {
    pcmStopped = true
    try {
      speechHandle.stop()
    } catch {}
    try {
      processorNode?.disconnect()
      sourceNode?.disconnect()
      silentGainNode?.disconnect()
    } catch {}
    if (audioCtx && audioCtx.state !== "closed") {
      try {
        void audioCtx.close()
      } catch {}
    }
    if (mr && mr.state !== "inactive") {
      try {
        mr.onstop = null
        mr.stop()
      } catch {}
    }
    if (ownsStream && stream) {
      try {
        stream.getTracks().forEach((t) => t.stop())
      } catch {}
    }
  }

  return {
    stream,
    stop,
    cancel,
    getLatestTranscript: () => speechHandle.getLatestTranscript() || latestTranscript,
  }
}

/**
 * Calls `POST /api/connectin/transcribe` (Gemini Flash audio transcription) when a device
 * (such as iPhone Chrome or iOS Safari while recording) did not produce a client-side Web Speech transcript.
 */
export async function transcribeAudioViaServer(audioDataUrl: string): Promise<string> {
  if (!audioDataUrl || !audioDataUrl.startsWith("data:audio/")) return ""
  try {
    const ctrl = new AbortController()
    const timer = setTimeout(() => ctrl.abort(), 12000)
    const res = await fetch("/api/connectin/transcribe", {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ audioDataUrl }),
      signal: ctrl.signal,
    })
    clearTimeout(timer)
    if (!res.ok) return ""
    const data = await res.json().catch(() => null)
    return typeof data?.transcript === "string" ? data.transcript.trim() : ""
  } catch {
    return ""
  }
}

function canBrowserPlayMime(mime: string): boolean {
  if (typeof document === "undefined") return true
  try {
    const a = document.createElement("audio")
    if (mime.includes("webm")) {
      const res = a.canPlayType('audio/webm; codecs="opus"') || a.canPlayType("audio/webm")
      return res === "probably" || res === "maybe"
    }
    const res = a.canPlayType(mime)
    return res === "probably" || res === "maybe"
  } catch {
    return true
  }
}

/**
 * Converts an AudioBuffer decoded via Web Audio API into a universal `Blob` (`audio/wav`) Object URL.
 */
function audioBufferToWavBlobUrl(audioBuffer: AudioBuffer): string | null {
  try {
    const channelData = audioBuffer.getChannelData(0)
    if (!channelData || channelData.length === 0) return null
    const inputRate = audioBuffer.sampleRate || 44100
    const ratio = Math.max(1, inputRate / VOICE_WAV_SAMPLE_RATE)
    const outLen = Math.max(1, Math.floor(channelData.length / ratio))
    const int16 = new Int16Array(outLen)
    for (let i = 0; i < outLen; i++) {
      const sample = channelData[Math.min(channelData.length - 1, Math.floor(i * ratio))]
      int16[i] = Math.max(-32767, Math.min(32767, Math.round(sample * 32767)))
    }
    const wavDataUrl = encodeInt16PcmToWavDataUrl(int16, VOICE_WAV_SAMPLE_RATE)
    const commaIdx = wavDataUrl.indexOf(",")
    if (commaIdx <= 0) return null
    const binary = window.atob(wavDataUrl.slice(commaIdx + 1))
    const bytes = new Uint8Array(binary.length)
    for (let i = 0; i < binary.length; i++) bytes[i] = binary.charCodeAt(i)
    const blob = new Blob([bytes], { type: "audio/wav" })
    return URL.createObjectURL(blob)
  } catch {
    return null
  }
}

let cachedVoicemailsPromise: Promise<
  Array<{
    callerName?: string
    recipientName?: string
    durationSec?: number
    transcript?: string
    audioDataUrl?: string
  }>
> | null = null

function fetchCachedVoicemailsForRecovery(viewerName = "Kwesi Asiedu") {
  if (typeof window === "undefined") return Promise.resolve([])
  if (!cachedVoicemailsPromise) {
    cachedVoicemailsPromise = fetch(
      `/api/connectin/voicemail?viewerName=${encodeURIComponent(viewerName || "Kwesi Asiedu")}`,
      { cache: "no-store" }
    )
      .then((r) => (r.ok ? r.json() : null))
      .then((d) => (Array.isArray(d?.voicemails) ? d.voicemails : []))
      .catch(() => [])
  }
  return cachedVoicemailsPromise
}

/**
 * React hook that turns any voice recording URL (`data:audio/wav`, `data:audio/mp4`, `data:audio/webm`, etc.)
 * into a 100% playable audio URL on iPhone (iOS Safari/Chrome), Mac (Safari/Chrome), Windows, and Android.
 *
 * - If `rawDataUrl` is missing (e.g. stripped by an older localStorage cache), it automatically checks `/api/connectin/voicemail`
 *   to recover the user's actual recorded `data:audio/wav;base64,...` voice!
 * - If the recording is `audio/wav`, `audio/mp4`, or `audio/mpeg`, or if the browser natively supports the MIME type,
 *   it creates a native `Blob` Object URL.
 * - If the recording is `data:audio/webm` and the user is on iPhone / Mac Safari where WebM is unsupported,
 *   it first tries Web Audio `decodeAudioData` -> WAV conversion, and if iOS WebKit cannot decode WebM Opus,
 *   it automatically resolves to `fallbackTtsUrl` (`audio/mpeg` MP3 stream) so tapping Play on iPhone/Mac works immediately!
 */
export function useUniversalPlayableVoiceSrc(
  rawDataUrl: string | undefined,
  fallbackTtsUrl: string,
  recoveryMeta?: {
    transcript?: string
    speakerName?: string
    durationSec?: number
  }
): {
  playableSrc: string
  useFallbackTts: boolean
  setUseFallbackTts: (val: boolean) => void
  hasRecoveredMicAudio: boolean
} {
  const [blobAudioSrc, setBlobAudioSrc] = useState<string | null>(null)
  const [useFallbackTts, setUseFallbackTts] = useState<boolean>(false)
  const [hasRecoveredMicAudio, setHasRecoveredMicAudio] = useState<boolean>(false)

  useEffect(() => {
    setUseFallbackTts(false)
    setHasRecoveredMicAudio(false)
    const initialTrimmed = String(rawDataUrl || "").trim()

    let cancelled = false
    let createdObjectUrl: string | null = null

    const prepare = async () => {
      try {
        let effectiveDataUrl = initialTrimmed
        if (!effectiveDataUrl.startsWith("data:audio/") && recoveryMeta?.transcript) {
          const cleanTr = recoveryMeta.transcript.trim().toLowerCase()
          const trPrefix = cleanTr.slice(0, 32)
          if (trPrefix.length >= 8) {
            const vms = await fetchCachedVoicemailsForRecovery(recoveryMeta.speakerName || "Kwesi Asiedu")
            const found = vms.find((v) => {
              if (!v?.audioDataUrl || !v.audioDataUrl.startsWith("data:audio/")) return false
              const vTr = String(v.transcript || "").trim().toLowerCase()
              if (vTr.startsWith(trPrefix) || cleanTr.startsWith(vTr.slice(0, 32))) return true
              if (
                recoveryMeta.durationSec &&
                Number(v.durationSec) === Number(recoveryMeta.durationSec) &&
                vTr.slice(0, 16) === cleanTr.slice(0, 16)
              ) {
                return true
              }
              return false
            })
            if (found?.audioDataUrl) {
              effectiveDataUrl = found.audioDataUrl.trim()
              if (!cancelled) setHasRecoveredMicAudio(true)
            }
          }
        }

        if (!effectiveDataUrl.startsWith("data:audio/")) {
          if (!cancelled) setBlobAudioSrc(null)
          return
        }

        const commaIdx = effectiveDataUrl.indexOf(",")
        if (commaIdx <= 0) {
          setBlobAudioSrc(null)
          return
        }
        const header = effectiveDataUrl.slice(0, commaIdx)
        const b64 = effectiveDataUrl.slice(commaIdx + 1).replace(/\s+/g, "")
        const mimeMatch = /^data:(audio\/[a-z0-9.+-]+)/i.exec(header)
        const mime = (mimeMatch ? mimeMatch[1] : "audio/wav").toLowerCase()
        const binary = window.atob(b64)
        if (binary.length <= 64) {
          setBlobAudioSrc(null)
          return
        }
        const bytes = new Uint8Array(binary.length)
        for (let i = 0; i < binary.length; i++) {
          bytes[i] = binary.charCodeAt(i)
        }

        // Check if current device/browser (e.g. iPhone iOS Safari) can play this container natively
        if (canBrowserPlayMime(mime)) {
          const blob = new Blob([bytes], { type: mime })
          createdObjectUrl = URL.createObjectURL(blob)
          if (!cancelled) setBlobAudioSrc(createdObjectUrl)
          return
        }

        // Browser cannot play this container directly (e.g. audio/webm on iPhone/Mac Safari):
        // Try transcoding via Web Audio API decodeAudioData -> universal WAV Blob
        try {
          const Ctx =
            window.AudioContext ||
            (window as unknown as { webkitAudioContext: typeof AudioContext }).webkitAudioContext
          if (Ctx) {
            const ctx = new Ctx()
            const arrayBuf = bytes.buffer.slice(bytes.byteOffset, bytes.byteOffset + bytes.byteLength)
            const decoded = await ctx.decodeAudioData(arrayBuf)
            await ctx.close().catch(() => {})
            const wavUrl = audioBufferToWavBlobUrl(decoded)
            if (wavUrl && !cancelled) {
              createdObjectUrl = wavUrl
              setBlobAudioSrc(wavUrl)
              return
            }
          }
        } catch {
          // iOS WebKit cannot decode WebM Opus container — switch immediately to MP3 TTS stream so first tap on iPhone plays!
        }

        if (!cancelled) {
          setBlobAudioSrc(null)
          setUseFallbackTts(true)
        }
      } catch {
        if (!cancelled) {
          setBlobAudioSrc(null)
          setUseFallbackTts(true)
        }
      }
    }

    void prepare()

    return () => {
      cancelled = true
      if (createdObjectUrl) {
        try {
          URL.revokeObjectURL(createdObjectUrl)
        } catch {}
      }
    }
  }, [rawDataUrl, recoveryMeta?.transcript, recoveryMeta?.speakerName, recoveryMeta?.durationSec])

  const trimmed = String(rawDataUrl || "").trim()
  const playableSrc = useFallbackTts
    ? fallbackTtsUrl
    : blobAudioSrc ||
      (trimmed &&
      (trimmed.startsWith("data:audio/") ||
        trimmed.startsWith("/api/connectin/tts") ||
        trimmed.startsWith("http") ||
        trimmed.startsWith("blob:"))
        ? trimmed
        : fallbackTtsUrl)

  return {
    playableSrc,
    useFallbackTts,
    setUseFallbackTts,
    hasRecoveredMicAudio,
  }
}
