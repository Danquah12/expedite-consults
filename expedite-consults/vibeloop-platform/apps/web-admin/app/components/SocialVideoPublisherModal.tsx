'use client';

import React, { useEffect, useState } from 'react';
import { NativeMp4ShareSlot, releaseHungShareIframeEarly } from './NativeMp4ShareSlot';
import {
  bakeVibeLoopBrandedMp4,
  buildClickableCardPdfFile,
  buildShareableWatchUrl,
  cleanPublicConnectLink,
  copyVisualCardImageToClipboard,
  renderVibeLoopShareCardPng,
  type VibeLoopBrandedShareMeta,
} from '@/lib/vibeloop-branded-share';

export type SocialPlatformId =
  | 'connectln'
  | 'whatsapp'
  | 'linkedin'
  | 'facebook'
  | 'instagram'
  | 'messenger';

export interface SocialVideoShareContext {
  platform: SocialPlatformId;
  videoId: string;
  podcastId?: string;
  creatorUsername: string;
  creatorDisplayName?: string;
  headlineTitle?: string;
  subtitleLine?: string;
  descriptionLine?: string;
  badgeLabel?: string;
  durationSec?: number;
  ogCardUrl?: string;
  captionOnly: string;
  publicVideoLink: string;
  dlFileName: string;
  mp4File: File | null;
  mediaUrl: string;
}

const PLATFORM_META: Record<
  SocialPlatformId,
  {
    label: string;
    accent: string;
    webHomeUrl: string;
    supportsDirectApi: boolean;
    tokenHint: string;
    targetIdLabel?: string;
    targetIdPlaceholder?: string;
  }
> = {
  connectln: {
    label: 'ConnectLn',
    accent: '#21C9B7',
    webHomeUrl: 'https://www.connectln.app/connectin',
    supportsDirectApi: true,
    tokenHint:
      'Direct 1-Click Cloud Publishing to your ConnectLn Feed (no token required — connected via shared MongoDB Atlas!).',
  },
  whatsapp: {
    label: 'WhatsApp',
    accent: '#25D366',
    webHomeUrl: 'https://web.whatsapp.com/',
    supportsDirectApi: false,
    tokenHint: '',
  },
  linkedin: {
    label: 'LinkedIn',
    accent: '#0A66C2',
    webHomeUrl: 'https://www.linkedin.com/feed/?shareActive=true',
    supportsDirectApi: true,
    tokenHint:
      'Enter your LinkedIn Profile Handle or Name (or OAuth token) to connect for 1-click sharing with the official ConnectLn + VibeLoop watermark.',
    targetIdLabel: 'Your LinkedIn Profile Name or Handle (optional)',
    targetIdPlaceholder: 'e.g. Kwesi Asiedu or urn:li:person:...',
  },
  facebook: {
    label: 'Facebook',
    accent: '#1877F2',
    webHomeUrl: 'https://www.facebook.com/',
    supportsDirectApi: true,
    tokenHint:
      'Enter your Facebook Profile/Page Name (or Meta token) to connect for 1-click sharing with the official ConnectLn + VibeLoop watermark.',
    targetIdLabel: 'Facebook Page or Profile Name (optional)',
    targetIdPlaceholder: 'e.g. Kwesi Asiedu or Page ID',
  },
  instagram: {
    label: 'Instagram',
    accent: '#E1306C',
    webHomeUrl: 'https://www.instagram.com/',
    supportsDirectApi: true,
    tokenHint:
      'Enter your Instagram @username (or Meta token) to connect for 1-click sharing with the official ConnectLn + VibeLoop watermark.',
    targetIdLabel: 'Instagram @username (optional)',
    targetIdPlaceholder: 'e.g. @kasiedu',
  },
  messenger: {
    label: 'Messenger',
    accent: '#0084FF',
    webHomeUrl: 'https://www.messenger.com/',
    supportsDirectApi: false,
    tokenHint: '',
  },
};

function getClientDeviceId(): string {
  if (typeof window === 'undefined') return 'ssr';
  try {
    let cid = localStorage.getItem('vl_social_client_id');
    if (!cid) {
      cid = `cid-${Math.random().toString(36).slice(2, 10)}-${Date.now().toString(36)}`;
      localStorage.setItem('vl_social_client_id', cid);
    }
    return cid;
  } catch {
    return 'browser-session';
  }
}

export function triggerBrowserFileDownload(file: File) {
  if (typeof document === 'undefined') return;
  const blobUrl = URL.createObjectURL(file);
  const a = document.createElement('a');
  a.href = blobUrl;
  a.download = file.name;
  a.style.display = 'none';
  document.body.appendChild(a);
  a.click();
  document.body.removeChild(a);
  setTimeout(() => URL.revokeObjectURL(blobUrl), 8000);
}

export function saveMp4ToDownloadsSync(
  mp4File: File | null,
  mediaUrl: string,
  dlFileName: string,
  ids?: { videoId?: string; podcastId?: string }
) {
  if (typeof document === 'undefined') return;
  if (mp4File) {
    const blobUrl = URL.createObjectURL(mp4File);
    const a = document.createElement('a');
    a.href = blobUrl;
    a.download = dlFileName;
    a.style.display = 'none';
    document.body.appendChild(a);
    a.click();
    document.body.removeChild(a);
    setTimeout(() => URL.revokeObjectURL(blobUrl), 8000);
    return;
  }
  const isAlreadyWatermarked = mediaUrl && mediaUrl.includes('-vlwm-');
  if (!isAlreadyWatermarked && (ids?.podcastId || ids?.videoId)) {
    const qs = ids.podcastId
      ? `podcastId=${encodeURIComponent(ids.podcastId)}&download=1`
      : `videoId=${encodeURIComponent(ids.videoId || '')}&download=1`;
    const a = document.createElement('a');
    a.href = `/api/v1/media/watermark?${qs}`;
    a.download = dlFileName;
    a.style.display = 'none';
    document.body.appendChild(a);
    a.click();
    document.body.removeChild(a);
    return;
  }
  if (mediaUrl) {
    const dlHref = mediaUrl.includes('.public.blob.vercel-storage.com/')
      ? `${mediaUrl}${mediaUrl.includes('?') ? '&' : '?'}download=1`
      : mediaUrl.startsWith('/api/v1/media/')
      ? `${mediaUrl}${mediaUrl.includes('?') ? '&' : '?'}download=1&name=${encodeURIComponent(dlFileName)}`
      : mediaUrl;
    const a = document.createElement('a');
    a.href = dlHref;
    a.download = dlFileName;
    a.style.display = 'none';
    document.body.appendChild(a);
    a.click();
    document.body.removeChild(a);
  }
}

