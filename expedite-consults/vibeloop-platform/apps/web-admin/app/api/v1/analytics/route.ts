import { NextRequest, NextResponse } from 'next/server';
import {
  AUDIENCE_PILLARS,
  computeCreatorAnalytics,
  computeCreatorEarnings,
  SOUND_LIBRARY,
} from '@vibeloop/shared';
import {
  ensureSessionAccount,
  readDbAsync,
  SESSION_COOKIE_NAME,
  verifySessionToken,
  writeDbAsync,
} from '@/lib/server-db';

/**
 * Creator Studio Analytics, Commerce Quick-Buy Conversion Telemetry & Account Data Portability Endpoint
 */
export async function GET(req: NextRequest) {
  // Live Commercial Conversion & Quick Buy CTR scope (accessible to Seller Center & Creators)
  if (req.nextUrl.searchParams.get('scope') === 'commerce') {
    const db = await readDbAsync();
    const rawMap: Record<string, any> = ((db as any).commerceTelemetry && typeof (db as any).commerceTelemetry === 'object')
      ? (db as any).commerceTelemetry
      : {};
    const rows = Object.values(rawMap)
      .filter((r: any) => r && (r.videoId || r.productId))
      .map((r: any) => {
        const impressions = Math.max(0, Number(r.impressions || 0));
        const clicks = Math.max(0, Number(r.clicks || 0));
        const checkouts = Math.max(0, Number(r.checkouts || 0));
        const denom = Math.max(1, impressions);
        const ctrPct = Number(((clicks / denom) * 100).toFixed(1));
        return {
          key: String(r.key || r.videoId || r.productId),
          videoId: String(r.videoId || ''),
          productId: String(r.productId || ''),
          productTitle: String(r.productTitle || 'SPHERA-BAZAAR Product'),
          priceUsd: Number(r.priceUsd || 0),
          brand: String(r.brand || 'SPHERA-BAZAAR'),
          impressions,
          clicks,
          checkouts,
          ctrPct: impressions > 0 ? ctrPct : clicks > 0 ? 100 : 0,
          lastEventAt: String(r.lastEventAt || ''),
        };
      })
      .sort((a, b) => (b.checkouts * 100 + b.clicks * 10 + b.impressions) - (a.checkouts * 100 + a.clicks * 10 + a.impressions));

    const totalImpressions = rows.reduce((s, r) => s + r.impressions, 0);
    const totalQuickBuyClicks = rows.reduce((s, r) => s + r.clicks, 0);
    const totalCheckouts = rows.reduce((s, r) => s + r.checkouts, 0);
    const overallCtrPct =
      totalImpressions > 0
        ? Number(((totalQuickBuyClicks / totalImpressions) * 100).toFixed(1))
        : totalQuickBuyClicks > 0
        ? 100
        : 0;

    return NextResponse.json({
      ok: true,
      summary: {
        totalImpressions,
        totalQuickBuyClicks,
        totalCheckouts,
        overallCtrPct,
        trackedCommercials: rows.length,
      },
      topCommercials: rows.slice(0, 30),
    });
  }

  const token = req.cookies.get(SESSION_COOKIE_NAME)?.value;
  const session = verifySessionToken(token);
  if (!session) {
    return NextResponse.json({ error: 'Authentication required' }, { status: 401 });
  }

  const db = await readDbAsync();
  const hydrated = ensureSessionAccount(db, session);
  if (!hydrated) {
    return NextResponse.json({ error: 'Account not found' }, { status: 404 });
  }
  const { user, profile } = hydrated;

  const ownVideos = db.videos.filter((v) => v.creatorId === user.id && v.status !== 'removed');
  const analytics = computeCreatorAnalytics(ownVideos, profile.followersCount, {
    preferredHashtags: profile.onboardingTags || [],
  });

  const tipsReceived = (db.tips || [])
    .filter((t) => t.recipientId === user.id)
    .map((t) => {
      const sender = db.profiles.find((p) => p.userId === t.senderId);
      return {
        ...t,
        senderUsername: sender?.username || 'supporter',
      };
    });

  const tipsSent = (db.tips || [])
    .filter((t) => t.senderId === user.id)
    .map((t) => {
      const recipient = db.profiles.find((p) => p.userId === t.recipientId);
      return {
        ...t,
        recipientUsername: recipient?.username || 'creator',
      };
    });

  const earnings = computeCreatorEarnings(tipsReceived);

  // DATA-01: Full Account Data Portability JSON Export
  if (req.nextUrl.searchParams.get('export') === '1') {
    const exportPayload = {
      exportedAt: new Date().toISOString(),
      platform: 'VibeLoop',
      account: {
        id: user.id,
        email: user.email,
        role: user.role,
        createdAt: user.createdAt,
      },
      profile,
      videos: ownVideos,
      bookmarksCount: db.bookmarks.filter((b) => b.userId === user.id).length,
      likesGivenCount: db.likes.filter((l) => l.userId === user.id).length,
      commentsAuthored: db.comments.filter((c) => c.authorId === user.id && c.status !== 'removed'),
      followingCount: db.follows.filter((f) => f.followerId === user.id).length,
      analyticsSummary: analytics.summary,
      monetization: earnings,
    };

    return new NextResponse(JSON.stringify(exportPayload, null, 2), {
      status: 200,
      headers: {
        'Content-Type': 'application/json; charset=utf-8',
        'Content-Disposition': `attachment; filename="vibeloop-data-${profile.username}.json"`,
      },
    });
  }

  const blockedProfiles = db.blocks
    .filter((b) => b.blockerId === user.id)
    .map((b) => db.profiles.find((p) => p.userId === b.blockedId))
    .filter(Boolean);

  const availableTopics = Array.from(
    new Set(AUDIENCE_PILLARS.flatMap((p) => p.tags))
  );

  const ownVideoIds = new Set(ownVideos.map((v) => v.id));
  const recentCommentsOnOwnVideos = (db.comments || [])
    .filter((c) => ownVideoIds.has(c.videoId) && c.status !== 'removed')
    .slice(-20)
    .reverse()
    .map((c) => {
      const vid = ownVideos.find((v) => v.id === c.videoId);
      return {
        ...c,
        videoCaption: vid?.caption || 'Broadcast clip',
      };
    });

  return NextResponse.json({
    profile,
    analytics,
    recentComments: recentCommentsOnOwnVideos,
    soundLibrary: SOUND_LIBRARY,
    activePlan: ((db as any).suiteState?.activePlans || {})[user.id] || 'VibeLoop Broadcast Premium',
    monetization: {
      coinBalance: typeof profile.coinBalance === 'number' ? profile.coinBalance : 1500,
      earnings,
      recentTipsReceived: tipsReceived.slice(0, 8),
      recentTipsSent: tipsSent.slice(0, 8),
    },
    blockedProfiles,
    availableTopics,
  });
}

