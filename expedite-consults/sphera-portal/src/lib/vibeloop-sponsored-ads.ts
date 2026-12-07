import { useEffect, useState } from "react"

export interface VibeLoopSponsoredItem {
  id: string
  productId?: string
  videoId: string
  source?: "vibeloop" | "bazaar"
  sourceLabel?: string
  title: string
  brand: string
  price: string
  badge: string
  promoCode: string
  tagline: string
  videoUrl: string
  posterUrl: string
  thumbUrl: string
  vibeloopUrl: string
  quickBuyUrl: string
}

/**
 * Curated VibeLoop Market & SPHERA-BAZAAR promoted catalog streamed directly from VibeLoop's live CDN
 * with ConnectLn UTM attribution (`utm_source=connectln`) so clicks & checkouts report in noctis.social/business.
 */
export const VIBELOOP_SPONSORED_ITEMS: VibeLoopSponsoredItem[] = [
  {
    id: "vl_sharge_100w",
    videoId: "vid-omni-prod-01",
    title: "Sharge 100W 6-in-1 Charging Station",
    brand: "VibeLoop Market · Sharge",
    price: "$49.90",
    badge: "Creator Desk Favorite",
    promoCode: "WELCOME10",
    tagline: "Power your laptop, phone, tablet & studio gear from one compact 100W GaN desk hub.",
    videoUrl:
      "https://eqgjsfuutytnzhec.public.blob.vercel-storage.com/vibeloop-fast-v1/omni_p01_sharge_100w.mp4",
    posterUrl:
      "https://eqgjsfuutytnzhec.public.blob.vercel-storage.com/vibeloop-omni-products/omni_p01_sharge_100w.jpg",
    thumbUrl:
      "https://eqgjsfuutytnzhec.public.blob.vercel-storage.com/vibeloop-omni-products/omni_p01_sharge_100w.jpg",
    vibeloopUrl:
      "https://noctis.social/v/vid-omni-prod-01?utm_source=connectln&utm_campaign=vl_promoted",
    quickBuyUrl:
      "https://bazaar-standalone.vercel.app/p/st_sharge_8673405829371?utm_source=connectln&utm_campaign=vl_promoted",
  },
  {
    id: "vl_frank_green_bottle",
    videoId: "vid-omni-w3-23",
    title: "Frank Green 595ml Ceramic Bottle",
    brand: "VibeLoop Market · Frank Green",
    price: "$42.95",
    badge: "US Price Matched",
    promoCode: "WELCOME10",
    tagline: "Ceramic-lined thermal hydration that keeps coffee and water crisp and spill-proof all workday.",
    videoUrl:
      "https://eqgjsfuutytnzhec.public.blob.vercel-storage.com/vibeloop-omni-wave3/omni_w3_23_st_frankgreen_8148514046011.mp4",
    posterUrl:
      "https://eqgjsfuutytnzhec.public.blob.vercel-storage.com/vibeloop-bazaar-v2/bzr_019_st_frankgreen_8148514046011.jpg",
    thumbUrl:
      "https://eqgjsfuutytnzhec.public.blob.vercel-storage.com/vibeloop-bazaar-v2/bzr_019_st_frankgreen_8148514046011.jpg",
    vibeloopUrl:
      "https://noctis.social/v/vid-omni-w3-23?utm_source=connectln&utm_campaign=vl_promoted",
    quickBuyUrl:
      "https://bazaar-standalone.vercel.app/p/st_frankgreen_8148514046011?utm_source=connectln&utm_campaign=vl_promoted",
  },
  {
    id: "vl_mous_travel",
    videoId: "vid-omni-w3-02",
    title: "Mous Protective Travel Bundle — Stone",
    brand: "VibeLoop Market · Mous",
    price: "$237.99",
    badge: "Matches Official Sale",
    promoCode: "WELCOME10",
    tagline: "Impact-engineered everyday carry and travel protection built for professionals on the move.",
    videoUrl:
      "https://eqgjsfuutytnzhec.public.blob.vercel-storage.com/vibeloop-omni-wave3/omni_w3_02_st_mous_7698083905594.mp4",
    posterUrl:
      "https://eqgjsfuutytnzhec.public.blob.vercel-storage.com/vibeloop-bazaar-v2/bzr_020_st_mous_7698083905594.jpg",
    thumbUrl:
      "https://eqgjsfuutytnzhec.public.blob.vercel-storage.com/vibeloop-bazaar-v2/bzr_020_st_mous_7698083905594.jpg",
    vibeloopUrl:
      "https://noctis.social/v/vid-omni-w3-02?utm_source=connectln&utm_campaign=vl_promoted",
    quickBuyUrl:
      "https://bazaar-standalone.vercel.app/p/st_mous_7698083905594?utm_source=connectln&utm_campaign=vl_promoted",
  },
  {
    id: "vl_brooklinen_silk",
    videoId: "vid-omni-w2-04",
    title: "Brooklinen Mulberry Silk Pillowcase",
    brand: "VibeLoop Market · Brooklinen",
    price: "$41.40",
    badge: "30% Below Retail",
    promoCode: "WELCOME10",
    tagline: "100% pure Mulberry silk pillowcase for smoother hair, cooler sleep, and effortless recovery.",
    videoUrl:
      "https://eqgjsfuutytnzhec.public.blob.vercel-storage.com/vibeloop-fast-v1/omni_w2_04_st_brooklinen_678780498748.mp4",
    posterUrl:
      "https://eqgjsfuutytnzhec.public.blob.vercel-storage.com/vibeloop-omni-wave2/omni_w2_04_st_brooklinen_678780498748.jpg",
    thumbUrl:
      "https://cdn.shopify.com/s/files/1/0951/7126/products/1_Silk_Pillowcase_Blush_Silo_ed32ae4d-be5e-4fda-b7fe-a2f480315c67.jpg",
    vibeloopUrl:
      "https://noctis.social/v/vid-omni-w2-04?utm_source=connectln&utm_campaign=vl_promoted",
    quickBuyUrl:
      "https://bazaar-standalone.vercel.app/p/st_brooklinen_6787804987482?utm_source=connectln&utm_campaign=vl_promoted",
  },
  {
    id: "vl_skullcandy_900",
    videoId: "vid-omni-w3-04",
    title: "Skullcandy Session 900 Portable Speaker",
    brand: "VibeLoop Market · Skullcandy",
    price: "$119.99",
    badge: "Save $30 Off MSRP",
    promoCode: "WELCOME10",
    tagline: "Concert-grade portable wireless sound for job sites, studios, patios, and weekend trips.",
    videoUrl:
      "https://eqgjsfuutytnzhec.public.blob.vercel-storage.com/vibeloop-omni-wave3/omni_w3_04_st_skullcandy_8368230989881.mp4",
    posterUrl:
      "https://eqgjsfuutytnzhec.public.blob.vercel-storage.com/vibeloop-bazaar-v2/bzr_048_st_skullcandy_8368230989881.jpg",
    thumbUrl:
      "https://eqgjsfuutytnzhec.public.blob.vercel-storage.com/vibeloop-bazaar-v2/bzr_048_st_skullcandy_8368230989881.jpg",
    vibeloopUrl:
      "https://noctis.social/v/vid-omni-w3-04?utm_source=connectln&utm_campaign=vl_promoted",
    quickBuyUrl:
      "https://bazaar-standalone.vercel.app/p/st_skullcandy_8368230989881?utm_source=connectln&utm_campaign=vl_promoted",
  },
  {
    id: "vl_adidas_qzip",
    videoId: "vid-omni-w3-15",
    title: "Men's Adidas Quarter-Zip Pullover",
    brand: "VibeLoop Market · Adidas",
    price: "$58.99",
    badge: "Below $60 MSRP",
    promoCode: "WELCOME10",
    tagline: "Clean athletic performance quarter-zip built for travel, golf, and sharp everyday comfort.",
    videoUrl:
      "https://eqgjsfuutytnzhec.public.blob.vercel-storage.com/vibeloop-omni-wave3/omni_w3_15_pf_live_531.mp4",
    posterUrl:
      "https://eqgjsfuutytnzhec.public.blob.vercel-storage.com/vibeloop-bazaar-v2/bzr_147_pf_live_531.jpg",
    thumbUrl:
      "https://eqgjsfuutytnzhec.public.blob.vercel-storage.com/vibeloop-bazaar-v2/bzr_147_pf_live_531.jpg",
    vibeloopUrl:
      "https://noctis.social/v/vid-omni-w3-15?utm_source=connectln&utm_campaign=vl_promoted",
    quickBuyUrl:
      "https://bazaar-standalone.vercel.app/p/pf_live_531?utm_source=connectln&utm_campaign=vl_promoted",
  },
  {
    id: "vl_glorious_bundle",
    videoId: "vid-omni-w3-01",
    title: "Glorious Wireless Headset + GMMK 3 PRO",
    brand: "VibeLoop Market · Glorious",
    price: "$259.99",
    badge: "Pro Desk Bundle",
    promoCode: "WELCOME10",
    tagline: "Complete workstation audio & tactile GMMK 3 PRO 75% mechanical keyboard upgrade.",
    videoUrl:
      "https://eqgjsfuutytnzhec.public.blob.vercel-storage.com/vibeloop-omni-wave3/omni_w3_01_st_glorious_10341347819695.mp4",
    posterUrl:
      "https://eqgjsfuutytnzhec.public.blob.vercel-storage.com/vibeloop-bazaar-v2/bzr_036_st_glorious_10341347819695.jpg",
    thumbUrl:
      "https://eqgjsfuutytnzhec.public.blob.vercel-storage.com/vibeloop-bazaar-v2/bzr_036_st_glorious_10341347819695.jpg",
    vibeloopUrl:
      "https://noctis.social/v/vid-omni-w3-01?utm_source=connectln&utm_campaign=vl_promoted",
    quickBuyUrl:
      "https://bazaar-standalone.vercel.app/p/st_glorious_10341347819695?utm_source=connectln&utm_campaign=vl_promoted",
  },
  {
    id: "vl_skullcandy_slyr",
    videoId: "vid-kling-prod-01",
    title: "Skullcandy SLYR Pro Wireless Headset",
    brand: "VibeLoop Market · Skullcandy",
    price: "$124.99",
    badge: "Cinema Drop",
    promoCode: "WELCOME10",
    tagline: "Ultra-clear wireless studio & gaming headset with multi-platform pro sound tuning.",
    videoUrl:
      "https://eqgjsfuutytnzhec.public.blob.vercel-storage.com/vibeloop-fast-v1/kling4_01_slyr_headset.mp4",
    posterUrl:
      "https://eqgjsfuutytnzhec.public.blob.vercel-storage.com/vibeloop-kling-refs/slyr_headset.jpg",
    thumbUrl:
      "https://eqgjsfuutytnzhec.public.blob.vercel-storage.com/vibeloop-kling-refs/slyr_headset.jpg",
    vibeloopUrl:
      "https://noctis.social/v/vid-kling-prod-01?utm_source=connectln&utm_campaign=vl_promoted",
    quickBuyUrl:
      "https://bazaar-standalone.vercel.app/p/st_skullcandy_7390752505913?utm_source=connectln&utm_campaign=vl_promoted",
  },
  {
    id: "vl_porsche_book",
    videoId: "vid-omni-w3-03",
    title: "Porsche: A Passion for Power Hardcover",
    brand: "VibeLoop Market · Gestalten",
    price: "$109.99",
    badge: "Collector Edition",
    promoCode: "WELCOME10",
    tagline: "Coffee-table collector hardcover celebrating iconic Porsche engineering and design.",
    videoUrl:
      "https://eqgjsfuutytnzhec.public.blob.vercel-storage.com/vibeloop-omni-wave3/omni_w3_03_st_gestalten_15540517044543.mp4",
    posterUrl:
      "https://eqgjsfuutytnzhec.public.blob.vercel-storage.com/vibeloop-bazaar-v2/bzr_043_st_gestalten_15540517044543.jpg",
    thumbUrl:
      "https://eqgjsfuutytnzhec.public.blob.vercel-storage.com/vibeloop-bazaar-v2/bzr_043_st_gestalten_15540517044543.jpg",
    vibeloopUrl:
      "https://noctis.social/v/vid-omni-w3-03?utm_source=connectln&utm_campaign=vl_promoted",
    quickBuyUrl:
      "https://bazaar-standalone.vercel.app/p/st_gestalten_15540517044543?utm_source=connectln&utm_campaign=vl_promoted",
  },
  {
    id: "vl_diaspora_chai",
    videoId: "vid-omni-w3-10",
    title: "Diaspora × LOKA Artisan Chai Kit",
    brand: "VibeLoop Market · Diaspora Co.",
    price: "$149.00",
    badge: "Single-Origin Gift Set",
    promoCode: "WELCOME10",
    tagline: "Brew heirloom single-origin masala chai at home with this complete artisan gift kit.",
    videoUrl:
      "https://eqgjsfuutytnzhec.public.blob.vercel-storage.com/vibeloop-omni-wave3/omni_w3_10_gr_diasporaco_15522987147631.mp4",
    posterUrl:
      "https://eqgjsfuutytnzhec.public.blob.vercel-storage.com/vibeloop-bazaar-v2/bzr_118_gr_diasporaco_15522987147631.jpg",
    thumbUrl:
      "https://eqgjsfuutytnzhec.public.blob.vercel-storage.com/vibeloop-bazaar-v2/bzr_118_gr_diasporaco_15522987147631.jpg",
    vibeloopUrl:
      "https://noctis.social/v/vid-omni-w3-10?utm_source=connectln&utm_campaign=vl_promoted",
    quickBuyUrl:
      "https://bazaar-standalone.vercel.app/p/gr_diasporaco_15522987147631?utm_source=connectln&utm_campaign=vl_promoted",
  },
  {
    id: "vl_masienda_kit",
    videoId: "vid-omni-w3-09",
    title: "Masienda CORNucopia Heirloom Kit",
    brand: "VibeLoop Market · Masienda",
    price: "$280.00",
    badge: "Chef Flagship Kit",
    promoCode: "WELCOME10",
    tagline: "Everything needed to press warm, authentic heirloom tortillas right in your own kitchen.",
    videoUrl:
      "https://eqgjsfuutytnzhec.public.blob.vercel-storage.com/vibeloop-omni-wave3/omni_w3_09_gr_masienda_7713624162453.mp4",
    posterUrl:
      "https://eqgjsfuutytnzhec.public.blob.vercel-storage.com/vibeloop-bazaar-v2/bzr_112_gr_masienda_7713624162453.jpg",
    thumbUrl:
      "https://eqgjsfuutytnzhec.public.blob.vercel-storage.com/vibeloop-bazaar-v2/bzr_112_gr_masienda_7713624162453.jpg",
    vibeloopUrl:
      "https://noctis.social/v/vid-omni-w3-09?utm_source=connectln&utm_campaign=vl_promoted",
    quickBuyUrl:
      "https://bazaar-standalone.vercel.app/p/gr_masienda_7713624162453?utm_source=connectln&utm_campaign=vl_promoted",
  },
  {
    id: "vl_garland_9ft",
    videoId: "vid-omni-w2-02",
    title: "9' Cypress Spruce Pre-Lit LED Garland",
    brand: "VibeLoop Market · King of Christmas",
    price: "$119.00",
    badge: "Seasonal Bestseller",
    promoCode: "WELCOME10",
    tagline: "Warm white LED pre-lit 9ft cypress spruce garland for an effortless luxury glow.",
    videoUrl:
      "https://eqgjsfuutytnzhec.public.blob.vercel-storage.com/vibeloop-fast-v1/omni_w2_02_st_kingofchristmas_8351441.mp4",
    posterUrl:
      "https://eqgjsfuutytnzhec.public.blob.vercel-storage.com/vibeloop-omni-wave2/omni_w2_02_st_kingofchristmas_8351441.jpg",
    thumbUrl:
      "https://cdn.shopify.com/s/files/1/0130/8226/3616/products/9-ft-cypress-spruce-pre-lit-christmas-garland.jpg",
    vibeloopUrl:
      "https://noctis.social/v/vid-omni-w2-02?utm_source=connectln&utm_campaign=vl_promoted",
    quickBuyUrl:
      "https://bazaar-standalone.vercel.app/p/st_kingofchristmas_8351441387720?utm_source=connectln&utm_campaign=vl_promoted",
  },
]

