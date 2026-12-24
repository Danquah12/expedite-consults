'use client';

import React, { useEffect, useState } from 'react';
import type { CreatorCategoryId } from './AiVideoSellOrdersStudio';

export interface TimedCaptionCue {
  start: number;
  end: number;
  text: string;
}

export interface PostProdStateSnapshot {
  voiceoverUrl: string;
  musicUrl: string;
  soundTrackId: string;
  visualEffect: string;
  captions: TimedCaptionCue[];
  vtt: string;
}

const CSS_PREVIEW_FILTERS: Record<string, string> = {
  none: 'none',
  cinema_anamorphic: 'contrast(1.1) saturate(1.16) brightness(1.01)',
  golden_hour: 'contrast(1.06) saturate(1.22) sepia(0.14)',
  crisp_4k: 'contrast(1.13) saturate(1.14) brightness(1.02)',
  cyberpunk_neon: 'contrast(1.16) saturate(1.34) hue-rotate(-8deg)',
  vintage_film: 'contrast(1.05) saturate(0.88) sepia(0.18)',
};

export function getVisualEffectCssFilter(effectId: string): string {
  return CSS_PREVIEW_FILTERS[effectId] || 'none';
}

export function AiPostProductionToolbar({
  activeVideoUrl,
  defaultScript,
  durationSec,
  applyWatermark,
  onNotify,
  onPostProdUpdate,
  onMasteredVideoReady,
}: {
  activeVideoUrl?: string;
  defaultScript: string;
  durationSec: number;
  applyWatermark: boolean;
  onNotify: (msg: string) => void;
  onPostProdUpdate: (next: PostProdStateSnapshot) => void;
  onMasteredVideoReady: (params: { masteredVideoUrl: string; cleanGradedUrl?: string }) => void;
}) {
  const [openTool, setOpenTool] = useState<'none' | 'voice' | 'music' | 'effects'>('voice');

  // Metadata loaded from /api/v1/ai/post-production
  const [voices, setVoices] = useState<Array<{ id: string; label: string; bestFor: string }>>([
    { id: 'kore_storyteller', label: '🎙️ Kore — Warm Studio Storyteller', bestFor: 'Lifestyle & Brand' },
    { id: 'charon_cinema', label: '🎬 Charon — Deep Cinema Narrator', bestFor: 'Sci-Fi & Movies' },
    { id: 'aoede_host', label: '✨ Aoede — Charismatic Presenter & Host', bestFor: 'AI Presenters' },
    { id: 'fenrir_motivational', label: '🔥 Fenrir — Bold Motivational & Sports', bestFor: 'Motivation & Sports' },
    { id: 'puck_animation', label: '🎨 Puck — Playful Character & Animation', bestFor: '3D Animation' },
    { id: 'zephyr_peaceful', label: '🕊️ Zephyr — Serene Faith & Documentary', bestFor: 'Faith & Wellness' },
  ]);
  const [languages, setLanguages] = useState<Array<{ code: string; label: string }>>([
    { code: 'en', label: '🇺🇸 English (Global Studio)' },
    { code: 'fr', label: '🇫🇷 Français (French)' },
    { code: 'es', label: '🇪🇸 Español (Spanish)' },
    { code: 'tw_en', label: '🇬🇭 West African / Ghana-Nigeria English' },
    { code: 'sw', label: '🇰🇪 Kiswahili (Swahili)' },
    { code: 'ar', label: '🇦🇪 العربية (Arabic)' },
    { code: 'pt', label: '🇧🇷 Português (Portuguese)' },
    { code: 'zh', label: '🇨🇳 中文 (Mandarin Chinese)' },
  ]);
  const [musicStyles, setMusicStyles] = useState<
    Array<{ id: string; label: string; soundTrackId: string }>
  >([
    { id: 'afrobeats_sunset', label: '🥁 Afrobeats & Afro-House Sunset (108 BPM)', soundTrackId: 'afrobeats-sunset' },
    { id: 'cinematic_orchestra', label: '🎻 Epic Cinema Strings & Brass (92 BPM)', soundTrackId: 'cinema-epic' },
    { id: 'inspirational_piano', label: '🌅 Inspirational Sunrise Piano (84 BPM)', soundTrackId: 'sunrise-piano' },
    { id: 'neon_synthwave', label: '⚡ Futuristic Tech & Synthwave (116 BPM)', soundTrackId: 'neon-pulse' },
    { id: 'luxury_lounge', label: '✨ Luxury Villa & Fashion Lounge (100 BPM)', soundTrackId: 'luxury-acoustic' },
    { id: 'arena_percussion', label: '🏆 Stadium Sports & Action Drums (126 BPM)', soundTrackId: 'arena-drums' },
  ]);
  const [visualEffects, setVisualEffects] = useState<
    Array<{ id: string; label: string; badge: string }>
  >([
    { id: 'none', label: '🎞️ Original Studio Color', badge: 'Clean' },
    { id: 'cinema_anamorphic', label: '🎬 Cinema Teal & Gold Grade', badge: 'Cinema' },
    { id: 'golden_hour', label: '🌅 Golden Hour Sunset Glow', badge: 'Warm' },
    { id: 'crisp_4k', label: '💎 VL4K Crystal Detail & Contrast', badge: '4K HDR' },
    { id: 'cyberpunk_neon', label: '⚡ Electric Cyberpunk Neon', badge: 'Sci-Fi' },
    { id: 'vintage_film', label: '📽️ 35mm Heritage Film Look', badge: '35mm' },
  ]);

  // Voice & Captions state
  const [voicePresetId, setVoicePresetId] = useState('kore_storyteller');
  const [language, setLanguage] = useState('en');
  const [voiceScript, setVoiceScript] = useState(defaultScript || '');
  const [synthesizingVoice, setSynthesizingVoice] = useState(false);
  const [generatingCaptions, setGeneratingCaptions] = useState(false);
  const [voiceoverUrl, setVoiceoverUrl] = useState('');
  const [captions, setCaptions] = useState<TimedCaptionCue[]>([]);
  const [vttText, setVttText] = useState('');

  // Music Video & Lyria state
  const [musicStyleId, setMusicStyleId] = useState('afrobeats_sunset');
  const [customMusicPrompt, setCustomMusicPrompt] = useState('');
  const [generatingMusic, setGeneratingMusic] = useState(false);
  const [musicUrl, setMusicUrl] = useState('');
  const [soundTrackId, setSoundTrackId] = useState('original');

  // Visual Effects & FFmpeg Mastering state
  const [visualEffect, setVisualEffect] = useState('none');
  const [trimStartSec, setTrimStartSec] = useState('0');
  const [trimEndSec, setTrimEndSec] = useState('');
  const [mastering, setMastering] = useState(false);

  useEffect(() => {
    if (defaultScript && !voiceScript.trim()) {
      setVoiceScript(defaultScript);
    }
  }, [defaultScript]);

  useEffect(() => {
    fetch('/api/v1/ai/post-production', { cache: 'no-store' })
      .then((r) => r.json())
      .then((d) => {
        if (Array.isArray(d?.voices) && d.voices.length > 0) setVoices(d.voices);
        if (Array.isArray(d?.languages) && d.languages.length > 0) setLanguages(d.languages);
        if (Array.isArray(d?.musicStyles) && d.musicStyles.length > 0) setMusicStyles(d.musicStyles);
        if (Array.isArray(d?.visualEffects) && d.visualEffects.length > 0)
          setVisualEffects(d.visualEffects);
      })
      .catch(() => {});
  }, []);

  const syncParent = (patch: Partial<PostProdStateSnapshot>) => {
    onPostProdUpdate({
      voiceoverUrl: patch.voiceoverUrl ?? voiceoverUrl,
      musicUrl: patch.musicUrl ?? musicUrl,
      soundTrackId: patch.soundTrackId ?? soundTrackId,
      visualEffect: patch.visualEffect ?? visualEffect,
      captions: patch.captions ?? captions,
      vtt: patch.vtt ?? vttText,
    });
  };

  const handleSynthesizeVoice = async () => {
    const clean = (voiceScript || defaultScript || '').trim();
    if (clean.length < 3) {
      onNotify('Enter at least one spoken line for AI Voice Studio.');
      return;
    }
    setSynthesizingVoice(true);
    try {
      const res = await fetch('/api/v1/ai/post-production', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          action: 'synthesize_voice',
          script: clean,
          voicePresetId,
          language,
          durationSec,
        }),
      });
      const d = await res.json().catch(() => ({}));
      if (!res.ok || !d?.ok || !d?.audioUrl) {
        throw new Error(d?.error || 'Could not synthesize voiceover.');
      }
      setVoiceoverUrl(d.audioUrl);
      if (d.spokenScript) setVoiceScript(d.spokenScript);
      const nextCaps = Array.isArray(d.captions) ? d.captions : [];
      const nextVtt = String(d.vtt || '');
      setCaptions(nextCaps);
      setVttText(nextVtt);
      syncParent({ voiceoverUrl: d.audioUrl, captions: nextCaps, vtt: nextVtt });
      onNotify(`🎙️ Gemini 3.8 Voiceover + ${nextCaps.length} timed subtitle cues ready!`);
    } catch (err: any) {
      onNotify(err?.message || 'Voice synthesis failed.');
    } finally {
      setSynthesizingVoice(false);
    }
  };

  const handleGenerateCaptionsOnly = async () => {
    const clean = (voiceScript || defaultScript || '').trim();
    if (!clean) {
      onNotify('Enter your script or caption lines first.');
      return;
    }
    setGeneratingCaptions(true);
    try {
      const res = await fetch('/api/v1/ai/post-production', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          action: 'generate_captions',
          script: clean,
          language,
          durationSec,
        }),
      });
      const d = await res.json().catch(() => ({}));
      if (!res.ok || !d?.ok) throw new Error(d?.error || 'Could not build subtitles.');
      const nextCaps = Array.isArray(d.captions) ? d.captions : [];
      const nextVtt = String(d.vtt || '');
      setCaptions(nextCaps);
      setVttText(nextVtt);
      if (d.localizedScript) setVoiceScript(d.localizedScript);
      syncParent({ captions: nextCaps, vtt: nextVtt });
      onNotify(`💬 Generated ${nextCaps.length} timed subtitle cues (0 Credits)!`);
    } catch (err: any) {
      onNotify(err?.message || 'Caption generation failed.');
    } finally {
      setGeneratingCaptions(false);
    }
  };

  const handleGenerateMusic = async () => {
    setGeneratingMusic(true);
    try {
      const res = await fetch('/api/v1/ai/post-production', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          action: 'generate_music',
          musicStyleId,
          customMusicPrompt: customMusicPrompt.trim() || undefined,
          durationSec,
        }),
      });
      const d = await res.json().catch(() => ({}));
      if (!res.ok || !d?.ok || !d?.musicUrl) {
        throw new Error(d?.error || 'Could not generate AI soundtrack.');
      }
      setMusicUrl(d.musicUrl);
      const stId = String(d.soundTrackId || 'original');
      setSoundTrackId(stId);
      syncParent({ musicUrl: d.musicUrl, soundTrackId: stId });
      onNotify(`🎵 Original AI Soundtrack composed (${d.model})!`);
    } catch (err: any) {
      onNotify(err?.message || 'AI Music generation failed.');
    } finally {
      setGeneratingMusic(false);
    }
  };

  const handleMasterIntoMp4 = async () => {
    if (!activeVideoUrl) {
      onNotify('Generate or select a video in your Creator Library first before mastering.');
      return;
    }
    setMastering(true);
    try {
      const res = await fetch('/api/v1/ai/post-production', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          action: 'master_video',
          videoUrl: activeVideoUrl,
          voiceoverUrl: voiceoverUrl || undefined,
          musicUrl: musicUrl || undefined,
          visualEffect,
          trimStartSec: Number(trimStartSec || 0),
          trimEndSec: trimEndSec ? Number(trimEndSec) : 0,
          applyWatermark,
        }),
      });
      const d = await res.json().catch(() => ({}));
      if (!res.ok || !d?.ok || !d?.masteredVideoUrl) {
        throw new Error(d?.error || 'Could not master MP4.');
      }
      onMasteredVideoReady({
        masteredVideoUrl: d.masteredVideoUrl,
        cleanGradedUrl: d.cleanGradedUrl,
      });
      onNotify('🎞️ Mastered MP4 ready with your visual grade & mixed audio!');
    } catch (err: any) {
      onNotify(err?.message || 'Mastering failed.');
    } finally {
      setMastering(false);
    }
  };

  return (
    <div
      data-vl-phase2-postprod="true"
      style={{
        padding: 12,
        borderRadius: 12,
        background: '#0B1020',
        border: '1px solid #283554',
        display: 'flex',
        flexDirection: 'column',
        gap: 10,
      }}
    >
      <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', flexWrap: 'wrap', gap: 6 }}>
        <span style={{ fontSize: 12, fontWeight: 900, color: '#93C5FD' }}>
          🎛️ Phase 2 Studio Suite: AI Voice, Subtitles, Music &amp; Visual FX
        </span>
        <div style={{ display: 'flex', gap: 5, flexWrap: 'wrap' }}>
          {(
            [
              { id: 'voice', label: '🎙️ Voice & Captions' },
              { id: 'music', label: '🎵 AI Music' },
              { id: 'effects', label: '🎨 Effects & Master' },
            ] as const
          ).map((btn) => {
            const active = openTool === btn.id;
            return (
              <button
                key={btn.id}
                type="button"
                onClick={() => setOpenTool(active ? 'none' : btn.id)}
                style={{
                  padding: '4px 9px',
                  borderRadius: 999,
                  border: active ? '1px solid #38BDF8' : '1px solid #334155',
                  background: active ? 'rgba(56, 189, 248, 0.2)' : '#141C30',
                  color: active ? '#E0F2FE' : '#CBD5E1',
                  fontSize: 10.5,
                  fontWeight: 800,
                  cursor: 'pointer',
                }}
              >
                {btn.label}
              </button>
            );
          })}
        </div>
      </div>

      {/* 1. AI VOICE STUDIO & MULTILINGUAL TIMED CAPTIONS */}
      {openTool === 'voice' && (
        <div style={{ display: 'flex', flexDirection: 'column', gap: 8 }}>
          <div style={{ display: 'grid', gridTemplateColumns: 'repeat(auto-fit, minmax(170px, 1fr))', gap: 6 }}>
            <label style={{ display: 'flex', flexDirection: 'column', gap: 3, fontSize: 10.5, fontWeight: 700, color: '#94A3B8' }}>
              Gemini 3.8 Studio Voice
              <select
                value={voicePresetId}
                onChange={(e) => setVoicePresetId(e.target.value)}
                style={{ padding: '6px 8px', borderRadius: 7, border: '1px solid #334155', background: '#11182D', color: '#F8FAFC', fontSize: 11.5 }}
              >
                {voices.map((v) => (
                  <option key={v.id} value={v.id}>
                    {v.label}
                  </option>
                ))}
              </select>
            </label>
            <label style={{ display: 'flex', flexDirection: 'column', gap: 3, fontSize: 10.5, fontWeight: 700, color: '#94A3B8' }}>
              Narration &amp; Subtitle Language
              <select
                value={language}
                onChange={(e) => setLanguage(e.target.value)}
                style={{ padding: '6px 8px', borderRadius: 7, border: '1px solid #334155', background: '#11182D', color: '#F8FAFC', fontSize: 11.5 }}
              >
                {languages.map((l) => (
                  <option key={l.code} value={l.code}>
                    {l.label}
                  </option>
                ))}
              </select>
            </label>
          </div>

          <textarea
            rows={2}
            value={voiceScript}
            onChange={(e) => setVoiceScript(e.target.value)}
            placeholder="Enter or edit narration lines to synthesize neural voiceover & timed subtitles…"
            style={{
              width: '100%',
              boxSizing: 'border-box',
              padding: '7px 9px',
              borderRadius: 8,
              border: '1px solid #334155',
              background: '#0A0E1A',
              color: '#F8FAFC',
              fontSize: 11.5,
              resize: 'vertical',
            }}
          />

          <div style={{ display: 'flex', gap: 6, flexWrap: 'wrap' }}>
            <button
              type="button"
              disabled={synthesizingVoice}
              onClick={handleSynthesizeVoice}
              style={{
                flex: 1,
                minWidth: 170,
                padding: '7px 11px',
                borderRadius: 8,
                border: 'none',
                background: 'linear-gradient(90deg, #0EA5E9, #6366F1)',
                color: '#FFFFFF',
                fontSize: 11.5,
                fontWeight: 900,
                cursor: synthesizingVoice ? 'wait' : 'pointer',
              }}
            >
              {synthesizingVoice ? '🎙️ Synthesizing Voice…' : '🎙️ Generate Gemini 3.8 Voiceover'}
            </button>
            <button
              type="button"
              disabled={generatingCaptions}
              onClick={handleGenerateCaptionsOnly}
              style={{
                padding: '7px 11px',
                borderRadius: 8,
                border: '1px solid rgba(52, 211, 153, 0.45)',
                background: 'rgba(16, 185, 129, 0.14)',
                color: '#6EE7B7',
                fontSize: 11.5,
                fontWeight: 800,
                cursor: generatingCaptions ? 'wait' : 'pointer',
              }}
            >
              {generatingCaptions ? 'Building…' : '💬 Subtitles Only (0 Credits)'}
            </button>
          </div>

          {voiceoverUrl && (
            <audio
              controls
              src={voiceoverUrl}
              style={{ width: '100%', height: 32 }}
            />
          )}

          {captions.length > 0 && (
            <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', gap: 8, fontSize: 11, color: '#A7F3D0' }}>
              <span>✓ {captions.length} timed subtitle cues attached to publish payload</span>
              {vttText && (
                <button
                  type="button"
                  onClick={() => {
                    const blob = new Blob([vttText], { type: 'text/vtt' });
                    const url = URL.createObjectURL(blob);
                    const a = document.createElement('a');
                    a.href = url;
                    a.download = 'vibeloop-subtitles.vtt';
                    a.click();
                  }}
                  style={{
                    padding: '3px 8px',
                    borderRadius: 6,
                    border: '1px solid #334155',
                    background: '#172036',
                    color: '#E2E8F0',
                    fontSize: 10.5,
                    fontWeight: 800,
                    cursor: 'pointer',
                  }}
                >
                  ⬇ Download .VTT
                </button>
              )}
            </div>
          )}
        </div>
      )}

      {/* 2. AI MUSIC VIDEO & LYRIA SOUNDTRACK GENERATOR */}
      {openTool === 'music' && (
        <div style={{ display: 'flex', flexDirection: 'column', gap: 8 }}>
          <label style={{ display: 'flex', flexDirection: 'column', gap: 3, fontSize: 10.5, fontWeight: 700, color: '#94A3B8' }}>
            Cleared Studio Beat or AI Lyria Genre
            <select
              value={musicStyleId}
              onChange={(e) => {
                const nextId = e.target.value;
                setMusicStyleId(nextId);
                const found = musicStyles.find((m) => m.id === nextId);
                if (found) {
                  setSoundTrackId(found.soundTrackId);
                  syncParent({ soundTrackId: found.soundTrackId });
                }
              }}
              style={{ padding: '6px 8px', borderRadius: 7, border: '1px solid #334155', background: '#11182D', color: '#F8FAFC', fontSize: 11.5 }}
            >
              {musicStyles.map((m) => (
                <option key={m.id} value={m.id}>
                  {m.label}
                </option>
              ))}
            </select>
          </label>

          <input
            value={customMusicPrompt}
            onChange={(e) => setCustomMusicPrompt(e.target.value)}
            placeholder="Optional custom Lyria prompt (e.g. '110 BPM Afro-soul guitar & Rhodes sunset groove')…"
            style={{
              padding: '7px 9px',
              borderRadius: 8,
              border: '1px solid #334155',
              background: '#0A0E1A',
              color: '#F8FAFC',
              fontSize: 11.5,
            }}
          />

          <div style={{ display: 'flex', gap: 6, flexWrap: 'wrap' }}>
            <button
              type="button"
              onClick={() => {
                const found = musicStyles.find((m) => m.id === musicStyleId);
                const stId = found?.soundTrackId || 'afrobeats-sunset';
                setSoundTrackId(stId);
                syncParent({ soundTrackId: stId });
                onNotify(`♫ Attached cleared VibeLoop soundtrack "${found?.label || stId}" (0 Credits)!`);
              }}
              style={{
                padding: '7px 10px',
                borderRadius: 8,
                border: '1px solid rgba(52, 211, 153, 0.45)',
                background: 'rgba(16, 185, 129, 0.14)',
                color: '#6EE7B7',
                fontSize: 11.5,
                fontWeight: 800,
                cursor: 'pointer',
              }}
            >
              ♫ Attach Cleared Track (0 Credits)
            </button>
            <button
              type="button"
              disabled={generatingMusic}
              onClick={handleGenerateMusic}
              style={{
                flex: 1,
                minWidth: 175,
                padding: '7px 11px',
                borderRadius: 8,
                border: 'none',
                background: 'linear-gradient(90deg, #8B5CF6, #EC4899)',
                color: '#FFFFFF',
                fontSize: 11.5,
                fontWeight: 900,
                cursor: generatingMusic ? 'wait' : 'pointer',
              }}
            >
              {generatingMusic ? '🎵 Composing with Lyria…' : '🎵 Compose Original AI Song (Lyria)'}
            </button>
          </div>

          {musicUrl && <audio controls src={musicUrl} style={{ width: '100%', height: 32 }} />}
        </div>
      )}

      {/* 3. AI EFFECTS STUDIO & FFMPEG MASTERING */}
      {openTool === 'effects' && (
        <div style={{ display: 'flex', flexDirection: 'column', gap: 8 }}>
          <div style={{ display: 'grid', gridTemplateColumns: '2fr 1fr 1fr', gap: 6 }}>
            <label style={{ display: 'flex', flexDirection: 'column', gap: 3, fontSize: 10.5, fontWeight: 700, color: '#94A3B8' }}>
              Visual Look Transformation
              <select
                value={visualEffect}
                onChange={(e) => {
                  setVisualEffect(e.target.value);
                  syncParent({ visualEffect: e.target.value });
                }}
                style={{ padding: '6px 8px', borderRadius: 7, border: '1px solid #334155', background: '#11182D', color: '#F8FAFC', fontSize: 11.5 }}
              >
                {visualEffects.map((fx) => (
                  <option key={fx.id} value={fx.id}>
                    {fx.label}
                  </option>
                ))}
              </select>
            </label>
            <label style={{ display: 'flex', flexDirection: 'column', gap: 3, fontSize: 10.5, fontWeight: 700, color: '#94A3B8' }}>
              Trim Start (s)
              <input
                value={trimStartSec}
                onChange={(e) => setTrimStartSec(e.target.value)}
                placeholder="0"
                style={{ padding: '6px 8px', borderRadius: 7, border: '1px solid #334155', background: '#11182D', color: '#F8FAFC', fontSize: 11.5 }}
              />
            </label>
            <label style={{ display: 'flex', flexDirection: 'column', gap: 3, fontSize: 10.5, fontWeight: 700, color: '#94A3B8' }}>
              Trim End (s)
              <input
                value={trimEndSec}
                onChange={(e) => setTrimEndSec(e.target.value)}
                placeholder="Full"
                style={{ padding: '6px 8px', borderRadius: 7, border: '1px solid #334155', background: '#11182D', color: '#F8FAFC', fontSize: 11.5 }}
              />
            </label>
          </div>

          <button
            type="button"
            disabled={mastering || !activeVideoUrl}
            onClick={handleMasterIntoMp4}
            style={{
              padding: '8px 12px',
              borderRadius: 8,
              border: 'none',
              background: activeVideoUrl
                ? 'linear-gradient(90deg, #10B981, #0EA5E9)'
                : '#334155',
              color: '#FFFFFF',
              fontSize: 11.5,
              fontWeight: 900,
              cursor: mastering ? 'wait' : activeVideoUrl ? 'pointer' : 'not-allowed',
            }}
          >
            {mastering
              ? '🎞️ Mastering Color Grade + Voiceover + Music Into MP4…'
              : '🎞️ Master Visual FX + Voiceover + Music Into MP4'}
          </button>
        </div>
      )}
    </div>
  );
}

