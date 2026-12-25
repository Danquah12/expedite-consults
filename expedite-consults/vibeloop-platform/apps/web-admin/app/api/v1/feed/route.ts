import { NextRequest, NextResponse } from 'next/server';
import { metric } from '@vercel/functions';
import {
  extractHashtags,
  generateTimedCaptions,
  getSoundTrackById,
  normalizeTakeawayCard,
  TIP_TIERS,
} from '@vibeloop/shared';
import {
  buildFeedForViewer,
  deleteUserDraft,
  ensureSessionAccount,
  normalizeUsername,
  pushNotification,
  randomUUID,
  readDbAsync,
  SESSION_COOKIE_NAME,
  usernameKey,
  verifySessionToken,
  writeDb,
  writeDbAsync,
} from '@/lib/server-db';
import {
  normalizeFilterPreset,
  normalizeShareBorderStyle,
  normalizeVideoEffectsConfig,
  normalizeVideoTextOverlay,
} from '@/lib/video-effects';
import {
  mongoDeleteFeedComment,
  mongoInsertFeedComment,
  mongoListFeedCommentsForVideos,
  mongoToggleLikeFeedComment,
} from '@/lib/mongodb-live';
import {
  applyUniqueSessionHeadersAndCookie,
  composePersonalizedSessionFeed,
  declusterAdjacentCreators,
  permuteItemsForSession,
  resolveRequestViewerSession,
} from '@/lib/session-feed-permutation';
import { verifyYouTubeEmbeddableAndDuration } from '@/lib/global-daily-video-sync';
import { ensureSeededDailyOriginalsInDb } from '@/lib/daily-ai-originals-sync';

export const dynamic = 'force-dynamic';

