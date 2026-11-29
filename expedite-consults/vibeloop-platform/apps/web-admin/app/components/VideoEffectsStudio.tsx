'use client';

import React, { useEffect, useMemo, useState } from 'react';
import {
  computeCompositePreview,
  getDefaultParamsForEffect,
  getEffectDefinition,
  OVERLAY_COLOR_SWATCHES,
  PLAYBACK_SPEED_OPTIONS,
  renderCompositeFrameToCanvas,
  STICKER_CATALOG,
  toggleOrUpdateCatalogEffect,
  TRANSLATION_LANGUAGES,
  VIDEO_EFFECTS_CATALOG,
  type EffectParameterSchema,
  type PlacedSticker,
  type VideoEffectDefinition,
  type VideoEffectsConfig,
  type VideoFilterPreset,
  type VideoTextOverlay,
} from '@/lib/video-effects';
import { playStudioSoundEffect, speakTranslatedDub } from '@/lib/audio-effects-client';
import VideoEffectsLayer from './VideoEffectsLayer';

type StudioTabId =
  | 'filters'
  | 'adjust'
  | 'trim_speed'
  | 'motion'
  | 'beauty_ar'
  | 'text_stickers'
  | 'voice'
  | 'ai';

function formatClock(rawSec: number): string {
  const s = Math.max(0, Math.floor(Number(rawSec) || 0));
  const mins = Math.floor(s / 60);
  const secs = s % 60;
  return `${String(mins).padStart(2, '0')}:${String(secs).padStart(2, '0')}`;
}

export interface VideoEffectsStudioProps {
  previewUrl: string | null;
  previewVideoRef: React.MutableRefObject<HTMLVideoElement | null>;
  voAudioRef: React.MutableRefObject<HTMLAudioElement | null>;
  studioFit: 'cover' | 'contain';
  onToggleStudioFit: () => void;

  // Timing & Cover
  clipDuration: number;
  trimStart: number;
  trimEnd: number;
  onChangeTrim: (start: number, end: number) => void;
  coverTimeSec: number;
  coverPreviewUrl: string | null;
  onCaptureCoverAt: (sec: number) => void;
  onCustomCoverFile: (file: File | undefined) => void;

  // Effects Catalog Config + Legacy Sync
  effectsConfig: VideoEffectsConfig;
  onChangeEffectsConfig: React.Dispatch<React.SetStateAction<VideoEffectsConfig>>;
  filterPreset: VideoFilterPreset;
  onChangeFilterPreset: (preset: VideoFilterPreset) => void;

  // Text Overlay
  overlayText: string;
  overlayStyle: VideoTextOverlay['style'];
  overlayPos: VideoTextOverlay['position'];
  overlayColor: string;
  activeTextOverlay: VideoTextOverlay | null;
  onChangeOverlay: (patch: {
    text?: string;
    style?: VideoTextOverlay['style'];
    position?: VideoTextOverlay['position'];
    color?: string;
  }) => void;

  // Voiceover
  voRecording: boolean;
  voSeconds: number;
  voProcessing: boolean;
  voPreviewUrl: string | null;
  originalVolume: number;
  voiceoverVolume: number;
  onToggleVoRecording: () => void;
  onClearVoiceover: () => void;
  onChangeVolumes: (origVol: number, voVol: number) => void;
  onApplyVoiceFx: (patch: { voiceEffectId?: string | null; noiseCleanup?: boolean }) => void;

  // Captions & AI
  spokenTranscript: string;
  caption: string;
  onChangeTranscript: (text: string) => void;
  onBakedClipReady?: (file: File, url: string, durationSec: number) => void;

  // Footer navigation
  onBackToCapture: () => void;
  onNextToPublish: () => void;
  notify: (msg: string) => void;
}