export function CreatorMarketplaceAndInfluencersHub({
  currentPrompt,
  currentCategory,
  currentAspectRatio,
  currentDuration,
  currentPreviewVideoUrl,
  onNotify,
  onLoadTemplateOrInfluencer,
}: {
  currentPrompt: string;
  currentCategory: CreatorCategoryId;
  currentAspectRatio: '16:9' | '9:16';
  currentDuration: number;
  currentPreviewVideoUrl?: string;
  onNotify: (msg: string) => void;
  onLoadTemplateOrInfluencer: (payload: {
    category: CreatorCategoryId;
    aspectRatio: '16:9' | '9:16';
    duration: number;
    prompt: string;
    avatarUrl?: string;
    promoteProductTitle?: string;
    promoteProductPriceUsd?: number;
    sourceLabel: string;
  }) => void;
}) {
  const [templates, setTemplates] = useState<any[]>([]);
  const [influencers, setInfluencers] = useState<any[]>([]);
  const [campaigns, setCampaigns] = useState<any[]>([]);
  const [earnings, setEarnings] = useState<any>(null);

  // Publish Template form
  const [showPublishTpl, setShowPublishTpl] = useState(false);
  const [tplTitle, setTplTitle] = useState('');
  const [tplPrompt, setTplPrompt] = useState(currentPrompt || '');
  const [tplPrice, setTplPrice] = useState('25');
  const [savingTpl, setSavingTpl] = useState(false);

  // Create AI Influencer Channel form
  const [showCreateInf, setShowCreateInf] = useState(false);
  const [infName, setInfName] = useState('');
  const [infHandle, setInfHandle] = useState('');
  const [infNiche, setInfNiche] = useState('Tech, Business & Lifestyle');
  const [infCategory, setInfCategory] = useState<CreatorCategoryId>('ai_presenters');
  const [infAvatarUrl, setInfAvatarUrl] = useState('');
  const [infPrompt, setInfPrompt] = useState('');
  const [savingInf, setSavingInf] = useState(false);

  const loadHub = () => {
    fetch('/api/v1/ai/creator-marketplace', { cache: 'no-store' })
      .then((r) => r.json())
      .then((d) => {
        if (Array.isArray(d?.templates)) setTemplates(d.templates);
        if (Array.isArray(d?.aiInfluencers)) setInfluencers(d.aiInfluencers);
        if (Array.isArray(d?.brandCampaigns)) setCampaigns(d.brandCampaigns);
        if (d?.earningsSummary) setEarnings(d.earningsSummary);
      })
      .catch(() => {});
  };

  useEffect(() => {
    loadHub();
  }, []);

  const handlePublishTemplate = async () => {
    if (tplTitle.trim().length < 4 || tplPrompt.trim().length < 10) {
      onNotify('Enter a template title and screenplay prompt (10+ characters).');
      return;
    }
    setSavingTpl(true);
    try {
      const res = await fetch('/api/v1/ai/creator-marketplace', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          action: 'publish_template',
          title: tplTitle.trim(),
          prompt: tplPrompt.trim(),
          priceCredits: Number(tplPrice || 0),
          category: currentCategory,
          aspectRatio: currentAspectRatio,
          duration: currentDuration,
          previewVideoUrl: currentPreviewVideoUrl,
        }),
      });
      const d = await res.json().catch(() => ({}));
      if (!res.ok || !d?.ok) throw new Error(d?.error || 'Could not publish template.');
      setShowPublishTpl(false);
      setTplTitle('');
      loadHub();
      onNotify('🎉 Template published to Creator Marketplace! You earn 90% royalty credits on every unlock.');
    } catch (err: any) {
      onNotify(err?.message || 'Failed to publish template.');
    } finally {
      setSavingTpl(false);
    }
  };

  const handleCreateInfluencer = async () => {
    if (infName.trim().length < 2 || infPrompt.trim().length < 8) {
      onNotify('Enter your AI Influencer name and signature episode prompt.');
      return;
    }
    setSavingInf(true);
    try {
      const res = await fetch('/api/v1/ai/creator-marketplace', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          action: 'create_influencer',
          name: infName.trim(),
          handle: infHandle.trim() || infName.trim(),
          niche: infNiche.trim(),
          category: infCategory,
          avatarUrl: infAvatarUrl.trim() || undefined,
          signaturePrompt: infPrompt.trim(),
        }),
      });
      const d = await res.json().catch(() => ({}));
      if (!res.ok || !d?.ok) throw new Error(d?.error || 'Could not create AI Influencer channel.');
      setShowCreateInf(false);
      setInfName('');
      setInfHandle('');
      setInfPrompt('');
      loadHub();
      onNotify(`🧑‍💼 AI Influencer Channel ${d.influencer?.handle || ''} launched!`);
    } catch (err: any) {
      onNotify(err?.message || 'Failed to create AI Influencer.');
    } finally {
      setSavingInf(false);
    }
  };

  const handleUseTemplate = async (tpl: any) => {
    try {
      await fetch('/api/v1/ai/creator-marketplace', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ action: 'use_template', templateId: tpl.id }),
      });
    } catch {}
    onLoadTemplateOrInfluencer({
      category: tpl.category || 'cinematic_lifestyle',
      aspectRatio: tpl.aspectRatio || '9:16',
      duration: Number(tpl.duration || 30),
      prompt: tpl.prompt,
      sourceLabel: `Template: ${tpl.title}`,
    });
  };

  return (
    <div data-vl-phase3-marketplace="true" style={{ display: 'flex', flexDirection: 'column', gap: 16 }}>
      {/* Creator Monetization & 90% Revenue Share Command Bar */}
      <div
        style={{
          padding: 18,
          borderRadius: 16,
          background:
            'linear-gradient(135deg, rgba(139, 92, 246, 0.2), rgba(16, 185, 129, 0.18), rgba(15, 23, 42, 0.96))',
          border: '1px solid rgba(167, 139, 250, 0.45)',
          display: 'flex',
          justifyContent: 'space-between',
          alignItems: 'center',
          flexWrap: 'wrap',
          gap: 12,
        }}
      >
        <div>
          <div style={{ fontSize: 11, fontWeight: 900, color: '#6EE7B7', textTransform: 'uppercase', letterSpacing: 0.7 }}>
            Phase 3 Creator Economy · 90% Creator Revenue Share
          </div>
          <div style={{ fontSize: 18, fontWeight: 900, color: '#FFFFFF', marginTop: 2 }}>
            🏪 Creator Template Marketplace, AI Influencer Channels &amp; Brand Bounties
          </div>
          <div style={{ fontSize: 12, color: '#CBD5E1', marginTop: 3 }}>
            Royalties Earned: <strong style={{ color: '#FDE68A' }}>{earnings?.royaltyCreditsEarned || 0} Credits</strong>
            {' · '}Studio Wallet: <strong style={{ color: '#6EE7B7' }}>{(earnings?.walletCredits || 0).toLocaleString()} Credits</strong>
            {' · '}Templates Published: <strong>{earnings?.publishedTemplatesCount || 0}</strong>
            {' · '}AI Influencer Channels: <strong>{earnings?.ownedInfluencersCount || 0}</strong>
          </div>
        </div>
        <div style={{ display: 'flex', gap: 8, flexWrap: 'wrap' }}>
          <button
            type="button"
            onClick={() => {
              setTplPrompt(currentPrompt || '');
              setShowPublishTpl((s) => !s);
            }}
            style={{
              padding: '9px 14px',
              borderRadius: 10,
              border: '1px solid rgba(52, 211, 153, 0.55)',
              background: 'rgba(16, 185, 129, 0.2)',
              color: '#A7F3D0',
              fontSize: 12,
              fontWeight: 900,
              cursor: 'pointer',
            }}
          >
            + Sell / Share Template
          </button>
          <button
            type="button"
            onClick={() => setShowCreateInf((s) => !s)}
            style={{
              padding: '9px 14px',
              borderRadius: 10,
              border: 'none',
              background: 'linear-gradient(90deg, #6366F1, #8B5CF6)',
              color: '#FFFFFF',
              fontSize: 12,
              fontWeight: 900,
              cursor: 'pointer',
            }}
          >
            + Launch AI Influencer Channel
          </button>
        </div>
      </div>

      {/* Publish Template Drawer */}
      {showPublishTpl && (
        <div style={{ padding: 16, borderRadius: 14, background: '#13192B', border: '1px solid #34D399', display: 'flex', flexDirection: 'column', gap: 10 }}>
          <div style={{ fontSize: 14, fontWeight: 900, color: '#6EE7B7' }}>
            🏪 Publish Prompt &amp; Style to Creator Marketplace (Earn 90% Royalty Credits on Every Unlock)
          </div>
          <div style={{ display: 'grid', gridTemplateColumns: '2fr 1fr', gap: 8 }}>
            <input
              value={tplTitle}
              onChange={(e) => setTplTitle(e.target.value)}
              placeholder="Template Title (e.g. '60s Golden-Hour Founder Documentary')…"
              style={{ padding: '8px 10px', borderRadius: 9, border: '1px solid #334155', background: '#0A0E1A', color: '#F8FAFC', fontSize: 12.5 }}
            />
            <input
              value={tplPrice}
              onChange={(e) => setTplPrice(e.target.value)}
              placeholder="Price in Credits (0 = Free, 25–250)"
              style={{ padding: '8px 10px', borderRadius: 9, border: '1px solid #334155', background: '#0A0E1A', color: '#F8FAFC', fontSize: 12.5 }}
            />
          </div>
          <textarea
            rows={3}
            value={tplPrompt}
            onChange={(e) => setTplPrompt(e.target.value)}
            placeholder="Screenplay & visual direction prompt…"
            style={{ padding: '8px 10px', borderRadius: 9, border: '1px solid #334155', background: '#0A0E1A', color: '#F8FAFC', fontSize: 12.5 }}
          />
          <div style={{ display: 'flex', gap: 8 }}>
            <button
              type="button"
              disabled={savingTpl}
              onClick={handlePublishTemplate}
              style={{ padding: '9px 16px', borderRadius: 9, border: 'none', background: '#10B981', color: '#042F2E', fontSize: 12.5, fontWeight: 900, cursor: 'pointer' }}
            >
              {savingTpl ? 'Publishing…' : '🚀 Publish to Marketplace'}
            </button>
            <button
              type="button"
              onClick={() => setShowPublishTpl(false)}
              style={{ padding: '9px 12px', borderRadius: 9, border: '1px solid #334155', background: '#1A2238', color: '#CBD5E1', fontSize: 12, fontWeight: 800, cursor: 'pointer' }}
            >
              Cancel
            </button>
          </div>
        </div>
      )}

      {/* Create Persistent AI Influencer Channel Drawer */}
      {showCreateInf && (
        <div style={{ padding: 16, borderRadius: 14, background: '#13192B', border: '1px solid #818CF8', display: 'flex', flexDirection: 'column', gap: 10 }}>
          <div style={{ fontSize: 14, fontWeight: 900, color: '#C7D2FE' }}>
            🧑‍💼 Create Your Persistent AI Influencer / Virtual Presenter Channel
          </div>
          <div style={{ display: 'grid', gridTemplateColumns: 'repeat(auto-fit, minmax(180px, 1fr))', gap: 8 }}>
            <input
              value={infName}
              onChange={(e) => setInfName(e.target.value)}
              placeholder="Persona Name (e.g. 'Zara Tech Host')…"
              style={{ padding: '8px 10px', borderRadius: 9, border: '1px solid #334155', background: '#0A0E1A', color: '#F8FAFC', fontSize: 12.5 }}
            />
            <input
              value={infHandle}
              onChange={(e) => setInfHandle(e.target.value)}
              placeholder="@handle (e.g. zara.tech.ai)…"
              style={{ padding: '8px 10px', borderRadius: 9, border: '1px solid #334155', background: '#0A0E1A', color: '#F8FAFC', fontSize: 12.5 }}
            />
            <input
              value={infNiche}
              onChange={(e) => setInfNiche(e.target.value)}
              placeholder="Channel Niche (e.g. Daily AI & Finance)…"
              style={{ padding: '8px 10px', borderRadius: 9, border: '1px solid #334155', background: '#0A0E1A', color: '#F8FAFC', fontSize: 12.5 }}
            />
            <select
              value={infCategory}
              onChange={(e) => setInfCategory(e.target.value as CreatorCategoryId)}
              style={{ padding: '8px 10px', borderRadius: 9, border: '1px solid #334155', background: '#0A0E1A', color: '#F8FAFC', fontSize: 12.5 }}
            >
              <option value="ai_presenters">🎙️ AI Presenters &amp; Avatars</option>
              <option value="cinematic_lifestyle">✨ Cinematic Lifestyle</option>
              <option value="motivational">🔥 Motivational &amp; Faith</option>
              <option value="business_ads">🛍️ Business &amp; Brand Host</option>
              <option value="educational">🎓 Educational &amp; Culinary</option>
              <option value="ai_animation">🎨 3D Animated Character</option>
            </select>
          </div>
          <input
            value={infAvatarUrl}
            onChange={(e) => setInfAvatarUrl(e.target.value)}
            placeholder="Optional Portrait Image URL (locks consistent character face across episodes)…"
            style={{ padding: '8px 10px', borderRadius: 9, border: '1px solid #334155', background: '#0A0E1A', color: '#F8FAFC', fontSize: 12.5 }}
          />
          <textarea
            rows={2}
            value={infPrompt}
            onChange={(e) => setInfPrompt(e.target.value)}
            placeholder="Signature Episode Style Prompt (e.g. 'Charismatic on-camera host Zara in a sunlit loft breaking down today’s top startup insight with warm studio lighting')…"
            style={{ padding: '8px 10px', borderRadius: 9, border: '1px solid #334155', background: '#0A0E1A', color: '#F8FAFC', fontSize: 12.5 }}
          />
          <div style={{ display: 'flex', gap: 8 }}>
            <button
              type="button"
              disabled={savingInf}
              onClick={handleCreateInfluencer}
              style={{ padding: '9px 16px', borderRadius: 9, border: 'none', background: '#6366F1', color: '#FFFFFF', fontSize: 12.5, fontWeight: 900, cursor: 'pointer' }}
            >
              {savingInf ? 'Creating…' : '✨ Save & Launch Channel'}
            </button>
            <button
              type="button"
              onClick={() => setShowCreateInf(false)}
              style={{ padding: '9px 12px', borderRadius: 9, border: '1px solid #334155', background: '#1A2238', color: '#CBD5E1', fontSize: 12, fontWeight: 800, cursor: 'pointer' }}
            >
              Cancel
            </button>
          </div>
        </div>
      )}

      {/* 1. AI INFLUENCER CHANNELS DIRECTORY */}
      <div style={{ padding: 16, borderRadius: 16, background: '#13192B', border: '1px solid #26314E', display: 'flex', flexDirection: 'column', gap: 12 }}>
        <div style={{ fontSize: 15, fontWeight: 900, color: '#FFFFFF' }}>
          🧑‍💼 AI Influencer &amp; Virtual Personality Channels ({influencers.length})
        </div>
        <div style={{ display: 'grid', gridTemplateColumns: 'repeat(auto-fit, minmax(265px, 1fr))', gap: 10 }}>
          {influencers.map((inf) => (
            <div
              key={inf.id}
              style={{
                padding: 13,
                borderRadius: 13,
                background: '#0C1222',
                border: '1px solid #283554',
                display: 'flex',
                flexDirection: 'column',
                gap: 8,
              }}
            >
              <div style={{ display: 'flex', alignItems: 'center', gap: 10 }}>
                <img
                  src={inf.avatarUrl}
                  alt={inf.name}
                  style={{ width: 46, height: 46, borderRadius: '50%', objectFit: 'cover', border: '2px solid #818CF8' }}
                />
                <div style={{ minWidth: 0 }}>
                  <div style={{ fontSize: 13, fontWeight: 900, color: '#F8FAFC', overflow: 'hidden', textOverflow: 'ellipsis', whiteSpace: 'nowrap' }}>
                    {inf.name}
                  </div>
                  <div style={{ fontSize: 11, color: '#6EE7B7', fontWeight: 800 }}>
                    {inf.handle} · {Number(inf.followersCount || 1).toLocaleString()} followers
                  </div>
                </div>
              </div>
              <div style={{ fontSize: 11.5, color: '#CBD5E1', lineHeight: 1.4 }}>{inf.bio}</div>
              <button
                type="button"
                onClick={() =>
                  onLoadTemplateOrInfluencer({
                    category: inf.category || 'ai_presenters',
                    aspectRatio: '9:16',
                    duration: 30,
                    prompt: inf.signaturePrompt,
                    avatarUrl: inf.avatarUrl,
                    sourceLabel: `AI Influencer ${inf.handle}`,
                  })
                }
                style={{
                  marginTop: 'auto',
                  padding: '8px 11px',
                  borderRadius: 9,
                  border: '1px solid rgba(129, 140, 248, 0.55)',
                  background: 'rgba(99, 102, 241, 0.2)',
                  color: '#E0E7FF',
                  fontSize: 11.5,
                  fontWeight: 900,
                  cursor: 'pointer',
                }}
              >
                🎬 Produce Episode as {inf.handle} →
              </button>
            </div>
          ))}
        </div>
      </div>

      {/* 2. ACTIVE BRAND SPONSORSHIP BOUNTIES */}
      <div style={{ padding: 16, borderRadius: 16, background: '#13192B', border: '1px solid #26314E', display: 'flex', flexDirection: 'column', gap: 12 }}>
        <div style={{ fontSize: 15, fontWeight: 900, color: '#FFFFFF' }}>
          🤝 Active Brand Commercial Bounties (Create Sponsored AI Ads &amp; Earn Affiliate Commission)
        </div>
        <div style={{ display: 'grid', gridTemplateColumns: 'repeat(auto-fit, minmax(265px, 1fr))', gap: 10 }}>
          {campaigns.map((camp) => (
            <div
              key={camp.id}
              style={{
                padding: 13,
                borderRadius: 13,
                background: '#0C1222',
                border: '1px solid rgba(52, 211, 153, 0.38)',
                display: 'flex',
                flexDirection: 'column',
                gap: 7,
              }}
            >
              <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center' }}>
                <span style={{ fontSize: 10.5, fontWeight: 900, color: '#6EE7B7' }}>{camp.brand}</span>
                <span style={{ fontSize: 11, fontWeight: 900, color: '#FDE68A' }}>
                  +{camp.rewardCredits} Credits · {camp.affiliateCommissionPct}% Comm.
                </span>
              </div>
              <div style={{ fontSize: 13, fontWeight: 900, color: '#F8FAFC' }}>{camp.title}</div>
              <div style={{ fontSize: 11.5, color: '#94A3B8', lineHeight: 1.4 }}>{camp.briefPrompt}</div>
              <button
                type="button"
                onClick={() =>
                  onLoadTemplateOrInfluencer({
                    category: camp.category || 'business_ads',
                    aspectRatio: '16:9',
                    duration: 30,
                    prompt: camp.briefPrompt,
                    promoteProductTitle: camp.productTitle,
                    promoteProductPriceUsd: camp.productPriceUsd,
                    sourceLabel: `${camp.brand} Bounty`,
                  })
                }
                style={{
                  marginTop: 'auto',
                  padding: '8px 11px',
                  borderRadius: 9,
                  border: 'none',
                  background: '#10B981',
                  color: '#042F2E',
                  fontSize: 11.5,
                  fontWeight: 900,
                  cursor: 'pointer',
                }}
              >
                🛍️ Create Sponsored Commercial →
              </button>
            </div>
          ))}
        </div>
      </div>

      {/* 3. REMIXABLE CREATOR TEMPLATE MARKETPLACE */}
      <div style={{ padding: 16, borderRadius: 16, background: '#13192B', border: '1px solid #26314E', display: 'flex', flexDirection: 'column', gap: 12 }}>
        <div style={{ fontSize: 15, fontWeight: 900, color: '#FFFFFF' }}>
          🏪 Remixable AI Video Template Marketplace ({templates.length} Verified Templates)
        </div>
        <div style={{ display: 'grid', gridTemplateColumns: 'repeat(auto-fit, minmax(255px, 1fr))', gap: 10 }}>
          {templates.map((tpl) => (
            <div
              key={tpl.id}
              style={{
                borderRadius: 13,
                overflow: 'hidden',
                background: '#0C1222',
                border: '1px solid #26314E',
                display: 'flex',
                flexDirection: 'column',
              }}
            >
              <div style={{ position: 'relative', aspectRatio: '16 / 9', background: '#000' }}>
                <video
                  src={tpl.previewVideoUrl}
                  poster={tpl.coverUrl || undefined}
                  muted
                  loop
                  playsInline
                  preload="metadata"
                  onMouseEnter={(e) => e.currentTarget.play().catch(() => {})}
                  onMouseLeave={(e) => e.currentTarget.pause()}
                  style={{ width: '100%', height: '100%', objectFit: 'cover', display: 'block' }}
                />
                <span
                  style={{
                    position: 'absolute',
                    top: 8,
                    right: 8,
                    padding: '2px 8px',
                    borderRadius: 999,
                    background: Number(tpl.priceCredits || 0) > 0 ? 'rgba(245, 158, 11, 0.94)' : 'rgba(16, 185, 129, 0.94)',
                    color: '#090D16',
                    fontSize: 10.5,
                    fontWeight: 900,
                  }}
                >
                  {Number(tpl.priceCredits || 0) > 0 ? `⚡ ${tpl.priceCredits} Credits` : 'FREE'}
                </span>
              </div>
              <div style={{ padding: 11, display: 'flex', flexDirection: 'column', gap: 6, flex: 1 }}>
                <div style={{ fontSize: 12.5, fontWeight: 900, color: '#F8FAFC' }}>{tpl.title}</div>
                <div style={{ fontSize: 11, color: '#94A3B8' }}>
                  by <strong style={{ color: '#A5B4FC' }}>@{tpl.authorUsername}</strong> · {tpl.duration}s · {tpl.aspectRatio} · {tpl.usesCount} remixes
                </div>
                <button
                  type="button"
                  onClick={() => handleUseTemplate(tpl)}
                  style={{
                    marginTop: 'auto',
                    padding: '7px 10px',
                    borderRadius: 8,
                    border: '1px solid rgba(167, 139, 250, 0.5)',
                    background: 'rgba(139, 92, 246, 0.18)',
                    color: '#EDE9FE',
                    fontSize: 11.5,
                    fontWeight: 900,
                    cursor: 'pointer',
                  }}
                >
                  ✨ Load &amp; Remix in Studio →
                </button>
              </div>
            </div>
          ))}
        </div>
      </div>
    </div>
  );
}
