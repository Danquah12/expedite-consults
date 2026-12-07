"use client"

/**
 * Shared iOS / iPhone / Android / Desktop Autoplay + Automatic Sound Engine
 *
 * Strategy for maximum automatic sound WITHOUT ever stalling playback on iPhone:
 * 1. Always stamp every inline attribute WebKit/Android inspects (`playsinline`,
 *    `webkit-playsinline`, `x5-playsinline`) before calling `.play()`.
 * 2. Always attempt UNMUTED `.play()` FIRST (when the user/translator hasn't requested mute).
 *    - Works immediately with sound ON across Desktop, Android Chrome (MEI/post-gesture),
 *      PWAs, and iOS once audio is unlocked.
 * 3. If a mobile browser (e.g. cold-load iPhone Safari before the first tap) rejects unmuted
 *    `.play()`, immediately fall back to muted inline `.play()` so the video STILL plays
 *    automatically in view with zero freeze.
 * 4. Automatically unlock & enable sound (`safeUnmuteVideo`) on the very first user tap /
 *    touch-end (`click` / `touchend` / `keydown`) anywhere on the page — with an iOS
 *    anti-pause watchdog that detects if WebKit paused the video after an unmute attempt
 *    during a scroll gesture and immediately resumes playback cleanly until the next tap.
 */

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
  primeMountedVideosForMobileSound()
}

/**
 * Synchronously primes mounted off-screen HTML5 `<video>` elements inside a trusted user `click`
 * handler so iOS Safari whitelists them for programmatic unmuted `.play()` when scrolled into view!
 * Uses volume=0 during the brief prime cycle so off-screen videos never produce an audible blip.
 */
export function primeMountedVideosForMobileSound(): void {
  if (typeof document === "undefined" || !isMobileAutoplayRestricted()) return
  const videos = document.querySelectorAll("video")
  let primedCount = 0
  videos.forEach((vid) => {
    if (primedCount >= 10) return
    if (vid.srcObject) return // never touch WebRTC camera/call streams
    if ((vid as unknown as { __clnIosSoundPrimed?: boolean }).__clnIosSoundPrimed) return
    if (!vid.paused && !vid.ended) {
      ;(vid as unknown as { __clnIosSoundPrimed?: boolean }).__clnIosSoundPrimed = true
      return
    }
    ;(vid as unknown as { __clnIosSoundPrimed?: boolean }).__clnIosSoundPrimed = true
    primedCount += 1
    try {
      vid.dataset.connectlnPriming = "true"
      vid.playsInline = true
      vid.setAttribute("playsinline", "")
      vid.setAttribute("webkit-playsinline", "")
      const prevMuted = vid.muted
      const prevVol = vid.volume
      // Prime synchronously inside user click with muted=false & volume=0 so iOS grants audio token silently
      vid.muted = false
      vid.volume = 0
      const p = vid.play()
      if (p && typeof p.then === "function") {
        p.then(() => {
          try {
            vid.pause()
            vid.volume = prevVol || 1
            vid.muted = prevMuted
          } catch {}
        })
          .catch(() => {
            try {
              vid.volume = prevVol || 1
              vid.muted = prevMuted
            } catch {}
          })
          .finally(() => {
            delete vid.dataset.connectlnPriming
          })
      } else {
        delete vid.dataset.connectlnPriming
      }
    } catch {
      delete vid.dataset.connectlnPriming
      // ignore unready media elements
    }
  })
}

/**
 * Installs a lightweight global first-interaction audio unlock listener for iOS & Android.
 * IMPORTANT: Uses `click` and `keydown` ONLY (never `touchstart` or `touchend`), because
 * scrolling on iPhone fires `touchstart` + `touchend` without granting WebKit media-unmute
 * permission — firing audio unlock during a scroll drag causes iOS Safari to abort YouTube
 * & HTML5 autoplay and show the red play button!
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
    // Synchronously prime mounted HTML5 videos inside this trusted click so iPhone lets them play with sound on scroll!
    primeMountedVideosForMobileSound()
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
  /** Guard returning true if the video should stay muted (e.g., translation dub or user manually muted) */
  shouldStayMuted?: () => boolean
  onMuteChange?: (muted: boolean) => void
  onPlaying?: (muted: boolean) => void
}

/**
 * Safely enables sound on a playing HTML5 `<video>` across iPhone & Android.
 * Includes an iOS WebKit anti-pause watchdog: if WebKit pauses the video immediately
 * after unmuting (e.g., when triggered by a swipe/scroll release instead of a tap),
 * it automatically resumes muted playback within 160ms so the video NEVER freezes.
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
    if (shouldStayMuted && shouldStayMuted()) return
    if (video.paused && wasPlaying) {
      // WebKit rejected the unmute gesture and paused playback — immediately recover muted so video keeps rolling!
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
  /** Whether caller explicitly wants the video muted (e.g. translation dub, active call, user muted) */
  wantMuted?: boolean
  /** Optional predicate checked before any deferred `canplay`/`loadeddata` retry executes */
  shouldStillPlay?: () => boolean
  /** Called immediately when playback starts */
  onPlaying?: (muted: boolean) => void
  /** Called whenever this helper updates `video.muted` */
  onMuteChange?: (muted: boolean) => void
}

/**
 * Reliably starts HTML5 `<video>` playback WITH SOUND ENABLED AUTOMATICALLY across
 * iPhone (iOS Safari/WebKit), Android, and Desktop:
 * - Always attempts unmuted inline playback FIRST when `wantMuted` is false.
 * - If a mobile browser temporarily blocks unmuted autoplay before the first tap,
 *   immediately falls back to muted inline autoplay (zero stall!) AND automatically
 *   enables sound via `safeUnmuteVideo` on the user's very first tap / touch-end!
 * - If the video hasn't buffered frames yet (`readyState < 2`), automatically retries
 *   on `loadeddata` / `canplay` while `shouldStillPlay()` is true.
 */
export function safeAutoPlayVideo(
  video: HTMLVideoElement | null,
  options: SafeAutoPlayOptions = {}
): void {
  if (!video) return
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

  if (wantMuted) {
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
      // Mobile/browser blocked cold unmuted autoplay: immediately start muted inline so video plays NOW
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
