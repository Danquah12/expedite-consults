'use client';

import React, { useCallback, useEffect, useState } from 'react';
import { AI_REMIX_STORAGE_KEY, inferRemixCategoryFromVideo } from '@/lib/video-remix-and-viral-share';

interface CompanionChapter {
  timeSec: number;
  label: string;
  insight: string;
}

interface AiCompanionData {
  provider: string;
  summary: string;
  takeaways: string[];
  chapters: CompanionChapter[];
  discussionPrompt: string;
  reactionScript: {
    hook: string;
    script: string;
    hashtags: string[];
    studioPrompt: string;
  };
}

interface TimestampedNote {
  id: string;
  author: string;
  timeSec: number;
  text: string;
  createdAt: string;
}

const NOTES_STORAGE_PREFIX = 'vl_tube_timestamp_notes_v1::';

const DISCUSSION_LANGUAGES = [
  { code: 'original', label: '🌐 Original' },
  { code: 'English', label: '🇬🇧 English' },
  { code: 'French', label: '🇫🇷 Français' },
  { code: 'Spanish', label: '🇪🇸 Español' },
  { code: 'Twi (Akan)', label: '🇬🇭 Twi' },
  { code: 'Yoruba', label: '🇳🇬 Yorùbá' },
  { code: 'Swahili', label: '🇰🇪 Kiswahili' },
  { code: 'Hindi', label: '🇮🇳 हिन्दी' },
  { code: 'Portuguese', label: '🇧🇷 Português' },
  { code: 'Arabic', label: '🇦🇪 العربية' },
];

function fmtTimestamp(sec: number): string {
  const s = Math.max(0, Math.floor(Number(sec || 0)));
  const h = Math.floor(s / 3600);
  const m = Math.floor((s % 3600) / 60);
  const r = s % 60;
  if (h > 0) return `${h}:${String(m).padStart(2, '0')}:${String(r).padStart(2, '0')}`;
  return `${String(m).padStart(2, '0')}:${String(r).padStart(2, '0')}`;
}

