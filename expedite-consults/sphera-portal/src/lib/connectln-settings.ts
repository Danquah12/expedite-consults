"use client"

import { useSyncExternalStore } from "react"
import { notifyExclusiveVideoPlay } from "@/components/connectln/ConnectLnStudioPlayer"

/**
 * User preference: should videos on the Home feed start playing automatically when scrolled into view?
 * Default is ON (muted with "Tap for Sound" to satisfy browser autoplay policy).
 */
const AUTOPLAY_KEY = "connectln_autoplay_videos_v2"
const SHOW_FEED_VIDEOS_KEY = "connectln_show_feed_videos_v1"
const SETTINGS_EVENT = "connectln-settings-updated"

export function getAutoplayVideosPref(): boolean {
  if (typeof window === "undefined") return true
  try {
    return window.localStorage.getItem(AUTOPLAY_KEY) !== "off"
  } catch {
    return true
  }
}

export function setAutoplayVideosPref(on: boolean) {
  if (typeof window === "undefined") return
  try {
    window.localStorage.setItem(AUTOPLAY_KEY, on ? "on" : "off")
  } catch {}
  window.dispatchEvent(new Event(SETTINGS_EVENT))
  requestViewportAutoplayEvaluation()
}

export function getShowFeedVideosPref(): boolean {
  if (typeof window === "undefined") return true
  try {
    return window.localStorage.getItem(SHOW_FEED_VIDEOS_KEY) !== "off"
  } catch {
    return true
  }
}

export function setShowFeedVideosPref(show: boolean) {
  if (typeof window === "undefined") return
  try {
    window.localStorage.setItem(SHOW_FEED_VIDEOS_KEY, show ? "on" : "off")
  } catch {}
  if (!show) {
    // Immediately stop any active video playback when the user turns off videos in their feed
    notifyExclusiveVideoPlay("__connectln_feed_videos_hidden__")
  }
  window.dispatchEvent(new Event(SETTINGS_EVENT))
  requestViewportAutoplayEvaluation()
}

function subscribe(callback: () => void) {
  window.addEventListener(SETTINGS_EVENT, callback)
  window.addEventListener("storage", callback)
  return () => {
    window.removeEventListener(SETTINGS_EVENT, callback)
    window.removeEventListener("storage", callback)
  }
}

/** React hook: [autoplayEnabled, setAutoplayEnabled]. Defaults to true across Home feed videos. */
export function useAutoplayVideosPref(): [boolean, (on: boolean) => void] {
  const value = useSyncExternalStore(subscribe, getAutoplayVideosPref, () => true)
  return [value, setAutoplayVideosPref]
}

/** React hook: [showFeedVideos, setShowFeedVideos]. Defaults to true; turning OFF hides all videos from the Home feed. */
export function useShowFeedVideosPref(): [boolean, (show: boolean) => void] {
  const value = useSyncExternalStore(subscribe, getShowFeedVideosPref, () => true)
  return [value, setShowFeedVideosPref]
}

/* ──────────────────────────────────────────────────────────────────────────
 * Central Home Viewport Autoplay Coordinator
 * Ensures whichever video card is currently in view plays automatically
 * without two adjacent sections fighting each other on scroll.
 * ────────────────────────────────────────────────────────────────────────── */
export interface ViewportVideoSlot {
  id: string
  getElement: () => HTMLElement | null
  startAutoplay: () => void
  stopAutoplay: () => void
  isActive?: () => boolean
}

const registeredSlots = new Map<string, ViewportVideoSlot>()
let currentAutoActiveId: string | null = null
let lastAutoStartAtMs = 0
let manualOverrideId: string | null = null
let manualOverrideElement: HTMLElement | null = null
let listenersAttached = false
let evalRafId: number | null = null
let retryWatchdogTimer: number | null = null
let sharedObserver: IntersectionObserver | null = null
const observedElements = new WeakSet<HTMLElement>()

const STICKY_HEADER_HEIGHT = 52

function getEffectiveViewportHeight(): number {
  if (typeof window === "undefined") return 800
  const vv = window.visualViewport
  if (vv && Number.isFinite(vv.height) && vv.height > 100) {
    return vv.height
  }
  return window.innerHeight || document.documentElement.clientHeight || 800
}

function computeVisibleRatio(el: HTMLElement, vh: number): number {
  const rect = el.getBoundingClientRect()
  if (rect.width <= 0 || rect.height <= 0) return 0
  const visibleTop = Math.max(STICKY_HEADER_HEIGHT, rect.top)
  const visibleBottom = Math.min(vh, rect.bottom)
  const visibleHeight = Math.max(0, visibleBottom - visibleTop)
  const denom = Math.min(rect.height, Math.max(1, vh - STICKY_HEADER_HEIGHT))
  return visibleHeight / denom
}

