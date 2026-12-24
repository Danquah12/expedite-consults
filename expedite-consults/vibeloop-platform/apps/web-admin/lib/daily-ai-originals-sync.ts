// VibeLoop Daily AI Originals Network (8 Automated Signature Series)
// Seeds & maintains 8 recurring native HD series across all 8 Creator Studio categories,
// and executes idempotently via Vercel Schedules (`handleSchedule`) with strict daily credit protection.

import { metric } from '@vercel/functions';
import { put } from '@vercel/blob';
import { readDbAsync, writeDbAsync } from './server-db';

export type OriginalsChannelCategory =
  | 'cinematic_lifestyle'
  | 'ai_animation'
  | 'motivational'
  | 'sports_action'
  | 'business_ads'
  | 'scifi_fantasy'
  | 'educational'
  | 'ai_presenters';

export interface DailyOriginalsChannelSpec {
  id: string;
  title: string;
  handle: string;
  creatorUsername: string;
  category: OriginalsChannelCategory;
  cadenceLabel: string;
  tagline: string;
  seedEpisode: {
    id: string;
    title: string;
    caption: string;
    hashtags: string[];
    videoUrl: string;
    coverUrl: string;
    duration: number;
    sampleRemixPrompt: string;
  };
  dailyEpisodePromptTemplate: string;
}

