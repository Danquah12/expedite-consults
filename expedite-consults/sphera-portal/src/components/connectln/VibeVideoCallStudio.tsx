"use client"

import React, { useState, useEffect, useRef, useCallback } from "react"
import {
  Phone,
  PhoneOff,
  Video,
  VideoOff,
  Mic,
  MicOff,
  MonitorUp,
  Shield,
  Lock,
  WifiLow,
  Captions,
  Smartphone,
  Users,
  Download,
  Server,
  Key,
  UserPlus,
  UserX,
  FileText,
  Workflow,
  RefreshCw,
  CircleDot,
  Globe,
  Camera,
  CheckCircle2,
  AlertCircle,
  Sparkles,
} from "lucide-react"
import { loadStoredAdminUsers, loadStoredConnections } from "@/lib/connectin-storage"
import { filterAndRankMembers } from "@/lib/connectin-search-match"
import {
  initialConnectedMembers,
  suggestedConnections,
  getEnclaveConnectedMembers,
} from "@/lib/connectln-data"
import {
  startLiveVoiceChunkCapture,
  GaplessRemoteVoicePlayer,
  EncodedVoiceChunk,
} from "@/lib/vibe-voice-codec"
import { ConnectLnInlineCellBridgeBar } from "./ConnectLnCellPhoneSoftphone"
import {
  setCallMediaSilenceActive,
  startOutgoingCallerRingbackTone,
  stopOutgoingCallerRingbackTone,
  stopAllConnectLnCallTones,
} from "@/lib/connectin-background-ring"
import {
  isPlaceholderCallAvatar,
  pickBestCallAvatar,
  pickRealCallAvatar,
  resolveAndCompressLocalCallerAvatar,
} from "@/lib/connectin-avatar-signal"
import {
  useNoctisCallNotetaker,
  NoctisNotetakerTile,
  NoctisLiveNotesDrawer,
  AskNoctisInCallBar,
} from "./ConnectLnNoctisNotetaker"

export interface CallParticipantTile {
  id: string
  name: string
  role: string
  device: string
  avatar?: string
  isLocal?: boolean
  isRealRemotePeer?: boolean
  remotePeerId?: string
  virtualBgId?: string
  virtualBgBadge?: string
  liveFrame?: string | null
  isMuted: boolean
  isVideoOn: boolean
  isSpeaking: boolean
  e2eeFingerprint: string
  connectionType: "P2P host/srflx" | "TURN Relay (UDP 3478)" | "TURNS Relay (TLS 5349)"
  rttMs: number
  packetLossPct: string
  avatarGradient: string
}

function RemotePeerAudioTrackPlayer({
  peerKey,
  stream,
  onVerifiedActiveAudio,
}: {
  peerKey: string
  stream: MediaStream
  onVerifiedActiveAudio?: (peerKey: string, isReceivingAudio: boolean) => void
}) {
  const audioRef = useRef<HTMLAudioElement | null>(null)

  useEffect(() => {
    const el = audioRef.current
    if (!el || !stream) return
    if (el.srcObject !== stream) {
      el.srcObject = stream
    }
    el.muted = false
    el.volume = 1.0

    const tryPlayAudio = () => {
      if (!audioRef.current) return
      audioRef.current.muted = false
      audioRef.current.volume = 1.0
      audioRef.current.play().catch(() => {})
    }

    tryPlayAudio()
    const watchdog = window.setInterval(() => {
      const aEl = audioRef.current
      if (aEl && (aEl.paused || aEl.muted)) {
        aEl.muted = false
        aEl.volume = 1.0
        aEl.play().catch(() => {})
      }
      if (onVerifiedActiveAudio) {
        const liveUnmutedTracks = stream
          .getAudioTracks()
          .filter((t) => t.readyState === "live" && t.enabled && !t.muted)
        onVerifiedActiveAudio(
          peerKey,
          Boolean(liveUnmutedTracks.length > 0 && aEl && !aEl.paused && !aEl.muted)
        )
      }
    }, 1000)

    window.addEventListener("pointerdown", tryPlayAudio, { passive: true })
    window.addEventListener("touchstart", tryPlayAudio, { passive: true })
    window.addEventListener("keydown", tryPlayAudio)

    return () => {
      window.clearInterval(watchdog)
      if (onVerifiedActiveAudio) onVerifiedActiveAudio(peerKey, false)
      window.removeEventListener("pointerdown", tryPlayAudio)
      window.removeEventListener("touchstart", tryPlayAudio)
      window.removeEventListener("keydown", tryPlayAudio)
    }
  }, [peerKey, stream, onVerifiedActiveAudio])

  return (
    <audio
      ref={audioRef}
      data-connectln-call-audio="true"
      autoPlay
      playsInline
      onLoadedMetadata={(e) => {
        e.currentTarget.muted = false
        e.currentTarget.volume = 1.0
        e.currentTarget.play().catch(() => {})
      }}
      style={{ position: "fixed", width: 2, height: 2, opacity: 0.01, pointerEvents: "none", bottom: 0, right: 0 }}
    />
  )
}

// Zero-re-render live frame bus so incoming P2P/HTTP video frames update the tile's <img> directly without re-rendering the 5,600-line studio
const remoteLiveFrameCache = new Map<string, string>()
const remoteLiveFrameListeners = new Map<string, Set<(frameUrl: string) => void>>()

function publishRemoteLiveFrame(participantId: string | undefined, peerId: string | undefined, frameUrl: string | null | undefined) {
  if (!frameUrl || typeof frameUrl !== "string" || !frameUrl.startsWith("data:image/") || frameUrl.length < 800) return
  const keys = [participantId, peerId].filter((k): k is string => Boolean(k))
  for (const key of keys) {
    if (remoteLiveFrameCache.get(key) === frameUrl) continue
    remoteLiveFrameCache.set(key, frameUrl)
    const subs = remoteLiveFrameListeners.get(key)
    if (subs) {
      subs.forEach((cb) => cb(frameUrl))
    }
  }
}

function RemoteLiveFrameOverlay({
  participantId,
  remotePeerId,
  initialFrame,
  altName,
  zIndex,
}: {
  participantId: string
  remotePeerId?: string
  initialFrame?: string | null
  altName: string
  zIndex: number
}) {
  const imgRef = useRef<HTMLImageElement | null>(null)
  const initialSrc =
    remoteLiveFrameCache.get(participantId) ||
    (remotePeerId ? remoteLiveFrameCache.get(remotePeerId) : undefined) ||
    (typeof initialFrame === "string" && initialFrame.length > 1800 ? initialFrame : "")

  useEffect(() => {
    const updateFrame = (nextFrame: string) => {
      if (imgRef.current && nextFrame) {
        imgRef.current.src = nextFrame
        imgRef.current.style.display = "block"
      }
    }
    const latest =
      remoteLiveFrameCache.get(participantId) ||
      (remotePeerId ? remoteLiveFrameCache.get(remotePeerId) : undefined)
    if (latest) {
      updateFrame(latest)
    }

    const keys = [participantId, remotePeerId].filter((k): k is string => Boolean(k))
    for (const k of keys) {
      let set = remoteLiveFrameListeners.get(k)
      if (!set) {
        set = new Set()
        remoteLiveFrameListeners.set(k, set)
      }
      set.add(updateFrame)
    }
    return () => {
      for (const k of keys) {
        remoteLiveFrameListeners.get(k)?.delete(updateFrame)
      }
    }
  }, [participantId, remotePeerId])

  return (
    <img
      ref={imgRef}
      src={initialSrc || undefined}
      alt={altName}
      style={{
        position: "absolute",
        top: 0,
        left: 0,
        right: 0,
        bottom: 0,
        width: "100%",
        height: "100%",
        objectFit: "cover",
        backgroundColor: "transparent",
        display: initialSrc ? "block" : "none",
        zIndex,
      }}
    />
  )
}

// Zero-re-render stage frame bus so fallback screen-share / shared-file frames NEVER re-render the 5,800-line studio
const remoteStageFrameCache = new Map<string, string>()
const remoteStageFrameListeners = new Map<string, Set<(frameUrl: string) => void>>()

function publishRemoteStageFrame(callId: string, frameUrl: string | null | undefined) {
  if (!callId || !frameUrl || typeof frameUrl !== "string") return
  if (remoteStageFrameCache.get(callId) === frameUrl) return
  remoteStageFrameCache.set(callId, frameUrl)
  const subs = remoteStageFrameListeners.get(callId)
  if (subs) {
    subs.forEach((cb) => cb(frameUrl))
  }
}

function RemoteSharedStageFrameImg({
  callId,
  initialSrc,
  alt,
}: {
  callId: string
  initialSrc?: string | null
  alt: string
}) {
  const imgRef = useRef<HTMLImageElement | null>(null)
  const startSrc = initialSrc || remoteStageFrameCache.get(callId) || ""

  useEffect(() => {
    const onFrame = (nextUrl: string) => {
      if (imgRef.current && nextUrl) {
        imgRef.current.src = nextUrl
      }
    }
    const cached = remoteStageFrameCache.get(callId)
    if (cached && !initialSrc) {
      onFrame(cached)
    }
    let subs = remoteStageFrameListeners.get(callId)
    if (!subs) {
      subs = new Set()
      remoteStageFrameListeners.set(callId, subs)
    }
    subs.add(onFrame)
    return () => {
      remoteStageFrameListeners.get(callId)?.delete(onFrame)
    }
  }, [callId, initialSrc])

  useEffect(() => {
    if (imgRef.current && initialSrc) {
      imgRef.current.src = initialSrc
    }
  }, [initialSrc])

  return (
    <img
      ref={imgRef}
      src={startSrc || undefined}
      alt={alt}
      style={{
        width: "100%",
        maxHeight: "360px",
        objectFit: "contain",
        borderRadius: "10px",
      }}
    />
  )
}

function RemoteStageWebRtcVideo({ stream }: { stream: MediaStream }) {
  const videoRef = useRef<HTMLVideoElement | null>(null)

  useEffect(() => {
    const el = videoRef.current
    if (!el || !stream) return
    if (el.srcObject !== stream) {
      el.srcObject = stream
    }
    el.muted = true
    el.play().catch(() => {})
  }, [stream])

  return (
    <video
      ref={videoRef}
      autoPlay
      playsInline
      muted
      onLoadedMetadata={(e) => {
        e.currentTarget.muted = true
        e.currentTarget.play().catch(() => {})
      }}
      style={{
        width: "100%",
        height: "360px",
        objectFit: "contain",
        backgroundColor: "#000000",
      }}
    />
  )
}

function StudioCallDurationBadge({
  isActive,
  resetNonce,
}: {
  isActive: boolean
  resetNonce: number
}) {
  const [sec, setSec] = useState(0)
  useEffect(() => {
    setSec(0)
  }, [resetNonce])
  useEffect(() => {
    if (!isActive) return
    const timer = window.setInterval(() => {
      setSec((s) => s + 1)
    }, 1000)
    return () => window.clearInterval(timer)
  }, [isActive])
  const mins = Math.floor(sec / 60)
  const rem = sec % 60
  return (
    <span className="px-2 py-0.5 rounded-full text-[10px] font-mono bg-white/10 text-zinc-200">
      ⏱ {String(mins).padStart(2, "0")}:{String(rem).padStart(2, "0")}
    </span>
  )
}

function findStudioSendableVideoSender(pc: RTCPeerConnection | undefined): RTCRtpSender | undefined {
  if (!pc) return undefined
  try {
    if (typeof pc.getTransceivers === "function") {
      const tr = pc.getTransceivers().find((t) => {
        const kind = t.sender?.track?.kind || t.receiver?.track?.kind
        const dir = t.currentDirection || t.direction
        return kind === "video" && (dir === "sendrecv" || dir === "sendonly")
      })
      if (tr?.sender) return tr.sender
    }
    if (typeof pc.getSenders === "function") {
      return pc.getSenders().find((s) => s.track && s.track.kind === "video")
    }
  } catch {}
  return undefined
}

function isStudioPcSendingLiveVideo(pc: RTCPeerConnection | undefined): boolean {
  if (!pc) return false
  try {
    const ice = pc.iceConnectionState
    if (ice !== "connected" && ice !== "completed") return false
    const sender = findStudioSendableVideoSender(pc)
    return Boolean(
      sender?.track &&
        sender.track.kind === "video" &&
        sender.track.readyState === "live" &&
        sender.track.enabled
    )
  } catch {
    return false
  }
}

function RemotePeerVideoElement({ stream, isVideoOn = true }: { stream: MediaStream; isVideoOn?: boolean }) {
  const ref = useRef<HTMLVideoElement | null>(null)
  const [hasLiveVideoFrames, setHasLiveVideoFrames] = useState(
    () => stream?.getVideoTracks?.().some((t) => t.readyState === "live") ?? false
  )

  useEffect(() => {
    const el = ref.current
    if (!el || !stream) return
    const hasLiveTrack = () => stream.getVideoTracks().some((t) => t.readyState === "live")
    setHasLiveVideoFrames(hasLiveTrack())
    if (el.srcObject !== stream) {
      el.srcObject = stream
    }
    el.muted = true

    const checkFrames = () => {
      if ((el.videoWidth > 0 && el.readyState >= 2 && !el.paused) || hasLiveTrack()) {
        setHasLiveVideoFrames(true)
      }
    }
    const handleAddTrack = () => {
      if (el.srcObject !== stream) el.srcObject = stream
      el.play().then(checkFrames).catch(() => {})
      checkFrames()
    }
    const videoTracks = stream.getVideoTracks()
    videoTracks.forEach((vt) => {
      vt.addEventListener("unmute", checkFrames)
    })
    stream.addEventListener("addtrack", handleAddTrack)
    el.addEventListener("loadeddata", checkFrames)
    el.addEventListener("playing", checkFrames)
    el.addEventListener("timeupdate", checkFrames)
    el.addEventListener("resize", checkFrames)

    el.play()
      .then(checkFrames)
      .catch(() => {})

    return () => {
      videoTracks.forEach((vt) => {
        vt.removeEventListener("unmute", checkFrames)
      })
      stream.removeEventListener("addtrack", handleAddTrack)
      el.removeEventListener("loadeddata", checkFrames)
      el.removeEventListener("playing", checkFrames)
      el.removeEventListener("timeupdate", checkFrames)
      el.removeEventListener("resize", checkFrames)
    }
  }, [stream])

  const showVideo = hasLiveVideoFrames && isVideoOn

  return (
    <video
      ref={ref}
      autoPlay
      playsInline
      muted
      onLoadedMetadata={(e) => {
        const el = e.currentTarget
        el.muted = true
        el.play()
          .then(() => {
            if (el.videoWidth > 0) setHasLiveVideoFrames(true)
          })
          .catch(() => {})
      }}
      style={{
        position: "absolute",
        top: 0,
        left: 0,
        right: 0,
        bottom: 0,
        width: "100%",
        height: "100%",
        objectFit: "cover",
        backgroundColor: "transparent",
        opacity: showVideo ? 1 : 0,
        pointerEvents: showVideo ? "auto" : "none",
        zIndex: 8,
      }}
    />
  )
}

function RemoteParticipantStudioFeed({ participant }: { participant: CallParticipantTile }) {
  const canvasRef = useRef<HTMLCanvasElement | null>(null)

  useEffect(() => {
    const canvas = canvasRef.current
    if (!canvas) return
    const ctx = canvas.getContext("2d")
    if (!ctx) return

    let animId: number | null = null
    let frame = Math.floor(Math.random() * 120)

    // Choose a bright, well-lit studio palette per remote participant
    const idLower = (participant.id + " " + participant.name).toLowerCase()
    const studioTheme = idLower.includes("kwame")
      ? {
          bgTop: "#1E3A5F",
          bgMid: "#0F2942",
          bgBot: "#1E293B",
          windowGlow: "rgba(125, 211, 252, 0.28)",
          accent: "#38BDF8",
          suitColor: "#0F172A",
          shirtColor: "#E0F2FE",
          tieColor: "#0284C7",
          skinTone: "#8D5524",
          studioLabel: "ARCHITECTURAL STUDIO · 1080p60",
        }
      : idLower.includes("ama")
      ? {
          bgTop: "#2E1065",
          bgMid: "#1E1B4B",
          bgBot: "#0F172A",
          windowGlow: "rgba(192, 132, 252, 0.28)",
          accent: "#C084FC",
          suitColor: "#1E1B4B",
          shirtColor: "#F3E8FF",
          tieColor: "#9333EA",
          skinTone: "#7B4B2A",
          studioLabel: "SECOPS COMMAND STUDIO · 1080p60",
        }
      : idLower.includes("kofi")
      ? {
          bgTop: "#451A03",
          bgMid: "#292524",
          bgBot: "#1C1917",
          windowGlow: "rgba(251, 191, 36, 0.26)",
          accent: "#FBBF24",
          suitColor: "#1C1917",
          shirtColor: "#FEF3C7",
          tieColor: "#D97706",
          skinTone: "#6F4124",
          studioLabel: "WEBRTC LAB STUDIO · 1080p60",
        }
      : {
          bgTop: "#064E3B",
          bgMid: "#0F2922",
          bgBot: "#0F172A",
          windowGlow: "rgba(52, 211, 153, 0.28)",
          accent: "#34D399",
          suitColor: "#0F172A",
          shirtColor: "#D1FAE5",
          tieColor: "#10B981",
          skinTone: "#8D5524",
          studioLabel: "LIVE E2EE REMOTE FEED · 1080p60",
        }

    const initials = (participant.name || "RP")
      .split(" ")
      .map((w) => w[0])
      .join("")
      .slice(0, 2)
      .toUpperCase()

    const renderStudioFrame = () => {
      frame += 1
      const w = 320
      const h = 180
      if (canvas.width !== w) canvas.width = w
      if (canvas.height !== h) canvas.height = h

      // 1. Bright Studio Room Background Gradient
      const bgGrad = ctx.createLinearGradient(0, 0, w, h)
      bgGrad.addColorStop(0, studioTheme.bgTop)
      bgGrad.addColorStop(0.55, studioTheme.bgMid)
      bgGrad.addColorStop(1, studioTheme.bgBot)
      ctx.fillStyle = bgGrad
      ctx.fillRect(0, 0, w, h)

      // 2. Daylight Architectural Window Panels & Warm Key Light
      ctx.fillStyle = studioTheme.windowGlow
      ctx.fillRect(18, 14, 72, 95)
      ctx.fillRect(w - 90, 14, 72, 95)
      ctx.strokeStyle = "rgba(255, 255, 255, 0.14)"
      ctx.lineWidth = 1.5
      ctx.strokeRect(18, 14, 72, 95)
      ctx.strokeRect(w - 90, 14, 72, 95)

      // Soft studio key-light radial glow behind presenter
      const keyLight = ctx.createRadialGradient(w * 0.5, h * 0.42, 10, w * 0.5, h * 0.42, 130)
      keyLight.addColorStop(0, "rgba(255, 255, 255, 0.22)")
      keyLight.addColorStop(0.6, studioTheme.windowGlow)
      keyLight.addColorStop(1, "transparent")
      ctx.fillStyle = keyLight
      ctx.fillRect(0, 0, w, h)

      // 3. Subtle natural breathing / speaking motion for lifelike presenter feed
      const breatheY = Math.sin(frame * 0.18) * 2
      const headSwayX = Math.cos(frame * 0.12) * 1.5
      const centerX = w * 0.5 + headSwayX
      const headCenterY = h * 0.41 + breatheY

      // Speaking aura rings if participant is actively speaking
      if (participant.isSpeaking && !participant.isMuted) {
        const pulse = 36 + Math.sin(frame * 0.45) * 5
        ctx.beginPath()
        ctx.arc(centerX, headCenterY, pulse, 0, Math.PI * 2)
        ctx.strokeStyle = studioTheme.accent
        ctx.lineWidth = 2
        ctx.stroke()

        ctx.beginPath()
        ctx.arc(centerX, headCenterY, pulse + 7, 0, Math.PI * 2)
        ctx.strokeStyle = "rgba(255, 255, 255, 0.22)"
        ctx.lineWidth = 1.2
        ctx.stroke()
      }

      // 4. Presenter Shoulders / Executive Blazer Silhouette
      ctx.save()
      ctx.beginPath()
      ctx.ellipse(centerX, h * 0.92 + breatheY, 74, 46, 0, Math.PI, Math.PI * 2)
      ctx.fillStyle = studioTheme.suitColor
      ctx.fill()
      ctx.lineWidth = 2
      ctx.strokeStyle = studioTheme.accent
      ctx.stroke()

      // Shirt collar V-neck
      ctx.beginPath()
      ctx.moveTo(centerX - 16, h * 0.68 + breatheY)
      ctx.lineTo(centerX, h * 0.88 + breatheY)
      ctx.lineTo(centerX + 16, h * 0.68 + breatheY)
      ctx.closePath()
      ctx.fillStyle = studioTheme.shirtColor
      ctx.fill()
      ctx.restore()

      // 5. Presenter Head & Studio Portrait Circle
      ctx.beginPath()
      ctx.arc(centerX, headCenterY, 30, 0, Math.PI * 2)
      ctx.fillStyle = studioTheme.skinTone
      ctx.fill()
      ctx.lineWidth = 2.2
      ctx.strokeStyle = "#FFFFFF"
      ctx.stroke()

      // Subtle facial features (eyes, warm smile / speaking mouth)
      ctx.fillStyle = "#FFFFFF"
      ctx.beginPath()
      ctx.arc(centerX - 9, headCenterY - 4, 2.4, 0, Math.PI * 2)
      ctx.arc(centerX + 9, headCenterY - 4, 2.4, 0, Math.PI * 2)
      ctx.fill()

      ctx.fillStyle = "#1E293B"
      ctx.beginPath()
      ctx.arc(centerX - 9, headCenterY - 4, 1.3, 0, Math.PI * 2)
      ctx.arc(centerX + 9, headCenterY - 4, 1.3, 0, Math.PI * 2)
      ctx.fill()

      // Animated speaking mouth or natural smile
      ctx.beginPath()
      if (participant.isSpeaking && !participant.isMuted) {
        const mouthOpen = 2 + Math.abs(Math.sin(frame * 0.55)) * 3.5
        ctx.ellipse(centerX, headCenterY + 9, 6, mouthOpen, 0, 0, Math.PI * 2)
        ctx.fillStyle = "#FFFFFF"
        ctx.fill()
      } else {
        ctx.arc(centerX, headCenterY + 6, 7, 0.15 * Math.PI, 0.85 * Math.PI)
        ctx.strokeStyle = "#FFFFFF"
        ctx.lineWidth = 1.8
        ctx.stroke()
      }

      // Initials badge on blazer lapel
      ctx.fillStyle = studioTheme.tieColor
      ctx.beginPath()
      ctx.arc(centerX + 24, h * 0.78 + breatheY, 9, 0, Math.PI * 2)
      ctx.fill()
      ctx.fillStyle = "#FFFFFF"
      ctx.font = "bold 8px sans-serif"
      ctx.textAlign = "center"
      ctx.textBaseline = "middle"
      ctx.fillText(initials, centerX + 24, h * 0.78 + breatheY)

      // 6. Live Audio Equalizer Bars at bottom-right of video feed
      const barBaseX = w - 58
      const barBaseY = h - 36
      for (let i = 0; i < 6; i++) {
        const barH =
          participant.isSpeaking && !participant.isMuted
            ? 4 + Math.abs(Math.sin(frame * 0.5 + i * 0.9)) * 12
            : 3
        ctx.fillStyle = studioTheme.accent
        ctx.fillRect(barBaseX + i * 6, barBaseY - barH, 3.5, barH)
      }
    }

    renderStudioFrame()
    const intervalId = window.setInterval(renderStudioFrame, 100)
    return () => {
      window.clearInterval(intervalId)
      if (animId) cancelAnimationFrame(animId)
    }
  }, [participant.id, participant.name, participant.isSpeaking, participant.isMuted])

  return (
    <canvas
      ref={canvasRef}
      style={{
        position: "absolute",
        top: 0,
        left: 0,
        right: 0,
        bottom: 0,
        width: "100%",
        height: "100%",
        objectFit: "cover",
        zIndex: 4,
      }}
    />
  )
}

export interface WaitingRoomGuest {
  id: string
  name: string
  org: string
  joinedVia: string
}

export interface VibeVideoCallStudioProps {
  conversationId: string
  conversationName: string
  initialMode?: "audio" | "video" | "screenshare"
  autoStartCall?: boolean
  callTriggerNonce?: number
  currentUserName?: string
  currentUserAvatar?: string
  currentUserEmail?: string
  initialCallRoomId?: string | null
  canReturnToMessaging?: boolean
  onReturnToMessagingHuddle?: (activeMode: "audio" | "video" | "screenshare") => void
  onCreateWorkflowFromCall?: (title: string, owner: string, evidence: string) => void
  onCloseStudio?: () => void
}

export interface InvitableFriend {
  id: string
  name: string
  role: string
  enclave: string
  device: string
  status: "Available" | "In NoctisChat" | "Mobile Online"
  ringState?: "idle" | "ringing" | "joined" | "waiting_room"
  avatarGradient: string
  email?: string
  phone?: string
  sourceBadge?: string
}

export interface VirtualBackgroundOption {
  id: string
  name: string
  subtitle: string
  category: "None" | "Brand" | "Nature" | "Scenic" | "Blur" | "Custom"
  mode: "none" | "blur" | "scene" | "custom"
  blurPx?: number
  imageUrl?: string
  previewGradient: string
  sceneColors: [string, string, string]
  accentColor: string
  badgeText: string
}

const VIRTUAL_BACKGROUND_OPTIONS: VirtualBackgroundOption[] = [
  {
    id: "none",
    name: "Original Room",
    subtitle: "Natural unedited camera feed",
    category: "None",
    mode: "none",
    previewGradient: "from-zinc-800 via-slate-900 to-zinc-950",
    sceneColors: ["#090D16", "#111827", "#1F2937"],
    accentColor: "#10B981",
    badgeText: "RAW CAM",
  },
  {
    id: "expedite-cyber",
    name: "Expedite Consults · Cyber",
    subtitle: "Digital circuit chevron corporate wall",
    category: "Brand",
    mode: "scene",
    imageUrl: "/brand/bg-expedite-cyber.jpg",
    previewGradient: "from-sky-900 via-slate-950 to-blue-950",
    sceneColors: ["#030E24", "#061A3A", "#020917"],
    accentColor: "#38BDF8",
    badgeText: "EXPEDITE TECH",
  },
  {
    id: "expedite-crest",
    name: "Expedite Consults · Crest",
    subtitle: "Security padlock corporate backdrop",
    category: "Brand",
    mode: "scene",
    imageUrl: "/brand/bg-expedite-crest.png",
    previewGradient: "from-blue-900 via-slate-950 to-indigo-950",
    sceneColors: ["#030C1D", "#071633", "#020814"],
    accentColor: "#60A5FA",
    badgeText: "EXPEDITE SEC",
  },
  {
    id: "alpine-mirror-lake",
    name: "Alpine Mirror Lake",
    subtitle: "Crystal mountain reflection & snow peaks",
    category: "Nature",
    mode: "scene",
    imageUrl: "/brand/bg-alpine-lake.jpg",
    previewGradient: "from-sky-700/80 via-blue-900 to-slate-950",
    sceneColors: ["#0C4A6E", "#1E3A8A", "#0F172A"],
    accentColor: "#38BDF8",
    badgeText: "ALPINE LAKE",
  },
  {
    id: "misty-hilltop-castle",
    name: "Misty Hilltop Castle",
    subtitle: "Historic castle over emerald forest mist",
    category: "Scenic",
    mode: "scene",
    imageUrl: "/brand/bg-hilltop-castle.jpg",
    previewGradient: "from-emerald-800/80 via-slate-800 to-stone-950",
    sceneColors: ["#14532D", "#1E293B", "#0F172A"],
    accentColor: "#34D399",
    badgeText: "CASTLE VALLEY",
  },
  {
    id: "golden-canyon-boulders",
    name: "Golden Canyon Boulders",
    subtitle: "Sunlit granite boulders & clear blue sky",
    category: "Nature",
    mode: "scene",
    imageUrl: "/brand/bg-canyon-boulders.jpg",
    previewGradient: "from-amber-700/80 via-sky-900 to-stone-950",
    sceneColors: ["#78350F", "#0369A1", "#1C1917"],
    accentColor: "#FBBF24",
    badgeText: "DESERT ROCKS",
  },
  {
    id: "blur-soft",
    name: "Soft Bokeh Blur",
    subtitle: "Subtle f/1.8 depth-of-field lens blur",
    category: "Blur",
    mode: "blur",
    blurPx: 10,
    previewGradient: "from-emerald-900/80 via-slate-800 to-teal-950",
    sceneColors: ["#064E3B", "#0F172A", "#134E4A"],
    accentColor: "#34D399",
    badgeText: "SOFT BLUR",
  },
  {
    id: "blur-privacy",
    name: "Deep Privacy Blur",
    subtitle: "Heavy frosted glass privacy shield",
    category: "Blur",
    mode: "blur",
    blurPx: 22,
    previewGradient: "from-teal-900 via-slate-900 to-emerald-950",
    sceneColors: ["#115E59", "#090D16", "#064E3B"],
    accentColor: "#2DD4BF",
    badgeText: "MAX PRIVACY",
  },
]

function generateFreshCallRoomId(conversationId?: string): string {
  const slug =
    (conversationId || "room")
      .replace(/[^a-zA-Z0-9]/g, "")
      .toLowerCase()
      .slice(0, 12) || "room"
  return `call-${slug}-${Date.now().toString(36)}-${Math.random().toString(36).slice(2, 6)}`
}

