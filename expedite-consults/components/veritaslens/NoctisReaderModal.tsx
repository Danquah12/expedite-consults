'use client';

import React, { useEffect, useRef, useState } from 'react';
import {
  AlertCircle,
  BookOpen,
  Check,
  Clock,
  Copy,
  Link2,
  Loader2,
  Pause,
  Play,
  Volume2,
  X,
} from 'lucide-react';
import type { NoctisReaderRequest } from './NoctisReaderContext';

interface NoctisReadPayload {
  ok: boolean;
  url: string;
  resolvedUrl: string;
  domain: string;
  title: string;
  sourceName: string;
  author?: string;
  publishedAt?: string;
  ratingLabel?: string;
  subjectFocus?: string;
  extractionMode: 'full_article' | 'rss_full_content' | 'verified_summary';
  readTimeMinutes: number;
  wordCount: number;
  keyTakeaways: string[];
  paragraphs: string[];
  notice?: string;
  error?: string;
}

interface NoctisReaderModalProps {
  request: NoctisReaderRequest | null;
  onClose: () => void;
}

function formatDisplayDate(iso?: string): string {
  if (!iso) return '';
  const d = new Date(iso);
  if (Number.isNaN(d.getTime())) return '';
  return d.toLocaleDateString('en-US', { month: 'short', day: 'numeric', year: 'numeric' });
}

