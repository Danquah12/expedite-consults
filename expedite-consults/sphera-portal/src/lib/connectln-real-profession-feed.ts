/**
 * ConnectLn All-Professions Real Video Feed Generator
 *
 * Surfaces 120+ verified, non-AI real YouTube profession demonstrations across
 * EVERY ConnectLn enclave and profession (Trades, Healthcare, Software, Cyber,
 * Automotive, Aviation, Finance, Culinary, Energy, Manufacturing, Agriculture,
 * Law, Science, Education, Creative, Telecom, Commerce, Civic, Wellness) onto
 * the Home page so real practitioner videos decisively outnumber AI videos
 * across all professions.
 */

import type { Post } from "./connectln-data"
import { PROFESSION_LEARN_BY_DOING_LESSONS } from "./profession-learn-by-doing-lessons"
import {
  SKILLED_TRADES_LEARN_BY_DOING_LESSONS,
  type LearnByDoingLesson,
} from "./skilled-trades-learn-by-doing-data"
import { EDUCATIONAL_WHEEL_TALKS, type WheelVideoTalk } from "./connectin-videos"
import { resolveGeminiOriginalForMedia } from "./connectln-gemini-originals"

interface NormalizedRealVideoEntry {
  id: string
  youtubeId: string
  title: string
  creatorName: string
  creatorHeadline: string
  enclaveId: string
  professionId: string
  categoryLabel: string
  duration: string
  description: string
  takeaways: string[]
  hashtags: string[]
  thumbnailUrl: string
  serialPlate: string
  sourceLanguage?: string
  sourceLanguageLabel?: string
}

const ENCLAVE_AVATAR_PALETTE: Record<string, string> = {
  trades_construction: "7c4225",
  healthcare_medicine: "0f766e",
  tech_software: "1d4ed8",
  tech_cybersecurity: "0f172a",
  automotive_mechanics: "9a3412",
  aviation_aerospace_maritime: "0369a1",
  finance_accounting: "166534",
  commerce_small_business: "b45309",
  culinary_hospitality_events: "be123c",
  energy_utilities_environment: "15803d",
  manufacturing_industrial: "334155",
  agriculture_natural_resources: "3f6212",
  law_gov_defense: "312e81",
  science_laboratory_research: "6d28d9",
  education_workforce: "0e7490",
  personal_services_wellness: "9d174d",
  creative_media_arts: "a21caf",
  telecom_digital_infrastructure: "0284c7",
  community_civic_security: "1e3a8a",
  campus_students: "4338ca",
}

function slugTag(raw: string): string {
  const clean = String(raw || "")
    .replace(/[^a-zA-Z0-9]+/g, "")
    .slice(0, 28)
  return clean ? `#${clean}` : ""
}

function normalizeFromLesson(
  lesson: LearnByDoingLesson,
  idx: number
): NormalizedRealVideoEntry | null {
  const yt = (lesson.youtubeId || "").trim()
  if (!yt || yt.length !== 11 || !lesson.embedAvailable) return null
  if (resolveGeminiOriginalForMedia({ youtubeId: yt, title: lesson.title })) return null

  const enclaveId = lesson.enclaveId || "trades_construction"
  const professionId = lesson.professionId || "general"
  const categoryLabel = lesson.category || "Professional Field Practice"
  const creatorName = (lesson.originalCreator || "Verified Field Specialist").trim()
  const takeaways = [
    ...(lesson.skillsCovered || []).slice(0, 3),
    ...(lesson.fieldTip ? [lesson.fieldTip] : []),
  ].slice(0, 4)

  const tags = [
    slugTag(categoryLabel),
    slugTag(professionId),
    "#RealFieldVideo",
    "#ConnectLnProfessions",
  ].filter(Boolean)

  return {
    id: `real_prof_video_${lesson.id}`,
    youtubeId: yt,
    title: lesson.title,
    creatorName,
    creatorHeadline: `${categoryLabel} · Real Field Demonstration (${lesson.level})`,
    enclaveId,
    professionId,
    categoryLabel,
    duration: lesson.duration || "10:00",
    description: lesson.description || lesson.title,
    takeaways,
    hashtags: Array.from(new Set(tags)),
    thumbnailUrl: lesson.thumbnailUrl || `https://i.ytimg.com/vi/${yt}/hqdefault.jpg`,
    serialPlate: `CLN-REAL-${String(idx + 1).padStart(3, "0")}`,
    sourceLanguage: lesson.sourceLanguage,
    sourceLanguageLabel: lesson.sourceLanguageLabel,
  }
}

