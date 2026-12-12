import { NextRequest, NextResponse } from "next/server"
import {
  getOrPullGlobalProfessionVideos,
  pullVideosForExactProfession,
  GLOBAL_MAJOR_LANGUAGES,
  GLOBAL_VIDEO_SOURCE_META,
  type GlobalVideoSourceProvider,
} from "@/lib/connectln-global-video-engine"
import { verifySignedSessionToken } from "@/lib/connectin-crypto"
import {
  generateUniqueFeedSeed,
  generateUniqueSessionId,
  personalizeVideoListForSession,
} from "@/lib/connectln-session-feed"

export const dynamic = "force-dynamic"
export const revalidate = 0

const VALID_SOURCES = new Set<GlobalVideoSourceProvider>([
  "dailymotion",
  "peertube",
  "nasa",
  "archive_org",
  "wikimedia",
  "vibeloop",
  "cern",
  "ccc_media",
  "vimeo",
  "youtube",
  "ted",
])

function parseCsvList(val: string | null): string[] | undefined {
  if (!val) return undefined
  const arr = val
    .split(",")
    .map((s) => s.trim())
    .filter((s) => s && s !== "all")
  return arr.length > 0 ? arr : undefined
}

export async function GET(req: NextRequest) {
  try {
    const { searchParams } = new URL(req.url)

    // Resolve unique per-user session identity (from signed cookie, explicit query params, or fresh per-request session)
    const cookieToken = req.cookies.get("connectin_session")?.value
    const verifiedSession = cookieToken ? verifySignedSessionToken(cookieToken) : null
    const effectiveSessionId =
      (searchParams.get("sessionId") || "").trim() ||
      verifiedSession?.sessionId ||
      generateUniqueSessionId()
    const effectiveFeedSeed =
      (searchParams.get("feedSeed") || "").trim() ||
      verifiedSession?.feedSeed ||
      generateUniqueFeedSeed()
    const effectiveUserId = verifiedSession?.userId || (searchParams.get("userId") || "").trim() || "anon"

    const privateNoStoreHeaders = {
      "Cache-Control": "private, no-store, no-cache, must-revalidate, max-age=0",
      Vary: "Cookie, Authorization",
      "X-ConnectLn-Session-Id": effectiveSessionId,
    }

    const professionQuery = (searchParams.get("professionQuery") || "").trim()
    if (professionQuery) {
      const professionId = (searchParams.get("professionId") || "").trim() || undefined
      const enclaveId = (searchParams.get("enclave") || "").trim() || undefined
      const lang = (searchParams.get("lang") || "en").trim()
      const matchedVideos = await pullVideosForExactProfession({
        professionTitle: professionQuery,
        professionId,
        enclaveId,
        language: lang,
      })
      const personalizedMatched = personalizeVideoListForSession(matchedVideos, {
        sessionId: effectiveSessionId,
        feedSeed: effectiveFeedSeed,
        userId: effectiveUserId,
        bucketKey: `exact_prof:${professionId || professionQuery}`,
        getItemId: (v) => String(v.id || v.directVideoUrl || v.embedUrl || v.title),
      })
      return NextResponse.json(
        {
          ok: true,
          sessionId: effectiveSessionId,
          feedSeed: effectiveFeedSeed,
          professionQuery,
          videos: personalizedMatched,
          filteredCount: personalizedMatched.length,
        },
        { headers: privateNoStoreHeaders }
      )
    }

    const force = searchParams.get("force") === "1"
    const langFilter = parseCsvList(searchParams.get("lang") || searchParams.get("languages"))
    const enclaveFilter = parseCsvList(searchParams.get("enclave") || searchParams.get("enclaves"))
    const rawSources = parseCsvList(searchParams.get("source") || searchParams.get("sources"))
    const sourceFilter = rawSources?.filter((s): s is GlobalVideoSourceProvider =>
      VALID_SOURCES.has(s as GlobalVideoSourceProvider)
    )

    const result = await getOrPullGlobalProfessionVideos({
      forceSync: force,
      languages: force ? langFilter : undefined,
      enclaves: force ? enclaveFilter : undefined,
      sources: force && sourceFilter && sourceFilter.length > 0 ? sourceFilter : undefined,
      triggeredBy: force ? "global-videos-api-force" : "global-videos-api-get",
    })

    let filtered = result.videos
    if (langFilter && langFilter.length > 0) {
      const set = new Set(langFilter.map((l) => l.toLowerCase()))
      filtered = filtered.filter((v) => set.has(v.sourceLanguage.toLowerCase()))
    }
    if (enclaveFilter && enclaveFilter.length > 0) {
      const set = new Set(enclaveFilter)
      filtered = filtered.filter((v) => set.has(v.enclaveId))
    }
    if (sourceFilter && sourceFilter.length > 0) {
      const set = new Set(sourceFilter)
      filtered = filtered.filter((v) => set.has(v.sourceProvider))
    }

    const personalizedFiltered = personalizeVideoListForSession(filtered, {
      sessionId: effectiveSessionId,
      feedSeed: effectiveFeedSeed,
      userId: effectiveUserId,
      bucketKey: "global_catalog",
      getItemId: (v) => String(v.id || v.directVideoUrl || v.embedUrl || v.title),
    })

    const requestedLimit = Number(searchParams.get("limit") || "120")
    const effectiveLimit = Number.isFinite(requestedLimit)
      ? Math.min(500, Math.max(12, requestedLimit))
      : 120
    const compactVideos = personalizedFiltered.slice(0, effectiveLimit).map((v) => ({
      ...v,
      description:
        v.description && v.description.length > 200
          ? `${v.description.slice(0, 197)}...`
          : v.description,
    }))

    return NextResponse.json(
      {
        ok: true,
        sessionId: effectiveSessionId,
        feedSeed: effectiveFeedSeed,
        videos: compactVideos,
        totalCatalogCount: result.videos.length,
        filteredCount: personalizedFiltered.length,
        returnedCount: compactVideos.length,
        addedCount: result.addedVideos.length,
        meta: result.meta,
        mongoConnected: result.mongoConnected,
        supportedLanguages: GLOBAL_MAJOR_LANGUAGES.map((l) => ({
          code: l.code,
          name: l.name,
          nativeName: l.nativeName,
          flag: l.flag,
          label: l.label,
          region: l.region,
        })),
        supportedSources: GLOBAL_VIDEO_SOURCE_META,
      },
      { headers: privateNoStoreHeaders }
    )
  } catch (err: any) {
    console.error("[GET /api/connectin/global-videos] error:", err)
    return NextResponse.json(
      { ok: false, error: err?.message || "Failed to load global profession videos" },
      { status: 500 }
    )
  }
}