export async function GET(req: NextRequest) {
  const mode = req.nextUrl.searchParams.get('mode') === 'following' ? 'following' : 'for_you';
  const q = req.nextUrl.searchParams.get('q') || '';
  const onlyVideoId = req.nextUrl.searchParams.get('videoId') || '';
  const cursorParam = req.nextUrl.searchParams.get('cursor');
  const limitParam = req.nextUrl.searchParams.get('limit');
  const guestClientId = req.nextUrl.searchParams.get('clientId') || '';
  const token = req.cookies.get(SESSION_COOKIE_NAME)?.value;
  const session = verifySessionToken(token);
  const viewerSession = resolveRequestViewerSession(req, session);
  const viewerLikeKey = session?.sub || guestClientId || viewerSession.sessionId;

  const db = await readDbAsync();
  ensureSeededDailyOriginalsInDb(db);
  if (session) {
    ensureSessionAccount(db, session);
  }
  const affinityTagsParam = (req.nextUrl.searchParams.get('affinityTags') || '')
    .split(',')
    .map((s) => s.trim().toLowerCase())
    .filter((s) => s.length >= 3)
    .slice(0, 6);
  let allItems = buildFeedForViewer(db, session?.sub || null, mode, q);
  if (onlyVideoId) {
    allItems = allItems.filter((it) => it.id === onlyVideoId);
  } else if (mode === 'for_you' && !q.trim()) {
    // Build a balanced Social-Commerce "For You" mix:
    // Interleave music, short movies, dance, comedy & creator entertainment with shoppable product commercials
    // so viewers are continuously entertained while discovering products to buy on VibeLoop Market & SPHERA-BAZAAR.
    const wave2CommercialIds = allItems
      .map((it) => String(it.id || ''))
      .filter((id) => id.startsWith('vid-omni-w2-'))
      .sort();
    const wave3CommercialIds = allItems
      .map((it) => String(it.id || ''))
      .filter((id) => id.startsWith('vid-omni-w3-'))
      .sort();
    const eatsWave4Ids = allItems
      .map((it) => String(it.id || ''))
      .filter((id) => id.startsWith('vid-eats-w4-'))
      .sort();
    const organicWave5Ids = allItems
      .map((it) => String(it.id || ''))
      .filter((id) => id.startsWith('vid-org-w5-'))
      .sort();
    const wave6CommercialIds = allItems
      .map((it) => String(it.id || ''))
      .filter((id) => id.startsWith('vid-omni-w6-'))
      .sort();
    const wave7CommercialIds = allItems
      .map((it) => String(it.id || ''))
      .filter((id) => id.startsWith('vid-omni-w7-'))
      .sort();
    const wave8CommercialIds = allItems
      .map((it) => String(it.id || ''))
      .filter((id) => id.startsWith('vid-kling-w8-'))
      .sort();
    const wave9CommercialIds = allItems
      .map((it) => String(it.id || ''))
      .filter((id) => id.startsWith('vid-kling-w9-'))
      .sort();
    const flagshipCommercialIds = Array.from(
      new Set([
        ...wave9CommercialIds,
        ...wave8CommercialIds,
        ...wave7CommercialIds,
        ...wave6CommercialIds,
        'vid-kling-prod-01',
        'vid-org-w5-07',
        'vid-omni-w3-01',
        'vid-eats-w4-01',
        'vid-org-w5-01',
        'vid-omni-prod-01',
        'vid-org-w5-05',
        'vid-omni-w3-09',
        'vid-eats-w4-13',
        'vid-org-w5-09',
        'vid-kling-prod-02',
        'vid-omni-w3-02',
        'vid-org-w5-14',
        'vid-eats-w4-11',
        'vid-org-w5-15',
        'vid-omni-prod-02',
        'vid-omni-w3-19',
        'vid-eats-w4-17',
        'vid-kling-prod-03',
        'vid-omni-w3-14',
        'vid-omni-prod-03',
        'vid-omni-w3-04',
        'vid-kling-prod-04',
        'vid-omni-w3-10',
        'vid-omni-prod-04',
        'vid-omni-w3-23',
        'vid-kling-prod-05',
        'vid-omni-prod-05',
        'vid-omni-prod-06',
        'vid-omni-prod-07',
        'vid-omni-prod-08',
        'vid-omni-prod-09',
        'vid-omni-prod-10',
        ...organicWave5Ids,
        ...wave3CommercialIds,
        ...eatsWave4Ids,
        ...wave2CommercialIds,
        'vid-new-arrival-sphera-01',
        'vid-new-arrival-kling4-01',
        'vid-new-arrival-4scene-01',
      ])
    );
    const wave2CinemaIds = allItems
      .map((it) => String(it.id || ''))
      .filter((id) => /^vid-cinema-(3[8-9]|[4-8][0-9])$/.test(id));
    const native2020sIds = allItems
      .map((it) => String(it.id || ''))
      .filter((id) => id.startsWith('vid-native2020s-'))
      .sort();
    const allWalks100Ids = allItems
      .map((it) => String(it.id || ''))
      .filter((id) => id.startsWith('vid-allwalks-'))
      .sort();
    const ytShopIds = allItems
      .map((it) => String(it.id || ''))
      .filter((id) => id.startsWith('vid-ytshop-'))
      .sort();
    const modern2020sYtIds = allItems
      .map((it) => String(it.id || ''))
      .filter((id) => id.startsWith('vid-2020s-'))
      .sort();
    const tubePackIds = allItems
      .map((it) => String(it.id || ''))
      .filter((id) => id.startsWith('vid-tube-pack-'))
      .sort();
    const globalSync2026Ids = allItems
      .filter((it) => String(it.id || '').startsWith('vid-gsync-'))
      .sort((a: any, b: any) => String(b.publishedAt || '').localeCompare(String(a.publishedAt || '')))
      .map((it) => String(it.id));

    // Interleave Native MP4 Blockbusters + Daily 2026 Global Sync + Legal oEmbed-Verified YouTube Product-Synergy Videos & 2020-2026 Movies
    const interleavedHybridLineup: string[] = [];
    const remainingSyncIds = globalSync2026Ids.slice(4);
    const maxLen = Math.max(
      allWalks100Ids.length,
      ytShopIds.length,
      modern2020sYtIds.length,
      native2020sIds.length,
      remainingSyncIds.length
    );
    for (let i = 0; i < maxLen; i++) {
      if (i < remainingSyncIds.length) interleavedHybridLineup.push(remainingSyncIds[i]);
      if (i < allWalks100Ids.length) interleavedHybridLineup.push(allWalks100Ids[i]);
      if (i < ytShopIds.length) interleavedHybridLineup.push(ytShopIds[i]);
      if (i < native2020sIds.length) interleavedHybridLineup.push(native2020sIds[i]);
      if (i < modern2020sYtIds.length) interleavedHybridLineup.push(modern2020sYtIds[i]);
      if (i < tubePackIds.length) interleavedHybridLineup.push(tubePackIds[i]);
    }

    const headlinerEntertainmentIds = Array.from(
      new Set([
        // Lead with an exciting mix of Pure Native MP4 Cinema + Today's 2026 Global Sync + Legal Embeddable 2026 YouTube Movies, Tech, Concerts & Culinary!
        'vid-cinema-09',      // CHARGE (Native MP4 Cyberpunk Sci-Fi Action Blockbuster)
        ...globalSync2026Ids.slice(0, 4),
        'vid-ytshop-001',     // 51 Tiny Essentials We ACTUALLY Use | Everyday Tech 2026 (MKBHD Studio)
        'vid-allwalks-004',   // Artemis II: For All Humanity (2026 Native HD Special)
        'vid-ytshop-046',     // Spades (2026 Full Action-Thriller Movie — Indie Rights)
        'vid-allwalks-003',   // Charade — Cary Grant & Audrey Hepburn Spy Heist Thriller (Native MP4)
        'vid-ytshop-026',     // Asake – Red Bull Symphonic Full Live Concert
        'vid-native2020s-17', // SPRITE FRIGHT — Full 10:30 Uncut Director's Cut (Native MP4)
        'vid-ytshop-014',     // 2025 Porsche 911 GT3RS 4K Review
        'vid-allwalks-002',   // Royal Wedding — Fred Astaire Musical & Romance Feature (Native MP4)
        'vid-ytshop-028',     // Gordon Ramsay's Ultimate Gourmet Recipe
        'vid-movie-04',       // Wing It! (2023 Animated Comedy Short Film — Native MP4)
        'vid-2020s-02',       // THE COLLECTIVE (Action Thriller Full Movie — Quiver Distribution)
        'vid-ytshop-004',     // My Dream Desk Setup Tour 2026 | Gaming & Productivity
        'vid-allwalks-005',   // His Girl Friday — Fast-Paced Romantic Comedy Feature (Native MP4)
        'vid-ytshop-022',     // Monolink Live at Cercle Odyssey, Paris
        'vid-ytshop-041',     // Inside Jaylen Brown's Sleek Boston Penthouse | Architectural Digest
        'vid-native2020s-16', // PET PROJECTS (2023 Sci-Fi Space Adventure — Native MP4)
        ...interleavedHybridLineup,
        'vid-cinema-16',      // Artemis I Moon Rocket Night Launch (2022 NASA Close-Up)
        'vid-cinema-12',      // Coffee Run (2020 High-Speed Animated Film)
        'vid-movie-08',       // Sintel (Full 14:48 Uncut Dragon Fantasy Movie)
        'vid-cinema-38',      // Night of the Living Dead (1080p Full Thriller)
        'vid-cinema-22',      // Superman: The Mechanical Monsters (Full 10:15 Technicolor Action)
        'vid-cinema-61',      // Rudyard Kipling's Jungle Book (Technicolor Adventure Feature)
        'vid-movie-02',       // Agent 327: Operation Barbershop (Spy Action Movie)
        'vid-cinema-63',      // The Fast and the Furious (Sports-Car Racing Thriller)
        'vid-movie-01',       // Tears of Steel (Full 12:14 Uncut Cyberpunk VFX Movie)
        'vid-cinema-51',  // Kansas City Confidential (Armored-Truck Heist Noir)
        'vid-cinema-10',  // SPRING (Full 7:44 Fantasy Adventure Film)
        'vid-cinema-86',  // MONKAA (Blender Studio 3D Animated Short Film)
        'vid-cinema-23',  // Superman: The Arctic Giant (T-Rex Rampage in Metropolis)
        'vid-cinema-65',  // Martial Arts Action Feature: Master Showcase
        'vid-starter-06', // Big Buck Bunny (Full 9:57 Uncut Open Studio Comedy Feature)
        'vid-cinema-58',  // McLintock! (Widescreen Technicolor Action-Comedy)
        'vid-cinema-11',  // HERO (Full 3:57 Sword & Sorcery Animated Film)
        'vid-cinema-87',  // Apollo 11 Saturn V Historic Moon Rocket Launch
        'vid-cinema-17',  // Perseverance Rover Lands on Mars (NASA Mission Control)
        'vid-cinema-41',  // First Spaceship on Venus (Technicolor Sci-Fi Epic)
        'vid-movie-04',   // Wing It! (Animated Comedy Short Film)
        'vid-cinema-54',  // Sherlock Holmes: Dressed to Kill
        'vid-cinema-13',  // Caminandes 3: Llamigos (1080p Llama vs Penguin Comedy)
        'vid-cinema-76',  // Popeye Meets Ali Baba's Forty Thieves (Technicolor Special)
        'vid-cinema-24',  // Superman: Billion Dollar Limited (Runaway Gold Train Action)
        'vid-cinema-39',  // The Last Man on Earth (Sci-Fi Survival Classic)
        'vid-movie-03',   // Sprite Fright (Forest Animated Comedy-Thriller)
        'vid-cinema-70',  // Royal Wedding (Fred Astaire Ceiling-Dance Musical)
        'vid-cinema-18',  // James Webb Space Telescope Official Cosmic Showcase
        'vid-cinema-71',  // Buster Keaton's The General (Locomotive Stunt Action Comedy)
        'vid-movie-06',   // Cosmos Laundromat (Full 12:11 Uncut Award-Winning Cinema)
        'vid-cinema-81',  // Bugs Bunny: Falling Hare (Technicolor Cartoon)
        'vid-cinema-12',  // Coffee Run (Full 3:05 High-Speed Animated Short)
        'vid-cinema-34',  // Charade (Full 1h53m Technicolor Mystery-Thriller Feature)
        'vid-cinema-62',  // Hercules and the Captive Women (Technicolor Action)
        'vid-cinema-25',  // Superman: Electric Earthquake (Sci-Fi Action)
        'vid-cinema-88',  // NASA JPL: Ocean Worlds of Our Solar System
        'vid-cinema-15',  // Glass Half (1080p Museum Rivalry Comedy)
        'vid-cinema-19',  // Hunting Hidden Supermassive Black Holes (NASA NuSTAR)
        'vid-cinema-31',  // Popeye Meets Sindbad the Sailor (16:33 Technicolor Adventure)
        'vid-cinema-14',  // Caminandes 1: Llama Drama (1080p Slapstick Comedy)
        'vid-cinema-26',  // Superman: The Magnetic Telescope (Cosmic Disaster Action)
        'vid-cinema-20',  // Ingenuity Mars Helicopter Aerial Flights
        'vid-cinema-35',  // Gulliver's Travels (Full 1h12m Technicolor Animated Movie)
        'vid-movie-05',   // Caminandes 2: Gran Dillama (Animated Comedy)
        'vid-cinema-27',  // Superman: Terror on the Midway
        'vid-cinema-32',  // Buster Keaton: One Week (Full 22:17 Stunt Comedy)
        'vid-cinema-28',  // Superman: The Mummy Strikes
        'vid-cinema-21',  // Pillars of Creation Star Factory (NASA JWST)
        'vid-cinema-36',  // His Girl Friday (Full 1h31m Comedy Classic)
        'vid-cinema-29',  // Superman: Destruction Inc.
        'vid-cinema-33',  // Charlie Chaplin: The Adventurer Slapstick Scene
        'vid-cinema-37',  // House on Haunted Hill (Full 1h15m Mystery Feature)
        'vid-cinema-30',  // Superman: Showdown
        ...wave2CinemaIds,
        'vid-movie-07',   // Elephants Dream (Steampunk Sci-Fi Short)
        'vid-starter-12', // Sintel Cinema Trailer
        'vid-vl100-04',   // Midnight Neon Club DJ Drop (Music)
        'vid-vl100-05',   // Rooftop Afrobeats Dance (Music & Dance)
        'vid-vl100-06',   // Late-Night Studio Keys & Synth Jam (Music)
        'vid-vl100-10',   // Electric Hypercar Cinematic Showcase
        'vid-starter-01', // Afrobeats & Neon Studio Dance Challenge
        'vid-vl100-07',   // Flaming Wok Street Noodles ASMR
        'vid-starter-02', // Live Midnight DJ Drop & Crowd Bass
        'vid-vl100-02',   // Cinema Drone Flight
        'vid-starter-13', // Ankle-Breaker Basketball Crossover
        'vid-vl100-09',   // Coastal Golden Hour Sunrise
        'vid-starter-03', // Freestyle Street Dance Cypher
        'vid-895',        // Short AI Story Explainer
        'vid-vl100-01',   // Holographic AI Smart Desk Tour
        'vid-vl100-03',   // Studio Headphones Audio Showcase
        'vid-vl100-08',   // Artisan Espresso Pour
        'vid-starter-04', // Street Trivia Comedy Challenge
        'vid-starter-05', // Creator POV Comedy
        'vid-starter-14', // Stadium Workout Energy
        'vid-starter-15', // Game-Day Highlights
      ])
    );

    const flagshipSet = new Set(flagshipCommercialIds);
    const headlinerSet = new Set(headlinerEntertainmentIds);
    const byId = new Map(allItems.map((it) => [it.id, it]));
    const isEmbedUrl = (u?: string | null) =>
      Boolean(u && /(?:youtube\.com|youtu\.be|vimeo\.com)/i.test(String(u)));

    // 1. Entertainment queue: Split into Prime Tier (all verified official YouTube blockbusters, concerts, global movies & modern 1080p full-color cinema)
    //    and Classic Archive Vault (vintage 1930s-1960s public-domain archive.org & NASA podium clips) so every viewer's opening 300+ videos are unmissable!
    const isVintageOrPodiumClip = (it: any) => {
      const u = String(it?.videoUrl || '').toLowerCase();
      const id = String(it?.id || '');
      const cap = String(it?.caption || '').toLowerCase();
      return (
        (u.includes('archive.org/download/') &&
          !id.startsWith('vid-movie-') &&
          !id.startsWith('vid-cinema-13') &&
          !id.startsWith('vid-cinema-14')) ||
        u.includes('images-assets.nasa.gov') ||
        cap.includes('nasa minute')
      );
    };

    const primeYouTubeEntertainment: typeof allItems = [];
    const primeModernNativeEntertainment: typeof allItems = [];
    const classicVaultEntertainment: typeof allItems = [];
    const bazaarRaw: typeof allItems = [];

    for (const it of allItems) {
      if (flagshipSet.has(it.id)) continue;
      if (String(it.id || '').startsWith('vid-bzr-')) {
        bazaarRaw.push(it);
      } else if (isVintageOrPodiumClip(it)) {
        classicVaultEntertainment.push(it);
      } else if (isEmbedUrl(it.videoUrl)) {
        primeYouTubeEntertainment.push(it);
      } else {
        primeModernNativeEntertainment.push(it);
      }
    }

    // 2. Product commercial queue: 3 flagship commercials + 190 Bazaar commercials round-robin interleaved across all 11 categories
    const byCat = new Map<string, typeof allItems>();
    for (const item of bazaarRaw) {
      const catTag =
        (Array.isArray(item.hashtags) ? item.hashtags[item.hashtags.length - 1] : '') || 'bazaar';
      const bucket = byCat.get(catTag) || [];
      bucket.push(item);
      byCat.set(catTag, bucket);
    }
    const buckets = Array.from(byCat.values());
    const bazaarInterleaved: typeof allItems = [];
    let round = 0;
    let added = true;
    while (added) {
      added = false;
      for (const b of buckets) {
        if (round < b.length) {
          bazaarInterleaved.push(b[round]);
          added = true;
        }
      }
      round++;
    }
    const flagshipMotionCommercials: typeof allItems = [];
    for (const fid of flagshipCommercialIds) {
      const found = byId.get(fid);
      if (found) flagshipMotionCommercials.push(found);
    }

    // 3. Cryptographic 256-Bit Per-Session Video Permutation:
    //    - Lead with verified official YouTube movies, concerts, sports, luxury, tech & modern full-color cinema (uniquely permuted per session!)
    //      interleaved with shoppable Bazaar/VibeLoop commercials, keeping vintage archive clips in the lower vault!
    const primeYouTubeFirst = permuteItemsForSession(
      primeYouTubeEntertainment,
      viewerSession.viewerKey,
      'vl-prime-yt-v2'
    );
    const primeNativeSecond = permuteItemsForSession(
      primeModernNativeEntertainment,
      viewerSession.viewerKey,
      'vl-prime-native-v2'
    );
    // Weave 3 exhilarating YouTube blockbusters for every 1 modern HD native film in the prime pool
    const primeBlendedPool: typeof allItems = [];
    let ytPtr = 0;
    let natPtr = 0;
    while (ytPtr < primeYouTubeFirst.length || natPtr < primeNativeSecond.length) {
      for (let k = 0; k < 3 && ytPtr < primeYouTubeFirst.length; k++) {
        primeBlendedPool.push(primeYouTubeFirst[ytPtr++]);
      }
      if (natPtr < primeNativeSecond.length) {
        primeBlendedPool.push(primeNativeSecond[natPtr++]);
      }
    }
    const permutedPrime = composePersonalizedSessionFeed(
      primeBlendedPool,
      flagshipMotionCommercials,
      bazaarInterleaved,
      viewerSession.viewerKey
    );
    const permutedVault = declusterAdjacentCreators(
      permuteItemsForSession(classicVaultEntertainment, viewerSession.viewerKey, 'vl-classic-vault-v2')
    );
    allItems = declusterAdjacentCreators([...permutedPrime, ...permutedVault]);
  } else if (mode === 'following' && !q.trim() && allItems.length > 2) {
    allItems = declusterAdjacentCreators(
      permuteItemsForSession(allItems, viewerSession.viewerKey, 'vl-following-v1')
    );
  } else if (allItems.length > 2) {
    allItems = declusterAdjacentCreators(allItems);
  }

  // Merge zero-contention MongoDB Atlas `feed_comments` into every returned video item (fast timeout so feed never stalls)
  try {
    const videoIds = allItems.map((it) => it.id);
    if (videoIds.length > 0) {
      const mongoComments = await Promise.race([
        mongoListFeedCommentsForVideos(videoIds),
        new Promise<null>((resolve) => setTimeout(() => resolve(null), 950)),
      ]);
      if (Array.isArray(mongoComments) && mongoComments.length > 0) {
        const byVid = new Map<string, any[]>();
        for (const mc of mongoComments) {
          if (!mc || mc.status === 'removed') continue;
          const list = byVid.get(mc.videoId) || [];
          list.push(mc);
          byVid.set(mc.videoId, list);
        }
        allItems = allItems.map((it) => {
          const extras = byVid.get(it.id) || [];
          if (extras.length === 0) {
            return {
              ...it,
              commentsCount: it.comments.length,
              comments: it.comments.map((c: any) => ({
                ...c,
                likedByViewer: viewerLikeKey ? (c.likedBy || []).includes(viewerLikeKey) : false,
              })),
            };
          }
          const byId = new Map<string, any>();
          for (const c of it.comments) {
            byId.set(c.id, c);
          }
          for (const mc of extras) {
            const { _id, ...cleanMc } = mc;
            byId.set(mc.id, { ...(byId.get(mc.id) || {}), ...cleanMc });
          }
          const mergedComments = Array.from(byId.values())
            .filter((c) => c.status !== 'removed')
            .sort((a, b) => String(a.createdAt || '').localeCompare(String(b.createdAt || '')))
            .map((c) => ({
              ...c,
              likesCount: typeof c.likesCount === 'number' ? c.likesCount : (c.likedBy || []).length,
              likedByViewer: viewerLikeKey ? (c.likedBy || []).includes(viewerLikeKey) : false,
            }));
          return {
            ...it,
            comments: mergedComments,
            commentsCount: mergedComments.length,
          };
        });
      } else {
        allItems = allItems.map((it) => ({
          ...it,
          commentsCount: it.comments.length,
        }));
      }
    }
  } catch {}

  // Enrich every item with VLPIN (Spotlight Pin), VLX (Cut & Extend parent), and VLR (Resonance Score)
  const rawVideoById = new Map(db.videos.map((v) => [v.id, v as any]));
  allItems = allItems.map((it) => {
    const raw = rawVideoById.get(it.id) || {};
    const watchSec = Number(raw.vlrWatchSecondsTotal || 0);
    const comp = Number(it.completionRate || 0.65);
    const vlrScore = Number(
      (
        comp * 40 +
        Math.min(35, watchSec * 0.4) +
        (it.likesCount || 0) * 4 +
        (it.commentsCount || 0) * 6 +
        (it.sharesCount || 0) * 5
      ).toFixed(1)
    );
    return {
      ...it,
      vlpin: Boolean(raw.vlpin),
      vlxSourceVideoId: raw.vlxSourceVideoId || null,
      vlrWatchSecondsTotal: watchSec,
      vlrScore,
    };
  });

  // Watch-Time & Engagement Affinity Boost: surface high-retention videos matching viewer's watched topics while preserving diversity
  if (mode === 'for_you' && !q.trim() && !onlyVideoId && affinityTagsParam.length > 0 && allItems.length > 4) {
    const firstHero = allItems[0];
    const rest = allItems.slice(1).map((it, idx) => {
      const hay = `${it.caption || ''} ${(it.hashtags || []).join(' ')}`.toLowerCase();
      let matches = 0;
      for (const tag of affinityTagsParam) {
        if (hay.includes(tag)) matches++;
      }
      const retentionBonus = Number(it.completionRate || 0.7) >= 0.8 ? 1.2 : 0;
      const rankKey = idx - Math.min(5, matches * 2.1 + (matches > 0 ? retentionBonus : 0));
      return { it, rankKey };
    });
    rest.sort((a, b) => a.rankKey - b.rankKey);
    allItems = [firstHero, ...declusterAdjacentCreators(rest.map((r) => r.it))];
  }

  if (cursorParam !== null || limitParam !== null) {
    const cursor = Math.max(0, parseInt(cursorParam || '0', 10) || 0);
    const limit = Math.min(900, Math.max(1, parseInt(limitParam || '10', 10) || 10));
    const items = allItems.slice(cursor, cursor + limit);
    const nextCursor = cursor + limit < allItems.length ? cursor + limit : null;
    return applyUniqueSessionHeadersAndCookie(
      NextResponse.json({
        items,
        nextCursor,
        total: allItems.length,
        sessionId: viewerSession.sessionId,
      }),
      viewerSession
    );
  }
  return applyUniqueSessionHeadersAndCookie(
    NextResponse.json({
      items: allItems,
      nextCursor: null,
      total: allItems.length,
      sessionId: viewerSession.sessionId,
    }),
    viewerSession
  );
}