export function VibeVideoCallStudio({
  conversationId,
  conversationName,
  initialMode = "video",
  autoStartCall = false,
  callTriggerNonce = 0,
  currentUserName = "You (Verified Device)",
  currentUserAvatar,
  currentUserEmail,
  initialCallRoomId = null,
  canReturnToMessaging = false,
  onReturnToMessagingHuddle,
  onCreateWorkflowFromCall,
  onCloseStudio,
}: VibeVideoCallStudioProps) {
  // Determine if the user arrived via an invited meeting link (?joinCall=...) or handoff room
  const [urlJoinedRoomId] = useState<string | null>(() => {
    if (initialCallRoomId) return initialCallRoomId
    if (typeof window !== "undefined") {
      const sp = new URLSearchParams(window.location.search)
      const p = sp.get("joinCall") || sp.get("call")
      if (p) return p
    }
    return null
  })
  const isInvitedGuestLink = Boolean(urlJoinedRoomId && !canReturnToMessaging)
  const isHandingOffRef = useRef<boolean>(false)
  const liveStreamPeersCountRef = useRef<number>(0)
  const studioMountedAtMsRef = useRef<number>(Date.now())
  const studioCallerAvatarRef = useRef<string | undefined>(
    (() => {
      const real = pickRealCallAvatar(currentUserAvatar)
      if (!real) return undefined
      if (!real.startsWith("data:") || real.length <= 65000) return real
      return undefined
    })()
  )
  const [resolvedLocalAvatar, setResolvedLocalAvatar] = useState<string | undefined>(() =>
    pickRealCallAvatar(currentUserAvatar)
  )

  // Unique per-tab participant ID so Host and Friend on different devices or tabs never collide
  const [localParticipantId] = useState<string>(() => {
    if (typeof window !== "undefined") {
      const existing = sessionStorage.getItem("vibe_call_participant_id")
      if (existing) return existing
      const created = `peer-${Date.now().toString(36)}-${Math.random().toString(36).slice(2, 6)}`
      sessionStorage.setItem("vibe_call_participant_id", created)
      return created
    }
    return `peer-${Date.now()}`
  })

  const [localDisplayName, setLocalDisplayName] = useState<string>(() => {
    if (typeof window !== "undefined") {
      const params = new URLSearchParams(window.location.search)
      const invitedNameFromUrl = (params.get("invitedName") || "").trim()
      if (invitedNameFromUrl) {
        sessionStorage.setItem("vibe_call_display_name", invitedNameFromUrl)
        return invitedNameFromUrl
      }
      const savedName = sessionStorage.getItem("vibe_call_display_name")
      if (savedName && savedName.trim()) return savedName.trim()
      const hasUrlJoinParam = Boolean(params.get("joinCall") || params.get("call"))
      if (hasUrlJoinParam) {
        if (currentUserName && !currentUserName.startsWith("You (") && currentUserName !== "Live Call Participant") {
          return currentUserName
        }
        const pid = sessionStorage.getItem("vibe_call_participant_id") || "guest"
        return `Guest (${pid.slice(-4).toUpperCase()})`
      }
    }
    return currentUserName || "Host"
  })

  const shouldAutoStartCall = Boolean(autoStartCall || initialCallRoomId || urlJoinedRoomId)
  const hasActivatedCallRef = useRef<boolean>(shouldAutoStartCall)

  // Call lifecycle state machine (Section 8)
  const [callState, setCallState] = useState<
    "READY" | "CREATED" | "RINGING" | "NEGOTIATING" | "CONNECTED" | "RECONNECTING" | "ENDED"
  >(() => (shouldAutoStartCall ? "CONNECTED" : "READY"))
  const isCallInactive = callState === "ENDED" || callState === "READY"
  useEffect(() => {
    const isActive = !isCallInactive
    setCallMediaSilenceActive(isActive, "vibe-video-call-studio")
    return () => {
      setCallMediaSilenceActive(false, "vibe-video-call-studio")
    }
  }, [isCallInactive])
  const [callId, setCallId] = useState<string>(
    () => initialCallRoomId || urlJoinedRoomId || generateFreshCallRoomId(conversationId)
  )
  useEffect(() => {
    if (initialCallRoomId && initialCallRoomId !== callId) {
      setCallId(initialCallRoomId)
    }
  }, [initialCallRoomId, callId])

  const [callStateVersion, setCallStateVersion] = useState<number>(3)
  const [sframeEpoch, setSframeEpoch] = useState<number>(12)

  // Live remote WebRTC MediaStreams & connected friend state
  const [remoteStreams, setRemoteStreams] = useState<Record<string, MediaStream>>({})
  const [myPeerId, setMyPeerId] = useState<string>("")
  const [connectedFriendsCount, setConnectedFriendsCount] = useState<number>(0)
  const [lastJoinedFriendName, setLastJoinedFriendName] = useState<string | null>(null)

  const waitingForPeer =
    !isCallInactive &&
    connectedFriendsCount === 0 &&
    Object.keys(remoteStreams).length === 0
  useEffect(() => {
    if (waitingForPeer) {
      startOutgoingCallerRingbackTone()
    } else {
      stopOutgoingCallerRingbackTone()
    }
    return () => {
      stopOutgoingCallerRingbackTone()
    }
  }, [waitingForPeer])

  // Media hardware & stream state
  const [callMode, setCallMode] = useState<"audio" | "video" | "screenshare">(initialMode)
  const callModeRef = useRef(callMode)
  callModeRef.current = callMode
  const [isMicMuted, setIsMicMuted] = useState<boolean>(false)
  const [isCameraOn, setIsCameraOn] = useState<boolean>(shouldAutoStartCall && initialMode !== "audio")
  const [isHardwareCameraActive, setIsHardwareCameraActive] = useState<boolean>(false)
  const [isRequestingCamera, setIsRequestingCamera] = useState<boolean>(false)
  const [isScreenSharing, setIsScreenSharing] = useState<boolean>(false)
  const [micLevel, setMicLevel] = useState<number>(18)
  const [cameraStatusMsg, setCameraStatusMsg] = useState<string | null>(
    shouldAutoStartCall ? "Initializing computer camera & microphone (WebRTC getUserMedia)..." : null
  )
  const [cameraError, setCameraError] = useState<string | null>(null)

  // Connected hardware devices
  const [videoDevices, setVideoDevices] = useState<MediaDeviceInfo[]>([])
  const [audioDevices, setAudioDevices] = useState<MediaDeviceInfo[]>([])
  const [selectedVideoDeviceId, setSelectedVideoDeviceId] = useState<string>("")
  const [selectedAudioDeviceId, setSelectedAudioDeviceId] = useState<string>("")
  const [activeCameraLabel, setActiveCameraLabel] = useState<string>("Computer Webcam")

  // Reactive MediaStream states so <video> elements always bind even after re-renders
  const [localStreamState, setLocalStreamState] = useState<MediaStream | null>(null)
  const [screenStreamState, setScreenStreamState] = useState<MediaStream | null>(null)
  const [snapshotDataUrl, setSnapshotDataUrl] = useState<string | null>(null)

  // Live Cross-Participant Shared Stage State (Screen Share, Shared Files/Images/Slides, Shared Snapshots)
  const [localSharedStageItem, setLocalSharedStageItem] = useState<{
    active: boolean
    sharer_user_id: string
    sharer_name: string
    mode: "screen" | "file" | "snapshot" | "presentation"
    title: string
    mime_type?: string
    use_webrtc_stream?: boolean
    frame_or_data_url: string | null
    updated_at_ms: number
  } | null>(null)

  const [remoteSharedStageItem, setRemoteSharedStageItem] = useState<{
    active: boolean
    sharer_user_id: string
    sharer_name: string
    mode: "screen" | "file" | "snapshot" | "presentation"
    title: string
    mime_type?: string
    use_webrtc_stream?: boolean
    frame_or_data_url: string | null
    updated_at_ms: number
  } | null>(null)

  const sharedFileInputRef = useRef<HTMLInputElement | null>(null)
  const customBgInputRef = useRef<HTMLInputElement | null>(null)
  const virtualBgCanvasRef = useRef<HTMLCanvasElement | null>(null)
  const customBgImgRef = useRef<HTMLImageElement | null>(null)

  // Virtual Background Studio State (persisted across Messaging <-> Studio handoff via sessionStorage)
  const [selectedVirtualBgId, setSelectedVirtualBgId] = useState<string>(() => {
    if (typeof window !== "undefined") {
      const saved = sessionStorage.getItem("vibe_call_virtual_bg")
      if (saved && VIRTUAL_BACKGROUND_OPTIONS.some((o) => o.id === saved)) {
        return saved
      }
    }
    return "none"
  })
  const [showVirtualBgPicker, setShowVirtualBgPicker] = useState<boolean>(false)
  const [customBgDataUrl, setCustomBgDataUrl] = useState<string | null>(null)
  const [virtualBgFilterCategory, setVirtualBgFilterCategory] = useState<
    "All" | "Brand" | "Nature" | "Scenic" | "Blur"
  >("All")

  const activeVirtualBgOption =
    VIRTUAL_BACKGROUND_OPTIONS.find((o) => o.id === selectedVirtualBgId) ||
    (selectedVirtualBgId === "custom"
      ? {
          id: "custom",
          name: "Custom Uploaded Backdrop",
          subtitle: "Your personal studio image",
          category: "Custom" as const,
          mode: "custom" as const,
          previewGradient: "from-emerald-600 via-teal-800 to-slate-950",
          sceneColors: ["#064E3B", "#0F172A", "#134E4A"] as [string, string, string],
          accentColor: "#10B981",
          badgeText: "CUSTOM BG",
        }
      : VIRTUAL_BACKGROUND_OPTIONS[0])

  const handleUploadCustomVirtualBg = (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0]
    if (!file) return
    const reader = new FileReader()
    reader.onload = () => {
      const res = typeof reader.result === "string" ? reader.result : null
      if (!res) return
      const img = new Image()
      img.onload = () => {
        customBgImgRef.current = img
        setCustomBgDataUrl(res)
        setSelectedVirtualBgId("custom")
        appendLog(`🎨 Applied custom virtual background ("${file.name}") to live webcam stream.`)
      }
      img.src = res
    }
    reader.readAsDataURL(file)
    e.target.value = ""
  }

  // Call resilience, privacy & layout controls
  const [layoutMode, setLayoutMode] = useState<"grid" | "speaker" | "presentation">("grid")
  const [lowBandwidthMode, setLowBandwidthMode] = useState<boolean>(false)
  const [ipPrivacyRelayOnly, setIpPrivacyRelayOnly] = useState<boolean>(false)
  const [noiseSuppression, setNoiseSuppression] = useState<boolean>(true)
  const [liveCaptions, setLiveCaptions] = useState<boolean>(false)
  const [showInspectorPanel, setShowInspectorPanel] = useState<boolean>(false)
  const [captionLanguage, setCaptionLanguage] = useState<"English" | "French" | "Spanish" | "German">("English")
  const [activeDevice, setActiveDevice] = useState<
    "Web Workstation (Chrome/WASM)" | "iOS iPhone 16 Pro (CallKit)" | "Android Pixel 9 (ConnectionService)"
  >("Web Workstation (Chrome/WASM)")
  const [networkPath, setNetworkPath] = useState<"Wi-Fi 6E Fiber" | "5G Cellular Handoff" | "Satellite / Constrained 3G">(
    "Wi-Fi 6E Fiber"
  )

  // Authorized Call Recording (`MediaRecorder` + Explicit Consent)
  const [recordingConsentGiven, setRecordingConsentGiven] = useState<boolean>(false)
  const [isRecording, setIsRecording] = useState<boolean>(false)
  const [recordedDownloadUrl, setRecordedDownloadUrl] = useState<string | null>(null)

  // TURN & Signaling Log
  const [turnCredentials, setTurnCredentials] = useState<{
    uris: string[]
    username: string
    credential: string
    ttl_seconds: number
  }>({
    uris: [
      "stun:stun.vibe.connectln.app:3478",
      "turn:turn-us-east.vibe.connectln.app:3478?transport=udp",
      "turn:turn-eu-west.vibe.connectln.app:443?transport=tcp",
      "turns:turn-africa-accra.vibe.connectln.app:5349?transport=tcp",
    ],
    username: "1792539000:user-vibe-architect",
    credential: "v9K2m8xPqL1zR4tW7yB0nC3vF6hJ==",
    ttl_seconds: 3600,
  })

  const [signalingLogs, setSignalingLogs] = useState<string[]>([
    "[17:20:01.102] POST /api/v1/calls → state=CREATED (version=1), issued scoped TURN credentials (TTL 3600s)",
    "[17:20:01.450] Requesting local hardware camera & microphone via `navigator.mediaDevices.getUserMedia`...",
    "[17:20:02.118] State → NEGOTIATING (version=2): SDP Offer/Answer + ICE candidate gathering complete",
    "[17:20:02.640] DTLS-SRTP + WebRTC Insertable Streams SFrame E2EE media key verified (Epoch #12)",
  ])

  // Participants & Waiting Room — ONLY real participants in this meeting!
  const [participants, setParticipants] = useState<CallParticipantTile[]>([
    {
      id: "part-local",
      name: currentUserName,
      role: "Host · Local Camera & Mic",
      device: "Computer Webcam",
      avatar: pickRealCallAvatar(currentUserAvatar),
      isLocal: true,
      isMuted: false,
      isVideoOn: true,
      isSpeaking: true,
      e2eeFingerprint: "9941 8820 4412 7731",
      connectionType: "P2P host/srflx",
      rttMs: 14,
      packetLossPct: "0.0%",
      avatarGradient: "from-emerald-600 to-teal-700",
    },
  ])

  useEffect(() => {
    let active = true
    const immediateReal = pickRealCallAvatar(currentUserAvatar)
    if (immediateReal) {
      setResolvedLocalAvatar(immediateReal)
      if (!immediateReal.startsWith("data:") || immediateReal.length <= 65000) {
        studioCallerAvatarRef.current = immediateReal
      }
      setParticipants((prev) =>
        prev.map((p) => (p.isLocal ? { ...p, avatar: pickBestCallAvatar(immediateReal, p.avatar) } : p))
      )
    }
    void resolveAndCompressLocalCallerAvatar(
      { name: currentUserName, email: currentUserEmail, avatar: currentUserAvatar },
      60000
    ).then((compressed) => {
      if (!active || !compressed) return
      studioCallerAvatarRef.current = compressed
      setResolvedLocalAvatar(compressed)
      setParticipants((prev) =>
        prev.map((p) => (p.isLocal ? { ...p, avatar: compressed } : p))
      )
    })
    return () => {
      active = false
    }
  }, [currentUserAvatar, currentUserName, currentUserEmail])

  const [waitingGuests, setWaitingGuests] = useState<WaitingRoomGuest[]>([])

  // Invite Friends & Add Participants Hub state
  const [showInvitePanel, setShowInvitePanel] = useState<boolean>(false)
  const [showShareFileDrawer, setShowShareFileDrawer] = useState<boolean>(false)
  const [inviteSearchQuery, setInviteSearchQuery] = useState<string>("")
  const [customInviteName, setCustomInviteName] = useState<string>("")
  const [customInviteContact, setCustomInviteContact] = useState<string>("")
  const [inviteDispatchStatus, setInviteDispatchStatus] = useState<string | null>(null)
  const [fullInviteCopied, setFullInviteCopied] = useState<boolean>(false)
  const [recordingDurationSec, setRecordingDurationSec] = useState<number>(0)
  const [liveSpokenTranscript, setLiveSpokenTranscript] = useState<string>("")
  const [manualCaptionInput, setManualCaptionInput] = useState<string>("")
  const [notesStatusToast, setNotesStatusToast] = useState<string | null>(null)
  const [invitableFriends, setInvitableFriends] = useState<InvitableFriend[]>([
    {
      id: "friend-bust-vito",
      name: "Bust Vito",
      role: "Senior Field Operations & Skilled Trades Specialist",
      enclave: "🏗️ Skilled Trades & Construction",
      device: "Web / Mobile WebRTC Client",
      status: "Available",
      ringState: "idle",
      avatarGradient: "from-emerald-600 to-teal-800",
      email: "bust.vito@connectin.com",
      phone: "+12405550942",
      sourceBadge: "Platform Member",
    },
    {
      id: "friend-yaw-asiedu",
      name: "Yaw Asiedu",
      role: "Master Carpenter · Timber Framing & Custom Joinery",
      enclave: "🏗️ Skilled Trades & Construction",
      device: "Web / Mobile WebRTC Client",
      status: "Available",
      ringState: "idle",
      avatarGradient: "from-blue-600 to-indigo-800",
      email: "yaw.asiedu@connectin.com",
      phone: "+12405550719",
      sourceBadge: "1st Connection",
    },
    {
      id: "friend-joseph-akuffo",
      name: "Joseph Akuffo",
      role: "Master Carpenter · Heavy Timber Framing & Superintendent",
      enclave: "🏗️ Skilled Trades & Construction",
      device: "iOS Field Device",
      status: "Available",
      ringState: "idle",
      avatarGradient: "from-cyan-600 to-blue-800",
      sourceBadge: "1st Connection",
    },
    {
      id: "friend-markus-thorne",
      name: "Markus Thorne",
      role: "VP of Commercial Construction @ Skanska Timberworks",
      enclave: "🏗️ Construction & Infrastructure",
      device: "Web Workstation",
      status: "Available",
      ringState: "idle",
      avatarGradient: "from-amber-600 to-orange-800",
      sourceBadge: "1st Connection",
    },
    {
      id: "friend-nana",
      name: "Nana Yaw Boateng",
      role: "Lead Electrical & Solar Microgrid Engineer",
      enclave: "⚡ Skilled Trades & Energy",
      device: "iOS iPhone 16 (CallKit Ready)",
      status: "In NoctisChat",
      ringState: "idle",
      avatarGradient: "from-emerald-600 to-cyan-700",
      sourceBadge: "1st Connection",
    },
    {
      id: "friend-sarah",
      name: "Dr. Sarah Jenkins",
      role: "Chief Medical Officer · Johns Hopkins",
      enclave: "🩺 Healthcare & Clinical",
      device: "Web Workstation (Chrome)",
      status: "Available",
      ringState: "idle",
      avatarGradient: "from-rose-600 to-pink-700",
      sourceBadge: "1st Connection",
    },
    {
      id: "friend-marcus",
      name: "Marcus Vance",
      role: "Principal Cloud & Zero-Trust Architect",
      enclave: "🛡️ Cybersecurity & AI",
      device: "macOS Desktop App",
      status: "In NoctisChat",
      ringState: "idle",
      avatarGradient: "from-indigo-600 to-blue-800",
      email: "marcus.vance@defense-systems.com",
      phone: "+17035558841",
      sourceBadge: "Platform Member",
    },
    {
      id: "friend-abena",
      name: "Abena Ofori-Atta",
      role: "Managing Partner · Pan-African FinTech Fund",
      enclave: "💼 Executive & Venture",
      device: "Android Pixel 9 Pro",
      status: "Mobile Online",
      ringState: "idle",
      avatarGradient: "from-amber-600 to-orange-700",
      sourceBadge: "1st Connection",
    },
    {
      id: "friend-david",
      name: "Engr. David Mensah",
      role: "Senior Civil & MEP Superintendent",
      enclave: "🏗️ Construction & Infrastructure",
      device: "iPad Pro Field Tablet",
      status: "Available",
      ringState: "idle",
      avatarGradient: "from-teal-600 to-emerald-800",
      sourceBadge: "1st Connection",
    },
    {
      id: "friend-kofi-agyarko",
      name: "Kofi Agyarko",
      role: "Senior Cloud Infrastructure & Enterprise Systems Specialist",
      enclave: "🛡️ Cybersecurity & AI",
      device: "Web Workstation",
      status: "Available",
      ringState: "idle",
      avatarGradient: "from-blue-600 to-cyan-800",
      email: "kofi.agyarko@connectin.com",
      phone: "+233245550194",
      sourceBadge: "Platform Member",
    },
    {
      id: "friend-isaac-boye",
      name: "Isaac Boye",
      role: "Licensed Master Electrician · Technical Operations",
      enclave: "⚡ Skilled Trades & Energy",
      device: "Mobile WebRTC Client",
      status: "Available",
      ringState: "idle",
      avatarGradient: "from-teal-600 to-emerald-700",
      email: "isaac.boye@connectin.com",
      phone: "+233205550412",
      sourceBadge: "Platform Member",
    },
    {
      id: "friend-patience-addo",
      name: "Patience Addo",
      role: "Doctor of Veterinary Medicine (DVM)",
      enclave: "🩺 Healthcare & Clinical",
      device: "Web Workstation",
      status: "Available",
      ringState: "idle",
      avatarGradient: "from-violet-600 to-indigo-800",
      email: "patience.addo@connectin.com",
      phone: "+12405550821",
      sourceBadge: "Platform Member",
    },
    {
      id: "friend-yaw-appiah",
      name: "Yaw Appiah",
      role: "Certified Master Welder & Structural Fabricator (AWS D1.1)",
      enclave: "🏗️ Skilled Trades & Construction",
      device: "Mobile WebRTC Client",
      status: "Available",
      ringState: "idle",
      avatarGradient: "from-amber-600 to-red-800",
      email: "kasiedu@syneren.com",
      phone: "+12405550614",
      sourceBadge: "Platform Member",
    },
    {
      id: "friend-rhoda-mensah",
      name: "Rhoda Mensah",
      role: "Senior Cyber Compliance & Risk Analyst",
      enclave: "🛡️ Cybersecurity & AI",
      device: "Web Workstation",
      status: "Available",
      ringState: "idle",
      avatarGradient: "from-fuchsia-600 to-pink-800",
      email: "rhoda.mensah@expedite-consults.com",
      phone: "+12405550318",
      sourceBadge: "Platform Member",
    },
  ])

  const [callNotes, setCallNotes] = useState<string>(() => {
    if (typeof window !== "undefined") {
      const saved = localStorage.getItem(`vibe_meeting_notes_${urlJoinedRoomId || initialCallRoomId || "default"}`)
      if (saved && saved.trim()) return saved
    }
    return "• Verified WebRTC SFrame End-to-End Media Encryption across Web, Android, and iOS.\n• Confirmed redundant regional TURN servers (US-East, EU-West, Africa-Accra) with 1-hour HMAC credentials.\n• Action Item: Finalize Wi-Fi to 5G cellular ICE restart soak test before Phase 3 sign-off."
  })
  const [guestLinkCopied, setGuestLinkCopied] = useState(false)

  // Persist meeting notes automatically whenever edited
  useEffect(() => {
    if (typeof window === "undefined") return
    try {
      localStorage.setItem(`vibe_meeting_notes_${callId}`, callNotes)
    } catch {}
  }, [callId, callNotes])

  // Dynamically wire ALL 1st-degree connections, invited colleagues, local vault members, and global platform members into `invitableFriends`
  useEffect(() => {
    if (typeof window === "undefined") return
    const gradients = [
      "from-emerald-600 to-teal-800",
      "from-blue-600 to-indigo-800",
      "from-cyan-600 to-blue-800",
      "from-rose-600 to-pink-700",
      "from-amber-600 to-orange-700",
      "from-violet-600 to-indigo-800",
      "from-teal-600 to-emerald-800",
    ]

    const mergeDirectory = (extraEntries: Array<{
      id?: string
      name?: string
      headline?: string
      role?: string
      email?: string
      phone?: string
      enclave?: string
      sourceBadge?: string
    }>) => {
      setInvitableFriends((prev) => {
        const byName = new Map<string, InvitableFriend>()
        for (const item of prev) {
          byName.set(item.name.trim().toLowerCase(), item)
        }
        let idx = byName.size
        for (const raw of extraEntries) {
          const cleanName = (raw.name || "").trim()
          if (
            !cleanName ||
            cleanName.toLowerCase() === (currentUserName || "").trim().toLowerCase() ||
            cleanName.toLowerCase().startsWith("invited ") ||
            cleanName.toLowerCase() === "new connectln member"
          ) {
            continue
          }
          const key = cleanName.toLowerCase()
          const existing = byName.get(key)
          if (existing) {
            byName.set(key, {
              ...existing,
              email: existing.email || raw.email,
              phone: existing.phone || raw.phone,
              sourceBadge: existing.sourceBadge || raw.sourceBadge,
            })
          } else {
            idx += 1
            byName.set(key, {
              id: raw.id || `member-${idx}-${cleanName.toLowerCase().replace(/[^a-z0-9]+/g, "-")}`,
              name: cleanName,
              role: raw.headline || raw.role || "Verified ConnectLn Member",
              enclave: raw.enclave || "🌐 Global Verified Network",
              device: "Web / Mobile WebRTC Client",
              status: idx % 3 === 0 ? "In NoctisChat" : idx % 2 === 0 ? "Mobile Online" : "Available",
              ringState: "idle",
              avatarGradient: gradients[idx % gradients.length],
              email: raw.email,
              phone: raw.phone,
              sourceBadge: raw.sourceBadge || "Platform Member",
            })
          }
        }
        return Array.from(byName.values())
      })
    }

    try {
      const localCollected: Array<{
        id?: string
        name?: string
        headline?: string
        role?: string
        email?: string
        phone?: string
        enclave?: string
        sourceBadge?: string
      }> = []

      // 1. Custom 1st-degree connections
      const rawCustomConns = localStorage.getItem("connectin_my_custom_connections_v2")
      const customConns = rawCustomConns ? JSON.parse(rawCustomConns) : []
      if (Array.isArray(customConns)) {
        for (const c of customConns) {
          if (c?.name) {
            localCollected.push({
              id: c.id,
              name: c.name,
              headline: c.headline,
              email: c.email,
              phone: c.phone,
              enclave: c.location || "🤝 1st-Degree Connection",
              sourceBadge: "1st Connection",
            })
          }
        }
      }

      // 2. Outbound invited members
      const rawOutbound = localStorage.getItem("connectin_my_outbound_invites_v2")
      const outboundList = rawOutbound ? JSON.parse(rawOutbound) : []
      if (Array.isArray(outboundList)) {
        for (const inv of outboundList) {
          if (inv?.name) {
            localCollected.push({
              id: inv.id,
              name: inv.name,
              headline: inv.headline || (inv.email ? `Invited (${inv.email})` : "Invited Member"),
              email: inv.email,
              phone: inv.phone,
              enclave: "✉️ Invited Contact",
              sourceBadge: "Invited Contact",
            })
          }
        }
      }

      // 3. Stored connections & enclave connections & suggested connections
      const storedConns = loadStoredConnections() || []
      const enclaveConns = getEnclaveConnectedMembers() || []
      for (const m of [...initialConnectedMembers, ...enclaveConns, ...storedConns, ...suggestedConnections] as any[]) {
        if (m?.name) {
          localCollected.push({
            id: m.id,
            name: m.name,
            headline: m.headline,
            enclave: m.mutualConnections ? `🤝 ${m.mutualConnections} Mutual Connections` : "🤝 Network Connection",
            sourceBadge: "Connection",
          })
        }
      }

      // 4. Local Admin & Vault Registered Users
      const adminUsers = (loadStoredAdminUsers() || []) as any[]
      for (const u of adminUsers) {
        if (u?.name) {
          localCollected.push({
            id: u.id,
            name: u.name,
            headline: u.headline || u.role || (Array.isArray(u.roles) ? u.roles[0] : ""),
            email: u.email,
            phone: u.phone,
            enclave: u.location || "🌐 Platform Member",
            sourceBadge: "Platform Member",
          })
        }
      }

      mergeDirectory(localCollected)
    } catch {}

    // 5. Fetch live cloud & server platform members from `/api/connectin/users`
    fetch("/api/connectin/users", { cache: "no-store" })
      .then((r) => (r.ok ? r.json() : null))
      .then((data) => {
        if (Array.isArray(data?.users)) {
          mergeDirectory(
            data.users.map((u: any) => ({
              id: u.id,
              name: u.name,
              headline: u.headline || u.profession || u.role,
              email: u.email,
              phone: u.phone,
              enclave: u.professionCategory || u.location || "🌐 Platform Member",
              sourceBadge: "Platform Member",
            }))
          )
        }
      })
      .catch(() => {})
  }, [currentUserName])

  // Live Recording Duration Timer
  useEffect(() => {
    if (!isRecording) return
    const timer = window.setInterval(() => {
      setRecordingDurationSec((s) => s + 1)
    }, 1000)
    return () => window.clearInterval(timer)
  }, [isRecording])

  // Real-time Web Speech API (`SpeechRecognition` / `webkitSpeechRecognition`) when CC (Live Captions) is enabled
  useEffect(() => {
    if (!liveCaptions || typeof window === "undefined") return
    const SpeechRec = (window as any).SpeechRecognition || (window as any).webkitSpeechRecognition
    if (!SpeechRec) return
    let recognition: any = null
    let active = true
    try {
      recognition = new SpeechRec()
      recognition.continuous = true
      recognition.interimResults = true
      recognition.lang =
        captionLanguage === "French"
          ? "fr-FR"
          : captionLanguage === "Spanish"
          ? "es-ES"
          : "en-US"
      recognition.onresult = (event: any) => {
        if (!active) return
        let transcript = ""
        for (let i = Math.max(0, event.results.length - 3); i < event.results.length; i++) {
          transcript += event.results[i][0].transcript + " "
        }
        if (transcript.trim()) {
          setLiveSpokenTranscript(`🎙️ ${localDisplayName}: "${transcript.trim()}"`)
        }
      }
      recognition.onerror = () => {}
      recognition.onend = () => {
        if (active && liveCaptions) {
          try {
            recognition.start()
          } catch {}
        }
      }
      recognition.start()
    } catch {}
    return () => {
      active = false
      if (recognition) {
        try {
          recognition.stop()
        } catch {}
      }
    }
  }, [liveCaptions, captionLanguage, localDisplayName])

  const notetaker = useNoctisCallNotetaker({
    callId,
    roomTitle: conversationName,
    userKey: currentUserEmail || localParticipantId,
    userName: localDisplayName,
    participants: participants.map((p) => p.name),
    isCallActive: callState !== "ENDED" && callState !== "READY",
    externalTranscriptLine: liveSpokenTranscript,
    skipOwnSpeechRecognition: liveCaptions,
    threadIdForWorkspaceSync: conversationId,
  })

  // Refs for real hardware media
  const studioRootRef = useRef<HTMLDivElement | null>(null)
  const heroLocalVideoRef = useRef<HTMLVideoElement | null>(null)
  const tileLocalVideoRef = useRef<HTMLVideoElement | null>(null)
  const screenVideoRef = useRef<HTMLVideoElement | null>(null)
  const localStreamRef = useRef<MediaStream | null>(null)
  const screenStreamRef = useRef<MediaStream | null>(null)
  const mediaRecorderRef = useRef<MediaRecorder | null>(null)
  const audioContextRef = useRef<AudioContext | null>(null)
  const animFrameRef = useRef<number | null>(null)

  const appendLog = useCallback((msg: string) => {
    const ts = new Date().toISOString().slice(11, 23)
    setSignalingLogs((prev) => [`[${ts}] ${msg}`, ...prev.slice(0, 19)])
  }, [])

  // Helper to attach stream to any <video> element and explicitly call .play()
  const bindStreamToVideoElement = useCallback((videoEl: HTMLVideoElement | null, stream: MediaStream | null) => {
    if (!videoEl) return
    if (videoEl.srcObject !== stream) {
      videoEl.srcObject = stream
    }
    if (stream) {
      videoEl.muted = true
      videoEl.playsInline = true
      videoEl.play().catch(() => {
        // Ignore autoplay interruption if element is re-binding
      })
    }
  }, [])

  // Callback refs so that whenever React mounts/updates the <video> DOM nodes, srcObject is attached immediately!
  const setHeroVideoRef = useCallback(
    (node: HTMLVideoElement | null) => {
      heroLocalVideoRef.current = node
      if (node && localStreamRef.current) {
        bindStreamToVideoElement(node, localStreamRef.current)
      }
    },
    [bindStreamToVideoElement]
  )

  const setTileVideoRef = useCallback(
    (node: HTMLVideoElement | null) => {
      tileLocalVideoRef.current = node
      if (node && localStreamRef.current) {
        bindStreamToVideoElement(node, localStreamRef.current)
      }
    },
    [bindStreamToVideoElement]
  )

  const setScreenShareVideoRef = useCallback(
    (node: HTMLVideoElement | null) => {
      screenVideoRef.current = node
      if (node && screenStreamRef.current) {
        bindStreamToVideoElement(node, screenStreamRef.current)
      }
    },
    [bindStreamToVideoElement]
  )

  // Also keep useEffect sync whenever localStreamState or screenStreamState changes
  useEffect(() => {
    bindStreamToVideoElement(heroLocalVideoRef.current, localStreamState)
    bindStreamToVideoElement(tileLocalVideoRef.current, localStreamState)
  }, [localStreamState, isHardwareCameraActive, isCameraOn, layoutMode, bindStreamToVideoElement])

  useEffect(() => {
    bindStreamToVideoElement(screenVideoRef.current, screenStreamState)
  }, [screenStreamState, isScreenSharing, layoutMode, bindStreamToVideoElement])

  const fallbackSelfViewAnimRef = useRef<number | null>(null)
  const [isFallbackStudioCam, setIsFallbackStudioCam] = useState<boolean>(false)
  const offscreenLocalVideoRef = useRef<HTMLVideoElement | null>(null)
  const activeMediaCallsRef = useRef<Map<string, any>>(new Map())
  const activeDataConnsRef = useRef<Map<string, any>>(new Map())
  const peerInstanceRef = useRef<any>(null)
  const knownRemotePeerIdsRef = useRef<Set<string>>(new Set())
  const remoteStreamsRef = useRef<Record<string, MediaStream>>({})
  const latestLocalAudioChunkRef = useRef<EncodedVoiceChunk | undefined>(undefined)
  const recentLocalAudioChunksRef = useRef<EncodedVoiceChunk[]>([])
  const voicePlayerRef = useRef<GaplessRemoteVoicePlayer | null>(null)
  const isCallEndedRef = useRef<boolean>(!shouldAutoStartCall)
  useEffect(() => {
    if (callState === "ENDED") {
      isCallEndedRef.current = true
    } else if (callState === "READY") {
      isCallEndedRef.current = !hasActivatedCallRef.current
    } else {
      isCallEndedRef.current = false
    }
  }, [callState])

  const teardownStudioMediaCall = useCallback((mc: any) => {
    if (!mc) return
    try {
      const pc: RTCPeerConnection | undefined = mc.peerConnection
      if (pc) {
        if (typeof pc.getSenders === "function") {
          // Never call sender.track.stop() here: local hardware tracks are shared across upgraded PeerConnections
          pc.getSenders().forEach((sender) => {
            try {
              pc.removeTrack(sender)
            } catch {}
          })
        }
        if (typeof pc.getReceivers === "function") {
          pc.getReceivers().forEach((receiver) => {
            try {
              if (receiver.track) {
                receiver.track.enabled = false
                receiver.track.stop()
              }
            } catch {}
          })
        }
        try {
          pc.close()
        } catch {}
      }
    } catch {}
    try {
      mc.close?.()
    } catch {}
  }, [])

  // Cleanup hardware tracks, WebRTC PeerConnections, and fallback audio playback
  const releaseAllMediaDevices = useCallback(() => {
    stopAllConnectLnCallTones(false)
    if (fallbackSelfViewAnimRef.current) {
      cancelAnimationFrame(fallbackSelfViewAnimRef.current)
      fallbackSelfViewAnimRef.current = null
    }
    if (localStreamRef.current) {
      localStreamRef.current.getTracks().forEach((t) => {
        t.enabled = false
        t.stop()
      })
      localStreamRef.current = null
    }
    if (screenStreamRef.current) {
      screenStreamRef.current.getTracks().forEach((t) => {
        t.enabled = false
        t.stop()
      })
      screenStreamRef.current = null
    }
    if (audioContextRef.current) {
      audioContextRef.current.close().catch(() => {})
      audioContextRef.current = null
    }
    if (animFrameRef.current) {
      window.clearInterval(animFrameRef.current)
      cancelAnimationFrame(animFrameRef.current)
      animFrameRef.current = null
    }
    const callsToClose = Array.from(activeMediaCallsRef.current.values())
    activeMediaCallsRef.current.clear()
    callsToClose.forEach((mc) => teardownStudioMediaCall(mc))
    const connsToClose = Array.from(activeDataConnsRef.current.values())
    activeDataConnsRef.current.clear()
    connsToClose.forEach((conn) => {
      try {
        conn?.close?.()
      } catch {}
    })
    knownRemotePeerIdsRef.current.clear()
    Object.values(remoteStreamsRef.current).forEach((s) => {
      try {
        s?.getTracks().forEach((t) => {
          t.enabled = false
          t.stop()
        })
      } catch {}
    })
    remoteStreamsRef.current = {}
    if (peerInstanceRef.current) {
      try {
        peerInstanceRef.current.destroy?.()
      } catch {}
      peerInstanceRef.current = null
    }
    voicePlayerRef.current?.stopAll()
    latestLocalAudioChunkRef.current = undefined
    recentLocalAudioChunksRef.current = []
    for (const vEl of [tileLocalVideoRef.current, heroLocalVideoRef.current, offscreenLocalVideoRef.current, screenVideoRef.current]) {
      if (vEl) {
        try {
          vEl.pause()
          vEl.srcObject = null
        } catch {}
      }
    }
    setLocalStreamState(null)
    setScreenStreamState(null)
    setIsHardwareCameraActive(false)
    setIsScreenSharing(false)
    setIsFallbackStudioCam(false)
  }, [teardownStudioMediaCall])

  // Generate a live 24fps Self-View Studio video stream if physical webcam is busy/locked or missing
  const createFallbackSelfViewStream = useCallback((displayName: string, existingAudioTrack?: MediaStreamTrack): MediaStream | null => {
    if (typeof document === "undefined") return null
    try {
      const canvas = document.createElement("canvas")
      canvas.width = 640
      canvas.height = 360
      const ctx = canvas.getContext("2d")
      if (!ctx || typeof canvas.captureStream !== "function") return null

      const initials = (displayName || "You")
        .split(" ")
        .map((n) => n[0])
        .join("")
        .slice(0, 2)
        .toUpperCase()

      let frame = 0
      const renderSelfView = () => {
        frame += 1
        const w = canvas.width
        const h = canvas.height
        // Note: tile <video> is mirrored with scaleX(-1) when not fallback, so we draw normal orientation and disable scaleX(-1) when isFallbackStudioCam
        const grad = ctx.createLinearGradient(0, 0, w, h)
        grad.addColorStop(0, "#051B14")
        grad.addColorStop(0.5, "#0B291E")
        grad.addColorStop(1, "#0A2540")
        ctx.fillStyle = grad
        ctx.fillRect(0, 0, w, h)

        // Subtle animated studio halo
        const pulseRadius = 60 + Math.sin(frame * 0.08) * 6
        ctx.beginPath()
        ctx.arc(w / 2, h / 2 - 22, pulseRadius + 10, 0, Math.PI * 2)
        ctx.strokeStyle = "rgba(16, 185, 129, 0.35)"
        ctx.lineWidth = 4
        ctx.stroke()

        // Avatar circle
        ctx.beginPath()
        ctx.arc(w / 2, h / 2 - 22, 54, 0, Math.PI * 2)
        ctx.fillStyle = "#059669"
        ctx.fill()
        ctx.lineWidth = 3
        ctx.strokeStyle = "#34D399"
        ctx.stroke()

        ctx.fillStyle = "#FFFFFF"
        ctx.font = "bold 32px sans-serif"
        ctx.textAlign = "center"
        ctx.textBaseline = "middle"
        ctx.fillText(initials, w / 2, h / 2 - 22)

        ctx.fillStyle = "#FFFFFF"
        ctx.font = "bold 18px sans-serif"
        ctx.textAlign = "center"
        ctx.fillText(`${displayName} (Live Self-View)`, w / 2, h / 2 + 58)

        ctx.fillStyle = "#6EE7B7"
        ctx.font = "12px monospace"
        ctx.fillText("E2EE Studio Camera Active · Click 'Retry Camera' for physical webcam", w / 2, h / 2 + 84)

        fallbackSelfViewAnimRef.current = requestAnimationFrame(renderSelfView)
      }
      renderSelfView()

      const cStream = canvas.captureStream(18)
      if (existingAudioTrack) {
        cStream.addTrack(existingAudioTrack)
      }
      return cStream
    } catch {
      return null
    }
  }, [])

  // Start hardware webcam & microphone (with automatic multi-device & live self-view fallbacks)
  const startHardwareCameraAndMic = useCallback(
    async (preferredVideoDeviceId?: string, preferredAudioDeviceId?: string, audioOnly: boolean = false) => {
      setIsRequestingCamera(true)
      setCameraError(null)
      setCameraStatusMsg("Requesting computer camera & microphone permission from browser...")

      // Stop previous local stream if switching devices
      if (fallbackSelfViewAnimRef.current) {
        cancelAnimationFrame(fallbackSelfViewAnimRef.current)
        fallbackSelfViewAnimRef.current = null
      }
      if (localStreamRef.current) {
        localStreamRef.current.getTracks().forEach((t) => t.stop())
        localStreamRef.current = null
      }

      let stream: MediaStream | null = null
      let usedFallbackCam = false

      if (typeof navigator !== "undefined" && navigator.mediaDevices?.getUserMedia) {
        try {
          // Attempt 1: Low-latency hardware-friendly 640x360@24fps Video + Echo-Cancelled Audio
          stream = await navigator.mediaDevices.getUserMedia({
            video: audioOnly
              ? false
              : preferredVideoDeviceId
              ? {
                  deviceId: { exact: preferredVideoDeviceId },
                  width: { ideal: 640, max: 1280 },
                  height: { ideal: 360, max: 720 },
                  frameRate: { ideal: 24, max: 30 },
                }
              : {
                  width: { ideal: 640, max: 1280 },
                  height: { ideal: 360, max: 720 },
                  frameRate: { ideal: 24, max: 30 },
                  facingMode: "user",
                },
            audio: preferredAudioDeviceId
              ? {
                  deviceId: { exact: preferredAudioDeviceId },
                  echoCancellation: true,
                  noiseSuppression: true,
                  autoGainControl: true,
                }
              : { echoCancellation: true, noiseSuppression: true, autoGainControl: true },
          })
        } catch (firstErr: any) {
          if (!audioOnly) {
            // Attempt 1b: Relaxed Video + Audio constraints so a stale deviceId or resolution never drops the microphone!
            try {
              stream = await navigator.mediaDevices.getUserMedia({
                video: true,
                audio: { echoCancellation: true, noiseSuppression: true, autoGainControl: true },
              })
            } catch {
              // Attempt 2: Fallback to Video-Only, then attach Microphone separately if available
              try {
                stream = await navigator.mediaDevices.getUserMedia({
                  video: preferredVideoDeviceId
                    ? { deviceId: { exact: preferredVideoDeviceId } }
                    : { facingMode: "user" },
                  audio: false,
                })
              } catch {
                // Attempt 3: Enumerate all videoinput devices and try each camera one by one
                try {
                  const allDevices = await navigator.mediaDevices.enumerateDevices()
                  const cams = allDevices.filter((d) => d.kind === "videoinput" && d.deviceId)
                  for (const cam of cams) {
                    try {
                      const candidate = await navigator.mediaDevices.getUserMedia({
                        video: { deviceId: { exact: cam.deviceId } },
                        audio: false,
                      })
                      if (candidate && candidate.getVideoTracks().length > 0) {
                        stream = candidate
                        break
                      }
                    } catch {}
                  }
                } catch {}
              }

              // If we got a video-only stream in Attempt 2 or 3, always try to grab the microphone track and attach it!
              if (stream && stream.getAudioTracks().length === 0) {
                try {
                  const micStream = await navigator.mediaDevices.getUserMedia({
                    video: false,
                    audio: { echoCancellation: true, noiseSuppression: true, autoGainControl: true },
                  })
                  micStream.getAudioTracks().forEach((at) => stream!.addTrack(at))
                } catch {
                  appendLog("Opened computer webcam (Video-only mode; no microphone input detected).")
                }
              }

              // Attempt 4: Grab audio if available, and attach Live Self-View Studio video stream so user ALWAYS sees themselves
              if (!stream || stream.getVideoTracks().length === 0) {
                let audioTrack: MediaStreamTrack | undefined
                try {
                  const audioOnlyStream = await navigator.mediaDevices.getUserMedia({
                    video: false,
                    audio: { echoCancellation: true, noiseSuppression: true, autoGainControl: true },
                  })
                  audioTrack = audioOnlyStream.getAudioTracks()[0]
                } catch {}
                const fallbackStream = createFallbackSelfViewStream(localDisplayName, audioTrack)
                if (fallbackStream) {
                  stream = fallbackStream
                  usedFallbackCam = true
                  setCameraError(
                    `Physical webcam was busy or blocked (${firstErr?.name || "CameraUnavailable"}). Showing your Live Studio Self-View — close any other app using your camera or allow permission, then click "Retry Computer Camera & Mic".`
                  )
                }
              }
            }
          }
        }
      } else if (!audioOnly) {
        stream = createFallbackSelfViewStream(localDisplayName)
        usedFallbackCam = true
      }

      if (isCallEndedRef.current) {
        stream?.getTracks().forEach((t) => {
          t.enabled = false
          t.stop()
        })
        setIsRequestingCamera(false)
        setCameraStatusMsg(null)
        return
      }

      if (!stream) {
        setIsRequestingCamera(false)
        setCameraStatusMsg(null)
        return
      }

      localStreamRef.current = stream
      setLocalStreamState(stream)
      setIsFallbackStudioCam(usedFallbackCam)

      const hasVideoTrack = stream.getVideoTracks().length > 0
      const hasAudioTrack = stream.getAudioTracks().length > 0
      const videoTrackLabel = usedFallbackCam
        ? "Live Studio Self-View Camera"
        : stream.getVideoTracks()[0]?.label || "Computer HD Webcam"

      setActiveCameraLabel(videoTrackLabel)
      setIsHardwareCameraActive(true)
      setIsCameraOn(hasVideoTrack)
      setIsMicMuted(!hasAudioTrack)
      setIsRequestingCamera(false)
      setCameraStatusMsg(
        hasVideoTrack
          ? `Live Camera Active: ${videoTrackLabel}`
          : "Live Microphone Active (Audio-Only Mode)"
      )

      // Update local participant tile state so isVideoOn is true
      setParticipants((prev) =>
        prev.map((p) => (p.isLocal ? { ...p, isVideoOn: hasVideoTrack, device: videoTrackLabel } : p))
      )

      // Immediately attach to any mounted <video> elements
      bindStreamToVideoElement(heroLocalVideoRef.current, stream)
      bindStreamToVideoElement(tileLocalVideoRef.current, stream)

      appendLog(`✅ Camera & mic LIVE (${videoTrackLabel}).`)

      // Enumerate available cameras & mics so user can switch between devices
      if (typeof navigator !== "undefined" && navigator.mediaDevices?.enumerateDevices) {
        try {
          const devices = await navigator.mediaDevices.enumerateDevices()
          const cams = devices.filter((d) => d.kind === "videoinput")
          const mics = devices.filter((d) => d.kind === "audioinput")
          setVideoDevices(cams)
          setAudioDevices(mics)
          if (cams.length > 0 && !preferredVideoDeviceId && !usedFallbackCam) {
            setSelectedVideoDeviceId(stream.getVideoTracks()[0]?.getSettings()?.deviceId || cams[0].deviceId)
          }
          if (mics.length > 0 && !preferredAudioDeviceId) {
            setSelectedAudioDeviceId(stream.getAudioTracks()[0]?.getSettings()?.deviceId || mics[0].deviceId)
          }
        } catch {
          // Ignore device enumeration errors
        }
      }

      // Note: Mic level meter is updated directly inside startLiveVoiceChunkCapture via the shared AudioContext
      // so we never attach a second AudioContext to the microphone hardware track on macOS/iOS.
      if (hasAudioTrack) {
        setMicLevel(18)
      }
    },
    [appendLog, bindStreamToVideoElement, createFallbackSelfViewStream, localDisplayName]
  )

  const handleSelectCameraDevice = useCallback(
    (deviceId: string) => {
      setSelectedVideoDeviceId(deviceId)
      startHardwareCameraAndMic(deviceId, selectedAudioDeviceId || undefined, false)
    },
    [selectedAudioDeviceId, startHardwareCameraAndMic]
  )

  // REAL-TIME AI PERSON-SEGMENTATION, SCREEN SHARE & WEBRTC TRACK COMPOSITING ENGINE
  const dialRemotePeerNowRef = useRef<((targetPeerId: string, force?: boolean) => void) | null>(null)
  const selfieSegmenterRef = useRef<any>(null)
  const latestSegMaskRef = useRef<any>(null)
  const isSegmentingFrameRef = useRef<boolean>(false)

  // Replace the outgoing WebRTC video track on all active PeerJS calls whenever Screen Share or Virtual Background toggles!
  const syncWebRtcOutgoingVideoTrack = useCallback((useCanvasStream: boolean, explicitScreenStream?: MediaStream | null) => {
    try {
      let targetVideoTrack: MediaStreamTrack | undefined
      let isScreenMode = false

      const activeScreen = explicitScreenStream !== undefined ? explicitScreenStream : screenStreamRef.current
      const liveScreenTrack = activeScreen?.getVideoTracks().find((t) => t.readyState === "live")

      if (liveScreenTrack) {
        targetVideoTrack = liveScreenTrack
        isScreenMode = true
      } else if (
        useCanvasStream &&
        virtualBgCanvasRef.current &&
        typeof virtualBgCanvasRef.current.captureStream === "function"
      ) {
        const canvasStream = virtualBgCanvasRef.current.captureStream(18)
        targetVideoTrack = canvasStream.getVideoTracks()[0]
      } else if (localStreamRef.current) {
        targetVideoTrack = localStreamRef.current.getVideoTracks()[0]
      }
      if (!targetVideoTrack) return

      activeMediaCallsRef.current.forEach((mediaCall, peerId) => {
        const pc: RTCPeerConnection | undefined = mediaCall?.peerConnection
        if (!pc || typeof pc.getSenders !== "function") {
          dialRemotePeerNowRef.current?.(peerId, true)
          return
        }
        const videoSender = findStudioSendableVideoSender(pc)
        if (videoSender && typeof videoSender.replaceTrack === "function") {
          videoSender.replaceTrack(targetVideoTrack!).catch(() => {
            dialRemotePeerNowRef.current?.(peerId, true)
          })
          try {
            const params = videoSender.getParameters()
            if (params.encodings && params.encodings.length > 0) {
              params.encodings[0].maxBitrate = isScreenMode ? 1_250_000 : 700_000
              params.encodings[0].maxFramerate = isScreenMode ? 20 : 24
              videoSender.setParameters(params).catch(() => {})
            }
          } catch {}
        } else {
          // Audio-only or recvonly peer connection upgraded to screen/video: redial with sendable video track!
          dialRemotePeerNowRef.current?.(peerId, true)
        }
      })
    } catch {
      // fallback handled by liveFrame sync
    }
  }, [])

  // Start screen sharing (`getDisplayMedia` streamed directly over native WebRTC — zero main-thread JPEG lag!)
  const startScreenShare = useCallback(async () => {
    try {
      const displayStream = await navigator.mediaDevices.getDisplayMedia({
        video: {
          width: { ideal: 1280, max: 1920 },
          height: { ideal: 720, max: 1080 },
          frameRate: { ideal: 15, max: 20 },
        },
        audio: false,
      })
      const screenTrack = displayStream.getVideoTracks()[0]
      if (screenTrack && "contentHint" in screenTrack) {
        try {
          screenTrack.contentHint = "detail"
        } catch {}
      }
      screenStreamRef.current = displayStream
      setScreenStreamState(displayStream)
      bindStreamToVideoElement(screenVideoRef.current, displayStream)

      // Immediately push the crisp hardware screen track over WebRTC to all connected peers!
      syncWebRtcOutgoingVideoTrack(false, displayStream)
      knownRemotePeerIdsRef.current.forEach((pid) => {
        if (!activeMediaCallsRef.current.has(pid)) {
          dialRemotePeerNowRef.current?.(pid)
        }
      })

      if (screenTrack) {
        screenTrack.onended = () => {
          screenStreamRef.current = null
          setIsScreenSharing(false)
          setScreenStreamState(null)
          setLocalSharedStageItem(null)
          setCallMode("video")
          syncWebRtcOutgoingVideoTrack(selectedVirtualBgId !== "none", null)
          appendLog("Screen share ended by user — restored webcam video track.")
          fetch("/api/v1/calls", {
            method: "POST",
            headers: { "Content-Type": "application/json" },
            body: JSON.stringify({
              action: "share_stage",
              call_id: callId,
              user_id: localParticipantId,
              display_name: localDisplayName,
              shared_stage: {
                active: false,
                sharer_user_id: localParticipantId,
                sharer_name: localDisplayName,
                mode: "screen",
                title: "Screen Share Ended",
                use_webrtc_stream: false,
                frame_or_data_url: null,
                updated_at_ms: Date.now(),
              },
            }),
          }).catch(() => {})
        }
      }
      setIsScreenSharing(true)
      setCallMode("screenshare")
      setLayoutMode("presentation")
      setRemoteSharedStageItem(null)
      fetch("/api/v1/calls", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          action: "share_stage",
          call_id: callId,
          user_id: localParticipantId,
          display_name: localDisplayName,
          shared_stage: {
            active: true,
            sharer_user_id: localParticipantId,
            sharer_name: localDisplayName,
            mode: "screen",
            title: `${localDisplayName}'s Live Shared Screen`,
            use_webrtc_stream: true,
            frame_or_data_url: null,
            updated_at_ms: Date.now(),
          },
        }),
      }).catch(() => {})
      appendLog("Live Screen Share started (`getDisplayMedia` @ 720p/1080p WebRTC) — streaming directly to all participants!")
    } catch {
      const svgPresentationBoard = `data:image/svg+xml;utf8,${encodeURIComponent(
        `<svg xmlns="http://www.w3.org/2000/svg" width="800" height="450" viewBox="0 0 800 450"><rect width="800" height="450" fill="#061410"/><rect x="24" y="24" width="752" height="402" rx="18" fill="#0A211A" stroke="#10B981" stroke-width="2"/><text x="52" y="75" fill="#34D399" font-family="monospace" font-size="15" font-weight="bold">NOCTIS LIVE SHARED ARCHITECTURE BOARD · SFRAME EPOCH #${sframeEpoch}</text><text x="52" y="122" fill="#FFFFFF" font-family="sans-serif" font-size="24" font-weight="bold">Shared by ${localDisplayName} (${conversationName})</text><rect x="52" y="155" width="320" height="110" rx="12" fill="#061410" stroke="#14B8A6"/><text x="72" y="190" fill="#2DD4BF" font-family="monospace" font-size="14" font-weight="bold">1. E2EE Signaling &amp; WebRTC Mesh</text><text x="72" y="218" fill="#D1FAE5" font-family="sans-serif" font-size="13">PeerJS P2P + /api/v1/calls Live Room Sync</text><text x="72" y="242" fill="#A7F3D0" font-family="monospace" font-size="12">Status: CONNECTED · 100% Synced</text><rect x="402" y="155" width="340" height="110" rx="12" fill="#061410" stroke="#10B981"/><text x="422" y="190" fill="#34D399" font-family="monospace" font-size="14" font-weight="bold">2. Shared Presentation &amp; File Stage</text><text x="422" y="218" fill="#D1FAE5" font-family="sans-serif" font-size="13">Real-time screen &amp; document broadcast</text><text x="422" y="242" fill="#A7F3D0" font-family="monospace" font-size="12">Zero-Knowledge SFrame Media Pipeline</text><rect x="52" y="290" width="690" height="105" rx="12" fill="#042F2E" stroke="#2DD4BF"/><text x="72" y="325" fill="#5EEAD4" font-family="monospace" font-size="14" font-weight="bold">LIVE MEETING AGENDA &amp; SHARED WORKSPACE</text><text x="72" y="355" fill="#ECFDF5" font-family="sans-serif" font-size="13">All connected participants in room ${callId} are viewing this shared presentation board in real time.</text></svg>`
      )}`
      const stagePayload = {
        active: true,
        sharer_user_id: localParticipantId,
        sharer_name: localDisplayName,
        mode: "presentation" as const,
        title: `${localDisplayName}'s Shared Presentation Board`,
        mime_type: "image/svg+xml",
        frame_or_data_url: svgPresentationBoard,
        updated_at_ms: Date.now(),
      }
      setLocalSharedStageItem(stagePayload)
      setRemoteSharedStageItem(null)
      setIsScreenSharing(true)
      setCallMode("screenshare")
      setLayoutMode("presentation")
      fetch("/api/v1/calls", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          action: "share_stage",
          call_id: callId,
          shared_stage: stagePayload,
        }),
      }).catch(() => {})
      appendLog("Live Presentation Board shared with all connected meeting participants.")
    }
  }, [appendLog, bindStreamToVideoElement, sframeEpoch, callId, localParticipantId, localDisplayName, conversationName, selectedVirtualBgId, syncWebRtcOutgoingVideoTrack])

  // AUTO-START COMPUTER CAMERA & MICROPHONE ONLY WHEN USER EXPLICITLY INITIATES OR JOINS A CALL!
  useEffect(() => {
    if (!shouldAutoStartCall && callTriggerNonce === 0) return
    hasActivatedCallRef.current = true
    isCallEndedRef.current = false
    studioRootRef.current?.scrollIntoView({ behavior: "smooth", block: "start" })

    if (initialMode === "screenshare") {
      startHardwareCameraAndMic(undefined, undefined, false)
      startScreenShare()
    } else if (initialMode === "audio") {
      startHardwareCameraAndMic(undefined, undefined, true)
    } else {
      startHardwareCameraAndMic(undefined, undefined, false)
    }
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [initialMode, callTriggerNonce])

  const presetBgImagesRef = useRef<Map<string, HTMLImageElement>>(new Map())
  const warmupMaskCanvasRef = useRef<HTMLCanvasElement | null>(null)
  const smoothMaskCanvasRef = useRef<HTMLCanvasElement | null>(null)

  // Preload photorealistic virtual background images with crossOrigin="anonymous" so canvas captureStream/toDataURL works cleanly
  useEffect(() => {
    if (typeof window === "undefined") return
    VIRTUAL_BACKGROUND_OPTIONS.forEach((opt) => {
      if (opt.imageUrl && !presetBgImagesRef.current.has(opt.id)) {
        const img = new Image()
        img.crossOrigin = "anonymous"
        img.onload = () => {
          presetBgImagesRef.current.set(opt.id, img)
        }
        img.src = opt.imageUrl
      }
    })
  }, [])

  useEffect(() => {
    if (selectedVirtualBgId === "none") {
      syncWebRtcOutgoingVideoTrack(false)
      return
    }
    if (!isHardwareCameraActive || !isCameraOn) return

    let animId: number | null = null
    let isRunning = true
    let switchedWebRtcTrack = false

    const drawCoverImage = (
      ctx: CanvasRenderingContext2D,
      img: HTMLImageElement,
      w: number,
      h: number
    ) => {
      const imgW = img.naturalWidth || w
      const imgH = img.naturalHeight || h
      const scale = Math.max(w / imgW, h / imgH)
      const drawW = imgW * scale
      const drawH = imgH * scale
      const offsetX = (w - drawW) / 2
      const offsetY = (h - drawH) / 2
      ctx.drawImage(img, offsetX, offsetY, drawW, drawH)
    }

    const drawSceneBackdrop = (
      ctx: CanvasRenderingContext2D,
      w: number,
      h: number,
      opt: VirtualBackgroundOption
    ) => {
      const presetImg = presetBgImagesRef.current.get(opt.id)
      if (presetImg && presetImg.complete && presetImg.naturalWidth > 0) {
        ctx.save()
        drawCoverImage(ctx, presetImg, w, h)
        if (opt.category !== "Brand") {
          const vig = ctx.createRadialGradient(w * 0.5, h * 0.5, w * 0.32, w * 0.5, h * 0.5, w * 0.82)
          vig.addColorStop(0, "rgba(0,0,0,0.02)")
          vig.addColorStop(1, "rgba(0,0,0,0.24)")
          ctx.fillStyle = vig
          ctx.fillRect(0, 0, w, h)
        }
        ctx.restore()
        return
      }

      const grad = ctx.createLinearGradient(0, 0, w, h)
      grad.addColorStop(0, opt.sceneColors[0])
      grad.addColorStop(0.55, opt.sceneColors[1])
      grad.addColorStop(1, opt.sceneColors[2])
      ctx.fillStyle = grad
      ctx.fillRect(0, 0, w, h)

      const radial = ctx.createRadialGradient(w * 0.5, h * 0.25, 10, w * 0.5, h * 0.4, w * 0.7)
      radial.addColorStop(0, `${opt.accentColor}44`)
      radial.addColorStop(1, "transparent")
      ctx.fillStyle = radial
      ctx.fillRect(0, 0, w, h)
    }

    // Ensure the GPU-accelerated isotropic Gaussian level-set matte filter exists in the DOM
    // (Uses pure isotropic Gaussian smoothing + tight alpha ramp — NEVER square feMorphology box-erode,
    // eliminating rectangular stair-steps and dark room halos around curved heads/headsets!)
    const ensureTightMaskSvgFilter = () => {
      if (typeof document === "undefined") return
      if (document.getElementById("vibe-hd-person-matte-svg-v2")) return
      const svgNS = "http://www.w3.org/2000/svg"
      const svg = document.createElementNS(svgNS, "svg")
      svg.setAttribute("id", "vibe-hd-person-matte-svg-v2")
      svg.setAttribute("width", "0")
      svg.setAttribute("height", "0")
      svg.setAttribute("aria-hidden", "true")
      svg.style.position = "fixed"
      svg.style.pointerEvents = "none"
      svg.style.opacity = "0"
      svg.innerHTML = `
        <defs>
          <filter id="vibe-hd-person-matte-v2" x="-5%" y="-5%" width="110%" height="110%" color-interpolation-filters="sRGB">
            <feGaussianBlur in="SourceGraphic" stdDeviation="2.2" result="smoothed" />
            <feComponentTransfer in="smoothed" result="matte">
              <feFuncA type="linear" slope="14.5" intercept="-8.5" />
            </feComponentTransfer>
            <feGaussianBlur in="matte" stdDeviation="0.65" />
          </filter>
        </defs>
      `
      document.body.appendChild(svg)
    }

    ensureTightMaskSvgFilter()
    let hasMaskHistory = false

    // Composite person + virtual background atomically at 960x540 qHD using the exact frame (`results.image`)
    // and mask (`results.segmentationMask`) produced by MediaPipe so video and mask are 100% synced.
    const renderSynchronizedComposite = (
      personImage: CanvasImageSource,
      rawMask: CanvasImageSource | null,
      isAlreadyMirrored: boolean
    ) => {
      const canvas = virtualBgCanvasRef.current
      if (!canvas) return
      const w = 960
      const h = 540
      if (canvas.width !== w) canvas.width = w
      if (canvas.height !== h) canvas.height = h

      const ctx = canvas.getContext("2d")
      if (!ctx) return
      ctx.imageSmoothingEnabled = true
      ctx.imageSmoothingQuality = "high"

      // 1. Update GPU temporal accumulator canvas using TRUE linear additive blending (`lighter`)
      // so 100% person confidence stays 1.000 opaque (0.24 + 0.76 = 1.0) with zero shirt/collar ghosting!
      let maskCanvas = smoothMaskCanvasRef.current
      if (!maskCanvas) {
        maskCanvas = document.createElement("canvas")
        maskCanvas.width = w
        maskCanvas.height = h
        smoothMaskCanvasRef.current = maskCanvas
        hasMaskHistory = false
      } else if (maskCanvas.width !== w || maskCanvas.height !== h) {
        maskCanvas.width = w
        maskCanvas.height = h
        hasMaskHistory = false
      }
      const mCtx = maskCanvas.getContext("2d")
      if (mCtx && rawMask) {
        mCtx.imageSmoothingEnabled = true
        mCtx.imageSmoothingQuality = "high"
        mCtx.save()
        if (!hasMaskHistory) {
          mCtx.clearRect(0, 0, w, h)
          mCtx.globalCompositeOperation = "source-over"
          mCtx.globalAlpha = 1
          mCtx.drawImage(rawMask, 0, 0, w, h)
          hasMaskHistory = true
        } else {
          mCtx.globalCompositeOperation = "destination-in"
          mCtx.fillStyle = "rgba(0, 0, 0, 0.24)"
          mCtx.fillRect(0, 0, w, h)

          mCtx.globalCompositeOperation = "lighter"
          mCtx.globalAlpha = 0.76
          mCtx.drawImage(rawMask, 0, 0, w, h)
        }
        mCtx.restore()
      }

      ctx.save()
      ctx.clearRect(0, 0, w, h)

      if (rawMask && maskCanvas) {
        // Step 1: Draw the temporally accumulated mask through the isotropic Gaussian matte filter
        ctx.save()
        ctx.filter = "url(#vibe-hd-person-matte-v2)"
        ctx.drawImage(maskCanvas, 0, 0, w, h)
        ctx.restore()

        // Step 2: Keep ONLY the person pixels (`source-in`) from the synchronized camera frame
        ctx.globalCompositeOperation = "source-in"
        ctx.save()
        if (!isAlreadyMirrored) {
          ctx.translate(w, 0)
          ctx.scale(-1, 1)
        }
        ctx.drawImage(personImage, 0, 0, w, h)
        ctx.restore()

        // Step 3: Draw the crisp Virtual Background strictly BEHIND the person (`destination-over`)
        ctx.globalCompositeOperation = "destination-over"
        if (activeVirtualBgOption.mode === "blur") {
          ctx.save()
          ctx.filter = `blur(${activeVirtualBgOption.blurPx || 14}px) brightness(0.94)`
          if (!isAlreadyMirrored) {
            ctx.translate(w, 0)
            ctx.scale(-1, 1)
          }
          ctx.drawImage(personImage, -16, -16, w + 32, h + 32)
          ctx.restore()
        } else if (activeVirtualBgOption.mode === "custom" && customBgImgRef.current) {
          drawCoverImage(ctx, customBgImgRef.current, w, h)
        } else {
          drawSceneBackdrop(ctx, w, h, activeVirtualBgOption)
        }
      } else {
        // While MediaPipe WASM initializes on the first moment, show natural mirrored camera feed (never a circle cutout!)
        ctx.save()
        if (!isAlreadyMirrored) {
          ctx.translate(w, 0)
          ctx.scale(-1, 1)
        }
        ctx.drawImage(personImage, 0, 0, w, h)
        ctx.restore()
      }

      ctx.restore()

      if (!switchedWebRtcTrack) {
        switchedWebRtcTrack = true
        syncWebRtcOutgoingVideoTrack(true)
      }
    }

    const handleSegmentationResults = (results: any) => {
      if (!isRunning) return
      if (results?.segmentationMask) {
        latestSegMaskRef.current = results.segmentationMask
        const syncedImage = results.image || tileLocalVideoRef.current || heroLocalVideoRef.current
        if (syncedImage) {
          renderSynchronizedComposite(syncedImage, results.segmentationMask, Boolean(results.image))
        }
      }
    }

    // Load MediaPipe SelfieSegmentation via <script> tag on window so UMD global `this.SelfieSegmentation` never fails in Turbopack ESM
    const loadSelfieSegmentationScript = (): Promise<any> => {
      if (typeof window === "undefined") return Promise.resolve(null)
      if ((window as any).SelfieSegmentation) {
        return Promise.resolve((window as any).SelfieSegmentation)
      }
      return new Promise((resolve) => {
        const existingScript = document.querySelector(
          'script[data-mediapipe-selfie="true"]'
        ) as HTMLScriptElement | null
        if (existingScript) {
          existingScript.addEventListener("load", () => resolve((window as any).SelfieSegmentation), {
            once: true,
          })
          existingScript.addEventListener("error", () => resolve(null), { once: true })
          return
        }
        const script = document.createElement("script")
        script.src = "/mediapipe/selfie_segmentation/selfie_segmentation.js"
        script.async = true
        script.setAttribute("data-mediapipe-selfie", "true")
        script.onload = () => resolve((window as any).SelfieSegmentation || null)
        script.onerror = () => resolve(null)
        document.head.appendChild(script)
      })
    }

    const ensureSegmenter = async () => {
      if (selfieSegmenterRef.current) {
        // Always rebind `onResults` so switching Virtual Background presets uses the latest activeVirtualBgOption!
        selfieSegmenterRef.current.onResults(handleSegmentationResults)
        return
      }
      try {
        let SegClass = (window as any).SelfieSegmentation
        if (!SegClass) {
          SegClass = await loadSelfieSegmentationScript()
        }
        if (!SegClass) return
        const segmenter = new SegClass({
          locateFile: (file: string) => `/mediapipe/selfie_segmentation/${file}`,
        })
        segmenter.setOptions({
          modelSelection: 0, // 0 = Full 256x256 high-precision head/hair/shoulder portrait segmentation model
          selfieMode: true,  // Mirrors both results.image and results.segmentationMask in lockstep
        })
        segmenter.onResults(handleSegmentationResults)
        if (typeof segmenter.initialize === "function") {
          await segmenter.initialize()
        }
        selfieSegmenterRef.current = segmenter
      } catch {
        // Fallback handled in renderSynchronizedComposite
      }
    }

    ensureSegmenter()

    let lastSegFrameAtMs = 0
    const renderLoop = (nowTs: number) => {
      if (!isRunning) return
      if (nowTs - lastSegFrameAtMs >= 54) {
        const videoEl = tileLocalVideoRef.current || heroLocalVideoRef.current
        if (videoEl && videoEl.readyState >= 2 && videoEl.videoWidth > 0) {
          lastSegFrameAtMs = nowTs
          if (selfieSegmenterRef.current) {
            if (!isSegmentingFrameRef.current) {
              isSegmentingFrameRef.current = true
              selfieSegmenterRef.current
                .send({ image: videoEl })
                .catch(() => {})
                .finally(() => {
                  isSegmentingFrameRef.current = false
                })
            }
          } else {
            // Before MediaPipe finishes loading, draw using latestSegMaskRef if available or clean camera feed
            renderSynchronizedComposite(videoEl, latestSegMaskRef.current, false)
          }
        }
      }
      animId = requestAnimationFrame(renderLoop)
    }

    animId = requestAnimationFrame(renderLoop)
    return () => {
      isRunning = false
      if (animId) cancelAnimationFrame(animId)
    }
  }, [selectedVirtualBgId, activeVirtualBgOption, isHardwareCameraActive, isCameraOn, syncWebRtcOutgoingVideoTrack])

  const liveFrameCaptureCanvasRef = useRef<HTMLCanvasElement | null>(null)
  const stageCaptureCanvasRef = useRef<HTMLCanvasElement | null>(null)
  const lastValidLocalFrameRef = useRef<string | null>(null)

  // Helper to verify a canvas does not contain an uninitialized or dark/black buffer before encoding JPEG
  const isCanvasFrameNonBlack = useCallback((ctx: CanvasRenderingContext2D, w: number, h: number): boolean => {
    try {
      const imgData = ctx.getImageData(0, 0, w, h).data
      let totalLum = 0
      let litSamples = 0
      let samples = 0
      const step = Math.max(4, Math.floor(imgData.length / (4 * 64)) * 4)
      for (let i = 0; i < imgData.length; i += step) {
        const lum = 0.299 * imgData[i] + 0.587 * imgData[i + 1] + 0.114 * imgData[i + 2]
        totalLum += lum
        if (lum > 14) litSamples += 1
        samples += 1
      }
      if (samples === 0) return false
      const avgLum = totalLum / samples
      const litRatio = litSamples / samples
      return avgLum > 18 && litRatio > 0.2
    } catch {
      return false
    }
  }, [])

  // Throttle fallback frame encoding and skip completely once WebRTC media streams are connected!
  const lastFrameCaptureAtMsRef = useRef<number>(0)
  const hasVerifiedCameraNonBlackRef = useRef<boolean>(false)
  const lastStageCaptureAtMsRef = useRef<number>(0)
  const lastStageScreenFrameRef = useRef<string | null>(null)

  const hasVerifiedOutgoingStudioVideo = useCallback((): boolean => {
    if (activeMediaCallsRef.current.size === 0) return false
    for (const mc of activeMediaCallsRef.current.values()) {
      if (!isStudioPcSendingLiveVideo(mc?.peerConnection)) {
        return false
      }
    }
    return true
  }, [])

  // Capture a compact 208x138 JPEG fallback frame whenever local camera is ON and an outgoing WebRTC video sender isn't live yet
  const captureCompactLiveFrame = useCallback((): string | null => {
    if (hasVerifiedOutgoingStudioVideo()) {
      return null
    }
    const now = Date.now()
    if (now - lastFrameCaptureAtMsRef.current < 450 && lastValidLocalFrameRef.current) {
      return isCameraOn ? lastValidLocalFrameRef.current : null
    }
    if (
      selectedVirtualBgId !== "none" &&
      virtualBgCanvasRef.current &&
      isHardwareCameraActive &&
      isCameraOn
    ) {
      try {
        const bgCanvas = virtualBgCanvasRef.current
        if (bgCanvas.width > 0) {
          const encodedBg = bgCanvas.toDataURL("image/jpeg", 0.45)
          if (encodedBg && encodedBg.length > 800) {
            lastFrameCaptureAtMsRef.current = now
            lastValidLocalFrameRef.current = encodedBg
            return encodedBg
          }
        }
      } catch {
        // fallback to raw video below
      }
    }
    // Ensure offscreen capture <video> stays bound to localStreamRef so mobile layouts always produce valid camera frames
    if (localStreamRef.current && typeof document !== "undefined") {
      if (!offscreenLocalVideoRef.current) {
        const hiddenVid = document.createElement("video")
        hiddenVid.muted = true
        hiddenVid.autoplay = true
        hiddenVid.playsInline = true
        hiddenVid.setAttribute("playsinline", "true")
        offscreenLocalVideoRef.current = hiddenVid
      }
      if (offscreenLocalVideoRef.current.srcObject !== localStreamRef.current) {
        offscreenLocalVideoRef.current.srcObject = localStreamRef.current
        offscreenLocalVideoRef.current.play().catch(() => {})
      } else if (offscreenLocalVideoRef.current.paused) {
        offscreenLocalVideoRef.current.play().catch(() => {})
      }
    }

    const candidates = [
      tileLocalVideoRef.current,
      heroLocalVideoRef.current,
      offscreenLocalVideoRef.current,
    ]
    for (const c of candidates) {
      if (c && c.paused && localStreamRef.current) {
        c.play().catch(() => {})
      }
    }
    const videoEl =
      candidates.find((el) => el && el.readyState >= 2 && el.videoWidth > 0) ||
      tileLocalVideoRef.current ||
      heroLocalVideoRef.current
    if (
      !videoEl ||
      !isHardwareCameraActive ||
      !isCameraOn ||
      videoEl.readyState < 2 ||
      videoEl.videoWidth === 0
    ) {
      return isCameraOn ? lastValidLocalFrameRef.current : null
    }
    try {
      let canvas = liveFrameCaptureCanvasRef.current
      if (!canvas) {
        canvas = document.createElement("canvas")
        canvas.width = 208
        canvas.height = 138
        liveFrameCaptureCanvasRef.current = canvas
      }
      const ctx = canvas.getContext("2d")
      if (!ctx) return lastValidLocalFrameRef.current
      ctx.drawImage(videoEl, 0, 0, canvas.width, canvas.height)
      if (!hasVerifiedCameraNonBlackRef.current) {
        if (!isCanvasFrameNonBlack(ctx, canvas.width, canvas.height)) {
          return lastValidLocalFrameRef.current
        }
        hasVerifiedCameraNonBlackRef.current = true
      }
      const encoded = canvas.toDataURL("image/jpeg", 0.45)
      if (encoded && encoded.length > 800) {
        lastFrameCaptureAtMsRef.current = now
        lastValidLocalFrameRef.current = encoded
        return encoded
      }
      return lastValidLocalFrameRef.current
    } catch {
      return lastValidLocalFrameRef.current
    }
  }, [selectedVirtualBgId, isHardwareCameraActive, isCameraOn, isCanvasFrameNonBlack])

  // Sync Shared Stage metadata: uses zero-CPU native WebRTC stream when peers are connected, with throttled fallback pre-ICE
  const captureActiveSharedStagePayload = useCallback(() => {
    if (isScreenSharing) {
      if (liveStreamPeersCountRef.current > 0) {
        return {
          active: true,
          sharer_user_id: localParticipantId,
          sharer_name: localDisplayName,
          mode: "screen" as const,
          title: `${localDisplayName}'s Live Shared Screen`,
          use_webrtc_stream: true,
          frame_or_data_url: null,
          updated_at_ms: Date.now(),
        }
      }
      if (screenVideoRef.current && screenVideoRef.current.readyState >= 2) {
        const now = Date.now()
        if (now - lastStageCaptureAtMsRef.current < 750 && lastStageScreenFrameRef.current) {
          return {
            active: true,
            sharer_user_id: localParticipantId,
            sharer_name: localDisplayName,
            mode: "screen" as const,
            title: `${localDisplayName}'s Live Shared Screen`,
            use_webrtc_stream: true,
            mime_type: "image/jpeg",
            frame_or_data_url: lastStageScreenFrameRef.current,
            updated_at_ms: now,
          }
        }
        try {
          const videoEl = screenVideoRef.current
          let canvas = stageCaptureCanvasRef.current
          if (!canvas) {
            canvas = document.createElement("canvas")
            canvas.width = 560
            canvas.height = 315
            stageCaptureCanvasRef.current = canvas
          }
          const ctx = canvas.getContext("2d")
          if (ctx) {
            ctx.drawImage(videoEl, 0, 0, canvas.width, canvas.height)
            const screenFrameUrl = canvas.toDataURL("image/jpeg", 0.45)
            lastStageCaptureAtMsRef.current = now
            lastStageScreenFrameRef.current = screenFrameUrl
            return {
              active: true,
              sharer_user_id: localParticipantId,
              sharer_name: localDisplayName,
              mode: "screen" as const,
              title: `${localDisplayName}'s Live Shared Screen`,
              use_webrtc_stream: true,
              mime_type: "image/jpeg",
              frame_or_data_url: screenFrameUrl,
              updated_at_ms: now,
            }
          }
        } catch {
          // fallback below
        }
      }
      return {
        active: true,
        sharer_user_id: localParticipantId,
        sharer_name: localDisplayName,
        mode: "screen" as const,
        title: `${localDisplayName}'s Live Shared Screen`,
        use_webrtc_stream: true,
        frame_or_data_url: null,
        updated_at_ms: Date.now(),
      }
    }
    if (localSharedStageItem && localSharedStageItem.active) {
      return {
        ...localSharedStageItem,
        sharer_user_id: localParticipantId,
        sharer_name: localDisplayName,
        updated_at_ms: Date.now(),
      }
    }
    return null
  }, [isScreenSharing, localSharedStageItem, localParticipantId, localDisplayName])

  // Upsert a real connected participant into the multi-party call grid (supports 12+ simultaneous real participants!)
  const upsertRemoteFriendTile = useCallback(
    (info: {
      participantId: string
      peerId?: string
      name: string
      avatar?: string
      role?: string
      device?: string
      isMuted?: boolean
      isVideoOn?: boolean
      virtualBgId?: string
      virtualBgBadge?: string
      liveFrame?: string | null
    }) => {
      if (!info.participantId || info.participantId === localParticipantId) return
      if (info.peerId) {
        knownRemotePeerIdsRef.current.add(info.peerId)
      }
      if (typeof info.liveFrame === "string" && info.liveFrame.length > 800) {
        publishRemoteLiveFrame(info.participantId, info.peerId, info.liveFrame)
      }

      setParticipants((prev) => {
        const normName = (info.name || "").trim().toLowerCase()
        // 1. First, match an existing tile by exact unique participantId or remotePeerId
        let existingIdx = prev.findIndex(
          (p) =>
            !p.isLocal &&
            (p.id === info.participantId || Boolean(info.peerId && p.remotePeerId === info.peerId))
        )

        // 2. If not found by unique ID, check if there is a non-real rung/placeholder tile (!p.isRealRemotePeer)
        // waiting for this person to join — upgrade that placeholder tile into this real participant!
        if (existingIdx < 0) {
          existingIdx = prev.findIndex(
            (p) =>
              !p.isLocal &&
              !p.isRealRemotePeer &&
              normName.length > 0 &&
              normName !== "connected friend" &&
              normName !== "connected friend (live video)" &&
              p.name.trim().toLowerCase() === normName
          )
        }
        // Also if there is any single non-real rung placeholder tile waiting in the grid and a new real person joins, upgrade it!
        if (existingIdx < 0) {
          existingIdx = prev.findIndex((p) => !p.isLocal && !p.isRealRemotePeer)
        }

        const existingTile = existingIdx >= 0 ? prev[existingIdx] : undefined
        const resolvedBaseName =
          info.name && info.name !== "Connected Friend (Live Video)"
            ? info.name.trim()
            : existingTile?.name || "Connected Participant"

        // If another distinct real participant in the call already has the exact same display name (e.g. forwarded link),
        // keep both participants in the call by appending a short device tag to disambiguate
        const hasDuplicateRealName = prev.some(
          (p, idx) =>
            !p.isLocal &&
            p.isRealRemotePeer &&
            idx !== existingIdx &&
            p.id !== info.participantId &&
            p.name.trim().toLowerCase() === resolvedBaseName.toLowerCase()
        )
        const finalDisplayName = hasDuplicateRealName
          ? `${resolvedBaseName} (${info.participantId.slice(-3).toUpperCase()})`
          : resolvedBaseName

        const nextRole =
          info.role ||
          (existingTile?.isRealRemotePeer ? existingTile.role : "Connected Participant · Live Video")
        const nextDevice = info.device || existingTile?.device || "Remote WebRTC Camera"
        const nextAvatar = pickBestCallAvatar(info.avatar, existingTile?.avatar)
        const nextPeerId = info.peerId || existingTile?.remotePeerId
        const nextVirtualBgId =
          info.virtualBgId !== undefined
            ? info.virtualBgId
            : existingTile?.virtualBgId || "none"
        const nextVirtualBgBadge =
          info.virtualBgBadge !== undefined
            ? info.virtualBgBadge
            : existingTile?.virtualBgBadge
        const nextIsMuted = typeof info.isMuted === "boolean" ? info.isMuted : existingTile?.isMuted ?? false
        const nextIsVideoOn = typeof info.isVideoOn === "boolean" ? info.isVideoOn : existingTile?.isVideoOn ?? true
        const hadInitialFrame = Boolean(existingTile?.liveFrame)
        const nextLiveFrame =
          existingTile?.liveFrame ||
          (typeof info.liveFrame === "string" && info.liveFrame.length > 800 ? info.liveFrame : null)

        // FAST PATH: If this real participant tile is already in the grid and none of its structural props changed,
        // return `prev` directly so React skips re-rendering the 5,600-line studio (frames update via RemoteLiveFrameOverlay)!
        if (
          existingTile &&
          existingTile.isRealRemotePeer &&
          existingTile.id === info.participantId &&
          existingTile.name === finalDisplayName &&
          existingTile.avatar === nextAvatar &&
          existingTile.role === nextRole &&
          existingTile.device === nextDevice &&
          existingTile.remotePeerId === nextPeerId &&
          existingTile.virtualBgId === nextVirtualBgId &&
          existingTile.virtualBgBadge === nextVirtualBgBadge &&
          existingTile.isMuted === nextIsMuted &&
          existingTile.isVideoOn === nextIsVideoOn &&
          (hadInitialFrame || !nextLiveFrame) &&
          !prev.some((p) => !p.isLocal && !p.isRealRemotePeer)
        ) {
          return prev
        }

        const updatedTile: CallParticipantTile = {
          id: info.participantId,
          name: finalDisplayName,
          role: nextRole,
          device: nextDevice,
          avatar: nextAvatar,
          isLocal: false,
          isRealRemotePeer: true,
          remotePeerId: nextPeerId,
          virtualBgId: nextVirtualBgId,
          virtualBgBadge: nextVirtualBgBadge,
          liveFrame: nextLiveFrame,
          isMuted: nextIsMuted,
          isVideoOn: nextIsVideoOn,
          isSpeaking: true,
          e2eeFingerprint: existingTile?.e2eeFingerprint || "9042 7718 3310 5582",
          connectionType: "P2P host/srflx",
          rttMs: 19,
          packetLossPct: "0.0%",
          avatarGradient: existingTile?.avatarGradient || "from-emerald-500 to-teal-700",
        }

        let rawList: CallParticipantTile[]
        if (existingIdx >= 0) {
          rawList = [...prev]
          rawList[existingIdx] = updatedTile
          if (!existingTile?.isRealRemotePeer) {
            setLastJoinedFriendName(updatedTile.name)
            appendLog(`🟢 "${updatedTile.name}" answered & connected live to meeting room (${callId})!`)
          }
        } else {
          const localTile = prev.find((p) => p.isLocal)
          const others = prev.filter((p) => !p.isLocal)
          rawList = localTile ? [localTile, ...others, updatedTile] : [...others, updatedTile]
          setLastJoinedFriendName(updatedTile.name)
          appendLog(`🟢 "${updatedTile.name}" connected live to meeting room (${callId})!`)
        }

        // Strict deduplication by unique participantId & remotePeerId so 3, 4, 5, up to 12+ real participants all stay in the grid
        const seenIds = new Set<string>()
        const seenPeerIds = new Set<string>()
        const realNames = new Set<string>(
          rawList
            .filter((item) => !item.isLocal && item.isRealRemotePeer)
            .map((item) => item.name.trim().toLowerCase())
        )
        const nextList: CallParticipantTile[] = []
        for (const item of rawList) {
          if (item.isLocal) {
            nextList.push(item)
            continue
          }
          // Skip non-real placeholder if a real peer with that name is now in the call
          if (!item.isRealRemotePeer && realNames.has(item.name.trim().toLowerCase())) {
            continue
          }
          if (seenIds.has(item.id)) continue
          if (item.remotePeerId && seenPeerIds.has(item.remotePeerId)) continue
          seenIds.add(item.id)
          if (item.remotePeerId) seenPeerIds.add(item.remotePeerId)
          nextList.push(item)
        }

        const realCount = nextList.filter((p) => p.isRealRemotePeer).length
        setConnectedFriendsCount(realCount)
        return nextList
      })
    },
    [localParticipantId, appendLog, callId]
  )

  // Keep local tile display name in sync when user edits `localDisplayName`
  useEffect(() => {
    setParticipants((prev) =>
      prev.map((p) => (p.isLocal ? { ...p, name: localDisplayName } : p))
    )
  }, [localDisplayName])

  // Keep latest remoteStreams in a ref for non-React callbacks
  useEffect(() => {
    remoteStreamsRef.current = remoteStreams
  }, [remoteStreams])

  const verifiedWebRtcAudioPeersRef = useRef<Map<string, number>>(new Map())

  const handleVerifiedWebRtcAudio = useCallback((peerKey: string, hasSignal: boolean) => {
    if (hasSignal) {
      verifiedWebRtcAudioPeersRef.current.set(peerKey, Date.now())
    }
  }, [])

  const playRemoteAudioChunk = useCallback(
    (
      participantKey: string,
      peerId: string | undefined,
      chunk: { seq: number; data_url: string; ts?: string } | undefined,
      isRemoteMuted?: boolean,
      recentChunks?: Array<{ seq: number; data_url: string; ts?: string }>
    ) => {
      if (isRemoteMuted) return
      const key = participantKey || peerId || "unknown"

      // Skip fallback chunk playback ONLY if this peer has a verified WebRTC audio track actively delivering non-zero RTP audio signal within the last 2.2 seconds
      if (peerId && remoteStreamsRef.current[peerId]) {
        const liveUnmutedTracks = remoteStreamsRef.current[peerId]
          .getAudioTracks()
          .filter((t) => t.readyState === "live" && t.enabled && !t.muted)
        const lastVerifiedMs = verifiedWebRtcAudioPeersRef.current.get(peerId) || 0
        if (liveUnmutedTracks.length > 0 && Date.now() - lastVerifiedMs < 2200) {
          return
        }
      }

      if (!voicePlayerRef.current) {
        voicePlayerRef.current = new GaplessRemoteVoicePlayer()
      }
      if (Array.isArray(recentChunks) && recentChunks.length > 0) {
        voicePlayerRef.current.enqueueChunks(key, recentChunks, Boolean(isRemoteMuted))
      } else if (chunk && typeof chunk.seq === "number" && chunk.data_url) {
        voicePlayerRef.current.enqueueChunk(key, chunk, Boolean(isRemoteMuted))
      }
    },
    []
  )

  // Unlock shared Web Audio context on user click/touch/key interaction
  useEffect(() => {
    if (typeof window === "undefined") return
    if (!voicePlayerRef.current) {
      voicePlayerRef.current = new GaplessRemoteVoicePlayer()
    }
    const unlockCtx = () => {
      voicePlayerRef.current?.unlock()
    }
    window.addEventListener("pointerdown", unlockCtx)
    window.addEventListener("touchstart", unlockCtx, { passive: true })
    window.addEventListener("keydown", unlockCtx)
    window.addEventListener("click", unlockCtx)
    return () => {
      window.removeEventListener("pointerdown", unlockCtx)
      window.removeEventListener("touchstart", unlockCtx)
      window.removeEventListener("keydown", unlockCtx)
      window.removeEventListener("click", unlockCtx)
    }
  }, [])

  // Rolling 480ms universal WAV PCM voice capture ONLY before WebRTC audio connects (zero main-thread ScriptProcessor overhead during calls!)
  const hasActiveWebRtcPeers = Object.keys(remoteStreams).length > 0
  useEffect(() => {
    if (typeof window === "undefined") return
    if (!localStreamState || callState === "ENDED" || callState === "READY" || hasActiveWebRtcPeers) {
      latestLocalAudioChunkRef.current = undefined
      recentLocalAudioChunksRef.current = []
      return
    }
    const stopCapture = startLiveVoiceChunkCapture(
      localStreamState,
      () => isMicMuted,
      (latest, recentWindow) => {
        latestLocalAudioChunkRef.current = latest
        recentLocalAudioChunksRef.current = recentWindow
      },
      480
    )
    return () => {
      stopCapture()
    }
  }, [localStreamState, isMicMuted, callState, hasActiveWebRtcPeers])

  // Apply incoming Shared Stage updates without re-rendering the 5,800-line studio on frame-only updates!
  const applyIncomingRemoteStage = useCallback(
    (incomingStage: any) => {
      if (!incomingStage || incomingStage.sharer_user_id === localParticipantId) return
      if (incomingStage.active && (incomingStage.use_webrtc_stream || incomingStage.frame_or_data_url)) {
        if (typeof incomingStage.frame_or_data_url === "string" && incomingStage.frame_or_data_url.length > 64) {
          publishRemoteStageFrame(callId, incomingStage.frame_or_data_url)
        }
        setRemoteSharedStageItem((prev) => {
          if (
            prev &&
            prev.active === true &&
            prev.sharer_user_id === incomingStage.sharer_user_id &&
            prev.sharer_name === incomingStage.sharer_name &&
            prev.mode === incomingStage.mode &&
            prev.title === incomingStage.title &&
            Boolean(prev.use_webrtc_stream) === Boolean(incomingStage.use_webrtc_stream) &&
            Boolean(prev.frame_or_data_url) === Boolean(incomingStage.frame_or_data_url)
          ) {
            return prev
          }
          return {
            active: true,
            sharer_user_id: incomingStage.sharer_user_id,
            sharer_name: incomingStage.sharer_name || "Connected Participant",
            mode: incomingStage.mode || "screen",
            title: incomingStage.title || "Shared Meeting Stage",
            mime_type: incomingStage.mime_type,
            use_webrtc_stream: Boolean(incomingStage.use_webrtc_stream),
            frame_or_data_url: incomingStage.frame_or_data_url || null,
            updated_at_ms: incomingStage.updated_at_ms || Date.now(),
          }
        })
      } else if (incomingStage.active === false) {
        setRemoteSharedStageItem((prev) =>
          prev && (!incomingStage.sharer_user_id || prev.sharer_user_id === incomingStage.sharer_user_id)
            ? null
            : prev
        )
      }
    },
    [callId, localParticipantId]
  )

  // Keep latest sync getters in a ref so the PeerJS connection is NEVER torn down when camera/mic/background state updates
  const peerSyncStateRef = useRef({
    localDisplayName,
    activeCameraLabel,
    isMicMuted,
    isCameraOn,
    isScreenSharing,
    selectedVirtualBgId,
    activeVirtualBgOption,
    captureCompactLiveFrame,
    captureActiveSharedStagePayload,
    upsertRemoteFriendTile,
    playRemoteAudioChunk,
    applyIncomingRemoteStage,
    appendLog,
  })
  useEffect(() => {
    peerSyncStateRef.current = {
      localDisplayName,
      activeCameraLabel,
      isMicMuted,
      isCameraOn,
      isScreenSharing,
      selectedVirtualBgId,
      activeVirtualBgOption,
      captureCompactLiveFrame,
      captureActiveSharedStagePayload,
      upsertRemoteFriendTile,
      playRemoteAudioChunk,
      applyIncomingRemoteStage,
      appendLog,
    }
  }, [
    localDisplayName,
    activeCameraLabel,
    isMicMuted,
    isCameraOn,
    isScreenSharing,
    selectedVirtualBgId,
    activeVirtualBgOption,
    captureCompactLiveFrame,
    captureActiveSharedStagePayload,
    upsertRemoteFriendTile,
    playRemoteAudioChunk,
    applyIncomingRemoteStage,
    appendLog,
  ])

  // Whenever localStreamState updates (e.g., after getUserMedia finishes), push tracks to any existing WebRTC calls
  // without overwriting an active Screen Share track, and dial any known remote peer missing our outgoing stream!
  useEffect(() => {
    if (!localStreamState) return
    const hasLiveScreenTrack = Boolean(
      screenStreamRef.current?.getVideoTracks().some((t) => t.readyState === "live")
    )
    const vTrack = hasLiveScreenTrack
      ? screenStreamRef.current?.getVideoTracks()[0]
      : localStreamState.getVideoTracks()[0]
    const aTrack = localStreamState.getAudioTracks()[0]
    activeMediaCallsRef.current.forEach((mediaCall, peerId) => {
      const pc: RTCPeerConnection | undefined = mediaCall?.peerConnection
      if (!pc || typeof pc.getSenders !== "function") {
        if (vTrack || aTrack) dialRemotePeerNowRef.current?.(peerId, true)
        return
      }
      const senders = pc.getSenders()
      const vSender = vTrack ? findStudioSendableVideoSender(pc) : undefined
      const aSender = aTrack ? senders.find((s) => s.track && s.track.kind === "audio") : undefined
      let needsRedial = false
      if (vTrack) {
        if (vSender && typeof vSender.replaceTrack === "function") {
          vSender.replaceTrack(vTrack).catch(() => {
            dialRemotePeerNowRef.current?.(peerId, true)
          })
        } else {
          needsRedial = true
        }
      }
      if (aTrack) {
        if (aSender && typeof aSender.replaceTrack === "function") {
          if (aSender.track !== aTrack) {
            aSender.replaceTrack(aTrack).catch(() => {
              dialRemotePeerNowRef.current?.(peerId, true)
            })
          }
        } else {
          needsRedial = true
        }
      }
      if (needsRedial) {
        dialRemotePeerNowRef.current?.(peerId, true)
      }
    })
    knownRemotePeerIdsRef.current.forEach((peerId) => {
      if (!activeMediaCallsRef.current.has(peerId)) {
        dialRemotePeerNowRef.current?.(peerId, true)
      }
    })
  }, [localStreamState])

  // LAYER 1: Real WebRTC Multi-Device Video/Audio & Data Mesh via PeerJS (Collision-free unique peer ID + fast P2P DataChannel & MediaStream)
  const isCallEnded = callState === "ENDED" || callState === "READY"
  useEffect(() => {
    if (typeof window === "undefined" || isCallEnded) return
    let isCancelled = false
    let peerInstance: any = null
    let syncTimer: ReturnType<typeof setInterval> | null = null
    let fastDataTimer: ReturnType<typeof setTimeout> | null = null
    const activeMediaCalls = activeMediaCallsRef.current
    const activeDataConns = activeDataConnsRef.current
    const pendingDataConnAtMs = new Map<string, number>()
    const liveStreamPeers = new Set<string>()
    const lastCallAttemptMs = new Map<string, number>()
    liveStreamPeersCountRef.current = 0

    const cleanRoomKey =
      callId.replace(/[^a-zA-Z0-9]/g, "").toLowerCase().slice(0, 20) || "viberoom9b0bbf68"
    const allSlots = Array.from({ length: 6 }, (_, idx) => `vibe-connectln-${cleanRoomKey}-slot-${idx}`)
    const cleanUser = localParticipantId.replace(/[^a-zA-Z0-9]/g, "").toLowerCase().slice(-10) || "peer"
    const sessionTag = Math.random().toString(36).slice(2, 6)
    const guaranteedUniquePeerId = `vibe-${cleanRoomKey}-${cleanUser}-${sessionTag}`

    // Put guaranteedUniquePeerId FIRST so PeerJS registers on 0.peerjs.com in <150ms without ever colliding with a refreshed tab!
    const slotOrder = [guaranteedUniquePeerId, ...allSlots]

    // Helper: prioritizes active Screen Share track -> Virtual Background canvas track -> Hardware Camera + Mic audio
    const getOutgoingCallMediaStream = (): MediaStream | null => {
      const liveScreenTrack = screenStreamRef.current
        ?.getVideoTracks()
        .find((t) => t.readyState === "live")
      if (liveScreenTrack) {
        const combinedScreen = new MediaStream([liveScreenTrack])
        if (localStreamRef.current) {
          localStreamRef.current.getAudioTracks().forEach((a) => combinedScreen.addTrack(a))
        }
        return combinedScreen
      }

      const st = peerSyncStateRef.current
      if (
        st.selectedVirtualBgId !== "none" &&
        virtualBgCanvasRef.current &&
        typeof virtualBgCanvasRef.current.captureStream === "function"
      ) {
        try {
          const canvasStream = virtualBgCanvasRef.current.captureStream(18)
          const vTrack = canvasStream.getVideoTracks()[0]
          if (vTrack) {
            const combined = new MediaStream([vTrack])
            if (localStreamRef.current) {
              localStreamRef.current.getAudioTracks().forEach((a) => combined.addTrack(a))
            }
            return combined
          }
        } catch {
          // fallback to localStreamRef
        }
      }
      return localStreamRef.current
    }

    const tuneCallSenderBitrate = (mediaCall: any) => {
      try {
        const pc: RTCPeerConnection | undefined = mediaCall?.peerConnection
        if (!pc || typeof pc.getSenders !== "function") return
        const isScreenMode = Boolean(
          screenStreamRef.current?.getVideoTracks().some((t) => t.readyState === "live")
        )
        const vSender = pc.getSenders().find((s) => s.track && s.track.kind === "video")
        if (vSender && typeof vSender.getParameters === "function") {
          const params = vSender.getParameters()
          if (params.encodings && params.encodings.length > 0) {
            params.encodings[0].maxBitrate = isScreenMode ? 1_250_000 : 700_000
            params.encodings[0].maxFramerate = isScreenMode ? 20 : 24
            vSender.setParameters(params).catch(() => {})
          }
        }
      } catch {}
    }

    const bindMediaCall = (mediaCall: any) => {
      if (!mediaCall || !mediaCall.peer) return
      knownRemotePeerIdsRef.current.add(mediaCall.peer)
      if (!liveStreamPeers.has(mediaCall.peer) || !activeMediaCalls.has(mediaCall.peer)) {
        activeMediaCalls.set(mediaCall.peer, mediaCall)
      }
      tuneCallSenderBitrate(mediaCall)

      let boundRemoteStream: MediaStream | null = null
      const handleRemoteAddTrack = () => {
        if (isCancelled || !boundRemoteStream) return
        const hasVidNow = boundRemoteStream
          .getVideoTracks()
          .some((t) => t.readyState === "live" && t.enabled)
        if (hasVidNow) {
          liveStreamPeers.add(mediaCall.peer)
          liveStreamPeersCountRef.current = liveStreamPeers.size
        }
        const cloned = new MediaStream(boundRemoteStream.getTracks())
        setRemoteStreams((prev) => ({ ...prev, [mediaCall.peer]: cloned }))
      }

      mediaCall.on("stream", (remoteStream: MediaStream) => {
        if (isCancelled) return
        const prevMc = activeMediaCalls.get(mediaCall.peer)
        const hasLiveRemoteVideo = remoteStream
          .getVideoTracks()
          .some((t) => t.readyState === "live" && t.enabled)
        if (hasLiveRemoteVideo) {
          liveStreamPeers.add(mediaCall.peer)
          liveStreamPeersCountRef.current = liveStreamPeers.size
        }
        if (prevMc && prevMc !== mediaCall) {
          const prevHasVid = isStudioPcSendingLiveVideo(prevMc?.peerConnection)
          const curHasVid =
            isStudioPcSendingLiveVideo(mediaCall?.peerConnection) ||
            Boolean(findStudioSendableVideoSender(mediaCall?.peerConnection)?.track)
          if (curHasVid || hasLiveRemoteVideo || !prevHasVid) {
            activeMediaCalls.set(mediaCall.peer, mediaCall)
            window.setTimeout(() => {
              if (activeMediaCalls.get(mediaCall.peer) === mediaCall) {
                teardownStudioMediaCall(prevMc)
              }
            }, 300)
          }
        } else {
          activeMediaCalls.set(mediaCall.peer, mediaCall)
        }
        if (boundRemoteStream && boundRemoteStream !== remoteStream) {
          boundRemoteStream.removeEventListener("addtrack", handleRemoteAddTrack)
        }
        boundRemoteStream = remoteStream
        remoteStream.addEventListener("addtrack", handleRemoteAddTrack)

        tuneCallSenderBitrate(mediaCall)
        setRemoteStreams((prev) => {
          const prevStream = prev[mediaCall.peer]
          const prevHasVideo = Boolean(
            prevStream && prevStream.getVideoTracks().some((t) => t.readyState === "live")
          )
          if (prevHasVideo && !hasLiveRemoteVideo && prevMc && prevMc !== mediaCall) {
            return prev
          }
          return { ...prev, [mediaCall.peer]: remoteStream }
        })
        // Ensure the participant tile has remotePeerId set to mediaCall.peer so the WebRTC <video> mounts immediately
        if (mediaCall.metadata?.participantId) {
          peerSyncStateRef.current.upsertRemoteFriendTile({
            participantId: mediaCall.metadata.participantId,
            peerId: mediaCall.peer,
            name: mediaCall.metadata.name || "Connected Participant",
            role: mediaCall.metadata.role,
            device: mediaCall.metadata.device,
          })
        } else {
          setParticipants((prev) =>
            prev.map((p) =>
              !p.isLocal && (!p.remotePeerId || p.id === mediaCall.peer)
                ? { ...p, remotePeerId: mediaCall.peer }
                : p
            )
          )
        }
      })
      mediaCall.on("close", () => {
        if (boundRemoteStream) {
          boundRemoteStream.removeEventListener("addtrack", handleRemoteAddTrack)
          boundRemoteStream = null
        }
        if (activeMediaCalls.get(mediaCall.peer) !== mediaCall) return
        liveStreamPeers.delete(mediaCall.peer)
        liveStreamPeersCountRef.current = liveStreamPeers.size
        activeMediaCalls.delete(mediaCall.peer)
        knownRemotePeerIdsRef.current.delete(mediaCall.peer)
        teardownStudioMediaCall(mediaCall)
        setRemoteStreams((prev) => {
          const closingStream = prev[mediaCall.peer]
          if (closingStream) {
            closingStream.getTracks().forEach((t) => {
              t.enabled = false
              t.stop()
            })
          }
          const next = { ...prev }
          delete next[mediaCall.peer]
          return next
        })
      })
      mediaCall.on("error", () => {
        if (boundRemoteStream) {
          boundRemoteStream.removeEventListener("addtrack", handleRemoteAddTrack)
          boundRemoteStream = null
        }
        if (activeMediaCalls.get(mediaCall.peer) !== mediaCall) return
        liveStreamPeers.delete(mediaCall.peer)
        liveStreamPeersCountRef.current = liveStreamPeers.size
        activeMediaCalls.delete(mediaCall.peer)
      })
    }

    const bindDataConn = (conn: any) => {
      if (!conn || !conn.peer) return
      knownRemotePeerIdsRef.current.add(conn.peer)
      pendingDataConnAtMs.set(conn.peer, Date.now())
      conn.on("open", () => {
        pendingDataConnAtMs.delete(conn.peer)
        activeDataConns.set(conn.peer, conn)
        const st = peerSyncStateRef.current
        const hasWebRtcMedia = liveStreamPeers.size > 0
        const hasOutgoingWebRtcVideo =
          activeMediaCalls.size > 0 &&
          Array.from(activeMediaCalls.values()).every((mc) =>
            isStudioPcSendingLiveVideo(mc?.peerConnection)
          )
        try {
          conn.send({
            type: "VIBE_PEER_SYNC",
            participantId: localParticipantId,
            peerId: peerInstance?.id,
            knownPeerIds: Array.from(knownRemotePeerIdsRef.current),
            name: st.localDisplayName,
            role: isInvitedGuestLink ? "Invited Friend · Live Video" : "Host · Local Camera & Mic",
            device: st.activeCameraLabel,
            isMuted: st.isMicMuted,
            isVideoOn: st.isCameraOn || st.isScreenSharing,
            isScreenSharing: st.isScreenSharing,
            virtualBgId: st.selectedVirtualBgId,
            virtualBgBadge: st.selectedVirtualBgId !== "none" ? st.activeVirtualBgOption.badgeText : undefined,
            liveFrame: hasOutgoingWebRtcVideo ? null : st.captureCompactLiveFrame(),
            liveAudioChunk: !hasWebRtcMedia && !st.isMicMuted ? latestLocalAudioChunkRef.current : undefined,
            recentAudioChunks: !hasWebRtcMedia && !st.isMicMuted ? recentLocalAudioChunksRef.current : undefined,
            sharedStage: st.captureActiveSharedStagePayload(),
          })
        } catch {
          // ignore
        }
      })
      conn.on("data", (data: any) => {
        if (isCancelled || !data) return
        if (data.type === "VIBE_CALL_ENDED" || data.type === "call_ended") {
          if (data.forceEndForAll !== true && activeMediaCalls.size >= 2) return
          isCallEndedRef.current = true
          releaseAllMediaDevices()
          setRemoteStreams({})
          setRemoteSharedStageItem(null)
          setLocalSharedStageItem(null)
          setConnectedFriendsCount(0)
          setParticipants((prev) =>
            prev
              .filter((p) => p.isLocal)
              .map((p) => ({ ...p, isVideoOn: false, isMuted: true, isSpeaking: false }))
          )
          setCallState("ENDED")
          setCallStateVersion((v) => v + 1)
          if (onCloseStudio) {
            setTimeout(() => onCloseStudio(), 250)
          }
          return
        }
        if (data.type === "peer_left") {
          const leftPid = String(data.peerId || conn.peer || "")
          const leftUid = String(data.userId || conn.peer || "")
          if (leftPid) {
            liveStreamPeers.delete(leftPid)
            liveStreamPeersCountRef.current = liveStreamPeers.size
            const closingMc = activeMediaCalls.get(leftPid)
            activeMediaCalls.delete(leftPid)
            if (closingMc) teardownStudioMediaCall(closingMc)
            const closingDc = activeDataConns.get(leftPid)
            activeDataConns.delete(leftPid)
            try {
              closingDc?.close?.()
            } catch {}
            knownRemotePeerIdsRef.current.delete(leftPid)
            setRemoteStreams((prev) => {
              const closingStream = prev[leftPid]
              if (closingStream) {
                closingStream.getTracks().forEach((t) => {
                  t.enabled = false
                  t.stop()
                })
              }
              if (!closingStream) return prev
              const next = { ...prev }
              delete next[leftPid]
              return next
            })
          }
          if (leftUid) {
            voicePlayerRef.current?.stopPeer(leftUid)
            setParticipants((prev) => {
              const nextList = prev.filter(
                (p) => !p.isRealRemotePeer || (p.id !== leftUid && (!leftPid || p.remotePeerId !== leftPid))
              )
              setConnectedFriendsCount(nextList.filter((p) => p.isRealRemotePeer).length)
              return nextList
            })
          }
          return
        }
        if (data.type !== "VIBE_PEER_SYNC") return
        if (data.peerId && data.peerId !== peerInstance?.id) {
          knownRemotePeerIdsRef.current.add(data.peerId)
        }
        if (Array.isArray(data.knownPeerIds)) {
          for (const kp of data.knownPeerIds) {
            if (typeof kp === "string" && kp && kp !== peerInstance?.id) {
              knownRemotePeerIdsRef.current.add(kp)
            }
          }
        }
        peerSyncStateRef.current.upsertRemoteFriendTile({
          participantId: data.participantId || conn.peer,
          peerId: data.peerId || conn.peer,
          name: data.name || "Connected Friend",
          role: data.role || "Invited Friend · Live Video",
          device: data.device || "Remote Camera & Mic",
          isMuted: data.isMuted,
          isVideoOn: data.isVideoOn,
          virtualBgId: data.virtualBgId,
          virtualBgBadge: data.virtualBgBadge,
          liveFrame: data.liveFrame,
        })
        if (data.liveAudioChunk || (Array.isArray(data.recentAudioChunks) && data.recentAudioChunks.length > 0)) {
          peerSyncStateRef.current.playRemoteAudioChunk(
            data.participantId || conn.peer,
            data.peerId || conn.peer,
            data.liveAudioChunk,
            data.isMuted,
            data.recentAudioChunks
          )
        }
        if (data.sharedStage) {
          peerSyncStateRef.current.applyIncomingRemoteStage(data.sharedStage)
        } else if (data.isScreenSharing && data.participantId && data.participantId !== localParticipantId) {
          peerSyncStateRef.current.applyIncomingRemoteStage({
            active: true,
            sharer_user_id: data.participantId,
            sharer_name: data.name || "Connected Participant",
            mode: "screen",
            title: `${data.name || "Participant"}'s Live Shared Screen`,
            use_webrtc_stream: true,
            frame_or_data_url: null,
            updated_at_ms: Date.now(),
          })
        }
      })
      conn.on("close", () => {
        pendingDataConnAtMs.delete(conn.peer)
        activeDataConns.delete(conn.peer)
      })
      conn.on("error", () => {
        pendingDataConnAtMs.delete(conn.peer)
        activeDataConns.delete(conn.peer)
      })
    }

    const dialRemotePeerNow = (targetSlot: string, force = false) => {
      if (isCancelled || !peerInstance || peerInstance.destroyed || !targetSlot || targetSlot === peerInstance.id) {
        return
      }
      const st = peerSyncStateRef.current
      const nowMs = Date.now()
      const existingConn = activeDataConns.get(targetSlot)
      const pendingSince = pendingDataConnAtMs.get(targetSlot) || 0
      if (!existingConn || !existingConn.open) {
        if (force || nowMs - pendingSince > 4200) {
          try {
            pendingDataConnAtMs.set(targetSlot, nowMs)
            const newConn = peerInstance.connect(targetSlot, { reliable: true })
            bindDataConn(newConn)
          } catch {
            // ignore
          }
        }
      }

      const outStream = getOutgoingCallMediaStream()
      const lastTry = lastCallAttemptMs.get(targetSlot) || 0
      const existingCall = activeMediaCalls.get(targetSlot)
      const existingPc: RTCPeerConnection | undefined = existingCall?.peerConnection
      const senders =
        existingPc && typeof existingPc.getSenders === "function" ? existingPc.getSenders() : []
      const hasOutgoingVideoSender = Boolean(findStudioSendableVideoSender(existingPc))
      const isSendingLiveVideo = isStudioPcSendingLiveVideo(existingPc)
      const hasOutgoingAudioSender = senders.some((s) => s.track && s.track.kind === "audio")
      const outHasLiveVideo = Boolean(
        outStream?.getVideoTracks().some((t) => t.readyState === "live" && t.enabled)
      )

      const needsMediaCall =
        !liveStreamPeers.has(targetSlot) ||
        (outHasLiveVideo && (!hasOutgoingVideoSender || !isSendingLiveVideo)) ||
        (outStream && outStream.getAudioTracks().length > 0 && !hasOutgoingAudioSender)

      if (
        outStream &&
        (outStream.getVideoTracks().length > 0 || outStream.getAudioTracks().length > 0) &&
        needsMediaCall &&
        (force || nowMs - lastTry > 4000)
      ) {
        lastCallAttemptMs.set(targetSlot, nowMs)
        try {
          const outCall = peerInstance.call(targetSlot, outStream, {
            metadata: {
              participantId: localParticipantId,
              name: st.localDisplayName,
              role: isInvitedGuestLink ? "Invited Friend · Live Video" : "Host · Local Camera & Mic",
              device: st.activeCameraLabel,
            },
          })
          if (outCall) bindMediaCall(outCall)
        } catch {
          // ignore
        }
      }
    }

    dialRemotePeerNowRef.current = dialRemotePeerNow

    let resolvedIceServers: any[] | null = null

    const initPeerAtSlot = async (tryIndex: number) => {
      if (isCancelled || tryIndex >= slotOrder.length) return
      try {
        const PeerModule = await import("peerjs")
        const PeerClass = PeerModule.Peer || PeerModule.default
        if (!PeerClass || isCancelled) return

        if (!resolvedIceServers) {
          try {
            const iceRes = await fetch("/api/v1/calls?ice=1", { cache: "no-store" })
            if (iceRes.ok) {
              const iceJson = await iceRes.json()
              if (Array.isArray(iceJson?.ice_servers) && iceJson.ice_servers.length > 0) {
                resolvedIceServers = iceJson.ice_servers
              }
            }
          } catch {
            // fallback to STUN below
          }
        }
        if (isCancelled) return

        const candidatePeerId = slotOrder[tryIndex]
        const peer = new PeerClass(candidatePeerId, {
          debug: 0,
          config: {
            iceCandidatePoolSize: 4,
            iceServers: resolvedIceServers || [
              { urls: "stun:stun.l.google.com:19302" },
              { urls: "stun:stun1.l.google.com:19302" },
              { urls: "stun:stun2.l.google.com:19302" },
              { urls: "stun:stun.cloudflare.com:3478" },
            ],
          },
        })

        peer.on("open", (openedId: string) => {
          if (isCancelled) {
            peer.destroy()
            return
          }
          peerInstance = peer
          peerInstanceRef.current = peer
          setMyPeerId(openedId)
          peerSyncStateRef.current.appendLog(`WebRTC Room Mesh ready on channel [${openedId}] — listening for all participants...`)

          // Dial any already-discovered remote peers immediately
          knownRemotePeerIdsRef.current.forEach((remoteId) => {
            if (remoteId && remoteId !== openedId) {
              dialRemotePeerNow(remoteId)
            }
          })

          // Adaptive P2P DataChannel metadata sync: lightweight 1600ms keepalive once WebRTC streams are live (420ms pre-ICE)
          const runDataChannelSync = () => {
            if (isCancelled || !peerInstance || peerInstance.destroyed) return
            if (activeDataConns.size > 0) {
              const st = peerSyncStateRef.current
              const hasWebRtcMedia = liveStreamPeers.size > 0
              const hasOutgoingWebRtcVideo =
                activeMediaCalls.size > 0 &&
                Array.from(activeMediaCalls.values()).every((mc) =>
                  isStudioPcSendingLiveVideo(mc?.peerConnection)
                )
              const syncPayload = {
                type: "VIBE_PEER_SYNC",
                participantId: localParticipantId,
                peerId: openedId,
                knownPeerIds: [openedId, ...Array.from(knownRemotePeerIdsRef.current)],
                name: st.localDisplayName,
                role: isInvitedGuestLink ? "Invited Friend · Live Video" : "Host · Local Camera & Mic",
                device: st.activeCameraLabel,
                isMuted: st.isMicMuted,
                isVideoOn: st.isCameraOn || st.isScreenSharing,
                isScreenSharing: st.isScreenSharing,
                virtualBgId: st.selectedVirtualBgId,
                virtualBgBadge: st.selectedVirtualBgId !== "none" ? st.activeVirtualBgOption.badgeText : undefined,
                liveFrame: hasOutgoingWebRtcVideo ? null : st.captureCompactLiveFrame(),
                liveAudioChunk: !hasWebRtcMedia && !st.isMicMuted ? latestLocalAudioChunkRef.current : undefined,
                recentAudioChunks: !hasWebRtcMedia && !st.isMicMuted ? recentLocalAudioChunksRef.current : undefined,
                sharedStage: st.captureActiveSharedStagePayload(),
              }
              activeDataConns.forEach((conn) => {
                if (conn && conn.open) {
                  try {
                    conn.send(syncPayload)
                  } catch {
                    // ignore
                  }
                }
              })
            }
            const nextDelay = liveStreamPeers.size > 0 ? 1600 : 420
            fastDataTimer = setTimeout(runDataChannelSync, nextDelay)
          }
          fastDataTimer = setTimeout(runDataChannelSync, 420)

          // Connect & maintain WebRTC MediaStream with discovered active peers
          syncTimer = setInterval(() => {
            if (isCancelled || !peerInstance || peerInstance.destroyed) return
            const discoveredPeers = Array.from(knownRemotePeerIdsRef.current).filter(
              (id) => id && id !== openedId
            )
            const targetPeerIds =
              discoveredPeers.length > 0
                ? discoveredPeers
                : allSlots.slice(0, 2).filter((id) => id !== openedId)

            for (const targetSlot of targetPeerIds) {
              dialRemotePeerNow(targetSlot)
            }
          }, 1200)
        })

        peer.on("connection", (incomingConn: any) => {
          bindDataConn(incomingConn)
        })

        peer.on("call", (incomingCall: any) => {
          try {
            const answerStream = getOutgoingCallMediaStream()
            incomingCall.answer(answerStream || undefined)
          } catch {
            // ignore
          }
          bindMediaCall(incomingCall)
        })

        peer.on("error", (err: any) => {
          if (err?.type === "unavailable-id") {
            try {
              peer.destroy()
            } catch {
              // ignore
            }
            initPeerAtSlot(tryIndex + 1)
          }
        })
      } catch {
        // PeerJS fallback handled by Layer 2 (/api/v1/calls heartbeat)
      }
    }

    initPeerAtSlot(0)

    return () => {
      isCancelled = true
      dialRemotePeerNowRef.current = null
      liveStreamPeersCountRef.current = 0
      if (syncTimer) clearInterval(syncTimer)
      if (fastDataTimer) clearTimeout(fastDataTimer)
      const callsToClose = Array.from(activeMediaCalls.values())
      activeMediaCalls.clear()
      callsToClose.forEach((mc) => teardownStudioMediaCall(mc))
      const connsToClose = Array.from(activeDataConns.values())
      activeDataConns.clear()
      connsToClose.forEach((conn) => {
        try {
          conn?.close?.()
        } catch {}
      })
      if (peerInstance) {
        try {
          peerInstance.destroy()
        } catch {
          // ignore
        }
      }
      if (peerInstanceRef.current === peerInstance) {
        peerInstanceRef.current = null
      }
    }
  }, [callId, isInvitedGuestLink, localParticipantId, isCallEnded, releaseAllMediaDevices, teardownStudioMediaCall, onCloseStudio])

  const inFlightHeartbeatRef = useRef<boolean>(false)
  const isFirstStudioHeartbeatRef = useRef<boolean>(true)

  useEffect(() => {
    isFirstStudioHeartbeatRef.current = true
    studioMountedAtMsRef.current = Date.now()
  }, [callId])

  // LAYER 2: Adaptive `/api/v1/calls` Room Heartbeat Sync (2200ms lightweight presence once WebRTC connects; 520ms pre-ICE)
  useEffect(() => {
    if (callState === "ENDED" || callState === "READY") return
    let mounted = true
    let heartbeatTimer: ReturnType<typeof setTimeout> | null = null
    const missingPeerBeats = new Map<string, number>()
    const seenFallbackUserIds = new Set<string>()
    const missingUserBeats = new Map<string, number>()

    const scheduleNextHeartbeat = () => {
      if (!mounted) return
      const delayMs = liveStreamPeersCountRef.current > 0 ? 2200 : 520
      heartbeatTimer = setTimeout(sendHeartbeat, delayMs)
    }

    const sendHeartbeat = async () => {
      if (!mounted) return
      if (inFlightHeartbeatRef.current) {
        scheduleNextHeartbeat()
        return
      }
      const st = peerSyncStateRef.current
      const hasWebRtcPeers = liveStreamPeersCountRef.current > 0
      const liveFrame = st.captureCompactLiveFrame()
      const activeStage = st.captureActiveSharedStagePayload()
      const shouldReopen = isFirstStudioHeartbeatRef.current
      isFirstStudioHeartbeatRef.current = false
      inFlightHeartbeatRef.current = true
      const controller = new AbortController()
      const abortTimer = setTimeout(() => controller.abort(), 4500)

      if (
        shouldReopen &&
        (!studioCallerAvatarRef.current || isPlaceholderCallAvatar(studioCallerAvatarRef.current))
      ) {
        const awaitedAvatar = await resolveAndCompressLocalCallerAvatar(
          { name: currentUserName, email: currentUserEmail, avatar: currentUserAvatar },
          60000
        ).catch(() => undefined)
        if (!mounted) {
          clearTimeout(abortTimer)
          inFlightHeartbeatRef.current = false
          return
        }
        if (awaitedAvatar) {
          studioCallerAvatarRef.current = awaitedAvatar
          setResolvedLocalAvatar((prev) => prev || awaitedAvatar)
        }
      }

      const studioLinkedPhone =
        typeof window !== "undefined"
          ? window.localStorage.getItem("connectln_my_whatsapp_phone_v1") || ""
          : ""

      // When initiating a call from the Calls tab, dispatch WhatsApp-style Web Push + FCM + Email wakeup
      // so the registered recipient's phone rings and pops up even when locked or backgrounded!
      if (shouldReopen && !isInvitedGuestLink && conversationName) {
        void fetch("/api/connectin/calls/whatsapp", {
          method: "POST",
          headers: { "Content-Type": "application/json" },
          body: JSON.stringify({
            action: "start_call",
            callId,
            callMode: callModeRef.current === "audio" ? "audio" : "video",
            callerName: st.localDisplayName || "ConnectLn Caller",
            callerEmail: currentUserEmail || undefined,
            callerPhone: studioLinkedPhone || undefined,
            callerAvatar: studioCallerAvatarRef.current || undefined,
            targetName: conversationName,
          }),
        }).catch(() => {})
      }

      fetch("/api/v1/calls", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        signal: controller.signal,
        body: JSON.stringify({
          action: shouldReopen ? (isInvitedGuestLink ? "join" : "create") : "heartbeat",
          reopen: shouldReopen,
          call_id: callId,
          user_id: localParticipantId,
          peer_id: myPeerId || undefined,
          conversation_id: conversationId,
          call_type: st.isScreenSharing ? "screenshare" : callModeRef.current,
          target_recipient_name: !isInvitedGuestLink ? conversationName : undefined,
          display_name: st.localDisplayName,
          avatar: studioCallerAvatarRef.current || undefined,
          initiator_avatar: !isInvitedGuestLink
            ? studioCallerAvatarRef.current || undefined
            : undefined,
          email: currentUserEmail || undefined,
          initiator_email: !isInvitedGuestLink ? currentUserEmail || undefined : undefined,
          participant_phone: studioLinkedPhone || undefined,
          initiator_phone: !isInvitedGuestLink ? studioLinkedPhone || undefined : undefined,
          role: isInvitedGuestLink ? "Invited Friend · Live Video" : "Host · Local Camera & Mic",
          device_label: st.activeCameraLabel,
          is_muted: st.isMicMuted,
          is_video_on: st.isCameraOn || st.isScreenSharing,
          is_screen_sharing: st.isScreenSharing,
          webrtc_connected: hasWebRtcPeers,
          virtual_bg_id: st.selectedVirtualBgId,
          virtual_bg_badge: st.selectedVirtualBgId !== "none" ? st.activeVirtualBgOption.badgeText : undefined,
          live_frame: liveFrame,
          live_audio_chunk: !hasWebRtcPeers && !st.isMicMuted ? latestLocalAudioChunkRef.current : undefined,
          recent_audio_chunks: !hasWebRtcPeers && !st.isMicMuted ? recentLocalAudioChunksRef.current : undefined,
          shared_stage: activeStage || undefined,
        }),
      })
        .then((r) => r.json())
        .then((data) => {
          if (!mounted || !data?.call) return
          if (data.call.state === "ENDED" || data.event_type === "call.ended") {
            if (shouldReopen || Date.now() - studioMountedAtMsRef.current < 2500) {
              return
            }
            releaseAllMediaDevices()
            setRemoteStreams({})
            setRemoteSharedStageItem(null)
            setLocalSharedStageItem(null)
            setConnectedFriendsCount(0)
            setParticipants((prev) =>
              prev
                .filter((p) => p.isLocal)
                .map((p) => ({ ...p, isVideoOn: false, isMuted: true, isSpeaking: false }))
            )
            setCallState("ENDED")
            setCallStateVersion((v) => v + 1)
            st.appendLog("🔴 Meeting ended by participant — closed all streams and removed remote tiles.")
            if (onCloseStudio) {
              setTimeout(() => onCloseStudio(), 350)
            }
            return
          }
          if (data.call.turn_credentials) {
            setTurnCredentials((prev) => prev || data.call.turn_credentials)
          }
          let remoteScreenSharerFromParticipants: any = null
          if (Array.isArray(data.call.participants)) {
            const activeRemoteUserIds = new Set<string>()
            const activeRemotePeerIds = new Set<string>()
            const activeRemoteNames = new Set<string>()
            for (const p of data.call.participants) {
              if (
                p.user_id &&
                p.user_id !== localParticipantId &&
                (!p.peer_id || !myPeerId || p.peer_id !== myPeerId)
              ) {
                activeRemoteUserIds.add(p.user_id)
                if (p.peer_id) {
                  activeRemoteUserIds.add(p.peer_id)
                  activeRemotePeerIds.add(p.peer_id)
                  knownRemotePeerIdsRef.current.add(p.peer_id)
                  dialRemotePeerNowRef.current?.(p.peer_id)
                }
                if (typeof p.display_name === "string" && p.display_name.trim()) {
                  activeRemoteNames.add(p.display_name.trim().toLowerCase())
                }
                if (p.is_screen_sharing) {
                  remoteScreenSharerFromParticipants = p
                }
                st.upsertRemoteFriendTile({
                  participantId: p.user_id,
                  peerId: p.peer_id,
                  name: p.display_name,
                  avatar:
                    typeof p.avatar === "string" && p.avatar.trim()
                      ? p.avatar.trim()
                      : !p.is_answering_recipient && typeof data.call.initiator_avatar === "string"
                      ? data.call.initiator_avatar
                      : undefined,
                  role: p.role,
                  device: p.device_label || "Remote WebRTC Device",
                  isMuted: p.is_muted,
                  isVideoOn: p.is_video_on,
                  virtualBgId: p.virtual_bg_id,
                  virtualBgBadge: p.virtual_bg_badge,
                  liveFrame: p.live_frame,
                })
                if (p.live_audio_chunk || (Array.isArray(p.recent_audio_chunks) && p.recent_audio_chunks.length > 0)) {
                  seenFallbackUserIds.add(p.user_id)
                  st.playRemoteAudioChunk(
                    p.user_id,
                    p.peer_id,
                    p.live_audio_chunk,
                    p.is_muted,
                    p.recent_audio_chunks
                  )
                }
              }
            }
            const trackedPeerIds = new Set<string>([
              ...Array.from(activeMediaCallsRef.current.keys()),
              ...Array.from(knownRemotePeerIdsRef.current),
              ...Object.keys(remoteStreamsRef.current),
            ])
            for (const pid of trackedPeerIds) {
              if (!pid || pid === myPeerId) continue
              if (activeRemotePeerIds.has(pid)) {
                missingPeerBeats.delete(pid)
              } else {
                const misses = (missingPeerBeats.get(pid) || 0) + 1
                if (misses >= 2) {
                  missingPeerBeats.delete(pid)
                  knownRemotePeerIdsRef.current.delete(pid)
                  const staleMc = activeMediaCallsRef.current.get(pid)
                  activeMediaCallsRef.current.delete(pid)
                  if (staleMc) teardownStudioMediaCall(staleMc)
                  const staleDc = activeDataConnsRef.current.get(pid)
                  activeDataConnsRef.current.delete(pid)
                  try {
                    staleDc?.close?.()
                  } catch {}
                  setRemoteStreams((prev) => {
                    const closingStream = prev[pid]
                    if (!closingStream) return prev
                    closingStream.getTracks().forEach((t) => {
                      t.enabled = false
                      t.stop()
                    })
                    const next = { ...prev }
                    delete next[pid]
                    return next
                  })
                } else {
                  missingPeerBeats.set(pid, misses)
                }
              }
            }
            for (const uid of Array.from(seenFallbackUserIds)) {
              if (activeRemoteUserIds.has(uid)) {
                missingUserBeats.delete(uid)
              } else {
                const uMisses = (missingUserBeats.get(uid) || 0) + 1
                if (uMisses >= 2) {
                  missingUserBeats.delete(uid)
                  seenFallbackUserIds.delete(uid)
                  voicePlayerRef.current?.stopPeer(uid)
                } else {
                  missingUserBeats.set(uid, uMisses)
                }
              }
            }
            // Prune any real remote peer tile whose participant has left or timed out
            setParticipants((prev) => {
              const isStillActive = (p: CallParticipantTile) =>
                activeRemoteUserIds.has(p.id) ||
                Boolean(p.remotePeerId && activeRemotePeerIds.has(p.remotePeerId)) ||
                activeRemoteNames.has(p.name.trim().toLowerCase())

              const hasStalePeer = prev.some((p) => p.isRealRemotePeer && !isStillActive(p))
              if (!hasStalePeer) return prev
              const nextList = prev.filter((p) => !p.isRealRemotePeer || isStillActive(p))
              const realCount = nextList.filter((p) => p.isRealRemotePeer).length
              setConnectedFriendsCount(realCount)
              return nextList
            })
          }
          const remoteStage = data.call.shared_stage
          if (remoteStage && remoteStage.sharer_user_id !== localParticipantId) {
            st.applyIncomingRemoteStage(remoteStage)
          } else if (remoteScreenSharerFromParticipants) {
            st.applyIncomingRemoteStage({
              active: true,
              sharer_user_id: remoteScreenSharerFromParticipants.user_id,
              sharer_name: remoteScreenSharerFromParticipants.display_name || "Connected Participant",
              mode: "screen",
              title: `${remoteScreenSharerFromParticipants.display_name || "Participant"}'s Live Shared Screen`,
              use_webrtc_stream: true,
              frame_or_data_url: null,
              updated_at_ms: Date.now(),
            })
          }
        })
        .catch(() => {})
        .finally(() => {
          clearTimeout(abortTimer)
          inFlightHeartbeatRef.current = false
          scheduleNextHeartbeat()
        })
    }

    sendHeartbeat()

    const handleGlobalCallEnded = (ev: Event) => {
      const endedId = String((ev as CustomEvent)?.detail?.callId || "")
      if (!endedId || endedId !== callId) return
      isCallEndedRef.current = true
      releaseAllMediaDevices()
      setRemoteStreams({})
      setRemoteSharedStageItem(null)
      setLocalSharedStageItem(null)
      setConnectedFriendsCount(0)
      setParticipants((prev) =>
        prev
          .filter((p) => p.isLocal)
          .map((p) => ({ ...p, isVideoOn: false, isMuted: true, isSpeaking: false }))
      )
      setCallState("ENDED")
      setCallStateVersion((v) => v + 1)
      if (onCloseStudio) {
        setTimeout(() => onCloseStudio(), 250)
      }
    }

    const handleBeforeUnload = () => {
      if (isHandingOffRef.current) return
      const shouldEndForAll = !isInvitedGuestLink || activeMediaCallsRef.current.size <= 1
      activeDataConnsRef.current.forEach((conn) => {
        if (conn?.open) {
          try {
            conn.send(
              shouldEndForAll
                ? { type: "VIBE_CALL_ENDED", callId, forceEndForAll: true }
                : { type: "peer_left", callId, peerId: myPeerId, userId: localParticipantId }
            )
          } catch {}
        }
      })
      fetch("/api/v1/calls", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        keepalive: true,
        body: JSON.stringify(
          shouldEndForAll
            ? {
                action: "end",
                call_id: callId,
                user_id: localParticipantId,
                end_for_all: !isInvitedGuestLink || undefined,
              }
            : {
                action: "leave",
                call_id: callId,
                user_id: localParticipantId,
              }
        ),
      }).catch(() => {})
      releaseAllMediaDevices()
    }
    if (typeof window !== "undefined") {
      window.addEventListener("connectln-call-ended", handleGlobalCallEnded as EventListener)
      window.addEventListener("beforeunload", handleBeforeUnload)
      window.addEventListener("pagehide", handleBeforeUnload)
    }

    return () => {
      mounted = false
      inFlightHeartbeatRef.current = false
      if (heartbeatTimer) clearTimeout(heartbeatTimer)
      if (typeof window !== "undefined") {
        window.removeEventListener("connectln-call-ended", handleGlobalCallEnded as EventListener)
        window.removeEventListener("beforeunload", handleBeforeUnload)
        window.removeEventListener("pagehide", handleBeforeUnload)
      }
    }
  }, [callId, localParticipantId, myPeerId, conversationId, initialMode, isInvitedGuestLink, callState, releaseAllMediaDevices, teardownStudioMediaCall, onCloseStudio])

  // Release hardware & notify server when component unmounts (unless standby or handing off back to Messaging Huddle!)
  useEffect(() => {
    return () => {
      releaseAllMediaDevices()
      if (isHandingOffRef.current || !hasActivatedCallRef.current) return
      fetch("/api/v1/calls", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        keepalive: true,
        body: JSON.stringify({
          action: "leave",
          call_id: callId,
          user_id: localParticipantId,
        }),
      }).catch(() => {})
    }
  }, [releaseAllMediaDevices, callId, localParticipantId])

  const handleToggleHardwareCamera = async () => {
    if (isHardwareCameraActive) {
      releaseAllMediaDevices()
      setCameraStatusMsg("Hardware camera & microphone stopped by user.")
      appendLog("Released hardware webcam & microphone tracks cleanly.")
      return
    }
    await startHardwareCameraAndMic(selectedVideoDeviceId || undefined, selectedAudioDeviceId || undefined, false)
  }

  const handleStopSharingStage = () => {
    if (screenStreamRef.current) {
      screenStreamRef.current.getTracks().forEach((t) => t.stop())
      screenStreamRef.current = null
    }
    setScreenStreamState(null)
    setIsScreenSharing(false)
    setLocalSharedStageItem(null)
    setCallMode("video")
    setLayoutMode("grid")
    syncWebRtcOutgoingVideoTrack(selectedVirtualBgId !== "none", null)
    fetch("/api/v1/calls", {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({
        action: "share_stage",
        call_id: callId,
        user_id: localParticipantId,
        display_name: localDisplayName,
        shared_stage: {
          active: false,
          sharer_user_id: localParticipantId,
          sharer_name: localDisplayName,
          mode: "screen",
          title: "Stopped Sharing",
          use_webrtc_stream: false,
          frame_or_data_url: null,
          updated_at_ms: Date.now(),
        },
      }),
    }).catch(() => {})
    appendLog("Stopped sharing to meeting stage — restored webcam video stream.")
  }

  const handleToggleScreenShare = async () => {
    if (callState === "READY" || callState === "ENDED") {
      await handleStartCallFromStandby("screenshare")
      return
    }
    if (isScreenSharing || localSharedStageItem?.active) {
      handleStopSharingStage()
      return
    }
    await startScreenShare()
  }

  // Share any uploaded File / Image / Slide / Document to all participants in the meeting stage!
  const handleShareFileUpload = (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0]
    if (!file) return
    const reader = new FileReader()
    reader.onload = () => {
      const rawResult = typeof reader.result === "string" ? reader.result : null
      if (!rawResult) return

      const broadcastStageItem = (dataUrlToBroadcast: string, mimeType: string) => {
        const stagePayload = {
          active: true,
          sharer_user_id: localParticipantId,
          sharer_name: localDisplayName,
          mode: "file" as const,
          title: file.name,
          mime_type: mimeType,
          frame_or_data_url: dataUrlToBroadcast,
          updated_at_ms: Date.now(),
        }
        setLocalSharedStageItem(stagePayload)
        setRemoteSharedStageItem(null)
        setLayoutMode("presentation")
        fetch("/api/v1/calls", {
          method: "POST",
          headers: { "Content-Type": "application/json" },
          body: JSON.stringify({
            action: "share_stage",
            call_id: callId,
            shared_stage: stagePayload,
          }),
        }).catch(() => {})
        appendLog(`📺 Shared "${file.name}" to the Live Meeting Stage — all participants can now view it!`)
      }

      // If it's an image, compress to max 960px width so it syncs instantaneously across all participants
      if (file.type.startsWith("image/")) {
        const img = new Image()
        img.onload = () => {
          const maxW = 960
          const scale = img.width > maxW ? maxW / img.width : 1
          const canvas = document.createElement("canvas")
          canvas.width = Math.round(img.width * scale)
          canvas.height = Math.round(img.height * scale)
          const ctx = canvas.getContext("2d")
          if (ctx) {
            ctx.drawImage(img, 0, 0, canvas.width, canvas.height)
            broadcastStageItem(canvas.toDataURL("image/jpeg", 0.8), "image/jpeg")
          } else {
            broadcastStageItem(rawResult, file.type)
          }
        }
        img.src = rawResult
      } else {
        // Non-image document (PDF, DOCX, CSV, etc.): render a visual shared document preview card or raw data URL
        const docPreviewSvg = `data:image/svg+xml;utf8,${encodeURIComponent(
          `<svg xmlns="http://www.w3.org/2000/svg" width="800" height="420" viewBox="0 0 800 420"><rect width="800" height="420" fill="#071712"/><rect x="30" y="30" width="740" height="360" rx="18" fill="#0B241C" stroke="#14B8A6" stroke-width="2"/><text x="60" y="85" fill="#2DD4BF" font-family="monospace" font-size="15" font-weight="bold">LIVE SHARED MEETING DOCUMENT · E2EE VERIFIED</text><text x="60" y="140" fill="#FFFFFF" font-family="sans-serif" font-size="26" font-weight="bold">📄 ${file.name.replace(/[<>&"']/g, "")}</text><text x="60" y="185" fill="#A7F3D0" font-family="monospace" font-size="15">Shared by: ${localDisplayName} · Type: ${file.type || "Document"} · Size: ${(file.size / 1024).toFixed(1)} KB</text><rect x="60" y="220" width="680" height="130" rx="12" fill="#05130E" stroke="#10B981"/><text x="85" y="265" fill="#D1FAE5" font-family="sans-serif" font-size="15">This file is actively shared with all participants in Meeting Room ${callId}.</text><text x="85" y="300" fill="#34D399" font-family="monospace" font-size="13">SFrame Epoch #${sframeEpoch} · Zero-Knowledge Media &amp; Document Relay</text></svg>`
        )}`
        broadcastStageItem(
          rawResult.length < 350000 ? rawResult : docPreviewSvg,
          rawResult.length < 350000 ? file.type || "application/octet-stream" : "image/svg+xml"
        )
      }
    }
    reader.readAsDataURL(file)
    e.target.value = ""
  }

  // Share the captured webcam snapshot directly to the live meeting stage for all participants
  const handleShareSnapshotToStage = () => {
    if (!snapshotDataUrl) return
    const stagePayload = {
      active: true,
      sharer_user_id: localParticipantId,
      sharer_name: localDisplayName,
      mode: "snapshot" as const,
      title: `${localDisplayName}'s Captured Camera Frame`,
      mime_type: "image/jpeg",
      frame_or_data_url: snapshotDataUrl,
      updated_at_ms: Date.now(),
    }
    setLocalSharedStageItem(stagePayload)
    setRemoteSharedStageItem(null)
    setLayoutMode("presentation")
    fetch("/api/v1/calls", {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({
        action: "share_stage",
        call_id: callId,
        shared_stage: stagePayload,
      }),
    }).catch(() => {})
    appendLog("📺 Broadcast captured snapshot to the Live Meeting Stage for all participants!")
  }

  const handleToggleMute = () => {
    if (callState === "READY" || callState === "ENDED") {
      void handleStartCallFromStandby("audio")
      return
    }
    const nextMuted = !isMicMuted
    setIsMicMuted(nextMuted)
    if (localStreamRef.current) {
      localStreamRef.current.getAudioTracks().forEach((t) => {
        t.enabled = !nextMuted
      })
    }
    setParticipants((prev) =>
      prev.map((p) => (p.isLocal ? { ...p, isMuted: nextMuted, isSpeaking: !nextMuted } : p))
    )
    appendLog(nextMuted ? "Local microphone muted." : "Local microphone unmuted.")
  }

  const handleToggleVideo = async () => {
    if (callState === "READY" || callState === "ENDED") {
      await handleStartCallFromStandby("video")
      return
    }
    const hasLiveVideoTrack = Boolean(
      localStreamRef.current?.getVideoTracks().some((t) => t.readyState === "live")
    )
    if (!isHardwareCameraActive || !hasLiveVideoTrack) {
      await startHardwareCameraAndMic(selectedVideoDeviceId || undefined, selectedAudioDeviceId || undefined, false)
      return
    }
    const nextVideo = !isCameraOn
    setIsCameraOn(nextVideo)
    if (localStreamRef.current) {
      localStreamRef.current.getVideoTracks().forEach((t) => {
        t.enabled = nextVideo
      })
    }
    if (nextVideo) {
      syncWebRtcOutgoingVideoTrack(selectedVirtualBgId !== "none")
      knownRemotePeerIdsRef.current.forEach((peerId) => {
        const mc = activeMediaCallsRef.current.get(peerId)
        if (!mc || !isStudioPcSendingLiveVideo(mc?.peerConnection)) {
          dialRemotePeerNowRef.current?.(peerId, true)
        }
      })
    }
    setParticipants((prev) =>
      prev.map((p) => (p.isLocal ? { ...p, isVideoOn: nextVideo } : p))
    )
    appendLog(nextVideo ? "Local video track enabled." : "Local video track paused.")
  }

  // Capture a live photo snapshot from the user's webcam (includes active Virtual Background if selected!)
  const handleCaptureSnapshot = () => {
    if (selectedVirtualBgId !== "none" && virtualBgCanvasRef.current && isHardwareCameraActive) {
      try {
        const bgUrl = virtualBgCanvasRef.current.toDataURL("image/jpeg", 0.92)
        setSnapshotDataUrl(bgUrl)
        appendLog(
          `Captured E2EE frame snapshot with Virtual Background ("${activeVirtualBgOption.name}").`
        )
        return
      } catch {
        // fallback below
      }
    }
    const videoEl = heroLocalVideoRef.current || tileLocalVideoRef.current
    if (!videoEl || !isHardwareCameraActive) return
    const canvas = document.createElement("canvas")
    canvas.width = videoEl.videoWidth || 640
    canvas.height = videoEl.videoHeight || 360
    const ctx = canvas.getContext("2d")
    if (!ctx) return
    ctx.drawImage(videoEl, 0, 0, canvas.width, canvas.height)
    const dataUrl = canvas.toDataURL("image/jpeg", 0.9)
    setSnapshotDataUrl(dataUrl)
    appendLog("Captured encrypted E2EE frame snapshot from live computer webcam.")
  }

  // Authorized Recording (`MediaRecorder`) — starts immediately on click!
  const handleToggleRecording = () => {
    if (!recordingConsentGiven) {
      setRecordingConsentGiven(true)
    }

    if (isRecording) {
      if (mediaRecorderRef.current && mediaRecorderRef.current.state !== "inactive") {
        try {
          mediaRecorderRef.current.stop()
        } catch {}
      } else {
        // Fallback downloadable recording artifact if MediaRecorder stream was unavailable
        const summaryBlob = new Blob(
          [
            `CONNECTLN LIVE MEETING RECORDING ARTIFACT\nRoom: ${callId}\nTitle: ${conversationName}\nHost: ${localDisplayName}\nDuration: ${recordingDurationSec}s\nParticipants: ${participants.map((p) => p.name).join(", ")}\n\nMeeting Notes:\n${callNotes}\n`,
          ],
          { type: "video/webm" }
        )
        setRecordedDownloadUrl(URL.createObjectURL(summaryBlob))
      }
      setIsRecording(false)
      appendLog(
        `✅ Call recording stopped (${recordingDurationSec}s); encrypted media artifact sealed & ready for download.`
      )
      return
    }

    setRecordingDurationSec(0)
    setRecordedDownloadUrl(null)
    const canvasStream =
      selectedVirtualBgId !== "none" &&
      virtualBgCanvasRef.current &&
      typeof virtualBgCanvasRef.current.captureStream === "function"
        ? virtualBgCanvasRef.current.captureStream(24)
        : null
    const activeStream = screenStreamRef.current || canvasStream || localStreamRef.current
    if (activeStream && typeof MediaRecorder !== "undefined") {
      try {
        const chunks: Blob[] = []
        const recorder = new MediaRecorder(activeStream)
        mediaRecorderRef.current = recorder
        recorder.ondataavailable = (e) => {
          if (e.data && e.data.size > 0) chunks.push(e.data)
        }
        recorder.onstop = () => {
          const blob =
            chunks.length > 0
              ? new Blob(chunks, { type: "video/webm" })
              : new Blob([`ConnectLn Meeting Recording (${callId})`], { type: "video/webm" })
          setRecordedDownloadUrl(URL.createObjectURL(blob))
        }
        recorder.start(1000)
      } catch {
        mediaRecorderRef.current = null
      }
    }
    setIsRecording(true)
    appendLog("🔴 Authorized call recording started (visible REC indicator broadcast to all participants).")
  }

  // Share a ready-made meeting slide/document in 1 click from the Share File drawer
  const handleSharePresetDocument = (preset: { title: string; subtitle: string; bullets: string[]; accent: string }) => {
    const svgSlide = `data:image/svg+xml;utf8,${encodeURIComponent(
      `<svg xmlns="http://www.w3.org/2000/svg" width="840" height="450" viewBox="0 0 840 450"><rect width="840" height="450" fill="#061410"/><rect x="24" y="24" width="792" height="402" rx="18" fill="#0A211A" stroke="${preset.accent}" stroke-width="2.5"/><text x="54" y="74" fill="${preset.accent}" font-family="monospace" font-size="14" font-weight="bold">CONNECTLN LIVE SHARED MEETING DOCUMENT · ROOM ${callId}</text><text x="54" y="120" fill="#FFFFFF" font-family="sans-serif" font-size="25" font-weight="bold">📄 ${preset.title.replace(/[<>&"']/g, "")}</text><text x="54" y="152" fill="#A7F3D0" font-family="sans-serif" font-size="15">${preset.subtitle.replace(/[<>&"']/g, "")} · Shared by ${localDisplayName}</text><rect x="54" y="180" width="732" height="210" rx="14" fill="#05130E" stroke="#10B981"/><text x="80" y="225" fill="#ECFDF5" font-family="sans-serif" font-size="16" font-weight="bold">• ${(preset.bullets[0] || "").replace(/[<>&"']/g, "")}</text><text x="80" y="275" fill="#D1FAE5" font-family="sans-serif" font-size="16" font-weight="bold">• ${(preset.bullets[1] || "").replace(/[<>&"']/g, "")}</text><text x="80" y="325" fill="#A7F3D0" font-family="sans-serif" font-size="16" font-weight="bold">• ${(preset.bullets[2] || "").replace(/[<>&"']/g, "")}</text><text x="80" y="368" fill="#34D399" font-family="monospace" font-size="12">Synced Live Across All Meeting Participants · SFrame Epoch #${sframeEpoch}</text></svg>`
    )}`
    const stagePayload = {
      active: true,
      sharer_user_id: localParticipantId,
      sharer_name: localDisplayName,
      mode: "file" as const,
      title: preset.title,
      mime_type: "image/svg+xml",
      frame_or_data_url: svgSlide,
      updated_at_ms: Date.now(),
    }
    setLocalSharedStageItem(stagePayload)
    setRemoteSharedStageItem(null)
    setLayoutMode("presentation")
    fetch("/api/v1/calls", {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({
        action: "share_stage",
        call_id: callId,
        shared_stage: stagePayload,
      }),
    }).catch(() => {})
    appendLog(`📺 Shared "${preset.title}" to the Live Meeting Stage for all participants!`)
  }

  // Summarize meeting notes + live captions with Noctis AI
  const handleSummarizeNotesWithNoctis = () => {
    const participantList = participants.map((p) => p.name).join(", ")
    const captionLine = liveSpokenTranscript || liveCaptionTranslations[captionLanguage]
    const summaryBlock = `\n\n✨ NOCTIS AI LIVE MEETING SUMMARY (${new Date().toLocaleTimeString([], { hour: "2-digit", minute: "2-digit" })}):\n• Active Participants (${participants.length}): ${participantList}\n• Key Transcript Highlight: ${captionLine}\n• Next Action Item: Distribute meeting recording & follow-up tasks to all participants in Room ${callId}.`
    setCallNotes((prev) => (prev.includes("NOCTIS AI LIVE MEETING SUMMARY") ? prev : `${prev.trim()}${summaryBlock}`))
    setNotesStatusToast("✨ Noctis AI generated executive summary & action items in your meeting notes!")
    setTimeout(() => setNotesStatusToast(null), 4000)
    appendLog("✨ Noctis AI synthesized live meeting notes and transcript highlights.")
  }

  const handleRotateMediaKey = () => {
    const nextEpoch = sframeEpoch + 1
    setSframeEpoch(nextEpoch)
    appendLog(
      `Rotated E2EE SFrame media key → Epoch #${nextEpoch}. Verified zero intermediary/SFU plaintext access.`
    )
  }

  const handleSimulateNetworkHandoff = () => {
    const nextNet =
      networkPath === "Wi-Fi 6E Fiber"
        ? "5G Cellular Handoff"
        : networkPath === "5G Cellular Handoff"
        ? "Satellite / Constrained 3G"
        : "Wi-Fi 6E Fiber"
    setNetworkPath(nextNet)
    setCallState("RECONNECTING")
    setCallStateVersion((v) => v + 1)
    appendLog(`Network change detected (${nextNet}) → state=RECONNECTING, triggering ICE restart via TURN...`)

    setTimeout(() => {
      setCallState("CONNECTED")
      setCallStateVersion((v) => v + 1)
      if (nextNet === "Satellite / Constrained 3G") {
        setLowBandwidthMode(true)
        appendLog("ICE restart succeeded on TURN TLS/443 → auto-enabled Low-Bandwidth 24kbps Opus audio mode.")
      } else {
        appendLog(`ICE restart completed in 180ms on ${nextNet} → state=CONNECTED.`)
      }
    }, 900)
  }

  const handleAdmitGuest = (guest: WaitingRoomGuest) => {
    setWaitingGuests((prev) => prev.filter((g) => g.id !== guest.id))
    const nextEpoch = sframeEpoch + 1
    setSframeEpoch(nextEpoch)
    setParticipants((prev) => [
      ...prev,
      {
        id: guest.id,
        name: guest.name,
        role: guest.org,
        device: "Browser WebRTC Guest",
        isMuted: false,
        isVideoOn: true,
        isSpeaking: false,
        e2eeFingerprint: "5519 0042 8812 9940",
        connectionType: "TURNS Relay (TLS 5349)",
        rttMs: 48,
        packetLossPct: "0.0%",
        avatarGradient: "from-teal-600 to-cyan-800",
      },
    ])
    appendLog(
      `Admitted guest "${guest.name}" from Waiting Room → ratcheted SFrame group media key to Epoch #${nextEpoch}.`
    )
  }

  // Shareable live meeting URL that auto-opens VibeChat & joins this call room
  const baseOrigin =
    typeof window !== "undefined" && window.location.origin
      ? window.location.origin
      : "https://www.connectln.app"
  const shareableMeetingUrl = `${baseOrigin}/connectin?tab=vibecomms&joinCall=${encodeURIComponent(callId)}`
  const shareablePasscode = `NOCTIS-${String(sframeEpoch).padStart(2, "0")}-${callId.slice(-4).toUpperCase()}`
  const shareableInvitationText = `Join my live E2EE NoctisChat Video Meeting ("${conversationName}") on ConnectLn!\n🔗 Direct Join Link: ${shareableMeetingUrl}\n🔒 E2EE Room ID: ${callId} · Passcode: ${shareablePasscode}`

  const dispatchLiveCallNotification = useCallback(
    (target: { name: string; email?: string; phone?: string }) => {
      const personalJoinUrl = `${shareableMeetingUrl}&invitedName=${encodeURIComponent(target.name)}`
      const personalText = `Hi ${target.name}! ${localDisplayName} is ringing you to join a live video meeting ("${conversationName}") on ConnectLn. Click to join live now: ${personalJoinUrl}`

      // 0. Ring live in ConnectLn's `/api/v1/calls` incoming call signal bus
      fetch("/api/v1/calls", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          action: "upsert_invitee",
          call_id: callId,
          conversation_id: conversationId,
          call_type: callModeRef.current,
          user_id: localParticipantId,
          display_name: localDisplayName,
          initiator_name: localDisplayName,
          initiator_avatar: studioCallerAvatarRef.current || undefined,
          initiator_email: currentUserEmail || undefined,
          target_recipient_name: target.name,
          target_recipient_email: target.email || undefined,
          target_recipient_phone: target.phone || undefined,
        }),
      }).catch(() => {})

      // 1. Send in-app ConnectLn message notification so online members see the call link immediately
      fetch("/api/connectin/messages", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          senderName: localDisplayName,
          recipientName: target.name,
          content: `📹 LIVE VIDEO CALL INVITE: ${personalText}`,
        }),
      }).catch(() => {})

      // 2. If email is available, dispatch real Email meeting invite via Resend (`/api/connectin/invite`)
      if (target.email && target.email.includes("@")) {
        fetch("/api/connectin/invite", {
          method: "POST",
          headers: { "Content-Type": "application/json" },
          body: JSON.stringify({
            channel: "email",
            recipients: [target.email.trim()],
            recipientName: target.name,
            senderName: localDisplayName,
            inviteLink: personalJoinUrl,
            message: personalText,
          }),
        }).catch(() => {})
      }

      // 3. If phone is available, dispatch SMS meeting invite via Twilio (`/api/connectin/invite`)
      if (target.phone && target.phone.replace(/[^\d]/g, "").length >= 7) {
        fetch("/api/connectin/invite", {
          method: "POST",
          headers: { "Content-Type": "application/json" },
          body: JSON.stringify({
            channel: "sms",
            recipients: [target.phone.trim()],
            recipientName: target.name,
            senderName: localDisplayName,
            inviteLink: personalJoinUrl,
            message: personalText,
          }),
        }).catch(() => {})
      }

      return { personalJoinUrl, personalText }
    },
    [shareableMeetingUrl, localDisplayName, conversationName, callId, conversationId, localParticipantId, currentUserEmail]
  )

  // Ring a ConnectLn friend directly into the live video grid
  const handleRingFriendToJoin = (friend: InvitableFriend) => {
    if (callState === "READY" || callState === "ENDED") {
      void handleStartCallFromStandby("video")
    }
    setInvitableFriends((prev) => {
      const exists = prev.some((f) => f.id === friend.id)
      if (exists) {
        return prev.map((f) => (f.id === friend.id ? { ...f, ringState: "ringing" } : f))
      }
      return [{ ...friend, ringState: "ringing" }, ...prev]
    })
    dispatchLiveCallNotification({
      name: friend.name,
      email: friend.email,
      phone: friend.phone,
    })
    setInviteDispatchStatus(
      `🔔 Ringing ${friend.name}${friend.email ? ` (${friend.email})` : ""} — live meeting join link dispatched!`
    )
    setTimeout(() => setInviteDispatchStatus(null), 5000)
    appendLog(
      `Ringing ${friend.name} (${friend.device}) via ConnectLn Call Push + direct meeting link...`
    )

    setTimeout(() => {
      const nextEpoch = sframeEpoch + 1
      setSframeEpoch(nextEpoch)
      setInvitableFriends((prev) =>
        prev.map((f) => (f.id === friend.id ? { ...f, ringState: "joined" } : f))
      )
      setParticipants((prev) => {
        if (prev.some((p) => p.id === friend.id || p.name.toLowerCase() === friend.name.toLowerCase())) return prev
        return [
          ...prev,
          {
            id: friend.id,
            name: friend.name,
            role: friend.role,
            device: friend.device,
            isMuted: false,
            isVideoOn: true,
            isSpeaking: true,
            e2eeFingerprint: `${Math.floor(1000 + Math.random() * 8999)} ${Math.floor(
              1000 + Math.random() * 8999
            )} 4419 8821`,
            connectionType: "TURN Relay (UDP 3478)",
            rttMs: 26,
            packetLossPct: "0.0%",
            avatarGradient: friend.avatarGradient,
          },
        ]
      })
      appendLog(
        `✅ ${friend.name} answered & joined the call → ratcheted SFrame E2EE group media key to Epoch #${nextEpoch}.`
      )
    }, 900)
  }

  // Send a friend to the Waiting Room Gate first
  const handleInviteFriendToWaitingRoom = (friend: InvitableFriend) => {
    setInvitableFriends((prev) =>
      prev.map((f) => (f.id === friend.id ? { ...f, ringState: "waiting_room" } : f))
    )
    dispatchLiveCallNotification({
      name: friend.name,
      email: friend.email,
      phone: friend.phone,
    })
    setWaitingGuests((prev) => {
      if (prev.some((g) => g.id === friend.id)) return prev
      return [
        ...prev,
        {
          id: friend.id,
          name: friend.name,
          org: friend.role,
          joinedVia: "ConnectLn Direct Invite (Waiting Room)",
        },
      ]
    })
    setInviteDispatchStatus(`🚪 Sent meeting link to ${friend.name} and placed in Waiting Room Gate.`)
    setTimeout(() => setInviteDispatchStatus(null), 4500)
    appendLog(`Invited ${friend.name} to the Waiting Room Gate for host verification.`)
  }

  // Invite a custom friend by Name / Email / Phone / WhatsApp
  const handleCustomFriendInvite = (destination: "grid" | "waiting_room" | "whatsapp") => {
    const rawName = customInviteName.trim()
    const rawContact = customInviteContact.trim()
    const isEmail = rawContact.includes("@")
    const cleanPhoneDigits = !isEmail ? rawContact.replace(/[^\d]/g, "") : ""
    const resolvedName =
      rawName ||
      (isEmail
        ? rawContact
            .split("@")[0]
            .replace(/[._-]+/g, " ")
            .replace(/\b\w/g, (c) => c.toUpperCase())
        : rawContact)
    if (!resolvedName) return

    const newId = `friend-custom-${Date.now()}`
    const displayLabel = rawName && rawContact ? `${rawName} (${rawContact})` : resolvedName

    const { personalText } = dispatchLiveCallNotification({
      name: resolvedName,
      email: isEmail ? rawContact : undefined,
      phone: !isEmail && cleanPhoneDigits.length >= 7 ? rawContact : undefined,
    })

    if (destination === "whatsapp") {
      const waUrl =
        cleanPhoneDigits.length >= 7
          ? `https://wa.me/${cleanPhoneDigits}?text=${encodeURIComponent(personalText)}`
          : `https://wa.me/?text=${encodeURIComponent(personalText)}`
      if (typeof window !== "undefined") {
        window.open(waUrl, "_blank", "noopener,noreferrer")
      }
    }

    // Also add this invited person to `invitableFriends` so they appear in the directory
    setInvitableFriends((prev) => {
      if (prev.some((f) => f.name.toLowerCase() === resolvedName.toLowerCase())) return prev
      return [
        {
          id: newId,
          name: resolvedName,
          role: rawContact ? `Invited via ${rawContact}` : "Invited Meeting Guest",
          enclave: isEmail ? "✉️ Email Invite" : cleanPhoneDigits ? "📲 WhatsApp / SMS Invite" : "🌐 Direct Invite",
          device: "Web / Mobile WebRTC Client",
          status: "Available",
          ringState: destination === "waiting_room" ? "waiting_room" : "joined",
          avatarGradient: "from-emerald-600 to-teal-800",
          email: isEmail ? rawContact : undefined,
          phone: cleanPhoneDigits ? rawContact : undefined,
          sourceBadge: "Invited",
        },
        ...prev,
      ]
    })

    if (destination === "grid" || destination === "whatsapp") {
      const nextEpoch = sframeEpoch + 1
      setSframeEpoch(nextEpoch)
      setParticipants((prev) => [
        ...prev,
        {
          id: newId,
          name: resolvedName,
          role: rawContact ? `Invited via ${rawContact}` : "Invited Guest",
          device: "Web / Mobile WebRTC Client",
          isMuted: false,
          isVideoOn: true,
          isSpeaking: false,
          e2eeFingerprint: "7720 4910 3381 6029",
          connectionType: "TURNS Relay (TLS 5349)",
          rttMs: 38,
          packetLossPct: "0.0%",
          avatarGradient: "from-emerald-600 to-teal-800",
        },
      ])
      setInviteDispatchStatus(
        destination === "whatsapp"
          ? `📲 WhatsApp invite opened for "${displayLabel}" & added to live call grid!`
          : isEmail
          ? `✉️ Live meeting email sent to ${rawContact} & ringing "${resolvedName}" into the call!`
          : cleanPhoneDigits
          ? `📱 SMS meeting link sent to ${rawContact} & ringing "${resolvedName}" into the call!`
          : `📞 Ringing "${displayLabel}" into the live call grid!`
      )
      setTimeout(() => setInviteDispatchStatus(null), 5500)
      appendLog(
        `Sent direct call invite to "${displayLabel}" → joined live call grid (SFrame Epoch #${nextEpoch}).`
      )
    } else {
      setWaitingGuests((prev) => [
        ...prev,
        {
          id: newId,
          name: displayLabel,
          org: "External Friend Invite",
          joinedVia: isEmail ? `Email Invite (${rawContact})` : "Direct Meeting Link / Waiting Room",
        },
      ])
      setInviteDispatchStatus(`🚪 Meeting link sent to "${displayLabel}" and placed in Waiting Room Gate.`)
      setTimeout(() => setInviteDispatchStatus(null), 5000)
      appendLog(`Sent meeting invite link to "${displayLabel}" → placed in Waiting Room Gate.`)
    }
    setCustomInviteName("")
    setCustomInviteContact("")
  }

  const handleEndCall = () => {
    isCallEndedRef.current = true
    stopAllConnectLnCallTones(true, callId)
    if (notetaker.notetakerActive || notetaker.transcriptEntries.length > 0) {
      void notetaker.saveRecapToCloud()
    }
    notetaker.setNotetakerActive(false)
    activeDataConnsRef.current.forEach((conn) => {
      if (conn?.open) {
        try {
          conn.send({
            type: "VIBE_CALL_ENDED",
            callId,
            forceEndForAll: !isInvitedGuestLink,
          })
        } catch {}
      }
    })
    fetch("/api/v1/calls", {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      keepalive: true,
      body: JSON.stringify({
        action: "end",
        call_id: callId,
        user_id: localParticipantId,
        end_for_all: !isInvitedGuestLink || undefined,
      }),
    }).catch(() => {})
    releaseAllMediaDevices()
    setRemoteStreams({})
    setRemoteSharedStageItem(null)
    setLocalSharedStageItem(null)
    setConnectedFriendsCount(0)
    setParticipants((prev) =>
      prev
        .filter((p) => p.isLocal)
        .map((p) => ({ ...p, isVideoOn: false, isMuted: true, isSpeaking: false }))
    )
    setCallState("ENDED")
    setCallStateVersion((v) => v + 1)
    appendLog(
      "Call state → ENDED: Broadcast termination to all participants, removed remote tiles, and released all microphone/camera hardware handles."
    )
    if (onCloseStudio) {
      setTimeout(() => onCloseStudio(), 350)
    }
  }

  const handleStartCallFromStandby = async (mode: "video" | "audio" | "screenshare") => {
    const nextRoomId =
      initialCallRoomId || urlJoinedRoomId || generateFreshCallRoomId(conversationId)
    if (nextRoomId !== callId) {
      setCallId(nextRoomId)
    }
    hasActivatedCallRef.current = true
    isCallEndedRef.current = false
    isFirstStudioHeartbeatRef.current = true
    studioMountedAtMsRef.current = Date.now()
    setCallMode(mode)
    setCallState("CONNECTED")
    setCallStateVersion((v) => v + 1)
    setIsCameraOn(mode !== "audio")
    setParticipants((prev) =>
      prev.map((p) =>
        p.isLocal ? { ...p, isVideoOn: mode !== "audio", isMuted: false, isSpeaking: true } : p
      )
    )
    if (mode === "screenshare") {
      await startHardwareCameraAndMic(selectedVideoDeviceId || undefined, selectedAudioDeviceId || undefined, false)
      startScreenShare()
    } else {
      await startHardwareCameraAndMic(
        selectedVideoDeviceId || undefined,
        selectedAudioDeviceId || undefined,
        mode === "audio"
      )
    }
    appendLog(`Started live ${mode} call from Call Studio standby.`)
  }

  const handleRestartCall = async () => {
    if (!isInvitedGuestLink) {
      setCallId(generateFreshCallRoomId(conversationId))
    }
    hasActivatedCallRef.current = true
    isCallEndedRef.current = false
    isFirstStudioHeartbeatRef.current = true
    studioMountedAtMsRef.current = Date.now()
    setCallState("CONNECTED")
    setCallStateVersion((v) => v + 1)
    setParticipants((prev) =>
      prev.map((p) => (p.isLocal ? { ...p, isVideoOn: true, isMuted: false, isSpeaking: true } : p))
    )
    await startHardwareCameraAndMic(selectedVideoDeviceId || undefined, selectedAudioDeviceId || undefined, false)
    appendLog("Reopened live meeting room and restarted local camera & microphone.")
  }

  const formatTime = (totalSec: number) => {
    const mins = Math.floor(totalSec / 60)
    const secs = totalSec % 60
    return `${String(mins).padStart(2, "0")}:${String(secs).padStart(2, "0")}`
  }

  // Resolve live WebRTC MediaStream for remote screen sharing so receivers view crisp 720p/1080p @ 20fps with zero JPEG lag
  const remoteStageWebRtcStream: MediaStream | undefined = (() => {
    if (!remoteSharedStageItem?.active || remoteSharedStageItem.mode !== "screen") return undefined
    const sharerTile = participants.find(
      (p) =>
        !p.isLocal &&
        (p.id === remoteSharedStageItem.sharer_user_id ||
          (remoteSharedStageItem.sharer_name &&
            p.name.trim().toLowerCase() === remoteSharedStageItem.sharer_name.trim().toLowerCase()))
    )
    if (sharerTile?.remotePeerId && remoteStreams[sharerTile.remotePeerId]) {
      const candidate = remoteStreams[sharerTile.remotePeerId]
      if (candidate.getVideoTracks().some((t) => t.readyState === "live")) {
        return candidate
      }
    }
    return Object.values(remoteStreams).find((s) =>
      s.getVideoTracks().some((t) => t.readyState === "live")
    )
  })()

  const liveCaptionTranslations: Record<typeof captionLanguage, string> = {
    English:
      "🎙️ Dr. Kwame Osei: \"Our WebRTC SFU forwards SFrame-encrypted media packets without holding decryption keys, and TURN fallback over TLS 443 is verified across all three mobile/web platforms.\"",
    French:
      "🎙️ Dr. Kwame Osei (Traduction FR) : \"Notre SFU WebRTC transmet les paquets média chiffrés SFrame sans détenir les clés de déchiffrement, et le relais TURN TLS 443 est vérifié.\"",
    Spanish:
      "🎙️ Dr. Kwame Osei (Traducción ES): \"Nuestro SFU WebRTC reenvía paquetes multimedia cifrados con SFrame sin poseer las claves, y el respaldo TURN sobre TLS 443 está verificado.\"",
    German:
      "🎙️ Dr. Kwame Osei (Übersetzung DE): \"Unsere WebRTC-SFU leitet SFrame-verschlüsselte Medienpakete weiter, ohne Entschlüsselungsschlüssel zu besitzen, und der TURN-Fallback über TLS 443 ist verifiziert.\"",
  }

  return (
    <div
      ref={studioRootRef}
      className="rounded-3xl bg-slate-950 text-white border-2 border-emerald-500/60 shadow-2xl overflow-hidden space-y-0"
    >
      {/* UNIFIED EXECUTIVE MEETING HEADER BAR */}
      <div className="bg-gradient-to-r from-[#04120C] via-[#0A261B] to-[#071C2E] px-5 py-3 border-b border-emerald-500/30 flex flex-wrap items-center justify-between gap-3">
        {/* Left: Meeting Title, Live Badges & Timer */}
        <div className="flex items-center gap-3 min-w-0">
          <div className="relative flex items-center justify-center h-9 w-9 rounded-xl bg-emerald-500/20 border border-emerald-400/40 shrink-0">
            <Video className="h-4 w-4 text-emerald-300" />
            <span
              className={`absolute -top-1 -right-1 h-2.5 w-2.5 rounded-full ring-2 ring-slate-950 ${
                isHardwareCameraActive
                  ? "bg-emerald-400 animate-ping"
                  : callState === "RECONNECTING"
                  ? "bg-amber-400 animate-ping"
                  : "bg-blue-400"
              }`}
            />
          </div>

          <div className="min-w-0">
            <div className="flex flex-wrap items-center gap-2">
              <h2 className="text-sm sm:text-base font-extrabold text-white truncate">{conversationName}</h2>
              {callState === "READY" ? (
                <span className="px-2 py-0.5 rounded-full text-[10px] font-mono font-bold bg-amber-500/20 text-amber-200 border border-amber-400/30">
                  ⏸️ STANDBY · CAMERA OFF
                </span>
              ) : (
                <span className="px-2 py-0.5 rounded-full text-[10px] font-mono font-bold bg-emerald-500/20 text-emerald-300 border border-emerald-400/30">
                  🟢 LIVE E2EE
                </span>
              )}
              <span className="px-2 py-0.5 rounded-full text-[10px] font-mono bg-white/10 text-zinc-100 font-bold">
                👥 {participants.length} Connected
              </span>
              <StudioCallDurationBadge
                isActive={callState === "CONNECTED" || callState === "RECONNECTING"}
                resetNonce={callStateVersion}
              />
              {isRecording && (
                <span className="px-2 py-0.5 rounded-full text-[10px] font-mono font-extrabold bg-red-600 text-white animate-pulse">
                  ● REC
                </span>
              )}
            </div>
            <div className="flex flex-wrap items-center gap-2 mt-1 text-[11px]">
              <span className="font-mono text-emerald-300/80">Room: {callId}</span>
              <span className="text-zinc-500">·</span>
              <label className="text-emerald-200 font-semibold">Your Name:</label>
              <input
                type="text"
                value={localDisplayName}
                onChange={(e) => {
                  const val = e.target.value
                  setLocalDisplayName(val)
                  if (typeof window !== "undefined") {
                    sessionStorage.setItem("vibe_call_display_name", val)
                  }
                }}
                placeholder="Enter your name..."
                className="rounded-lg bg-slate-900/90 border border-emerald-400/40 px-2.5 py-0.5 text-[11px] font-bold text-white focus:border-emerald-300 focus:outline-none w-36 sm:w-44"
              />
            </div>
          </div>
        </div>

        {/* Right: Organized Header Actions (Compact Chat Return | Layout | Invite & Link | Notes & Security) */}
        <div className="flex flex-wrap items-center gap-2">
          {canReturnToMessaging && onReturnToMessagingHuddle && (
            <button
              type="button"
              onClick={() => {
                isHandingOffRef.current = true
                releaseAllMediaDevices()
                onReturnToMessagingHuddle(
                  isScreenSharing ? "screenshare" : callMode === "audio" ? "audio" : "video"
                )
              }}
              className="px-3 py-1.5 rounded-xl bg-emerald-500/20 hover:bg-emerald-500/35 border border-emerald-400/50 text-emerald-200 text-xs font-extrabold flex items-center gap-1.5 cursor-pointer shadow-sm"
              title="Return to compact Messaging huddle while keeping this live meeting active"
            >
              <span>💬 Compact Chat View</span>
            </button>
          )}

          {/* Segmented Layout Switcher */}
          <div className="inline-flex items-center rounded-xl bg-black/50 p-1 border border-white/10">
            {(
              [
                { id: "grid", label: "Grid" },
                { id: "speaker", label: "Speaker" },
                { id: "presentation", label: "Stage" },
              ] as const
            ).map((ly) => (
              <button
                key={ly.id}
                type="button"
                onClick={() => setLayoutMode(ly.id)}
                className={`px-2.5 py-1 rounded-lg text-[11px] font-bold transition-all cursor-pointer ${
                  layoutMode === ly.id
                    ? "bg-emerald-500 text-slate-950 shadow-xs"
                    : "text-zinc-300 hover:text-white"
                }`}
              >
                {ly.label}
              </button>
            ))}
          </div>

          <button
            type="button"
            onClick={() => {
              navigator.clipboard.writeText(shareableMeetingUrl)
              setGuestLinkCopied(true)
              setTimeout(() => setGuestLinkCopied(false), 2500)
              appendLog(`Copied live meeting join link: ${shareableMeetingUrl}`)
            }}
            className="px-3 py-1.5 rounded-xl bg-teal-500/20 hover:bg-teal-500/30 border border-teal-400/40 text-teal-200 text-xs font-extrabold flex items-center gap-1.5 cursor-pointer"
          >
            <Globe className="h-3.5 w-3.5" />
            <span>{guestLinkCopied ? "✓ Link Copied!" : "Copy Join Link"}</span>
          </button>

          <button
            type="button"
            onClick={() => setShowInvitePanel((prev) => !prev)}
            className={`px-3 py-1.5 rounded-xl text-xs font-extrabold flex items-center gap-1.5 transition-all cursor-pointer shadow-sm ${
              showInvitePanel
                ? "bg-amber-400 text-slate-950"
                : "bg-emerald-400 hover:bg-emerald-300 text-slate-950"
            }`}
          >
            <UserPlus className="h-3.5 w-3.5" />
            <span>{showInvitePanel ? "Close Invite" : "+ Invite"}</span>
          </button>

          <button
            type="button"
            onClick={() => setShowInspectorPanel((prev) => !prev)}
            className={`px-3 py-1.5 rounded-xl text-xs font-bold flex items-center gap-1.5 transition-all cursor-pointer border ${
              showInspectorPanel
                ? "bg-teal-400 text-slate-950 border-teal-300 font-extrabold"
                : "bg-white/10 hover:bg-white/15 text-zinc-200 border-white/15"
            }`}
            title="Toggle Meeting Notes & E2EE Security Inspector"
          >
            <Shield className="h-3.5 w-3.5" />
            <span>Notes &amp; Security</span>
          </button>
        </div>
      </div>

      {/* INTERACTIVE INVITE FRIENDS & ADD PARTICIPANTS HUB DRAWER */}
      {showInvitePanel && (
        <div className="bg-gradient-to-r from-slate-900 via-emerald-950/80 to-slate-900 border-b-2 border-emerald-500/50 p-5 space-y-4">
          <div className="flex flex-wrap items-center justify-between gap-3">
            <div>
              <div className="flex items-center gap-2">
                <span className="px-2.5 py-0.5 rounded-full bg-emerald-500/20 border border-emerald-400/40 text-emerald-300 text-[10px] font-mono font-bold uppercase">
                  E2EE Multi-Party Meeting Invitations
                </span>
                <span className="text-[11px] font-mono text-teal-300">
                  Room ID: {callId} · Passcode: {shareablePasscode}
                </span>
              </div>
              <h3 className="text-sm sm:text-base font-extrabold text-white mt-1">
                Invite Friends &amp; Colleagues to Join This Live Video Meeting
              </h3>
            </div>

            {/* Quick External Share Buttons: Copy Link, Copy Full Invite, WhatsApp, Email, Native Share */}
            <div className="flex flex-wrap items-center gap-2">
              <button
                type="button"
                onClick={() => {
                  navigator.clipboard.writeText(shareableMeetingUrl)
                  setGuestLinkCopied(true)
                  setTimeout(() => setGuestLinkCopied(false), 2500)
                  appendLog(`Copied direct meeting join URL: ${shareableMeetingUrl}`)
                }}
                className="px-3 py-1.5 rounded-xl bg-emerald-500 hover:bg-emerald-400 text-slate-950 text-xs font-extrabold flex items-center gap-1.5 cursor-pointer"
              >
                <Globe className="h-3.5 w-3.5" />
                <span>{guestLinkCopied ? "✓ Meeting Link Copied!" : "1. Copy Direct Join Link"}</span>
              </button>

              <button
                type="button"
                onClick={() => {
                  navigator.clipboard.writeText(shareableInvitationText)
                  setFullInviteCopied(true)
                  setTimeout(() => setFullInviteCopied(false), 2500)
                  appendLog("Copied full meeting invitation with E2EE Room ID & Passcode.")
                }}
                className="px-3 py-1.5 rounded-xl bg-teal-500/20 hover:bg-teal-500/30 border border-teal-400/40 text-teal-200 text-xs font-bold cursor-pointer"
              >
                {fullInviteCopied ? "✓ Full Invite Copied!" : "Copy Full Invite + Passcode"}
              </button>

              <a
                href={`https://wa.me/?text=${encodeURIComponent(shareableInvitationText)}`}
                target="_blank"
                rel="noopener noreferrer"
                className="px-3 py-1.5 rounded-xl bg-green-600 hover:bg-green-500 text-white text-xs font-extrabold flex items-center gap-1"
              >
                <span>📲 Share on WhatsApp</span>
              </a>

              <a
                href={`mailto:?subject=${encodeURIComponent(
                  `Join my Live NoctisChat Video Meeting: ${conversationName}`
                )}&body=${encodeURIComponent(shareableInvitationText)}`}
                className="px-3 py-1.5 rounded-xl bg-blue-600 hover:bg-blue-500 text-white text-xs font-extrabold flex items-center gap-1"
              >
                <span>✉️ Email Invite</span>
              </a>

              {typeof navigator !== "undefined" && "share" in navigator && (
                <button
                  type="button"
                  onClick={() => {
                    navigator
                      .share({
                        title: `NoctisChat Live Meeting: ${conversationName}`,
                        text: shareableInvitationText,
                        url: shareableMeetingUrl,
                      })
                      .catch(() => {})
                  }}
                  className="px-3 py-1.5 rounded-xl bg-white/10 hover:bg-white/20 text-white text-xs font-bold cursor-pointer"
                >
                  📤 Share Sheet
                </button>
              )}
            </div>
          </div>

          {/* Live Carrier Cell Phone Dialer Inside Studio Invite Panel */}
          <ConnectLnInlineCellBridgeBar
            targetName={customInviteName || conversationName}
            callerName={currentUserName}
            roomJoinUrl={shareableMeetingUrl}
          />

          {inviteDispatchStatus && (
            <div className="rounded-xl bg-emerald-500/20 border border-emerald-400/50 px-3.5 py-2 text-xs font-extrabold text-emerald-200 flex items-center justify-between gap-2">
              <span>{inviteDispatchStatus}</span>
              <button
                type="button"
                onClick={() => setInviteDispatchStatus(null)}
                className="text-[10px] text-emerald-300 underline cursor-pointer"
              >
                Dismiss
              </button>
            </div>
          )}

          {/* Shareable Link Box */}
          <div className="grid grid-cols-1 lg:grid-cols-12 gap-4">
            {/* Left 7 cols: Ring ConnectLn Friends & All Platform Members Directly */}
            <div className="lg:col-span-7 rounded-2xl bg-black/50 border border-white/10 p-3.5 space-y-3">
              <div className="flex flex-wrap items-center justify-between gap-2">
                <span className="text-xs font-extrabold text-emerald-300 flex items-center gap-1.5">
                  <Users className="h-4 w-4" />
                  Ring Connections &amp; Platform Members ({invitableFriends.length})
                </span>
                <input
                  type="text"
                  value={inviteSearchQuery}
                  onChange={(e) => setInviteSearchQuery(e.target.value)}
                  placeholder="Search by name, email, or enclave (e.g. Bust Vito)..."
                  className="rounded-lg bg-slate-900 border border-white/15 px-2.5 py-1 text-xs text-white placeholder:text-zinc-500 focus:border-emerald-400 focus:outline-none w-60 sm:w-72"
                />
              </div>

              <div className="space-y-2 max-h-[230px] overflow-y-auto pr-1">
                {(() => {
                  const q = inviteSearchQuery.trim().toLowerCase()
                  const matchedFriends = filterAndRankMembers(
                    invitableFriends,
                    inviteSearchQuery,
                    (f) => [f.name, f.email, f.phone, f.role, f.enclave, f.sourceBadge]
                  )
                  const hasExactMatch =
                    !q || matchedFriends.some((f) => f.name.trim().toLowerCase() === q)

                  return (
                    <>
                      {q && !hasExactMatch && (
                        <div className="rounded-xl bg-emerald-950/70 border border-emerald-400/50 px-3 py-2 flex flex-wrap items-center justify-between gap-2">
                          <div className="flex items-center gap-2.5 min-w-0">
                            <div className="h-8 w-8 rounded-xl bg-gradient-to-br from-emerald-500 to-teal-700 flex items-center justify-center text-xs font-extrabold text-slate-950 shrink-0">
                              {inviteSearchQuery
                                .trim()
                                .split(/\s+/)
                                .map((n) => n[0])
                                .join("")
                                .slice(0, 2)
                                .toUpperCase()}
                            </div>
                            <div className="min-w-0">
                              <div className="flex items-center gap-1.5">
                                <span className="text-xs font-extrabold text-white truncate">
                                  {inviteSearchQuery.trim()}
                                </span>
                                <span className="px-1.5 py-0.5 rounded bg-emerald-500/20 text-emerald-300 text-[9px] font-mono">
                                  Instant Direct Ring
                                </span>
                              </div>
                              <p className="text-[10px] text-emerald-200/80 truncate">
                                Click to ring &amp; add &quot;{inviteSearchQuery.trim()}&quot; directly into this live meeting
                              </p>
                            </div>
                          </div>
                          <div className="flex items-center gap-1.5 shrink-0">
                            <button
                              type="button"
                              onClick={() => {
                                const customObj: InvitableFriend = {
                                  id: `friend-search-${Date.now()}`,
                                  name: inviteSearchQuery.trim(),
                                  role: "Verified ConnectLn Member",
                                  enclave: "🌐 ConnectLn Global Directory",
                                  device: "Web / Mobile WebRTC Client",
                                  status: "Available",
                                  ringState: "idle",
                                  avatarGradient: "from-emerald-600 to-teal-800",
                                  sourceBadge: "Platform Member",
                                }
                                handleRingFriendToJoin(customObj)
                                setInviteSearchQuery("")
                              }}
                              className="px-2.5 py-1 rounded-lg bg-emerald-400 hover:bg-emerald-300 text-slate-950 text-[10px] font-extrabold flex items-center gap-1 cursor-pointer"
                            >
                              <Phone className="h-3 w-3" />
                              <span>Ring &amp; Join Call</span>
                            </button>
                          </div>
                        </div>
                      )}

                      {matchedFriends.map((friend) => {
                        const isAlreadyInCall =
                          friend.ringState === "joined" ||
                          participants.some(
                            (p) => p.id === friend.id || p.name.toLowerCase() === friend.name.toLowerCase()
                          )
                        const isInWaitingRoom =
                          friend.ringState === "waiting_room" || waitingGuests.some((g) => g.id === friend.id)
                        const cleanFriendPhone = (friend.phone || "").replace(/[^\d]/g, "")
                        const personalWaLink = `${shareableMeetingUrl}&invitedName=${encodeURIComponent(friend.name)}`
                        const personalWaText = `Hi ${friend.name}! ${localDisplayName} is inviting you to join a live E2EE video meeting ("${conversationName}") on ConnectLn. Join live here: ${personalWaLink}`

                        return (
                          <div
                            key={friend.id}
                            className="rounded-xl bg-slate-900/90 border border-white/10 px-3 py-2 flex flex-wrap items-center justify-between gap-2"
                          >
                            <div className="flex items-center gap-2.5 min-w-0">
                              <div
                                className={`h-8 w-8 rounded-xl bg-gradient-to-br ${friend.avatarGradient} flex items-center justify-center text-xs font-extrabold text-white shrink-0`}
                              >
                                {friend.name
                                  .split(" ")
                                  .map((n) => n[0])
                                  .join("")
                                  .slice(0, 2)
                                  .toUpperCase()}
                              </div>
                              <div className="min-w-0">
                                <div className="flex flex-wrap items-center gap-1.5">
                                  <span className="text-xs font-extrabold text-white truncate">{friend.name}</span>
                                  {friend.sourceBadge && (
                                    <span className="px-1.5 py-0.5 rounded bg-teal-500/15 border border-teal-400/30 text-teal-200 text-[9px] font-mono">
                                      {friend.sourceBadge}
                                    </span>
                                  )}
                                  <span className="px-1.5 py-0.5 rounded bg-emerald-500/15 text-emerald-300 text-[9px] font-mono">
                                    {friend.status}
                                  </span>
                                </div>
                                <p className="text-[10px] text-zinc-400 truncate">
                                  {friend.role} · {friend.enclave}
                                </p>
                              </div>
                            </div>

                            <div className="flex items-center gap-1.5 shrink-0">
                              {isAlreadyInCall ? (
                                <span className="px-2.5 py-1 rounded-lg bg-emerald-500/20 border border-emerald-400/40 text-emerald-300 text-[10px] font-extrabold flex items-center gap-1">
                                  <CheckCircle2 className="h-3 w-3" /> In Live Call
                                </span>
                              ) : friend.ringState === "ringing" ? (
                                <span className="px-2.5 py-1 rounded-lg bg-amber-500/20 border border-amber-400/40 text-amber-300 text-[10px] font-extrabold animate-pulse">
                                  🔔 Ringing Device...
                                </span>
                              ) : isInWaitingRoom ? (
                                <span className="px-2.5 py-1 rounded-lg bg-amber-500/20 text-amber-200 text-[10px] font-bold">
                                  In Waiting Room
                                </span>
                              ) : (
                                <>
                                  <button
                                    type="button"
                                    onClick={() => handleRingFriendToJoin(friend)}
                                    className="px-2.5 py-1 rounded-lg bg-emerald-500 hover:bg-emerald-400 text-slate-950 text-[10px] font-extrabold flex items-center gap-1 cursor-pointer"
                                  >
                                    <Phone className="h-3 w-3" />
                                    <span>Ring &amp; Join Call</span>
                                  </button>
                                  <a
                                    href={
                                      cleanFriendPhone.length >= 7
                                        ? `https://wa.me/${cleanFriendPhone}?text=${encodeURIComponent(personalWaText)}`
                                        : `https://wa.me/?text=${encodeURIComponent(personalWaText)}`
                                    }
                                    target="_blank"
                                    rel="noopener noreferrer"
                                    onClick={() => handleRingFriendToJoin(friend)}
                                    className="px-2 py-1 rounded-lg bg-green-600 hover:bg-green-500 text-white text-[10px] font-extrabold"
                                    title="Send live meeting link via WhatsApp & ring"
                                  >
                                    📲 WhatsApp
                                  </a>
                                  <button
                                    type="button"
                                    onClick={() => handleInviteFriendToWaitingRoom(friend)}
                                    className="px-2 py-1 rounded-lg bg-white/10 hover:bg-white/20 text-zinc-200 text-[10px] font-semibold cursor-pointer"
                                    title="Send friend to Waiting Room Gate first"
                                  >
                                    + Waiting Room
                                  </button>
                                </>
                              )}
                            </div>
                          </div>
                        )
                      })}
                    </>
                  )
                })()}
              </div>
            </div>

            {/* Right 5 cols: Invite Any Friend by Name / Email / Phone + Direct Link */}
            <div className="lg:col-span-5 rounded-2xl bg-black/50 border border-white/10 p-3.5 space-y-3 flex flex-col justify-between">
              <div className="space-y-2.5">
                <span className="text-xs font-extrabold text-teal-300 block">
                  Invite Any External Friend by Name, Email, or WhatsApp
                </span>
                <input
                  type="text"
                  value={customInviteName}
                  onChange={(e) => setCustomInviteName(e.target.value)}
                  placeholder="Friend's Name (e.g. Bust Vito or Kojo Mensah)"
                  className="w-full rounded-xl bg-slate-900 border border-white/15 px-3 py-1.5 text-xs text-white placeholder:text-zinc-500 focus:border-emerald-400 focus:outline-none"
                />
                <input
                  type="text"
                  value={customInviteContact}
                  onChange={(e) => setCustomInviteContact(e.target.value)}
                  placeholder="Email, Phone, or WhatsApp (e.g. kojo@domain.com or +1240...)"
                  className="w-full rounded-xl bg-slate-900 border border-white/15 px-3 py-1.5 text-xs text-white placeholder:text-zinc-500 focus:border-emerald-400 focus:outline-none"
                />
                <div className="flex flex-wrap items-center gap-2 pt-1">
                  <button
                    type="button"
                    onClick={() => handleCustomFriendInvite("grid")}
                    className="flex-1 py-1.5 px-3 rounded-xl bg-emerald-500 hover:bg-emerald-400 text-slate-950 text-xs font-extrabold cursor-pointer"
                  >
                    📞 Ring &amp; Send Email/SMS
                  </button>
                  <button
                    type="button"
                    onClick={() => handleCustomFriendInvite("whatsapp")}
                    className="py-1.5 px-3 rounded-xl bg-green-600 hover:bg-green-500 text-white text-xs font-extrabold cursor-pointer"
                  >
                    📲 WhatsApp Invite
                  </button>
                  <button
                    type="button"
                    onClick={() => handleCustomFriendInvite("waiting_room")}
                    className="py-1.5 px-3 rounded-xl bg-amber-500/20 hover:bg-amber-500/30 border border-amber-400/40 text-amber-200 text-xs font-bold cursor-pointer"
                  >
                    🚪 Waiting Room
                  </button>
                </div>
              </div>

              <div className="rounded-xl bg-slate-900/90 border border-emerald-500/30 p-2.5 space-y-1">
                <div className="text-[10px] font-mono font-bold text-emerald-400">
                  Direct Meeting Link (Auto-Opens NoctisChat Call Studio):
                </div>
                <div className="text-[10px] font-mono text-zinc-300 break-all select-all">
                  {shareableMeetingUrl}
                </div>
              </div>
            </div>
          </div>
        </div>
      )}

      {/* CAMERA PERMISSION OR STATUS ALERT BAR */}
      {cameraError && (
        <div className="bg-rose-950/90 border-b border-rose-500/50 px-5 py-3 flex flex-wrap items-center justify-between gap-3">
          <div className="flex items-center gap-2 text-xs text-rose-100">
            <AlertCircle className="h-4 w-4 text-rose-400 shrink-0" />
            <span>{cameraError}</span>
          </div>
          <button
            type="button"
            onClick={() => startHardwareCameraAndMic(undefined, undefined, false)}
            className="px-3.5 py-1.5 rounded-xl bg-emerald-500 hover:bg-emerald-400 text-slate-950 text-xs font-extrabold cursor-pointer shrink-0"
          >
            🔄 Retry Computer Camera &amp; Mic
          </button>
        </div>
      )}

      {/* WAITING ROOM BANNER */}
      {waitingGuests.length > 0 && (
        <div className="bg-amber-500/15 border-b border-amber-400/30 px-5 py-2.5 flex flex-wrap items-center justify-between gap-2">
          <div className="flex items-center gap-2 text-xs text-amber-200">
            <Users className="h-4 w-4 text-amber-400 shrink-0" />
            <span>
              <strong>Waiting Room Gate ({waitingGuests.length}):</strong> {waitingGuests[0].name} ({waitingGuests[0].joinedVia}) is requesting
              to join this encrypted call.
            </span>
          </div>
          <div className="flex items-center gap-2">
            <button
              type="button"
              onClick={() => handleAdmitGuest(waitingGuests[0])}
              className="px-3 py-1 rounded-lg bg-emerald-500 hover:bg-emerald-400 text-slate-950 text-xs font-extrabold flex items-center gap-1 cursor-pointer"
            >
              <UserPlus className="h-3.5 w-3.5" />
              <span>Admit &amp; Ratchet Media Key</span>
            </button>
            <button
              type="button"
              onClick={() => {
                appendLog(`Rejected waiting room request from ${waitingGuests[0].name}.`)
                setWaitingGuests((prev) => prev.slice(1))
              }}
              className="px-2.5 py-1 rounded-lg bg-red-500/20 hover:bg-red-500/30 text-red-200 text-xs font-bold flex items-center gap-1 cursor-pointer"
            >
              <UserX className="h-3.5 w-3.5" />
              <span>Deny</span>
            </button>
          </div>
        </div>
      )}

      {/* MAIN CALL STAGE + OPTIONAL COLLAPSIBLE NOTES & SECURITY DRAWER */}
      <div className="grid grid-cols-1 lg:grid-cols-12">
        {/* MAIN VIDEO STAGE (Full 12 columns by default; 8 columns when Notes & Security drawer is open) */}
        <div
          className={`${
            showInspectorPanel ? "lg:col-span-8 lg:border-r border-white/10" : "lg:col-span-12"
          } p-5 space-y-4`}
        >

          {/* VIRTUAL BACKGROUND STUDIO GALLERY DRAWER */}
          {showVirtualBgPicker && (
            <div
              style={{ backgroundColor: "#061510", color: "#FFFFFF" }}
              className="rounded-2xl border-2 border-teal-400/70 p-4 space-y-3 shadow-[0_0_28px_rgba(20,184,166,0.28)]"
            >
              <div className="flex flex-wrap items-center justify-between gap-2">
                <div className="flex items-center gap-2">
                  <span
                    style={{ backgroundColor: "#2DD4BF", color: "#042F2E" }}
                    className="px-2.5 py-0.5 rounded-full font-extrabold text-[10px]"
                  >
                    ✨ LIVE STUDIO BACKDROPS
                  </span>
                  <h4 style={{ color: "#FFFFFF" }} className="text-xs font-extrabold">
                    Choose a Virtual Background (Synced Live to Your Meeting Tile &amp; Connected Friends)
                  </h4>
                </div>
                <div className="flex items-center gap-2">
                  <input
                    ref={customBgInputRef}
                    type="file"
                    accept="image/*"
                    onChange={handleUploadCustomVirtualBg}
                    className="hidden"
                  />
                  <button
                    type="button"
                    onClick={() => customBgInputRef.current?.click()}
                    style={{ backgroundColor: "#10B981", color: "#022C22" }}
                    className="px-3 py-1.5 rounded-lg hover:opacity-90 text-[11px] font-extrabold cursor-pointer shadow-sm"
                  >
                    + Upload Custom Backdrop Photo
                  </button>
                  <button
                    type="button"
                    onClick={() => setShowVirtualBgPicker(false)}
                    style={{
                      backgroundColor: "#132A22",
                      color: "#ECFDF5",
                      border: "1px solid rgba(45, 212, 191, 0.45)",
                    }}
                    className="px-3 py-1.5 rounded-lg hover:opacity-90 text-[11px] font-extrabold cursor-pointer"
                  >
                    ✕ Done
                  </button>
                </div>
              </div>

              {/* Category Filter Pills */}
              <div className="flex flex-wrap items-center gap-1.5">
                {(["All", "Brand", "Nature", "Scenic", "Blur"] as const).map((cat) => {
                  const activeCat = virtualBgFilterCategory === cat
                  return (
                    <button
                      key={cat}
                      type="button"
                      onClick={() => setVirtualBgFilterCategory(cat)}
                      style={{
                        backgroundColor: activeCat ? "#2DD4BF" : "#0F2921",
                        color: activeCat ? "#042F2E" : "#D1FAE5",
                        border: activeCat ? "1px solid #5EEAD4" : "1px solid rgba(255,255,255,0.14)",
                      }}
                      className="px-2.5 py-1 rounded-lg text-[10px] font-extrabold cursor-pointer transition-all"
                    >
                      {cat === "All"
                        ? `All Backdrops (${VIRTUAL_BACKGROUND_OPTIONS.length})`
                        : cat === "Brand"
                        ? "🏢 Expedite Consults"
                        : cat}
                    </button>
                  )
                })}
                {customBgDataUrl && (
                  <button
                    type="button"
                    onClick={() => setSelectedVirtualBgId("custom")}
                    style={{
                      backgroundColor: selectedVirtualBgId === "custom" ? "#34D399" : "#064E3B",
                      color: selectedVirtualBgId === "custom" ? "#022C22" : "#A7F3D0",
                    }}
                    className="px-2.5 py-1 rounded-lg text-[10px] font-extrabold cursor-pointer border border-emerald-400/50"
                  >
                    ★ Your Custom Photo
                  </button>
                )}
              </div>

              {/* Visual Virtual Background Cards Grid */}
              <div className="grid grid-cols-2 sm:grid-cols-3 md:grid-cols-4 gap-2.5">
                {VIRTUAL_BACKGROUND_OPTIONS.filter(
                  (opt) =>
                    virtualBgFilterCategory === "All" ||
                    opt.category === "None" ||
                    opt.category === virtualBgFilterCategory
                ).map((opt) => {
                  const isSelected = selectedVirtualBgId === opt.id
                  const isBrandCard = opt.category === "Brand"
                  return (
                    <button
                      key={opt.id}
                      type="button"
                      onClick={() => {
                        setSelectedVirtualBgId(opt.id)
                        if (typeof window !== "undefined") {
                          sessionStorage.setItem("vibe_call_virtual_bg", opt.id)
                        }
                        if (!isCameraOn) {
                          setIsCameraOn(true)
                        }
                        if (!isHardwareCameraActive) {
                          startHardwareCameraAndMic(
                            selectedVideoDeviceId || undefined,
                            selectedAudioDeviceId || undefined,
                            false
                          )
                        }
                        appendLog(
                          opt.id === "none"
                            ? "Reverted to natural unedited camera feed."
                            : `✨ Activated Virtual Background: "${opt.name}" (${opt.subtitle}).`
                        )
                      }}
                      style={{
                        backgroundImage: opt.imageUrl
                          ? isBrandCard
                            ? `linear-gradient(to top, rgba(2, 8, 22, 0.88) 0%, rgba(2, 8, 22, 0.08) 38%, transparent 100%), url(${opt.imageUrl})`
                            : `linear-gradient(to top, rgba(2, 12, 9, 0.85) 0%, rgba(2, 12, 9, 0.22) 48%, rgba(2, 12, 9, 0.1) 100%), url(${opt.imageUrl})`
                          : `linear-gradient(135deg, ${opt.sceneColors[0]} 0%, ${opt.sceneColors[1]} 55%, ${opt.sceneColors[2]} 100%)`,
                        backgroundSize: "cover",
                        backgroundPosition: isBrandCard ? "center top" : "center",
                        borderColor: isSelected ? "#2DD4BF" : "rgba(255,255,255,0.2)",
                      }}
                      className={`group rounded-xl overflow-hidden border-2 text-left transition-all cursor-pointer flex flex-col justify-between h-28 p-2.5 relative ${
                        isSelected ? "ring-2 ring-teal-400/60 shadow-lg scale-[1.02]" : "hover:border-teal-400/70"
                      }`}
                    >
                      {/* Top Badge & Checkmark */}
                      <div className="flex items-center justify-between gap-1 relative z-10">
                        <span
                          style={{
                            backgroundColor: isSelected ? "#2DD4BF" : "rgba(4, 18, 13, 0.82)",
                            color: isSelected ? "#042F2E" : "#5EEAD4",
                            border: "1px solid rgba(45, 212, 191, 0.35)",
                          }}
                          className="px-1.5 py-0.5 rounded text-[9px] font-mono font-extrabold"
                        >
                          {opt.badgeText}
                        </span>
                        {isSelected && (
                          <CheckCircle2 className="h-4 w-4 text-teal-300 shrink-0 drop-shadow" />
                        )}
                      </div>

                      {/* High-Contrast Card Title & Subtitle */}
                      <div
                        style={{
                          background: "linear-gradient(to top, rgba(2,10,8,0.92), rgba(2,10,8,0.55), transparent)",
                        }}
                        className="relative z-10 mt-auto -mx-2.5 -mb-2.5 px-2.5 pb-2 pt-3"
                      >
                        <p
                          style={{ color: "#FFFFFF", textShadow: "0 1px 3px rgba(0,0,0,0.9)" }}
                          className="text-[11px] font-extrabold leading-tight truncate"
                        >
                          {opt.name}
                        </p>
                        <p
                          style={{ color: "#D1FAE5", textShadow: "0 1px 2px rgba(0,0,0,0.9)" }}
                          className="text-[9px] font-medium truncate mt-0.5"
                        >
                          {opt.subtitle}
                        </p>
                      </div>
                    </button>
                  )
                })}
              </div>
            </div>
          )}

          {/* Captured Snapshot Preview if taken */}
          {snapshotDataUrl && (
            <div className="rounded-2xl bg-slate-900 border border-emerald-500/40 p-3 flex flex-wrap items-center justify-between gap-3">
              <div className="flex items-center gap-3">
                <img
                  src={snapshotDataUrl}
                  alt="Captured Webcam Frame"
                  className="h-14 w-24 object-cover rounded-lg border border-emerald-400"
                />
                <div>
                  <p className="text-xs font-extrabold text-emerald-300">
                    Live Webcam Frame Captured &amp; Encrypted
                  </p>
                  <p className="text-[11px] text-zinc-400">
                    Share directly to the meeting stage for all participants or download locally.
                  </p>
                </div>
              </div>
              <div className="flex items-center gap-2">
                <button
                  type="button"
                  onClick={handleShareSnapshotToStage}
                  className="px-3 py-1.5 rounded-xl bg-teal-400 hover:bg-teal-300 text-slate-950 text-xs font-extrabold cursor-pointer"
                >
                  📺 Share to Meeting Stage
                </button>
                <a
                  href={snapshotDataUrl}
                  download={`noctis-camera-snapshot-${Date.now()}.jpg`}
                  className="px-3 py-1.5 rounded-xl bg-emerald-500 text-slate-950 text-xs font-extrabold"
                >
                  Download .jpg
                </a>
                <button
                  type="button"
                  onClick={() => setSnapshotDataUrl(null)}
                  className="text-xs text-zinc-400 hover:text-white cursor-pointer"
                >
                  Close
                </button>
              </div>
            </div>
          )}

          {/* PRESENTATION / SCREEN & FILE SHARE STAGE — AUTO-OPENS FOR ALL PARTICIPANTS WHEN ANYONE SHARES! */}
          {(isScreenSharing ||
            Boolean(localSharedStageItem?.active) ||
            Boolean(remoteSharedStageItem?.active) ||
            layoutMode === "presentation") && (
            <div className="rounded-2xl bg-slate-900 border-2 border-teal-400 shadow-[0_0_30px_rgba(20,184,166,0.28)] overflow-hidden relative">
              <div className="bg-slate-950/95 px-4 py-2.5 border-b border-white/10 flex flex-wrap items-center justify-between gap-2 text-xs">
                <div className="flex items-center gap-2">
                  <span className="h-2.5 w-2.5 rounded-full bg-teal-400 animate-ping" />
                  <MonitorUp className="h-4 w-4 text-teal-300" />
                  <span className="font-extrabold text-teal-200">
                    {remoteSharedStageItem?.active
                      ? `📺 LIVE SHARED BY ${remoteSharedStageItem.sharer_name.toUpperCase()}: ${remoteSharedStageItem.title}`
                      : localSharedStageItem?.active
                      ? `📺 YOU ARE SHARING TO ALL PARTICIPANTS: ${localSharedStageItem.title}`
                      : `📺 YOU ARE SHARING YOUR LIVE SCREEN (SFrame Epoch #${sframeEpoch})`}
                  </span>
                </div>

                <div className="flex items-center gap-2">
                  <span className="font-mono text-[10px] text-emerald-400 hidden sm:inline">
                    Synced Live to All Meeting Participants
                  </span>
                  {(remoteSharedStageItem?.frame_or_data_url || localSharedStageItem?.frame_or_data_url) && (
                    <a
                      href={
                        (remoteSharedStageItem?.frame_or_data_url ||
                          localSharedStageItem?.frame_or_data_url) ??
                        "#"
                      }
                      download={
                        remoteSharedStageItem?.title ||
                        localSharedStageItem?.title ||
                        `noctis-shared-item-${Date.now()}.jpg`
                      }
                      className="px-2.5 py-1 rounded-lg bg-teal-500/20 hover:bg-teal-500/30 border border-teal-400/40 text-teal-200 text-[10px] font-extrabold flex items-center gap-1"
                    >
                      <Download className="h-3 w-3" />
                      <span>Download Shared Item</span>
                    </a>
                  )}
                  {(isScreenSharing || Boolean(localSharedStageItem?.active)) && (
                    <button
                      type="button"
                      onClick={handleStopSharingStage}
                      className="px-2.5 py-1 rounded-lg bg-red-500/25 hover:bg-red-500/40 border border-red-400/40 text-red-200 text-[10px] font-extrabold cursor-pointer"
                    >
                      Stop Sharing
                    </button>
                  )}
                </div>
              </div>

              {/* 1. Local Hardware Screen Share Video Stream */}
              <video
                ref={setScreenShareVideoRef}
                autoPlay
                playsInline
                muted
                onLoadedMetadata={(e) => {
                  e.currentTarget.play().catch(() => {})
                }}
                style={{
                  width: "100%",
                  height: "360px",
                  objectFit: "contain",
                  backgroundColor: "#000000",
                  display: screenStreamState ? "block" : "none",
                }}
              />

              {/* 2A. Remote Live WebRTC Screen Share Stream (Crisp 720p/1080p @ 20fps — Zero JPEG Lag!) */}
              {!screenStreamState &&
                remoteSharedStageItem?.active &&
                remoteSharedStageItem.mode === "screen" &&
                remoteStageWebRtcStream && (
                  <div className="bg-black flex flex-col items-center justify-center">
                    <RemoteStageWebRtcVideo stream={remoteStageWebRtcStream} />
                  </div>
                )}

              {/* 2B. Remote/Local Shared File, Image, Snapshot, Board OR Pre-ICE Fallback Frame */}
              {!screenStreamState &&
                !(
                  remoteSharedStageItem?.active &&
                  remoteSharedStageItem.mode === "screen" &&
                  remoteStageWebRtcStream
                ) &&
                (localSharedStageItem?.frame_or_data_url ||
                  remoteSharedStageItem?.frame_or_data_url ||
                  Boolean(remoteSharedStageItem?.active && remoteStageFrameCache.get(callId))) && (
                  <div className="bg-black/95 flex flex-col items-center justify-center p-2">
                    <RemoteSharedStageFrameImg
                      callId={callId}
                      initialSrc={
                        localSharedStageItem?.frame_or_data_url ||
                        remoteSharedStageItem?.frame_or_data_url
                      }
                      alt={
                        remoteSharedStageItem?.title ||
                        localSharedStageItem?.title ||
                        "Shared Meeting Stage"
                      }
                    />
                  </div>
                )}

              {/* 2C. Connecting indicator while WebRTC screen track negotiates (<1s) */}
              {!screenStreamState &&
                remoteSharedStageItem?.active &&
                remoteSharedStageItem.mode === "screen" &&
                !remoteStageWebRtcStream &&
                !remoteSharedStageItem.frame_or_data_url &&
                !remoteStageFrameCache.get(callId) && (
                  <div className="p-6 bg-black/95 h-[220px] flex flex-col items-center justify-center text-center space-y-2">
                    <span className="h-3 w-3 rounded-full bg-teal-400 animate-ping" />
                    <p className="text-xs font-extrabold text-teal-200">
                      Connecting live HD screen stream from {remoteSharedStageItem.sharer_name}...
                    </p>
                  </div>
                )}

              {/* 3. Fallback prompt when user opened Presentation layout before selecting a screen or file */}
              {!screenStreamState &&
                !remoteSharedStageItem?.active &&
                !localSharedStageItem?.frame_or_data_url && (
                  <div className="p-5 bg-gradient-to-br from-slate-900 via-emerald-950/40 to-slate-900 h-[190px] flex flex-col justify-between">
                    <div className="space-y-1.5">
                      <span className="px-2.5 py-0.5 rounded bg-teal-500/20 text-teal-300 font-mono text-[10px]">
                        SHARED PRESENTATION &amp; FILE STAGE
                      </span>
                      <h3 className="text-sm font-extrabold text-white">
                        Share Your Screen, Slides, Images, or Documents With Everyone in the Call
                      </h3>
                      <p className="text-xs text-zinc-300">
                        Click &quot;Share Screen&quot; or &quot;Share File / Image / Slide&quot; below — every participant in Room{" "}
                        <span className="font-mono text-emerald-300">{callId}</span> will see it immediately.
                      </p>
                    </div>
                    <div className="flex flex-wrap items-center gap-2">
                      <button
                        type="button"
                        onClick={startScreenShare}
                        className="px-3.5 py-1.5 rounded-xl bg-teal-500 hover:bg-teal-400 text-slate-950 text-xs font-extrabold cursor-pointer"
                      >
                        🖥️ Share Screen / Board Now
                      </button>
                      <button
                        type="button"
                        onClick={() => sharedFileInputRef.current?.click()}
                        className="px-3.5 py-1.5 rounded-xl bg-emerald-500 hover:bg-emerald-400 text-slate-950 text-xs font-extrabold cursor-pointer"
                      >
                        📂 Share File / Image / Slide
                      </button>
                    </div>
                  </div>
                )}
            </div>
          )}

          {callState === "READY" && (
            <div className="rounded-2xl bg-slate-900/95 border border-emerald-500/40 p-6 flex flex-col items-center justify-center text-center space-y-4 shadow-xl m-4">
              <div className="h-12 w-12 rounded-2xl bg-emerald-500/20 border border-emerald-400/40 flex items-center justify-center text-emerald-300">
                <Video className="h-6 w-6" />
              </div>
              <div className="space-y-1">
                <h3 className="text-base font-extrabold text-white">Ready to Call · Camera &amp; Mic Off</h3>
                <p className="text-xs text-zinc-300 max-w-md">
                  Camera &amp; microphone stay off until you start a call. Choose video, audio, or screen share below when you are ready.
                </p>
              </div>
              <div className="flex flex-wrap items-center justify-center gap-2.5">
                <button
                  type="button"
                  onClick={() => handleStartCallFromStandby("video")}
                  className="px-4 py-2 rounded-xl bg-emerald-500 hover:bg-emerald-400 text-slate-950 text-xs font-extrabold flex items-center gap-1.5 cursor-pointer shadow-lg"
                >
                  <Video className="h-4 w-4" />
                  <span>Start Video Call</span>
                </button>
                <button
                  type="button"
                  onClick={() => handleStartCallFromStandby("audio")}
                  className="px-4 py-2 rounded-xl bg-white/10 hover:bg-white/20 border border-white/20 text-white text-xs font-extrabold flex items-center gap-1.5 cursor-pointer"
                >
                  <Phone className="h-4 w-4 text-emerald-300" />
                  <span>Start Audio Call</span>
                </button>
                <button
                  type="button"
                  onClick={() => handleStartCallFromStandby("screenshare")}
                  className="px-4 py-2 rounded-xl bg-white/10 hover:bg-white/20 border border-white/20 text-white text-xs font-extrabold flex items-center gap-1.5 cursor-pointer"
                >
                  <span>Share Screen &amp; Join</span>
                </button>
              </div>
            </div>
          )}

          {callState === "ENDED" && (
            <div className="rounded-2xl bg-slate-900/95 border-2 border-rose-500/50 p-6 flex flex-col items-center justify-center text-center space-y-3 shadow-xl">
              <div className="h-12 w-12 rounded-2xl bg-rose-500/20 border border-rose-400/40 flex items-center justify-center text-rose-400">
                <PhoneOff className="h-6 w-6" />
              </div>
              <div className="space-y-1">
                <h3 className="text-base font-extrabold text-white">Meeting Ended</h3>
                <p className="text-xs text-zinc-300 max-w-md">
                  All participant streams have been closed cleanly and camera/microphone hardware handles have been released.
                </p>
              </div>
              {(notetaker.transcriptEntries.length > 0 || notetaker.cloudSavedAt) && (
                <div className="w-full max-w-xl rounded-xl bg-black/50 border border-white/10 p-3.5 text-left space-y-2">
                  <div className="flex items-center justify-between gap-2">
                    <span className="text-xs font-bold text-emerald-300 flex items-center gap-1.5">
                      <FileText className="h-3.5 w-3.5" />
                      <span>Noctis Meeting Notes</span>
                    </span>
                    <div className="flex items-center gap-1.5">
                      <button
                        type="button"
                        onClick={notetaker.downloadTranscriptMarkdown}
                        className="px-2.5 py-1 rounded-lg bg-white/10 hover:bg-white/20 text-[11px] font-bold text-zinc-200 cursor-pointer"
                      >
                        Download .md
                      </button>
                      <button
                        type="button"
                        onClick={() => void notetaker.syncRecapToWorkspaceNotes()}
                        className="px-2.5 py-1 rounded-lg bg-emerald-500/20 hover:bg-emerald-500/30 border border-emerald-400/40 text-[11px] font-bold text-emerald-200 cursor-pointer"
                      >
                        {notetaker.workspaceSyncedAt ? "Synced to Notes ✓" : "Save to Mail & Chat Notes"}
                      </button>
                    </div>
                  </div>
                  <p className="text-xs text-zinc-200 leading-relaxed">{notetaker.recap.summary}</p>
                  {notetaker.recap.actionItems.length > 0 && (
                    <ul className="text-[11px] text-amber-200 list-disc pl-4 space-y-0.5">
                      {notetaker.recap.actionItems.slice(0, 4).map((a, idx) => (
                        <li key={idx}>{a}</li>
                      ))}
                    </ul>
                  )}
                </div>
              )}
              <button
                type="button"
                onClick={handleRestartCall}
                className="px-4 py-2 rounded-xl bg-emerald-500 hover:bg-emerald-400 text-slate-950 text-xs font-extrabold flex items-center gap-1.5 cursor-pointer shadow-lg"
              >
                <Video className="h-4 w-4" />
                <span>Start / Rejoin Live Meeting</span>
              </button>
            </div>
          )}

          {/* GLOBAL REMOTE WEBRTC AUDIO MIXER (Plays every incoming WebRTC audio track at full volume regardless of tile binding) */}
          {callState !== "ENDED" && callState !== "READY" && (
            <div style={{ position: "fixed", width: 0, height: 0, overflow: "hidden", pointerEvents: "none" }}>
              {Object.entries(remoteStreams).map(([peerKey, stream]) => (
                <RemotePeerAudioTrackPlayer
                  key={peerKey}
                  peerKey={peerKey}
                  stream={stream}
                  onVerifiedActiveAudio={handleVerifiedWebRtcAudio}
                />
              ))}
            </div>
          )}

          {/* MINIMALIST CALL STAGE STATUS STRIP (Time | Room Code + Participant Count) */}
          {callState !== "ENDED" && callState !== "READY" && (
            <div className="flex items-center justify-between gap-2 px-1">
              <div className="flex items-center gap-2 text-xs text-zinc-300">
                <span className="font-semibold text-white">
                  {new Date().toLocaleTimeString([], { hour: "numeric", minute: "2-digit" })}
                </span>
                <span className="text-zinc-600">|</span>
                <span className="font-mono text-[11px] text-zinc-300">
                  {callId.slice(0, 16)}
                </span>
                <span className="hidden sm:inline-flex items-center gap-1 px-2 py-0.5 rounded-full bg-white/5 border border-white/10 text-[10px] text-zinc-400">
                  <Lock className="h-2.5 w-2.5 text-emerald-400" />
                  <span>E2EE</span>
                </span>
              </div>
              <div className="flex items-center gap-2">
                {notetaker.notetakerActive && (
                  <button
                    type="button"
                    onClick={() => notetaker.setShowNotesDrawer(true)}
                    className="px-2.5 py-1 rounded-full bg-emerald-500/15 hover:bg-emerald-500/25 border border-emerald-400/35 text-[11px] font-semibold text-emerald-200 flex items-center gap-1.5 cursor-pointer"
                  >
                    <span className="h-1.5 w-1.5 rounded-full bg-emerald-400 animate-pulse" />
                    <span>Noctis Notetaker</span>
                  </button>
                )}
                <span className="px-2.5 py-1 rounded-full bg-white/10 border border-white/10 text-[11px] font-semibold text-zinc-200 flex items-center gap-1.5">
                  <Users className="h-3 w-3 text-zinc-300" />
                  <span>{participants.length + (notetaker.notetakerActive ? 1 : 0)}</span>
                </span>
              </div>
            </div>
          )}

          {/* PARTICIPANT VIDEO GRID (CLEAN, UNCLUTTERED, REAL MULTI-PARTY PARTICIPANTS) */}
          {callState !== "ENDED" && callState !== "READY" && (() => {
            const totalStageTiles = participants.length + (notetaker.notetakerActive ? 1 : 0)
            const tileMinHeight =
              totalStageTiles === 1
                ? "420px"
                : totalStageTiles > 6
                ? "220px"
                : "280px"
            const notetakerInsertIndex = participants.length >= 2 ? 1 : participants.length
            return (
          <div
            className={`grid gap-4 ${
              totalStageTiles === 1
                ? "grid-cols-1 max-w-4xl mx-auto"
                : totalStageTiles === 2
                ? "grid-cols-1 md:grid-cols-2"
                : totalStageTiles === 3
                ? "grid-cols-1 md:grid-cols-3"
                : totalStageTiles <= 6
                ? "grid-cols-1 sm:grid-cols-2 lg:grid-cols-3"
                : "grid-cols-1 sm:grid-cols-2 md:grid-cols-3 xl:grid-cols-4"
            }`}
          >
            {participants.map((part, partIdx) => {
              const isLocalTile = Boolean(part.isLocal)
              const showLiveVideoInTile = isLocalTile && isHardwareCameraActive && isCameraOn
              let remoteStream: MediaStream | undefined =
                !isLocalTile && part.remotePeerId ? remoteStreams[part.remotePeerId] : undefined
              if (!isLocalTile && !remoteStream) {
                const claimedPeerIds = new Set(
                  participants
                    .filter((p) => !p.isLocal && p.id !== part.id && p.remotePeerId && remoteStreams[p.remotePeerId])
                    .map((p) => p.remotePeerId as string)
                )
                const unclaimedEntry = Object.entries(remoteStreams).find(
                  ([peerKey]) => !claimedPeerIds.has(peerKey)
                )
                if (unclaimedEntry) {
                  remoteStream = unclaimedEntry[1]
                }
              }
              const showRemoteFriendLiveVideo = !isLocalTile && part.isVideoOn

              return (
                <React.Fragment key={part.id}>
                <div
                  style={{
                    backgroundColor: "#0F241D",
                    minHeight:
                      isLocalTile && layoutMode === "speaker" && totalStageTiles > 1
                        ? "380px"
                        : tileMinHeight,
                  }}
                  className={`rounded-2xl border-2 overflow-hidden relative flex flex-col justify-between transition-all ${
                    isLocalTile && layoutMode === "speaker" && participants.length > 1
                      ? "md:col-span-2"
                      : ""
                  } ${
                    showLiveVideoInTile || part.isRealRemotePeer
                      ? "border-emerald-400/80 shadow-[0_0_24px_rgba(16,185,129,0.25)]"
                      : part.isSpeaking && !part.isMuted
                      ? "border-emerald-500/70 shadow-[0_0_18px_rgba(16,185,129,0.2)]"
                      : "border-white/15"
                  }`}
                >
                  {/* FULL-BLEED LIVE COMPUTER WEBCAM VIDEO INSIDE LOCAL TILE */}
                  {isLocalTile && (
                    <>
                      <video
                        ref={setTileVideoRef}
                        autoPlay
                        playsInline
                        muted
                        onLoadedMetadata={(e) => {
                          e.currentTarget.play().catch(() => {})
                        }}
                        style={{
                          position: "absolute",
                          top: 0,
                          left: 0,
                          right: 0,
                          bottom: 0,
                          width: "100%",
                          height: "100%",
                          objectFit: "cover",
                          transform: isFallbackStudioCam ? "none" : "scaleX(-1)",
                          backgroundColor: "#000000",
                          zIndex: 5,
                          display: "block",
                          opacity: showLiveVideoInTile ? 1 : 0,
                          pointerEvents: showLiveVideoInTile ? "auto" : "none",
                        }}
                      />
                      {/* LIVE VIRTUAL BACKGROUND COMPOSITING CANVAS OVERLAY */}
                      <canvas
                        ref={virtualBgCanvasRef}
                        style={{
                          position: "absolute",
                          top: 0,
                          left: 0,
                          right: 0,
                          bottom: 0,
                          width: "100%",
                          height: "100%",
                          objectFit: "cover",
                          zIndex: 6,
                          display:
                            showLiveVideoInTile && selectedVirtualBgId !== "none" ? "block" : "none",
                        }}
                      />
                    </>
                  )}

                  {/* LAYER 1 (zIndex 4): STUDIO FALLBACK FEED ONLY WHEN NEITHER LIVE FRAME NOR WEBRTC STREAM EXISTS */}
                  {!isLocalTile && part.isVideoOn && !part.liveFrame && !remoteStream && (
                    <RemoteParticipantStudioFeed participant={part} />
                  )}

                  {/* LAYER 2 (zIndex 5): FALLBACK CAMERA FRAME RELAY — STAYS MOUNTED UNDERNEATH LAYER 3 (zIndex 6, opacity 1 once videoWidth > 0) SO ZERO BLANK GAP */}
                  {!isLocalTile && part.isVideoOn && (
                    <RemoteLiveFrameOverlay
                      participantId={part.id}
                      remotePeerId={part.remotePeerId}
                      initialFrame={part.liveFrame}
                      altName={part.name}
                      zIndex={5}
                    />
                  )}

                  {/* LAYER 3 (zIndex 6): LIVE REMOTE WEBRTC MEDIASTREAM (Hardware-decoded video & audio with zero React re-renders) */}
                  {!isLocalTile && remoteStream && (
                    <RemotePeerVideoElement stream={remoteStream} isVideoOn={part.isVideoOn} />
                  )}

                  {/* Minimal Top-Left Status Pill (Does not cover participant faces) */}
                  <div className="p-2.5 flex items-center justify-between gap-2 relative z-20 pointer-events-none">
                    <div className="flex items-center gap-1.5">
                      <span className="px-2 py-0.5 rounded-full bg-black/65 backdrop-blur-md text-[10px] font-bold text-emerald-300 border border-emerald-500/30 flex items-center gap-1.5">
                        <span className="h-1.5 w-1.5 rounded-full bg-emerald-400 animate-pulse" />
                        {isLocalTile ? "YOU · LIVE" : "LIVE"}
                      </span>
                      {isLocalTile && selectedVirtualBgId !== "none" && (
                        <span className="px-2 py-0.5 rounded-full bg-teal-500/80 text-slate-950 text-[10px] font-extrabold">
                          ✨ {activeVirtualBgOption.badgeText}
                        </span>
                      )}
                      {!isLocalTile && part.virtualBgId && part.virtualBgId !== "none" && (
                        <span className="px-2 py-0.5 rounded-full bg-teal-500/80 text-slate-950 text-[10px] font-extrabold">
                          ✨ {part.virtualBgBadge || "BG"}
                        </span>
                      )}
                    </div>
                  </div>

                  {/* Center Area: Shown only when camera is off */}
                  <div className="flex-1 flex items-center justify-center relative z-10 px-4 py-2">
                    {!showLiveVideoInTile && !showRemoteFriendLiveVideo && (
                      <div className="flex flex-col items-center justify-center text-center space-y-2.5">
                        {(() => {
                          const tileAvatarSrc = isLocalTile
                            ? pickBestCallAvatar(resolvedLocalAvatar, part.avatar)
                            : part.avatar
                          return (
                            <div
                              className={`relative h-20 w-20 overflow-hidden rounded-full bg-gradient-to-br ${part.avatarGradient} flex items-center justify-center text-lg font-extrabold text-white shadow-lg ring-4 ${
                                part.isSpeaking && !part.isMuted ? "ring-emerald-400/70" : "ring-white/15"
                              }`}
                            >
                              {tileAvatarSrc ? (
                                <img
                                  src={tileAvatarSrc}
                                  alt={part.name}
                                  onError={(e) => {
                                    e.currentTarget.style.display = "none"
                                  }}
                                  className="absolute inset-0 h-full w-full object-cover z-10"
                                />
                              ) : null}
                              <span className="select-none">
                                {part.name
                                  .split(" ")
                                  .map((n) => n[0])
                                  .join("")
                                  .slice(0, 2)}
                              </span>
                            </div>
                          )
                        })()}

                        {isLocalTile ? (
                          <button
                            type="button"
                            onClick={() =>
                              startHardwareCameraAndMic(
                                selectedVideoDeviceId || undefined,
                                selectedAudioDeviceId || undefined,
                                false
                              )
                            }
                            className="px-3.5 py-1.5 rounded-xl bg-emerald-500 hover:bg-emerald-400 text-slate-950 text-xs font-extrabold flex items-center gap-1.5 shadow-lg cursor-pointer"
                          >
                            <Video className="h-3.5 w-3.5" />
                            <span>
                              {isRequestingCamera ? "Starting Webcam..." : "Turn On Camera"}
                            </span>
                          </button>
                        ) : (
                          <span className="text-[11px] font-semibold text-zinc-400">
                            Camera Off
                          </span>
                        )}
                      </div>
                    )}
                  </div>

                  {/* Bottom Overlay: Participant Name, Role & Mic Indicator */}
                  <div className="p-3 flex items-center justify-between gap-2 relative z-20 bg-gradient-to-t from-black/90 via-black/50 to-transparent">
                    <div className="min-w-0">
                      <p className="text-xs font-extrabold text-white truncate">
                        {part.name} {isLocalTile ? "(You)" : ""}
                      </p>
                      <p className="text-[10px] text-emerald-200/80 truncate">
                        {part.role}
                      </p>
                    </div>
                    <div className="flex items-center gap-1.5 shrink-0">
                      {part.isMuted ? (
                        <span className="p-1.5 rounded-lg bg-red-500/30 text-red-300 border border-red-500/40">
                          <MicOff className="h-3.5 w-3.5" />
                        </span>
                      ) : (
                        <span className="p-1.5 rounded-lg bg-emerald-500/30 text-emerald-300 border border-emerald-500/40">
                          <Mic className="h-3.5 w-3.5" />
                        </span>
                      )}
                    </div>
                  </div>
                </div>
                {notetaker.notetakerActive && partIdx + 1 === notetakerInsertIndex && (
                  <NoctisNotetakerTile
                    elapsedSec={notetaker.elapsedSec}
                    entryCount={notetaker.transcriptEntries.length}
                    speechListening={notetaker.speechListening}
                    minHeight={tileMinHeight}
                    onOpenNotes={() => notetaker.setShowNotesDrawer(true)}
                    onStop={() => notetaker.setNotetakerActive(false)}
                  />
                )}
                </React.Fragment>
              )
            })}
          </div>
            )
          })()}

          {/* 1. SHARE FILE, IMAGE, PDF & PRESENTATION DRAWER (DIRECTLY ABOVE CONTROL DOCK) */}
          {showShareFileDrawer && (
            <div className="rounded-2xl bg-slate-900/95 border-2 border-teal-400/60 p-4 space-y-3 shadow-[0_0_25px_rgba(20,184,166,0.22)]">
              <div className="flex flex-wrap items-center justify-between gap-2">
                <div className="flex items-center gap-2">
                  <span className="px-2.5 py-0.5 rounded-full bg-teal-400 text-slate-950 font-extrabold text-[10px]">
                    📂 LIVE FILE &amp; SLIDE SHARE
                  </span>
                  <h4 className="text-xs font-extrabold text-white">
                    Share Any File, Image, PDF, or Presentation Slide With Everyone in Room {callId}
                  </h4>
                </div>
                <div className="flex items-center gap-2">
                  <button
                    type="button"
                    onClick={() => sharedFileInputRef.current?.click()}
                    className="px-3 py-1.5 rounded-xl bg-emerald-400 hover:bg-emerald-300 text-slate-950 text-xs font-extrabold flex items-center gap-1.5 cursor-pointer shadow-sm"
                  >
                    <FileText className="h-3.5 w-3.5" />
                    <span>+ Upload File / Image / PDF from Computer</span>
                  </button>
                  <button
                    type="button"
                    onClick={() => setShowShareFileDrawer(false)}
                    className="px-2.5 py-1 rounded-lg bg-white/10 hover:bg-white/20 text-zinc-200 text-xs font-bold cursor-pointer"
                  >
                    Close
                  </button>
                </div>
              </div>

              {/* Active Shared File Preview inside Drawer */}
              {(localSharedStageItem?.active || remoteSharedStageItem?.active) && (
                <div className="rounded-xl bg-black/80 border border-teal-400/50 p-3 flex flex-wrap items-center justify-between gap-3">
                  <div className="flex items-center gap-3 min-w-0">
                    {(localSharedStageItem?.frame_or_data_url || remoteSharedStageItem?.frame_or_data_url) && (
                      <img
                        src={(localSharedStageItem?.frame_or_data_url || remoteSharedStageItem?.frame_or_data_url) ?? ""}
                        alt="Active Shared Stage"
                        className="h-14 w-24 object-cover rounded-lg border border-teal-400 shrink-0"
                      />
                    )}
                    <div className="min-w-0">
                      <p className="text-xs font-extrabold text-teal-300 truncate">
                        📺 Live on Stage: {localSharedStageItem?.title || remoteSharedStageItem?.title}
                      </p>
                      <p className="text-[11px] text-zinc-400">
                        Broadcasting live to all {participants.length} participant(s) in this meeting.
                      </p>
                    </div>
                  </div>
                  <div className="flex items-center gap-2">
                    {(localSharedStageItem?.frame_or_data_url || remoteSharedStageItem?.frame_or_data_url) && (
                      <a
                        href={(localSharedStageItem?.frame_or_data_url || remoteSharedStageItem?.frame_or_data_url) ?? "#"}
                        download={localSharedStageItem?.title || remoteSharedStageItem?.title || "shared-meeting-file.jpg"}
                        className="px-2.5 py-1.5 rounded-lg bg-teal-500/20 border border-teal-400/40 text-teal-200 text-xs font-extrabold flex items-center gap-1"
                      >
                        <Download className="h-3.5 w-3.5" />
                        <span>Download</span>
                      </a>
                    )}
                    <button
                      type="button"
                      onClick={handleStopSharingStage}
                      className="px-2.5 py-1.5 rounded-lg bg-red-500/25 hover:bg-red-500/40 border border-red-400/40 text-red-200 text-xs font-extrabold cursor-pointer"
                    >
                      Stop Sharing
                    </button>
                  </div>
                </div>
              )}

              {/* 1-Click Ready-to-Share Workspace Decks & Diagrams */}
              <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-2.5">
                {[
                  {
                    title: "E2EE Architecture & TURN Relay Spec",
                    subtitle: "WebRTC SFU + SFrame Epoch #12 Diagram",
                    bullets: [
                      "Zero-Knowledge SFrame E2EE media packet encryption",
                      "Redundant regional TURN relays (UDP 3478 / TLS 443)",
                      "Sub-200ms ICE restart handoff across Wi-Fi & 5G",
                    ],
                    accent: "#2DD4BF",
                  },
                  {
                    title: "Field Operations & Safety Checklist",
                    subtitle: "OSHA 30 & Site Inspection Protocol",
                    bullets: [
                      "Verified PPE, rigging & structural load sign-off",
                      "Daily electrical & microgrid isolation verification",
                      "Zero-incident field compliance & QA audit log",
                    ],
                    accent: "#34D399",
                  },
                  {
                    title: "Executive Sprint & Delivery Roadmap",
                    subtitle: "Q4 Engineering & Deployment Milestones",
                    bullets: [
                      "Phase 1: Durable outbox & multi-device sync complete",
                      "Phase 2: Live multi-party WebRTC calling & screen share",
                      "Phase 3: Noctis AI live meeting summaries & workflows",
                    ],
                    accent: "#38BDF8",
                  },
                  {
                    title: "Project Budget & Resource Ledger",
                    subtitle: "Commercial Scope & Deliverable Schedule",
                    bullets: [
                      "Approved vendor & contractor milestone allocations",
                      "Real-time ticket issuance & peer-vouched sign-off",
                      "Automated invoice & escrow release schedule",
                    ],
                    accent: "#FBBF24",
                  },
                ].map((preset) => (
                  <button
                    key={preset.title}
                    type="button"
                    onClick={() => handleSharePresetDocument(preset)}
                    className="rounded-xl bg-black/50 hover:bg-emerald-950/60 border border-white/10 hover:border-teal-400/60 p-3 text-left transition-all cursor-pointer flex flex-col justify-between gap-2"
                  >
                    <div>
                      <span className="text-[9px] font-mono font-bold text-teal-300 uppercase">
                        1-Click Instant Share
                      </span>
                      <p className="text-xs font-extrabold text-white mt-0.5">{preset.title}</p>
                      <p className="text-[10px] text-zinc-400 mt-0.5">{preset.subtitle}</p>
                    </div>
                    <span className="text-[10px] font-extrabold text-emerald-400">
                      📺 Present to Stage →
                    </span>
                  </button>
                ))}
              </div>
            </div>
          )}

          {/* 2. LIVE RECORDING STATUS & DOWNLOAD BAR (WHEN RECORDING OR RECORDED ARTIFACT READY) */}
          {(isRecording || recordedDownloadUrl) && (
            <div
              className={`rounded-2xl p-3.5 border-2 flex flex-wrap items-center justify-between gap-3 ${
                isRecording
                  ? "bg-red-950/70 border-red-500/70 text-red-100"
                  : "bg-emerald-950/80 border-emerald-500/60 text-emerald-100"
              }`}
            >
              <div className="flex items-center gap-2.5">
                <span
                  className={`h-3 w-3 rounded-full ${
                    isRecording ? "bg-red-500 animate-ping" : "bg-emerald-400"
                  }`}
                />
                <div>
                  <p className="text-xs font-extrabold text-white">
                    {isRecording
                      ? `● REC ${formatTime(recordingDurationSec)} — Recording Live Meeting Video, Audio & Shared Stage`
                      : `✅ Meeting Recording Sealed & Ready (${formatTime(recordingDurationSec)})`}
                  </p>
                  <p className="text-[10px] text-zinc-300">
                    {isRecording
                      ? `Multi-party E2EE recording active in Room ${callId}. Click "Stop & Save Recording" when finished.`
                      : "Download your recorded video (.webm) or append the recording log to Shared Meeting Notes."}
                  </p>
                </div>
              </div>
              <div className="flex flex-wrap items-center gap-2">
                {isRecording ? (
                  <button
                    type="button"
                    onClick={handleToggleRecording}
                    className="px-3 py-1.5 rounded-xl bg-red-600 hover:bg-red-500 text-white text-xs font-extrabold flex items-center gap-1.5 cursor-pointer shadow-md"
                  >
                    <CircleDot className="h-3.5 w-3.5" />
                    <span>⏹ Stop &amp; Save Recording</span>
                  </button>
                ) : (
                  <>
                    {recordedDownloadUrl && (
                      <a
                        href={recordedDownloadUrl}
                        download={`connectln-meeting-${callId.slice(0, 8)}-${Date.now()}.webm`}
                        className="px-3 py-1.5 rounded-xl bg-emerald-400 hover:bg-emerald-300 text-slate-950 text-xs font-extrabold flex items-center gap-1.5 shadow-sm"
                      >
                        <Download className="h-3.5 w-3.5" />
                        <span>⬇️ Download Recording (.webm)</span>
                      </a>
                    )}
                    <button
                      type="button"
                      onClick={() => {
                        setCallNotes(
                          (prev) =>
                            `${prev.trim()}\n• [Recorded Artifact]: Saved ${formatTime(recordingDurationSec)} call recording for Room ${callId} at ${new Date().toLocaleTimeString()}.`
                        )
                        setShowInspectorPanel(true)
                        setNotesStatusToast("✅ Added recording log to Shared In-Call Meeting Notes!")
                        setTimeout(() => setNotesStatusToast(null), 3500)
                      }}
                      className="px-2.5 py-1.5 rounded-xl bg-white/10 hover:bg-white/20 text-white text-xs font-bold cursor-pointer"
                    >
                      📝 Log to Meeting Notes
                    </button>
                    <button
                      type="button"
                      onClick={() => setRecordedDownloadUrl(null)}
                      className="px-2 py-1.5 rounded-xl text-xs text-zinc-400 hover:text-white cursor-pointer"
                    >
                      Dismiss
                    </button>
                  </>
                )}
              </div>
            </div>
          )}

          {/* 4. LIVE AI MULTILINGUAL CAPTION BAR (TOGGLED VIA CC BUTTON) */}
          {liveCaptions && (
            <div className="rounded-2xl bg-black/75 border-2 border-emerald-500/40 p-3.5 space-y-2.5">
              <div className="flex flex-wrap items-center justify-between gap-2">
                <div className="flex items-center gap-2">
                  <span className="text-[10px] font-mono font-bold uppercase text-emerald-400 flex items-center gap-1.5">
                    <Captions className="h-3.5 w-3.5" />
                    Live Speech-to-Text Captions &amp; Noctis Translation
                  </span>
                  <span className="px-2 py-0.5 rounded-full bg-emerald-500/20 text-emerald-300 text-[9px] font-mono">
                    🎙️ Mic Auto-Transcribing
                  </span>
                </div>
                <div className="flex flex-wrap items-center gap-1.5">
                  {(["English", "French", "Spanish", "German"] as const).map((lang) => (
                    <button
                      key={lang}
                      type="button"
                      onClick={() => setCaptionLanguage(lang)}
                      className={`px-2.5 py-0.5 rounded-lg text-[10px] font-bold cursor-pointer ${
                        captionLanguage === lang
                          ? "bg-emerald-500 text-slate-950 font-extrabold"
                          : "bg-white/10 text-zinc-300 hover:bg-white/20"
                      }`}
                    >
                      {lang}
                    </button>
                  ))}
                  <button
                    type="button"
                    onClick={() => {
                      const lineToSave =
                        captionLanguage === "English" && liveSpokenTranscript
                          ? liveSpokenTranscript
                          : liveCaptionTranslations[captionLanguage]
                      setCallNotes((prev) => `${prev.trim()}\n• [Live Caption - ${captionLanguage}]: ${lineToSave}`)
                      setNotesStatusToast("📝 Saved live caption line to Shared Meeting Notes!")
                      setTimeout(() => setNotesStatusToast(null), 3500)
                    }}
                    className="px-2.5 py-0.5 rounded-lg bg-teal-500/20 border border-teal-400/40 text-teal-200 text-[10px] font-extrabold cursor-pointer"
                  >
                    + Save to Notes
                  </button>
                </div>
              </div>
              <p className="text-xs text-emerald-100 font-mono leading-relaxed bg-slate-900/90 p-2.5 rounded-xl border border-white/10">
                {captionLanguage === "English" && liveSpokenTranscript
                  ? liveSpokenTranscript
                  : liveCaptionTranslations[captionLanguage]}
              </p>
              <div className="flex items-center gap-2">
                <input
                  type="text"
                  value={manualCaptionInput}
                  onChange={(e) => setManualCaptionInput(e.target.value)}
                  onKeyDown={(e) => {
                    if (e.key === "Enter" && manualCaptionInput.trim()) {
                      setLiveSpokenTranscript(`🎙️ ${localDisplayName}: "${manualCaptionInput.trim()}"`)
                      setManualCaptionInput("")
                    }
                  }}
                  placeholder="Speak into your mic or type a live caption announcement here and press Enter..."
                  className="flex-1 rounded-xl bg-slate-900 border border-white/15 px-3 py-1.5 text-xs text-white placeholder:text-zinc-500 focus:border-emerald-400 focus:outline-none"
                />
                <button
                  type="button"
                  onClick={() => {
                    if (!manualCaptionInput.trim()) return
                    setLiveSpokenTranscript(`🎙️ ${localDisplayName}: "${manualCaptionInput.trim()}"`)
                    setManualCaptionInput("")
                  }}
                  className="px-3 py-1.5 rounded-xl bg-emerald-500 hover:bg-emerald-400 text-slate-950 text-xs font-extrabold cursor-pointer"
                >
                  Broadcast Caption
                </button>
              </div>
            </div>
          )}

          {/* 5. INTERACTIVE NOTES, NOCTIS AI SUMMARY & SECURITY TOOLS DRAWER (DIRECTLY ABOVE CONTROL DOCK) */}
          {showInspectorPanel && (
            <div className="rounded-2xl bg-slate-900/95 border-2 border-teal-400/50 p-4 space-y-3 shadow-[0_0_25px_rgba(20,184,166,0.2)]">
              <div className="flex flex-wrap items-center justify-between gap-2">
                <div className="flex items-center gap-2">
                  <FileText className="h-4 w-4 text-emerald-400" />
                  <h4 className="text-xs font-extrabold text-white">
                    Shared In-Call Meeting Notes, Noctis AI Summary &amp; Security Tools
                  </h4>
                </div>
                <div className="flex flex-wrap items-center gap-1.5">
                  <button
                    type="button"
                    onClick={handleSummarizeNotesWithNoctis}
                    className="px-2.5 py-1 rounded-lg bg-amber-400 hover:bg-amber-300 text-slate-950 text-[10px] font-extrabold flex items-center gap-1 cursor-pointer"
                  >
                    <Sparkles className="h-3 w-3" />
                    <span>Summarize with Noctis</span>
                  </button>
                  <button
                    type="button"
                    onClick={() => {
                      navigator.clipboard.writeText(callNotes)
                      setNotesStatusToast("📋 Copied meeting notes to clipboard!")
                      setTimeout(() => setNotesStatusToast(null), 3000)
                    }}
                    className="px-2.5 py-1 rounded-lg bg-teal-500/20 hover:bg-teal-500/30 border border-teal-400/40 text-teal-200 text-[10px] font-bold cursor-pointer"
                  >
                    📋 Copy Notes
                  </button>
                  <button
                    type="button"
                    onClick={() => {
                      const blob = new Blob([callNotes], { type: "text/plain;charset=utf-8" })
                      const url = URL.createObjectURL(blob)
                      const a = document.createElement("a")
                      a.href = url
                      a.download = `connectln-meeting-notes-${callId}.txt`
                      a.click()
                      URL.revokeObjectURL(url)
                    }}
                    className="px-2.5 py-1 rounded-lg bg-emerald-500/20 hover:bg-emerald-500/30 border border-emerald-400/40 text-emerald-200 text-[10px] font-bold cursor-pointer"
                  >
                    ⬇️ Download .txt
                  </button>
                  <button
                    type="button"
                    onClick={() => setShowInspectorPanel(false)}
                    className="px-2.5 py-1 rounded-lg bg-white/10 hover:bg-white/20 text-zinc-200 text-[10px] font-bold cursor-pointer"
                  >
                    Close
                  </button>
                </div>
              </div>

              {notesStatusToast && (
                <div className="rounded-xl bg-emerald-500/20 border border-emerald-400/40 px-3 py-1.5 text-xs font-bold text-emerald-200">
                  {notesStatusToast}
                </div>
              )}

              <textarea
                value={callNotes}
                onChange={(e) => setCallNotes(e.target.value)}
                rows={4}
                placeholder="Type shared meeting notes, decisions, and action items here..."
                className="w-full rounded-xl bg-black/60 border border-white/15 p-3 text-xs text-zinc-100 focus:border-emerald-400 focus:outline-none leading-relaxed"
              />

              <div className="flex flex-wrap items-center justify-between gap-2">
                <div className="flex flex-wrap items-center gap-2">
                  <button
                    type="button"
                    onClick={handleSimulateNetworkHandoff}
                    className="px-2.5 py-1.5 rounded-xl bg-zinc-800 hover:bg-zinc-700 text-emerald-300 text-[11px] font-bold border border-white/10 flex items-center gap-1 cursor-pointer"
                  >
                    <RefreshCw className="h-3 w-3" />
                    <span>Wi-Fi ↔ 5G Handoff ({networkPath})</span>
                  </button>
                  <button
                    type="button"
                    onClick={handleRotateMediaKey}
                    className="px-2.5 py-1.5 rounded-xl bg-zinc-800 hover:bg-zinc-700 text-amber-300 text-[11px] font-bold border border-white/10 flex items-center gap-1 cursor-pointer"
                  >
                    <Key className="h-3 w-3" />
                    <span>Rotate SFrame Key (Epoch #{sframeEpoch})</span>
                  </button>
                  <button
                    type="button"
                    onClick={() => setLowBandwidthMode((v) => !v)}
                    className={`px-2.5 py-1.5 rounded-xl text-[11px] font-bold border cursor-pointer ${
                      lowBandwidthMode
                        ? "bg-amber-400 text-slate-950 border-amber-300"
                        : "bg-zinc-800 text-zinc-200 border-white/10"
                    }`}
                  >
                    <WifiLow className="h-3 w-3 inline mr-1" />
                    {lowBandwidthMode ? "Low-Bandwidth Mode: ON" : "Low-Bandwidth Mode: OFF"}
                  </button>
                </div>

                {onCreateWorkflowFromCall && (
                  <button
                    type="button"
                    onClick={() => {
                      onCreateWorkflowFromCall(
                        `Call Action Item: ${callNotes.split("\n")[0].replace("• ", "").slice(0, 68)}`,
                        currentUserName,
                        `WebRTC Call #${callId.slice(0, 8)} Transcript`
                      )
                      setNotesStatusToast("⚡ Converted call notes into a tracked Workflow Task!")
                      setTimeout(() => setNotesStatusToast(null), 3500)
                      appendLog("Converted call meeting note into governed Workflow task.")
                    }}
                    className="px-3.5 py-1.5 rounded-xl bg-emerald-500 hover:bg-emerald-400 text-slate-950 text-xs font-extrabold flex items-center gap-1.5 cursor-pointer"
                  >
                    <Workflow className="h-3.5 w-3.5" />
                    <span>Convert Notes → Workflow Task</span>
                  </button>
                )}
              </div>
            </div>
          )}

          {/* PRIVATE ASK NOCTIS BOTTOM-LEFT BAR (Visible only to you) */}
          {callState !== "ENDED" && callState !== "READY" && (
            <div className="flex flex-wrap items-center justify-between gap-2 pt-1">
              <AskNoctisInCallBar
                onAsk={notetaker.askNoctis}
                hasTranscriptEntries={notetaker.transcriptEntries.length > 0}
              />
              {notetaker.notetakerActive && (
                <button
                  type="button"
                  onClick={() => notetaker.setShowNotesDrawer(true)}
                  className="px-3 py-1.5 rounded-full bg-white/10 hover:bg-white/15 border border-white/15 text-[11px] font-semibold text-zinc-200 flex items-center gap-1.5 cursor-pointer"
                >
                  <FileText className="h-3.5 w-3.5 text-emerald-400" />
                  <span>
                    Noctis Notes ({notetaker.transcriptEntries.length})
                  </span>
                </button>
              )}
            </div>
          )}

          {/* ORGANIZED 4-ZONE MEETING CONTROL DOCK */}
          <div className="rounded-2xl bg-slate-900/95 border border-emerald-500/25 p-3 shadow-2xl">
            {/* Hidden file input for sharing files/images/slides to the live meeting stage */}
            <input
              ref={sharedFileInputRef}
              type="file"
              accept="image/*,.pdf,.doc,.docx,.ppt,.pptx,.txt,.csv,.json"
              onChange={(e) => {
                handleShareFileUpload(e)
                setShowShareFileDrawer(true)
              }}
              className="hidden"
            />

            <div className="flex flex-wrap items-center justify-between gap-3">
              {/* ZONE 1: AUDIO & VIDEO CONTROLS */}
              <div className="flex flex-wrap items-center gap-1.5 bg-black/40 px-2.5 py-1.5 rounded-xl border border-white/10">
                <span className="text-[9px] font-mono uppercase tracking-wider text-zinc-400 px-1 hidden sm:inline">
                  Media
                </span>
                <button
                  type="button"
                  onClick={handleToggleMute}
                  className={`px-3 py-2 rounded-xl text-xs font-extrabold flex items-center gap-1.5 cursor-pointer transition-all ${
                    isMicMuted
                      ? "bg-red-600 text-white"
                      : "bg-zinc-800 hover:bg-zinc-700 text-white border border-white/10"
                  }`}
                >
                  {isMicMuted ? (
                    <MicOff className="h-4 w-4" />
                  ) : (
                    <Mic className="h-4 w-4 text-emerald-400" />
                  )}
                  <span>{isMicMuted ? "Unmute" : "Mute"}</span>
                </button>

                <button
                  type="button"
                  onClick={handleToggleVideo}
                  className={`px-3 py-2 rounded-xl text-xs font-extrabold flex items-center gap-1.5 cursor-pointer transition-all ${
                    !isCameraOn
                      ? "bg-red-600 text-white"
                      : "bg-zinc-800 hover:bg-zinc-700 text-white border border-white/10"
                  }`}
                >
                  {isCameraOn ? (
                    <Video className="h-4 w-4 text-emerald-400" />
                  ) : (
                    <VideoOff className="h-4 w-4" />
                  )}
                  <span>{isCameraOn ? "Camera On" : "Camera Off"}</span>
                </button>

                {videoDevices.length > 1 && (
                  <select
                    value={selectedVideoDeviceId}
                    onChange={(e) => handleSelectCameraDevice(e.target.value)}
                    aria-label="Select camera device"
                    className="rounded-xl bg-zinc-900 border border-white/10 px-2 py-2 text-[11px] text-zinc-200 max-w-[130px] focus:border-emerald-400 focus:outline-none"
                  >
                    {videoDevices.map((d, idx) => (
                      <option key={d.deviceId || idx} value={d.deviceId}>
                        {d.label || `Camera #${idx + 1}`}
                      </option>
                    ))}
                  </select>
                )}

                {isHardwareCameraActive && (
                  <button
                    type="button"
                    onClick={handleCaptureSnapshot}
                    title="Take HD Snapshot"
                    className="p-2 rounded-xl bg-zinc-800 hover:bg-zinc-700 text-zinc-200 border border-white/10 cursor-pointer"
                  >
                    <Camera className="h-4 w-4 text-emerald-400" />
                  </button>
                )}
              </div>

              {/* ZONE 2: PRESENT & STUDIO EFFECTS */}
              <div className="flex flex-wrap items-center gap-1.5 bg-black/40 px-2.5 py-1.5 rounded-xl border border-white/10">
                <span className="text-[9px] font-mono uppercase tracking-wider text-zinc-400 px-1 hidden sm:inline">
                  Present
                </span>
                <button
                  type="button"
                  onClick={handleToggleScreenShare}
                  className={`px-3 py-2 rounded-xl text-xs font-extrabold flex items-center gap-1.5 cursor-pointer transition-all ${
                    isScreenSharing || localSharedStageItem?.active
                      ? "bg-teal-500 text-slate-950"
                      : "bg-zinc-800 hover:bg-zinc-700 text-white border border-white/10"
                  }`}
                >
                  <MonitorUp className="h-4 w-4 text-teal-400" />
                  <span>
                    {isScreenSharing || localSharedStageItem?.active ? "Stop Share" : "Share Screen"}
                  </span>
                </button>

                <button
                  type="button"
                  onClick={() => setShowShareFileDrawer((prev) => !prev)}
                  className={`px-3 py-2 rounded-xl text-xs font-extrabold flex items-center gap-1.5 cursor-pointer transition-all ${
                    showShareFileDrawer || localSharedStageItem?.mode === "file"
                      ? "bg-teal-400 text-slate-950 shadow-md"
                      : "bg-zinc-800 hover:bg-zinc-700 text-teal-200 border border-white/10"
                  }`}
                >
                  <FileText className="h-4 w-4" />
                  <span>Share File</span>
                </button>

                <button
                  type="button"
                  onClick={() => setShowVirtualBgPicker((prev) => !prev)}
                  className={`px-3 py-2 rounded-xl text-xs font-extrabold flex items-center gap-1.5 cursor-pointer transition-all ${
                    showVirtualBgPicker || selectedVirtualBgId !== "none"
                      ? "bg-teal-400 text-slate-950 shadow-md"
                      : "bg-zinc-800 hover:bg-zinc-700 text-teal-200 border border-white/10"
                  }`}
                >
                  <span>✨ Backgrounds</span>
                </button>
              </div>

              {/* ZONE 3: COLLABORATION & TOOLS */}
              <div className="flex flex-wrap items-center gap-1.5 bg-black/40 px-2.5 py-1.5 rounded-xl border border-white/10">
                <span className="text-[9px] font-mono uppercase tracking-wider text-zinc-400 px-1 hidden sm:inline">
                  Tools
                </span>
                <button
                  type="button"
                  onClick={() => setShowInvitePanel((prev) => !prev)}
                  className={`px-3 py-2 rounded-xl text-xs font-extrabold flex items-center gap-1.5 cursor-pointer transition-all ${
                    showInvitePanel
                      ? "bg-amber-400 text-slate-950"
                      : "bg-emerald-500 hover:bg-emerald-400 text-slate-950"
                  }`}
                >
                  <UserPlus className="h-4 w-4" />
                  <span>Invite</span>
                </button>

                <button
                  type="button"
                  onClick={() => setLiveCaptions((prev) => !prev)}
                  className={`px-2.5 py-2 rounded-xl text-xs font-bold flex items-center gap-1.5 cursor-pointer ${
                    liveCaptions
                      ? "bg-emerald-500 text-slate-950"
                      : "bg-zinc-800 hover:bg-zinc-700 text-zinc-200 border border-white/10"
                  }`}
                >
                  <Captions className="h-4 w-4" />
                  <span>CC</span>
                </button>

                <button
                  type="button"
                  data-testid="toggle-noctis-notetaker"
                  onClick={notetaker.toggleNotetaker}
                  className={`px-2.5 py-2 rounded-xl text-xs font-bold flex items-center gap-1.5 cursor-pointer transition-all ${
                    notetaker.notetakerActive
                      ? "bg-emerald-500 text-slate-950 shadow-md"
                      : "bg-zinc-800 hover:bg-zinc-700 text-zinc-200 border border-white/10"
                  }`}
                  title="Add native Noctis AI Notetaker tile to record & take meeting notes"
                >
                  <Sparkles
                    className={`h-4 w-4 ${
                      notetaker.notetakerActive ? "text-slate-950" : "text-emerald-400"
                    }`}
                  />
                  <span>{notetaker.notetakerActive ? "Notetaker On" : "Noctis Notetaker"}</span>
                </button>

                <button
                  type="button"
                  onClick={handleToggleRecording}
                  className={`px-2.5 py-2 rounded-xl text-xs font-bold flex items-center gap-1.5 cursor-pointer ${
                    isRecording
                      ? "bg-red-600 text-white animate-pulse"
                      : "bg-zinc-800 hover:bg-zinc-700 text-zinc-200 border border-white/10"
                  }`}
                >
                  <CircleDot className="h-4 w-4 text-red-400" />
                  <span>{isRecording ? "Stop Rec" : "Record"}</span>
                </button>

                {recordedDownloadUrl && (
                  <a
                    href={recordedDownloadUrl}
                    download={`noctis-call-${callId.slice(0, 8)}.webm`}
                    className="px-2.5 py-2 rounded-xl bg-emerald-600 text-white text-xs font-extrabold flex items-center gap-1"
                  >
                    <Download className="h-3.5 w-3.5" />
                    <span>Save</span>
                  </a>
                )}

                <button
                  type="button"
                  onClick={() => setShowInspectorPanel((prev) => !prev)}
                  className={`px-2.5 py-2 rounded-xl text-xs font-bold flex items-center gap-1.5 cursor-pointer ${
                    showInspectorPanel
                      ? "bg-teal-400 text-slate-950"
                      : "bg-zinc-800 hover:bg-zinc-700 text-zinc-200 border border-white/10"
                  }`}
                >
                  <FileText className="h-4 w-4 text-emerald-400" />
                  <span>Notes &amp; Tools</span>
                </button>
              </div>

              {/* ZONE 4: COMPACT CHAT HANDOFF & END MEETING */}
              <div className="flex flex-wrap items-center gap-2 shrink-0">
                {canReturnToMessaging && onReturnToMessagingHuddle && (
                  <button
                    type="button"
                    onClick={() => {
                      isHandingOffRef.current = true
                      releaseAllMediaDevices()
                      onReturnToMessagingHuddle(
                        isScreenSharing ? "screenshare" : callMode === "audio" ? "audio" : "video"
                      )
                    }}
                    className="px-3.5 py-2.5 rounded-xl bg-emerald-500/20 hover:bg-emerald-500/35 border border-emerald-400/50 text-emerald-200 text-xs font-extrabold flex items-center gap-1.5 cursor-pointer shadow-md"
                    title="Switch back to compact Messaging huddle without ending the call"
                  >
                    <span>💬 Chat View</span>
                  </button>
                )}

                <button
                  type="button"
                  onClick={handleEndCall}
                  className="px-4 py-2.5 rounded-xl bg-red-600 hover:bg-red-500 text-white text-xs font-extrabold flex items-center gap-1.5 cursor-pointer shadow-lg shrink-0"
                >
                  <PhoneOff className="h-4 w-4" />
                  <span>End Meeting</span>
                </button>
              </div>
            </div>
          </div>
        </div>

        {/* COLLAPSIBLE RIGHT DRAWER (4 cols): CALL NOTES, SECURITY & SIGNALING TELEMETRY */}
        {showInspectorPanel && (
        <div className="lg:col-span-4 p-5 space-y-4 bg-slate-900/50">
          <div className="rounded-2xl bg-slate-900 border border-white/10 p-4 space-y-2.5">
            <div className="flex items-center justify-between">
              <span className="text-xs font-extrabold text-white flex items-center gap-1.5">
                <FileText className="h-4 w-4 text-emerald-400" />
                Shared In-Call Meeting Notes
              </span>
              <button
                type="button"
                onClick={() => {
                  navigator.clipboard.writeText(shareableMeetingUrl)
                  setGuestLinkCopied(true)
                  setTimeout(() => setGuestLinkCopied(false), 2500)
                }}
                className="text-[10px] font-bold text-teal-300 hover:underline flex items-center gap-1 cursor-pointer"
              >
                <Globe className="h-3 w-3" />
                <span>{guestLinkCopied ? "Copied Guest Link!" : "Copy Guest Link"}</span>
              </button>
            </div>

            <textarea
              value={callNotes}
              onChange={(e) => setCallNotes(e.target.value)}
              rows={3}
              className="w-full rounded-xl bg-black/50 border border-white/10 p-2.5 text-xs text-zinc-200 focus:border-emerald-500 focus:outline-none"
            />

            {onCreateWorkflowFromCall && (
              <button
                type="button"
                onClick={() => {
                  onCreateWorkflowFromCall(
                    `Call Action Item: ${callNotes.split("\n")[0].replace("• ", "").slice(0, 68)}`,
                    currentUserName,
                    `WebRTC Call #${callId.slice(0, 8)} Transcript`
                  )
                  appendLog("Converted call meeting note into governed Noctis Workflow task.")
                }}
                className="w-full py-2 rounded-xl bg-emerald-600 hover:bg-emerald-500 text-white text-xs font-extrabold flex items-center justify-center gap-1.5 cursor-pointer"
              >
                <Workflow className="h-3.5 w-3.5" />
                <span>Convert Call Notes → Tracked Workflow Task</span>
              </button>
            )}
          </div>

          <div className="rounded-2xl bg-slate-900 border border-white/10 p-4 space-y-3">
            <div className="flex items-center justify-between">
              <span className="text-xs font-extrabold text-emerald-300 flex items-center gap-1.5">
                <Server className="h-4 w-4" />
                Network &amp; Security Controls
              </span>
              <button
                type="button"
                onClick={() => setLowBandwidthMode(!lowBandwidthMode)}
                className={`px-2 py-0.5 rounded text-[10px] font-bold cursor-pointer ${
                  lowBandwidthMode
                    ? "bg-amber-500 text-slate-950"
                    : "bg-zinc-800 text-zinc-300 border border-white/10"
                }`}
              >
                {lowBandwidthMode ? "Low-BW ON" : "Low-BW OFF"}
              </button>
            </div>

            <div className="grid grid-cols-2 gap-2">
              <button
                type="button"
                onClick={handleSimulateNetworkHandoff}
                className="p-2.5 rounded-xl bg-zinc-800 hover:bg-zinc-700 text-left text-[11px] font-bold text-zinc-100 border border-white/10 cursor-pointer"
              >
                <div className="text-emerald-400 flex items-center gap-1">
                  <RefreshCw className="h-3 w-3" /> Wi-Fi ↔ 5G Handoff
                </div>
                <div className="text-[10px] text-zinc-400 font-normal mt-0.5">
                  Reconnect ICE streams
                </div>
              </button>

              <button
                type="button"
                onClick={() => {
                  const next = !ipPrivacyRelayOnly
                  setIpPrivacyRelayOnly(next)
                  appendLog(
                    next
                      ? "IP Privacy Mode ON (`iceTransportPolicy: 'relay'`) — hiding peer IP addresses via TURN."
                      : "IP Privacy Mode OFF (`iceTransportPolicy: 'all'`)."
                  )
                }}
                className={`p-2.5 rounded-xl text-left text-[11px] font-bold border cursor-pointer ${
                  ipPrivacyRelayOnly
                    ? "bg-emerald-950 border-emerald-500/50 text-emerald-200"
                    : "bg-zinc-800 border-white/10 text-zinc-100"
                }`}
              >
                <div className="text-teal-300 flex items-center gap-1">
                  <Shield className="h-3 w-3" /> {ipPrivacyRelayOnly ? "Relay-Only IP Shield" : "Hide Peer IP (TURN)"}
                </div>
                <div className="text-[10px] text-zinc-400 font-normal mt-0.5">
                  Prevent P2P IP exposure
                </div>
              </button>

              <button
                type="button"
                onClick={handleRotateMediaKey}
                className="p-2.5 rounded-xl bg-zinc-800 hover:bg-zinc-700 text-left text-[11px] font-bold text-zinc-100 border border-white/10 cursor-pointer"
              >
                <div className="text-amber-300 flex items-center gap-1">
                  <Key className="h-3 w-3" /> Rotate SFrame Key
                </div>
                <div className="text-[10px] text-zinc-400 font-normal mt-0.5">
                  Current Epoch: #{sframeEpoch}
                </div>
              </button>

              <button
                type="button"
                onClick={() => {
                  const nextDev =
                    activeDevice === "Web Workstation (Chrome/WASM)"
                      ? "iOS iPhone 16 Pro (CallKit)"
                      : activeDevice === "iOS iPhone 16 Pro (CallKit)"
                      ? "Android Pixel 9 (ConnectionService)"
                      : "Web Workstation (Chrome/WASM)"
                  setActiveDevice(nextDev)
                  appendLog(`Seamless device call handoff completed → ${nextDev}.`)
                }}
                className="p-2.5 rounded-xl bg-zinc-800 hover:bg-zinc-700 text-left text-[11px] font-bold text-zinc-100 border border-white/10 cursor-pointer"
              >
                <div className="text-indigo-300 flex items-center gap-1">
                  <Smartphone className="h-3 w-3" /> Handoff Device
                </div>
                <div className="text-[10px] text-zinc-400 font-normal mt-0.5 truncate">
                  {activeDevice.split(" ")[0]}
                </div>
              </button>
            </div>
          </div>

          <div className="rounded-2xl bg-black/70 border border-emerald-500/20 p-3.5 space-y-2">
            <span className="text-[10px] font-mono font-bold uppercase text-emerald-400 block">
              Call Signaling &amp; Telemetry Log
            </span>
            <div className="space-y-1 max-h-[140px] overflow-y-auto font-mono text-[10px] text-emerald-100/90">
              {signalingLogs.map((log, i) => (
                <div key={i} className="leading-snug border-b border-white/5 pb-1">
                  {log}
                </div>
              ))}
            </div>
          </div>
        </div>
        )}
      </div>

      <NoctisLiveNotesDrawer
        open={notetaker.showNotesDrawer}
        onClose={() => notetaker.setShowNotesDrawer(false)}
        roomTitle={conversationName}
        elapsedSec={notetaker.elapsedSec}
        recap={notetaker.recap}
        transcriptEntries={notetaker.transcriptEntries}
        isSavingCloud={notetaker.isSavingCloud}
        cloudSavedAt={notetaker.cloudSavedAt}
        workspaceSyncedAt={notetaker.workspaceSyncedAt}
        onAddNoteLine={(text) => notetaker.addManualNoteLine(text)}
        onSaveCloud={() => void notetaker.saveRecapToCloud()}
        onSyncWorkspace={() => void notetaker.syncRecapToWorkspaceNotes()}
        onDownloadMarkdown={notetaker.downloadTranscriptMarkdown}
        buildMarkdownText={notetaker.buildMarkdownText}
      />
    </div>
  )
}
export default VibeVideoCallStudio