export function buildShareMetaFromContext(ctx: SocialVideoShareContext): VibeLoopBrandedShareMeta {
  const firstLine = ctx.captionOnly.split('\n')[0]?.trim() || 'VibeLoop Broadcast';
  return {
    title: ctx.headlineTitle || firstLine,
    subtitle: ctx.subtitleLine || 'VIBELOOP OFFICIAL BROADCAST',
    badgeText: ctx.badgeLabel,
    creatorUsername: ctx.creatorUsername || 'vibeloop',
    creatorDisplayName: ctx.creatorDisplayName,
    description: ctx.descriptionLine || ctx.captionOnly,
    publicLink: cleanPublicConnectLink(ctx.publicVideoLink),
    durationSec: ctx.durationSec,
    ogCardUrl: ctx.ogCardUrl,
  };
}

export function buildDesktopPlatformComposerUrl(
  platform: SocialPlatformId,
  _captionOnly: string,
  publicVideoLink: string
): string {
  const cleanUrl = cleanPublicConnectLink(publicVideoLink);
  if (platform === 'connectln') {
    return `https://www.connectln.app/connectin`;
  }
  if (platform === 'whatsapp') {
    return `https://api.whatsapp.com/send/?text=${encodeURIComponent(cleanUrl)}&type=custom_url&app_absent=0`;
  }
  if (platform === 'linkedin') {
    return `https://www.linkedin.com/sharing/share-offsite/?url=${encodeURIComponent(cleanUrl)}`;
  }
  if (platform === 'facebook') {
    return `https://www.facebook.com/sharer/sharer.php?u=${encodeURIComponent(cleanUrl)}`;
  }
  return PLATFORM_META[platform]?.webHomeUrl || 'https://web.whatsapp.com/';
}

/**
 * Copies the 1080x1080 BIG SQUARE VibeLoop Card PNG to the clipboard immediately inside user click
 * AND pre-warms the server portrait Big Square Card!
 */
export function launchDesktopSocialVideoFlow(ctx: SocialVideoShareContext) {
  releaseHungShareIframeEarly(true);
  // For podcasts, share the actual podcast MP4 video (never copy a static card image to clipboard!)
  if (ctx.podcastId) {
    return;
  }
  const cleanLink = cleanPublicConnectLink(ctx.publicVideoLink);
  const shareMeta = buildShareMetaFromContext(ctx);
  const cardName = `VibeLoop-Square-Card-@${ctx.creatorUsername}-${ctx.podcastId || ctx.videoId || 'share'}`;

  renderVibeLoopShareCardPng({ ...shareMeta, ogCardUrl: undefined }, cardName).then((instantRes) => {
    if (instantRes?.blob) {
      copyVisualCardImageToClipboard(instantRes.blob, cleanLink).catch(() => {});
    }
  });

  if (shareMeta.ogCardUrl) {
    renderVibeLoopShareCardPng(shareMeta, cardName).then((serverRes) => {
      if (serverRes?.blob) {
        copyVisualCardImageToClipboard(serverRes.blob, cleanLink).catch(() => {});
      }
      if (ctx.platform === 'instagram' && serverRes?.file) {
        triggerBrowserFileDownload(serverRes.file);
      }
    });
  } else if (ctx.platform === 'instagram') {
    renderVibeLoopShareCardPng(shareMeta, cardName).then((res) => {
      if (res?.file) triggerBrowserFileDownload(res.file);
    });
  }
}

export function openCleanPlatformWebWindow(platform: SocialPlatformId, publicVideoLink?: string) {
  if (typeof window === 'undefined') return;
  const url = publicVideoLink
    ? buildDesktopPlatformComposerUrl(platform, '', publicVideoLink)
    : PLATFORM_META[platform]?.webHomeUrl || 'https://web.whatsapp.com/';
  const isMob =
    typeof navigator !== 'undefined' && /Android|iPhone|iPad|iPod/i.test(navigator.userAgent || '');
  if (isMob) {
    window.open(url, '_blank', 'noopener,noreferrer');
    return;
  }
  const g = window as any;
  g.__vlPlatformPopups = g.__vlPlatformPopups || {};
  const existing = g.__vlPlatformPopups[platform] as Window | undefined;
  if (existing && !existing.closed && !publicVideoLink) {
    try {
      existing.focus();
      return;
    } catch {}
  }

  const popW = Math.min(860, Math.max(580, Math.floor((window.screen?.availWidth || 1360) * 0.56)));
  const popH = Math.min(880, Math.max(660, (window.screen?.availHeight || 900) - 60));
  const popLeft = Math.max(420, (window.screen?.availWidth || 1360) - popW - 18);
  const popTop = 32;
  const features = `popup=yes,width=${popW},height=${popH},left=${popLeft},top=${popTop},resizable=yes,scrollbars=yes`;
  const winName = `vl_${platform}_${Date.now()}`;
  const opened = window.open(url, winName, features);
  if (opened) {
    g.__vlPlatformPopups[platform] = opened;
    try {
      opened.focus();
    } catch {}
  } else {
    window.open(url, '_blank', 'noopener,noreferrer');
  }
}