export function YouTubeAiCompanionPanel({
  video,
  initialTab = 'summary',
  getCurrentPlaybackSec,
  onSeekTo,
  onLaunchAiReaction,
  onLaunchWatchParty,
  onNotify,
}: {
  video: any;
  initialTab?: 'summary' | 'notes' | 'react';
  getCurrentPlaybackSec: () => number;
  onSeekTo: (sec: number) => void;
  onLaunchAiReaction: () => void;
  onLaunchWatchParty?: () => void;
  onNotify: (msg: string) => void;
}) {
  const [activeTab, setActiveTab] = useState<'summary' | 'notes' | 'react'>(initialTab);
  const [loadingAi, setLoadingAi] = useState(false);
  const [companion, setCompanion] = useState<AiCompanionData | null>(null);
  const [companionVideoId, setCompanionVideoId] = useState<string>('');

  // Timestamped community notes + live multilingual room translation
  const [notes, setNotes] = useState<TimestampedNote[]>([]);
  const [noteInput, setNoteInput] = useState('');
  const [noteAuthor, setNoteAuthor] = useState('Viewer');
  const [targetLang, setTargetLang] = useState('original');
  const [translating, setTranslating] = useState(false);
  const [translatedMap, setTranslatedMap] = useState<Record<string, string>>({});

  const vidId = String(video?.id || '');
  const cleanTitle = String(video?.caption || 'VibeLoop Video')
    .replace(/#[a-zA-Z0-9_]+/g, '')
    .trim();

  // Load saved timestamped notes whenever video changes
  useEffect(() => {
    if (!vidId) return;
    setTranslatedMap({});
    setTargetLang('original');
    try {
      const raw = localStorage.getItem(`${NOTES_STORAGE_PREFIX}${vidId}`);
      if (raw) {
        const parsed = JSON.parse(raw);
        if (Array.isArray(parsed)) {
          setNotes(parsed);
          return;
        }
      }
    } catch {}
    setNotes([
      {
        id: `seed-${vidId}-1`,
        author: 'VibeLoop Community',
        timeSec: 15,
        text: `Drop your thoughts pinned to the exact second you love in "${cleanTitle.slice(0, 48)}"!`,
        createdAt: new Date().toISOString(),
      },
    ]);
  }, [vidId, cleanTitle]);

  const loadAiCompanion = useCallback(async () => {
    if (!video?.id) return;
    setLoadingAi(true);
    try {
      const res = await fetch('/api/v1/youtube-growth', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          action: 'ai_companion',
          videoId: video.id,
          title: cleanTitle,
          creator: video.creatorUsername || video.authorName || 'creator',
          hashtags: Array.isArray(video.hashtags) ? video.hashtags : [],
          durationSec: Number(video.duration || 600),
          linkedProductTitle: video.linkedProduct?.title || '',
        }),
      });
      const data = await res.json();
      if (data?.ok && data.companion) {
        setCompanion(data.companion);
        setCompanionVideoId(String(video.id));
      }
    } catch {
      onNotify('Could not reach Gemini AI Companion right now — try again in a moment.');
    } finally {
      setLoadingAi(false);
    }
  }, [video, cleanTitle, onNotify]);

  // Reset AI data when switching to a different video
  useEffect(() => {
    if (vidId && companionVideoId && companionVideoId !== vidId) {
      setCompanion(null);
      setCompanionVideoId('');
    }
  }, [vidId, companionVideoId]);

  const handleAddTimestampedNote = () => {
    const txt = noteInput.trim();
    if (!txt || !vidId) return;
    const atSec = Math.max(0, Math.round(getCurrentPlaybackSec()));
    const nextNote: TimestampedNote = {
      id: `note-${Date.now().toString(36)}-${Math.random().toString(36).slice(2, 5)}`,
      author: noteAuthor.trim() || 'Viewer',
      timeSec: atSec,
      text: txt,
      createdAt: new Date().toISOString(),
    };
    const nextList = [nextNote, ...notes].slice(0, 50);
    setNotes(nextList);
    setNoteInput('');
    try {
      localStorage.setItem(`${NOTES_STORAGE_PREFIX}${vidId}`, JSON.stringify(nextList));
    } catch {}
    onNotify(`📌 Pinned note at ${fmtTimestamp(atSec)}!`);
  };

  const handleTranslateNotes = async (lang: string) => {
    setTargetLang(lang);
    if (lang === 'original') {
      setTranslatedMap({});
      return;
    }
    if (notes.length === 0) return;
    setTranslating(true);
    try {
      const res = await fetch('/api/v1/youtube-growth', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          action: 'translate_notes',
          targetLang: lang,
          items: notes.slice(0, 15).map((n) => ({ id: n.id, text: n.text })),
        }),
      });
      const data = await res.json();
      if (data?.ok && data.translations) {
        setTranslatedMap(data.translations);
      }
    } catch {
      onNotify('Translation temporarily unavailable.');
    } finally {
      setTranslating(false);
    }
  };

  const handleOpenReactionInAiStudio = () => {
    const category = inferRemixCategoryFromVideo(video);
    const handle = String(video?.creatorUsername || video?.authorName || 'creator').replace(/^@/, '');
    const customPrompt =
      companion?.reactionScript?.studioPrompt ||
      `Create an engaging 20-second creator reaction & commentary video responding to "${cleanTitle}" (from @${handle}): bold opening hook, expressive pacing, crisp studio lighting, subtitles, and an interactive call-to-action.`;
    const payload = {
      sourceVideoId: String(video?.id || ''),
      sourceTitle: cleanTitle.slice(0, 110),
      sourceCreator: `@${handle}`,
      category,
      aspectRatio: '9:16' as const,
      duration: 20,
      prompt: customPrompt,
      ...(video?.coverUrl ? { referenceImageUrl: video.coverUrl } : {}),
      stagedAt: new Date().toISOString(),
    };
    try {
      sessionStorage.setItem(AI_REMIX_STORAGE_KEY, JSON.stringify(payload));
      sessionStorage.setItem('vl_ai_studio_initial_tab', 'ai_video');
      window.dispatchEvent(new CustomEvent('vl:open-ai-remix', { detail: payload }));
    } catch {}
    onNotify('🎬 Loaded Gemini reaction script into VibeLoop AI Creator Studio!');
    onLaunchAiReaction();
  };

  if (!video) return null;

  return (
    <div
      data-vl-youtube-ai-companion="true"
      style={{
        padding: '14px 16px',
        borderRadius: 16,
        background: 'linear-gradient(180deg, rgba(17, 24, 45, 0.96), rgba(11, 16, 32, 0.98))',
        border: '1px solid rgba(129, 140, 248, 0.35)',
        display: 'flex',
        flexDirection: 'column',
        gap: 12,
      }}
    >
      {/* Companion Top Header & Tabs */}
      <div style={{ display: 'flex', alignItems: 'center', justifyContent: 'space-between', flexWrap: 'wrap', gap: 8 }}>
        <div style={{ display: 'flex', alignItems: 'center', gap: 8, flexWrap: 'wrap' }}>
          <span
            style={{
              padding: '3px 9px',
              borderRadius: 999,
              background: 'linear-gradient(90deg, rgba(99, 102, 241, 0.3), rgba(16, 185, 129, 0.25))',
              border: '1px solid rgba(129, 140, 248, 0.5)',
              color: '#E0E7FF',
              fontSize: 10.5,
              fontWeight: 900,
              letterSpacing: '0.04em',
            }}
          >
            ✨ GEMINI AI COMPANION
          </span>
          <div style={{ display: 'inline-flex', gap: 4, background: '#090D1A', padding: 3, borderRadius: 999, border: '1px solid #222D4A' }}>
            {[
              { id: 'summary' as const, label: '✨ Summary & Chapters' },
              { id: 'notes' as const, label: `💬 Timestamp Notes (${notes.length})` },
              { id: 'react' as const, label: '🎬 Make Reaction Video' },
            ].map((t) => (
              <button
                key={t.id}
                type="button"
                onClick={() => {
                  setActiveTab(t.id);
                  if ((t.id === 'summary' || t.id === 'react') && !companion && !loadingAi) {
                    loadAiCompanion();
                  }
                }}
                style={{
                  padding: '5px 11px',
                  borderRadius: 999,
                  border: 'none',
                  background: activeTab === t.id ? '#253256' : 'transparent',
                  color: activeTab === t.id ? '#FFFFFF' : '#94A3B8',
                  fontSize: 11.5,
                  fontWeight: 800,
                  cursor: 'pointer',
                }}
              >
                {t.label}
              </button>
            ))}
          </div>
        </div>

        <div style={{ display: 'flex', gap: 6, flexWrap: 'wrap' }}>
          {onLaunchWatchParty && (
            <button
              type="button"
              onClick={onLaunchWatchParty}
              style={{
                padding: '6px 12px',
                borderRadius: 999,
                border: '1px solid rgba(52, 211, 153, 0.5)',
                background: 'rgba(16, 185, 129, 0.16)',
                color: '#6EE7B7',
                fontSize: 11.5,
                fontWeight: 800,
                cursor: 'pointer',
              }}
            >
              🎉 Watch Together
            </button>
          )}
          <button
            type="button"
            onClick={loadAiCompanion}
            disabled={loadingAi}
            style={{
              padding: '6px 12px',
              borderRadius: 999,
              border: '1px solid rgba(129, 140, 248, 0.55)',
              background: 'rgba(99, 102, 241, 0.2)',
              color: '#C7D2FE',
              fontSize: 11.5,
              fontWeight: 800,
              cursor: loadingAi ? 'wait' : 'pointer',
            }}
          >
            {loadingAi ? '⟳ Analyzing…' : companion ? '↻ Refresh AI Guide' : '✨ Generate AI Summary & Chapters'}
          </button>
        </div>
      </div>

      {/* TAB 1: SUMMARY & JUMPABLE CHAPTERS */}
      {activeTab === 'summary' && (
        <div style={{ display: 'flex', flexDirection: 'column', gap: 10 }}>
          {!companion && !loadingAi ? (
            <div
              style={{
                padding: '12px 14px',
                borderRadius: 12,
                background: '#0B1021',
                border: '1px dashed #2E3A5E',
                display: 'flex',
                alignItems: 'center',
                justifyContent: 'space-between',
                flexWrap: 'wrap',
                gap: 10,
              }}
            >
              <div style={{ fontSize: 12.5, color: '#CBD5E1' }}>
                Get an instant <strong style={{ color: '#A5B4FC' }}>Gemini AI Summary</strong>, key takeaways, jumpable chapter timestamps, and a ready-to-shoot reaction script for this video.
              </div>
              <button
                type="button"
                onClick={loadAiCompanion}
                style={{
                  padding: '8px 15px',
                  borderRadius: 10,
                  border: 'none',
                  background: 'linear-gradient(135deg, #6366F1, #10B981)',
                  color: '#FFFFFF',
                  fontSize: 12,
                  fontWeight: 900,
                  cursor: 'pointer',
                }}
              >
                ✨ Analyze Video Now
              </button>
            </div>
          ) : loadingAi ? (
            <div style={{ padding: 14, borderRadius: 12, background: '#0B1021', color: '#A5B4FC', fontSize: 12.5, fontWeight: 700 }}>
              ⟳ Gemini AI is generating summary, jumpable chapters &amp; creator reaction script…
            </div>
          ) : companion ? (
            <>
              <div style={{ padding: '11px 13px', borderRadius: 12, background: '#0B1021', border: '1px solid #222D4A', fontSize: 12.5, color: '#E2E8F0', lineHeight: 1.5 }}>
                {companion.summary}
              </div>

              {companion.takeaways.length > 0 && (
                <div style={{ display: 'grid', gridTemplateColumns: 'repeat(auto-fit, minmax(230px, 1fr))', gap: 8 }}>
                  {companion.takeaways.map((tk, i) => (
                    <div
                      key={i}
                      style={{
                        padding: '8px 10px',
                        borderRadius: 10,
                        background: '#111830',
                        border: '1px solid #233054',
                        fontSize: 12,
                        color: '#CBD5E1',
                        lineHeight: 1.4,
                      }}
                    >
                      <span style={{ color: '#34D399', fontWeight: 900, marginRight: 5 }}>•</span>
                      {tk}
                    </div>
                  ))}
                </div>
              )}

              {/* Jumpable Chapters */}
              <div>
                <div style={{ fontSize: 11.5, fontWeight: 900, color: '#94A3B8', marginBottom: 6 }}>
                  ⏱️ JUMPABLE CHAPTERS (Click any timestamp to seek the player)
                </div>
                <div style={{ display: 'flex', gap: 7, flexWrap: 'wrap' }}>
                  {companion.chapters.map((ch, idx) => (
                    <button
                      key={`${ch.timeSec}-${idx}`}
                      type="button"
                      onClick={() => {
                        onSeekTo(ch.timeSec);
                        onNotify(`⏩ Jumped to ${fmtTimestamp(ch.timeSec)} — ${ch.label}`);
                      }}
                      title={ch.insight}
                      style={{
                        padding: '7px 11px',
                        borderRadius: 10,
                        border: '1px solid rgba(56, 189, 248, 0.4)',
                        background: '#0C1429',
                        color: '#F8FAFC',
                        fontSize: 11.5,
                        fontWeight: 800,
                        cursor: 'pointer',
                        display: 'inline-flex',
                        alignItems: 'center',
                        gap: 6,
                      }}
                    >
                      <span style={{ color: '#38BDF8', fontFamily: 'monospace', fontWeight: 900 }}>
                        {fmtTimestamp(ch.timeSec)}
                      </span>
                      <span>{ch.label}</span>
                    </button>
                  ))}
                </div>
              </div>
            </>
          ) : null}
        </div>
      )}

      {/* TAB 2: TIMESTAMPED COMMUNITY NOTES & MULTILINGUAL ROOM */}
      {activeTab === 'notes' && (
        <div style={{ display: 'flex', flexDirection: 'column', gap: 10 }}>
          {companion?.discussionPrompt && (
            <div style={{ padding: '8px 12px', borderRadius: 10, background: 'rgba(99, 102, 241, 0.14)', border: '1px solid rgba(129, 140, 248, 0.35)', fontSize: 12, color: '#E0E7FF', fontWeight: 700 }}>
              💬 Topic Starter: {companion.discussionPrompt}
            </div>
          )}

          <div style={{ display: 'flex', gap: 8, flexWrap: 'wrap', alignItems: 'center' }}>
            <input
              value={noteAuthor}
              onChange={(e) => setNoteAuthor(e.target.value)}
              placeholder="Your name"
              style={{
                width: 112,
                padding: '8px 10px',
                borderRadius: 9,
                border: '1px solid #334155',
                background: '#090D1A',
                color: '#6EE7B7',
                fontSize: 12,
                fontWeight: 700,
              }}
            />
            <input
              value={noteInput}
              onChange={(e) => setNoteInput(e.target.value)}
              onKeyDown={(e) => {
                if (e.key === 'Enter') handleAddTimestampedNote();
              }}
              placeholder="Write a note pinned to the current video timestamp…"
              style={{
                flex: 1,
                minWidth: 200,
                padding: '8px 12px',
                borderRadius: 9,
                border: '1px solid #334155',
                background: '#090D1A',
                color: '#F8FAFC',
                fontSize: 12.5,
              }}
            />
            <button
              type="button"
              onClick={handleAddTimestampedNote}
              style={{
                padding: '8px 14px',
                borderRadius: 9,
                border: 'none',
                background: '#10B981',
                color: '#042F2E',
                fontSize: 12,
                fontWeight: 900,
                cursor: 'pointer',
              }}
            >
              📌 Pin Note
            </button>
            <select
              value={targetLang}
              onChange={(e) => handleTranslateNotes(e.target.value)}
              aria-label="Translate discussion room"
              style={{
                padding: '8px 10px',
                borderRadius: 9,
                border: '1px solid #334155',
                background: '#131C35',
                color: '#BAE6FD',
                fontSize: 11.5,
                fontWeight: 800,
              }}
            >
              {DISCUSSION_LANGUAGES.map((l) => (
                <option key={l.code} value={l.code}>
                  {l.label}
                </option>
              ))}
            </select>
          </div>

          {translating && (
            <div style={{ fontSize: 11.5, color: '#7DD3FC', fontWeight: 700 }}>
              🌍 Translating global discussion into {targetLang}…
            </div>
          )}

          <div style={{ display: 'flex', flexDirection: 'column', gap: 6, maxHeight: 200, overflowY: 'auto' }}>
            {notes.map((n) => (
              <div
                key={n.id}
                style={{
                  padding: '8px 11px',
                  borderRadius: 10,
                  background: '#0B1021',
                  border: '1px solid #1E2942',
                  display: 'flex',
                  alignItems: 'flex-start',
                  gap: 9,
                  fontSize: 12.5,
                }}
              >
                <button
                  type="button"
                  onClick={() => {
                    onSeekTo(n.timeSec);
                    onNotify(`⏩ Jumped to ${fmtTimestamp(n.timeSec)}`);
                  }}
                  style={{
                    padding: '2px 7px',
                    borderRadius: 6,
                    border: '1px solid rgba(56, 189, 248, 0.45)',
                    background: 'rgba(56, 189, 248, 0.14)',
                    color: '#7DD3FC',
                    fontSize: 11,
                    fontFamily: 'monospace',
                    fontWeight: 900,
                    cursor: 'pointer',
                    flexShrink: 0,
                  }}
                >
                  {fmtTimestamp(n.timeSec)}
                </button>
                <div style={{ lineHeight: 1.4 }}>
                  <strong style={{ color: '#6EE7B7', marginRight: 6 }}>{n.author}:</strong>
                  <span style={{ color: '#F1F5F9' }}>{translatedMap[n.id] || n.text}</span>
                </div>
              </div>
            ))}
          </div>
        </div>
      )}

      {/* TAB 3: MAKE MY REACTION / FOLLOW-UP VIDEO IN AI STUDIO */}
      {activeTab === 'react' && (
        <div style={{ display: 'flex', flexDirection: 'column', gap: 10 }}>
          <div style={{ padding: 13, borderRadius: 12, background: '#0B1021', border: '1px solid #263357', display: 'flex', flexDirection: 'column', gap: 8 }}>
            <div style={{ fontSize: 12, fontWeight: 900, color: '#FDE68A' }}>
              🔥 Opening Hook: {companion?.reactionScript?.hook || `Wait until you see this moment in "${cleanTitle.slice(0, 56)}" — here's my take!`}
            </div>
            <div style={{ fontSize: 12, color: '#CBD5E1', whiteSpace: 'pre-line', lineHeight: 1.5 }}>
              {companion?.reactionScript?.script ||
                `Scene 1 (0–5s): Bold close-up hook reacting to "${cleanTitle.slice(0, 56)}".\nScene 2 (5–15s): Break down the key takeaway in your own voice.\nScene 3 (15–20s): Invite VibeLoop followers to vote & explore VL Market.`}
            </div>
            <div style={{ display: 'flex', gap: 6, flexWrap: 'wrap' }}>
              {(companion?.reactionScript?.hashtags || ['#VibeLoopReaction', '#VLTube', '#AIStudio']).map((h) => (
                <span
                  key={h}
                  style={{
                    padding: '2px 8px',
                    borderRadius: 999,
                    background: 'rgba(99, 102, 241, 0.2)',
                    color: '#C7D2FE',
                    fontSize: 11,
                    fontWeight: 800,
                  }}
                >
                  {h}
                </span>
              ))}
            </div>
          </div>
          <div style={{ display: 'flex', justifyContent: 'flex-end' }}>
            <button
              type="button"
              onClick={handleOpenReactionInAiStudio}
              style={{
                padding: '9px 18px',
                borderRadius: 11,
                border: 'none',
                background: 'linear-gradient(135deg, #6366F1, #10B981)',
                color: '#FFFFFF',
                fontSize: 12.5,
                fontWeight: 900,
                cursor: 'pointer',
              }}
            >
              🎬 Open Reaction Script in VibeLoop AI Studio →
            </button>
          </div>
        </div>
      )}
    </div>
  );
}