export async function POST(req: NextRequest) {
  const body = await req.json().catch(() => ({}));

  // Public guest + member Quick Buy & Commercial Impression conversion telemetry
  if (body?.action === 'track_commerce_event') {
    const eventType = String(body.eventType || '').trim();
    if (!['impression', 'quick_buy_click', 'checkout_start'].includes(eventType)) {
      return NextResponse.json({ ok: false, error: 'Invalid eventType' }, { status: 400 });
    }
    const videoId = String(body.videoId || '').trim().slice(0, 80);
    const productId = String(body.productId || '').trim().slice(0, 100);
    const key = videoId || productId;
    if (!key) {
      return NextResponse.json({ ok: false, error: 'Missing videoId or productId' }, { status: 400 });
    }
    const db = await readDbAsync();
    if (!(db as any).commerceTelemetry || typeof (db as any).commerceTelemetry !== 'object') {
      (db as any).commerceTelemetry = {};
    }
    const store: Record<string, any> = (db as any).commerceTelemetry;
    const prev = store[key] || {
      key,
      videoId,
      productId,
      productTitle: String(body.productTitle || 'SPHERA-BAZAAR Product').slice(0, 120),
      priceUsd: Number(body.priceUsd || 0),
      brand: String(body.brand || 'SPHERA-BAZAAR').slice(0, 60),
      impressions: 0,
      clicks: 0,
      checkouts: 0,
      lastEventAt: new Date().toISOString(),
    };
    if (videoId && !prev.videoId) prev.videoId = videoId;
    if (productId && !prev.productId) prev.productId = productId;
    if (body.productTitle) prev.productTitle = String(body.productTitle).slice(0, 120);
    if (Number(body.priceUsd) > 0) prev.priceUsd = Number(body.priceUsd);
    if (body.brand) prev.brand = String(body.brand).slice(0, 60);
    if (eventType === 'impression') prev.impressions = Number(prev.impressions || 0) + 1;
    if (eventType === 'quick_buy_click') prev.clicks = Number(prev.clicks || 0) + 1;
    if (eventType === 'checkout_start') prev.checkouts = Number(prev.checkouts || 0) + 1;
    prev.lastEventAt = new Date().toISOString();
    store[key] = prev;

    // Keep map compact (max 400 commercials)
    const keys = Object.keys(store);
    if (keys.length > 400) {
      keys
        .sort((a, b) => String(store[a]?.lastEventAt || '').localeCompare(String(store[b]?.lastEventAt || '')))
        .slice(0, keys.length - 400)
        .forEach((k) => delete store[k]);
    }
    await writeDbAsync(db).catch(() => {});
    return NextResponse.json({ ok: true, entry: prev });
  }

  const token = req.cookies.get(SESSION_COOKIE_NAME)?.value;
  const session = verifySessionToken(token);
  if (!session) {
    return NextResponse.json({ error: 'Authentication required' }, { status: 401 });
  }

  const db = await readDbAsync();
  const hydrated = ensureSessionAccount(db, session);
  if (!hydrated) {
    return NextResponse.json({ error: 'Profile not found' }, { status: 404 });
  }
  const { profile } = hydrated;

  if (body.action === 'topup_coins') {
    const add = Math.min(5000, Math.max(100, Number(body.coins || 1000)));
    profile.coinBalance = (typeof profile.coinBalance === 'number' ? profile.coinBalance : 1500) + add;
    await writeDbAsync(db);
    return NextResponse.json({ coinBalance: profile.coinBalance });
  }

  return NextResponse.json({ error: 'Unsupported studio action' }, { status: 400 });
}
