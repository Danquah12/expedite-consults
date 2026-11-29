import { NextRequest, NextResponse } from 'next/server';
import { mutateEmailInviteByCode, readDbAsync } from '@/lib/server-db';

// 1x1 transparent GIF (43 bytes)
const TRANSPARENT_GIF = Buffer.from(
  'R0lGODlhAQABAIAAAAAAAP///yH5BAEAAAAALAAAAAABAAEAAAIBRAA7',
  'base64'
);

export async function GET(
  _req: NextRequest,
  context: { params: Promise<{ code: string }> }
) {
  try {
    const { code } = await context.params;
    if (code) {
      const db = await readDbAsync();
      await mutateEmailInviteByCode(db, code, (cur) => {
        if (cur.status === 'revoked') return null;
        cur.opensCount = (cur.opensCount || 0) + 1;
        if (!cur.firstOpenedAt) cur.firstOpenedAt = new Date().toISOString();
        if (cur.status === 'sent') cur.status = 'opened';
        return cur;
      });
    }
  } catch {
    // Always return pixel cleanly
  }

  return new NextResponse(TRANSPARENT_GIF, {
    status: 200,
    headers: {
      'Content-Type': 'image/gif',
      'Cache-Control': 'no-store, no-cache, must-revalidate, proxy-revalidate',
      Pragma: 'no-cache',
      Expires: '0',
    },
  });
}