function evaluateViewportAutoplayNow() {
  if (typeof window === "undefined") return
  // Never start videos while the browser tab is hidden
  if (typeof document !== "undefined" && document.visibilityState === "hidden") return
  const vh = getEffectiveViewportHeight()

  // Check whether a manually started video has been scrolled out of center view
  if (manualOverrideId) {
    const manualEl =
      manualOverrideElement || registeredSlots.get(manualOverrideId)?.getElement() || null
    if (manualEl && document.body.contains(manualEl) && computeVisibleRatio(manualEl, vh) >= 0.55) {
      if ((window as any).__connectlnCallSilenceActive) {
        const prevManual = registeredSlots.get(manualOverrideId)
        manualOverrideId = null
        manualOverrideElement = null
        prevManual?.stopAutoplay()
      }
      return
    }
    const prevManualId = manualOverrideId
    const prevManualSlot = registeredSlots.get(prevManualId)
    manualOverrideId = null
    manualOverrideElement = null
    prevManualSlot?.stopAutoplay()
  }

  // Pause all viewport autoplay while feed videos are turned off, autoplay is disabled, or an incoming/active call is in progress
  if (!getShowFeedVideosPref() || !getAutoplayVideosPref() || (window as any).__connectlnCallSilenceActive) {
    if (currentAutoActiveId) {
      const prev = registeredSlots.get(currentAutoActiveId)
      currentAutoActiveId = null
      prev?.stopAutoplay()
    }
    return
  }

  // Protect any actively playing VibeLoop/Bazaar advert in view so viewport jitter never cuts off an advert mid-sentence!
  const activeBumperPlayerId = (window as any).__connectlnActiveBumperPlayerId
  if (activeBumperPlayerId && currentAutoActiveId && activeBumperPlayerId === currentAutoActiveId) {
    const bumperSlot = registeredSlots.get(currentAutoActiveId)
    const bumperEl = bumperSlot?.getElement()
    if (bumperEl && document.body.contains(bumperEl) && computeVisibleRatio(bumperEl, vh) >= 0.2) {
      return
    }
  }

  const focalY = STICKY_HEADER_HEIGHT + (vh - STICKY_HEADER_HEIGHT) * 0.38
  let bestId: string | null = null
  let bestScore = -Infinity

  for (const [id, slot] of registeredSlots.entries()) {
    const el = slot.getElement()
    if (!el || !document.body.contains(el)) continue
    if (sharedObserver && !observedElements.has(el)) {
      observedElements.add(el)
      sharedObserver.observe(el)
    }

    const rect = el.getBoundingClientRect()
    if (rect.width <= 0 || rect.height <= 0) continue

    const visibleRatio = computeVisibleRatio(el, vh)
    const minThreshold = id === currentAutoActiveId ? 0.14 : 0.18
    if (visibleRatio < minThreshold) continue

    const centerY = rect.top + rect.height / 2
    const distancePenalty = Math.abs(centerY - focalY)
    // Left-to-right tiebreaker so multi-column rows (e.g. 3-card Home Live Media Wire) deterministically pick Card 1
    const horizontalTieBreaker = Math.max(0, rect.left) * 0.08
    // Strong hysteresis prevents two adjacent videos from ping-ponging at scroll boundaries
    const hysteresisBonus = id === currentAutoActiveId ? 140 : 0
    const score = visibleRatio * 1000 - distancePenalty - horizontalTieBreaker + hysteresisBonus

    if (score > bestScore) {
      bestScore = score
      bestId = id
    }
  }

  const bestSlot = bestId ? registeredSlots.get(bestId) : undefined
  const nowMs = Date.now()
  const bestIsActuallyInactive = Boolean(
    bestId &&
      bestId === currentAutoActiveId &&
      bestSlot?.isActive &&
      !bestSlot.isActive() &&
      nowMs - lastAutoStartAtMs > 1800
  )

  if (bestId !== currentAutoActiveId || bestIsActuallyInactive) {
    if (currentAutoActiveId && currentAutoActiveId !== bestId) {
      const prevSlot = registeredSlots.get(currentAutoActiveId)
      prevSlot?.stopAutoplay()
    }
    currentAutoActiveId = bestId
    if (retryWatchdogTimer !== null) {
      window.clearTimeout(retryWatchdogTimer)
      retryWatchdogTimer = null
    }
    if (bestId && bestSlot) {
      lastAutoStartAtMs = nowMs
      notifyExclusiveVideoPlay(bestId)
      bestSlot.startAutoplay()
      // Mobile / iPhone buffering watchdog: if iOS Safari was still buffering or finishing momentum layout,
      // re-kick playback once after 650ms while this slot is still the active in-view target.
      const expectedId = bestId
      retryWatchdogTimer = window.setTimeout(() => {
        retryWatchdogTimer = null
        if (currentAutoActiveId !== expectedId) return
        const s = registeredSlots.get(expectedId)
        if (s && s.isActive && !s.isActive()) {
          s.startAutoplay()
        }
      }, 650)
    }
  }
}

export function requestViewportAutoplayEvaluation() {
  if (typeof window === "undefined") return
  if (evalRafId !== null) return
  evalRafId = window.requestAnimationFrame(() => {
    evalRafId = null
    evaluateViewportAutoplayNow()
  })
}

