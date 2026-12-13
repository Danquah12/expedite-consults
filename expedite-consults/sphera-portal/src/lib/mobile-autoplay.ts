"use client"

/**
 * Shared iOS / iPhone / Android / Desktop Autoplay + Persistent Auto-Sound Engine
 *
 * How TikTok & Instagram Web achieve automatic sound across EVERY video & advert on iPhone Safari:
 * - Apple WebKit stores media sound-unlock permission PER `HTMLVideoElement` instance.
 * - Mounting a new `<video>` element for every scrolled-in post or mid-roll advert resets WebKit's
 *   per-element audio lock, forcing the user to tap the speaker icon on every single video.
 * - Instead, on mobile devices we maintain ONE persistent singleton `<video>` DOM element
 *   (`getSharedMobileVideoElement()`). On the user's VERY FIRST tap anywhere in the app (even on
 *   the Sign In button or first feed tap), we synchronously unlock that single `<video>` element.
 * - Every HTML5 feed video (ConnectLn Originals, Profession Films, Sponsored Cards) AND every
 *   Mid-Roll / Pre-End VibeLoop & Bazaar commercial reparents (`appendChild`) that EXACT SAME
 *   already-unlocked `<video>` node into its stage container, swaps `.src`, sets `muted = false`,
 *   and calls `.load()` + `.play()`. Because it is the SAME unlocked element, iOS Safari plays
 *   EVERY subsequent video & advert with FULL SOUND ON automatically!
 */

const SILENT_UNLOCK_WAV_DATA_URI =
  "data:audio/wav;base64,UklGRigAAABXQVZFZm10IBIAAAABAAEARKwAAIhYAQACABAAAABkYXRhAgAAAAEA"

let cachedIsIOS: boolean | null = null
let cachedIsMobileRestricted: boolean | null = null
let globalUnlockInstalled = false

export function isIOSDevice(): boolean {
  if (typeof window === "undefined" || typeof navigator === "undefined") return false
  if (cachedIsIOS !== null) return cachedIsIOS
  const ua = navigator.userAgent || ""
  const platform = (navigator as unknown as { platform?: string }).platform || ""
  const maxTouchPoints = navigator.maxTouchPoints || 0
  cachedIsIOS =
    /iPad|iPhone|iPod/i.test(ua) ||
    (/Macintosh/i.test(platform) && maxTouchPoints > 1) ||
    (/Mac OS X/i.test(ua) && maxTouchPoints > 1)
  return cachedIsIOS
}

export function isMobileAutoplayRestricted(): boolean {
  if (typeof window === "undefined" || typeof navigator === "undefined") return false
  if (cachedIsMobileRestricted !== null) return cachedIsMobileRestricted
  if (isIOSDevice()) {
    cachedIsMobileRestricted = true
    return true
  }
  const ua = navigator.userAgent || ""
  const isMobileUA = /Android|webOS|BlackBerry|IEMobile|Opera Mini|Mobile|Tablet|Silk/i.test(ua)
  const isCoarsePointer =
    typeof window.matchMedia === "function" &&
    window.matchMedia("(pointer: coarse)").matches &&
    window.innerWidth <= 1024
  cachedIsMobileRestricted = Boolean(isMobileUA || isCoarsePointer)
  return cachedIsMobileRestricted
}

export function isMobileAudioUnlocked(): boolean {
  if (typeof window === "undefined") return false
  const w = window as unknown as {
    __connectlnAudioUnlocked?: boolean
    __connectlnMobileSoundUnlocked?: boolean
    __connectlnUserEnabledSound?: boolean
  }
  return Boolean(
    w.__connectlnUserEnabledSound ||
      w.__connectlnMobileSoundUnlocked ||
      w.__connectlnAudioUnlocked
  )
}

/* ──────────────────────────────────────────────────────────────────────────
 * Persistent Shared Unlocked `<video>` Element for Mobile / iPhone Safari
 * ────────────────────────────────────────────────────────────────────────── */

