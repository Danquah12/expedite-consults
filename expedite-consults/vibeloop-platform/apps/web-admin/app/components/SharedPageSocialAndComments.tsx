'use client';

import React, { useEffect, useState } from 'react';
import { NativeMp4ShareSlot } from './NativeMp4ShareSlot';
import {
  launchDesktopSocialVideoFlow,
  SocialVideoPublisherModal,
  type SocialPlatformId,
  type SocialVideoShareContext,
} from './SocialVideoPublisherModal';

export interface SharedCommentItem {
  id: string;
  authorUsername: string;
  authorDisplayName?: string;
  body: string;
  createdAt?: string;
  slideBadge?: string | null;
}

export function OfficialVibeLoopPlayerWatermark({ username }: { username: string }) {
  const cleanHandle = `@${String(username || 'vibeloop').replace(/^@/, '')}`;
  return (
    <div
      style={{
        position: 'absolute',
        top: 14,
        right: 14,
        zIndex: 8,
        pointerEvents: 'none',
        display: 'inline-flex',
        alignItems: 'center',
        gap: 8,
        padding: '6px 11px',
        borderRadius: 12,
        background: 'rgba(10, 14, 26, 0.78)',
        border: '1.5px solid rgba(116, 102, 245, 0.78)',
        backdropFilter: 'blur(4px)',
      }}
    >
      <span
        style={{
          width: 28,
          height: 28,
          borderRadius: 8,
          background: 'linear-gradient(135deg, #7466F5 0%, #21C9B7 100%)',
          border: '1.5px solid rgba(255,255,255,0.55)',
          display: 'inline-flex',
          alignItems: 'center',
          justifyContent: 'center',
          fontWeight: 900,
          fontSize: 16,
          color: '#FFFFFF',
        }}
      >
        V
      </span>
      <span style={{ display: 'flex', flexDirection: 'column', lineHeight: 1.08 }}>
        <span style={{ fontSize: 13.5, fontWeight: 900, color: '#FFFFFF' }}>VibeLoop</span>
        <span style={{ fontSize: 10.5, fontWeight: 800, color: '#5EEAD4' }}>{cleanHandle}</span>
      </span>
    </div>
  );
}

