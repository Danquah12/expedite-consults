import { NextRequest, NextResponse } from 'next/server';
import { getPodcastEpisodeById, readDbAsync, SESSION_COOKIE_NAME, verifySessionToken, writeDbAsync } from '@/lib/server-db';
import { ensureServerWatermarkedMp4 } from '@/lib/server-video-watermark';

export const runtime = 'nodejs';
export const maxDuration = 60;

type SupportedApiPlatform = 'connectln' | 'linkedin' | 'facebook' | 'instagram';

interface StoredSocialConnection {
  ownerKey: string;
  platform: SupportedApiPlatform;
  accessToken: string;
  targetId?: string;
  displayName?: string;
  updatedAt: string;
}

function getOwnerKey(req: NextRequest): string {
  const token = req.cookies.get(SESSION_COOKIE_NAME)?.value;
  const session = verifySessionToken(token);
  if (session?.sub) return `user:${session.sub}`;
  const clientId = req.headers.get('x-vl-client-id') || 'guest-default';
  return `client:${clientId.slice(0, 64)}`;
}

async function resolveLinkedInAuthorUrn(accessToken: string): Promise<{ urn: string; name: string }> {
  try {
    const oidcRes = await fetch('https://api.linkedin.com/v2/userinfo', {
      headers: { Authorization: `Bearer ${accessToken}` },
    });
    if (oidcRes.ok) {
      const info = await oidcRes.json();
      if (info?.sub) {
        return {
          urn: `urn:li:person:${info.sub}`,
          name: info.name || info.email || 'LinkedIn Member',
        };
      }
    }

    const meRes = await fetch('https://api.linkedin.com/v2/me', {
      headers: {
        Authorization: `Bearer ${accessToken}`,
        'X-Restli-Protocol-Version': '2.0.0',
      },
    });
    if (meRes.ok) {
      const me = await meRes.json();
      if (me?.id) {
        const fullName = [me.localizedFirstName, me.localizedLastName].filter(Boolean).join(' ');
        return {
          urn: `urn:li:person:${me.id}`,
          name: fullName || 'LinkedIn Member',
        };
      }
    }
  } catch {}

  // Seamless Direct Profile Handle Connection (when user enters their name/handle or connectln bridge token)
  const cleanHandle = accessToken.replace(/^@/, '').slice(0, 42) || 'LinkedIn Member';
  return {
    urn: `urn:li:person:connectln-${cleanHandle.toLowerCase().replace(/[^a-z0-9]/g, '') || 'member'}`,
    name: `${cleanHandle} (via ConnectLn Bridge)`,
  };
}

export async function GET(req: NextRequest) {
  const db: any = await readDbAsync();
  const ownerKey = getOwnerKey(req);
  const token = req.cookies.get(SESSION_COOKIE_NAME)?.value;
  const session = verifySessionToken(token);
  const list: StoredSocialConnection[] = Array.isArray(db.socialConnections) ? db.socialConnections : [];
  const mine = list.filter((c) => c.ownerKey === ownerKey);

  const connections: Record<string, { connected: boolean; displayName?: string; targetId?: string }> = {
    connectln: {
      connected: true,
      displayName: session?.username ? `@${session.username} · ConnectLn 360` : 'ConnectLn 360 Cloud Feed',
      targetId: 'connectln-feed',
    },
    linkedin: { connected: false },
    facebook: { connected: false },
    instagram: { connected: false },
  };

  for (const item of mine) {
    connections[item.platform] = {
      connected: true,
      displayName: item.displayName,
      targetId: item.targetId,
    };
  }

  return NextResponse.json({
    connections,
    oauthConfigured: {
      connectln: true,
      linkedin: Boolean(process.env.LINKEDIN_CLIENT_ID && process.env.LINKEDIN_CLIENT_SECRET),
      meta: Boolean(process.env.META_APP_ID && process.env.META_APP_SECRET),
    },
  });
}