export default function VideoEffectsStudio({
  previewUrl,
  previewVideoRef,
  voAudioRef,
  studioFit,
  onToggleStudioFit,
  clipDuration,
  trimStart,
  trimEnd,
  onChangeTrim,
  coverTimeSec,
  coverPreviewUrl,
  onCaptureCoverAt,
  onCustomCoverFile,
  effectsConfig,
  onChangeEffectsConfig,
  filterPreset,
  onChangeFilterPreset,
  overlayText,
  overlayStyle,
  overlayPos,
  overlayColor,
  activeTextOverlay,
  onChangeOverlay,
  voRecording,
  voSeconds,
  voProcessing,
  voPreviewUrl,
  originalVolume,
  voiceoverVolume,
  onToggleVoRecording,
  onClearVoiceover,
  onChangeVolumes,
  onApplyVoiceFx,
  spokenTranscript,
  caption,
  onChangeTranscript,
  onBakedClipReady,
  onBackToCapture,
  onNextToPublish,
  notify,
}: VideoEffectsStudioProps) {
  const [tab, setTab] = useState<StudioTabId>('filters');
  const [elapsedSec, setElapsedSec] = useState(0);
  const [isPlaying, setIsPlaying] = useState(true);
  const [selectedStickerId, setSelectedStickerId] = useState<string | null>(null);
  const [targetLang, setTargetLang] = useState(effectsConfig.translatedLanguage || 'es');
  const [translating, setTranslating] = useState(false);
  const [baking, setBaking] = useState(false);

  const trimmedLen = Math.max(0.5, Number((trimEnd - trimStart).toFixed(1)));

  // Keep playbackRate synced on the HTMLVideoElement
  useEffect(() => {
    const v = previewVideoRef.current;
    if (v) {
      v.playbackRate = effectsConfig.playbackRate || 1;
    }
  }, [effectsConfig.playbackRate, previewUrl, previewVideoRef]);

  const comp = useMemo(
    () =>
      computeCompositePreview(effectsConfig, filterPreset, {
        elapsedSec,
        durationSec: trimmedLen,
      }),
    [effectsConfig, filterPreset, elapsedSec, trimmedLen]
  );

  const activeEffectsCount =
    effectsConfig.appliedEffects.filter((e) => e.enabled).length +
    effectsConfig.stickers.length +
    (activeTextOverlay ? 1 : 0) +
    (effectsConfig.playbackRate !== 1 ? 1 : 0) +
    (effectsConfig.crop.zoom > 1 || effectsConfig.crop.aspect !== 'original' ? 1 : 0) +
    (effectsConfig.translatedCaptions?.length ? 1 : 0);

  const findApplied = (effectId: string) =>
    effectsConfig.appliedEffects.find((e) => e.effectId === effectId && e.enabled);

  const handleSelectOrToggleEffect = (def: VideoEffectDefinition) => {
    if (def.implementationTier === 'sdk_roadmap') {
      notify(`${def.name} uses native mobile FaceMesh (${def.supportedPlatforms.join('/')}) — coming in mobile app release.`);
      return;
    }
    const previewNext = toggleOrUpdateCatalogEffect(effectsConfig.appliedEffects, def.id);
    onChangeEffectsConfig((prev) => ({
      ...prev,
      appliedEffects: toggleOrUpdateCatalogEffect(prev.appliedEffects, def.id),
    }));

    if (def.category === 'filters') {
      const stillOn = previewNext.some((e) => e.effectId === def.id);
      onChangeFilterPreset(stillOn && def.legacyFilterPreset ? def.legacyFilterPreset : 'none');
    }
  };

  const handleParamChange = (effectId: string, key: string, value: number | string | boolean) => {
    onChangeEffectsConfig((prev) => ({
      ...prev,
      appliedEffects: toggleOrUpdateCatalogEffect(prev.appliedEffects, effectId, {
        [key]: value,
      }),
    }));
  };

  const handleClearColorFilter = () => {
    onChangeEffectsConfig((prev) => ({
      ...prev,
      appliedEffects: prev.appliedEffects.filter((e) => !e.effectId.startsWith('filter.')),
    }));
    onChangeFilterPreset('none');
  };

  const handleResetAllEffects = () => {
    onChangeEffectsConfig({
      schemaVersion: 1,
      playbackRate: 1,
      crop: { aspect: 'original', zoom: 1, panY: 0 },
      appliedEffects: [],
      stickers: [],
      voiceEffectId: null,
      noiseCleanup: false,
      translatedLanguage: null,
      translatedCaptions: [],
    });
    onChangeFilterPreset('none');
    onChangeOverlay({ text: '' });
    notify('Reset all visual effects to Original');
  };

  const handleAddSticker = (item: { id: string; emoji: string; label?: string }) => {
    if (effectsConfig.stickers.length >= 8) {
      notify('Up to 8 stickers per clip to keep the screen clean.');
      return;
    }
    const createdId = `stk-${Date.now().toString(36)}-${Math.floor(Math.random() * 99)}`;
    onChangeEffectsConfig((prev) => {
      if (prev.stickers.length >= 8) return prev;
      const offset = (prev.stickers.length * 9) % 36;
      const created: PlacedSticker = {
        id: createdId,
        emoji: item.emoji,
        label: item.label,
        xPct: 34 + offset,
        yPct: 26 + (offset % 24),
        scale: 1,
      };
      return {
        ...prev,
        stickers: [...prev.stickers, created],
      };
    });
    setSelectedStickerId(createdId);
  };

  const handleMoveSticker = (id: string, xPct: number, yPct: number) => {
    onChangeEffectsConfig((prev) => ({
      ...prev,
      stickers: prev.stickers.map((s) => (s.id === id ? { ...s, xPct, yPct } : s)),
    }));
  };

  const handleScaleSticker = (id: string, scale: number) => {
    onChangeEffectsConfig((prev) => ({
      ...prev,
      stickers: prev.stickers.map((s) => (s.id === id ? { ...s, scale } : s)),
    }));
  };

  const handleDeleteSticker = (id: string) => {
    onChangeEffectsConfig((prev) => ({
      ...prev,
      stickers: prev.stickers.filter((s) => s.id !== id),
    }));
    if (selectedStickerId === id) setSelectedStickerId(null);
  };

  const handleRunAiTranslate = async () => {
    setTranslating(true);
    try {
      const res = await fetch('/api/v1/ai/translate', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          targetLang,
          transcript: spokenTranscript || caption || overlayText || 'Watch on VibeLoop',
          caption,
          durationSec: trimmedLen,
        }),
      });
      const out = await res.json();
      if (res.ok && Array.isArray(out.translatedCaptions)) {
        onChangeEffectsConfig((prev) => ({
          ...prev,
          translatedLanguage: out.language,
          translatedCaptions: out.translatedCaptions,
        }));
        notify(`Translated subtitles into ${out.languageLabel}`);
      } else {
        notify(out.error || 'Could not translate captions right now.');
      }
    } catch {
      notify('Network error while translating subtitles.');
    } finally {
      setTranslating(false);
    }
  };

  // Real Export Renderer Pipeline: bakes effects onto Canvas -> MediaRecorder clip
  const handleBakeExport = async () => {
    const vid = previewVideoRef.current;
    if (!vid || !onBakedClipReady || baking) return;
    if (trimmedLen > 30) {
      notify('Instant non-destructive publish supports up to 4h; baking to file is capped at 30s in browser.');
      return;
    }
    setBaking(true);
    try {
      const outW = 540;
      const outH =
        effectsConfig.crop.aspect === '1:1'
          ? 540
          : effectsConfig.crop.aspect === '16:9'
          ? 304
          : 960;
      const canvas = document.createElement('canvas');
      canvas.width = outW;
      canvas.height = outH;
      const ctx = canvas.getContext('2d');
      if (!ctx) throw new Error('Canvas unavailable');

      const canvasStream = canvas.captureStream(24);
      try {
        const vAny = vid as any;
        const mediaStream: MediaStream | undefined =
          typeof vAny.captureStream === 'function'
            ? vAny.captureStream()
            : typeof vAny.mozCaptureStream === 'function'
            ? vAny.mozCaptureStream()
            : undefined;
        mediaStream?.getAudioTracks().forEach((t) => canvasStream.addTrack(t));
      } catch {}

      const mime = ['video/mp4;codecs=avc1', 'video/mp4', 'video/webm;codecs=vp8,opus', 'video/webm'].find(
        (m) => typeof MediaRecorder !== 'undefined' && MediaRecorder.isTypeSupported(m)
      );
      const rec = mime ? new MediaRecorder(canvasStream, { mimeType: mime }) : new MediaRecorder(canvasStream);
      const chunks: Blob[] = [];
      rec.ondataavailable = (ev) => {
        if (ev.data && ev.data.size > 0) chunks.push(ev.data);
      };

      const prevLoop = vid.loop;
      vid.loop = false;
      vid.currentTime = trimStart;
      vid.playbackRate = effectsConfig.playbackRate || 1;
      await vid.play().catch(() => {});

      await new Promise<void>((resolve) => {
        let raf = 0;
        const tick = () => {
          const curElapsed = Math.max(0, vid.currentTime - trimStart);
          renderCompositeFrameToCanvas(
            ctx,
            vid,
            outW,
            outH,
            { elapsedSec: curElapsed, durationSec: trimmedLen },
            effectsConfig,
            filterPreset,
            activeTextOverlay,
            null
          );
          if (vid.paused || vid.ended || vid.currentTime >= trimEnd) {
            if (rec.state === 'recording') rec.stop();
            return;
          }
          raf = requestAnimationFrame(tick);
        };
        rec.onstop = () => {
          cancelAnimationFrame(raf);
          resolve();
        };
        rec.start(200);
        raf = requestAnimationFrame(tick);
      });

      vid.loop = prevLoop;
      const isMp4 = (rec.mimeType || mime || '').includes('mp4');
      const cleanMime = isMp4 ? 'video/mp4' : 'video/webm';
      const ext = isMp4 ? 'mp4' : 'webm';
      const bakedBlob = new Blob(chunks, { type: cleanMime });
      if (bakedBlob.size > 1024) {
        const bakedFile = new File([bakedBlob], `vibeloop-fx-${Date.now()}.${ext}`, { type: cleanMime });
        const bakedUrl = URL.createObjectURL(bakedBlob);
        const newDur = Math.max(1, Math.round(trimmedLen / (effectsConfig.playbackRate || 1)));
        onBakedClipReady(bakedFile, bakedUrl, newDur);
        notify('🎬 Effects baked directly into video file!');
      }
    } catch {
      notify('Live non-destructive effects are active and ready to publish.');
    } finally {
      setBaking(false);
    }
  };

  const renderParamControl = (effectId: string, schema: EffectParameterSchema, currentVal: any) => {
    const val = currentVal ?? schema.defaultValue;
    if (schema.type === 'slider') {
      return (
        <div key={schema.key} style={{ display: 'flex', flexDirection: 'column', gap: 4 }}>
          <div style={{ display: 'flex', justifyContent: 'space-between', fontSize: 12 }}>
            <span style={{ color: '#A8AEC2', fontWeight: 600 }}>{schema.label}</span>
            <span style={{ color: '#FAFAFA', fontWeight: 800, fontFamily: 'monospace' }}>
              {val}
              {schema.unit || ''}
            </span>
          </div>
          <input
            type="range"
            min={schema.min ?? 0}
            max={schema.max ?? 100}
            step={schema.step ?? 1}
            value={Number(val)}
            onChange={(e) => handleParamChange(effectId, schema.key, Number(e.target.value))}
            style={{ width: '100%', accentColor: '#7466F5' }}
          />
        </div>
      );
    }
    if (schema.type === 'color') {
      return (
        <div key={schema.key} style={{ display: 'flex', alignItems: 'center', gap: 8, flexWrap: 'wrap' }}>
          <span style={{ fontSize: 12, color: '#A8AEC2', fontWeight: 600 }}>{schema.label}:</span>
          {OVERLAY_COLOR_SWATCHES.map((sw) => (
            <button
              key={sw}
              type="button"
              aria-label={`Color ${sw}`}
              onClick={() => handleParamChange(effectId, schema.key, sw)}
              style={{
                width: 24,
                height: 24,
                borderRadius: 12,
                background: sw,
                border: String(val).toUpperCase() === sw ? '2.5px solid #FAFAFA' : '1px solid #34394C',
                cursor: 'pointer',
              }}
            />
          ))}
        </div>
      );
    }
    if (schema.type === 'select') {
      return (
        <div key={schema.key} style={{ display: 'flex', flexDirection: 'column', gap: 4 }}>
          <span style={{ fontSize: 12, color: '#A8AEC2', fontWeight: 600 }}>{schema.label}</span>
          <select
            value={String(val)}
            onChange={(e) => handleParamChange(effectId, schema.key, e.target.value)}
            style={inputStyle}
          >
            {(schema.options || []).map((opt) => (
              <option key={opt.value} value={opt.value}>
                {opt.label}
              </option>
            ))}
          </select>
        </div>
      );
    }
    return null;
  };

  const colorEffects = VIDEO_EFFECTS_CATALOG.filter((e) => e.category === 'filters');
  const activeColorEffect = effectsConfig.appliedEffects.find((e) => e.effectId.startsWith('filter.'));
  const adjustDef = getEffectDefinition('adjust.color_tuning')!;
  const activeAdjust = findApplied('adjust.color_tuning');

  const transitionEffects = VIDEO_EFFECTS_CATALOG.filter(
    (e) => e.category === 'motion' && e.mutuallyExclusiveGroup === 'transition'
  );
  const motionFxEffects = VIDEO_EFFECTS_CATALOG.filter(
    (e) => e.category === 'motion' && e.mutuallyExclusiveGroup === 'motion_fx'
  );
  const activeTransition = effectsConfig.appliedEffects.find((e) => e.effectId.startsWith('transition.'));
  const activeMotionFx = effectsConfig.appliedEffects.find((e) => e.effectId.startsWith('motion.'));

  const beautyDef = getEffectDefinition('beauty.portrait_enhance')!;
  const activeBeauty = findApplied('beauty.portrait_enhance');
  const arEffects = VIDEO_EFFECTS_CATALOG.filter((e) => e.category === 'ar');
  const activeAr = effectsConfig.appliedEffects.find((e) => e.effectId.startsWith('ar.'));
  const voiceEffects = VIDEO_EFFECTS_CATALOG.filter((e) => e.category === 'audio');
  const aiVisualEffects = VIDEO_EFFECTS_CATALOG.filter((e) => e.category === 'ai');
  const activeAiVisual = effectsConfig.appliedEffects.find((e) => e.effectId.startsWith('ai.'));

  const aspectBoxRatio =
    effectsConfig.crop.aspect === '1:1'
      ? '1 / 1'
      : effectsConfig.crop.aspect === '16:9'
      ? '16 / 9'
      : undefined;

  const currentTranslatedCue = (effectsConfig.translatedCaptions || []).find(
    (c) => elapsedSec >= c.startSec && elapsedSec <= c.endSec
  );

  const selectedSticker = effectsConfig.stickers.find((s) => s.id === selectedStickerId);

  return (
    <div style={{ marginTop: 14 }}>
      <div
        className="vl-create-grid"
        style={{
          display: 'grid',
          gridTemplateColumns: '232px 1fr',
          gap: 16,
          alignItems: 'start',
        }}
      >
        {/* ================= LEFT / TOP: LIVE STUDIO STAGE ================= */}
        <div style={{ display: 'flex', flexDirection: 'column', gap: 8, alignItems: 'center' }}>
          <div
            className="vl-create-preview"
            style={{
              width: 232,
              height: aspectBoxRatio ? undefined : 376,
              aspectRatio: aspectBoxRatio,
              maxHeight: 376,
              borderRadius: 18,
              border: '1.5px solid #34394C',
              background: '#050507',
              position: 'relative',
              overflow: 'hidden',
            }}
          >
            {previewUrl && (
              <video
                ref={previewVideoRef}
                src={previewUrl}
                crossOrigin={previewUrl.startsWith('http') ? 'anonymous' : undefined}
                autoPlay
                loop
                playsInline
                onTimeUpdate={(e) => {
                  const el = e.currentTarget;
                  if (el.currentTime < trimStart) el.currentTime = trimStart;
                  if (trimEnd > trimStart && el.currentTime >= trimEnd) {
                    el.currentTime = trimStart;
                    if (voAudioRef.current && voPreviewUrl) {
                      voAudioRef.current.currentTime = 0;
                      voAudioRef.current.play().catch(() => {});
                    }
                  }
                  setElapsedSec(Math.max(0, el.currentTime - trimStart));
                }}
                onPlay={() => {
                  setIsPlaying(true);
                  if (voAudioRef.current && voPreviewUrl && !voRecording) {
                    voAudioRef.current.currentTime = Math.max(
                      0,
                      (previewVideoRef.current?.currentTime || trimStart) - trimStart
                    );
                    voAudioRef.current.play().catch(() => {});
                  }
                }}
                onPause={() => {
                  setIsPlaying(false);
                  voAudioRef.current?.pause();
                }}
                style={{
                  width: '100%',
                  height: '100%',
                  objectFit: studioFit,
                  filter: comp.cssFilter,
                  transform: comp.cssTransform,
                  transition: 'filter 0.12s ease',
                }}
              />
            )}
            {voPreviewUrl && <audio ref={voAudioRef} src={voPreviewUrl} preload="auto" />}

            <VideoEffectsLayer
              effectsConfig={effectsConfig}
              filterPreset={filterPreset}
              textOverlay={activeTextOverlay}
              elapsedSec={elapsedSec}
              durationSec={trimmedLen}
              compact
              videoElRef={previewVideoRef}
              selectedStickerId={selectedStickerId}
              onSelectSticker={setSelectedStickerId}
              onMoveSticker={tab === 'text_stickers' ? handleMoveSticker : undefined}
            />

            {/* Translated Subtitle Preview Pill */}
            {currentTranslatedCue && (
              <div
                style={{
                  position: 'absolute',
                  left: 10,
                  right: 10,
                  bottom: 14,
                  zIndex: 21,
                  textAlign: 'center',
                  pointerEvents: 'none',
                }}
              >
                <span
                  style={{
                    display: 'inline-block',
                    padding: '3px 8px',
                    borderRadius: 6,
                    background: 'rgba(16,19,29,0.88)',
                    border: '1px solid rgba(33,201,183,0.45)',
                    color: '#21C9B7',
                    fontSize: 11,
                    fontWeight: 700,
                  }}
                >
                  {currentTranslatedCue.text}
                </span>
              </div>
            )}

            {/* Top Stage Controls: Play/Pause + Fit/Fill */}
            <button
              type="button"
              onClick={() => {
                const v = previewVideoRef.current;
                if (!v) return;
                if (v.paused) v.play().catch(() => {});
                else v.pause();
              }}
              style={{
                position: 'absolute',
                top: 8,
                left: 8,
                zIndex: 23,
                padding: '4px 9px',
                borderRadius: 999,
                border: '1px solid rgba(255,255,255,0.22)',
                background: 'rgba(16,19,29,0.78)',
                color: '#FAFAFA',
                fontSize: 11,
                fontWeight: 800,
                cursor: 'pointer',
              }}
            >
              {isPlaying ? '⏸' : '▶'} {formatClock(elapsedSec)}/{formatClock(trimmedLen)}
            </button>

            <button
              type="button"
              onClick={onToggleStudioFit}
              style={{
                position: 'absolute',
                top: 8,
                right: 8,
                zIndex: 23,
                padding: '4px 9px',
                borderRadius: 999,
                border: '1px solid rgba(255,255,255,0.22)',
                background: 'rgba(16,19,29,0.78)',
                color: '#FAFAFA',
                fontSize: 11,
                fontWeight: 700,
                cursor: 'pointer',
              }}
            >
              {studioFit === 'cover' ? 'Fit' : 'Fill'}
            </button>
          </div>

          {/* Stage Footer: Active Effects Summary + Reset + Optional Bake */}
          <div style={{ width: '100%', display: 'flex', justifyContent: 'space-between', alignItems: 'center', gap: 6 }}>
            <span style={{ fontSize: 11, color: '#A8AEC2', fontWeight: 700 }}>
              ✨ {activeEffectsCount} active {activeEffectsCount === 1 ? 'effect' : 'effects'}
            </span>
            {activeEffectsCount > 0 && (
              <button
                type="button"
                onClick={handleResetAllEffects}
                style={{
                  background: 'none',
                  border: 0,
                  color: '#FB7185',
                  fontSize: 11,
                  fontWeight: 800,
                  cursor: 'pointer',
                  padding: 0,
                }}
              >
                ↺ Reset
              </button>
            )}
          </div>

          {onBakedClipReady && activeEffectsCount > 0 && trimmedLen <= 30 && (
            <button
              type="button"
              disabled={baking}
              onClick={handleBakeExport}
              style={{
                width: '100%',
                padding: '7px 10px',
                borderRadius: 10,
                border: '1px solid rgba(33,201,183,0.45)',
                background: 'rgba(33,201,183,0.12)',
                color: '#21C9B7',
                fontSize: 11,
                fontWeight: 800,
                cursor: baking ? 'wait' : 'pointer',
              }}
              title="Render catalog exportRenderer frame-by-frame into a standalone video file"
            >
              {baking ? '🎬 Rendering frames…' : '🎬 Bake Effects into Video'}
            </button>
          )}
        </div>

        {/* ================= RIGHT / BOTTOM: STUDIO CATALOG TABS ================= */}
        <div style={{ display: 'flex', flexDirection: 'column', gap: 12, minWidth: 0 }}>
          {/* 8 Non-Overlapping Studio Category Pills */}
          <div
            role="tablist"
            aria-label="Video Effects Studio categories"
            className="vl-no-scrollbar"
            style={{ display: 'flex', gap: 6, overflowX: 'auto', paddingBottom: 2 }}
          >
            {(
              [
                { id: 'filters' as const, label: '🎨 Filters' },
                { id: 'adjust' as const, label: '🎚 Adjust' },
                { id: 'trim_speed' as const, label: '✂ Trim & Speed' },
                { id: 'motion' as const, label: '✨ Motion' },
                { id: 'beauty_ar' as const, label: '😊 Beauty & AR' },
                { id: 'text_stickers' as const, label: 'Aa Text & Stickers' },
                { id: 'voice' as const, label: '🎙 Voice' },
                { id: 'ai' as const, label: '🤖 AI' },
              ] as const
            ).map((cat) => {
              const on = tab === cat.id;
              return (
                <button
                  key={cat.id}
                  type="button"
                  role="tab"
                  aria-selected={on}
                  onClick={() => setTab(cat.id)}
                  style={{
                    padding: '8px 12px',
                    minHeight: 38,
                    borderRadius: 999,
                    border: on ? '1.5px solid #7466F5' : '1px solid #34394C',
                    background: on ? '#7466F5' : '#10131D',
                    color: on ? '#FFFFFF' : '#A8AEC2',
                    fontWeight: 800,
                    fontSize: 12,
                    cursor: 'pointer',
                    whiteSpace: 'nowrap',
                  }}
                >
                  {cat.label}
                </button>
              );
            })}
          </div>

          {/* Active Category Panel */}
          <div
            style={{
              padding: 14,
              borderRadius: 16,
              background: '#10131D',
              border: '1px solid #2C3144',
              minHeight: 250,
              maxHeight: 330,
              overflowY: 'auto',
              display: 'flex',
              flexDirection: 'column',
              gap: 12,
            }}
          >
            {/* 1. COLOR FILTERS (11 Presets + Original + Intensity) */}
            {tab === 'filters' && (
              <>
                <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center' }}>
                  <span style={sectionTitle}>Color Grade Presets (12)</span>
                  <span style={{ fontSize: 11, color: '#A8AEC2' }}>Catalog v1.0</span>
                </div>
                <div style={{ display: 'grid', gridTemplateColumns: 'repeat(3, 1fr)', gap: 7 }}>
                  <button
                    type="button"
                    onClick={handleClearColorFilter}
                    style={{
                      ...effectTileStyle,
                      border: !activeColorEffect && filterPreset === 'none' ? '2px solid #7466F5' : '1px solid #34394C',
                      background: !activeColorEffect && filterPreset === 'none' ? 'rgba(116,102,245,0.18)' : '#1C2030',
                    }}
                  >
                    <span style={{ fontSize: 15 }}>⭕</span>
                    <span>Original</span>
                  </button>
                  {colorEffects.map((ef) => {
                    const isOn =
                      activeColorEffect?.effectId === ef.id ||
                      (!activeColorEffect && ef.legacyFilterPreset === filterPreset);
                    return (
                      <button
                        key={ef.id}
                        type="button"
                        onClick={() => handleSelectOrToggleEffect(ef)}
                        title={ef.description}
                        style={{
                          ...effectTileStyle,
                          border: isOn ? '2px solid #7466F5' : '1px solid #34394C',
                          background: isOn ? 'rgba(116,102,245,0.18)' : '#1C2030',
                        }}
                      >
                        <span style={{ fontSize: 15 }}>{ef.icon}</span>
                        <span>{ef.name}</span>
                      </button>
                    );
                  })}
                </div>
                {activeColorEffect && (
                  <div style={{ marginTop: 4, paddingTop: 8, borderTop: '1px solid #2C3144' }}>
                    {getEffectDefinition(activeColorEffect.effectId)?.parameters.map((schema) =>
                      renderParamControl(
                        activeColorEffect.effectId,
                        schema,
                        activeColorEffect.params[schema.key]
                      )
                    )}
                  </div>
                )}
              </>
            )}

            {/* 2. BRIGHTNESS / CONTRAST / SATURATION / VIGNETTE */}
            {tab === 'adjust' && (
              <>
                <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center' }}>
                  <span style={sectionTitle}>{adjustDef.name}</span>
                  {activeAdjust && (
                    <button
                      type="button"
                      onClick={() =>
                        onChangeEffectsConfig({
                          ...effectsConfig,
                          appliedEffects: effectsConfig.appliedEffects.filter(
                            (e) => e.effectId !== 'adjust.color_tuning'
                          ),
                        })
                      }
                      style={inlineResetBtn}
                    >
                      Reset
                    </button>
                  )}
                </div>
                {adjustDef.parameters.map((schema) =>
                  renderParamControl(
                    adjustDef.id,
                    schema,
                    activeAdjust?.params?.[schema.key] ?? schema.defaultValue
                  )
                )}
              </>
            )}

            {/* 3. TRIM, CROP, SPEED & COVER */}
            {tab === 'trim_speed' && (
              <>
                <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center' }}>
                  <span style={sectionTitle}>Trim &amp; Crop</span>
                  <span style={{ fontSize: 11, color: '#9D95FF', fontFamily: 'monospace', fontWeight: 700 }}>
                    {formatClock(trimStart)} – {formatClock(trimEnd)} ({Math.round(trimmedLen)}s)
                  </span>
                </div>
                <div style={{ display: 'grid', gridTemplateColumns: '1fr 1fr', gap: 10 }}>
                  <div>
                    <label style={miniLabel}>Start ({trimStart}s)</label>
                    <input
                      type="range"
                      min={0}
                      max={Math.max(0, clipDuration - 1)}
                      step={0.5}
                      value={trimStart}
                      onChange={(e) => {
                        const v = Math.max(0, Math.min(Number(e.target.value), trimEnd - 1));
                        onChangeTrim(v, trimEnd);
                        if (previewVideoRef.current) previewVideoRef.current.currentTime = v;
                      }}
                      style={{ width: '100%', accentColor: '#7466F5' }}
                    />
                  </div>
                  <div>
                    <label style={miniLabel}>End ({trimEnd}s)</label>
                    <input
                      type="range"
                      min={1}
                      max={Math.max(1, clipDuration)}
                      step={0.5}
                      value={trimEnd}
                      onChange={(e) => {
                        const v = Math.max(trimStart + 1, Number(e.target.value));
                        onChangeTrim(trimStart, v);
                      }}
                      style={{ width: '100%', accentColor: '#7466F5' }}
                    />
                  </div>
                </div>

                {/* Crop Aspect & Zoom */}
                <div>
                  <label style={miniLabel}>Crop Frame &amp; Zoom ({effectsConfig.crop.zoom.toFixed(2)}x)</label>
                  <div style={{ display: 'grid', gridTemplateColumns: 'repeat(4, 1fr)', gap: 6, marginBottom: 6 }}>
                    {(['original', '9:16', '1:1', '16:9'] as const).map((asp) => {
                      const on = effectsConfig.crop.aspect === asp;
                      return (
                        <button
                          key={asp}
                          type="button"
                          onClick={() =>
                            onChangeEffectsConfig((prev) => ({
                              ...prev,
                              crop: { ...prev.crop, aspect: asp },
                            }))
                          }
                          style={{
                            ...chipBtn,
                            border: on ? '1.5px solid #21C9B7' : '1px solid #34394C',
                            background: on ? 'rgba(33,201,183,0.16)' : '#1C2030',
                          }}
                        >
                          {asp === 'original' ? 'Auto' : asp}
                        </button>
                      );
                    })}
                  </div>
                  <input
                    type="range"
                    min={1}
                    max={2}
                    step={0.05}
                    value={effectsConfig.crop.zoom}
                    onChange={(e) =>
                      onChangeEffectsConfig((prev) => ({
                        ...prev,
                        crop: { ...prev.crop, zoom: Number(e.target.value) },
                      }))
                    }
                    style={{ width: '100%', accentColor: '#21C9B7' }}
                  />
                </div>

                {/* Video Speed Adjustment */}
                <div>
                  <label style={miniLabel}>Playback Speed</label>
                  <div style={{ display: 'grid', gridTemplateColumns: 'repeat(6, 1fr)', gap: 5 }}>
                    {PLAYBACK_SPEED_OPTIONS.map((sp) => {
                      const on = Math.abs(effectsConfig.playbackRate - sp.value) < 0.02;
                      return (
                        <button
                          key={sp.value}
                          type="button"
                          onClick={() =>
                            onChangeEffectsConfig((prev) => ({
                              ...prev,
                              playbackRate: sp.value,
                            }))
                          }
                          style={{
                            ...chipBtn,
                            padding: '6px 4px',
                            border: on ? '1.5px solid #7466F5' : '1px solid #34394C',
                            background: on ? 'rgba(116,102,245,0.2)' : '#1C2030',
                          }}
                        >
                          {sp.label}
                        </button>
                      );
                    })}
                  </div>
                </div>

                {/* Cover Thumbnail Selection */}
                <div style={{ paddingTop: 8, borderTop: '1px solid #2C3144' }}>
                  <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', marginBottom: 4 }}>
                    <span style={{ fontSize: 12, fontWeight: 800 }}>Cover Thumbnail</span>
                    <span style={{ fontSize: 11, color: '#A8AEC2' }}>@ {coverTimeSec.toFixed(1)}s</span>
                  </div>
                  <input
                    type="range"
                    min={trimStart}
                    max={Math.max(trimStart + 0.1, trimEnd)}
                    step={0.2}
                    value={Math.min(trimEnd, Math.max(trimStart, coverTimeSec))}
                    onChange={(e) => onCaptureCoverAt(Number(e.target.value))}
                    style={{ width: '100%', accentColor: '#7466F5' }}
                  />
                  <div style={{ display: 'flex', alignItems: 'center', gap: 10, marginTop: 6, flexWrap: 'wrap' }}>
                    {coverPreviewUrl && (
                      <img
                        src={coverPreviewUrl}
                        alt="Cover"
                        style={{ width: 38, height: 58, objectFit: 'cover', borderRadius: 6, border: '1px solid #7466F5' }}
                      />
                    )}
                    <button
                      type="button"
                      onClick={() => onCaptureCoverAt(previewVideoRef.current?.currentTime || trimStart)}
                      style={smallActionBtn}
                    >
                      📸 Use Frame
                    </button>
                    <label style={{ ...smallActionBtn, background: '#1C2030', border: '1px solid #34394C', cursor: 'pointer' }}>
                      🖼 Upload Cover
                      <input
                        type="file"
                        accept="image/jpeg,image/png,image/webp"
                        onChange={(e) => onCustomCoverFile(e.target.files?.[0])}
                        style={{ display: 'none' }}
                      />
                    </label>
                  </div>
                </div>
              </>
            )}

            {/* 4. TRANSITIONS & MOTION EFFECTS */}
            {tab === 'motion' && (
              <>
                <div>
                  <span style={sectionTitle}>Fade &amp; Zoom Transitions</span>
                  <div style={{ display: 'grid', gridTemplateColumns: 'repeat(3, 1fr)', gap: 6, marginTop: 6 }}>
                    {transitionEffects.map((ef) => {
                      const on = activeTransition?.effectId === ef.id;
                      return (
                        <button
                          key={ef.id}
                          type="button"
                          onClick={() => handleSelectOrToggleEffect(ef)}
                          style={{
                            ...effectTileStyle,
                            border: on ? '2px solid #21C9B7' : '1px solid #34394C',
                            background: on ? 'rgba(33,201,183,0.16)' : '#1C2030',
                          }}
                        >
                          <span>{ef.icon}</span>
                          <span>{ef.name}</span>
                        </button>
                      );
                    })}
                  </div>
                  {activeTransition && (
                    <div style={{ marginTop: 8 }}>
                      {getEffectDefinition(activeTransition.effectId)?.parameters.map((s) =>
                        renderParamControl(activeTransition.effectId, s, activeTransition.params[s.key])
                      )}
                    </div>
                  )}
                </div>

                <div style={{ paddingTop: 8, borderTop: '1px solid #2C3144' }}>
                  <span style={sectionTitle}>Advanced Motion Effects</span>
                  <div style={{ display: 'grid', gridTemplateColumns: 'repeat(2, 1fr)', gap: 6, marginTop: 6 }}>
                    {motionFxEffects.map((ef) => {
                      const on = activeMotionFx?.effectId === ef.id;
                      return (
                        <button
                          key={ef.id}
                          type="button"
                          onClick={() => handleSelectOrToggleEffect(ef)}
                          style={{
                            ...effectTileStyle,
                            flexDirection: 'row',
                            justifyContent: 'flex-start',
                            gap: 8,
                            border: on ? '2px solid #7466F5' : '1px solid #34394C',
                            background: on ? 'rgba(116,102,245,0.18)' : '#1C2030',
                          }}
                        >
                          <span>{ef.icon}</span>
                          <span>{ef.name}</span>
                        </button>
                      );
                    })}
                  </div>
                  {activeMotionFx && (
                    <div style={{ marginTop: 8, display: 'flex', flexDirection: 'column', gap: 6 }}>
                      {getEffectDefinition(activeMotionFx.effectId)?.parameters.map((s) =>
                        renderParamControl(activeMotionFx.effectId, s, activeMotionFx.params[s.key])
                      )}
                    </div>
                  )}
                </div>
              </>
            )}

            {/* 5. FACE BEAUTY & AR MASKS / TRACKING */}
            {tab === 'beauty_ar' && (
              <>
                <div>
                  <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', marginBottom: 6 }}>
                    <span style={sectionTitle}>Portrait Beauty &amp; Soft Glow</span>
                    {activeBeauty && (
                      <button
                        type="button"
                        onClick={() =>
                          onChangeEffectsConfig({
                            ...effectsConfig,
                            appliedEffects: effectsConfig.appliedEffects.filter(
                              (e) => e.effectId !== 'beauty.portrait_enhance'
                            ),
                          })
                        }
                        style={inlineResetBtn}
                      >
                        Off
                      </button>
                    )}
                  </div>
                  {beautyDef.parameters.map((s) =>
                    renderParamControl(
                      beautyDef.id,
                      s,
                      activeBeauty?.params?.[s.key] ?? 0
                    )
                  )}
                </div>

                <div style={{ paddingTop: 8, borderTop: '1px solid #2C3144' }}>
                  <span style={sectionTitle}>AR Face Masks &amp; Particle Tracking</span>
                  <div style={{ display: 'grid', gridTemplateColumns: 'repeat(2, 1fr)', gap: 6, marginTop: 6 }}>
                    {arEffects.map((ef) => {
                      const on = activeAr?.effectId === ef.id;
                      return (
                        <button
                          key={ef.id}
                          type="button"
                          onClick={() => handleSelectOrToggleEffect(ef)}
                          style={{
                            ...effectTileStyle,
                            flexDirection: 'row',
                            justifyContent: 'flex-start',
                            gap: 8,
                            border: on ? '2px solid #21C9B7' : '1px solid #34394C',
                            background: on ? 'rgba(33,201,183,0.16)' : '#1C2030',
                          }}
                        >
                          <span style={{ fontSize: 16 }}>{ef.icon}</span>
                          <span>{ef.name}</span>
                        </button>
                      );
                    })}
                  </div>
                  {activeAr && (
                    <div style={{ marginTop: 8, display: 'flex', flexDirection: 'column', gap: 6 }}>
                      {getEffectDefinition(activeAr.effectId)?.parameters.map((s) =>
                        renderParamControl(activeAr.effectId, s, activeAr.params[s.key])
                      )}
                    </div>
                  )}
                </div>
              </>
            )}

            {/* 6. TEXT OVERLAYS & INTERACTIVE STICKERS */}
            {tab === 'text_stickers' && (
              <>
                <div>
                  <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', marginBottom: 6 }}>
                    <span style={sectionTitle}>Headline Text Overlay</span>
                    {overlayText && (
                      <button type="button" onClick={() => onChangeOverlay({ text: '' })} style={inlineResetBtn}>
                        Clear
                      </button>
                    )}
                  </div>
                  <input
                    value={overlayText}
                    maxLength={90}
                    onChange={(e) => onChangeOverlay({ text: e.target.value })}
                    placeholder="Type text on video…"
                    style={inputStyle}
                  />
                  <div style={{ display: 'flex', gap: 6, flexWrap: 'wrap', marginTop: 8, justifyContent: 'space-between' }}>
                    <div style={{ display: 'flex', gap: 5 }}>
                      {(['pill', 'neon', 'outline'] as const).map((st) => (
                        <button
                          key={st}
                          type="button"
                          onClick={() => onChangeOverlay({ style: st })}
                          style={{
                            ...chipBtn,
                            border: overlayStyle === st ? '1.5px solid #7466F5' : '1px solid #34394C',
                            background: overlayStyle === st ? 'rgba(116,102,245,0.2)' : '#1C2030',
                          }}
                        >
                          {st === 'pill' ? 'Pill' : st === 'neon' ? 'Neon' : 'Minimal'}
                        </button>
                      ))}
                    </div>
                    <div style={{ display: 'flex', gap: 5 }}>
                      {(['top', 'center', 'bottom'] as const).map((pos) => (
                        <button
                          key={pos}
                          type="button"
                          onClick={() => onChangeOverlay({ position: pos })}
                          style={{
                            ...chipBtn,
                            border: overlayPos === pos ? '1.5px solid #21C9B7' : '1px solid #34394C',
                            background: overlayPos === pos ? 'rgba(33,201,183,0.18)' : '#1C2030',
                          }}
                        >
                          {pos[0].toUpperCase() + pos.slice(1)}
                        </button>
                      ))}
                    </div>
                  </div>
                  <div style={{ display: 'flex', gap: 8, alignItems: 'center', marginTop: 8 }}>
                    {OVERLAY_COLOR_SWATCHES.map((col) => (
                      <button
                        key={col}
                        type="button"
                        onClick={() => onChangeOverlay({ color: col })}
                        style={{
                          width: 24,
                          height: 24,
                          borderRadius: 12,
                          background: col,
                          border: overlayColor === col ? '2.5px solid #FAFAFA' : '1px solid #34394C',
                          cursor: 'pointer',
                        }}
                      />
                    ))}
                  </div>
                </div>

                {/* Stickers Tray */}
                <div style={{ paddingTop: 8, borderTop: '1px solid #2C3144' }}>
                  <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', marginBottom: 6 }}>
                    <span style={sectionTitle}>Stickers &amp; Callout Badges</span>
                    <span style={{ fontSize: 11, color: '#A8AEC2' }}>Tap to add · drag on video</span>
                  </div>
                  <div style={{ display: 'flex', flexWrap: 'wrap', gap: 6 }}>
                    {STICKER_CATALOG.map((stk) => (
                      <button
                        key={stk.id}
                        type="button"
                        onClick={() => handleAddSticker(stk)}
                        style={{
                          padding: stk.label ? '5px 9px' : '5px 8px',
                          borderRadius: 10,
                          border: '1px solid #34394C',
                          background: '#1C2030',
                          color: '#FAFAFA',
                          fontSize: stk.label ? 11 : 17,
                          fontWeight: 800,
                          cursor: 'pointer',
                        }}
                      >
                        {stk.label ? `${stk.emoji} ${stk.label}` : stk.emoji}
                      </button>
                    ))}
                  </div>

                  {selectedSticker && (
                    <div
                      style={{
                        marginTop: 8,
                        padding: '8px 10px',
                        borderRadius: 10,
                        background: '#1C2030',
                        display: 'flex',
                        alignItems: 'center',
                        justifyContent: 'space-between',
                        gap: 8,
                      }}
                    >
                      <span style={{ fontSize: 12 }}>
                        Selected: {selectedSticker.emoji} {selectedSticker.label || ''}
                      </span>
                      <input
                        type="range"
                        min={0.7}
                        max={1.8}
                        step={0.1}
                        value={selectedSticker.scale}
                        onChange={(e) => handleScaleSticker(selectedSticker.id, Number(e.target.value))}
                        style={{ width: 90, accentColor: '#21C9B7' }}
                      />
                      <button
                        type="button"
                        onClick={() => handleDeleteSticker(selectedSticker.id)}
                        style={inlineResetBtn}
                      >
                        Delete
                      </button>
                    </div>
                  )}
                </div>
              </>
            )}

            {/* 7. VOICEOVER, WEBAUDIO VOICE CHANGER & NOISE CLEANUP */}
            {tab === 'voice' && (
              <>
                <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center' }}>
                  <span style={sectionTitle}>Voiceover &amp; Voice Changer</span>
                  {voPreviewUrl && !voRecording && (
                    <button type="button" onClick={onClearVoiceover} style={inlineResetBtn}>
                      Remove Voiceover
                    </button>
                  )}
                </div>
                <div style={{ display: 'flex', gap: 8, alignItems: 'center', flexWrap: 'wrap' }}>
                  <button
                    type="button"
                    disabled={voProcessing}
                    onClick={onToggleVoRecording}
                    style={{
                      ...smallActionBtn,
                      background: voRecording ? '#F43F5E' : '#7466F5',
                    }}
                  >
                    {voRecording
                      ? `■ Stop (${formatClock(voSeconds)})`
                      : voPreviewUrl
                      ? '● Re-record Narration'
                      : '● Record Voiceover'}
                  </button>
                  {voProcessing && <span style={{ fontSize: 12, color: '#21C9B7' }}>Processing audio…</span>}
                  {voPreviewUrl && !voRecording && !voProcessing && (
                    <span style={{ fontSize: 12, color: '#34D399', fontWeight: 700 }}>✓ Narration ready</span>
                  )}
                </div>

                {voPreviewUrl && (
                  <>
                    <div>
                      <label style={miniLabel}>Voice Changer &amp; Noise Cleanup</label>
                      <div style={{ display: 'grid', gridTemplateColumns: 'repeat(3, 1fr)', gap: 6 }}>
                        <button
                          type="button"
                          onClick={() => onApplyVoiceFx({ voiceEffectId: null })}
                          style={{
                            ...chipBtn,
                            border: !effectsConfig.voiceEffectId ? '1.5px solid #7466F5' : '1px solid #34394C',
                            background: !effectsConfig.voiceEffectId ? 'rgba(116,102,245,0.2)' : '#1C2030',
                          }}
                        >
                          Natural
                        </button>
                        {voiceEffects.map((vf) => {
                          const on = effectsConfig.voiceEffectId === vf.id;
                          return (
                            <button
                              key={vf.id}
                              type="button"
                              onClick={() => onApplyVoiceFx({ voiceEffectId: vf.id })}
                              style={{
                                ...chipBtn,
                                border: on ? '1.5px solid #7466F5' : '1px solid #34394C',
                                background: on ? 'rgba(116,102,245,0.2)' : '#1C2030',
                              }}
                            >
                              {vf.icon} {vf.name}
                            </button>
                          );
                        })}
                      </div>
                      <label style={{ display: 'flex', alignItems: 'center', gap: 8, fontSize: 12, marginTop: 8, cursor: 'pointer' }}>
                        <input
                          type="checkbox"
                          checked={Boolean(effectsConfig.noiseCleanup)}
                          onChange={(e) => onApplyVoiceFx({ noiseCleanup: e.target.checked })}
                        />
                        <span>🔇 Studio Noise Cleanup (High-Pass + Compressor)</span>
                      </label>
                    </div>

                    <div style={{ display: 'grid', gridTemplateColumns: '1fr 1fr', gap: 10 }}>
                      <div>
                        <label style={miniLabel}>Clip Audio ({Math.round(originalVolume * 100)}%)</label>
                        <input
                          type="range"
                          min={0}
                          max={1}
                          step={0.05}
                          value={originalVolume}
                          onChange={(e) => onChangeVolumes(Number(e.target.value), voiceoverVolume)}
                          style={{ width: '100%', accentColor: '#7466F5' }}
                        />
                      </div>
                      <div>
                        <label style={miniLabel}>Voiceover ({Math.round(voiceoverVolume * 100)}%)</label>
                        <input
                          type="range"
                          min={0}
                          max={1}
                          step={0.05}
                          value={voiceoverVolume}
                          onChange={(e) => onChangeVolumes(originalVolume, Number(e.target.value))}
                          style={{ width: '100%', accentColor: '#21C9B7' }}
                        />
                      </div>
                    </div>
                  </>
                )}

                <div style={{ paddingTop: 8, borderTop: '1px solid #2C3144' }}>
                  <label style={miniLabel}>Creator Sound FX Cue Pads (Audition)</label>
                  <div style={{ display: 'flex', gap: 6, flexWrap: 'wrap' }}>
                    {(
                      [
                        { id: 'swoosh', label: '💨 Swoosh' },
                        { id: 'pop', label: '🫧 Pop' },
                        { id: 'chime', label: '✨ Chime' },
                        { id: 'applause', label: '👏 Crowd' },
                      ] as const
                    ).map((sfx) => (
                      <button
                        key={sfx.id}
                        type="button"
                        onClick={() => playStudioSoundEffect(sfx.id)}
                        style={chipBtn}
                      >
                        {sfx.label}
                      </button>
                    ))}
                  </div>
                </div>
              </>
            )}

            {/* 8. AI STYLIZATION, AUTO-CAPTIONS & MULTILINGUAL DUBBING */}
            {tab === 'ai' && (
              <>
                <div>
                  <span style={sectionTitle}>AI Anime &amp; Backdrop Stylization</span>
                  <div style={{ display: 'grid', gridTemplateColumns: '1fr 1fr', gap: 6, marginTop: 6 }}>
                    {aiVisualEffects.map((ef) => {
                      const on = activeAiVisual?.effectId === ef.id;
                      return (
                        <button
                          key={ef.id}
                          type="button"
                          onClick={() => handleSelectOrToggleEffect(ef)}
                          style={{
                            ...effectTileStyle,
                            flexDirection: 'row',
                            justifyContent: 'flex-start',
                            gap: 8,
                            border: on ? '2px solid #7466F5' : '1px solid #34394C',
                            background: on ? 'rgba(116,102,245,0.18)' : '#1C2030',
                          }}
                        >
                          <span>{ef.icon}</span>
                          <span>{ef.name}</span>
                        </button>
                      );
                    })}
                  </div>
                  {activeAiVisual && (
                    <div style={{ marginTop: 8, display: 'flex', flexDirection: 'column', gap: 6 }}>
                      {getEffectDefinition(activeAiVisual.effectId)?.parameters.map((s) =>
                        renderParamControl(activeAiVisual.effectId, s, activeAiVisual.params[s.key])
                      )}
                    </div>
                  )}
                </div>

                {/* Auto-Captions (CC) Single Source of Truth */}
                <div style={{ paddingTop: 8, borderTop: '1px solid #2C3144' }}>
                  <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', marginBottom: 4 }}>
                    <span style={{ fontSize: 12, fontWeight: 800 }}>💬 Auto-Captions (CC) Transcript</span>
                    {caption && !spokenTranscript && (
                      <button
                        type="button"
                        onClick={() => onChangeTranscript(caption)}
                        style={{ ...inlineResetBtn, color: '#21C9B7' }}
                      >
                        Sync from caption
                      </button>
                    )}
                  </div>
                  <textarea
                    rows={2}
                    value={spokenTranscript}
                    onChange={(e) => onChangeTranscript(e.target.value)}
                    placeholder="Spoken narration auto-transcribed during camera capture, or type lines to time-sync…"
                    style={inputStyle}
                  />
                </div>

                {/* AI Translation & Spoken Dubbing */}
                <div style={{ paddingTop: 8, borderTop: '1px solid #2C3144' }}>
                  <span style={{ fontSize: 12, fontWeight: 800, display: 'block', marginBottom: 6 }}>
                    🌐 AI Caption Translation &amp; Voice Dubbing
                  </span>
                  <div style={{ display: 'flex', gap: 6, flexWrap: 'wrap' }}>
                    <select
                      value={targetLang}
                      onChange={(e) => setTargetLang(e.target.value)}
                      style={{ ...inputStyle, flex: 1, minWidth: 140 }}
                    >
                      {TRANSLATION_LANGUAGES.map((l) => (
                        <option key={l.code} value={l.code}>
                          {l.label}
                        </option>
                      ))}
                    </select>
                    <button
                      type="button"
                      disabled={translating}
                      onClick={handleRunAiTranslate}
                      style={smallActionBtn}
                    >
                      {translating ? 'Translating…' : '🌐 Translate'}
                    </button>
                  </div>
                  {effectsConfig.translatedCaptions && effectsConfig.translatedCaptions.length > 0 && (
                    <div
                      style={{
                        marginTop: 8,
                        padding: '8px 10px',
                        borderRadius: 10,
                        background: '#1C2030',
                        border: '1px solid rgba(33,201,183,0.4)',
                        fontSize: 12,
                      }}
                    >
                      <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', gap: 8 }}>
                        <strong style={{ color: '#21C9B7' }}>
                          ✓ {effectsConfig.translatedLanguage?.toUpperCase()} Subtitles Ready
                        </strong>
                        <div style={{ display: 'flex', gap: 8 }}>
                          <button
                            type="button"
                            onClick={() => {
                              const langMeta = TRANSLATION_LANGUAGES.find(
                                (l) => l.code === effectsConfig.translatedLanguage
                              );
                              const text = (effectsConfig.translatedCaptions || [])
                                .map((c) => c.text)
                                .join('. ');
                              speakTranslatedDub(text, langMeta?.speechLang || 'es-ES');
                            }}
                            style={{ ...inlineResetBtn, color: '#9D95FF' }}
                          >
                            🔊 Audition Dub
                          </button>
                          <button
                            type="button"
                            onClick={() =>
                              onChangeEffectsConfig({
                                ...effectsConfig,
                                translatedLanguage: null,
                                translatedCaptions: [],
                              })
                            }
                            style={inlineResetBtn}
                          >
                            Clear
                          </button>
                        </div>
                      </div>
                      <div style={{ color: '#D4D4D8', marginTop: 4, fontSize: 11 }}>
                        {effectsConfig.translatedCaptions.map((c) => c.text).join(' · ')}
                      </div>
                    </div>
                  )}
                </div>
              </>
            )}
          </div>

          {/* Step 2 Navigation Footer */}
          <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', gap: 10 }}>
            <button type="button" onClick={onBackToCapture} style={ghostBtnLarge}>
              ← Replace Clip
            </button>
            <button
              type="button"
              disabled={voRecording || baking}
              onClick={onNextToPublish}
              style={primaryBtnLarge}
            >
              Next: Details →
            </button>
          </div>
        </div>
      </div>
    </div>
  );
}