export function SocialVideoPublisherModal({
  context,
  onClose,
  onNotify,
}: {
  context: SocialVideoShareContext | null;
  onClose: () => void;
  onNotify?: (msg: string) => void;
}) {
  const [connections, setConnections] = useState<
    Record<string, { connected: boolean; displayName?: string; targetId?: string }>
  >({
    connectln: {
      connected: true,
      displayName: 'ConnectLn 360 Cloud Feed',
      targetId: 'connectln-feed',
    },
  });
  const [showConnectForm, setShowConnectForm] = useState(false);
  const [tokenInput, setTokenInput] = useState('');
  const [targetIdInput, setTargetIdInput] = useState('');
  const [savingConn, setSavingConn] = useState(false);
  const [publishingApi, setPublishingApi] = useState(false);
  const [publishedResult, setPublishedResult] = useState<{ postUrl: string } | null>(null);
  const [apiError, setApiError] = useState<string | null>(null);

  const [cardPreviewDataUrl, setCardPreviewDataUrl] = useState<string | null>(null);
  const [cardPngFile, setCardPngFile] = useState<File | null>(null);
  const [clickablePdfFile, setClickablePdfFile] = useState<File | null>(null);
  const [activeMp4File, setActiveMp4File] = useState<File | null>(null);
  const [mp4ObjectUrl, setMp4ObjectUrl] = useState<string | null>(null);
  const [loadingPodcastMp4, setLoadingPodcastMp4] = useState<boolean>(false);
  const [bakingBrandedMp4, setBakingBrandedMp4] = useState(false);
  const [bakePct, setBakePct] = useState(0);

  useEffect(() => {
    if (!activeMp4File) {
      setMp4ObjectUrl(null);
      return;
    }
    const u = URL.createObjectURL(activeMp4File);
    setMp4ObjectUrl(u);
    return () => URL.revokeObjectURL(u);
  }, [activeMp4File]);

  useEffect(() => {
    if (!context) return;
    setPublishedResult(null);
    setApiError(null);
    setShowConnectForm(false);
    setCardPreviewDataUrl(null);
    setCardPngFile(null);
    setClickablePdfFile(null);
    setActiveMp4File(context.mp4File || null);
    setLoadingPodcastMp4(Boolean(context.podcastId && !context.mp4File));
    setBakingBrandedMp4(false);
    setBakePct(0);

    let alive = true;
    const isPodcast = Boolean(context.podcastId);
    const meta = buildShareMetaFromContext(context);
    const cardBaseName = `VibeLoop-Card-@${context.creatorUsername}-${
      context.podcastId || context.videoId || 'share'
    }`;

    // Skip generating cards for podcasts — podcasts share the actual podcast MP4 video!
    if (!isPodcast) {
      renderVibeLoopShareCardPng({ ...meta, ogCardUrl: undefined }, cardBaseName).then(async (instantOut) => {
        if (!alive || !instantOut) return;
        setCardPreviewDataUrl((prev) => prev || instantOut.dataUrl);
        setCardPngFile((prev) => prev || instantOut.file);
        const pdf = await buildClickableCardPdfFile(
          instantOut.dataUrl,
          meta.publicLink,
          `VibeLoop-Clickable-Card-@${context.creatorUsername}-${context.podcastId || context.videoId || 'share'}`
        );
        if (alive && pdf) setClickablePdfFile((prev) => prev || pdf);
      });

      if (meta.ogCardUrl) {
        renderVibeLoopShareCardPng(meta, cardBaseName).then(async (out) => {
          if (!alive || !out) return;
          setCardPreviewDataUrl(out.dataUrl);
          setCardPngFile(out.file);
          const pdf = await buildClickableCardPdfFile(
            out.dataUrl,
            meta.publicLink,
            `VibeLoop-Clickable-Card-@${context.creatorUsername}-${context.podcastId || context.videoId || 'share'}`
          );
          if (alive && pdf) setClickablePdfFile(pdf);
        });
      }
    }

    // 3. Ensure activeMp4File is ready immediately (loads raw mediaUrl right away + upgrades to watermarked if available)
    if (!context.mp4File && context.mediaUrl && !context.mediaUrl.startsWith('/api/v1/media/watermark')) {
      fetch(context.mediaUrl)
        .then((r) => (r.ok ? r.blob() : null))
        .then((b) => {
          if (!alive || !b || b.size === 0 || b.size > 49.5 * 1024 * 1024) return;
          setActiveMp4File((prev) =>
            prev || new File([b], context.dlFileName, { type: 'video/mp4', lastModified: Date.now() })
          );
          setLoadingPodcastMp4(false);
        })
        .catch(() => {});
    }

    if (context.podcastId || context.videoId) {
      fetch('/api/v1/media/watermark', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          videoId: context.videoId || undefined,
          podcastId: context.podcastId || undefined,
        }),
      })
        .then((r) => (r.ok ? r.json() : null))
        .then(async (wmData) => {
          if (!alive || !wmData?.shareMp4Url) return;
          const r2 = await fetch(wmData.shareMp4Url);
          if (!alive || !r2.ok) return;
          const b = await r2.blob();
          if (!alive || b.size === 0 || b.size > 49.5 * 1024 * 1024) return;
          setActiveMp4File(
            new File([b], context.dlFileName, { type: 'video/mp4', lastModified: Date.now() })
          );
        })
        .catch(() => {})
        .finally(() => {
          if (alive) setLoadingPodcastMp4(false);
        });
    }

    return () => {
      alive = false;
    };
  }, [context]);

  useEffect(() => {
    if (!context) return;
    fetch('/api/v1/social/publish', {
      headers: { 'x-vl-client-id': getClientDeviceId() },
    })
      .then((r) => r.json())
      .then((d) => {
        if (d?.connections) setConnections(d.connections);
      })
      .catch(() => {});
  }, [context]);

  if (!context) return null;

  const meta = PLATFORM_META[context.platform];
  const conn =
    connections[context.platform] ||
    (context.platform === 'connectln'
      ? { connected: true, displayName: 'ConnectLn 360 Cloud Feed', targetId: 'connectln-feed' }
      : undefined);
  const isConnected = context.platform === 'connectln' || Boolean(conn?.connected);
  const cleanConnectUrl = cleanPublicConnectLink(context.publicVideoLink);
  const shareableWatchUrl = buildShareableWatchUrl(context.publicVideoLink);

  const handleBakeAndDownloadBrandedMp4 = async () => {
    if ((!context.mediaUrl && !context.podcastId && !context.videoId) || bakingBrandedMp4) return;
    setBakingBrandedMp4(true);
    setBakePct(18);
    onNotify?.('🎬 Preparing Official VibeLoop Logo Watermarked MP4 video...');

    if (context.podcastId || context.videoId) {
      try {
        const wmRes = await fetch('/api/v1/media/watermark', {
          method: 'POST',
          headers: { 'Content-Type': 'application/json' },
          body: JSON.stringify({
            videoId: context.videoId || undefined,
            podcastId: context.podcastId || undefined,
          }),
        });
        if (wmRes.ok) {
          const wmJson = await wmRes.json();
          if (wmJson?.shareMp4Url) {
            setBakePct(78);
            const binRes = await fetch(wmJson.shareMp4Url);
            if (binRes.ok) {
              const b = await binRes.blob();
              const wmFile = new File([b], context.dlFileName, {
                type: 'video/mp4',
                lastModified: Date.now(),
              });
              setActiveMp4File(wmFile);
              setBakingBrandedMp4(false);
              setBakePct(100);
              triggerBrowserFileDownload(wmFile);
              onNotify?.(`✓ Official VibeLoop-Watermarked MP4 ("${wmFile.name}") downloaded!`);
              return;
            }
          }
        }
      } catch {}
    }

    const shareMeta = buildShareMetaFromContext(context);
    const brandedFile = await bakeVibeLoopBrandedMp4({
      mediaUrl: context.mediaUrl,
      meta: shareMeta,
      dlFileName: context.dlFileName,
      onProgress: (p) => setBakePct(p),
    });
    setBakingBrandedMp4(false);
    if (brandedFile) {
      setActiveMp4File(brandedFile);
      triggerBrowserFileDownload(brandedFile);
      onNotify?.(`✓ Official VibeLoop-Watermarked MP4 ("${brandedFile.name}") downloaded!`);
    } else {
      saveMp4ToDownloadsSync(activeMp4File, context.mediaUrl, context.dlFileName, {
        videoId: context.videoId,
        podcastId: context.podcastId,
      });
      onNotify?.(`Saved "${context.dlFileName}" to Downloads!`);
    }
  };

  const handleSaveToken = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!tokenInput.trim()) return;
    setSavingConn(true);
    setApiError(null);
    try {
      const res = await fetch('/api/v1/social/publish', {
        method: 'POST',
        headers: {
          'Content-Type': 'application/json',
          'x-vl-client-id': getClientDeviceId(),
        },
        body: JSON.stringify({
          action: 'save_connection',
          platform: context.platform,
          accessToken: tokenInput.trim(),
          targetId: targetIdInput.trim(),
        }),
      });
      const data = await res.json();
      if (!res.ok) {
        setApiError(data.error || 'Could not validate token.');
      } else {
        setConnections((prev) => ({ ...prev, [context.platform]: data.connection }));
        setTokenInput('');
        setShowConnectForm(false);
        onNotify?.(`Connected ${meta.label} (${data.connection?.displayName}) for 1-click MP4 publishing!`);
      }
    } catch {
      setApiError('Network error while connecting account.');
    } finally {
      setSavingConn(false);
    }
  };

  const handleDirectApiPublish = async () => {
    setPublishingApi(true);
    setApiError(null);
    setPublishedResult(null);
    try {
      const res = await fetch('/api/v1/social/publish', {
        method: 'POST',
        headers: {
          'Content-Type': 'application/json',
          'x-vl-client-id': getClientDeviceId(),
        },
        body: JSON.stringify({
          action: 'publish_video',
          platform: context.platform,
          videoId: context.videoId,
          podcastId: context.podcastId || '',
          caption: cleanConnectUrl,
          mediaUrl: context.mediaUrl,
        }),
      });
      const data = await res.json();
      if (!res.ok) {
        setApiError(data.error || `Failed to publish video to ${meta.label}.`);
      } else {
        setPublishedResult({ postUrl: data.postUrl });
        onNotify?.(`🎉 Published native MP4 video directly to ${meta.label}!`);
      }
    } catch {
      setApiError(`Network error while uploading MP4 to ${meta.label}.`);
    } finally {
      setPublishingApi(false);
    }
  };

  const handleModalClose = () => {
    releaseHungShareIframeEarly(true);
    onClose();
  };

  return (
    <div
      onClick={handleModalClose}
      style={{
        position: 'fixed',
        inset: 0,
        zIndex: 1200,
        background: 'rgba(6, 8, 15, 0.78)',
        backdropFilter: 'blur(7px)',
        display: 'flex',
        alignItems: 'center',
        justifyContent: 'center',
        padding: '16px 20px',
      }}
    >
      <div
        onClick={(e) => e.stopPropagation()}
        style={{
          width: '100%',
          maxWidth: 500,
          maxHeight: '94vh',
          overflowY: 'auto',
          borderRadius: 22,
          background: '#131726',
          border: `1.5px solid ${meta.accent}`,
          boxShadow: '0 28px 70px rgba(0, 0, 0, 0.85)',
          padding: 18,
          color: '#FAFAFA',
          display: 'flex',
          flexDirection: 'column',
          gap: 12,
        }}
      >
        {/* Header */}
        <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'flex-start', gap: 10 }}>
          <div>
            <div
              style={{
                display: 'inline-flex',
                alignItems: 'center',
                gap: 6,
                padding: '3px 10px',
                borderRadius: 999,
                background: 'rgba(37, 211, 102, 0.16)',
                border: '1px solid rgba(37, 211, 102, 0.5)',
                color: '#4ADE80',
                fontSize: 11,
                fontWeight: 800,
                marginBottom: 5,
              }}
            >
              {context.podcastId
                ? '🎬 Official VibeLoop-Watermarked Podcast Video (.MP4)'
                : '✓ Big Square VibeLoop Card Ready to Share'}
            </div>
            <h3 style={{ margin: 0, fontSize: 17, fontWeight: 900 }}>
              {context.podcastId
                ? `📲 Share Podcast Video (.MP4) to ${meta.label}`
                : `📲 Share Big Square Card + Clickable Link to ${meta.label}`}
            </h3>
          </div>
          <button
            type="button"
            onClick={handleModalClose}
            style={{
              width: 32,
              height: 32,
              borderRadius: 999,
              border: '1px solid #34394C',
              background: '#24293D',
              color: '#FAFAFA',
              fontWeight: 800,
              cursor: 'pointer',
              flexShrink: 0,
            }}
          >
            ✕
          </button>
        </div>

        {context.podcastId ? (
          <>
            {/* ACTUAL PLAYABLE PODCAST VIDEO (.MP4) PREVIEW */}
            <div
              style={{
                borderRadius: 16,
                overflow: 'hidden',
                border: '2px solid #21C9B7',
                background: '#050811',
                width: '100%',
                boxShadow: '0 14px 36px rgba(0,0,0,0.45)',
              }}
            >
              {mp4ObjectUrl || context.mediaUrl ? (
                <video
                  src={mp4ObjectUrl || context.mediaUrl}
                  controls
                  muted
                  autoPlay
                  loop
                  playsInline
                  style={{
                    width: '100%',
                    maxHeight: 280,
                    display: 'block',
                    background: '#050811',
                    objectFit: 'contain',
                  }}
                />
              ) : null}
            </div>

            {/* PRIMARY PODCAST VIDEO (.MP4) SHARE ACTIONS — NO CARDS! */}
            <div
              style={{
                padding: '13px 14px',
                borderRadius: 14,
                background: 'rgba(33, 201, 183, 0.12)',
                border: '1.5px solid rgba(33, 201, 183, 0.5)',
                display: 'flex',
                flexDirection: 'column',
                gap: 10,
              }}
            >
              <div style={{ fontSize: 12.5, color: '#CCFBF1', fontWeight: 800, lineHeight: 1.45 }}>
                Shares the actual playable{' '}
                <strong style={{ color: '#FFFFFF' }}>
                  VibeLoop-Watermarked Podcast Video (.MP4)
                </strong>{' '}
                {activeMp4File
                  ? `(${(activeMp4File.size / 1048576).toFixed(1)} MB ready)`
                  : loadingPodcastMp4
                  ? '(loading MP4 file…)'
                  : ''}{' '}
                directly to {meta.label}:
              </div>

              {activeMp4File ? (
                <NativeMp4ShareSlot
                  file={activeMp4File}
                  enabled={true}
                  filesOnly={context.platform === 'whatsapp' || context.platform === 'messenger'}
                  title={context.headlineTitle}
                  text={context.captionOnly}
                  clipboardText={context.captionOnly}
                  wrapperStyle={{ display: 'block', width: '100%' }}
                  onShareOpened={({ attempt, fileName }) => {
                    onNotify?.(
                      `🎬 Share #${attempt}: Sharing Podcast Video "${fileName}" — select ${meta.label}!`
                    );
                  }}
                  onFallback={() => {
                    triggerBrowserFileDownload(activeMp4File);
                    openCleanPlatformWebWindow(context.platform);
                    onNotify?.(
                      `Saved Podcast Video "${activeMp4File.name}" + opened ${meta.label} — attach the MP4 video!`
                    );
                  }}
                >
                  <button
                    type="button"
                    onClick={() => {
                      triggerBrowserFileDownload(activeMp4File);
                      openCleanPlatformWebWindow(context.platform);
                      onNotify?.(
                        `Saved Podcast Video "${activeMp4File.name}" + opened ${meta.label} — attach the MP4 video!`
                      );
                    }}
                    style={{
                      width: '100%',
                      padding: '12px 16px',
                      borderRadius: 11,
                      border: 'none',
                      background: meta.accent,
                      color: '#FFFFFF',
                      fontSize: 13.5,
                      fontWeight: 900,
                      cursor: 'pointer',
                      boxShadow: '0 8px 20px rgba(0,0,0,0.35)',
                    }}
                  >
                    📹 Share Podcast Video (.MP4) to {meta.label}
                  </button>
                </NativeMp4ShareSlot>
              ) : (
                <button
                  type="button"
                  disabled={bakingBrandedMp4}
                  onClick={() => {
                    if (activeMp4File) {
                      triggerBrowserFileDownload(activeMp4File);
                    } else {
                      saveMp4ToDownloadsSync(null, context.mediaUrl, context.dlFileName, {
                        podcastId: context.podcastId,
                        videoId: context.videoId,
                      });
                    }
                    openCleanPlatformWebWindow(context.platform, context.publicVideoLink);
                    onNotify?.(
                      `Downloaded "${context.dlFileName}" + opened ${meta.label} — attach the .MP4 video into your chat!`
                    );
                  }}
                  style={{
                    width: '100%',
                    padding: '12px 16px',
                    borderRadius: 11,
                    border: 'none',
                    background: meta.accent,
                    color: '#FFFFFF',
                    fontSize: 13.5,
                    fontWeight: 900,
                    cursor: 'pointer',
                    boxShadow: '0 8px 20px rgba(0,0,0,0.35)',
                  }}
                >
                  📹 Share Podcast Video (.MP4) to {meta.label} Now
                </button>
              )}

              <div style={{ display: 'flex', flexWrap: 'wrap', gap: 8 }}>
                <button
                  type="button"
                  onClick={() => {
                    if (activeMp4File) {
                      triggerBrowserFileDownload(activeMp4File);
                    } else {
                      saveMp4ToDownloadsSync(null, context.mediaUrl, context.dlFileName, {
                        podcastId: context.podcastId,
                      });
                    }
                    openCleanPlatformWebWindow(context.platform);
                    onNotify?.(
                      `Downloaded "${context.dlFileName}" + opened ${meta.label} — drag or attach the .MP4 video into your chat!`
                    );
                  }}
                  style={{
                    flex: 1,
                    minWidth: 200,
                    padding: '9px 12px',
                    borderRadius: 10,
                    border: '1px solid #0A66FF',
                    background: '#0A66FF',
                    color: '#FFFFFF',
                    fontSize: 12,
                    fontWeight: 900,
                    cursor: 'pointer',
                  }}
                >
                  ⬇ Save Podcast MP4 &amp; Open {meta.label} Web
                </button>

                <button
                  type="button"
                  disabled={bakingBrandedMp4}
                  onClick={handleBakeAndDownloadBrandedMp4}
                  style={{
                    padding: '9px 12px',
                    borderRadius: 10,
                    border: '1px solid #34394C',
                    background: '#24293D',
                    color: '#FAFAFA',
                    fontSize: 11.5,
                    fontWeight: 800,
                    cursor: bakingBrandedMp4 ? 'wait' : 'pointer',
                  }}
                >
                  ⬇ Download MP4
                </button>
              </div>
            </div>
          </>
        ) : (
          <>
        {/* LIVE CLICKABLE 1080x1080 BIG SQUARE VIBELOOP CARD PREVIEW */}
        <a
          href={cleanConnectUrl}
          target="_blank"
          rel="noopener noreferrer"
          title={`Click anywhere on this card to open ${cleanConnectUrl}`}
          style={{
            position: 'relative',
            display: 'block',
            flexShrink: 0,
            borderRadius: 16,
            overflow: 'hidden',
            border: '2px solid #0A66FF',
            background: '#FFFFFF',
            maxWidth: 350,
            width: '100%',
            alignSelf: 'center',
            boxShadow: '0 14px 36px rgba(0,0,0,0.45)',
            textDecoration: 'none',
            cursor: 'pointer',
          }}
        >
          {cardPreviewDataUrl ? (
            <img
              src={cardPreviewDataUrl}
              alt="Big Square VibeLoop Broadcast Card"
              style={{ width: '100%', height: 'auto', aspectRatio: '1 / 1', display: 'block' }}
            />
          ) : null}
        </a>

        {/* PRIMARY SHARE ACTIONS: BIG SQUARE CARD + CLICKABLE LINK */}
        <div
          style={{
            padding: '12px 14px',
            borderRadius: 14,
            background: 'rgba(10, 102, 255, 0.12)',
            border: '1px solid rgba(10, 102, 255, 0.45)',
            display: 'flex',
            flexDirection: 'column',
            gap: 9,
          }}
        >
          <div style={{ fontSize: 12, color: '#DBEAFE', fontWeight: 800, lineHeight: 1.45 }}>
            An image can&apos;t hold a clickable link, so send in 2 quick steps — the link lands right under the card:
          </div>

          {/* STEP 1: Big Square Card image only */}
          {cardPngFile && (
            <NativeMp4ShareSlot
              file={cardPngFile}
              enabled={true}
              filesOnly={true}
              wrapperStyle={{ display: 'block', width: '100%' }}
              onShareOpened={({ attempt }) => {
                onNotify?.(
                  `Step 1 (share #${attempt}): pick the chat and send the card — then press Step 2 to send the clickable link under it.`
                );
              }}
              onFallback={() => {
                copyVisualCardImageToClipboard(cardPngFile, cleanConnectUrl).catch(() => {});
                openCleanPlatformWebWindow(context.platform, context.publicVideoLink);
                onNotify?.(
                  `Opened ${meta.label} with Link pre-filled — press Ctrl+V then Enter to attach the Big Square Card + Clickable Link together!`
                );
              }}
            >
              <button
                type="button"
                onClick={() => {
                  copyVisualCardImageToClipboard(cardPngFile, cleanConnectUrl).catch(() => {});
                  openCleanPlatformWebWindow(context.platform, context.publicVideoLink);
                  onNotify?.(
                    `Opened ${meta.label} with Link pre-filled — press Ctrl+V then Enter to attach the Big Square Card + Clickable Link together!`
                  );
                }}
                style={{
                  width: '100%',
                  padding: '11px 16px',
                  borderRadius: 11,
                  border: 'none',
                  background: meta.accent,
                  color: '#FFFFFF',
                  fontSize: 13,
                  fontWeight: 900,
                  cursor: 'pointer',
                  boxShadow: '0 8px 20px rgba(0,0,0,0.35)',
                }}
              >
                ① Send Big Square Card to {meta.label}
              </button>
            </NativeMp4ShareSlot>
          )}

          {/* STEP 2: Real clickable link as its own message, directly under the card */}
          <NativeMp4ShareSlot
            shareUrlOnly={cleanConnectUrl}
            enabled={true}
            clipboardText={cleanConnectUrl}
            wrapperStyle={{ display: 'block', width: '100%' }}
            onShareOpened={() => {
              onNotify?.(`Step 2: send the link to the same chat — tap it to open ${cleanConnectUrl}`);
            }}
            onFallback={() => {
              navigator.clipboard?.writeText(cleanConnectUrl).catch(() => {});
              openCleanPlatformWebWindow(context.platform, context.publicVideoLink);
              onNotify?.('Link pre-filled in the message box — pick the chat and press Enter to send the clickable link.');
            }}
          >
            <button
              type="button"
              onClick={() => {
                navigator.clipboard?.writeText(cleanConnectUrl).catch(() => {});
                openCleanPlatformWebWindow(context.platform, context.publicVideoLink);
                onNotify?.('Link pre-filled in the message box — pick the chat and press Enter to send the clickable link.');
              }}
              style={{
                width: '100%',
                padding: '11px 16px',
                borderRadius: 11,
                border: '1.5px solid #DFB063',
                background: '#DFB063',
                color: '#08101E',
                fontSize: 13,
                fontWeight: 900,
                cursor: 'pointer',
              }}
            >
              ② Send Clickable Link (tap to open) to {meta.label}
            </button>
          </NativeMp4ShareSlot>

          {/* 2. Guaranteed 1-Bubble Big Square Card + Clickable Link on WhatsApp Web / Social Web */}
          <button
            type="button"
            onClick={() => {
              if (cardPngFile) {
                copyVisualCardImageToClipboard(cardPngFile, cleanConnectUrl).catch(() => {});
              }
              openCleanPlatformWebWindow(context.platform, context.publicVideoLink);
              onNotify?.(
                context.platform === 'whatsapp'
                  ? '💬 In WhatsApp Web: select chat → press Ctrl+V → press Enter! (Attaches Big Square Card WITH Clickable Link underneath!)'
                  : `Opened ${meta.label} — press Ctrl+V to paste the Big Square Card!`
              );
            }}
            style={{
              width: '100%',
              padding: '10px 14px',
              borderRadius: 10,
              border: '1px solid #0A66FF',
              background: '#0A66FF',
              color: '#FFFFFF',
              fontSize: 12.2,
              fontWeight: 900,
              cursor: 'pointer',
            }}
          >
            {context.platform === 'whatsapp'
              ? '💬 WhatsApp Web: Send Big Card + Clickable Link (Press Ctrl+V → Enter)'
              : `↗ Open ${meta.label} Web with Big Card + Link`}
          </button>

          {/* 3. Interactive Clickable PDF Card (100% Clickable Surface even inside WhatsApp Desktop!) + Copy Helpers */}
          <div style={{ display: 'flex', flexWrap: 'wrap', gap: 8 }}>
            {clickablePdfFile && (
              <NativeMp4ShareSlot
                file={clickablePdfFile}
                enabled={true}
                filesOnly={false}
                text={cleanConnectUrl}
                clipboardText={cleanConnectUrl}
                wrapperStyle={{ display: 'inline-flex', flex: 1 }}
                onShareOpened={({ attempt }) => {
                  onNotify?.(
                    `Share #${attempt}: Sending Interactive Clickable PDF Card — tapping ANYWHERE on this card opens ${cleanConnectUrl}!`
                  );
                }}
                onFallback={() => {
                  triggerBrowserFileDownload(clickablePdfFile);
                  onNotify?.(
                    `Downloaded "${clickablePdfFile.name}" — clicking ANYWHERE on this card opens ${cleanConnectUrl}!`
                  );
                }}
              >
                <button
                  type="button"
                  onClick={() => {
                    triggerBrowserFileDownload(clickablePdfFile);
                    onNotify?.(
                      `Downloaded "${clickablePdfFile.name}" — clicking ANYWHERE on this card opens ${cleanConnectUrl}!`
                    );
                  }}
                  style={{
                    width: '100%',
                    padding: '9px 12px',
                    borderRadius: 10,
                    border: '1px solid rgba(223, 176, 99, 0.65)',
                    background: '#24293D',
                    color: '#FDE68A',
                    fontSize: 11.5,
                    fontWeight: 900,
                    cursor: 'pointer',
                  }}
                >
                  📄 Share Clickable PDF Card
                </button>
              </NativeMp4ShareSlot>
            )}

            {cardPngFile && (
              <button
                type="button"
                onClick={async () => {
                  await copyVisualCardImageToClipboard(cardPngFile, cleanConnectUrl);
                  onNotify?.(
                    '🖼️ Big Square Card Image copied! Press Ctrl+V in your chat!'
                  );
                }}
                style={{
                  padding: '9px 11px',
                  borderRadius: 10,
                  border: '1px solid #3B82F6',
                  background: '#1E293B',
                  color: '#E0F2FE',
                  fontSize: 11.5,
                  fontWeight: 800,
                  cursor: 'pointer',
                }}
              >
                📋 Copy Card
              </button>
            )}

            <button
              type="button"
              onClick={() => {
                navigator.clipboard?.writeText(cleanConnectUrl).catch(() => {});
                onNotify?.(`🔗 Clickable link copied: ${cleanConnectUrl}`);
              }}
              style={{
                padding: '9px 11px',
                borderRadius: 10,
                border: '1px solid #34394C',
                background: '#24293D',
                color: '#86EFAC',
                fontSize: 11.5,
                fontWeight: 800,
                cursor: 'pointer',
              }}
            >
              🔗 Copy Link
            </button>
          </div>
        </div>

        {/* OPTIONAL STEP 2: Playable Official VibeLoop-Watermarked MP4 Video + Clickable Link */}
        {(context.mediaUrl || context.podcastId || context.videoId) && (
          <div
            style={{
              padding: '11px 14px',
              borderRadius: 14,
              background: '#0E1220',
              border: '1px solid #2A324B',
              display: 'flex',
              flexDirection: 'column',
              gap: 8,
            }}
          >
            <div style={{ fontSize: 12, fontWeight: 900, color: '#5EEAD4' }}>
              🎬 Or Share the Playable VibeLoop-Watermarked MP4 Video + Link
            </div>

            <div style={{ display: 'flex', flexWrap: 'wrap', gap: 8 }}>
              <button
                type="button"
                disabled={bakingBrandedMp4}
                onClick={handleBakeAndDownloadBrandedMp4}
                style={{
                  padding: '8px 13px',
                  borderRadius: 10,
                  border: 'none',
                  background: 'linear-gradient(135deg, #7466F5 0%, #21C9B7 100%)',
                  color: '#FFFFFF',
                  fontSize: 11.8,
                  fontWeight: 900,
                  cursor: bakingBrandedMp4 ? 'wait' : 'pointer',
                }}
              >
                {bakingBrandedMp4
                  ? `⏳ Preparing Watermarked MP4 (${bakePct}%)…`
                  : '⬇ Download Watermarked MP4'}
              </button>

              {activeMp4File && (
                <NativeMp4ShareSlot
                  file={activeMp4File}
                  enabled={true}
                  filesOnly={false}
                  text={cleanConnectUrl}
                  clipboardText={cleanConnectUrl}
                  wrapperStyle={{ display: 'inline-flex' }}
                  onShareOpened={({ attempt, fileName }) => {
                    onNotify?.(
                      `Share #${attempt}: Sharing Watermarked MP4 "${fileName}" + link (${cleanConnectUrl})!`
                    );
                  }}
                  onFallback={() => {
                    triggerBrowserFileDownload(activeMp4File);
                    openCleanPlatformWebWindow(context.platform, context.publicVideoLink);
                    onNotify?.(
                      `Saved Watermarked MP4 "${activeMp4File.name}" + opened ${meta.label}!`
                    );
                  }}
                >
                  <button
                    type="button"
                    onClick={() => {
                      triggerBrowserFileDownload(activeMp4File);
                      openCleanPlatformWebWindow(context.platform, context.publicVideoLink);
                    }}
                    style={{
                      padding: '8px 13px',
                      borderRadius: 10,
                      border: '1px solid rgba(33, 201, 183, 0.5)',
                      background: 'rgba(33, 201, 183, 0.14)',
                      color: '#5EEAD4',
                      fontSize: 11.8,
                      fontWeight: 800,
                      cursor: 'pointer',
                    }}
                  >
                    📹 Send Watermarked MP4 + Link
                  </button>
                </NativeMp4ShareSlot>
              )}
            </div>
          </div>
        )}
          </>
        )}

        {/* Option 3: Direct API Publish (LinkedIn / Facebook / Instagram) */}
        {meta.supportsDirectApi && (
          <div
            style={{
              padding: '11px 14px',
              borderRadius: 14,
              background: '#10131D',
              border: '1px solid #2C3144',
              display: 'flex',
              flexDirection: 'column',
              gap: 8,
            }}
          >
            <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', gap: 8 }}>
              <span style={{ fontSize: 12, fontWeight: 800, color: '#F4F4F5' }}>
                ⚡ 1-Click Direct {meta.label} Video API
              </span>
              {isConnected ? (
                <span style={{ fontSize: 11, color: '#4ADE80', fontWeight: 800 }}>
                  ● Connected ({conn?.displayName})
                </span>
              ) : (
                <button
                  type="button"
                  onClick={() => setShowConnectForm((v) => !v)}
                  style={{
                    background: 'none',
                    border: 'none',
                    color: '#9D95FF',
                    fontSize: 11.5,
                    fontWeight: 800,
                    cursor: 'pointer',
                    padding: 0,
                  }}
                >
                  {showConnectForm ? 'Hide Setup' : 'Connect Account →'}
                </button>
              )}
            </div>

            {isConnected ? (
              <div style={{ display: 'flex', flexDirection: 'column', gap: 8 }}>
                <button
                  type="button"
                  disabled={publishingApi}
                  onClick={handleDirectApiPublish}
                  style={{
                    width: '100%',
                    padding: '10px 14px',
                    borderRadius: 10,
                    border: 'none',
                    background: 'linear-gradient(135deg, #25D366 0%, #128C7E 100%)',
                    color: '#06130B',
                    fontSize: 12.5,
                    fontWeight: 900,
                    cursor: publishingApi ? 'wait' : 'pointer',
                  }}
                >
                  {publishingApi
                    ? `⏳ Uploading Native MP4 Video to ${meta.label}...`
                    : `🚀 Publish Native MP4 Video Directly to ${meta.label} Now`}
                </button>
                <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center' }}>
                  <span style={{ fontSize: 10.5, color: '#94A3B8' }}>
                    Uploads watermarked .mp4 directly to {meta.label}.
                  </span>
                  <button
                    type="button"
                    onClick={async () => {
                      await fetch('/api/v1/social/publish', {
                        method: 'POST',
                        headers: {
                          'Content-Type': 'application/json',
                          'x-vl-client-id': getClientDeviceId(),
                        },
                        body: JSON.stringify({ action: 'disconnect', platform: context.platform }),
                      });
                      setConnections((prev) => ({
                        ...prev,
                        [context.platform]: { connected: false },
                      }));
                    }}
                    style={{
                      background: 'none',
                      border: 'none',
                      color: '#FB7185',
                      fontSize: 10.5,
                      fontWeight: 700,
                      cursor: 'pointer',
                    }}
                  >
                    Disconnect
                  </button>
                </div>
              </div>
            ) : showConnectForm ? (
              <form onSubmit={handleSaveToken} style={{ display: 'flex', flexDirection: 'column', gap: 8 }}>
                <div style={{ fontSize: 11, color: '#94A3B8', lineHeight: 1.4 }}>{meta.tokenHint}</div>
                <input
                  type="password"
                  value={tokenInput}
                  onChange={(e) => setTokenInput(e.target.value)}
                  placeholder={`Paste ${meta.label} OAuth Access Token...`}
                  style={{
                    padding: '8px 10px',
                    borderRadius: 8,
                    border: '1px solid #34394C',
                    background: '#171A28',
                    color: '#FAFAFA',
                    fontSize: 12,
                  }}
                />
                {meta.targetIdLabel && (
                  <input
                    value={targetIdInput}
                    onChange={(e) => setTargetIdInput(e.target.value)}
                    placeholder={`${meta.targetIdLabel}: ${meta.targetIdPlaceholder || ''}`}
                    style={{
                      padding: '8px 10px',
                      borderRadius: 8,
                      border: '1px solid #34394C',
                      background: '#171A28',
                      color: '#FAFAFA',
                      fontSize: 11.5,
                    }}
                  />
                )}
                <button
                  type="submit"
                  disabled={savingConn || !tokenInput.trim()}
                  style={{
                    padding: '8px 12px',
                    borderRadius: 8,
                    border: 'none',
                    background: '#7466F5',
                    color: '#FFFFFF',
                    fontSize: 12,
                    fontWeight: 800,
                    cursor: 'pointer',
                  }}
                >
                  {savingConn ? 'Validating Token...' : `Save & Connect ${meta.label}`}
                </button>
              </form>
            ) : null}

            {publishedResult && (
              <div
                style={{
                  padding: '9px 11px',
                  borderRadius: 9,
                  background: 'rgba(37, 211, 102, 0.14)',
                  border: '1px solid rgba(37, 211, 102, 0.45)',
                  fontSize: 12,
                  color: '#86EFAC',
                  fontWeight: 800,
                  display: 'flex',
                  justifyContent: 'space-between',
                  alignItems: 'center',
                }}
              >
                <span>🎉 Native MP4 Video Published!</span>
                <a
                  href={publishedResult.postUrl}
                  target="_blank"
                  rel="noopener noreferrer"
                  style={{ color: '#FFFFFF', textDecoration: 'underline' }}
                >
                  View on {meta.label} ↗
                </a>
              </div>
            )}

            {apiError && (
              <div
                style={{
                  padding: '8px 10px',
                  borderRadius: 8,
                  background: 'rgba(251, 113, 133, 0.12)',
                  border: '1px solid rgba(251, 113, 133, 0.4)',
                  color: '#FDA4AF',
                  fontSize: 11.5,
                }}
              >
                {apiError}
              </div>
            )}
          </div>
        )}
      </div>
    </div>
  );
}