let cachedUnifiedCatalog: VibeLoopSponsoredItem[] | null = null
let catalogFetchPromise: Promise<VibeLoopSponsoredItem[]> | null = null

/**
 * Fetches and caches the full unified VibeLoop Market + Bazaar Marketplace video ad catalog (205+ products).
 * Starts immediately with the 12 flagship items so UI renders in 0ms with zero layout shift.
 */
export function loadUnifiedSponsoredCatalog(): Promise<VibeLoopSponsoredItem[]> {
  if (cachedUnifiedCatalog) return Promise.resolve(cachedUnifiedCatalog)
  if (catalogFetchPromise) return catalogFetchPromise

  catalogFetchPromise = fetch("/api/connectin/sponsored-catalog", { cache: "force-cache" })
    .then((r) => (r.ok ? r.json() : null))
    .then((data) => {
      if (data && Array.isArray(data.items) && data.items.length > 0) {
        cachedUnifiedCatalog = data.items as VibeLoopSponsoredItem[]
        return cachedUnifiedCatalog
      }
      return VIBELOOP_SPONSORED_ITEMS
    })
    .catch(() => VIBELOOP_SPONSORED_ITEMS)
    .finally(() => {
      catalogFetchPromise = null
    })

  return catalogFetchPromise
}

export function useUnifiedSponsoredCatalog(): VibeLoopSponsoredItem[] {
  const [items, setItems] = useState<VibeLoopSponsoredItem[]>(
    () => cachedUnifiedCatalog || VIBELOOP_SPONSORED_ITEMS
  )

  useEffect(() => {
    if (cachedUnifiedCatalog) {
      setItems(cachedUnifiedCatalog)
      return
    }
    let cancelled = false
    loadUnifiedSponsoredCatalog().then((loaded) => {
      if (!cancelled && loaded.length > 0) {
        setItems(loaded)
      }
    })
    return () => {
      cancelled = true
    }
  }, [])

  return items
}