const sectionTitle: React.CSSProperties = {
  fontSize: 13,
  fontWeight: 800,
  color: '#FAFAFA',
};

const miniLabel: React.CSSProperties = {
  display: 'block',
  fontSize: 11,
  fontWeight: 700,
  color: '#A8AEC2',
  marginBottom: 4,
};

const inputStyle: React.CSSProperties = {
  width: '100%',
  padding: '8px 11px',
  borderRadius: 10,
  border: '1px solid #34394C',
  background: '#1C2030',
  color: '#FAFAFA',
  fontSize: 12,
  boxSizing: 'border-box',
};

const effectTileStyle: React.CSSProperties = {
  padding: '9px 8px',
  borderRadius: 11,
  color: '#FAFAFA',
  fontWeight: 700,
  fontSize: 11,
  cursor: 'pointer',
  display: 'flex',
  flexDirection: 'column',
  alignItems: 'center',
  justifyContent: 'center',
  gap: 3,
  textAlign: 'center',
};

const chipBtn: React.CSSProperties = {
  padding: '6px 10px',
  borderRadius: 9,
  border: '1px solid #34394C',
  background: '#1C2030',
  color: '#FAFAFA',
  fontSize: 11,
  fontWeight: 700,
  cursor: 'pointer',
};

const smallActionBtn: React.CSSProperties = {
  padding: '7px 13px',
  borderRadius: 10,
  border: 'none',
  background: '#7466F5',
  color: '#FFFFFF',
  fontWeight: 800,
  fontSize: 12,
  cursor: 'pointer',
};

const inlineResetBtn: React.CSSProperties = {
  background: 'none',
  border: 0,
  color: '#FB7185',
  fontSize: 11,
  fontWeight: 800,
  cursor: 'pointer',
  padding: 0,
};

const primaryBtnLarge: React.CSSProperties = {
  padding: '11px 18px',
  minHeight: 44,
  borderRadius: 12,
  border: 'none',
  background: '#7466F5',
  color: '#FFFFFF',
  fontWeight: 800,
  fontSize: 14,
  cursor: 'pointer',
};

const ghostBtnLarge: React.CSSProperties = {
  padding: '11px 16px',
  minHeight: 44,
  borderRadius: 12,
  border: '1px solid #34394C',
  background: '#10131D',
  color: '#FAFAFA',
  fontWeight: 700,
  fontSize: 13,
  cursor: 'pointer',
};