export interface SharedMobileVideoCallbacks {
  onPlay?: (video: HTMLVideoElement) => void
  onPause?: (video: HTMLVideoElement) => void
  onEnded?: (video: HTMLVideoElement) => void
  onTimeUpdate?: (video: HTMLVideoElement) => void
  onLoadedMetadata?: (video: HTMLVideoElement) => void
  onVolumeChange?: (video: HTMLVideoElement) => void
  onError?: (video: HTMLVideoElement) => void
  onMuteChange?: (muted: boolean) => void
  onRevoked?: () => void
}

export interface AcquireSharedVideoOptions {
  ownerId: string
  host: HTMLElement
  src: string
  poster?: string
  controls?: boolean
  loop?: boolean
  className?: string
  wantMuted?: boolean
  startTime?: number
  playerId?: string
  isBumper?: boolean
  callbacks?: SharedMobileVideoCallbacks
}

interface SharedMobileVideoState {
  video: HTMLVideoElement
  parkingDiv: HTMLDivElement
  ownerId: string | null
  callbacks: SharedMobileVideoCallbacks | null
  unlocked: boolean
  activeSrc: string
  playToken: number
  isSwitching: boolean
}

function getSharedState(): SharedMobileVideoState | null {
  if (typeof window === "undefined" || typeof document === "undefined") return null
  const w = window as unknown as { __clnSharedMobileVideoState?: SharedMobileVideoState }
  if (w.__clnSharedMobileVideoState) return w.__clnSharedMobileVideoState

  const parkingDiv = document.createElement("div")
  parkingDiv.setAttribute("data-cln-shared-video-park", "true")
  parkingDiv.style.cssText =
    "position:fixed;top:-9999px;left:-9999px;width:1px;height:1px;opacity:0;pointer-events:none;overflow:hidden;"
  document.body.appendChild(parkingDiv)

  const video = document.createElement("video")
  video.playsInline = true
  video.setAttribute("playsinline", "")
  video.setAttribute("webkit-playsinline", "")
  video.setAttribute("x5-playsinline", "true")
  video.setAttribute("x-webkit-airplay", "allow")
  video.preload = "auto"
  parkingDiv.appendChild(video)

  const state: SharedMobileVideoState = {
    video,
    parkingDiv,
    ownerId: null,
    callbacks: null,
    unlocked: false,
    activeSrc: "",
    playToken: 0,
    isSwitching: false,
  }

  video.addEventListener("play", () => {
    if (video.dataset.connectlnPriming === "true") return
    state.callbacks?.onPlay?.(video)
  })
  video.addEventListener("pause", () => {
    if (video.dataset.connectlnPriming === "true" || state.isSwitching) return
    state.callbacks?.onPause?.(video)
  })
  video.addEventListener("ended", () => {
    if (video.dataset.connectlnPriming === "true" || state.isSwitching) return
    state.callbacks?.onEnded?.(video)
  })
  video.addEventListener("timeupdate", () => {
    if (video.dataset.connectlnPriming === "true" || state.isSwitching) return
    state.callbacks?.onTimeUpdate?.(video)
  })
  video.addEventListener("loadedmetadata", () => {
    if (video.dataset.connectlnPriming === "true") return
    state.callbacks?.onLoadedMetadata?.(video)
  })
  video.addEventListener("volumechange", () => {
    if (video.dataset.connectlnPriming === "true") return
    state.callbacks?.onVolumeChange?.(video)
  })
  video.addEventListener("error", () => {
    if (video.dataset.connectlnPriming === "true" || state.isSwitching) return
    state.callbacks?.onError?.(video)
  })

  w.__clnSharedMobileVideoState = state
  return state
}

/**
 * Synchronously unlocks the persistent shared `<video>` element inside a trusted user `click`.
 * Works even on the Login button before any real feed video has mounted (using a 44-byte silent WAV),
 * OR unmutes the currently playing video directly if one is already active!
 */