export async function POST(req: NextRequest) {
  const body = await req.json();
  const action = String(body.action || '');
  const db = await readDbAsync();

  // FEED-01: Watch-Time Telemetry — real, persisted counters (saves are compare-and-swap in Postgres,
  // so concurrent views/posts merge safely instead of overwriting each other)
  if (action === 'log_view') {
    const vid = db.videos.find((v) => v.id === body.videoId);
    if (vid) {
      vid.viewsCount += 1;
      const hasRatio = Number.isFinite(Number(body.completionRatio));
      const ratio = Math.min(1, Math.max(0, Number(body.completionRatio)));
      if (hasRatio) {
        vid.completionRate = Number(
          ((vid.completionRate * (vid.viewsCount - 1) + ratio) / vid.viewsCount).toFixed(3)
        );
      }
      const addWatchSec = Math.max(0, Math.min(600, Number(body.watchSeconds || 0)));
      if (addWatchSec > 0) {
        (vid as any).vlrWatchSecondsTotal =
          Number((vid as any).vlrWatchSecondsTotal || 0) + addWatchSec;
      }
      await writeDbAsync(db);
      metric('feed.watch_logged', 1, {
        outcome: hasRatio && ratio >= 0.7 ? 'high_retention' : 'standard',
      });
    }
    return NextResponse.json({ logged: true });
  }

  if (action === 'share_video') {
    const vid = db.videos.find((v) => v.id === body.videoId);
    if (vid) {
      vid.sharesCount += 1;
      await writeDbAsync(db);
    }
    return NextResponse.json({ shared: true, sharesCount: vid?.sharesCount || 0 });
  }

  if (action === 'attach_share_mp4') {
    const vid = db.videos.find((v) => v.id === body.videoId);
    const mp4Url = String(body.shareMp4Url || '');
    const coverUrl = body.coverUrl ? String(body.coverUrl) : '';
    const isValidLocalMp4 =
      ((mp4Url.startsWith('/api/v1/media/') || mp4Url.startsWith('/api/v1/videos/file/')) &&
        mp4Url.endsWith('.mp4')) ||
      /^https:\/\/[a-z0-9.-]+\.public\.blob\.vercel-storage\.com\/.+\.mp4(\?.*)?$/i.test(mp4Url);
    const isValidCover =
      !coverUrl ||
      coverUrl.startsWith('/api/v1/media/') ||
      /^https:\/\/[a-z0-9.-]+\.public\.blob\.vercel-storage\.com\/.+\.(jpg|jpeg|png|webp)(\?.*)?$/i.test(coverUrl);
    if (vid && isValidLocalMp4 && isValidCover) {
      vid.shareMp4Url = mp4Url;
      vid.shareWatermarkVersion = Number(body.shareWatermarkVersion || 5);
      vid.shareBorderStyle = normalizeShareBorderStyle(body.shareBorderStyle);
      if (coverUrl) {
        vid.coverUrl = coverUrl;
      }
      await writeDbAsync(db);
      return NextResponse.json({
        updated: true,
        shareMp4Url: mp4Url,
        coverUrl: vid.coverUrl || null,
        shareWatermarkVersion: vid.shareWatermarkVersion,
        shareBorderStyle: vid.shareBorderStyle,
      });
    }
    return NextResponse.json({ error: 'Invalid share MP4 URL' }, { status: 400 });
  }

  const token = req.cookies.get(SESSION_COOKIE_NAME)?.value;
  const session = verifySessionToken(token);
  const ensured = session ? ensureSessionAccount(db, session) : null;
  const actorProfile = session
    ? ensured?.profile || db.profiles.find((p) => p.userId === session.sub)
    : null;

  // VL TUBE IMPORTER: Bulk or single YouTube / Vimeo / Direct MP4 URL importer with auto oEmbed metadata & optional shoppable product link
  if (action === 'import_tube_videos') {
    const rawUrls: string[] = Array.isArray(body.urls)
      ? body.urls.map((u: any) => String(u || '').trim()).filter(Boolean).slice(0, 25)
      : typeof body.url === 'string' && body.url.trim()
      ? [body.url.trim()]
      : [];

    if (rawUrls.length === 0) {
      return NextResponse.json({ error: 'Provide at least one YouTube, Vimeo, or MP4 video URL.' }, { status: 400 });
    }

    const catTag = String(body.category || 'movies').toLowerCase().replace(/[^a-z0-9_]/g, '') || 'movies';
    const customTitle = String(body.customTitle || '').trim();
    const linkedProd =
      body.linkedProduct && typeof body.linkedProduct === 'object' && body.linkedProduct.title
        ? {
            id: String(body.linkedProduct.id || `prod-${Date.now().toString(36)}`),
            title: String(body.linkedProduct.title),
            priceUsd: Number(body.linkedProduct.priceUsd || 0),
            imageUrl: String(body.linkedProduct.imageUrl || ''),
            ctaText: String(body.linkedProduct.ctaText || 'Shop on VL Market'),
            brand: String(body.linkedProduct.brand || 'SPHERA-BAZAAR'),
            sku: String(body.linkedProduct.sku || ''),
          }
        : undefined;

    const extractYt = (u: string): string | null => {
      const m = u.match(
        /(?:youtube\.com\/(?:watch\?.*v=|embed\/|shorts\/|live\/)|youtu\.be\/)([A-Za-z0-9_-]{11})/i
      );
      return m ? m[1] : null;
    };
    const extractVimeo = (u: string): string | null => {
      const m = u.match(/vimeo\.com\/(?:video\/)?(\d{6,12})/i);
      return m ? m[1] : null;
    };

    const creatorId =
      ensured?.user?.id ||
      session?.sub ||
      db.users[0]?.id ||
      '00000000-0000-4000-8000-000000000002';
    const creatorUsername =
      actorProfile?.username || session?.username || db.profiles[0]?.username || 'studio_nora';

    const imported: any[] = [];
    const existingUrlSet = new Set(db.videos.map((v) => String(v.videoUrl || '').trim()));

    for (const rawUrl of rawUrls) {
      if (!/^https?:\/\//i.test(rawUrl)) continue;
      const ytId = extractYt(rawUrl);
      const vimeoId = !ytId ? extractVimeo(rawUrl) : null;
      const isDirectVideo = /\.(mp4|webm|mov|m4v)(\?.*)?$/i.test(rawUrl);

      if (!ytId && !vimeoId && !isDirectVideo) continue;

      const normalizedUrl = ytId
        ? `https://www.youtube.com/watch?v=${ytId}`
        : vimeoId
        ? `https://vimeo.com/${vimeoId}`
        : rawUrl;

      if (existingUrlSet.has(normalizedUrl)) {
        const existing = db.videos.find((v) => v.videoUrl === normalizedUrl);
        if (existing) imported.push({ ...existing, creatorUsername });
        continue;
      }

      let resolvedTitle = rawUrls.length === 1 && customTitle ? customTitle : '';
      let resolvedCover = ytId ? `https://i.ytimg.com/vi/${ytId}/hqdefault.jpg` : '';
      let authorChannel = '';

      if (ytId && !resolvedTitle) {
        try {
          const oe = await fetch(
            `https://www.youtube.com/oembed?url=${encodeURIComponent(normalizedUrl)}&format=json`,
            { signal: AbortSignal.timeout(5000) }
          );
          if (oe.ok) {
            const meta = await oe.json();
            resolvedTitle = String(meta?.title || '').trim();
            authorChannel = String(meta?.author_name || '').trim();
          }
        } catch {}
      } else if (vimeoId) {
        try {
          const oe = await fetch(
            `https://vimeo.com/api/oembed.json?url=${encodeURIComponent(normalizedUrl)}`,
            { signal: AbortSignal.timeout(5000) }
          );
          if (oe.ok) {
            const meta = await oe.json();
            if (!resolvedTitle) resolvedTitle = String(meta?.title || '').trim();
            resolvedCover = String(meta?.thumbnail_url || '').trim();
            authorChannel = String(meta?.author_name || '').trim();
          }
        } catch {}
      }

      if (!resolvedTitle) {
        resolvedTitle = customTitle || `Widescreen Broadcast (${ytId || vimeoId || 'HD'})`;
      }

      const id = `vid-tube-imp-${randomUUID().slice(0, 8)}`;
      const tagSuffix = `#vltube #${catTag} #widescreen`;
      const fullCaption = authorChannel
        ? `${resolvedTitle} · Channel: ${authorChannel} ${tagSuffix}`
        : `${resolvedTitle} ${tagSuffix}`;

      const newVid: any = {
        id,
        creatorId,
        caption: fullCaption,
        hashtags: ['vltube', catTag, 'widescreen'],
        visibility: 'public',
        status: 'published',
        videoUrl: normalizedUrl,
        coverUrl: resolvedCover || linkedProd?.imageUrl || '/media/new-arrival-sphera-bazaar-cover.jpg',
        duration: 240,
        hue1: 205,
        hue2: 348,
        viewsCount: 1,
        completionRate: 0.92,
        likesCount: 1,
        commentsCount: 0,
        bookmarksCount: 0,
        sharesCount: 0,
        soundTrackId: 'original',
        captions: [],
        linkedProduct: linkedProd,
        createdAt: new Date().toISOString(),
      };

      db.videos.unshift(newVid);
      existingUrlSet.add(normalizedUrl);
      imported.push({ ...newVid, creatorUsername });
    }

    if (imported.length === 0) {
      return NextResponse.json(
        { error: 'No valid YouTube, Vimeo, or .mp4/.webm URLs detected.' },
        { status: 400 }
      );
    }

    await writeDbAsync(db);
    return NextResponse.json({
      ok: true,
      importedCount: imported.length,
      imported,
    });
  }

  // SOC-02: Create Comment or Threaded Reply (Supports BOTH Signed-In Users & Guest Visitors, persisted in MongoDB Atlas + Neon)
  if (action === 'comment') {
    const text = String(body.body || '').trim();
    if (!text || text.length > 500) {
      return NextResponse.json({ error: 'Comment must be 1–500 characters.' }, { status: 400 });
    }
    const vid = db.videos.find((v) => v.id === body.videoId);
    if (!vid) return NextResponse.json({ error: 'Video not found' }, { status: 404 });

    const rawGuestName = String(body.guestName || '').trim().slice(0, 36);
    const cleanGuestHandle = rawGuestName
      ? rawGuestName.toLowerCase().replace(/[^a-z0-9_.]/g, '_').replace(/^_+|_+$/g, '').slice(0, 24) || 'guest'
      : 'guest_viewer';
    const guestClientId =
      String(body.guestClientId || '').trim().slice(0, 48) ||
      `guest_${randomUUID().slice(0, 10)}`;

    const effectiveAuthorId = session?.sub || guestClientId;
    const effectiveUsername =
      actorProfile?.username || session?.username || cleanGuestHandle;
    const effectiveDisplayName =
      actorProfile?.displayName ||
      session?.displayName ||
      rawGuestName ||
      'Guest Viewer';
    const effectiveAvatarColor =
      actorProfile?.avatarColor || session?.avatarColor || '#38BDF8';
    const effectiveAvatarUrl = actorProfile?.avatarUrl || null;
    const effectiveHandle = `@${effectiveUsername}`;

    const parentId = body.parentId ? String(body.parentId) : null;
    const parentComment = parentId ? db.comments.find((c) => c.id === parentId) : null;
    const slideBadge = body.slideBadge ? String(body.slideBadge).slice(0, 64) : null;
    const nowIso = new Date().toISOString();
    const commentId = randomUUID();

    const newCommentRecord = {
      id: commentId,
      videoId: vid.id,
      authorId: effectiveAuthorId,
      authorUsername: effectiveUsername,
      authorDisplayName: effectiveDisplayName,
      authorAvatarColor: effectiveAvatarColor,
      authorAvatarUrl: effectiveAvatarUrl,
      parentId,
      body: text,
      slideBadge,
      likesCount: 0,
      likedBy: [] as string[],
      status: 'visible' as const,
      createdAt: nowIso,
    };

    // 1. Atomic Zero-Contention Write to MongoDB Atlas `feed_comments`
    await mongoInsertFeedComment(newCommentRecord).catch(() => {});

    // 2. Mirror into Feed DB + Trigger Creator / Reply / @Mention Notifications
    db.comments.push(newCommentRecord);
    vid.commentsCount = db.comments.filter(
      (c) => c.videoId === vid.id && c.status !== 'removed'
    ).length;

    const primaryNotifiedId = parentComment ? parentComment.authorId : vid.creatorId;
    if (parentComment && parentComment.authorId !== effectiveAuthorId) {
      pushNotification(db, {
        recipientId: parentComment.authorId,
        actorId: session?.sub || null,
        type: 'reply',
        entityId: vid.id,
        message: `${effectiveHandle} replied to your comment: "${text.slice(0, 48)}"`,
      });
    } else if (vid.creatorId !== effectiveAuthorId) {
      pushNotification(db, {
        recipientId: vid.creatorId,
        actorId: session?.sub || null,
        type: 'comment',
        entityId: vid.id,
        message: `${effectiveHandle} commented on your video: "${text.slice(0, 48)}"`,
      });
    }

    const mentionedKeys = new Set<string>();
    const mentionRegex = /@([a-zA-Z0-9_.]{3,30})/g;
    let mMatch: RegExpExecArray | null;
    while ((mMatch = mentionRegex.exec(text)) !== null) {
      mentionedKeys.add(usernameKey(normalizeUsername(mMatch[1])));
    }
    for (const mKey of mentionedKeys) {
      const targetProf = db.profiles.find((p) => usernameKey(p.username) === mKey);
      if (
        targetProf &&
        targetProf.userId !== effectiveAuthorId &&
        targetProf.userId !== primaryNotifiedId
      ) {
        pushNotification(db, {
          recipientId: targetProf.userId,
          actorId: session?.sub || null,
          type: 'mention',
          entityId: vid.id,
          message: `${effectiveHandle} mentioned you in a comment: "${text.slice(0, 48)}"`,
        });
      }
    }

    await writeDbAsync(db).catch(() => {});
    return NextResponse.json({
      created: true,
      commentId,
      comment: {
        ...newCommentRecord,
        likedByViewer: false,
      },
    });
  }

  // Toggle Like on a Feed Comment (Supports Signed-In Users & Guest Visitors)
  if (action === 'like_comment') {
    const commentId = String(body.commentId || '').trim();
    const actorKey =
      session?.sub || String(body.guestClientId || '').trim().slice(0, 48);
    if (!commentId || !actorKey) {
      return NextResponse.json({ error: 'Missing commentId' }, { status: 400 });
    }
    const mongoLike = await mongoToggleLikeFeedComment(commentId, actorKey).catch(
      () => null
    );
    const localC = db.comments.find((x) => x.id === commentId);
    if (localC) {
      const arr = Array.isArray(localC.likedBy) ? localC.likedBy : [];
      const has = arr.includes(actorKey);
      localC.likedBy = has ? arr.filter((k) => k !== actorKey) : [...arr, actorKey];
      localC.likesCount = localC.likedBy.length;
      await writeDbAsync(db).catch(() => {});
      return NextResponse.json({
        liked: mongoLike ? mongoLike.liked : !has,
        likesCount: mongoLike ? mongoLike.likesCount : localC.likesCount,
      });
    }
    if (mongoLike) {
      return NextResponse.json(mongoLike);
    }
    return NextResponse.json({ error: 'Comment not found' }, { status: 404 });
  }

  // SOC-02: Delete Own Comment (or Video Creator Moderation)
  if (action === 'delete_comment') {
    const commentId = String(body.commentId || '').trim();
    const requesterKey =
      session?.sub || String(body.guestClientId || '').trim().slice(0, 48);
    if (!commentId || !requesterKey) {
      return NextResponse.json({ error: 'Not authorized' }, { status: 403 });
    }
    const deletedMongo = await mongoDeleteFeedComment(commentId, requesterKey).catch(
      () => false
    );
    const c = db.comments.find((x) => x.id === commentId);
    const vid = c ? db.videos.find((v) => v.id === c.videoId) : null;
    const canDeleteLocal =
      c && (c.authorId === requesterKey || (session?.sub && vid?.creatorId === session.sub));

    if (!canDeleteLocal && !deletedMongo) {
      return NextResponse.json({ error: 'Cannot delete this comment (SOC-02)' }, { status: 403 });
    }
    if (c) {
      c.status = 'removed';
      if (vid) {
        vid.commentsCount = Math.max(
          0,
          db.comments.filter((item) => item.videoId === vid.id && item.status !== 'removed').length
        );
      }
      await writeDbAsync(db).catch(() => {});
    }
    return NextResponse.json({ deleted: true });
  }

  // Server-verified auto-pruning of dead/unavailable YouTube embeds (safe for guests & signed-in viewers; never deletes healthy videos during client IP/extension blocks)
  if (action === 'prune_unavailable_video') {
    const videoId = String(body.videoId || '').trim();
    if (!videoId) {
      return NextResponse.json({ pruned: false, reason: 'missing_video_id' }, { status: 400 });
    }
    const vid = db.videos.find((v) => v.id === videoId);
    if (!vid) {
      return NextResponse.json({ pruned: false, reason: 'not_found' });
    }
    const ytMatch = String(vid.videoUrl || '').match(
      /(?:youtube(?:-nocookie)?\.com\/(?:watch\?v=|embed\/|shorts\/)|youtu\.be\/)([A-Za-z0-9_-]{11})/
    );
    if (!ytMatch?.[1]) {
      return NextResponse.json({ pruned: false, reason: 'not_youtube' });
    }
    const check = await verifyYouTubeEmbeddableAndDuration(ytMatch[1]);
    if (check.ok) {
      return NextResponse.json({ pruned: false, reason: 'healthy_on_server' });
    }
    db.videos = db.videos.filter((v) => v.id !== videoId);
    if (!Array.isArray(db.prunedUnavailableVideoIds)) {
      db.prunedUnavailableVideoIds = [];
    }
    if (!db.prunedUnavailableVideoIds.includes(videoId)) {
      db.prunedUnavailableVideoIds.push(videoId);
    }
    await writeDbAsync(db).catch(() => {});
    return NextResponse.json({ pruned: true, videoId });
  }

  if (!session) {
    return NextResponse.json(
      { error: 'Please sign in first to interact or publish.' },
      { status: 401 }
    );
  }

  const actorHandle = actorProfile ? `@${actorProfile.username}` : 'Someone';

  // SOC-01: Toggle Like + Notification (NOTIF-01)
  if (action === 'toggle_like') {
    const idx = db.likes.findIndex(
      (l) => l.userId === session.sub && l.videoId === body.videoId
    );
    const vid = db.videos.find((v) => v.id === body.videoId);
    if (!vid) return NextResponse.json({ error: 'Video not found' }, { status: 404 });

    if (idx >= 0) {
      db.likes.splice(idx, 1);
      vid.likesCount = Math.max(0, vid.likesCount - 1);
    } else {
      db.likes.push({ userId: session.sub, videoId: body.videoId });
      vid.likesCount += 1;
      pushNotification(db, {
        recipientId: vid.creatorId,
        actorId: session.sub,
        type: 'like',
        entityId: vid.id,
        message: `${actorHandle} liked your video "${vid.caption.slice(0, 42)}"`,
      });
    }
    await writeDbAsync(db);
    return NextResponse.json({ liked: idx < 0, likesCount: vid.likesCount });
  }

  // SOC-04: Toggle Bookmark
  if (action === 'toggle_bookmark') {
    const idx = db.bookmarks.findIndex(
      (b) => b.userId === session.sub && b.videoId === body.videoId
    );
    const vid = db.videos.find((v) => v.id === body.videoId);
    if (!vid) return NextResponse.json({ error: 'Video not found' }, { status: 404 });

    if (idx >= 0) {
      db.bookmarks.splice(idx, 1);
      vid.bookmarksCount = Math.max(0, vid.bookmarksCount - 1);
    } else {
      db.bookmarks.push({ userId: session.sub, videoId: body.videoId });
      vid.bookmarksCount += 1;
    }
    await writeDbAsync(db);
    return NextResponse.json({ bookmarked: idx < 0, bookmarksCount: vid.bookmarksCount });
  }

  // SOC-03: Toggle Follow + Notification (NOTIF-01)
  if (action === 'toggle_follow') {
    const targetId = String(body.creatorId || '');
    if (targetId === session.sub) {
      return NextResponse.json({ error: 'Cannot follow yourself (SOC-03)' }, { status: 400 });
    }
    const idx = db.follows.findIndex(
      (f) => f.followerId === session.sub && f.followedId === targetId
    );
    const meProf = db.profiles.find((p) => p.userId === session.sub);
    const targetProf = db.profiles.find((p) => p.userId === targetId);
    if (idx >= 0) {
      db.follows.splice(idx, 1);
      if (meProf) meProf.followingCount = Math.max(0, meProf.followingCount - 1);
      if (targetProf) targetProf.followersCount = Math.max(0, targetProf.followersCount - 1);
    } else {
      db.follows.push({ followerId: session.sub, followedId: targetId });
      if (meProf) meProf.followingCount += 1;
      if (targetProf) targetProf.followersCount += 1;
      pushNotification(db, {
        recipientId: targetId,
        actorId: session.sub,
        type: 'follow',
        entityId: session.sub,
        message: `${actorHandle} started following you`,
      });
    }
    await writeDbAsync(db);
    return NextResponse.json({ following: idx < 0 });
  }

  // VID-01..VID-04 + TV Broadcast Mode: Publish Video (60s Short | 30m Segment | Up to 4 Hours / 14,400s TV Broadcast & News Conference)
  if (action === 'publish_video') {
    const caption = String(body.caption || '').trim().slice(0, 500);
    const broadcastMode: 'short' | 'segment' | 'tv_broadcast' =
      body.broadcastMode === 'tv_broadcast'
        ? 'tv_broadcast'
        : body.broadcastMode === 'segment'
        ? 'segment'
        : 'short';
    const isLongForm =
      Boolean(body.duetOfVideoId) || broadcastMode === 'tv_broadcast' || broadcastMode === 'segment';
    const maxAllowedSec = isLongForm ? 14400 : 60; // Up to 4 Hours (14,400s) for TV News Conferences, Interviews & Duets
    const rawDuration = Number(body.duration || 15);
    if (rawDuration > maxAllowedSec + 0.5) {
      return NextResponse.json(
        { error: `Maximum duration for this format is ${maxAllowedSec} seconds.` },
        { status: 400 }
      );
    }
    const duration = Math.min(maxAllowedSec, Math.max(1, Number(rawDuration.toFixed(1))));
    const visibility = ['public', 'followers_only', 'private'].includes(body.visibility)
      ? body.visibility
      : 'public';
    const parsedTags = extractHashtags(caption);
    const tags = parsedTags.length > 0 ? parsedTags : ['creators'];
    const resolvedTrack = getSoundTrackById(String(body.soundTrackId || 'original'));
    const customCues = Array.isArray(body.captions)
      ? body.captions
          .filter((c: any) => c && String(c.text || '').trim())
          .map((c: any) => ({
            startSec: Math.max(0, Number(c.startSec || 0)),
            endSec: Math.min(duration, Math.max(0.5, Number(c.endSec || duration))),
            text: String(c.text).trim().slice(0, 140),
          }))
      : [];
    const rawSpokenTranscript = String(body.spokenTranscript || body.transcript || '').trim();
    const finalCaptions =
      customCues.length > 0
        ? customCues
        : rawSpokenTranscript
        ? generateTimedCaptions(rawSpokenTranscript, duration)
        : [];

    const duetOfVideoId = body.duetOfVideoId ? String(body.duetOfVideoId) : null;
    const parentVid = duetOfVideoId ? db.videos.find((v) => v.id === duetOfVideoId) : null;
    const duetLayout = parentVid
      ? body.duetLayout === 'pip_corner'
        ? ('pip_corner' as const)
        : ('split_50_50' as const)
      : null;
    const takeawayCard = normalizeTakeawayCard(body.takeawayCard);

    const rawShareMp4 = body.shareMp4Url ? String(body.shareMp4Url) : '';
    const validPreStampedMp4 =
      ((rawShareMp4.startsWith('/api/v1/media/') || rawShareMp4.startsWith('/api/v1/videos/file/')) &&
        rawShareMp4.endsWith('.mp4')) ||
      /^https:\/\/[a-z0-9.-]+\.public\.blob\.vercel-storage\.com\/.+\.mp4(\?.*)?$/i.test(rawShareMp4)
        ? rawShareMp4
        : undefined;

    const newVid = {
      id: 'vid-' + Math.floor(200 + Math.random() * 8000),
      creatorId: session.sub,
      caption: caption || 'New clip on VibeLoop #creators',
      hashtags: tags,
      visibility,
      status: 'published' as const,
      duration,
      videoUrl: body.videoUrl ? String(body.videoUrl) : null,
      mimeType: body.mimeType ? String(body.mimeType) : null,
      sizeBytes: body.sizeBytes ? Number(body.sizeBytes) : null,
      trimStart: Number(body.trimStart || 0),
      trimEnd: Number(body.trimEnd || duration),
      coverUrl:
        typeof body.coverUrl === 'string' &&
        (body.coverUrl.startsWith('/api/v1/media/') ||
          /^https:\/\/[a-z0-9.-]+\.public\.blob\.vercel-storage\.com\/.+$/i.test(body.coverUrl))
          ? body.coverUrl
          : null,
      coverTimeSec: Math.max(0, Number(body.coverTimeSec || 0)),
      filterPreset: normalizeFilterPreset(body.filterPreset),
      effectsConfig: normalizeVideoEffectsConfig(body.effectsConfig),
      textOverlay: normalizeVideoTextOverlay(body.textOverlay),
      voiceoverUrl:
        typeof body.voiceoverUrl === 'string' &&
        (body.voiceoverUrl.startsWith('/api/v1/media/') ||
          /^https:\/\/[a-z0-9.-]+\.public\.blob\.vercel-storage\.com\/.+$/i.test(body.voiceoverUrl))
          ? body.voiceoverUrl
          : null,
      voiceoverVolume: Math.min(1, Math.max(0, Number(body.voiceoverVolume ?? 1))),
      originalVolume: Math.min(1, Math.max(0, Number(body.originalVolume ?? 1))),
      soundTrackId: resolvedTrack.id,
      captions: finalCaptions,
      duetOfVideoId: parentVid ? parentVid.id : null,
      duetLayout,
      replyToComment:
        body.replyToComment &&
        typeof body.replyToComment.commentId === 'string' &&
        typeof body.replyToComment.authorUsername === 'string'
          ? {
              commentId: String(body.replyToComment.commentId).slice(0, 64),
              authorUsername: String(body.replyToComment.authorUsername).replace(/^@/, '').slice(0, 32),
              excerpt: String(body.replyToComment.excerpt || '').slice(0, 120),
            }
          : null,
      broadcastMode,
      duetsCount: 0,
      takeawayCard,
      ...(validPreStampedMp4
        ? {
            shareMp4Url: validPreStampedMp4,
            shareWatermarkVersion: Number(body.shareWatermarkVersion || 2),
          }
        : {}),
      hue1: Number(body.hue1 || 150),
      hue2: (Number(body.hue1 || 150) + 75) % 360,
      viewsCount: 0,
      completionRate: 0,
      likesCount: 0,
      commentsCount: 0,
      bookmarksCount: 0,
      sharesCount: 0,
      publishedAt: new Date().toISOString(),
    };
    db.videos.unshift(newVid);

    if (parentVid) {
      parentVid.duetsCount = (parentVid.duetsCount || 0) + 1;
      pushNotification(db, {
        recipientId: parentVid.creatorId,
        actorId: session.sub,
        type: 'duet',
        entityId: newVid.id,
        message: `🎭 ${actorHandle} recorded a Duet reaction with your video!`,
      });
    }
    if (newVid.replyToComment) {
      const repliedAuthor = db.profiles.find(
        (p) => usernameKey(p.username) === usernameKey(newVid.replyToComment!.authorUsername)
      );
      if (repliedAuthor && repliedAuthor.userId !== session.sub) {
        pushNotification(db, {
          recipientId: repliedAuthor.userId,
          actorId: session.sub,
          type: 'reply',
          entityId: newVid.id,
          message: `📹 ${actorHandle} replied to your comment with a video!`,
        });
      }
    }

    // Carry over Live Presentation Comments into the published Feed Broadcast's Comments panel!
    if (Array.isArray(body.liveComments) && body.liveComments.length > 0) {
      const liveSlice = body.liveComments.slice(-100);
      for (const lc of liveSlice) {
        const cBody = String(lc?.body || '').trim().slice(0, 500);
        if (!cBody) continue;
        const rawAuthor = String(lc?.authorName || 'Live Viewer').trim().slice(0, 36);
        const handleClean =
          String(lc?.authorHandle || rawAuthor)
            .toLowerCase()
            .replace(/^@/, '')
            .replace(/[^a-z0-9_.]/g, '_')
            .slice(0, 24) || 'live_viewer';
        const slideBadge =
          typeof lc?.slideIndex === 'number'
            ? `📊 Slide ${lc.slideIndex + 1}${lc.slideTitle ? `: ${String(lc.slideTitle).slice(0, 36)}` : ''}`
            : '🔴 Live Broadcast';
        const carried = {
          id: String(lc?.id || randomUUID()),
          videoId: newVid.id,
          authorId: String(lc?.authorId || `live_${handleClean}`),
          authorUsername: handleClean,
          authorDisplayName: rawAuthor,
          authorAvatarColor: String(lc?.avatarColor || '#38BDF8'),
          authorAvatarUrl: null,
          parentId: lc?.parentId ? String(lc.parentId) : null,
          body: cBody,
          slideBadge,
          likesCount: 0,
          likedBy: [] as string[],
          status: 'visible' as const,
          createdAt: lc?.createdAt ? String(lc.createdAt) : new Date().toISOString(),
        };
        db.comments.push(carried);
        await mongoInsertFeedComment(carried).catch(() => {});
      }
      newVid.commentsCount = db.comments.filter(
        (c) => c.videoId === newVid.id && c.status !== 'removed'
      ).length;
    }

    await writeDbAsync(db);
    if (typeof body.draftId === 'string' && body.draftId.trim()) {
      await deleteUserDraft(db, session.sub, body.draftId.trim()).catch(() => {});
    }
    return NextResponse.json({ video: newVid });
  }

  // Phase 2: Edit CC Captions & Audio Track on an Existing Clip
  if (action === 'update_video_enhancements') {
    const vid = db.videos.find((v) => v.id === body.videoId);
    if (!vid || vid.creatorId !== session.sub) {
      return NextResponse.json({ error: 'Only the video creator can edit captions or audio.' }, { status: 403 });
    }
    if (body.soundTrackId !== undefined) {
      vid.soundTrackId = getSoundTrackById(String(body.soundTrackId)).id;
    }
    if (Array.isArray(body.captions)) {
      vid.captions = body.captions
        .filter((c: any) => c && String(c.text || '').trim())
        .map((c: any) => ({
          startSec: Math.max(0, Number(c.startSec || 0)),
          endSec: Math.max(0.5, Number(c.endSec || vid.duration || 15)),
          text: String(c.text).trim().slice(0, 140),
        }));
    } else if (typeof body.transcriptText === 'string') {
      vid.captions = generateTimedCaptions(body.transcriptText, vid.duration || 15);
    }
    if (body.takeawayCard !== undefined) {
      vid.takeawayCard = normalizeTakeawayCard(body.takeawayCard);
    }
    if (body.effectsConfig !== undefined) {
      vid.effectsConfig = normalizeVideoEffectsConfig(body.effectsConfig);
    }
    if (body.filterPreset !== undefined) {
      vid.filterPreset = normalizeFilterPreset(body.filterPreset);
    }
    if (body.textOverlay !== undefined) {
      vid.textOverlay = normalizeVideoTextOverlay(body.textOverlay);
    }
    // Invalidate any cached pre-baked share MP4 so updated captions/audio bake cleanly on next share
    vid.shareMp4Url = null;
    vid.shareWatermarkVersion = 0;
    await writeDbAsync(db);
    return NextResponse.json({ updated: true, video: vid });
  }

  // Live Stage Video FX Studio: Save or Apply Video Effects Config, Filter Preset, Stickers & Text Overlay onto any video
  if (action === 'update_video_effects') {
    const vid = db.videos.find((v) => v.id === body.videoId);
    if (!vid) {
      return NextResponse.json({ error: 'Video not found' }, { status: 404 });
    }
    if (body.effectsConfig !== undefined) {
      vid.effectsConfig = normalizeVideoEffectsConfig(body.effectsConfig);
    }
    if (body.filterPreset !== undefined) {
      vid.filterPreset = normalizeFilterPreset(body.filterPreset);
    }
    if (body.textOverlay !== undefined) {
      vid.textOverlay = normalizeVideoTextOverlay(body.textOverlay);
    }
    vid.shareMp4Url = null;
    vid.shareWatermarkVersion = 0;
    await writeDbAsync(db);
    return NextResponse.json({
      updated: true,
      videoId: vid.id,
      effectsConfig: vid.effectsConfig,
      filterPreset: vid.filterPreset,
      textOverlay: vid.textOverlay,
    });
  }

  // Phase 2: Creator Tipping & Monetization (MON-01)
  if (action === 'send_tip') {
    const vid = db.videos.find((v) => v.id === body.videoId);
    if (!vid) {
      return NextResponse.json({ error: 'Video not found' }, { status: 404 });
    }
    if (vid.creatorId === session.sub) {
      return NextResponse.json({ error: 'You cannot send a tip to your own video.' }, { status: 400 });
    }

    const tier = TIP_TIERS.find((t) => t.id === body.tierId) || TIP_TIERS[0];
    const senderProf = db.profiles.find((p) => p.userId === session.sub);
    if (!senderProf) {
      return NextResponse.json({ error: 'Sender profile not found' }, { status: 404 });
    }

    const currentCoins = typeof senderProf.coinBalance === 'number' ? senderProf.coinBalance : 1500;
    if (currentCoins < tier.coins) {
      return NextResponse.json(
        { error: `Insufficient coin balance (${currentCoins} coins). Top up free demo coins in Creator Studio!` },
        { status: 400 }
      );
    }

    senderProf.coinBalance = currentCoins - tier.coins;
    if (!Array.isArray(db.tips)) db.tips = [];
    const note = String(body.note || '').trim().slice(0, 140);

    db.tips.unshift({
      id: randomUUID(),
      senderId: session.sub,
      recipientId: vid.creatorId,
      videoId: vid.id,
      tierId: tier.id,
      coins: tier.coins,
      note,
      createdAt: new Date().toISOString(),
    });

    pushNotification(db, {
      recipientId: vid.creatorId,
      actorId: session.sub,
      type: 'tip',
      entityId: vid.id,
      message: `${tier.icon} ${actorHandle} sent a ${tier.coins}-Coin ${tier.label} tip${note ? `: "${note}"` : '!'}`,
    });

    await writeDbAsync(db);
    return NextResponse.json({
      tipped: true,
      coinsSpent: tier.coins,
      remainingBalance: senderProf.coinBalance,
    });
  }

  // VLPIN: VibeLoop Spotlight Pin (pin up to 3 top videos to creator profile)
  if (action === 'toggle_vlpin') {
    const vid = db.videos.find((v) => v.id === body.videoId);
    if (!vid || vid.creatorId !== session.sub) {
      return NextResponse.json({ error: 'Not authorized to VLPIN this video' }, { status: 403 });
    }
    const currentlyPinned = Boolean((vid as any).vlpin);
    if (!currentlyPinned) {
      const pinnedCount = db.videos.filter(
        (v) => v.creatorId === session.sub && v.status === 'published' && Boolean((v as any).vlpin)
      ).length;
      if (pinnedCount >= 3) {
        return NextResponse.json(
          { error: 'You can pin up to 3 VLPIN Spotlight videos on your profile.' },
          { status: 400 }
        );
      }
    }
    (vid as any).vlpin = !currentlyPinned;
    await writeDbAsync(db);
    return NextResponse.json({ vlpin: Boolean((vid as any).vlpin) });
  }

  // VLDM: VibeLoop Direct Loop (1-tap send video into a VibeLoop creator's Inbox)
  if (action === 'send_vldm') {
    const vid = db.videos.find((v) => v.id === body.videoId);
    const targetUsername = String(body.recipientUsername || '').trim().replace(/^@/, '');
    const targetProf = db.profiles.find(
      (p) => p.username.toLowerCase() === targetUsername.toLowerCase()
    );
    if (!vid || !targetProf) {
      return NextResponse.json({ error: 'Recipient or video not found' }, { status: 404 });
    }
    const senderProf = db.profiles.find((p) => p.userId === session.sub);
    const actorUsername = senderProf?.username || 'vibeloop_user';
    const note = String(body.note || '').trim().slice(0, 120);
    vid.sharesCount = (vid.sharesCount || 0) + 1;
    pushNotification(db, {
      recipientId: targetProf.userId,
      actorId: session.sub,
      type: 'comment',
      entityId: vid.id,
      message: `⚡ VLDM Direct Loop from @${actorUsername}: shared "${(vid.caption || 'Video').slice(0, 48)}" with you${note ? ` — "${note}"` : ''}`,
    });
    await writeDbAsync(db);
    return NextResponse.json({ sent: true, recipientUsername: targetProf.username });
  }

  // VID-04: Creator Publish / Unpublish / Delete Own Video
  if (action === 'toggle_publish_video') {
    const vid = db.videos.find((v) => v.id === body.videoId);
    if (!vid || vid.creatorId !== session.sub) {
      return NextResponse.json({ error: 'Not authorized (VID-04)' }, { status: 403 });
    }
    vid.status = vid.status === 'published' ? 'unpublished' : 'published';
    await writeDbAsync(db);
    return NextResponse.json({ status: vid.status });
  }

  if (action === 'delete_video') {
    const vid = db.videos.find((v) => v.id === body.videoId);
    if (!vid || vid.creatorId !== session.sub) {
      return NextResponse.json({ error: 'Not authorized (VID-04)' }, { status: 403 });
    }
    vid.status = 'removed';
    await writeDbAsync(db);
    return NextResponse.json({ deleted: true });
  }

  // FEED-02: Not Interested / Hide Creator / Mute Creator
  if (action === 'not_interested') {
    const videoId = String(body.videoId || '');
    const meProf = db.profiles.find((p) => p.userId === session.sub);
    if (meProf && videoId) {
      if (!Array.isArray(meProf.notInterestedVideoIds)) meProf.notInterestedVideoIds = [];
      if (!meProf.notInterestedVideoIds.includes(videoId)) {
        meProf.notInterestedVideoIds.push(videoId);
        await writeDbAsync(db);
      }
    }
    return NextResponse.json({ hidden: true, videoId });
  }

  if (action === 'hide_creator') {
    const creatorId = String(body.creatorId || '');
    const meProf = db.profiles.find((p) => p.userId === session.sub);
    if (meProf && creatorId && creatorId !== session.sub) {
      if (!Array.isArray(meProf.hiddenCreatorIds)) meProf.hiddenCreatorIds = [];
      if (!meProf.hiddenCreatorIds.includes(creatorId)) {
        meProf.hiddenCreatorIds.push(creatorId);
        await writeDbAsync(db);
      }
    }
    return NextResponse.json({ hidden: true, creatorId });
  }

  if (action === 'mute_creator') {
    const creatorId = String(body.creatorId || '');
    const meProf = db.profiles.find((p) => p.userId === session.sub);
    let muted = false;
    if (meProf && creatorId && creatorId !== session.sub) {
      if (!Array.isArray(meProf.mutedCreatorIds)) meProf.mutedCreatorIds = [];
      const idx = meProf.mutedCreatorIds.indexOf(creatorId);
      if (idx >= 0) {
        meProf.mutedCreatorIds.splice(idx, 1);
        muted = false;
      } else {
        meProf.mutedCreatorIds.push(creatorId);
        muted = true;
      }
      await writeDbAsync(db);
    }
    return NextResponse.json({ muted, creatorId });
  }

  // SAFE-02: Block Creator Directly
  if (action === 'block_user') {
    const targetUserId = String(body.targetUserId || '');
    if (!targetUserId || targetUserId === session.sub) {
      return NextResponse.json({ error: 'Invalid block target' }, { status: 400 });
    }
    const exists = db.blocks.some(
      (b) => b.blockerId === session.sub && b.blockedId === targetUserId
    );
    if (!exists) {
      db.blocks.push({ blockerId: session.sub, blockedId: targetUserId });
      db.follows = db.follows.filter(
        (f) =>
          !(f.followerId === session.sub && f.followedId === targetUserId) &&
          !(f.followerId === targetUserId && f.followedId === session.sub)
      );
      await writeDbAsync(db);
    }
    return NextResponse.json({ blocked: true });
  }

  // SAFE-01 & SAFE-02: Report Content + Optional Block
  if (action === 'report') {
    const reason = String(body.reason || 'Inappropriate content').trim();
    db.reports.unshift({
      id: 'rep-' + Math.floor(910 + Math.random() * 890),
      reporterId: session.sub,
      targetType: body.targetType || 'video',
      targetId: String(body.targetId || ''),
      reason,
      status: 'open',
      createdAt: new Date().toISOString(),
    });

    if (body.alsoBlockCreatorId && body.alsoBlockCreatorId !== session.sub) {
      const exists = db.blocks.some(
        (b) => b.blockerId === session.sub && b.blockedId === body.alsoBlockCreatorId
      );
      if (!exists) {
        db.blocks.push({ blockerId: session.sub, blockedId: body.alsoBlockCreatorId });
      }
    }
    await writeDbAsync(db);
    return NextResponse.json({ reported: true });
  }

  return NextResponse.json({ error: 'Unknown action' }, { status: 400 });
}
