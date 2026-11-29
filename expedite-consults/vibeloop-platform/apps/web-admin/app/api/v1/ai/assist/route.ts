import { NextRequest, NextResponse } from 'next/server';
import {
  ensureSessionAccount,
  readDbAsync,
  SESSION_COOKIE_NAME,
  verifySessionToken,
} from '@/lib/server-db';

const aiBuckets = new Map<string, { count: number; resetAt: number }>();

function rateLimitOk(userId: string): boolean {
  const now = Date.now();
  const cur = aiBuckets.get(userId);
  if (!cur || now > cur.resetAt) {
    aiBuckets.set(userId, { count: 1, resetAt: now + 5 * 60 * 1000 });
    return true;
  }
  if (cur.count >= 25) return false;
  cur.count += 1;
  return true;
}

const STOP_WORDS = new Set([
  'the', 'and', 'for', 'with', 'that', 'this', 'from', 'your', 'have', 'just', 'into',
  'about', 'what', 'when', 'where', 'will', 'more', 'here', 'video', 'clip', 'vibeloop',
  'camera', 'mp4', 'mov', 'webm', 'shot', 'recording', 'upload', 'new', 'how', 'why',
]);

function extractTopicWords(raw: string): string[] {
  const cleaned = raw
    .toLowerCase()
    .replace(/#[a-z0-9_]+/g, ' ')
    .replace(/[^a-z0-9\s]/g, ' ');
  const counts = new Map<string, number>();
  for (const w of cleaned.split(/\s+/)) {
    if (w.length < 3 || STOP_WORDS.has(w) || /^\d+$/.test(w)) continue;
    counts.set(w, (counts.get(w) || 0) + 1);
  }
  return Array.from(counts.entries())
    .sort((a, b) => b[1] - a[1])
    .slice(0, 5)
    .map(([w]) => w);
}

function titleCase(s: string): string {
  return s.replace(/\b[a-z]/g, (c) => c.toUpperCase());
}

/**
 * AI-01: AI-Assisted Titles, Captions & Hashtags
 * Routes through Vercel AI Gateway when AI_GATEWAY_API_KEY / VERCEL_OIDC_TOKEN + AI_GATEWAY_MODEL
 * are configured; otherwise uses deterministic topic + platform-trend synthesis so creators
 * always get immediate, relevant suggestions.
 */
export async function POST(req: NextRequest) {
  const token = req.cookies.get(SESSION_COOKIE_NAME)?.value;
  const session = verifySessionToken(token);
  if (!session) {
    return NextResponse.json({ error: 'Sign in required' }, { status: 401 });
  }
  if (!rateLimitOk(session.sub)) {
    return NextResponse.json(
      { error: 'Too many AI suggestion requests — please wait a minute.' },
      { status: 429 }
    );
  }

  const body = await req.json().catch(() => ({}));
  const transcript = String(body.transcript || '').trim().slice(0, 600);
  const draftCaption = String(body.draftCaption || '').trim().slice(0, 300);
  const textOverlay = String(body.textOverlay || '').trim().slice(0, 120);
  const filename = String(body.filename || '')
    .replace(/\.[a-z0-9]+$/i, '')
    .replace(/[-_]+/g, ' ')
    .trim()
    .slice(0, 80);
  const durationSec = Math.max(1, Math.round(Number(body.durationSec || 15)));

  const db = await readDbAsync();
  const hydrated = ensureSessionAccount(db, session);
  const nicheTags = (hydrated?.profile?.onboardingTags || []).map((t) =>
    t.replace(/^#/, '').toLowerCase()
  );

  // Real platform trending tags (no fabricated counts — counted from published videos)
  const tagFreq = new Map<string, number>();
  for (const v of db.videos) {
    if (v.status !== 'published') continue;
    for (const h of v.hashtags || []) {
      const k = h.replace(/^#/, '').toLowerCase();
      if (k) tagFreq.set(k, (tagFreq.get(k) || 0) + 1);
    }
  }
  const topTrending = Array.from(tagFreq.entries())
    .sort((a, b) => b[1] - a[1])
    .slice(0, 8)
    .map(([k]) => k);

  // Try Vercel AI Gateway when configured
  const gatewayAuth = process.env.AI_GATEWAY_API_KEY || process.env.VERCEL_OIDC_TOKEN;
  const gatewayModel = process.env.AI_GATEWAY_MODEL;
  if (gatewayAuth && gatewayModel) {
    try {
      const ctrl = new AbortController();
      const timer = setTimeout(() => ctrl.abort(), 7000);
      const gwRes = await fetch('https://ai-gateway.vercel.sh/v1/chat/completions', {
        method: 'POST',
        signal: ctrl.signal,
        headers: {
          'Content-Type': 'application/json',
          Authorization: `Bearer ${gatewayAuth}`,
        },
        body: JSON.stringify({
          model: gatewayModel,
          temperature: 0.7,
          response_format: { type: 'json_object' },
          messages: [
            {
              role: 'system',
              content:
                'You help short-video creators write punchy, authentic titles, captions, and hashtags. Reply strictly as JSON: {"titles":[string,string,string],"captions":[string,string,string],"hashtags":[string,...]} where hashtags have no # prefix and are lowercase.',
            },
            {
              role: 'user',
              content: JSON.stringify({
                draftCaption,
                transcript,
                textOverlay,
                filename,
                durationSec,
                creatorInterests: nicheTags.slice(0, 5),
                trendingOnPlatform: topTrending.slice(0, 5),
              }),
            },
          ],
        }),
      });
      clearTimeout(timer);
      if (gwRes.ok) {
        const gwJson = await gwRes.json();
        const rawText = gwJson?.choices?.[0]?.message?.content;
        const parsed = typeof rawText === 'string' ? JSON.parse(rawText) : null;
        if (
          parsed &&
          Array.isArray(parsed.titles) &&
          Array.isArray(parsed.captions) &&
          Array.isArray(parsed.hashtags)
        ) {
          return NextResponse.json({
            titles: parsed.titles.map((s: any) => String(s).trim()).filter(Boolean).slice(0, 3),
            captions: parsed.captions
              .map((s: any) => String(s).trim())
              .filter(Boolean)
              .slice(0, 3),
            hashtags: parsed.hashtags
              .map((s: any) => String(s).replace(/^#/, '').trim().toLowerCase())
              .filter(Boolean)
              .slice(0, 8),
            source: 'ai-gateway',
          });
        }
      }
    } catch {
      // Fall through to deterministic studio synthesis
    }
  }

  // Deterministic topic-aware synthesis (works offline & without external LLM cost)
  const combinedSource = [textOverlay, draftCaption, transcript, filename].filter(Boolean).join(' ');
  const words = extractTopicWords(combinedSource);
  const primary = words[0] || nicheTags[0] || 'creator';
  const secondary = words[1] || nicheTags[1] || 'moments';
  const topicPhrase =
    words.length >= 2 ? `${titleCase(primary)} & ${titleCase(secondary)}` : titleCase(primary);

  const snippet = (transcript || textOverlay || draftCaption).trim();
  const firstSentence = snippet
    ? snippet.split(/[.!?]/)[0].trim().slice(0, 68)
    : `${topicPhrase} in ${durationSec}s`;

  const titles = [
    firstSentence.length >= 8 ? firstSentence : `${topicPhrase} in ${durationSec} Seconds`,
    `Quick ${titleCase(primary)} Breakdown`,
    `Behind the Scenes: ${topicPhrase}`,
  ];

  const tagSet = new Set<string>();
  for (const w of words.slice(0, 4)) tagSet.add(w);
  for (const n of nicheTags.slice(0, 3)) tagSet.add(n);
  for (const t of topTrending) {
    if (tagSet.size >= 7) break;
    tagSet.add(t);
  }
  tagSet.add('creators');
  const hashtags = Array.from(tagSet).slice(0, 8);
  const topThreeTags = hashtags
    .slice(0, 3)
    .map((h) => `#${h}`)
    .join(' ');

  const captions = [
    `${firstSentence} — what would you try next? ${topThreeTags}`,
    `${durationSec}s breakdown on ${primary}${words[1] ? ` + ${words[1]}` : ''}. Save this for later! ${topThreeTags}`,
    `Real take, zero fluff: ${firstSentence.toLowerCase()}. ${topThreeTags}`,
  ];

  return NextResponse.json({
    titles,
    captions,
    hashtags,
    source: 'studio-assist',
  });
}