function normalizeFromWheelTalk(
  talk: WheelVideoTalk,
  idx: number
): NormalizedRealVideoEntry | null {
  const yt = (talk.youtubeId || "").trim()
  if (!yt || yt.length !== 11) return null
  if (resolveGeminiOriginalForMedia({ youtubeId: yt, title: talk.title })) return null

  const enclaveId = talk.enclaveId || "trades_construction"
  const professionId = talk.professionId || "general"
  const categoryLabel = talk.categoryLabel || talk.category || "Verified Profession"
  const tags = [
    ...(talk.tags || []).map((t) => (t.startsWith("#") ? t : slugTag(t))),
    "#RealFieldVideo",
    "#ConnectLnProfessions",
  ].filter(Boolean)

  return {
    id: `real_prof_wheel_${talk.id}`,
    youtubeId: yt,
    title: talk.title,
    creatorName: (talk.speaker || "Verified Industry Practitioner").trim(),
    creatorHeadline: talk.speakerTitle || `${categoryLabel} · Real Practitioner Footage`,
    enclaveId,
    professionId,
    categoryLabel,
    duration: talk.duration || "8:30",
    description: talk.summary || talk.title,
    takeaways: (talk.takeaways || []).slice(0, 4),
    hashtags: Array.from(new Set(tags)).slice(0, 5),
    thumbnailUrl: talk.thumbnailUrl || `https://i.ytimg.com/vi/${yt}/hqdefault.jpg`,
    serialPlate: talk.serialPlate || `CLN-REAL-W${String(idx + 1).padStart(2, "0")}`,
  }
}

let cachedAllProfessionsRealPosts: Post[] | null = null

/**
 * Returns 120+ unique, verified REAL profession video Posts round-robin interleaved
 * across every ConnectLn enclave so every profession is represented prominently on Home.
 */
export function buildAllProfessionsRealVideoFeedPosts(): Post[] {
  if (cachedAllProfessionsRealPosts) return cachedAllProfessionsRealPosts

  const seenYt = new Set<string>()
  const byEnclave = new Map<string, NormalizedRealVideoEntry[]>()

  const pushEntry = (entry: NormalizedRealVideoEntry | null) => {
    if (!entry) return
    const key = entry.youtubeId.toLowerCase()
    if (seenYt.has(key)) return
    seenYt.add(key)
    const list = byEnclave.get(entry.enclaveId) || []
    list.push(entry)
    byEnclave.set(entry.enclaveId, list)
  }

  // 1. All 20 enclaves' hands-on real profession lessons (74+ videos)
  PROFESSION_LEARN_BY_DOING_LESSONS.forEach((l, i) => pushEntry(normalizeFromLesson(l, i)))
  // 2. Real skilled-trades demonstrations (29+ videos)
  SKILLED_TRADES_LEARN_BY_DOING_LESSONS.forEach((l, i) => pushEntry(normalizeFromLesson(l, 100 + i)))
  // 3. Verified real industry practitioner talks across all domains (27+ non-AI videos)
  EDUCATIONAL_WHEEL_TALKS.forEach((t, i) => pushEntry(normalizeFromWheelTalk(t, i)))

  // Round-robin interleave across ALL enclaves so scrolling Home rotates cleanly through every profession
  const enclaveKeys = Array.from(byEnclave.keys())
  const interleaved: NormalizedRealVideoEntry[] = []
  let depth = 0
  let added = true
  while (added) {
    added = false
    for (const enc of enclaveKeys) {
      const bucket = byEnclave.get(enc)
      if (bucket && depth < bucket.length) {
        interleaved.push(bucket[depth])
        added = true
      }
    }
    depth++
  }

  cachedAllProfessionsRealPosts = interleaved.map((entry, idx): Post => {
    const bgHex = ENCLAVE_AVATAR_PALETTE[entry.enclaveId] || "0a66c2"
    const watchUrl = `https://www.youtube.com/watch?v=${entry.youtubeId}`
    const authorId = `real_creator_${entry.enclaveId}_${idx}`
    return {
      id: entry.id,
      author: {
        id: authorId,
        name: entry.creatorName,
        headline: entry.creatorHeadline,
        avatar: `https://api.dicebear.com/7.x/initials/svg?seed=${encodeURIComponent(
          entry.creatorName
        )}&backgroundColor=${bgHex}`,
        connectionDegree: "2nd",
      },
      timestamp: idx < 12 ? `${(idx % 6) + 1}h ago` : `${Math.min(14, Math.floor(idx / 8) + 1)}d ago`,
      visibility: "Public",
      postType: "standard",
      feedCategory: "for_you",
      feedSubCategory: "All",
      professionId: entry.professionId,
      professionEnclave: entry.enclaveId,
      isProfessionTiered: true,
      content: `🎬 ${entry.title}\n\n${entry.description}`,
      hashtags: entry.hashtags,
      media: {
        type: "video",
        url: watchUrl,
        youtubeId: entry.youtubeId,
        thumbnailUrl: entry.thumbnailUrl,
        title: entry.title,
        description: `${entry.categoryLabel} · Real Verified Profession Video`,
        duration: entry.duration,
        serialPlate: entry.serialPlate,
        brandName: "ConnectLn Real Field",
        sourceLanguage: entry.sourceLanguage,
        sourceLanguageLabel: entry.sourceLanguageLabel,
        takeaways: entry.takeaways,
      },
      stats: {
        likesCount: 185 + ((idx * 29) % 420),
        commentsCount: 11 + ((idx * 7) % 38),
        repostsCount: 24 + ((idx * 11) % 75),
        reactionsBreakdown: {
          like: 110 + ((idx * 17) % 240),
          celebrate: 35 + ((idx * 5) % 80),
          support: 18 + ((idx * 3) % 45),
          love: 12 + ((idx * 2) % 30),
          insightful: 10 + ((idx * 4) % 40),
          funny: 0,
        },
      },
      comments: [],
      isSaved: false,
      userReaction: null,
    }
  })

  return cachedAllProfessionsRealPosts
}
