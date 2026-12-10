import { NextResponse } from "next/server"
import {
  VIBELOOP_SPONSORED_ITEMS,
  type VibeLoopSponsoredItem,
} from "@/lib/vibeloop-sponsored-ads"
import { BAZAAR_CINEMATIC_COMMERCIALS } from "@/lib/bazaar-cinematic-commercials"

export const dynamic = "force-dynamic"

const BAZAAR_CATALOG_VIDEOS_URL =
  "https://bazaar-standalone.vercel.app/catalog-videos.json"
const CACHE_TTL_MS = 10 * 60 * 1000

const globalForCatalog = globalThis as unknown as {
  __connectlnSponsoredCatalog?: VibeLoopSponsoredItem[]
  __connectlnSponsoredCatalogAt?: number
}

function formatCategoryTagline(title: string, categoryLabel: string): string {
  const cleanCat = String(categoryLabel || "Bazaar Curated").trim()
  return `Shop ${title} from ${cleanCat} on Bazaar Marketplace — ships fast from the US with Stripe, Apple Pay & Card.`
}

function formatPriceUsd(raw: unknown): string {
  const num = Number(raw)
  if (!Number.isFinite(num) || num <= 0) return "$29.99"
  return `$${num.toFixed(2)}`
}

async function buildUnifiedCatalog(): Promise<VibeLoopSponsoredItem[]> {
  const now = Date.now()
  if (
    globalForCatalog.__connectlnSponsoredCatalog &&
    globalForCatalog.__connectlnSponsoredCatalog.length > VIBELOOP_SPONSORED_ITEMS.length &&
    globalForCatalog.__connectlnSponsoredCatalogAt &&
    now - globalForCatalog.__connectlnSponsoredCatalogAt < CACHE_TTL_MS
  ) {
    return globalForCatalog.__connectlnSponsoredCatalog
  }

  const vibeLoopItems: VibeLoopSponsoredItem[] = VIBELOOP_SPONSORED_ITEMS.map((it) => ({
    ...it,
    source: "vibeloop" as const,
    sourceLabel: "VibeLoop Market",
  }))

  const seenProductIds = new Set<string>(
    vibeLoopItems
      .map((it) => {
        const m = it.quickBuyUrl.match(/\/p\/([^?]+)/)
        return m ? m[1].toLowerCase() : ""
      })
      .filter(Boolean)
  )

  const bazaarItems: VibeLoopSponsoredItem[] = []

  // 1. Load all 78 verified 1080p full-bleed cinematic Omni/Eats/Organic commercials first
  for (const cin of BAZAAR_CINEMATIC_COMMERCIALS) {
    const pid = String(cin.productId || cin.id || "").trim().toLowerCase()
    if (!pid || seenProductIds.has(pid)) continue
    seenProductIds.add(pid)
    if (cin.source === "vibeloop") {
      vibeLoopItems.push(cin)
    } else {
      bazaarItems.push(cin)
    }
  }

  // 2. Append any newly published live cinematic commercials from Bazaar (strictly skipping dark bullet-list bazaar-catalog-music slides!)
  try {
    const res = await fetch(BAZAAR_CATALOG_VIDEOS_URL, {
      cache: "no-store",
      signal: AbortSignal.timeout(4500),
    })
    if (res.ok) {
      const rawMap = (await res.json()) as Record<string, any>
      if (rawMap && typeof rawMap === "object") {
        for (const [key, entry] of Object.entries(rawMap)) {
          if (!entry || typeof entry !== "object") continue
          const productId = String(entry.productId || key || "").trim()
          const videoUrl = String(entry.videoUrl || "").trim()
          const coverUrl = String(entry.coverUrl || "").trim()
          const title = String(entry.title || "").trim()
          if (!productId || !videoUrl || !title) continue
          // Strictly exclude static dark bullet-list slideshow MP4s — ONLY full-bleed cinematic commercials!
          if (/bazaar-catalog-music/i.test(videoUrl)) continue
          if (seenProductIds.has(productId.toLowerCase())) continue
          seenProductIds.add(productId.toLowerCase())

          const categoryLabel = String(
            entry.categoryLabel || entry.category || "Bazaar Marketplace"
          ).trim()
          const price = formatPriceUsd(entry.priceUsd)
          const encodedId = encodeURIComponent(productId)

          bazaarItems.push({
            id: `bzr_${productId}`,
            productId,
            videoId: String(entry.id || `vid-${productId}`),
            source: "bazaar",
            sourceLabel: "Bazaar Marketplace",
            title,
            brand: `Bazaar Marketplace · ${categoryLabel}`,
            price,
            badge: categoryLabel,
            promoCode: "WELCOME10",
            tagline: formatCategoryTagline(title, categoryLabel),
            videoUrl,
            posterUrl: coverUrl || videoUrl,
            thumbUrl: coverUrl || videoUrl,
            vibeloopUrl: `https://bazaar-standalone.vercel.app/?product=${encodedId}&utm_source=connectln&utm_campaign=bazaar_promoted`,
            quickBuyUrl: `https://bazaar-standalone.vercel.app/p/${encodedId}?utm_source=connectln&utm_campaign=bazaar_promoted`,
          })
        }
      }
    }
  } catch (err) {
    console.warn("[sponsored-catalog] Bazaar catalog fetch notice:", (err as any)?.message)
  }

  // Interleave VibeLoop Market & Bazaar Marketplace cleanly so BOTH platforms rotate evenly across feeds & video bumpers
  const merged: VibeLoopSponsoredItem[] = []
  const maxLen = Math.max(vibeLoopItems.length, bazaarItems.length)
  for (let i = 0; i < maxLen; i++) {
    if (i < vibeLoopItems.length) merged.push(vibeLoopItems[i])
    if (i < bazaarItems.length) merged.push(bazaarItems[i])
  }

  if (merged.length > VIBELOOP_SPONSORED_ITEMS.length) {
    globalForCatalog.__connectlnSponsoredCatalog = merged
    globalForCatalog.__connectlnSponsoredCatalogAt = now
  }

  return merged
}

export async function GET() {
  const items = await buildUnifiedCatalog()
  const vibeLoopCount = items.filter((i) => i.source === "vibeloop").length
  const bazaarCount = items.filter((i) => i.source === "bazaar").length
  return NextResponse.json(
    {
      ok: true,
      total: items.length,
      vibeLoopCount,
      bazaarCount,
      items,
    },
    {
      headers: {
        "Cache-Control": "public, s-maxage=300, stale-while-revalidate=600",
      },
    }
  )
}