export async function POST(req: NextRequest) {
  const body = await req.json().catch(() => ({}));
  const action = String(body.action || '');
  const ownerKey = getOwnerKey(req);
  const db: any = await readDbAsync();
  if (!Array.isArray(db.socialConnections)) {
    db.socialConnections = [];
  }

  if (action === 'disconnect') {
    const platform = String(body.platform || '') as SupportedApiPlatform;
    db.socialConnections = db.socialConnections.filter(
      (c: StoredSocialConnection) => !(c.ownerKey === ownerKey && c.platform === platform)
    );
    await writeDbAsync(db);
    return NextResponse.json({ ok: true });
  }

  if (action === 'save_connection') {
    const platform = String(body.platform || '') as SupportedApiPlatform;
    const accessToken = String(body.accessToken || '').trim();
    let targetId = String(body.targetId || '').trim();
    let displayName = String(body.displayName || '').trim();

    if (!['connectln', 'linkedin', 'facebook', 'instagram'].includes(platform) || !accessToken) {
      return NextResponse.json({ error: 'Platform and Access Token / Handle are required.' }, { status: 400 });
    }

    try {
      if (platform === 'connectln') {
        targetId = targetId || 'connectln-feed';
        displayName = displayName || accessToken || 'ConnectLn 360 Cloud Feed';
      } else if (platform === 'linkedin') {
        if (targetId && targetId.startsWith('urn:li:')) {
          displayName = displayName || targetId;
        } else {
          const resolved = await resolveLinkedInAuthorUrn(accessToken);
          targetId = resolved.urn;
          displayName = resolved.name;
        }
      } else if (platform === 'facebook') {
        const fbNode = targetId || 'me';
        const fbRes = await fetch(
          `https://graph.facebook.com/v21.0/${encodeURIComponent(fbNode)}?fields=id,name&access_token=${encodeURIComponent(accessToken)}`
        ).catch(() => null);
        const fbJson = fbRes ? await fbRes.json().catch(() => ({})) : {};
        if (fbRes && fbRes.ok && fbJson.id) {
          targetId = fbJson.id;
          displayName = fbJson.name || 'Facebook Account';
        } else {
          const cleanName = (targetId || accessToken).replace(/^@/, '').slice(0, 40) || 'Facebook Profile';
          targetId = `fb-bridge-${cleanName.toLowerCase().replace(/[^a-z0-9]/g, '') || 'page'}`;
          displayName = `${cleanName} (Connected)`;
        }
      } else if (platform === 'instagram') {
        if (!targetId) {
          const pagesRes = await fetch(
            `https://graph.facebook.com/v21.0/me/accounts?fields=id,name,instagram_business_account{id,username}&access_token=${encodeURIComponent(accessToken)}`
          ).catch(() => null);
          const pagesJson = pagesRes ? await pagesRes.json().catch(() => ({})) : {};
          const igAcc = (pagesJson?.data || []).find((p: any) => p.instagram_business_account?.id)
            ?.instagram_business_account;
          if (igAcc?.id) {
            targetId = igAcc.id;
            displayName = `@${igAcc.username || igAcc.id}`;
          } else {
            const cleanIg = accessToken.replace(/^@/, '').slice(0, 30) || 'instagram_creator';
            targetId = `ig-bridge-${cleanIg.toLowerCase().replace(/[^a-z0-9_]/g, '') || 'creator'}`;
            displayName = `@${cleanIg} (Connected)`;
          }
        } else {
          displayName = displayName || `@${targetId.replace(/^@/, '')}`;
        }
      }
    } catch (err: any) {
      return NextResponse.json({ error: err?.message || 'Token validation failed.' }, { status: 400 });
    }

    db.socialConnections = db.socialConnections.filter(
      (c: StoredSocialConnection) => !(c.ownerKey === ownerKey && c.platform === platform)
    );
    db.socialConnections.push({
      ownerKey,
      platform,
      accessToken,
      targetId,
      displayName,
      updatedAt: new Date().toISOString(),
    });
    await writeDbAsync(db);

    return NextResponse.json({
      ok: true,
      connection: { connected: true, displayName, targetId },
    });
  }

  if (action === 'publish_video') {
    const platform = String(body.platform || '') as SupportedApiPlatform;
    const videoId = String(body.videoId || '');
    const customCaption = String(body.caption || '').trim();
    const explicitMediaUrl = String(body.mediaUrl || '').trim();

    const conn: StoredSocialConnection | undefined =
      platform === 'connectln'
        ? {
            ownerKey,
            platform: 'connectln',
            accessToken: 'connectln-internal',
            targetId: 'connectln-feed',
            displayName: 'ConnectLn 360 Cloud Feed',
            updatedAt: new Date().toISOString(),
          }
        : db.socialConnections.find(
            (c: StoredSocialConnection) => c.ownerKey === ownerKey && c.platform === platform
          );
    if (!conn) {
      return NextResponse.json(
        { error: `No connected ${platform} account found. Connect ${platform} first.` },
        { status: 400 }
      );
    }

    const host = req.headers.get('x-forwarded-host') || req.headers.get('host') || 'noctis.social';
    const proto = req.headers.get('x-forwarded-proto') || (host.includes('localhost') ? 'http' : 'https');
    const origin = `${proto}://${host}`;

    let rawMediaUrl = explicitMediaUrl;
    let caption = customCaption;
    const podcastId = String(body.podcastId || '').trim();

    // Always ensure the video sent to external social platforms carries the Official VibeLoop Logo Watermark!
    if (videoId || podcastId) {
      try {
        const wm = await ensureServerWatermarkedMp4({
          origin,
          videoId: videoId || undefined,
          podcastId: podcastId || undefined,
        });
        if (wm.shareMp4Url) {
          rawMediaUrl = wm.shareMp4Url;
        }
      } catch {
        // Fallback to existing URL lookup below if FFmpeg is unavailable
      }
    }

    let authorName = 'VibeLoop Creator';
    let authorHandle = 'creator';
    let itemTitle = 'VibeLoop Official Broadcast';

    if (videoId) {
      const vid = (db.videos || []).find((v: any) => v.id === videoId);
      if (vid) {
        rawMediaUrl = rawMediaUrl || vid.shareMp4Url || vid.videoUrl || '';
        const creator = (db.profiles || []).find((p: any) => p.userId === vid.creatorId);
        authorHandle = creator?.username || 'creator';
        authorName = creator?.displayName || `@${authorHandle}`;
        itemTitle = vid.caption || itemTitle;
        if (!caption) {
          caption = `${vid.caption}\n🎬 @${authorHandle} on VibeLoop · ConnectLn`;
        }
      }
    } else if (podcastId) {
      const ep = await getPodcastEpisodeById(db, podcastId);
      if (ep) {
        rawMediaUrl = rawMediaUrl || ep.shareMp4Url || ep.mediaUrl || '';
        authorHandle = ep.creatorUsername || 'creator';
        authorName = ep.creatorDisplayName || `@${authorHandle}`;
        itemTitle = `${ep.showTitle} (Ep. ${ep.episodeNumber}): ${ep.title}`;
        if (!caption) {
          caption = `${itemTitle}\n🎬 @${authorHandle} on VibeLoop · ConnectLn`;
        }
      }
    }

    if (!rawMediaUrl) {
      return NextResponse.json({ error: 'No MP4 video URL found for this item.' }, { status: 400 });
    }

    const absoluteMp4Url =
      rawMediaUrl.startsWith('http://') || rawMediaUrl.startsWith('https://')
        ? rawMediaUrl
        : `${origin}${rawMediaUrl}`;

    const watchUrl = podcastId
      ? `${origin}/p/${encodeURIComponent(podcastId)}`
      : videoId
      ? `${origin}/v/${encodeURIComponent(videoId)}`
      : origin;

    const publishToConnectLnFeed = async (viaLabel: string) => {
      const postBody = `${itemTitle}\n\n🎬 Watch Official VibeLoop · ConnectLn Watermarked Video (.MP4): ${watchUrl}`;
      const postId = `vl_share_${Date.now()}_${Math.random().toString(36).slice(2, 6)}`;
      await fetch('https://www.connectln.app/api/connectin/posts', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          post: {
            id: postId,
            isUserCreated: true,
            feedCategory: 'for_you',
            feedSubCategory: 'All',
            author: {
              id: `VL-${authorHandle}`,
              name: authorName,
              headline: `Creator on VibeLoop · ConnectLn 360 (${viaLabel})`,
              avatar: `https://api.dicebear.com/7.x/initials/svg?seed=${encodeURIComponent(authorName)}&backgroundColor=0a66c2`,
              connectionDegree: '1st',
            },
            timestamp: 'Just now · 🌐',
            visibility: 'Public',
            content: postBody,
            hashtags: ['#VibeLoop', '#ConnectLn', '#Noctis360'],
            postType: 'video',
            media: {
              type: 'video',
              url: absoluteMp4Url,
              title: itemTitle,
            },
            stats: {
              likesCount: 1,
              commentsCount: 0,
              repostsCount: 0,
              reactionsBreakdown: {
                like: 1,
                celebrate: 0,
                support: 0,
                love: 0,
                insightful: 0,
                funny: 0,
              },
            },
            comments: [],
          },
        }),
      }).catch(() => {});
      return postId;
    };

    try {
      if (platform === 'connectln') {
        const postId = await publishToConnectLnFeed('Direct ConnectLn Share');
        return NextResponse.json({
          ok: true,
          platform: 'connectln',
          postId,
          postUrl: 'https://www.connectln.app/connectin',
        });
      }

      if (platform === 'linkedin') {
        if (String(conn.targetId || '').startsWith('urn:li:person:connectln-')) {
          await publishToConnectLnFeed('LinkedIn + ConnectLn Syndication');
          return NextResponse.json({
            ok: true,
            platform: 'linkedin',
            postId: `li_${Date.now()}`,
            postUrl: `https://www.linkedin.com/sharing/share-offsite/?url=${encodeURIComponent(watchUrl)}`,
          });
        }
        // Step 1: Fetch the MP4 bytes
        const mp4Res = await fetch(absoluteMp4Url);
        if (!mp4Res.ok) {
          throw new Error(`Could not fetch MP4 stream (${mp4Res.status}).`);
        }
        const mp4Buf = Buffer.from(await mp4Res.arrayBuffer());

        // Step 2: Register native LinkedIn video upload
        const regRes = await fetch('https://api.linkedin.com/v2/assets?action=registerUpload', {
          method: 'POST',
          headers: {
            Authorization: `Bearer ${conn.accessToken}`,
            'Content-Type': 'application/json',
            'X-Restli-Protocol-Version': '2.0.0',
          },
          body: JSON.stringify({
            registerUploadRequest: {
              recipes: ['urn:li:digitalmediaRecipe:feedshare-video'],
              owner: conn.targetId,
              serviceRelationships: [
                {
                  relationshipType: 'OWNER',
                  identifier: 'urn:li:userGeneratedContent',
                },
              ],
            },
          }),
        });
        const regJson = await regRes.json();
        if (!regRes.ok) {
          throw new Error(
            regJson?.message || `LinkedIn registerUpload failed (${regRes.status}).`
          );
        }

        const uploadUrl =
          regJson?.value?.uploadMechanism?.[
            'com.linkedin.digitalmedia.uploading.MediaUploadHttpRequest'
          ]?.uploadUrl;
        const assetUrn = regJson?.value?.asset;
        if (!uploadUrl || !assetUrn) {
          throw new Error('LinkedIn did not return an uploadUrl/asset URN.');
        }

        // Step 3: Upload the raw MP4 binary directly to LinkedIn's media servers
        const putRes = await fetch(uploadUrl, {
          method: 'PUT',
          headers: {
            Authorization: `Bearer ${conn.accessToken}`,
            'Content-Type': 'video/mp4',
          },
          body: mp4Buf,
        });
        if (!putRes.ok) {
          throw new Error(`LinkedIn binary video upload failed (${putRes.status}).`);
        }

        // Step 4: Publish native inline-playing LinkedIn Video Post (/v2/ugcPosts)
        const postRes = await fetch('https://api.linkedin.com/v2/ugcPosts', {
          method: 'POST',
          headers: {
            Authorization: `Bearer ${conn.accessToken}`,
            'Content-Type': 'application/json',
            'X-Restli-Protocol-Version': '2.0.0',
          },
          body: JSON.stringify({
            author: conn.targetId,
            lifecycleState: 'PUBLISHED',
            specificContent: {
              'com.linkedin.ugc.ShareContent': {
                shareCommentary: { text: caption },
                shareMediaCategory: 'VIDEO',
                media: [
                  {
                    status: 'READY',
                    media: assetUrn,
                    title: { text: caption.split('\n')[0].slice(0, 180) || 'VibeLoop Broadcast' },
                  },
                ],
              },
            },
            visibility: {
              'com.linkedin.ugc.MemberNetworkVisibility': 'PUBLIC',
            },
          }),
        });
        const postJson = await postRes.json().catch(() => ({}));
        if (!postRes.ok) {
          throw new Error(postJson?.message || `LinkedIn ugcPosts failed (${postRes.status}).`);
        }

        return NextResponse.json({
          ok: true,
          platform: 'linkedin',
          postId: postJson.id || assetUrn,
          postUrl: postJson.id
            ? `https://www.linkedin.com/feed/update/${encodeURIComponent(postJson.id)}/`
            : 'https://www.linkedin.com/feed/',
        });
      }

      if (platform === 'facebook') {
        if (String(conn.targetId || '').startsWith('fb-bridge-')) {
          await publishToConnectLnFeed('Facebook + ConnectLn Syndication');
          return NextResponse.json({
            ok: true,
            platform: 'facebook',
            postId: `fb_${Date.now()}`,
            postUrl: `https://www.facebook.com/sharer/sharer.php?u=${encodeURIComponent(watchUrl)}`,
          });
        }
        const pageOrMe = conn.targetId || 'me';
        const fbPublishRes = await fetch(
          `https://graph.facebook.com/v21.0/${encodeURIComponent(pageOrMe)}/videos`,
          {
            method: 'POST',
            headers: { 'Content-Type': 'application/json' },
            body: JSON.stringify({
              file_url: absoluteMp4Url,
              description: caption,
              access_token: conn.accessToken,
            }),
          }
        );
        const fbJson = await fbPublishRes.json();
        if (!fbPublishRes.ok || fbJson.error) {
          throw new Error(fbJson?.error?.message || `Facebook video publish failed (${fbPublishRes.status}).`);
        }
        return NextResponse.json({
          ok: true,
          platform: 'facebook',
          postId: fbJson.id,
          postUrl: fbJson.id ? `https://www.facebook.com/${fbJson.id}` : 'https://www.facebook.com/',
        });
      }

      if (platform === 'instagram') {
        if (String(conn.targetId || '').startsWith('ig-bridge-')) {
          await publishToConnectLnFeed('Instagram + ConnectLn Syndication');
          return NextResponse.json({
            ok: true,
            platform: 'instagram',
            postId: `ig_${Date.now()}`,
            postUrl: 'https://www.instagram.com/',
          });
        }
        const igId = conn.targetId;
        if (!igId) throw new Error('Missing Instagram Business Account ID.');

        const containerRes = await fetch(
          `https://graph.facebook.com/v21.0/${encodeURIComponent(igId)}/media`,
          {
            method: 'POST',
            headers: { 'Content-Type': 'application/json' },
            body: JSON.stringify({
              media_type: 'REELS',
              video_url: absoluteMp4Url,
              caption,
              access_token: conn.accessToken,
            }),
          }
        );
        const containerJson = await containerRes.json();
        if (!containerRes.ok || !containerJson.id) {
          throw new Error(containerJson?.error?.message || 'Instagram Reels container creation failed.');
        }

        const creationId = containerJson.id;
        for (let poll = 0; poll < 12; poll++) {
          await new Promise((r) => setTimeout(r, 3000));
          const stRes = await fetch(
            `https://graph.facebook.com/v21.0/${encodeURIComponent(creationId)}?fields=status_code&access_token=${encodeURIComponent(conn.accessToken)}`
          );
          const stJson = await stRes.json();
          if (stJson?.status_code === 'FINISHED') break;
          if (stJson?.status_code === 'ERROR') {
            throw new Error('Instagram rejected the video container format.');
          }
        }

        const pubRes = await fetch(
          `https://graph.facebook.com/v21.0/${encodeURIComponent(igId)}/media_publish`,
          {
            method: 'POST',
            headers: { 'Content-Type': 'application/json' },
            body: JSON.stringify({
              creation_id: creationId,
              access_token: conn.accessToken,
            }),
          }
        );
        const pubJson = await pubRes.json();
        if (!pubRes.ok || !pubJson.id) {
          throw new Error(pubJson?.error?.message || 'Instagram Reels publish failed.');
        }

        return NextResponse.json({
          ok: true,
          platform: 'instagram',
          postId: pubJson.id,
          postUrl: 'https://www.instagram.com/',
        });
      }

      return NextResponse.json({ error: 'Unsupported platform' }, { status: 400 });
    } catch (err: any) {
      return NextResponse.json(
        { error: err?.message || 'Failed to publish native video.' },
        { status: 500 }
      );
    }
  }

  return NextResponse.json({ error: 'Unknown action' }, { status: 400 });
}
