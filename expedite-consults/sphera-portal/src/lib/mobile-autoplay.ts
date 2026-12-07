"use client"

/**
 * Shared iOS / iPhone / Mobile WebKit Autoplay Utilities
 *
 * Apple WebKit (iOS Safari, Chrome on iOS, Edge on iOS, in-app browsers) enforces
 * strict inline autoplay requirements:
 * 1. `<video>` MUST carry `playsinline`, `webkit-playsinline`, `muted`, and `defaultMuted = true`
 *    at the DOM attribute & property level BEFORE `.play()` is called.
 * 2. Unmuted programmatic autoplay is strictly blocked by iOS WebKit — and calling
 *    `video.muted = false` or YouTube `unMute` outside a direct synchronous tap handler
 *    (e.g., inside `onPlay`, `onLoad`, `IntersectionObserver`, or `touchstart` while scrolling)
 *    causes iOS WebKit to IMMEDIATELY PAUSE the playing video.
 * 3. Over cellular/Wi-Fi on iPhone, `.play()` called before `readyState >= 2` can stall;
 *    retrying automatically on `loadeddata` / `canplay` guarantees instant playback as soon
 *    as the first frame buffers.
 */

let cachedIsIOS: boolean | null = null
let cachedIsMobileRestricted: boolean | null = null

export function isIOSDevice(): boolean {
  if (typeof window === "undefined" || typeof navigator === "undefined") return false
  if (cachedIsIOS !== null) return cachedIsIOS
  const ua = navigator.userAgent || ""
  const platform = (navigator as unknown as { platform?: string }).platform || ""
  const maxTouchPoints = navigator.maxTouchPoints || 0
  // iPhone, iPad, iPod, or iPadOS 13+ reporting Macintosh with touch screen
  cachedIsIOS =
    /iPad|iPhone|iPod/i.test(ua) ||
    (/Macintosh/i.test(platform) && maxTouchPoints > 1) ||
    (/Mac OS X/i.test(ua) && maxTouchPoints > 1)
  return cachedIsIOS
}

/**
 * True on iPhone, iPad, iPod, Android mobile, and coarse-pointer touch devices where
 * browsers strictly require muted inline autoplay when videos scroll into view.
 */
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

/**
 * Stamps every DOM property and HTML content attribute iOS WebKit & Android WebViews
 * inspect before allowing inline autoplay.
 */
export function prepareVideoForMobileAutoplay(
  video: HTMLVideoElement | null,
  forceMuted = false
): void {
  if (!video) return
  try {
    video.playsInline = true
    video.setAttribute("playsinline", "")
    video.setAttribute("webkit-playsinline", "")
    video.setAttribute("x5-playsinline", "true")
    video.setAttribute("x-webkit-airplay", "allow")
    video.disableRemotePlayback = false

    const shouldStartMuted = forceMuted || isMobileAutoplayRestricted()
    if (shouldStartMuted) {
      video.defaultMuted = true
      video.muted = true
      video.setAttribute("muted", "")
    }
  } catch {
    // ignore read-only / detached video errors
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
 * Reliably starts HTML5 `<video>` playback across iPhone (iOS Safari/WebKit), Android, and Desktop:
 * - On iOS / mobile touch devices: prepares inline attributes + starts muted immediately so
 *   WebKit NEVER rejects or pauses autoplay.
 * - On desktop: attempts unmuted playback first (when `wantMuted` is false), seamlessly
 *   falling back to muted autoplay if browser autoplay policy requires a prior gesture.
 * - On all platforms: if the video has not buffered its first frame yet (`readyState < 2`),
 *   automatically retries once `loadeddata` / `canplay` fires (as long as `shouldStillPlay()` is true).
 */
export function safeAutoPlayVideo(
  video: HTMLVideoElement | null,
  options: SafeAutoPlayOptions = {}
): void {
  if (!video) return
  const { wantMuted = false, shouldStillPlay, onPlaying, onMuteChange } = options
  const mobileRestricted = isMobileAutoplayRestricted()
  const mustStartMuted = wantMuted || mobileRestricted

  prepareVideoForMobileAutoplay(video, mustStartMuted)

  const attachReadyRetry = () => {
    const retryKey = "__clnReadyRetryAttached"
    if ((video as unknown as Record<string, boolean>)[retryKey]) return
    ;(video as unknown as Record<string, boolean>)[retryKey] = true

    const retry = () => {
      ;(video as unknown as Record<string, boolean>)[retryKey] = false
      video.removeEventListener("loadeddata", retry)
      video.removeEventListener("canplay", retry)
      if (shouldStillPlay && !shouldStillPlay()) return
      if (!video.paused && !video.ended) return
      prepareVideoForMobileAutoplay(video, mustStartMuted)
      if (mustStartMuted) {
        video.muted = true
        video.volume = 0
        onMuteChange?.(true)
      }
      video
        .play()
        .then(() => {
          onPlaying?.(video.muted)
        })
        .catch(() => {
          // Last-resort muted retry if browser rejected unmuted retry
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
    // Kick network load if iOS left preload stalled at HAVE_NOTHING
    if (video.readyState === 0 && video.networkState === HTMLMediaElement.NETWORK_IDLE) {
      try {
        video.load()
      } catch {}
    }
  }

  if (mustStartMuted) {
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
        attachReadyRetry()
      })
    }
    if (video.readyState < 2) {
      attachReadyRetry()
    }
    return
  }

  // Desktop unmuted-first attempt with immediate muted fallback
  video.muted = false
  video.volume = 1
  onMuteChange?.(false)

  const p = video.play()
  if (p && typeof p.then === "function") {
    p.then(() => {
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
        .then(() => onPlaying?.(true))
        .catch(() => {
          attachReadyRetry()
        })
    })
  }
}
