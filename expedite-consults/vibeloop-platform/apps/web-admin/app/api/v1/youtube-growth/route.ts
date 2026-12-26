import { NextRequest, NextResponse } from 'next/server';
import {
  buildFeedForViewer,
  randomUUID,
  readDbAsync,
  SESSION_COOKIE_NAME,
  verifySessionToken,
  writeDbAsync,
} from '@/lib/server-db';

export const dynamic = 'force-dynamic';
export const maxDuration = 60;

const GEMINI_API_BASE = 'https://generativelanguage.googleapis.com/v1beta';

function extractYouTubeVideoId(input: string): string | null {
  const s = String(input || '').trim();
  if (/^[A-Za-z0-9_-]{11}$/.test(s)) return s;
  const m = s.match(
    /(?:youtube(?:-nocookie)?\.com\/(?:watch\?.*v=|embed\/|shorts\/|live\/)|youtu\.be\/)([A-Za-z0-9_-]{11})/i
  );
  return m ? m[1] : null;
}

function decodeXmlEntities(str: string): string {
  return str
    .replace(/&amp;/g, '&')
    .replace(/&lt;/g, '<')
    .replace(/&gt;/g, '>')
    .replace(/&quot;/g, '"')
    .replace(/&#39;/g, "'")
    .replace(/&apos;/g, "'");
}

async function fetchYouTubeOEmbed(ytId: string): Promise<{
  ok: boolean;
  title: string;
  authorName: string;
  authorUrl: string;
  thumbnailUrl: string;
}> {
  try {
    const url = `https://www.youtube.com/oembed?url=${encodeURIComponent(`https://www.youtube.com/watch?v=${ytId}`)}&format=json`;
    const res = await fetch(url, {
      headers: { 'User-Agent': 'VibeLoop/2.0' },
      signal: AbortSignal.timeout(7000),
      cache: 'no-store',
    });
    if (!res.ok) {
      return { ok: false, title: '', authorName: '', authorUrl: '', thumbnailUrl: '' };
    }
    const data = await res.json();
    return {
      ok: true,
      title: String(data?.title || 'YouTube Video').trim(),
      authorName: String(data?.author_name || 'YouTube Creator').trim(),
      authorUrl: String(data?.author_url || '').trim(),
      thumbnailUrl: String(data?.thumbnail_url || `https://i.ytimg.com/vi/${ytId}/hqdefault.jpg`),
    };
  } catch {
    return { ok: false, title: '', authorName: '', authorUrl: '', thumbnailUrl: '' };
  }
}

async function resolveYouTubeChannelId(rawInput: string): Promise<{
  channelId: string | null;
  channelTitleHint?: string;
}> {
  const clean = String(rawInput || '').trim();
  if (!clean) return { channelId: null };

  // Direct UC... Channel ID
  const directUc = clean.match(/\b(UC[A-Za-z0-9_-]{22})\b/);
  if (directUc) {
    return { channelId: directUc[1] };
  }

  // If user pasted a video URL from their channel, resolve author_url via oEmbed first!
  const maybeVideoId = extractYouTubeVideoId(clean);
  let pageUrl = '';
  if (maybeVideoId) {
    const oe = await fetchYouTubeOEmbed(maybeVideoId);
    if (oe.ok && oe.authorUrl) {
      const ucInAuthor = oe.authorUrl.match(/\b(UC[A-Za-z0-9_-]{22})\b/);
      if (ucInAuthor) return { channelId: ucInAuthor[1], channelTitleHint: oe.authorName };
      pageUrl = oe.authorUrl;
    } else {
      pageUrl = `https://www.youtube.com/watch?v=${maybeVideoId}`;
    }
  } else if (/^https?:\/\//i.test(clean)) {
    pageUrl = clean;
  } else if (clean.startsWith('@')) {
    pageUrl = `https://www.youtube.com/${clean}`;
  } else {
    pageUrl = `https://www.youtube.com/@${clean.replace(/^\/+/, '')}`;
  }

  // Fetch public YouTube channel/video page HTML to extract official externalId/channelId
  try {
    const res = await fetch(pageUrl, {
      headers: {
        'User-Agent':
          'Mozilla/5.0 (Windows NT 10.0; Win64; x64) AppleWebKit/537.36 (KHTML, like Gecko) Chrome/126.0.0.0 Safari/537.36',
        'Accept-Language': 'en-US,en;q=0.9',
      },
      redirect: 'follow',
      signal: AbortSignal.timeout(9000),
      cache: 'no-store',
    });
    if (!res.ok) return { channelId: null };
    const html = await res.text();
    const patterns = [
      /"externalId"\s*:\s*"(UC[A-Za-z0-9_-]{22})"/,
      /"browseId"\s*:\s*"(UC[A-Za-z0-9_-]{22})"/,
      /itemprop="identifier"\s+content="(UC[A-Za-z0-9_-]{22})"/,
      /youtube\.com\/channel\/(UC[A-Za-z0-9_-]{22})/,
      /"channelId"\s*:\s*"(UC[A-Za-z0-9_-]{22})"/,
    ];
    for (const rx of patterns) {
      const m = html.match(rx);
      if (m?.[1]) {
        const titleMatch = html.match(/<meta property="og:title" content="([^"]+)"/i);
        return {
          channelId: m[1],
          channelTitleHint: titleMatch?.[1] ? decodeXmlEntities(titleMatch[1]) : undefined,
        };
      }
    }
  } catch {}

  return { channelId: null };
}