export const DAILY_AI_ORIGINALS_CHANNELS: DailyOriginalsChannelSpec[] = [
  {
    id: 'ch-tech-briefing',
    title: '🎙️ 60s Global Tech & AI Briefing',
    handle: '@vl_tech_briefing',
    creatorUsername: 'alex_builds',
    category: 'ai_presenters',
    cadenceLabel: 'Daily · 07:30 UTC',
    tagline: 'Charismatic studio anchor delivering daily AI, cloud & creator breakthroughs',
    seedEpisode: {
      id: 'vid-ai-orig-ch01-ep01',
      title: '60s Global Tech & AI Briefing — Episode 1: The Multi-Engine Creator Era',
      caption:
        '🎙️ 60s Global Tech & AI Briefing (Ep. 1): How multi-engine AI studios empower solo creators to direct cinema from a browser #vibelooporiginals #aipresenters #techbriefing #newarrival #vltube',
      hashtags: ['vibelooporiginals', 'aipresenters', 'techbriefing', 'newarrival', 'vltube'],
      videoUrl:
        'https://eqgjsfuutytnzhec.public.blob.vercel-storage.com/ai-videos/vl-ai-my1os94n-1q0f.mp4',
      coverUrl:
        'https://images.unsplash.com/photo-1478737270239-2f02b77fc618?w=800&q=85',
      duration: 10,
      sampleRemixPrompt:
        'Charismatic on-camera digital tech presenter in a twilight skyline glass studio delivering a crisp 30-second daily AI and creator economy briefing with confident gestures and studio lighting.',
    },
    dailyEpisodePromptTemplate:
      'Charismatic on-camera presenter in a sleek glass broadcast studio overlooking a twilight city skyline delivering an inspiring daily technology and creator innovation briefing directly to camera, crisp studio lighting and clear speech.',
  },
  {
    id: 'ch-world-chronicles',
    title: '🚀 Sci-Fi & World Heritage Chronicles',
    handle: '@vl_world_chronicles',
    creatorUsername: 'studio_nora',
    category: 'scifi_fantasy',
    cadenceLabel: 'Daily · Anthology',
    tagline: 'Futuristic worlds, orbital missions & sweeping historical recreations',
    seedEpisode: {
      id: 'vid-ai-orig-ch02-ep01',
      title: 'Orbital Horizon — Episode 1: Europa Signal Awakening',
      caption:
        '🚀 Sci-Fi & World Heritage Chronicles (Ep. 1): Deep-space explorers witness the Europa ice shelf illuminate from below #vibelooporiginals #scifi #cinema #newarrival #vltube',
      hashtags: ['vibelooporiginals', 'scifi', 'cinema', 'newarrival', 'vltube'],
      videoUrl: 'https://archive.org/download/charge-blender-open-movie/charge_1080p.mp4',
      coverUrl:
        'https://images.unsplash.com/photo-1451187580459-43490279c0fa?w=800&q=85',
      duration: 225,
      sampleRemixPrompt:
        'IMAX 60-second sci-fi short movie aboard an orbital glass observation deck above ringed moon Europa as a landing shuttle ignites blue thrusters into glowing clouds with deep orchestral brass.',
    },
    dailyEpisodePromptTemplate:
      'IMAX sci-fi cinema scene aboard a sunlit orbital observation deck above a ringed ocean moon as a sleek explorer craft descends toward bioluminescent clouds, sweeping camera glide and orchestral synth score.',
  },
  {
    id: 'ch-3d-storytime',
    title: '🎨 Sphera 3D Family Animation',
    handle: '@vl_3d_animation',
    creatorUsername: 'maya_motion',
    category: 'ai_animation',
    cadenceLabel: 'Daily · Animated',
    tagline: 'Feature-craft 3D animated characters, adventures & family stories',
    seedEpisode: {
      id: 'vid-ai-orig-ch03-ep01',
      title: 'Sphera 3D Storytime — Episode 1: Wing It! Sky Workshop',
      caption:
        '🎨 Sphera 3D Family Animation (Ep. 1): High-craft 3D animated comedy & invention adventure for all ages #vibelooporiginals #animation #3dcartoon #newarrival #vltube',
      hashtags: ['vibelooporiginals', 'animation', '3dcartoon', 'newarrival', 'vltube'],
      videoUrl: 'https://archive.org/download/wing-it-blender-open-movie/wing_it_1080p.mp4',
      coverUrl:
        'https://images.unsplash.com/photo-1618005182384-a83a8bd57fbe?w=800&q=85',
      duration: 210,
      sampleRemixPrompt:
        'Feature-film 3D Pixar-style animated scene of a joyful young inventor and a glowing clockwork owl launching a miniature brass airship across a sunlit sky-library with playful orchestral music.',
    },
    dailyEpisodePromptTemplate:
      'Feature-quality 3D animated adventure scene of an expressive young inventor and a friendly clockwork companion discovering a glowing floating observatory at golden hour, playful orchestral score.',
  },
  {
    id: 'ch-sunrise-motivation',
    title: '🌅 Sunrise Mindset, Faith & Leadership',
    handle: '@vl_sunrise_wisdom',
    creatorUsername: 'alex_builds',
    category: 'motivational',
    cadenceLabel: 'Daily · Morning',
    tagline: 'Entrepreneurship resilience, leadership lessons & peaceful faith reflections',
    seedEpisode: {
      id: 'vid-ai-orig-ch04-ep01',
      title: 'Sunrise Mindset — Episode 1: Built in the Quiet Hours',
      caption:
        '🌅 Sunrise Mindset, Faith & Leadership (Ep. 1): Every breakthrough begins before the city wakes up #vibelooporiginals #motivation #leadership #faith #newarrival',
      hashtags: ['vibelooporiginals', 'motivation', 'leadership', 'faith', 'newarrival'],
      videoUrl:
        'https://eqgjsfuutytnzhec.public.blob.vercel-storage.com/vibeloop-kling-wave6/kling_w6_04_psychology_audiobooks.mp4',
      coverUrl:
        'https://images.unsplash.com/photo-1506880018603-83d5b814b5a6?w=800&q=85',
      duration: 8,
      sampleRemixPrompt:
        'Create a 60-second motivational film about overcoming adversity: a determined young founder walking across a misty city bridge at sunrise, refining their craft, and stepping into warm morning sunlight with inspiring narration and emotional piano.',
    },
    dailyEpisodePromptTemplate:
      'Cinematic golden-hour sunrise sequence following a focused founder walking across a quiet city overlook as morning sunbeams break through clouds, warm uplifting piano and strings.',
  },
  {
    id: 'ch-arena-pulse',
    title: '🏆 Arena Sports, Dance & Fitness Cinema',
    handle: '@vl_arena_pulse',
    creatorUsername: 'maya_motion',
    category: 'sports_action',
    cadenceLabel: 'Daily · Action',
    tagline: 'Stadium tunnel walks, Afrobeats choreography & high-contrast athletic edits',
    seedEpisode: {
      id: 'vid-ai-orig-ch05-ep01',
      title: 'Arena Pulse — Episode 1: Golden-Hour Rhythm & Motion',
      caption:
        '🏆 Arena Sports & Dance Cinema (Ep. 1): High-energy rhythm, athletic precision & sunset rooftop movement #vibelooporiginals #sports #afrobeats #fitness #newarrival',
      hashtags: ['vibelooporiginals', 'sports', 'afrobeats', 'fitness', 'newarrival'],
      videoUrl:
        'https://eqgjsfuutytnzhec.public.blob.vercel-storage.com/ai-videos/vl-ai-mxvasgt2-3i8h.mp4',
      coverUrl:
        'https://images.unsplash.com/photo-1511671782779-c97d3d27a1d4?w=800&q=85',
      duration: 10,
      sampleRemixPrompt:
        'High-energy football and athletic training edit emerging from a floodlit stadium tunnel onto rain-kissed turf at dusk, slow-motion sprint and top-corner finish with thunderous stadium drums.',
    },
    dailyEpisodePromptTemplate:
      'Dynamic floodlit stadium athletic training sequence with rain mist rising off green turf, smooth tracking camera following an explosive sprint and triumphant celebration, punchy percussion.',
  },
  {
    id: 'ch-culinary-secrets',
    title: '🍳 Global Culinary & How-To Secrets',
    handle: '@vl_chef_table',
    creatorUsername: 'kenji_cook',
    category: 'educational',
    cadenceLabel: 'Daily · Tutorial',
    tagline: 'Step-by-step West African, Ethiopian & global chef techniques + tech how-tos',
    seedEpisode: {
      id: 'vid-ai-orig-ch06-ep01',
      title: 'Global Culinary Secrets — Episode 1: Smokey Party Jollof Mastery',
      caption:
        '🍳 Global Culinary & How-To Secrets (Ep. 1): Inside the caramelized spice base behind authentic Smokey Party Jollof #vibelooporiginals #culinary #bazaareat #howto #newarrival',
      hashtags: ['vibelooporiginals', 'culinary', 'bazaareat', 'howto', 'newarrival'],
      videoUrl:
        'https://eqgjsfuutytnzhec.public.blob.vercel-storage.com/vibeloop-kling-wave6/kling_w6_03_hunger_tamer_jollof.mp4',
      coverUrl:
        'https://eqgjsfuutytnzhec.public.blob.vercel-storage.com/vibeloop-kling-wave6/kling_w6_03_hunger_tamer_jollof.jpg',
      duration: 8,
      sampleRemixPrompt:
        'Crisp step-by-step gourmet cooking tutorial in a sunlit chef kitchen preparing smoky West African Jollof rice with caramelized tomato-pepper reduction, aromatic steam, and golden plantains.',
    },
    dailyEpisodePromptTemplate:
      'Close-up sunlit chef kitchen tutorial showcasing vibrant aromatic spices simmering in cast iron, steam rising in warm backlight, and artful plating on handcrafted ceramic.',
  },
  {
    id: 'ch-luxury-horizons',
    title: '✨ Luxury Lifestyle, Fashion & Architecture',
    handle: '@vl_luxury_horizons',
    creatorUsername: 'studio_nora',
    category: 'cinematic_lifestyle',
    cadenceLabel: 'Daily · Editorial',
    tagline: 'Mediterranean villas, skyline fashion walks & architectural twilight tours',
    seedEpisode: {
      id: 'vid-ai-orig-ch07-ep01',
      title: 'Luxury Horizons — Episode 1: Autumn Editorial Outerwear Collection',
      caption:
        '✨ Luxury Lifestyle & Fashion (Ep. 1): Golden-hour editorial tailoring & architectural warmth #vibelooporiginals #lifestyle #fashion #architecture #newarrival',
      hashtags: ['vibelooporiginals', 'lifestyle', 'fashion', 'architecture', 'newarrival'],
      videoUrl:
        'https://eqgjsfuutytnzhec.public.blob.vercel-storage.com/vibeloop-kling-wave6/kling_w6_01_plaid_shacket.mp4',
      coverUrl:
        'https://eqgjsfuutytnzhec.public.blob.vercel-storage.com/vibeloop-kling-wave6/kling_w6_01_plaid_shacket.jpg',
      duration: 5,
      sampleRemixPrompt:
        'Sweeping 60-second luxury lifestyle and travel film gliding across a cliffside infinity terrace overlooking turquoise Mediterranean water at sunset, flowing linen fashion and warm ambient guitar.',
    },
    dailyEpisodePromptTemplate:
      'Editorial golden-hour lifestyle cinematography gliding across a modern glass-and-stone coastal terrace above calm turquoise water at sunset, warm breeze and ambient acoustic score.',
  },
  {
    id: 'ch-bazaar-spotlight',
    title: '🛍️ Daily Bazaar Brand & Founder Spotlight',
    handle: '@vl_bazaar_spotlight',
    creatorUsername: 'maya_motion',
    category: 'business_ads',
    cadenceLabel: 'Daily · Shoppable',
    tagline: 'Studio-grade product commercials & founder stories from Sphera Bazaar',
    seedEpisode: {
      id: 'vid-ai-orig-ch08-ep01',
      title: 'Bazaar Brand Spotlight — Episode 1: Heritage Knitwear Studio',
      caption:
        '🛍️ Daily Bazaar Brand Spotlight (Ep. 1): Tactile studio craftsmanship from Bazaar Dept — tap Shop or Remix your own brand commercial! #vibelooporiginals #shoppable #spherabazaar #newarrival',
      hashtags: ['vibelooporiginals', 'shoppable', 'spherabazaar', 'newarrival'],
      videoUrl:
        'https://eqgjsfuutytnzhec.public.blob.vercel-storage.com/ai-videos/vl-ai-my1oseu9-m07s.mp4',
      coverUrl: '/brand/dept/dept-sweater-model.jpg',
      duration: 10,
      sampleRemixPrompt:
        'Create a high-converting 30-second studio commercial showcasing a signature artisan product on natural travertine stone with macro texture reveals, warm sunlit rim lighting, and poised hero finale.',
    },
    dailyEpisodePromptTemplate:
      'Award-winning studio product commercial on warm travertine stone with golden rim lighting, smooth macro camera orbit revealing fine craftsmanship, and clean hero product hold.',
  },
];