export function unlockSharedMobileVideoInGesture(): void {
  if (!isMobileAutoplayRestricted()) return
  const state = getSharedState()
  if (!state) return

  const v = state.video
  // Case 1: A real video is currently owned & mounted on screen
  if (state.ownerId && state.activeSrc) {
    state.unlocked = true
    if (v.muted || v.volume === 0) {
      safeUnmuteVideo(v, {
        onMuteChange: (muted) => state.callbacks?.onMuteChange?.(muted),
      })
    } else if (v.paused && !v.ended) {
      v.play().catch(() => {})
    }
    return
  }

  // Case 2: No video active yet (e.g. user clicked Sign In or a nav tab) — unlock with 44-byte silent WAV!
  if (state.unlocked) return
  try {
    v.dataset.connectlnPriming = "true"
    v.playsInline = true
    v.setAttribute("playsinline", "")
    v.setAttribute("webkit-playsinline", "")
    v.defaultMuted = false
    v.removeAttribute("muted")
    v.muted = false
    v.volume = 1
    v.src = SILENT_UNLOCK_WAV_DATA_URI
    const p = v.play()
    if (p && typeof p.then === "function") {
      p.then(() => {
        state.unlocked = true
        try {
          v.pause()
        } catch {}
      })
        .catch(() => {})
        .finally(() => {
          delete v.dataset.connectlnPriming
        })
    } else {
      state.unlocked = true
      delete v.dataset.connectlnPriming
    }
  } catch {
    delete v.dataset.connectlnPriming
  }
}

/**
 * Acquires the singleton pre-unlocked `<video>` element on mobile, moves it into `host`,
 * loads `src` (if different), and plays WITH SOUND ON automatically (falling back to muted
 * only if the user hasn't tapped anywhere on the site yet).
 */
export function acquireSharedMobileVideo(opts: AcquireSharedVideoOptions): HTMLVideoElement | null {
  const state = getSharedState()
  if (!state) return null
  ensureGlobalMobileAudioUnlock()

  const {
    ownerId,
    host,
    src,
    poster,
    controls = true,
    loop = false,
    className = "h-full w-full bg-black object-contain",
    wantMuted = false,
    startTime = 0,
    playerId,
    isBumper = false,
    callbacks,
  } = opts

  const v = state.video
  const token = ++state.playToken
  const prevOwner = state.ownerId
  const prevCallbacks = state.callbacks

  state.isSwitching = true

  // Notify previous owner cleanly before detaching
  if (prevOwner && prevOwner !== ownerId) {
    try {
      v.pause()
    } catch {}
    prevCallbacks?.onRevoked?.()
  }

  state.ownerId = ownerId
  state.callbacks = callbacks || null

  // Move the singleton `<video>` cleanly into the new owner's React-empty host container
  if (v.parentElement !== host) {
    try {
      host.appendChild(v)
    } catch {}
  }

  v.className = className
  v.controls = controls
  v.loop = loop
  v.playsInline = true
  v.setAttribute("playsinline", "")
  v.setAttribute("webkit-playsinline", "")
  v.setAttribute("x5-playsinline", "true")
  if (poster) {
    v.poster = poster
  } else {
    v.removeAttribute("poster")
  }
  if (playerId) {
    v.dataset.connectlnPlayerId = playerId
  } else {
    delete v.dataset.connectlnPlayerId
  }
  if (isBumper) {
    v.dataset.connectlnBumper = "true"
  } else {
    delete v.dataset.connectlnBumper
  }

  const sameSrc = state.activeSrc === src && Boolean(src)
  if (!sameSrc) {
    state.activeSrc = src
    v.src = src
    try {
      v.load()
    } catch {}
  }

  const applyStartTimeIfNeeded = () => {
    if (startTime > 0.25 && Number.isFinite(startTime)) {
      try {
        if (Math.abs((v.currentTime || 0) - startTime) > 0.6) {
          v.currentTime = startTime
        }
      } catch {}
    }
  }

  if (startTime > 0.25) {
    if (v.readyState >= 1) {
      applyStartTimeIfNeeded()
    } else {
      const seekOnce = () => {
        if (state.playToken !== token) return
        applyStartTimeIfNeeded()
      }
      v.addEventListener("loadedmetadata", seekOnce, { once: true })
    }
  }

  state.isSwitching = false

  // Always attempt UNMUTED playback first (will succeed IMMEDIATELY with sound on iPhone once `state.unlocked` is true!)
  safeAutoPlayVideo(v, {
    wantMuted,
    shouldStillPlay: () => state.ownerId === ownerId && state.playToken === token,
    onMuteChange: (muted) => callbacks?.onMuteChange?.(muted),
    onPlaying: (muted) => {
      if (state.playToken !== token) return
      if (!muted) state.unlocked = true
      callbacks?.onMuteChange?.(muted)
      callbacks?.onPlay?.(v)
    },
  })

  return v
}