async function fetchChannelAtomVideos(channelId: string, maxItems = 12): Promise<{
  channelName: string;
  entries: Array<{ ytId: string; title: string; published: string; thumbnail: string }>;
}> {
  const rssUrl = `https://www.youtube.com/feeds/videos.xml?channel_id=${encodeURIComponent(channelId)}`;
  const res = await fetch(rssUrl, {
    headers: { 'User-Agent': 'VibeLoop/2.0' },
    signal: AbortSignal.timeout(9000),
    cache: 'no-store',
  });
  if (!res.ok) {
    throw new Error(`YouTube RSS feed returned HTTP ${res.status}`);
  }
  const xml = await res.text();
  const chanMatch = xml.match(/<title>([^<]+)<\/title>/i);
  const channelName = chanMatch?.[1] ? decodeXmlEntities(chanMatch[1]).trim() : 'Linked YouTube Creator';

  const entries: Array<{ ytId: string; title: string; published: string; thumbnail: string }> = [];
  const entryMatches = xml.matchAll(/<entry>([\s\S]*?)<\/entry>/gi);
  for (const m of entryMatches) {
    const block = m[1] || '';
    const idM = block.match(/<yt:videoId>([A-Za-z0-9_-]{11})<\/yt:videoId>/i);
    const titleM = block.match(/<title>([\s\S]*?)<\/title>/i);
    const pubM = block.match(/<published>([^<]+)<\/published>/i);
    const thumbM = block.match(/<media:thumbnail[^>]+url="([^"]+)"/i);
    if (!idM?.[1]) continue;
    entries.push({
      ytId: idM[1],
      title: decodeXmlEntities(String(titleM?.[1] || 'YouTube Video')).trim(),
      published: String(pubM?.[1] || new Date().toISOString()).trim(),
      thumbnail: thumbM?.[1] || `https://i.ytimg.com/vi/${idM[1]}/hqdefault.jpg`,
    });
    if (entries.length >= maxItems) break;
  }

  return { channelName, entries };
}

async function callGeminiJson(prompt: string): Promise<any | null> {
  const apiKey = String(process.env.GEMINI_API_KEY || process.env.GOOGLE_API_KEY || '').trim();
  if (!apiKey) return null;
  try {
    const res = await fetch(
      `${GEMINI_API_BASE}/models/gemini-2.5-flash:generateContent?key=${encodeURIComponent(apiKey)}`,
      {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        signal: AbortSignal.timeout(9000),
        body: JSON.stringify({
          contents: [{ role: 'user', parts: [{ text: prompt }] }],
          generationConfig: {
            temperature: 0.55,
            responseMimeType: 'application/json',
          },
        }),
      }
    );
    if (!res.ok) return null;
    const data = await res.json();
    const rawText = data?.candidates?.[0]?.content?.parts?.[0]?.text || '';
    if (!rawText) return null;
    return JSON.parse(rawText);
  } catch {
    return null;
  }
}