function findCreatorIdByUsername(db: any, username: string): string {
  const clean = username.toLowerCase();
  const prof = (db.profiles || []).find(
    (p: any) => String(p.username || '').toLowerCase() === clean
  );
  return prof?.userId || db.users?.[0]?.id || '00000000-0000-4000-8000-000000000001';
}

/**
 * Ensures all 8 Daily AI Originals Channels have their flagship episodes present in `db.videos`
 * with zero external API calls or credit usage.
 */
export function ensureSeededDailyOriginalsInDb(db: any): number {
  if (!Array.isArray(db.videos)) db.videos = [];
  const existingIds = new Set(db.videos.map((v: any) => String(v.id || '')));
  let seededCount = 0;

  for (const ch of DAILY_AI_ORIGINALS_CHANNELS) {
    if (existingIds.has(ch.seedEpisode.id)) continue;
    const creatorId = findCreatorIdByUsername(db, ch.creatorUsername);
    db.videos.unshift({
      id: ch.seedEpisode.id,
      creatorId,
      caption: ch.seedEpisode.caption,
      hashtags: ch.seedEpisode.hashtags,
      visibility: 'public',
      status: 'published',
      videoUrl: ch.seedEpisode.videoUrl,
      coverUrl: ch.seedEpisode.coverUrl,
      duration: ch.seedEpisode.duration,
      hue1: 215,
      hue2: 162,
      viewsCount: 140 + seededCount * 25,
      completionRate: 0.94,
      likesCount: 32 + seededCount * 5,
      commentsCount: 0,
      bookmarksCount: 11,
      sharesCount: 6,
      soundTrackId: 'original',
      captions: [],
      originalsChannelId: ch.id,
      createdAt: new Date().toISOString(),
    });
    existingIds.add(ch.seedEpisode.id);
    seededCount++;
  }
  return seededCount;
}