export function getSharedMobileVideoForOwner(ownerId: string): HTMLVideoElement | null {
  const state = getSharedState()
  if (!state || state.ownerId !== ownerId) return null
  return state.video
}

export function releaseSharedMobileVideo(ownerId: string): void {
  const state = getSharedState()
  if (!state || state.ownerId !== ownerId) return
  state.isSwitching = true
  try {
    state.video.pause()
  } catch {}
  state.ownerId = null
  state.callbacks = null
  try {
    if (state.video.parentElement !== state.parkingDiv) {
      state.parkingDiv.appendChild(state.video)
    }
  } catch {}
  state.isSwitching = false
}

export function markUserEnabledMobileSound(): void {
  if (typeof window === "undefined") return
  const w = window as unknown as {
    __connectlnAudioUnlocked?: boolean
    __connectlnMobileSoundUnlocked?: boolean
    __connectlnUserEnabledSound?: boolean
  }
  w.__connectlnAudioUnlocked = true
  w.__connectlnMobileSoundUnlocked = true
  w.__connectlnUserEnabledSound = true
  unlockSharedMobileVideoInGesture()
}

/**
 * Installs a lightweight global first-interaction audio unlock listener for iOS & Android.
 * Uses `click` and `keydown` ONLY (never `touchstart` or `touchend` scroll drags).
 */
export function ensureGlobalMobileAudioUnlock(): void {
  if (typeof window === "undefined" || globalUnlockInstalled) return
  globalUnlockInstalled = true

  const unlockAudioSession = () => {
    const w = window as unknown as {
      __connectlnAudioUnlocked?: boolean
      __connectlnUserEnabledSound?: boolean
      __connectlnSharedAudioCtx?: AudioContext
      webkitAudioContext?: typeof AudioContext
    }
    w.__connectlnAudioUnlocked = true
    w.__connectlnUserEnabledSound = true
    try {
      const Ctx = window.AudioContext || w.webkitAudioContext
      if (Ctx) {
        if (!w.__connectlnSharedAudioCtx) {
          w.__connectlnSharedAudioCtx = new Ctx()
        }
        if (w.__connectlnSharedAudioCtx.state === "suspended") {
          w.__connectlnSharedAudioCtx.resume().catch(() => {})
        }
      }
    } catch {
      // ignore AudioContext restriction
    }
    // Synchronously unlock our persistent shared mobile `<video>` element right inside this tap!
    unlockSharedMobileVideoInGesture()
    try {
      window.dispatchEvent(new Event("connectln:audio-unlocked"))
    } catch {}
  }

  window.addEventListener("click", unlockAudioSession, { capture: true, passive: true })
  window.addEventListener("keydown", unlockAudioSession, { capture: true, passive: true })
}

/**
 * Stamps every DOM property and HTML content attribute iOS WebKit & Android WebViews
 * inspect before allowing inline autoplay.
 */
export function prepareVideoForMobileAutoplay(
  video: HTMLVideoElement | null,
  forceMuted = false
): void {
  if (!video) return
  ensureGlobalMobileAudioUnlock()
  try {
    video.playsInline = true
    video.setAttribute("playsinline", "")
    video.setAttribute("webkit-playsinline", "")
    video.setAttribute("x5-playsinline", "true")
    video.setAttribute("x-webkit-airplay", "allow")
    video.disableRemotePlayback = false

    if (forceMuted) {
      video.defaultMuted = true
      video.muted = true
      video.setAttribute("muted", "")
    }
  } catch {
    // ignore read-only / detached video errors
  }
}