function handleCapturedScroll(e: Event) {
  // Ignore horizontal-only carousel scrolls (e.g. The Wheel track / discipline strip) so they never thrash video playback or trigger reflows
  const target = e.target
  if (
    target &&
    target !== document &&
    target !== window &&
    target instanceof HTMLElement &&
    target !== document.documentElement &&
    target !== document.body
  ) {
    const canScrollVertically = target.scrollHeight > target.clientHeight + 4
    if (!canScrollVertically) return
  }
  requestViewportAutoplayEvaluation()
}

function ensureGlobalListeners() {
  if (listenersAttached || typeof window === "undefined") return
  listenersAttached = true

  // Capture-phase scroll catches both window scrolling AND inner vertically-scrollable containers across all tabs
  window.addEventListener("scroll", handleCapturedScroll, {
    capture: true,
    passive: true,
  })
  window.addEventListener("scrollend", requestViewportAutoplayEvaluation, {
    capture: true,
    passive: true,
  })
  // iPhone / iOS Safari momentum scrolling & dynamic address bar settle hooks
  window.addEventListener(
    "touchend",
    () => {
      requestViewportAutoplayEvaluation()
      window.setTimeout(requestViewportAutoplayEvaluation, 220)
      window.setTimeout(requestViewportAutoplayEvaluation, 520)
    },
    { passive: true }
  )
  window.addEventListener("orientationchange", () => {
    window.setTimeout(requestViewportAutoplayEvaluation, 150)
    window.setTimeout(requestViewportAutoplayEvaluation, 450)
  })
  window.addEventListener("pageshow", () => {
    requestViewportAutoplayEvaluation()
    window.setTimeout(requestViewportAutoplayEvaluation, 250)
  })
  if (window.visualViewport) {
    window.visualViewport.addEventListener("resize", requestViewportAutoplayEvaluation, {
      passive: true,
    })
    window.visualViewport.addEventListener("scroll", requestViewportAutoplayEvaluation, {
      passive: true,
    })
  }
  window.addEventListener("resize", requestViewportAutoplayEvaluation, { passive: true })
  window.addEventListener("popstate", requestViewportAutoplayEvaluation, { passive: true })
  window.addEventListener("connectln:call-silence-change", requestViewportAutoplayEvaluation)
  // Tab switch / hidden browser tab: forget the previous player, then let the visible view pick its in-view video
  window.addEventListener("connectln:exclusive-video-play", (e: Event) => {
    const id = (e as CustomEvent<{ playerId?: string }>).detail?.playerId
    if (id !== "__connectln_stop_all_media__") return
    currentAutoActiveId = null
    manualOverrideId = null
    manualOverrideElement = null
    window.setTimeout(requestViewportAutoplayEvaluation, 350)
    window.setTimeout(requestViewportAutoplayEvaluation, 900)
  })
  document.addEventListener("visibilitychange", () => {
    if (document.visibilityState === "visible") requestViewportAutoplayEvaluation()
  })
  window.addEventListener(
    "click",
    () => {
      window.setTimeout(requestViewportAutoplayEvaluation, 140)
      window.setTimeout(requestViewportAutoplayEvaluation, 400)
    },
    { passive: true }
  )

  if ("IntersectionObserver" in window) {
    sharedObserver = new IntersectionObserver(
      () => {
        requestViewportAutoplayEvaluation()
      },
      {
        root: null,
        rootMargin: "-52px 0px -5% 0px",
        threshold: [0, 0.2, 0.38, 0.6, 0.85],
      }
    )
  }
}

export function notifyManualVideoOverride(id: string | null, el?: HTMLElement | null) {
  if (currentAutoActiveId && currentAutoActiveId !== id) {
    const prev = registeredSlots.get(currentAutoActiveId)
    currentAutoActiveId = null
    prev?.stopAutoplay()
  }
  if (manualOverrideId && manualOverrideId !== id) {
    const prevManual = registeredSlots.get(manualOverrideId)
    manualOverrideId = null
    manualOverrideElement = null
    prevManual?.stopAutoplay()
  }
  manualOverrideId = id
  manualOverrideElement = el || null
}

export function registerViewportVideoSlot(slot: ViewportVideoSlot): () => void {
  if (typeof window === "undefined") return () => {}
  ensureGlobalListeners()
  registeredSlots.set(slot.id, slot)

  const el = slot.getElement()
  if (el && sharedObserver && !observedElements.has(el)) {
    observedElements.add(el)
    sharedObserver.observe(el)
  }

  requestViewportAutoplayEvaluation()
  // Also schedule post-layout & post-hydration checks so initial in-view video starts automatically without scrolling or clicking
  const settleTimer = window.setTimeout(requestViewportAutoplayEvaluation, 180)
  const settleTimer2 = window.setTimeout(requestViewportAutoplayEvaluation, 650)

  return () => {
    window.clearTimeout(settleTimer)
    window.clearTimeout(settleTimer2)
    const existing = registeredSlots.get(slot.id)
    if (existing === slot) {
      registeredSlots.delete(slot.id)
    }
    if (currentAutoActiveId === slot.id) {
      currentAutoActiveId = null
      requestViewportAutoplayEvaluation()
    }
    if (manualOverrideId === slot.id) {
      manualOverrideId = null
      manualOverrideElement = null
    }
  }
}