export function buildDailyOriginalsChannelsSnapshot(db: any) {
  const videos: any[] = Array.isArray(db.videos) ? db.videos : [];
  return DAILY_AI_ORIGINALS_CHANNELS.map((ch) => {
    const channelEps = videos
      .filter(
        (v) =>
          v.originalsChannelId === ch.id ||
          String(v.id || '') === ch.seedEpisode.id ||
          String(v.id || '').startsWith(`vid-ai-orig-${ch.id}-`)
      )
      .sort((a, b) => String(b.createdAt || '').localeCompare(String(a.createdAt || '')));
    const latest = channelEps[0];
    return {
      id: ch.id,
      title: ch.title,
      handle: ch.handle,
      creatorUsername: ch.creatorUsername,
      category: ch.category,
      cadenceLabel: ch.cadenceLabel,
      tagline: ch.tagline,
      episodesCount: Math.max(1, channelEps.length),
      latestEpisode: latest
        ? {
            id: latest.id,
            title:
              String(latest.caption || ch.seedEpisode.title)
                .replace(/#[a-zA-Z0-9_]+/g, '')
                .trim()
                .slice(0, 110) || ch.seedEpisode.title,
            videoUrl: latest.videoUrl,
            coverUrl: latest.coverUrl || ch.seedEpisode.coverUrl,
            duration: Number(latest.duration || ch.seedEpisode.duration),
            publishedAt: latest.createdAt || new Date().toISOString(),
            sampleRemixPrompt: ch.seedEpisode.sampleRemixPrompt,
          }
        : {
            id: ch.seedEpisode.id,
            title: ch.seedEpisode.title,
            videoUrl: ch.seedEpisode.videoUrl,
            coverUrl: ch.seedEpisode.coverUrl,
            duration: ch.seedEpisode.duration,
            publishedAt: new Date().toISOString(),
            sampleRemixPrompt: ch.seedEpisode.sampleRemixPrompt,
          },
    };
  });
}

/**
 * Scheduled daily sync handler (`07:30 UTC` via Vercel Schedules).
 * - Always guarantees all 8 channels are seeded & active.
 * - Strictly idempotent by `executionId` and `UTC date` (`max 1 live 10s AI episode/day` ONLY when `GEMINI_API_KEY` + `BLOB_READ_WRITE_TOKEN` are configured and `DAILY_AI_ORIGINALS_LIVE_GEN === 'true'` or `forceLiveEpisode === true`), protecting the user's AI credit reserve!
 */
export async function runDailyAiOriginalsSync(opts?: {
  executionId?: string;
  forceLiveEpisode?: boolean;
}) {
  const startedAt = performance.now();
  const db: any = await readDbAsync();
  const todayUtc = new Date().toISOString().slice(0, 10);

  if (!db.dailyAiOriginalsState) {
    db.dailyAiOriginalsState = {
      lastExecutionId: null,
      lastRunDateUtc: null,
      lastChannelIndex: -1,
      totalGeneratedEpisodes: 0,
    };
  }

  const state = db.dailyAiOriginalsState;
  if (opts?.executionId && state.lastExecutionId === opts.executionId) {
    metric('daily_ai_originals.sync_completed', 1, { outcome: 'duplicate_execution_skipped' });
    return {
      ok: true,
      skippedDuplicateExecution: true,
      channels: buildDailyOriginalsChannelsSnapshot(db),
    };
  }

  const seededCount = ensureSeededDailyOriginalsInDb(db);
  let generatedNewEpisodeId: string | null = null;

  const liveGenAllowed =
    Boolean(opts?.forceLiveEpisode) || process.env.DAILY_AI_ORIGINALS_LIVE_GEN === 'true';
  const alreadyGeneratedToday = state.lastGeneratedDateUtc === todayUtc && !opts?.forceLiveEpisode;

  if (
    liveGenAllowed &&
    !alreadyGeneratedToday &&
    process.env.GEMINI_API_KEY &&
    process.env.BLOB_READ_WRITE_TOKEN
  ) {
    const nextIdx = (Number(state.lastChannelIndex ?? -1) + 1) % DAILY_AI_ORIGINALS_CHANNELS.length;
    const ch = DAILY_AI_ORIGINALS_CHANNELS[nextIdx];
    try {
      const apiKey = process.env.GEMINI_API_KEY;
      const createResp = await fetch(
        'https://generativelanguage.googleapis.com/v1beta/interactions',
        {
          method: 'POST',
          signal: AbortSignal.timeout(25000),
          headers: {
            'Content-Type': 'application/json',
            'x-goog-api-key': apiKey,
            'Api-Revision': '2026-05-20',
          },
          body: JSON.stringify({
            model: 'gemini-omni-1.2-flash',
            background: true,
            input: [
              {
                type: 'text',
                text: `${ch.dailyEpisodePromptTemplate} Edition date: ${todayUtc}. Smooth cinematic motion, natural lighting, complete resolved ending.`,
              },
            ],
            response_format: {
              type: 'video',
              delivery: 'uri',
              aspect_ratio: '16:9',
              resolution: '720p',
              duration: '10s',
            },
          }),
        }
      );
      const created = await createResp.json().catch(() => ({}));
      if (createResp.ok && created?.id) {
        for (let poll = 0; poll < 11; poll++) {
          await new Promise((r) => setTimeout(r, 4000));
          const pollResp = await fetch(
            `https://generativelanguage.googleapis.com/v1beta/interactions/${encodeURIComponent(created.id)}`,
            {
              headers: { 'x-goog-api-key': apiKey, 'Api-Revision': '2026-05-20' },
              signal: AbortSignal.timeout(12000),
            }
          );
          const pd = await pollResp.json().catch(() => ({}));
          if (pd?.status === 'completed' && Array.isArray(pd?.outputs)) {
            const vidOut = pd.outputs.find((o: any) => o?.type === 'video' && (o?.data || o?.uri));
            let buf: Buffer | null = null;
            if (vidOut?.data) {
              buf = Buffer.from(vidOut.data, 'base64');
            } else if (vidOut?.uri) {
              const dl = await fetch(vidOut.uri, {
                headers: { 'x-goog-api-key': apiKey },
                signal: AbortSignal.timeout(20000),
              });
              if (dl.ok) buf = Buffer.from(await dl.arrayBuffer());
            }
            if (buf && buf.length > 1000) {
              const blob = await put(
                `ai-originals/${ch.id}-${todayUtc}-${Date.now().toString(36)}.mp4`,
                buf,
                { access: 'public', contentType: 'video/mp4' }
              );
              const epId = `vid-ai-orig-${ch.id}-${todayUtc.replace(/-/g, '')}`;
              db.videos.unshift({
                id: epId,
                creatorId: findCreatorIdByUsername(db, ch.creatorUsername),
                caption: `${ch.title} (${todayUtc} Daily Drop): ${ch.tagline} #vibelooporiginals #newarrival #vltube`,
                hashtags: ['vibelooporiginals', 'newarrival', 'vltube'],
                visibility: 'public',
                status: 'published',
                videoUrl: blob.url,
                coverUrl: ch.seedEpisode.coverUrl,
                duration: 10,
                hue1: 220,
                hue2: 165,
                viewsCount: 1,
                completionRate: 0.95,
                likesCount: 1,
                commentsCount: 0,
                bookmarksCount: 0,
                sharesCount: 0,
                soundTrackId: 'original',
                captions: [],
                originalsChannelId: ch.id,
                createdAt: new Date().toISOString(),
              });
              generatedNewEpisodeId = epId;
              state.lastChannelIndex = nextIdx;
              state.lastGeneratedDateUtc = todayUtc;
              state.totalGeneratedEpisodes = Number(state.totalGeneratedEpisodes || 0) + 1;
            }
            break;
          }
          if (pd?.status === 'failed' || pd?.status === 'cancelled') break;
        }
      }
    } catch {}
  }

  state.lastExecutionId = opts?.executionId || `manual-${Date.now()}`;
  state.lastRunDateUtc = todayUtc;
  state.lastRunAt = new Date().toISOString();

  if (seededCount > 0 || generatedNewEpisodeId || opts?.executionId) {
    await writeDbAsync(db);
  }

  metric('daily_ai_originals.sync_completed', 1, {
    outcome: generatedNewEpisodeId ? 'generated_episode' : 'seeded_ready',
  });
  metric('daily_ai_originals.duration_ms', performance.now() - startedAt);

  return {
    ok: true,
    seededCount,
    generatedNewEpisodeId,
    scheduleCadence: '30 7 * * * (Daily 07:30 UTC)',
    state,
    channels: buildDailyOriginalsChannelsSnapshot(db),
  };
}