export async function POST(req: NextRequest) {
  try {
    const body = await req.json().catch(() => ({}))
    const languages: string[] | undefined = Array.isArray(body?.languages)
      ? body.languages.map((s: unknown) => String(s || "").trim().toLowerCase()).filter((s: string) => s && s !== "all")
      : typeof body?.language === "string" && body.language !== "all"
      ? [body.language.trim().toLowerCase()]
      : undefined

    const enclaves: string[] | undefined = Array.isArray(body?.enclaves)
      ? body.enclaves.map((s: unknown) => String(s || "").trim()).filter((s: string) => s && s !== "all")
      : typeof body?.enclave === "string" && body.enclave !== "all"
      ? [body.enclave.trim()]
      : undefined

    const rawSources: string[] | undefined = Array.isArray(body?.sources)
      ? body.sources.map((s: unknown) => String(s || "").trim())
      : typeof body?.source === "string" && body.source !== "all"
      ? [body.source.trim()]
      : undefined
    const sources = rawSources?.filter((s): s is GlobalVideoSourceProvider =>
      VALID_SOURCES.has(s as GlobalVideoSourceProvider)
    )

    const result = await getOrPullGlobalProfessionVideos({
      forceSync: true,
      languages: languages && languages.length > 0 ? languages : undefined,
      enclaves: enclaves && enclaves.length > 0 ? enclaves : undefined,
      sources: sources && sources.length > 0 ? sources : undefined,
      triggeredBy: String(body?.triggeredBy || "global-videos-manual-pull"),
    })

    return NextResponse.json(
      {
        ok: true,
        videos: result.videos,
        addedVideos: result.addedVideos,
        addedCount: result.addedVideos.length,
        totalCatalogCount: result.videos.length,
        meta: result.meta,
        mongoConnected: result.mongoConnected,
      },
      { headers: { "Cache-Control": "no-store, max-age=0" } }
    )
  } catch (err: any) {
    console.error("[POST /api/connectin/global-videos] error:", err)
    return NextResponse.json(
      { ok: false, error: err?.message || "Failed to pull global profession videos" },
      { status: 500 }
    )
  }
}