function buildFallbackCompanion(params: {
  title: string;
  creator: string;
  hashtags: string[];
  durationSec: number;
  linkedProductTitle?: string;
}) {
  const dur = Math.max(90, Math.round(params.durationSec || 600));
  const cleanTitle = params.title.replace(/#[a-zA-Z0-9_]+/g, '').trim() || 'Featured VibeLoop Broadcast';
  const tags = params.hashtags.filter(Boolean).slice(0, 4);
  const c1 = Math.round(dur * 0.14);
  const c2 = Math.round(dur * 0.36);
  const c3 = Math.round(dur * 0.62);
  const c4 = Math.round(dur * 0.84);

  return {
    provider: 'vibeloop_smart_engine',
    summary: `"${cleanTitle}" by @${params.creator} brings high-engagement storytelling to VL Tube. Use the jumpable chapters below to navigate key moments, trade timestamped notes with global viewers, or launch your own AI reaction video in one tap.`,
    takeaways: [
      `Opening hook introduces the core premise and visual tone of "${cleanTitle.slice(0, 64)}".`,
      `Mid-video progression builds momentum around ${tags.length ? tags.map((t) => `#${t.replace(/^#/, '')}`).join(', ') : 'the main story arc'}.`,
      `Ideal watch-together pick — invite friends into a synced Watch Party or vote in community polls.`,
      params.linkedProductTitle
        ? `Pairs naturally with featured Bazaar item: ${params.linkedProductTitle}.`
        : `Pin matching Bazaar, Bazaar Eat, or Music & Books picks right alongside this stream to earn VibeLoop Coins.`,
    ],
    chapters: [
      { timeSec: 0, label: 'Opening Hook & Introduction', insight: 'Scene setting and main theme introduction' },
      { timeSec: c1, label: 'Core Setup & Context', insight: 'Key characters, setup, or primary topic breakdown' },
      { timeSec: c2, label: 'Midpoint Momentum Shift', insight: 'Major turning point, demo, or highlight sequence' },
      { timeSec: c3, label: 'Peak Climax / Deep Dive', insight: 'Highest-energy segment and viewer discussion hotspot' },
      { timeSec: c4, label: 'Finale & Key Closing Takeaway', insight: 'Wrap-up moments and next-watch recommendation' },
    ],
    discussionPrompt: `What was your favorite moment in "${cleanTitle.slice(0, 58)}" — drop a timestamped note below!`,
    reactionScript: {
      hook: `Wait until you see what happens in "${cleanTitle.slice(0, 52)}" — here's my honest 20-second take!`,
      script: `Scene 1 (0–5s): Bold close-up hook reacting to "${cleanTitle.slice(0, 60)}" with energetic studio lighting.\nScene 2 (5–15s): Highlight the standout moment and ask VibeLoop viewers whether they agree.\nScene 3 (15–25s): Quick call-to-action inviting followers to drop their timestamp vote and explore VL Market.`,
      hashtags: ['#VibeLoopReaction', '#VLTube', '#AIStudio', ...tags.slice(0, 2).map((t) => `#${t.replace(/^#/, '')}`)],
      studioPrompt: `Create an energetic 20-second creator reaction & commentary short responding to "${cleanTitle}" (from @${params.creator}): crisp studio lighting, expressive pacing, dynamic B-roll cutaways, subtitles, and an engaging finale asking viewers to comment.`,
    },
  };
}

export async function POST(req: NextRequest) {
  const body = await req.json().catch(() => ({}));
  const action = String(body.action || '').trim();

  // ── WIN #1: Paste ANY YouTube URL → Verified Instant Watch Party Payload ──
  if (action === 'resolve_watch_party_url') {
    const rawUrl = String(body.url || '').trim();
    const ytId = extractYouTubeVideoId(rawUrl);
    if (!ytId) {
      return NextResponse.json(
        { ok: false, error: 'Please paste a valid YouTube link (youtube.com/watch?v=..., youtu.be/..., shorts, or live).' },
        { status: 400 }
      );
    }

    const oe = await fetchYouTubeOEmbed(ytId);
    if (!oe.ok) {
      return NextResponse.json(
        { ok: false, error: 'This YouTube video has embedding disabled or is unavailable. Try another public YouTube link.' },
        { status: 422 }
      );
    }

    const cleanHandle =
      oe.authorName
        .toLowerCase()
        .replace(/[^a-z0-9]+/g, '_')
        .replace(/^_+|_+$/g, '')
        .slice(0, 24) || 'yt_creator';

    return NextResponse.json({
      ok: true,
      ytId,
      video: {
        id: `yt-party-${ytId}`,
        videoUrl: `https://www.youtube.com/watch?v=${ytId}`,
        coverUrl: oe.thumbnailUrl || `https://i.ytimg.com/vi/${ytId}/hqdefault.jpg`,
        caption: oe.title,
        authorName: oe.authorName,
        creatorUsername: cleanHandle,
        duration: 1800,
      },
    });
  }

  // ── WIN #2: Link Your YouTube Channel (Auto-Sync Creator Videos + Bazaar Affiliate Tag) ──
  if (action === 'sync_creator_channel') {
    const channelInput = String(body.channelInput || '').trim();
    if (!channelInput) {
      return NextResponse.json(
        { ok: false, error: 'Enter your YouTube @handle, channel URL, UC channel ID, or any video URL from your channel.' },
        { status: 400 }
      );
    }

    const category = String(body.category || 'movies').toLowerCase().replace(/[^a-z0-9_]/g, '') || 'movies';
    const maxVideos = Math.max(1, Math.min(15, Number(body.maxVideos || 10)));
    const linkedProd =
      body.linkedProduct && typeof body.linkedProduct === 'object' && body.linkedProduct.title
        ? {
            id: String(body.linkedProduct.id || `aff-${Date.now().toString(36)}`),
            title: String(body.linkedProduct.title),
            priceUsd: Number(body.linkedProduct.priceUsd || 0),
            imageUrl: String(body.linkedProduct.imageUrl || ''),
            ctaText: String(body.linkedProduct.ctaText || 'Shop Creator Pick →'),
            brand: String(body.linkedProduct.brand || 'SPHERA-BAZAAR'),
            sku: String(body.linkedProduct.sku || ''),
            affiliateCommissionPct: 10,
          }
        : undefined;

    const resolved = await resolveYouTubeChannelId(channelInput);
    if (!resolved.channelId) {
      return NextResponse.json(
        {
          ok: false,
          error:
            'Could not resolve that YouTube channel. Try pasting the full channel URL (youtube.com/@handle or youtube.com/channel/UC...) or any public video URL from the channel.',
        },
        { status: 422 }
      );
    }

    let rssData: { channelName: string; entries: Array<{ ytId: string; title: string; published: string; thumbnail: string }> };
    try {
      rssData = await fetchChannelAtomVideos(resolved.channelId, maxVideos);
    } catch (err: any) {
      return NextResponse.json(
        { ok: false, error: err?.message || 'Unable to read public YouTube channel feed right now.' },
        { status: 502 }
      );
    }

    if (rssData.entries.length === 0) {
      return NextResponse.json(
        { ok: false, error: 'No recent public videos were found on that YouTube channel.' },
        { status: 404 }
      );
    }

    // Verify embeddability via official YouTube oEmbed in parallel (100% ToS-compliant)
    const verifiedEntries = (
      await Promise.all(
        rssData.entries.map(async (entry) => {
          const oe = await fetchYouTubeOEmbed(entry.ytId);
          if (!oe.ok) return null;
          return {
            ...entry,
            title: oe.title || entry.title,
            authorName: oe.authorName || rssData.channelName,
            thumbnail: oe.thumbnailUrl || entry.thumbnail,
          };
        })
      )
    ).filter(Boolean) as Array<{
      ytId: string;
      title: string;
      published: string;
      thumbnail: string;
      authorName: string;
    }>;

    if (verifiedEntries.length === 0) {
      return NextResponse.json(
        { ok: false, error: 'None of the latest videos on this channel allow external embedding.' },
        { status: 422 }
      );
    }

    const token = req.cookies.get(SESSION_COOKIE_NAME)?.value;
    const session = verifySessionToken(token);
    const db = await readDbAsync();

    const channelSlug =
      (rssData.channelName || resolved.channelTitleHint || 'yt_creator')
        .toLowerCase()
        .replace(/[^a-z0-9]+/g, '_')
        .replace(/^_+|_+$/g, '')
        .slice(0, 26) || 'yt_creator';

    const existingYtIds = new Set<string>();
    for (const v of db.videos) {
      const eid = extractYouTubeVideoId(String(v?.videoUrl || ''));
      if (eid) existingYtIds.add(eid);
    }

    const importedVideos: any[] = [];
    let skippedCount = 0;

    for (const item of verifiedEntries) {
      if (existingYtIds.has(item.ytId)) {
        skippedCount += 1;
        // Return existing video so the creator can still see & play their full channel
        const existing = db.videos.find((v) => extractYouTubeVideoId(String(v?.videoUrl || '')) === item.ytId);
        if (existing) {
          if (linkedProd && !existing.linkedProduct) {
            existing.linkedProduct = linkedProd as any;
          }
          importedVideos.push(existing);
        }
        continue;
      }

      const videoRec: any = {
        id: `vid-ytchan-${item.ytId}-${randomUUID().slice(0, 4)}`,
        creatorId: session?.sub || `yt-chan-${resolved.channelId.slice(0, 12)}`,
        creatorUsername: channelSlug,
        authorName: item.authorName || rssData.channelName,
        caption: `${item.title} (${item.authorName || rssData.channelName}) #vltube #creatorchannel #${category}`,
        hashtags: ['vltube', 'creatorchannel', 'youtube_synced', category],
        videoUrl: `https://www.youtube.com/watch?v=${item.ytId}`,
        coverUrl: item.thumbnail,
        duration: 720,
        status: 'published',
        broadcastMode: 'tv_broadcast',
        viewsCount: 120,
        likesCount: 14,
        commentsCount: 0,
        sharesCount: 0,
        publishedAt: item.published || new Date().toISOString(),
        createdAt: new Date().toISOString(),
        youtubeChannelId: resolved.channelId,
        youtubeChannelName: item.authorName || rssData.channelName,
        ...(linkedProd ? { linkedProduct: linkedProd } : {}),
      };

      db.videos.unshift(videoRec);
      existingYtIds.add(item.ytId);
      importedVideos.push(videoRec);
    }

    await writeDbAsync(db);
    const hydratedAll = buildFeedForViewer(db, session?.sub || null, 'for_you', '');
    const importedIds = new Set(importedVideos.map((v) => v.id));
    const returnedHydrated = hydratedAll.filter((v: any) => importedIds.has(v.id));

    return NextResponse.json({
      ok: true,
      channelId: resolved.channelId,
      channelName: rssData.channelName || resolved.channelTitleHint || channelSlug,
      channelHandle: `@${channelSlug}`,
      importedCount: verifiedEntries.length - skippedCount,
      alreadySyncedCount: skippedCount,
      totalChannelVideos: returnedHydrated.length || importedVideos.length,
      affiliateCommissionPct: linkedProd ? 10 : 0,
      videos: returnedHydrated.length > 0 ? returnedHydrated : importedVideos,
    });
  }

  // ── WIN #3A: Gemini AI Video Companion (Summary, Jumpable Chapters, Discussion Prompt, Reaction Script) ──
  if (action === 'ai_companion') {
    const title = String(body.title || 'VibeLoop Video').trim().slice(0, 220);
    const creator = String(body.creator || 'creator').replace(/^@/, '').trim().slice(0, 48);
    const hashtags: string[] = Array.isArray(body.hashtags)
      ? body.hashtags.map((h: any) => String(h || '').trim()).filter(Boolean).slice(0, 8)
      : [];
    const durationSec = Math.max(60, Math.round(Number(body.durationSec || 600)));
    const linkedProductTitle = String(body.linkedProductTitle || '').trim().slice(0, 100);

    const prompt = `You are VibeLoop's AI Video Companion for VL Tube.
Analyze this video metadata and produce an engaging companion guide for viewers watching the embed:
- Title: "${title}"
- Creator: "@${creator}"
- Tags: ${hashtags.join(', ') || 'general'}
- Duration: ${durationSec} seconds
${linkedProductTitle ? `- Companion Shoppable Product: "${linkedProductTitle}"` : ''}

Return STRICT JSON with this exact schema:
{
  "summary": "2 concise, lively sentences summarizing what viewers will get from this video",
  "takeaways": ["4 short bullet takeaways"],
  "chapters": [
    {"timeSec": 0, "label": "Short chapter name", "insight": "1 short phrase"},
    {"timeSec": ${Math.round(durationSec * 0.18)}, "label": "...", "insight": "..."},
    {"timeSec": ${Math.round(durationSec * 0.42)}, "label": "...", "insight": "..."},
    {"timeSec": ${Math.round(durationSec * 0.68)}, "label": "...", "insight": "..."},
    {"timeSec": ${Math.round(durationSec * 0.86)}, "label": "...", "insight": "..."}
  ],
  "discussionPrompt": "1 lively question to spark viewer comments",
  "reactionScript": {
    "hook": "1 punchy opening hook sentence for a 20s creator reaction video",
    "script": "3-scene 20-second talking script for VibeLoop AI Studio",
    "hashtags": ["#VibeLoopReaction", "#VLTube", "#3rdRelevantTag"],
    "studioPrompt": "A rich visual prompt to generate a 20-second original reaction/commentary clip in VibeLoop AI Creator Studio"
  }
}`;

    const aiJson = await callGeminiJson(prompt);
    if (aiJson && typeof aiJson.summary === 'string' && Array.isArray(aiJson.chapters)) {
      return NextResponse.json({
        ok: true,
        companion: {
          provider: 'gemini-2.5-flash',
          summary: String(aiJson.summary).slice(0, 500),
          takeaways: Array.isArray(aiJson.takeaways)
            ? aiJson.takeaways.map((t: any) => String(t)).slice(0, 5)
            : [],
          chapters: aiJson.chapters.slice(0, 6).map((c: any) => ({
            timeSec: Math.max(0, Math.min(durationSec - 5, Math.round(Number(c?.timeSec || 0)))),
            label: String(c?.label || 'Chapter').slice(0, 64),
            insight: String(c?.insight || '').slice(0, 120),
          })),
          discussionPrompt: String(aiJson.discussionPrompt || 'What stood out most to you?').slice(0, 200),
          reactionScript: {
            hook: String(aiJson?.reactionScript?.hook || '').slice(0, 200),
            script: String(aiJson?.reactionScript?.script || '').slice(0, 800),
            hashtags: Array.isArray(aiJson?.reactionScript?.hashtags)
              ? aiJson.reactionScript.hashtags.map((h: any) => String(h)).slice(0, 6)
              : ['#VibeLoopReaction', '#VLTube'],
            studioPrompt: String(aiJson?.reactionScript?.studioPrompt || '').slice(0, 600),
          },
        },
      });
    }

    return NextResponse.json({
      ok: true,
      companion: buildFallbackCompanion({
        title,
        creator,
        hashtags,
        durationSec,
        linkedProductTitle,
      }),
    });
  }

  // ── WIN #3B: Multilingual Community Discussion Translator ──
  if (action === 'translate_notes') {
    const targetLang = String(body.targetLang || 'en').trim().slice(0, 32);
    const items: Array<{ id: string; text: string }> = Array.isArray(body.items)
      ? body.items
          .map((x: any) => ({ id: String(x?.id || ''), text: String(x?.text || '').slice(0, 280) }))
          .filter((x: any) => x.id && x.text)
          .slice(0, 20)
      : [];

    if (items.length === 0) {
      return NextResponse.json({ ok: true, translations: {} });
    }

    const aiJson = await callGeminiJson(
      `Translate each viewer comment into natural conversational ${targetLang}. Keep tone casual and preserve emojis.
Input JSON array: ${JSON.stringify(items)}
Return STRICT JSON object mapping each "id" to its translated string: { "id1": "translated text", ... }`
    );

    if (aiJson && typeof aiJson === 'object' && !Array.isArray(aiJson)) {
      return NextResponse.json({ ok: true, provider: 'gemini-2.5-flash', translations: aiJson });
    }

    // Lightweight offline fallback tag if Gemini key is unavailable
    const fallback: Record<string, string> = {};
    for (const it of items) {
      fallback[it.id] = `[${targetLang}] ${it.text}`;
    }
    return NextResponse.json({ ok: true, provider: 'fallback', translations: fallback });
  }

  return NextResponse.json({ ok: false, error: `Unknown action: ${action}` }, { status: 400 });
}
