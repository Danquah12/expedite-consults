import { NextRequest, NextResponse } from "next/server"
import { getOrRunAdditive24HourVideoArchive } from "@/lib/connectin-live-video-sync"
import { getOrSync24HourLearningVideos } from "@/lib/connectln-learning-video-sync"
import { getOrPullGlobalProfessionVideos } from "@/lib/connectln-global-video-engine"

export const dynamic = "force-dynamic"
export const revalidate = 0
export const maxDuration = 60

/**
 * High-Frequency Continuous Video Sync Cron (`*/15 * * * *` in vercel.json — every 15 minutes, 96x/day).
 *
 * Rotates through all 22 profession enclaves & 10 real-human video sources on every 15-minute slot:
 *   - Global Multi-Source Engine (NASA HD, PeerTube, CERN, CCC, TED, Wikimedia, Vimeo, VibeLoop, YouTube RSS)
 *   - Live Practitioner RSS & Cloud Video Archive (Home, Jobs, Market, Media, Pulse)
 *   - Learn-by-Doing Video Courses (refreshes every 30 minutes)
 *
 * STRICTLY ADDITIVE & DEDUPLICATED: Existing videos are NEVER deleted.
 */
export async function GET(req: NextRequest) {
  const startedAtMs = Date.now()
  try {
    const cronSecret = (process.env.CRON_SECRET || "").trim()
    const authHeader = req.headers.get("authorization") || ""
    const isVercelCronHeader = Boolean(req.headers.get("x-vercel-cron"))

    if (cronSecret && authHeader !== `Bearer ${cronSecret}` && !isVercelCronHeader) {
      return NextResponse.json(
        { ok: false, error: "Unauthorized continuous video sync invocation" },
        { status: 401 }
      )
    }

    const triggeredBy = isVercelCronHeader
      ? "vercel-15m-continuous-cron"
      : "continuous-15m-sync-endpoint"

    const [globalRes, liveArchiveRes, learningRes] = await Promise.allSettled([
      getOrPullGlobalProfessionVideos({
        forceSync: true,
        triggeredBy,
      }),
      getOrRunAdditive24HourVideoArchive({
        forceSync: true,
        triggeredBy,
      }),
      getOrSync24HourLearningVideos({
        forceSync: false,
        triggeredBy,
      }),
    ])

    const globalData = globalRes.status === "fulfilled" ? globalRes.value : null
    const archiveData = liveArchiveRes.status === "fulfilled" ? liveArchiveRes.value : null
    const learningData = learningRes.status === "fulfilled" ? learningRes.value : null

    const nowMs = Date.now()
    const nextRunIso = new Date(nowMs + 15 * 60 * 1000).toISOString()

    return NextResponse.json(
      {
        ok: true,
        schedule: "*/15 * * * * (Every 15 Minutes · 96 waves/day)",
        cadenceMinutes: 15,
        mode: "continuous_additive_preserve_all",
        durationMs: nowMs - startedAtMs,
        syncedAtIso: new Date(nowMs).toISOString(),
        nextScheduledSyncIso: nextRunIso,
        triggeredBy,
        globalMultiSource: globalData
          ? {
              newlyAdded: globalData.addedVideos.length,
              totalVideos: globalData.videos.length,
              sourceBreakdown: globalData.meta.sourceBreakdown,
              languageBreakdown: globalData.meta.languageBreakdown,
            }
          : { error: globalRes.status === "rejected" ? String(globalRes.reason) : "unavailable" },
        liveArchive: archiveData
          ? {
              newlyAdded: archiveData.addedItems.length,
              totalArchived: archiveData.items.length,
              sampleAddedTitles: archiveData.addedItems.slice(0, 6).map((i) => i.title),
            }
          : { error: liveArchiveRes.status === "rejected" ? String(liveArchiveRes.reason) : "unavailable" },
        learningArchive: learningData
          ? {
              newlyAdded: learningData.addedCount,
              totalLessons: learningData.lessons.length,
              nextLearningSyncIso: learningData.meta.nextSyncIso,
            }
          : { error: learningRes.status === "rejected" ? String(learningRes.reason) : "unavailable" },
      },
      {
        headers: { "Cache-Control": "no-store, max-age=0" },
      }
    )
  } catch (err: any) {
    console.error("[continuous-video-sync cron] failed:", err)
    return NextResponse.json(
      { ok: false, error: err?.message || "Continuous video sync failed" },
      { status: 500 }
    )
  }
}
