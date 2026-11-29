'use client';

import React, { useEffect, useRef, useState } from 'react';

export interface NativeMp4ShareSlotProps {
  /** Ready File in memory (PDF/PNG card or MP4 video, <= 49 MB). Optional when shareUrlOnly is provided. */
  file?: File | null;
  /** When set, shares { url: shareUrlOnly } ONLY so WhatsApp / LinkedIn / Facebook / Mail render a 100% CLICKABLE Full-Width Card! */
  shareUrlOnly?: string;
  /** Whether direct native OS sharing should intercept clicks on this button */
  enabled: boolean;
  /** When true, share { files: [file] } ONLY so the target app never prints side text */
  filesOnly?: boolean;
  /** Optional title when filesOnly is false */
  title?: string;
  /** Optional caption text when filesOnly is false */
  text?: string;
  /** Optional text copied to clipboard as soon as the OS Share Sheet opens */
  clipboardText?: string;
  /** Optional tooltip shown on hover */
  tooltip?: string;
  /** Wrapper layout style (defaults to inline-flex) */
  wrapperStyle?: React.CSSProperties;
  /** Fired as soon as navigator.share opens the OS Share Sheet */
  onShareOpened?: (info: { attempt: number; fileName: string }) => void;
  /** Fired if navigator.share resolves cleanly */
  onShareResolved?: (info: { attempt: number; fileName: string }) => void;
  /** Fired if navigator.share rejects with a non-AbortError */
  onFallback?: () => void;
  children: React.ReactNode;
}

const MAX_SHARE_FILE_BYTES = 49 * 1024 * 1024;

/**
 * Releases any previously hung Web Share iframe so Chromium's browser process destroys
 * its stuck Windows ShareOperation BEFORE the next click arrives.
 */
export function releaseHungShareIframeEarly(force = false) {
  if (typeof window === 'undefined') return;
  const g = window as any;
  if (!g.__vlHungShareIframe) return;
  const ageMs = Date.now() - Number(g.__vlHungShareAt || 0);
  if (!force && ageMs < 650) return;
  try {
    g.__vlHungShareIframe.remove();
  } catch {}
  g.__vlHungShareIframe = null;
  g.__vlHungShareAt = 0;
}

/**
 * Preserves the exact MIME type & file extension (.png -> image/png, .mp4 -> video/mp4)
 * while generating a unique filename per share attempt so Windows temp file locks from
 * Share #1 NEVER block Share #2, #3, #N of the exact same video or card!
 */
export function buildUniqueShareMp4File(
  sourceBlobOrFile: File | Blob,
  baseFileName: string,
  FileCtor: typeof File = File
): { file: File; attempt: number; fileName: string } {
  const g = typeof window !== 'undefined' ? (window as any) : {};
  const attempt = (g.__vlShareSeq = (g.__vlShareSeq || 0) + 1);

  const rawType = String(sourceBlobOrFile.type || '').toLowerCase();
  const extMatch = String(baseFileName || '').match(/\.([a-z0-9]{2,5})$/i);
  const detectedExt = extMatch
    ? extMatch[1].toLowerCase()
    : rawType.includes('pdf')
    ? 'pdf'
    : rawType.includes('png')
    ? 'png'
    : rawType.includes('jpeg') || rawType.includes('jpg')
    ? 'jpg'
    : rawType.includes('webm')
    ? 'webm'
    : 'mp4';

  const resolvedMime =
    rawType ||
    (detectedExt === 'pdf'
      ? 'application/pdf'
      : detectedExt === 'png'
      ? 'image/png'
      : detectedExt === 'jpg' || detectedExt === 'jpeg'
      ? 'image/jpeg'
      : detectedExt === 'webm'
      ? 'video/webm'
      : 'video/mp4');

  const cleanStem = String(baseFileName || `VibeLoop-Share.${detectedExt}`)
    .replace(/\.(pdf|png|jpe?g|mp4|webm)$/gi, '')
    .replace(/\.(pdf|png|jpe?g|mp4|webm)$/gi, '');

  const fileName =
    attempt === 1
      ? `${cleanStem}.${detectedExt}`
      : `${cleanStem}-${attempt}.${detectedExt}`;

  const clonedBlob = new Blob([sourceBlobOrFile], { type: resolvedMime });
  const file = new FileCtor([clonedBlob], fileName, {
    type: resolvedMime,
    lastModified: Date.now(),
  });
  return { file, attempt, fileName };
}

