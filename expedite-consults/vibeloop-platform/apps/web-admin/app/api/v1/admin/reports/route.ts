import { NextRequest, NextResponse } from 'next/server';
import {
  randomUUID,
  readDbAsync,
  SESSION_COOKIE_NAME,
  verifySessionToken,
  writeDbAsync,
} from '@/lib/server-db';

function requireStaff(req: NextRequest) {
  const token = req.cookies.get(SESSION_COOKIE_NAME)?.value;
  const session = verifySessionToken(token);
  if (!session || !['moderator', 'admin'].includes(session.role)) {
    return null;
  }
  return session;
}

export async function GET(req: NextRequest) {
  const staff = requireStaff(req);
  if (!staff) {
    return NextResponse.json(
      { error: 'Staff Moderator or Admin authentication required (ADMIN-01).' },
      { status: 403 }
    );
  }

  const db = await readDbAsync();
  const enrichedReports = db.reports.map((r) => {
    const reporter = db.profiles.find((p) => p.userId === r.reporterId);
    const targetVideo =
      r.targetType === 'video' ? db.videos.find((v) => v.id === r.targetId) : null;
    return {
      ...r,
      reporterHandle: reporter ? `@${reporter.username}` : 'user',
      targetSummary: targetVideo ? `"${targetVideo.caption.slice(0, 60)}"` : r.targetId,
      targetVideoUrl: targetVideo?.videoUrl || null,
    };
  });

  return NextResponse.json({
    stats: {
      activeUsers: db.users.filter((u) => u.status === 'active').length,
      publishedVideos: db.videos.filter((v) => v.status === 'published').length,
      openReports: db.reports.filter((r) => r.status === 'open').length,
      totalAuditEntries: db.auditLogs.length,
    },
    reports: enrichedReports,
    auditLogs: db.auditLogs,
  });
}

export async function POST(req: NextRequest) {
  const staff = requireStaff(req);
  if (!staff) {
    return NextResponse.json({ error: 'Staff role required (ADMIN-01).' }, { status: 403 });
  }

  const body = await req.json();
  const reportId = String(body.reportId || '');
  const action = String(body.action || '');
  const db = await readDbAsync();

  const report = db.reports.find((r) => r.id === reportId);
  if (!report) {
    return NextResponse.json({ error: 'Report not found' }, { status: 404 });
  }

  if (action === 'remove_content' && report.targetType === 'video') {
    const vid = db.videos.find((v) => v.id === report.targetId);
    if (vid) vid.status = 'removed';
    report.status = 'resolved_removed';
  } else if (action === 'restrict_visibility' && report.targetType === 'video') {
    const vid = db.videos.find((v) => v.id === report.targetId);
    if (vid) vid.status = 'held_for_review';
    report.status = 'resolved_restricted';
  } else if (action === 'suspend_user') {
    const vid = db.videos.find((v) => v.id === report.targetId);
    const targetUserId = report.targetType === 'user' ? report.targetId : vid?.creatorId;
    const targetUser = db.users.find((u) => u.id === targetUserId);
    if (targetUser && targetUser.role === 'user') {
      targetUser.status = 'suspended';
    }
    report.status = 'resolved_removed';
  } else {
    report.status = 'dismissed';
  }

  const actorProfile = db.profiles.find((p) => p.userId === staff.sub);
  db.auditLogs.unshift({
    id: randomUUID(),
    actorId: staff.sub,
    actorHandle: actorProfile ? `@${actorProfile.username}` : 'staff',
    action,
    resourceType: report.targetType,
    resourceId: report.targetId,
    reason: report.reason,
    createdAt: new Date().toISOString(),
  });

  // Notify reporter of moderation outcome (NOTIF-01)
  if (!Array.isArray(db.notifications)) db.notifications = [];
  db.notifications.unshift({
    id: randomUUID(),
    recipientId: report.reporterId,
    actorId: null,
    type: 'moderation_notice',
    entityId: report.id,
    message: `Trust & Safety reviewed report ${report.id}: ${action.replace(/_/g, ' ')}.`,
    readAt: null,
    createdAt: new Date().toISOString(),
  });

  await writeDbAsync(db);
  return NextResponse.json({ resolved: true, status: report.status });
}