export interface SafeUnmuteOptions {
  shouldStayMuted?: () => boolean
  onMuteChange?: (muted: boolean) => void
  onPlaying?: (muted: boolean) => void
}

/**
 * Safely enables sound on a playing HTML5 `<video>` across iPhone & Android,
 * with an iOS WebKit anti-pause watchdog.
 */
export function safeUnmuteVideo(
  video: HTMLVideoElement | null,
  options: SafeUnmuteOptions = {}
): void {
  if (!video) return
  const { shouldStayMuted, onMuteChange, onPlaying } = options
  if (shouldStayMuted && shouldStayMuted()) return
  if (!video.muted && video.volume > 0 && !video.paused) return

  const wasPlaying = !video.paused && !video.ended
  const expectedActiveId = video.dataset?.connectlnPlayerId || ""
  const isBlockedByModalOrOtherPlayer = () => {
    if (typeof window === "undefined") return false
    const w = window as unknown as {
      __connectlnModalVideoActive?: boolean
      __connectlnActiveVideoPlayerId?: string
    }
    if (
      w.__connectlnModalVideoActive &&
      expectedActiveId !== "noctis-frontiers-modal-player" &&
      !expectedActiveId.startsWith("cln-staged-modal-")
    ) {
      return true
    }
    if (
      w.__connectlnActiveVideoPlayerId &&
      expectedActiveId &&
      w.__connectlnActiveVideoPlayerId !== expectedActiveId
    ) {
      return true
    }
    return false
  }
  if (isBlockedByModalOrOtherPlayer()) return
  try {
    video.defaultMuted = false
    video.removeAttribute("muted")
    video.muted = false
    video.volume = 1
    onMuteChange?.(false)
  } catch {
    return
  }

  const recoverIfWebKitPaused = () => {
    if (!video || video.ended) return
    if (isBlockedByModalOrOtherPlayer()) {
      try {
        video.pause()
        video.muted = true
      } catch {}
      return
    }
    if (shouldStayMuted && shouldStayMuted()) return
    if (video.paused && wasPlaying) {
      video.defaultMuted = true
      video.muted = true
      video.setAttribute("muted", "")
      video.volume = 0
      onMuteChange?.(true)
      video
        .play()
        .then(() => onPlaying?.(true))
        .catch(() => {})
    } else if (!video.paused && !video.muted) {
      if (typeof window !== "undefined") {
        ;(window as unknown as { __connectlnMobileSoundUnlocked?: boolean }).__connectlnMobileSoundUnlocked = true
        ;(window as unknown as { __connectlnAudioUnlocked?: boolean }).__connectlnAudioUnlocked = true
      }
      onMuteChange?.(false)
      onPlaying?.(false)
    }
  }

  if (video.paused && !video.ended) {
    const p = video.play()
    if (p && typeof p.then === "function") {
      p.then(() => {
        window.setTimeout(recoverIfWebKitPaused, 120)
      }).catch(() => {
        video.defaultMuted = true
        video.muted = true
        video.setAttribute("muted", "")
        video.volume = 0
        onMuteChange?.(true)
        video
          .play()
          .then(() => onPlaying?.(true))
          .catch(() => {})
      })
    }
  } else {
    window.setTimeout(recoverIfWebKitPaused, 160)
  }
}

export interface SafeAutoPlayOptions {
  wantMuted?: boolean
  shouldStillPlay?: () => boolean
  onPlaying?: (muted: boolean) => void
  onMuteChange?: (muted: boolean) => void
}

/**
 * Reliably starts HTML5 `<video>` playback WITH SOUND ENABLED AUTOMATICALLY across
 * iPhone (iOS Safari/WebKit), Android, and Desktop.
 */
