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
 * Creator Studio Analytics, Monetization Ledger & Account Data Portability Endpoint
 */
export async function GET(req: NextRequest) {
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
  const token = req.cookies.get(SESSION_COOKIE_NAME)?.value;
  const session = verifySessionToken(token);
  if (!session) {
    return NextResponse.json({ error: 'Authentication required' }, { status: 401 });
  }

  const body = await req.json();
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
