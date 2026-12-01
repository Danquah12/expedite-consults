import { NextRequest, NextResponse } from 'next/server';
import {
  ensureSessionAccount,
  pushNotification,
  readDbAsync,
  SESSION_COOKIE_NAME,
  verifySessionToken,
  writeDbAsync,
} from '@/lib/server-db';

/**
 * Sprint 4 Activity Notifications Endpoint (Screen 13 • NOTIF-01)
 */
export async function GET(req: NextRequest) {
  const token = req.cookies.get(SESSION_COOKIE_NAME)?.value;
  const session = verifySessionToken(token);
  if (!session) {
    return NextResponse.json({ items: [], unreadCount: 0, authenticated: false });
  }

  const db = await readDbAsync();
  ensureSessionAccount(db, session);
  const existingForUser = (db.notifications || []).filter((n) => n.recipientId === session.sub);

  // One-time non-destructive starter activity if user has zero notifications in store yet
  if (existingForUser.length === 0) {
    const userLatestVid = db.videos.find(
      (v) => v.creatorId === session.sub && v.status === 'published'
    );
    const maya = db.profiles.find((p) => p.username === 'maya_motion');
    const nora = db.profiles.find((p) => p.username === 'studio_nora');

    if (maya && maya.userId !== session.sub) {
      pushNotification(db, {
        recipientId: session.sub,
        actorId: maya.userId,
        type: 'follow',
        entityId: maya.userId,
        message: `@${maya.username} started following you`,
      });
    }
    if (nora && nora.userId !== session.sub) {
      pushNotification(db, {
        recipientId: session.sub,
        actorId: nora.userId,
        type: userLatestVid ? 'like' : 'comment',
        entityId: userLatestVid ? userLatestVid.id : 'vid-103',
        message: userLatestVid
          ? `@${nora.username} liked your video "${userLatestVid.caption.slice(0, 42)}"`
          : `@${nora.username} mentioned you in #microlearning creators`,
      });
    }
    // Persist starter notifications asynchronously so initial GET never blocks
    writeDbAsync(db).catch(() => {});
  }

  const list = (db.notifications || [])
    .filter((n) => n.recipientId === session.sub)
    .map((n) => {
      const actor = n.actorId ? db.profiles.find((p) => p.userId === n.actorId) : null;
      return {
        ...n,
        actorUsername: actor?.username || null,
        actorDisplayName: actor?.displayName || null,
        actorColor: actor?.avatarColor || '#A3E635',
      };
    });

  const unreadCount = list.filter((n) => !n.readAt).length;
  return NextResponse.json({ items: list, unreadCount, authenticated: true });
}

export async function POST(req: NextRequest) {
  const token = req.cookies.get(SESSION_COOKIE_NAME)?.value;
  const session = verifySessionToken(token);
  if (!session) {
    return NextResponse.json({ error: 'Authentication required' }, { status: 401 });
  }

  const db = await readDbAsync();
  const now = new Date().toISOString();
  (db.notifications || []).forEach((n) => {
    if (n.recipientId === session.sub && !n.readAt) {
      n.readAt = now;
    }
  });
  await writeDbAsync(db);
  return NextResponse.json({ markedRead: true, unreadCount: 0 });
}