export function safeAutoPlayVideo(
  video: HTMLVideoElement | null,
  options: SafeAutoPlayOptions = {}
): void {
  if (!video) return
  if (
    typeof window !== "undefined" &&
    (window as unknown as { __connectlnModalVideoActive?: boolean }).__connectlnModalVideoActive &&
    video.dataset?.connectlnPlayerId !== "noctis-frontiers-modal-player" &&
    !String(video.dataset?.connectlnPlayerId || "").startsWith("cln-staged-modal-")
  ) {
    try {
      video.pause()
      video.muted = true
    } catch {}
    return
  }
  ensureGlobalMobileAudioUnlock()
  const { wantMuted = false, shouldStillPlay, onPlaying, onMuteChange } = options

  prepareVideoForMobileAutoplay(video, wantMuted)

  const attachReadyRetry = (mutedRetry: boolean) => {
    const retryKey = "__clnReadyRetryAttached"
    if ((video as unknown as Record<string, boolean>)[retryKey]) return
    ;(video as unknown as Record<string, boolean>)[retryKey] = true

    const retry = () => {
      ;(video as unknown as Record<string, boolean>)[retryKey] = false
      video.removeEventListener("loadeddata", retry)
      video.removeEventListener("canplay", retry)
      if (shouldStillPlay && !shouldStillPlay()) return
      if (!video.paused && !video.ended) return
      prepareVideoForMobileAutoplay(video, mutedRetry)
      if (mutedRetry) {
        video.defaultMuted = true
        video.muted = true
        video.setAttribute("muted", "")
        video.volume = 0
        onMuteChange?.(true)
      } else {
        video.defaultMuted = false
        video.removeAttribute("muted")
        video.muted = false
        video.volume = 1
        onMuteChange?.(false)
      }
      video
        .play()
        .then(() => {
          onPlaying?.(video.muted)
        })
        .catch(() => {
          if (!video.muted) {
            video.defaultMuted = true
            video.muted = true
            video.setAttribute("muted", "")
            video.volume = 0
            onMuteChange?.(true)
            video
              .play()
              .then(() => onPlaying?.(true))
              .catch(() => {})
          }
        })
    }

    video.addEventListener("loadeddata", retry, { once: true })
    video.addEventListener("canplay", retry, { once: true })
    if (video.readyState === 0 && video.networkState === HTMLMediaElement.NETWORK_IDLE) {
      try {
        video.load()
      } catch {}
    }
  }

  const hasUnlocked =
    typeof window !== "undefined" &&
    (isMobileAudioUnlocked() ||
      Boolean(
        (navigator as unknown as { userActivation?: { hasBeenActive?: boolean } }).userActivation
          ?.hasBeenActive
      ))

  // Only start UNMUTED immediately when audio is already unlocked in this session;
  // otherwise start muted synchronously so browsers NEVER block autoplay or require pressing Play.
  if (wantMuted || !hasUnlocked) {
    video.defaultMuted = true
    video.muted = true
    video.setAttribute("muted", "")
    video.volume = 0
    onMuteChange?.(true)

    const p = video.play()
    if (p && typeof p.then === "function") {
      p.then(() => {
        onPlaying?.(true)
      }).catch(() => {
        if (shouldStillPlay && !shouldStillPlay()) return
        attachReadyRetry(true)
      })
    }
    if (video.readyState < 2) {
      attachReadyRetry(true)
    }
    return
  }

  // Always attempt UNMUTED inline autoplay FIRST on both mobile and desktop!
  video.defaultMuted = false
  video.removeAttribute("muted")
  video.muted = false
  video.volume = 1
  onMuteChange?.(false)

  const p = video.play()
  if (p && typeof p.then === "function") {
    p.then(() => {
      if (typeof window !== "undefined") {
        ;(window as unknown as { __connectlnAudioUnlocked?: boolean }).__connectlnAudioUnlocked = true
        ;(window as unknown as { __connectlnMobileSoundUnlocked?: boolean }).__connectlnMobileSoundUnlocked = true
      }
      onPlaying?.(video.muted)
    }).catch(() => {
      if (shouldStillPlay && !shouldStillPlay()) return
      video.defaultMuted = true
      video.muted = true
      video.setAttribute("muted", "")
      video.volume = 0
      onMuteChange?.(true)
      video
        .play()
        .then(() => {
          onPlaying?.(true)
        })
        .catch(() => {
          attachReadyRetry(true)
        })
      if (video.readyState < 2) {
        attachReadyRetry(true)
      }
    })
  }
}