export default function SharedPageSocialAndComments(props: {
  kind: 'video' | 'podcast';
  itemId: string;
  creatorUsername: string;
  creatorDisplayName?: string;
  headlineTitle: string;
  subtitleLine: string;
  descriptionLine: string;
  durationSec?: number;
  isVideoMedia: boolean;
  initialComments: SharedCommentItem[];
}) {
  const [comments, setComments] = useState<SharedCommentItem[]>(props.initialComments || []);
  const [guestName, setGuestName] = useState('');
  const [bodyText, setBodyText] = useState('');
  const [posting, setPosting] = useState(false);
  const [authenticated, setAuthenticated] = useState(false);
  const [toast, setToast] = useState<string | null>(null);
  const [shareCtx, setShareCtx] = useState<SocialVideoShareContext | null>(null);
  const [shareOrigin, setShareOrigin] = useState('https://noctis.social');
  const [sharedMp4File, setSharedMp4File] = useState<File | null>(null);

  const notify = (msg: string) => {
    setToast(msg);
    setTimeout(() => setToast(null), 3200);
  };

  useEffect(() => {
    if (typeof window !== 'undefined') {
      const isLocal = /^https?:\/\/(localhost|127\.0\.0\.1)(:\d+)?/i.test(window.location.origin);
      setShareOrigin(isLocal ? 'https://noctis.social' : window.location.origin);
      try {
        const saved = localStorage.getItem('vl_guest_comment_name') || '';
        if (saved) setGuestName(saved);
      } catch {}
    }

    fetch('/api/v1/auth', { cache: 'no-store' })
      .then((r) => r.json())
      .then((d) => setAuthenticated(Boolean(d?.authenticated)))
      .catch(() => {});

    if (props.kind === 'podcast' && props.isVideoMedia) {
      let alive = true;
      fetch('/api/v1/media/watermark', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ podcastId: props.itemId }),
      })
        .then((r) => (r.ok ? r.json() : null))
        .then(async (wmData) => {
          if (!alive || !wmData?.shareMp4Url) return;
          const r2 = await fetch(wmData.shareMp4Url);
          if (!alive || !r2.ok) return;
          const b = await r2.blob();
          if (!alive || b.size === 0 || b.size > 49.5 * 1024 * 1024) return;
          const dlName = `VibeLoop-Podcast-@${props.creatorUsername}-${props.itemId}.mp4`;
          setSharedMp4File(new File([b], dlName, { type: 'video/mp4', lastModified: Date.now() }));
        })
        .catch(() => {});
      return () => {
        alive = false;
      };
    }

    if (props.kind === 'video') {
      fetch(`/api/v1/feed?videoId=${encodeURIComponent(props.itemId)}`, { cache: 'no-store' })
        .then((r) => r.json())
        .then((d) => {
          const v = (d?.items || [])[0];
          if (Array.isArray(v?.comments)) {
            setComments(v.comments);
          }
        })
        .catch(() => {});
    }
  }, [props.itemId, props.kind]);

  const publicLink =
    props.kind === 'podcast'
      ? `${shareOrigin}/p/${encodeURIComponent(props.itemId)}`
      : `${shareOrigin}/v/${encodeURIComponent(props.itemId)}`;

  const handleShare = (platform: SocialPlatformId) => {
    const captionOnly = `${props.headlineTitle}\n@${props.creatorUsername} on VibeLoop`;
    const dlName =
      props.kind === 'podcast'
        ? `VibeLoop-Podcast-@${props.creatorUsername}-${props.itemId}.mp4`
        : `VibeLoop-@${props.creatorUsername}-${props.itemId}.mp4`;
    const wmUrl = props.isVideoMedia
      ? props.kind === 'podcast'
        ? `/api/v1/media/watermark?podcastId=${encodeURIComponent(props.itemId)}`
        : `/api/v1/media/watermark?videoId=${encodeURIComponent(props.itemId)}`
      : '';

    const ctx: SocialVideoShareContext = {
      platform,
      videoId: props.kind === 'video' ? props.itemId : '',
      podcastId: props.kind === 'podcast' ? props.itemId : undefined,
      creatorUsername: props.creatorUsername,
      creatorDisplayName: props.creatorDisplayName,
      headlineTitle: props.headlineTitle,
      subtitleLine: props.subtitleLine,
      descriptionLine: props.descriptionLine,
      durationSec: props.durationSec,
      ogCardUrl:
        props.kind === 'podcast'
          ? `${shareOrigin}/api/v1/og/podcast/${encodeURIComponent(props.itemId)}`
          : `${shareOrigin}/api/v1/og/${encodeURIComponent(props.itemId)}`,
      captionOnly,
      publicVideoLink: publicLink,
      dlFileName: dlName,
      mp4File: sharedMp4File,
      mediaUrl: wmUrl,
    };

    launchDesktopSocialVideoFlow(ctx);
    setShareCtx(ctx);
  };

  const handleSubmitComment = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!bodyText.trim() || posting) return;
    setPosting(true);
    try {
      let guestClientId = 'guest';
      try {
        guestClientId = localStorage.getItem('vl_guest_client_id') || '';
        if (!guestClientId) {
          guestClientId = `gc-${Math.random().toString(36).slice(2, 10)}`;
          localStorage.setItem('vl_guest_client_id', guestClientId);
        }
        if (guestName.trim()) {
          localStorage.setItem('vl_guest_comment_name', guestName.trim());
        }
      } catch {}

      const endpoint = props.kind === 'podcast' ? '/api/v1/podcasts' : '/api/v1/feed';
      const payload =
        props.kind === 'podcast'
          ? {
              action: 'add_comment',
              episodeId: props.itemId,
              body: bodyText.trim(),
              guestName: guestName.trim() || 'Guest Viewer',
              guestClientId,
            }
          : {
              action: 'comment',
              videoId: props.itemId,
              body: bodyText.trim(),
              guestName: guestName.trim() || 'Guest Viewer',
              guestClientId,
            };

      const res = await fetch(endpoint, {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify(payload),
      });
      const out = await res.json();
      if (!res.ok) {
        notify(out.error || 'Could not post comment.');
        return;
      }
      if (out.comment) {
        setComments((prev) => [...prev, out.comment]);
      }
      setBodyText('');
      notify('Comment posted!');
    } finally {
      setPosting(false);
    }
  };

  return (
    <div style={{ display: 'flex', flexDirection: 'column', gap: 14, width: '100%' }}>
      {toast && (
        <div
          style={{
            padding: '8px 14px',
            borderRadius: 10,
            background: 'rgba(33, 201, 183, 0.16)',
            border: '1px solid #21C9B7',
            color: '#99F6E4',
            fontSize: 12.5,
            fontWeight: 800,
          }}
        >
          {toast}
        </div>
      )}

      {/* Social Share Bar */}
      <div style={{ display: 'flex', gap: 8, flexWrap: 'wrap', alignItems: 'center' }}>
        {(
          [
            { id: 'whatsapp' as const, label: 'WhatsApp', color: '#86EFAC' },
            { id: 'linkedin' as const, label: 'LinkedIn', color: '#93C5FD' },
            { id: 'facebook' as const, label: 'Facebook', color: '#BFDBFE' },
            { id: 'instagram' as const, label: 'Instagram', color: '#F9A8D4' },
            { id: 'messenger' as const, label: 'Messenger', color: '#7DD3FC' },
          ]
        ).map((p) => {
          const captionText = `${props.headlineTitle}\n@${props.creatorUsername} on VibeLoop`;
          const useDirectMp4 = Boolean(props.kind === 'podcast' && sharedMp4File);
          return (
            <NativeMp4ShareSlot
              key={p.id}
              file={sharedMp4File}
              enabled={useDirectMp4}
              filesOnly={p.id === 'whatsapp' || p.id === 'messenger'}
              title={props.headlineTitle}
              text={captionText}
              clipboardText={captionText}
              wrapperStyle={{ display: 'inline-flex' }}
              onShareOpened={({ attempt, fileName }) => {
                notify(`🎬 Share #${attempt}: Sharing Podcast Video "${fileName}" — select ${p.label}!`);
              }}
              onFallback={() => handleShare(p.id)}
            >
              <button
                type="button"
                onClick={() => handleShare(p.id)}
                style={{
                  padding: '7px 12px',
                  borderRadius: 999,
                  border: '1px solid #343C56',
                  background: '#20263A',
                  color: p.color,
                  fontSize: 12,
                  fontWeight: 800,
                  cursor: 'pointer',
                }}
              >
                📲 {p.label}
              </button>
            </NativeMp4ShareSlot>
          );
        })}

        <button
          type="button"
          onClick={() => {
            navigator.clipboard?.writeText(publicLink).catch(() => {});
            notify('🔗 VibeLoop link copied!');
          }}
          style={{
            padding: '7px 12px',
            borderRadius: 999,
            border: '1px solid #343C56',
            background: '#20263A',
            color: '#FAFAFA',
            fontSize: 12,
            fontWeight: 800,
            cursor: 'pointer',
          }}
        >
          🔗 Copy Link
        </button>

        {props.isVideoMedia && (
          <a
            href={
              props.kind === 'podcast'
                ? `/api/v1/media/watermark?podcastId=${encodeURIComponent(props.itemId)}&download=1`
                : `/api/v1/media/watermark?videoId=${encodeURIComponent(props.itemId)}&download=1`
            }
            download={`VibeLoop-@${props.creatorUsername}-${props.itemId}.mp4`}
            style={{
              padding: '7px 12px',
              borderRadius: 999,
              border: '1px solid #343C56',
              background: '#20263A',
              color: '#5EEAD4',
              fontSize: 12,
              fontWeight: 800,
              textDecoration: 'none',
            }}
          >
            ⬇ Download Watermarked MP4
          </a>
        )}
      </div>

      {/* Interactive Comments Section */}
      <div
        style={{
          padding: 16,
          borderRadius: 16,
          background: '#141826',
          border: '1px solid #2A3147',
          display: 'flex',
          flexDirection: 'column',
          gap: 10,
        }}
      >
        <div style={{ fontSize: 13.5, fontWeight: 900, color: '#F4F4F5' }}>
          💬 Comments ({comments.length})
        </div>

        <form onSubmit={handleSubmitComment} style={{ display: 'flex', gap: 8, flexWrap: 'wrap' }}>
          {!authenticated && (
            <input
              value={guestName}
              onChange={(e) => setGuestName(e.target.value)}
              placeholder="Your Name"
              style={{
                width: 135,
                padding: '9px 11px',
                borderRadius: 10,
                border: '1px solid #34394C',
                background: '#0E121E',
                color: '#5EEAD4',
                fontSize: 12.5,
                fontWeight: 700,
              }}
            />
          )}
          <input
            value={bodyText}
            onChange={(e) => setBodyText(e.target.value)}
            placeholder="Write a comment..."
            style={{
              flex: 1,
              minWidth: 180,
              padding: '9px 12px',
              borderRadius: 10,
              border: '1px solid #34394C',
              background: '#0E121E',
              color: '#FAFAFA',
              fontSize: 13,
            }}
          />
          <button
            type="submit"
            disabled={posting || !bodyText.trim()}
            style={{
              padding: '9px 16px',
              borderRadius: 10,
              border: 'none',
              background: '#7466F5',
              color: '#FFFFFF',
              fontWeight: 800,
              fontSize: 13,
              cursor: 'pointer',
            }}
          >
            Post
          </button>
        </form>

        {comments.length > 0 && (
          <div style={{ display: 'flex', flexDirection: 'column', gap: 7, maxHeight: 240, overflowY: 'auto' }}>
            {comments.map((c) => (
              <div
                key={c.id}
                style={{
                  padding: '8px 11px',
                  borderRadius: 10,
                  background: '#1C2134',
                  border: '1px solid #2A3147',
                  fontSize: 12.5,
                }}
              >
                <span style={{ fontWeight: 800, color: '#9D95FF', marginRight: 8 }}>
                  @{c.authorUsername}
                </span>
                {c.slideBadge && (
                  <span
                    style={{
                      padding: '1px 6px',
                      borderRadius: 6,
                      background: 'rgba(33, 201, 183, 0.16)',
                      color: '#5EEAD4',
                      fontSize: 10.5,
                      fontWeight: 800,
                      marginRight: 8,
                    }}
                  >
                    📊 {c.slideBadge}
                  </span>
                )}
                <span style={{ color: '#E4E4E7' }}>{c.body}</span>
              </div>
            ))}
          </div>
        )}
      </div>

      <SocialVideoPublisherModal
        context={shareCtx}
        onClose={() => setShareCtx(null)}
        onNotify={notify}
      />
    </div>
  );
}