export const NoctisReaderModal: React.FC<NoctisReaderModalProps> = ({ request, onClose }) => {
  const [data, setData] = useState<NoctisReadPayload | null>(null);
  const [loading, setLoading] = useState<boolean>(false);
  const [error, setError] = useState<string | null>(null);
  const [copiedBrief, setCopiedBrief] = useState<boolean>(false);
  const [copiedUrl, setCopiedUrl] = useState<boolean>(false);

  const [isLoadingAudio, setIsLoadingAudio] = useState<boolean>(false);
  const [isPlayingAudio, setIsPlayingAudio] = useState<boolean>(false);
  const audioRef = useRef<HTMLAudioElement | null>(null);
  const audioUrlRef = useRef<string | null>(null);
  const ttsAbortRef = useRef<AbortController | null>(null);

  const stopAudio = () => {
    ttsAbortRef.current?.abort();
    ttsAbortRef.current = null;
    if (audioRef.current) {
      audioRef.current.pause();
      audioRef.current.currentTime = 0;
    }
    if (typeof window !== 'undefined' && 'speechSynthesis' in window) {
      window.speechSynthesis.cancel();
    }
    setIsLoadingAudio(false);
    setIsPlayingAudio(false);
  };

  useEffect(() => {
    return () => {
      stopAudio();
      if (audioUrlRef.current) {
        URL.revokeObjectURL(audioUrlRef.current);
        audioUrlRef.current = null;
      }
    };
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, []);

  useEffect(() => {
    if (!request) {
      stopAudio();
      setData(null);
      setError(null);
      return;
    }

    stopAudio();
    if (audioUrlRef.current) {
      URL.revokeObjectURL(audioUrlRef.current);
      audioUrlRef.current = null;
    }

    let cancelled = false;
    setLoading(true);
    setError(null);
    setData(null);

    fetch('/api/veritaslens/read', {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify(request),
    })
      .then(async (res) => {
        const json = (await res.json().catch(() => ({}))) as NoctisReadPayload;
        if (!res.ok || !json.ok) {
          throw new Error(json.error || `Could not read article (HTTP ${res.status}).`);
        }
        if (!cancelled) setData(json);
      })
      .catch((err: any) => {
        if (!cancelled) setError(err?.message || 'Unable to load article details.');
      })
      .finally(() => {
        if (!cancelled) setLoading(false);
      });

    return () => {
      cancelled = true;
    };
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [request]);

  useEffect(() => {
    if (!request) return;
    const onKeyDown = (e: KeyboardEvent) => {
      if (e.key === 'Escape') {
        stopAudio();
        onClose();
      }
    };
    window.addEventListener('keydown', onKeyDown);
    return () => window.removeEventListener('keydown', onKeyDown);
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [request, onClose]);

  if (!request) return null;

  const handleClose = () => {
    stopAudio();
    onClose();
  };

  const handleCopyBrief = () => {
    if (!data) return;
    const text = [
      data.title,
      `${data.sourceName}${data.publishedAt ? ` · ${formatDisplayDate(data.publishedAt)}` : ''}`,
      '',
      'Key takeaways:',
      ...data.keyTakeaways.map((t) => `- ${t}`),
      '',
      ...data.paragraphs.slice(0, 6),
      '',
      `Source: ${data.resolvedUrl || data.url}`,
    ].join('\n');
    navigator.clipboard?.writeText(text).catch(() => {});
    setCopiedBrief(true);
    setTimeout(() => setCopiedBrief(false), 2200);
  };

  const handleCopyUrl = () => {
    const targetUrl = data?.resolvedUrl || request.url;
    navigator.clipboard?.writeText(targetUrl).catch(() => {});
    setCopiedUrl(true);
    setTimeout(() => setCopiedUrl(false), 2200);
  };

  const handleToggleAudio = async () => {
    if (isPlayingAudio || isLoadingAudio) {
      stopAudio();
      return;
    }
    if (!data) return;

    const spokenText = [
      `Noctis Reader brief from ${data.sourceName}.`,
      `${data.title}.`,
      ...data.keyTakeaways,
    ]
      .join(' ')
      .slice(0, 1400);

    if (audioUrlRef.current && audioRef.current) {
      try {
        audioRef.current.src = audioUrlRef.current;
        await audioRef.current.play();
        setIsPlayingAudio(true);
        return;
      } catch {
        // Fall through to re-fetch
      }
    }

    const controller = new AbortController();
    ttsAbortRef.current = controller;
    setIsLoadingAudio(true);

    try {
      const res = await fetch('/api/tts', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ text: spokenText, voice: 'coral' }),
        signal: controller.signal,
      });
      if (!res.ok) throw new Error(`TTS HTTP ${res.status}`);
      const blob = await res.blob();
      const url = URL.createObjectURL(blob);
      audioUrlRef.current = url;
      if (controller.signal.aborted) return;
      if (audioRef.current) {
        audioRef.current.src = url;
        await audioRef.current.play();
        setIsPlayingAudio(true);
      }
    } catch (err: any) {
      if (err?.name === 'AbortError') return;
      if (typeof window !== 'undefined' && 'speechSynthesis' in window) {
        const utter = new SpeechSynthesisUtterance(spokenText);
        utter.onend = () => setIsPlayingAudio(false);
        utter.onerror = () => setIsPlayingAudio(false);
        setIsPlayingAudio(true);
        window.speechSynthesis.speak(utter);
      }
    } finally {
      if (!controller.signal.aborted) setIsLoadingAudio(false);
    }
  };

  const displayTitle = data?.title || request.title;
  const displaySource = data?.sourceName || request.sourceName || 'Source Report';
  const displayDate = formatDisplayDate(data?.publishedAt || request.publishedAt);
  const modeLabel =
    data?.extractionMode === 'full_article'
      ? 'Full article extracted'
      : data?.extractionMode === 'rss_full_content'
        ? 'Feed full text'
        : 'Verified summary';

  return (
    <div
      onClick={(e) => {
        if (e.target === e.currentTarget) handleClose();
      }}
      className="fixed inset-0 z-[100000] bg-black/75 backdrop-blur-sm flex items-center justify-center p-4"
    >
      <audio
        ref={audioRef}
        onEnded={() => setIsPlayingAudio(false)}
        onError={() => {
          setIsPlayingAudio(false);
          setIsLoadingAudio(false);
        }}
        className="hidden"
      />

      <div
        role="dialog"
        aria-modal="true"
        aria-label={`Noctis Reader: ${displayTitle}`}
        className="vl-surface rounded-2xl max-w-3xl w-full shadow-2xl border border-[var(--vl-border)] max-h-[90vh] flex flex-col overflow-hidden"
      >
        {/* Header */}
        <div className="px-6 py-4 bg-[var(--vl-surface-2)] border-b border-[var(--vl-border)] flex items-start justify-between gap-4 shrink-0">
          <div className="space-y-1 min-w-0">
            <div className="flex flex-wrap items-center gap-2">
              <span className="inline-flex items-center gap-1.5 text-[11px] font-semibold px-2 py-0.5 rounded vl-btn-primary border">
                <BookOpen className="w-3 h-3" />
                Noctis Reader
              </span>
              <span className="text-xs font-semibold text-[var(--vl-fg)]">{displaySource}</span>
              {data?.domain && (
                <span className="text-[11px] text-[var(--vl-muted)]">({data.domain})</span>
              )}
              {displayDate && (
                <span className="text-[11px] text-[var(--vl-muted)]">· {displayDate}</span>
              )}
              {data && (
                <span className="inline-flex items-center gap-1 text-[11px] text-[var(--vl-muted)]">
                  <Clock className="w-3 h-3" />
                  {data.readTimeMinutes} min read
                </span>
              )}
            </div>
            <p className="text-[11px] text-[var(--vl-muted)]">
              Reading inside VeritasLens — no external redirect required.
            </p>
          </div>

          <button
            type="button"
            onClick={handleClose}
            className="p-1.5 rounded-lg vl-btn-secondary border cursor-pointer shrink-0"
            aria-label="Close Noctis Reader"
          >
            <X className="w-4 h-4" />
          </button>
        </div>

        {/* Body */}
        <div className="flex-1 overflow-y-auto px-6 py-5 space-y-5">
          <div className="space-y-3">
            <h2 className="vl-display text-xl sm:text-2xl font-semibold text-[var(--vl-fg)] leading-snug">
              {displayTitle}
            </h2>

            <div className="flex flex-wrap items-center gap-2">
              {(data?.ratingLabel || request.ratingLabel) && (
                <span className="px-2.5 py-0.5 rounded-full text-[11px] font-semibold vl-badge-neutral">
                  {data?.ratingLabel || request.ratingLabel}
                </span>
              )}
              {(data?.subjectFocus || request.subjectFocus) && (
                <span className="px-2.5 py-0.5 rounded-full text-[11px] font-medium vl-badge-neutral">
                  {data?.subjectFocus || request.subjectFocus}
                </span>
              )}
              {data && (
                <span
                  className={`px-2.5 py-0.5 rounded-full text-[11px] font-medium ${
                    data.extractionMode === 'full_article' ? 'vl-badge-ok' : 'vl-badge-warn'
                  }`}
                >
                  {modeLabel}
                </span>
              )}
              {data?.author && (
                <span className="text-xs text-[var(--vl-muted)]">By {data.author}</span>
              )}
            </div>

            {data && (
              <div className="flex flex-wrap items-center gap-2 pt-1">
                <button
                  type="button"
                  onClick={handleToggleAudio}
                  className="px-3.5 py-1.5 rounded-lg vl-btn-secondary border text-xs font-semibold inline-flex items-center gap-1.5 cursor-pointer"
                >
                  {isLoadingAudio ? (
                    <>
                      <Loader2 className="w-3.5 h-3.5 animate-spin text-[var(--vl-primary)]" />
                      <span>Preparing audio...</span>
                    </>
                  ) : isPlayingAudio ? (
                    <>
                      <Pause className="w-3.5 h-3.5 text-[var(--vl-primary)]" />
                      <span>Pause Noctis audio</span>
                    </>
                  ) : (
                    <>
                      <Volume2 className="w-3.5 h-3.5 text-[var(--vl-primary)]" />
                      <Play className="w-3 h-3" />
                      <span>Listen with Noctis</span>
                    </>
                  )}
                </button>
                <span className="text-[11px] text-[var(--vl-muted)]">
                  {data.wordCount} words
                </span>
              </div>
            )}
          </div>

          {loading && (
            <div className="vl-surface-2 rounded-xl p-6 space-y-3 border border-[var(--vl-border)]">
              <div className="flex items-center gap-2 text-xs font-medium text-[var(--vl-fg)]">
                <Loader2 className="w-4 h-4 animate-spin text-[var(--vl-primary)]" />
                <span>Noctis is reading the full report...</span>
              </div>
              <div className="space-y-2 animate-pulse">
                <div className="h-3 bg-[var(--vl-border)] rounded w-11/12" />
                <div className="h-3 bg-[var(--vl-border)] rounded w-10/12" />
                <div className="h-3 bg-[var(--vl-border)] rounded w-8/12" />
              </div>
            </div>
          )}

          {error && (
            <div className="p-4 rounded-xl vl-badge-bad text-xs space-y-2">
              <div className="flex items-center gap-2 font-semibold">
                <AlertCircle className="w-4 h-4 shrink-0" />
                <span>Could not fetch full page</span>
              </div>
              <p className="leading-relaxed">{error}</p>
              {request.summary && (
                <p className="pt-2 border-t border-[var(--vl-border)] text-[var(--vl-fg)] leading-relaxed">
                  {request.summary}
                </p>
              )}
            </div>
          )}

          {data && (
            <>
              {data.notice && (
                <div className="p-3 rounded-lg vl-badge-warn text-xs flex items-start gap-2">
                  <AlertCircle className="w-4 h-4 shrink-0 mt-0.5" />
                  <span>{data.notice}</span>
                </div>
              )}

              {data.keyTakeaways.length > 0 && (
                <div className="vl-surface-2 rounded-xl p-4 border border-[var(--vl-border)] space-y-2">
                  <h3 className="text-xs font-semibold uppercase tracking-wide text-[var(--vl-primary)]">
                    Noctis Key Takeaways
                  </h3>
                  <ul className="space-y-1.5 text-sm text-[var(--vl-fg)] leading-relaxed list-disc pl-5">
                    {data.keyTakeaways.map((point, idx) => (
                      <li key={idx}>{point}</li>
                    ))}
                  </ul>
                </div>
              )}

              <div className="space-y-3.5">
                <h3 className="text-xs font-semibold uppercase tracking-wide text-[var(--vl-muted)] border-b border-[var(--vl-border)] pb-1.5">
                  Full report details
                </h3>
                {data.paragraphs.map((para, idx) => (
                  <p
                    key={idx}
                    className="text-[14.5px] text-[var(--vl-fg)] leading-[1.72]"
                  >
                    {para}
                  </p>
                ))}
              </div>
            </>
          )}
        </div>

        {/* Footer — stays completely inside VeritasLens */}
        <div className="px-6 py-3.5 bg-[var(--vl-surface-2)] border-t border-[var(--vl-border)] flex flex-wrap items-center justify-between gap-2 shrink-0">
          <div className="flex flex-wrap items-center gap-2">
            <button
              type="button"
              onClick={handleCopyBrief}
              disabled={!data}
              className="px-3.5 py-2 rounded-lg vl-btn-secondary border text-xs font-medium inline-flex items-center gap-1.5 cursor-pointer disabled:opacity-50"
            >
              {copiedBrief ? <Check className="w-3.5 h-3.5 text-[var(--vl-ok)]" /> : <Copy className="w-3.5 h-3.5" />}
              <span>{copiedBrief ? 'Brief copied' : 'Copy full brief'}</span>
            </button>
            <button
              type="button"
              onClick={handleCopyUrl}
              className="px-3.5 py-2 rounded-lg vl-btn-secondary border text-xs font-medium inline-flex items-center gap-1.5 cursor-pointer"
            >
              {copiedUrl ? <Check className="w-3.5 h-3.5 text-[var(--vl-ok)]" /> : <Link2 className="w-3.5 h-3.5" />}
              <span>{copiedUrl ? 'Source URL copied' : 'Copy source URL'}</span>
            </button>
          </div>

          <button
            type="button"
            onClick={handleClose}
            className="px-4 py-2 rounded-lg vl-btn-primary border text-xs font-semibold cursor-pointer"
          >
            Close reader
          </button>
        </div>
      </div>
    </div>
  );
};