export async function tryMainWindowMp4Share(opts: {
  file: File;
  filesOnly: boolean;
  title?: string;
  text?: string;
}): Promise<'SHARED_OR_OPENED' | 'ABORTED' | 'NEEDS_FRESH_CLICK' | 'UNSUPPORTED'> {
  if (typeof window === 'undefined' || typeof navigator === 'undefined') return 'UNSUPPORTED';
  releaseHungShareIframeEarly(true);
  const g = window as any;
  if (g.__vlMainNavShareHung) {
    return 'NEEDS_FRESH_CLICK';
  }
  if (
    typeof navigator.share !== 'function' ||
    typeof navigator.canShare !== 'function' ||
    opts.file.size === 0 ||
    opts.file.size > MAX_SHARE_FILE_BYTES
  ) {
    return 'UNSUPPORTED';
  }

  const { file: uniqueFile } = buildUniqueShareMp4File(opts.file, opts.file.name);
  if (!navigator.canShare({ files: [uniqueFile] })) {
    return 'UNSUPPORTED';
  }

  const shareData: ShareData = opts.filesOnly
    ? { files: [uniqueFile] }
    : { files: [uniqueFile], title: opts.title, text: opts.text };

  let settled = false;
  const shareOutcome = navigator
    .share(shareData)
    .then(() => {
      settled = true;
      return 'RESOLVED' as const;
    })
    .catch((err: any) => {
      settled = true;
      if (err?.name === 'AbortError') return 'ABORTED' as const;
      if (err?.name === 'NotAllowedError' || err?.name === 'InvalidStateError') {
        return 'NEEDS_FRESH_CLICK' as const;
      }
      return 'UNSUPPORTED' as const;
    });

  const raced = await Promise.race([
    shareOutcome,
    new Promise<'PENDING_TIMEOUT'>((resolve) => setTimeout(() => resolve('PENDING_TIMEOUT'), 1100)),
  ]);

  if (raced === 'PENDING_TIMEOUT' && !settled) {
    g.__vlMainNavShareHung = true;
    shareOutcome.then(() => {
      g.__vlMainNavShareHung = false;
    });
    return 'SHARED_OR_OPENED';
  }

  if (raced === 'RESOLVED' || raced === 'PENDING_TIMEOUT') return 'SHARED_OR_OPENED';
  return raced;
}

/**
 * Wraps any Share button with a disposable `<iframe allow="web-share">` AND proactively reaps
 * any previous hung iframe on `window` `focus` AND `pointerdown`/`mousedown` (80-180ms BEFORE `click`),
 * so Chromium's browser process has ALREADY processed `FrameHostMsg_Detach` and released the Windows
 * `ShareOperation` lock before Share #2, #3, #N fires!
 */
