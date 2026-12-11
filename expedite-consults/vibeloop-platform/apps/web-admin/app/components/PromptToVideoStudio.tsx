'use client';

import React, { useEffect, useRef, useState } from 'react';

export interface PromptToVideoStudioProps {
  theme?: 'dark' | 'light';
  defaultPrompt?: string;
  productTitle?: string;
  onNotify?: (msg: string) => void;
  onPublishedToFeed?: (videoId: string, videoUrl: string) => void;
}

const STARTER_PROMPTS = [
  {
    label: '✨ New Arrival Gear',
    text: 'Luxury dark studio commercial reveal of a matte-black 4K creator camera, wireless studio microphone with glowing teal LED ring, and LED key light panel on obsidian glass with drifting teal and violet volumetric mist, smooth slow orbit',
  },
  {
    label: '🎬 Unboxing Reveal',
    text: 'Cinematic overhead macro commercial shot of sleek creator headphones and broadcast mic emerging from a minimalist matte-black magnetic box under warm studio rim lighting, slow push-in',
  },
  {
    label: '⚡ Flash Deal Drop',
    text: 'High-energy modern tech commercial showcasing a glowing gaming and streaming desk setup with reactive RGB neon aura and smooth lateral camera glide',
  },
];

export function PromptToVideoStudio({
  theme = 'dark',
  defaultPrompt = '',
  productTitle = '',
  onNotify,
  onPublishedToFeed,
}: PromptToVideoStudioProps) {
  const isLight = theme === 'light';
  const [prompt, setPrompt] = useState(
    defaultPrompt ||
      (productTitle
        ? `Luxury commercial studio reveal of ${productTitle} on dark reflective obsidian glass with teal and violet rim lighting, smooth controlled orbit`
        : STARTER_PROMPTS[0].text)
  );
  const [aspectRatio, setAspectRatio] = useState<'16:9' | '9:16'>('16:9');
  const [resolution, setResolution] = useState<'1080p' | '720p'>('720p');
  const [duration, setDuration] = useState<number>(30);
  const [withSound, setWithSound] = useState<boolean>(true);

  const [generating, setGenerating] = useState(false);
  const [statusLabel, setStatusLabel] = useState<string>('');
  const [elapsedSec, setElapsedSec] = useState(0);
  const [error, setError] = useState<string | null>(null);
  const [videoUrl, setVideoUrl] = useState<string | null>(null);
  const [publishing, setPublishing] = useState(false);
  const [publishedFeedUrl, setPublishedFeedUrl] = useState<string | null>(null);

  const pollTimerRef = useRef<ReturnType<typeof setInterval> | null>(null);
  const elapsedTimerRef = useRef<ReturnType<typeof setInterval> | null>(null);

  const stopTimers = () => {
    if (pollTimerRef.current) {
      clearInterval(pollTimerRef.current);
      pollTimerRef.current = null;
    }
    if (elapsedTimerRef.current) {
      clearInterval(elapsedTimerRef.current);
      elapsedTimerRef.current = null;
    }
  };

  useEffect(() => () => stopTimers(), []);

  const handleGenerate = async () => {
    const cleanPrompt = prompt.trim();
    if (cleanPrompt.length < 3) {
      setError('Please enter a scene description (at least 3 characters).');
      return;
    }
    stopTimers();
    setError(null);
    setVideoUrl(null);
    setPublishedFeedUrl(null);
    setGenerating(true);
    setElapsedSec(0);
    setStatusLabel('Submitting prompt to Gemini Omni 1.2 Flash...');

    elapsedTimerRef.current = setInterval(() => {
      setElapsedSec((s) => s + 1);
    }, 1000);

    try {
      const startRes = await fetch('/api/v1/ai/generate-video', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          action: 'generate',
          prompt: cleanPrompt,
          aspectRatio,
          resolution,
          duration,
          withSound,
        }),
      });
      const startData = await startRes.json().catch(() => ({}));
      if (!startRes.ok) {
        stopTimers();
        setGenerating(false);
        setError(startData?.error || 'Could not start AI video generation.');
        return;
      }

      if (startData.status === 'completed' && startData.videoUrl) {
        stopTimers();
        setGenerating(false);
        setVideoUrl(startData.videoUrl);
        setStatusLabel('Completed!');
        onNotify?.('✨ AI video generated with stereo sound!');
        return;
      }

      const interactionId = startData.id;
      if (!interactionId) {
        stopTimers();
        setGenerating(false);
        setError('Missing generation ID from server.');
        return;
      }

      const effectiveDur = Number(startData.duration || duration);
      if (effectiveDur !== duration) setDuration(effectiveDur);
      const brandLabel = startData?.storyboard?.brandOrSubject
        ? ` (${startData.storyboard.brandOrSubject})`
        : '';
      let activePollId = String(interactionId);
      let remainingExts: any[] = Array.isArray(startData.extensionTurns) ? [...startData.extensionTurns] : [];
      let advancingStage = false;
      setStatusLabel(
        remainingExts.length > 0
          ? `Part 1 of ${remainingExts.length + 1} · Rendering ${startData.baseDuration || 12}s opening${brandLabel}...`
          : `Rendering complete ${effectiveDur}s ${resolution} ${aspectRatio} commercial${brandLabel}${withSound ? ' with broadcast audio' : ''}...`
      );

      pollTimerRef.current = setInterval(async () => {
        if (advancingStage) return;
        try {
          const hasNext = remainingExts.length > 0;
          const pRes = await fetch(
            `/api/v1/ai/generate-video?id=${encodeURIComponent(activePollId)}${hasNext ? '&skipPersist=1' : ''}`,
            { cache: 'no-store' }
          );
          const pData = await pRes.json().catch(() => ({}));
          if (!pRes.ok) {
            stopTimers();
            setGenerating(false);
            setError(pData?.error || 'Error checking generation status.');
            return;
          }
          if (pData.status === 'completed' && hasNext) {
            advancingStage = true;
            const nextExt = remainingExts.shift();
            setStatusLabel(`${nextExt.stageLabel} — extending to ${nextExt.cumulativeEndSec}s...`);
            const extRes = await fetch('/api/v1/ai/generate-video', {
              method: 'POST',
              headers: { 'Content-Type': 'application/json' },
              body: JSON.stringify({
                action: 'extend_turn',
                previousInteractionId: activePollId,
                extensionPrompt: nextExt.compiledExtensionPrompt,
                extensionDuration: nextExt.extensionDurationSec,
                aspectRatio,
                resolution,
                hasMoreExtensions: remainingExts.length > 0,
              }),
            });
            const extData = await extRes.json().catch(() => ({}));
            if (!extRes.ok || !extData?.id) {
              stopTimers();
              setGenerating(false);
              setError(extData?.error || 'Could not extend commercial segment.');
              return;
            }
            if (extData.status === 'completed' && extData.videoUrl && remainingExts.length === 0) {
              stopTimers();
              setGenerating(false);
              setVideoUrl(extData.videoUrl);
              setStatusLabel(`Complete ${effectiveDur}s commercial ready!`);
              onNotify?.(`🎬 Your ${effectiveDur}s AI commercial with sound is ready!`);
              return;
            }
            activePollId = String(extData.id);
            advancingStage = false;
            return;
          }
          if (pData.status === 'completed' && pData.videoUrl) {
            stopTimers();
            setGenerating(false);
            setVideoUrl(pData.videoUrl);
            setStatusLabel('Ready to play & publish!');
            onNotify?.(`🎬 Your ${effectiveDur}s AI commercial with sound is ready!`);
          } else if (pData.status === 'failed' || pData.status === 'cancelled' || pData.status === 'incomplete') {
            stopTimers();
            setGenerating(false);
            setError(pData.error || `Generation stopped (${pData.status}).`);
          }
        } catch {
          advancingStage = false;
        }
      }, 4500);
    } catch (err: any) {
      stopTimers();
      setGenerating(false);
      setError(err?.message || 'Network error starting AI video generation.');
    }
  };

  const handlePublish = async (tagAsNewArrival: boolean) => {
    if (!videoUrl) return;
    setPublishing(true);
    try {
      const res = await fetch('/api/v1/ai/generate-video', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          action: 'publish_to_feed',
          videoUrl,
          caption: productTitle
            ? `${tagAsNewArrival ? 'NEW ARRIVAL ✨ ' : ''}${productTitle} — ${prompt.trim().slice(0, 110)}`
            : `${tagAsNewArrival ? 'NEW ARRIVAL ✨ ' : ''}${prompt.trim().slice(0, 140)}`,
          duration,
          tagAsNewArrival,
        }),
      });
      const data = await res.json().catch(() => ({}));
      if (!res.ok) {
        setError(data?.error || 'Could not publish video to feed.');
      } else {
        setPublishedFeedUrl(data.feedUrl || '/');
        onNotify?.(
          tagAsNewArrival
            ? '🚀 Published live to VibeLoop Feed & New Arrivals!'
            : '🚀 Published live to VibeLoop For You Feed!'
        );
        onPublishedToFeed?.(data.videoId, videoUrl);
      }
    } catch {
      setError('Failed to publish AI video to feed.');
    } finally {
      setPublishing(false);
    }
  };

  const cardBg = isLight ? '#F8FAFC' : '#10131D';
  const cardBorder = isLight ? '1px solid #CBD5E1' : '1px solid rgba(33, 201, 183, 0.35)';
  const textMain = isLight ? '#0F172A' : '#F8FAFC';
  const textSub = isLight ? '#475569' : '#94A3B8';
  const inputStyle: React.CSSProperties = {
    width: '100%',
    padding: '9px 11px',
    borderRadius: 10,
    border: isLight ? '1px solid #CBD5E1' : '1px solid #2E364F',
    background: isLight ? '#FFFFFF' : '#161B29',
    color: textMain,
    fontSize: 13,
    boxSizing: 'border-box',
    outline: 'none',
  };

  return (
    <div
      data-vl-prompt-to-video="true"
      style={{
        padding: 14,
        borderRadius: 14,
        background: cardBg,
        border: cardBorder,
        display: 'flex',
        flexDirection: 'column',
        gap: 10,
      }}
    >
      <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', flexWrap: 'wrap', gap: 6 }}>
        <div>
          <div style={{ fontSize: 11, fontWeight: 900, color: '#0D9488', letterSpacing: 0.4 }}>
            ✨ VIBELOOP TEXT-TO-VIDEO STUDIO · GEMINI OMNI 1.2 FLASH
          </div>
          <div style={{ fontSize: 13.5, fontWeight: 800, color: textMain }}>
            Turn Any Words Into Full-Motion HD Video With Stereo Sound
          </div>
        </div>
        <span
          style={{
            fontSize: 10.5,
            fontWeight: 800,
            padding: '3px 8px',
            borderRadius: 999,
            background: isLight ? '#CCFBF1' : 'rgba(33, 201, 183, 0.16)',
            color: isLight ? '#0F766E' : '#5EEAD4',
          }}
        >
          🔊 Native AI Audio
        </span>
      </div>

      {/* Starter prompt chips */}
      <div style={{ display: 'flex', gap: 6, flexWrap: 'wrap' }}>
        {STARTER_PROMPTS.map((sp) => (
          <button
            key={sp.label}
            type="button"
            onClick={() => setPrompt(sp.text)}
            style={{
              padding: '4px 9px',
              borderRadius: 999,
              border: isLight ? '1px solid #CBD5E1' : '1px solid #303850',
              background: isLight ? '#FFFFFF' : '#181E30',
              color: textSub,
              fontSize: 11,
              fontWeight: 700,
              cursor: 'pointer',
            }}
          >
            {sp.label}
          </button>
        ))}
      </div>

      <textarea
        rows={3}
        value={prompt}
        onChange={(e) => setPrompt(e.target.value)}
        placeholder="Describe your video scene, camera motion, lighting & sound..."
        style={{ ...inputStyle, resize: 'vertical', lineHeight: 1.45 }}
      />

      <div style={{ display: 'grid', gridTemplateColumns: 'repeat(3, minmax(0, 1fr))', gap: 8 }}>
        <select value={aspectRatio} onChange={(e) => setAspectRatio(e.target.value as '16:9' | '9:16')} style={inputStyle}>
          <option value="16:9">16:9 Widescreen</option>
          <option value="9:16">9:16 Vertical Phone</option>
        </select>
        <select value={resolution} onChange={(e) => setResolution(e.target.value as '1080p' | '720p')} style={inputStyle}>
          <option value="1080p">1080p Full HD</option>
          <option value="720p">720p Fast HD</option>
        </select>
        <select value={duration} onChange={(e) => setDuration(Number(e.target.value))} style={inputStyle}>
          <option value={30}>30s Full Detailed Ad</option>
          <option value={20}>20s Standard Commercial</option>
          <option value={15}>15s Fast Single-Pass</option>
          <option value={10}>10s Quick Social Ad</option>
        </select>
      </div>

      <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', flexWrap: 'wrap', gap: 8 }}>
        <label style={{ display: 'flex', alignItems: 'center', gap: 6, fontSize: 12, fontWeight: 700, color: textSub, cursor: 'pointer' }}>
          <input type="checkbox" checked={withSound} onChange={(e) => setWithSound(e.target.checked)} />
          <span>🔊 Generate synchronized stereo sound</span>
        </label>
        <button
          type="button"
          disabled={generating}
          onClick={handleGenerate}
          style={{
            padding: '9px 16px',
            borderRadius: 10,
            border: 'none',
            background: generating ? '#64748B' : 'linear-gradient(135deg, #0D9488, #7466F5)',
            color: '#FFFFFF',
            fontSize: 12.5,
            fontWeight: 900,
            cursor: generating ? 'wait' : 'pointer',
          }}
        >
          {generating ? `⏳ Generating (${elapsedSec}s)…` : '🎬 Generate AI Video Now'}
        </button>
      </div>

      {generating && (
        <div
          style={{
            padding: '9px 12px',
            borderRadius: 10,
            background: isLight ? '#ECFEFF' : 'rgba(33, 201, 183, 0.1)',
            border: '1px solid rgba(33, 201, 183, 0.4)',
            fontSize: 12,
            color: isLight ? '#0F766E' : '#5EEAD4',
            fontWeight: 700,
          }}
        >
          ⚡ {statusLabel} ({elapsedSec}s elapsed — typically 45–90s for full-motion HD + audio)
        </div>
      )}

      {error && (
        <div
          style={{
            padding: '9px 12px',
            borderRadius: 10,
            background: 'rgba(244, 63, 94, 0.14)',
            border: '1px solid rgba(244, 63, 94, 0.45)',
            fontSize: 12,
            color: isLight ? '#BE123C' : '#FDA4AF',
            fontWeight: 700,
          }}
        >
          ⚠️ {error}
        </div>
      )}

      {videoUrl && (
        <div style={{ display: 'flex', flexDirection: 'column', gap: 10, marginTop: 4 }}>
          <video
            src={videoUrl}
            controls
            autoPlay
            playsInline
            style={{
              width: '100%',
              maxHeight: aspectRatio === '9:16' ? 360 : 280,
              borderRadius: 12,
              background: '#000',
            }}
          />
          <div style={{ display: 'flex', gap: 8, flexWrap: 'wrap' }}>
            <button
              type="button"
              disabled={publishing}
              onClick={() => handlePublish(false)}
              style={{
                flex: 1,
                padding: '9px 12px',
                borderRadius: 9,
                border: 'none',
                background: '#7466F5',
                color: '#FFFFFF',
                fontSize: 12,
                fontWeight: 900,
                cursor: 'pointer',
              }}
            >
              {publishing ? 'Publishing…' : '🚀 Publish Live to Feed'}
            </button>
            <button
              type="button"
              disabled={publishing}
              onClick={() => handlePublish(true)}
              style={{
                flex: 1,
                padding: '9px 12px',
                borderRadius: 9,
                border: 'none',
                background: '#0D9488',
                color: '#FFFFFF',
                fontSize: 12,
                fontWeight: 900,
                cursor: 'pointer',
              }}
            >
              ✨ Publish to New Arrivals
            </button>
            <a
              href={videoUrl}
              download={`vibeloop-ai-${Date.now()}.mp4`}
              target="_blank"
              rel="noreferrer"
              style={{
                padding: '9px 12px',
                borderRadius: 9,
                border: isLight ? '1px solid #CBD5E1' : '1px solid #334155',
                background: isLight ? '#FFFFFF' : '#181E30',
                color: textMain,
                fontSize: 12,
                fontWeight: 800,
                textDecoration: 'none',
              }}
            >
              ⬇ Download MP4
            </a>
          </div>
          {publishedFeedUrl && (
            <div style={{ fontSize: 12, fontWeight: 800, color: '#10B981' }}>
              ✅ Live on VibeLoop!{' '}
              <a href={publishedFeedUrl} style={{ color: '#38BDF8', textDecoration: 'underline' }}>
                Watch on Feed Stage →
              </a>
            </div>
          )}
        </div>
      )}
    </div>
  );
}