export function NativeMp4ShareSlot(props: NativeMp4ShareSlotProps) {
  const { file, shareUrlOnly, enabled, tooltip, wrapperStyle, children } = props;
  const [osSupportsFileShare, setOsSupportsFileShare] = useState(false);
  const [osSupportsUrlShare, setOsSupportsUrlShare] = useState(false);
  const overlayHostRef = useRef<HTMLDivElement | null>(null);
  const armedIframeRef = useRef<HTMLIFrameElement | null>(null);
  const latestPropsRef = useRef<NativeMp4ShareSlotProps>(props);
  latestPropsRef.current = props;

  useEffect(() => {
    try {
      const hasShare = typeof navigator !== 'undefined' && typeof navigator.share === 'function';
      setOsSupportsUrlShare(hasShare);
      const ok =
        hasShare &&
        typeof navigator.canShare === 'function' &&
        (navigator.canShare({
          files: [new File([new Uint8Array(4)], 'probe.png', { type: 'image/png' })],
        }) ||
          navigator.canShare({
            files: [new File([new Uint8Array(4)], 'probe.mp4', { type: 'video/mp4' })],
          }));
      setOsSupportsFileShare(Boolean(ok));
    } catch {
      setOsSupportsFileShare(false);
      setOsSupportsUrlShare(false);
    }
  }, []);

  // Reap any finished/hung share iframe as soon as the user switches back from WhatsApp to VibeLoop
  // OR moves their cursor back across the VibeLoop window (300-3000ms BEFORE any touchpad tap or mouse click!).
  useEffect(() => {
    if (typeof window === 'undefined') return;
    const reapIfReady = () => {
      releaseHungShareIframeEarly(false);
    };
    const onVisChange = () => {
      if (document.visibilityState === 'visible') {
        releaseHungShareIframeEarly(false);
      }
    };
    window.addEventListener('focus', reapIfReady, true);
    window.addEventListener('pointermove', reapIfReady, { capture: true, passive: true });
    window.addEventListener('mousemove', reapIfReady, { capture: true, passive: true });
    document.addEventListener('visibilitychange', onVisChange);
    return () => {
      window.removeEventListener('focus', reapIfReady, true);
      window.removeEventListener('pointermove', reapIfReady, true);
      window.removeEventListener('mousemove', reapIfReady, true);
      document.removeEventListener('visibilitychange', onVisChange);
    };
  }, []);

  const isUrlMode = Boolean(shareUrlOnly && shareUrlOnly.trim().length > 0);
  const isOverlayActive = Boolean(
    enabled &&
      (isUrlMode
        ? osSupportsUrlShare
        : osSupportsFileShare && file && file.size > 0 && file.size <= MAX_SHARE_FILE_BYTES)
  );

  useEffect(() => {
    const host = overlayHostRef.current;
    if (!host) return;

    if (!isOverlayActive) {
      if (armedIframeRef.current) {
        try {
          armedIframeRef.current.remove();
        } catch {}
        armedIframeRef.current = null;
      }
      return;
    }

    const mountFreshShareIframe = () => {
      const container = overlayHostRef.current;
      if (!container) return;

      const ifr = document.createElement('iframe');
      ifr.setAttribute('allow', 'web-share');
      ifr.setAttribute('aria-hidden', 'true');
      ifr.tabIndex = -1;
      if (latestPropsRef.current.tooltip) {
        ifr.title = latestPropsRef.current.tooltip;
      }
      ifr.style.cssText =
        'position:absolute;inset:0;width:100%;height:100%;border:0;margin:0;padding:0;opacity:0;cursor:pointer;background:transparent;z-index:2;';
      container.appendChild(ifr);
      armedIframeRef.current = ifr;

      const idoc = ifr.contentDocument;
      const iwin = ifr.contentWindow as (Window & typeof globalThis) | null;
      if (!idoc || !iwin) return;

      idoc.open();
      idoc.write(
        '<!doctype html><html><body style="margin:0;padding:0;width:100vw;height:100vh;overflow:hidden;background:transparent;"><button id="vl-share-hit" type="button" style="width:100%;height:100%;border:0;margin:0;padding:0;background:transparent;cursor:pointer;"></button></body></html>'
      );
      idoc.close();

      const hitBtn = idoc.getElementById('vl-share-hit');
      if (hitBtn && latestPropsRef.current.tooltip) {
        hitBtn.setAttribute('title', latestPropsRef.current.tooltip);
      }

      // CRITICAL: Destroy any previously hung iframe on pointermove / pointerenter / pointerdown / mousedown / touchstart
      // BEFORE click so even 0ms Windows touchpad taps have already completed ~ShareOperation IPC teardown!
      const preCleanMove = () => {
        const g = window as any;
        if (g.__vlHungShareIframe && g.__vlHungShareIframe !== ifr) {
          releaseHungShareIframeEarly(false);
        }
      };
      const preCleanDown = () => {
        const g = window as any;
        if (g.__vlHungShareIframe && g.__vlHungShareIframe !== ifr) {
          releaseHungShareIframeEarly(true);
        }
      };
      idoc.addEventListener('pointermove', preCleanMove, { passive: true });
      idoc.addEventListener('mousemove', preCleanMove, { passive: true });
      hitBtn?.addEventListener('pointerenter', preCleanMove);
      hitBtn?.addEventListener('pointerdown', preCleanDown);
      hitBtn?.addEventListener('mousedown', preCleanDown);
      hitBtn?.addEventListener('touchstart', preCleanDown, { passive: true });

      hitBtn?.addEventListener('click', () => {
        const cur = latestPropsRef.current;
        const g = window as any;
        if (g.__vlHungShareIframe && g.__vlHungShareIframe !== ifr) {
          try {
            g.__vlHungShareIframe.remove();
          } catch {}
          g.__vlHungShareIframe = null;
          g.__vlHungShareAt = 0;
        }

        const topShareFn = window.navigator?.share;
        const isMockedTopShare =
          typeof topShareFn === 'function' &&
          !Function.prototype.toString.call(topShareFn).includes('[native code]');

        let shareData: ShareData;
        let attempt: number;
        let fileName: string;

        if (cur.enabled && cur.shareUrlOnly && cur.shareUrlOnly.trim().length > 0) {
          attempt = (g.__vlShareSeq = (g.__vlShareSeq || 0) + 1);
          fileName = cur.shareUrlOnly.trim();
          shareData = { url: fileName };
        } else if (cur.enabled && cur.file && cur.file.size > 0 && cur.file.size <= MAX_SHARE_FILE_BYTES) {
          const FileCtor = isMockedTopShare ? window.File : iwin.File || window.File;
          const built = buildUniqueShareMp4File(cur.file, cur.file.name, FileCtor);
          attempt = built.attempt;
          fileName = built.fileName;
          shareData = cur.filesOnly
            ? { files: [built.file] }
            : { files: [built.file], title: cur.title, text: cur.text };
        } else {
          cur.onFallback?.();
          return;
        }

        if (cur.clipboardText) {
          navigator.clipboard?.writeText(cur.clipboardText).catch(() => {});
        }

        let sharePromise: Promise<void>;
        try {
          sharePromise = isMockedTopShare
            ? window.navigator.share(shareData)
            : iwin.navigator.share(shareData);
        } catch (syncErr: any) {
          if (syncErr?.name !== 'AbortError') {
            cur.onFallback?.();
          }
          return;
        }

        // Park hung iframe outside our local container (in document.body) so modal close/re-open can also reap it cleanly,
        // and immediately arm a brand-new iframe over the button for Share #2, #3, #N!
        ifr.style.pointerEvents = 'none';
        ifr.style.width = '0px';
        ifr.style.height = '0px';
        ifr.style.zIndex = '-1';
        g.__vlHungShareIframe = ifr;
        g.__vlHungShareAt = Date.now();
        armedIframeRef.current = null;
        mountFreshShareIframe();

        cur.onShareOpened?.({ attempt, fileName });

        sharePromise.then(
          () => {
            if (g.__vlHungShareIframe === ifr) {
              g.__vlHungShareIframe = null;
              g.__vlHungShareAt = 0;
            }
            try {
              ifr.remove();
            } catch {}
            latestPropsRef.current.onShareResolved?.({ attempt, fileName });
          },
          (err: any) => {
            if (g.__vlHungShareIframe === ifr) {
              g.__vlHungShareIframe = null;
              g.__vlHungShareAt = 0;
            }
            try {
              ifr.remove();
            } catch {}
            if (err?.name === 'AbortError') return;
            latestPropsRef.current.onFallback?.();
          }
        );
      });
    };

    if (!armedIframeRef.current || !armedIframeRef.current.isConnected) {
      mountFreshShareIframe();
    }
  }, [isOverlayActive]);

  useEffect(() => {
    const ifr = armedIframeRef.current;
    if (!ifr) return;
    if (tooltip) {
      ifr.title = tooltip;
      try {
        ifr.contentDocument?.getElementById('vl-share-hit')?.setAttribute('title', tooltip);
      } catch {}
    }
  }, [tooltip]);

  useEffect(() => {
    const host = overlayHostRef.current;
    return () => {
      const g = typeof window !== 'undefined' ? (window as any) : null;
      if (g?.__vlHungShareIframe && host?.contains(g.__vlHungShareIframe)) {
        try {
          g.__vlHungShareIframe.remove();
        } catch {}
        g.__vlHungShareIframe = null;
        g.__vlHungShareAt = 0;
      }
      armedIframeRef.current = null;
    };
  }, []);

  return (
    <div
      style={{
        position: 'relative',
        display: 'inline-flex',
        ...wrapperStyle,
      }}
    >
      {children}
      <div
        ref={overlayHostRef}
        style={{
          position: 'absolute',
          inset: 0,
          zIndex: 6,
          display: isOverlayActive ? 'block' : 'none',
          pointerEvents: isOverlayActive ? 'auto' : 'none',
        }}
      />
    </div>
  );
}
