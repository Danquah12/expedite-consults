-- ============================================================================
-- VibeLoop Migration 003: Phase 2 Auto-Captions (CC), Audio Tracks & Creator Tips
-- ============================================================================

CREATE TABLE IF NOT EXISTS public.audio_tracks (
  id TEXT PRIMARY KEY,
  title TEXT NOT NULL,
  artist TEXT NOT NULL,
  bpm INTEGER NOT NULL DEFAULT 0,
  category TEXT NOT NULL DEFAULT 'Original',
  preview_url TEXT,
  created_at TIMESTAMPTZ NOT NULL DEFAULT NOW()
);

ALTER TABLE public.videos
  ADD COLUMN IF NOT EXISTS audio_track_id TEXT REFERENCES public.audio_tracks(id) DEFAULT 'original';

CREATE TABLE IF NOT EXISTS public.video_captions (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  video_id UUID NOT NULL REFERENCES public.videos(id) ON DELETE CASCADE,
  lang TEXT NOT NULL DEFAULT 'en',
  cues JSONB NOT NULL DEFAULT '[]'::jsonb,
  updated_at TIMESTAMPTZ NOT NULL DEFAULT NOW(),
  UNIQUE (video_id, lang)
);

CREATE TABLE IF NOT EXISTS public.creator_wallets (
  user_id UUID PRIMARY KEY REFERENCES public.users(id) ON DELETE CASCADE,
  coin_balance INTEGER NOT NULL DEFAULT 1500 CHECK (coin_balance >= 0),
  lifetime_earned_coins INTEGER NOT NULL DEFAULT 0 CHECK (lifetime_earned_coins >= 0),
  updated_at TIMESTAMPTZ NOT NULL DEFAULT NOW()
);

CREATE TABLE IF NOT EXISTS public.creator_tips (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  sender_id UUID NOT NULL REFERENCES public.users(id) ON DELETE CASCADE,
  recipient_id UUID NOT NULL REFERENCES public.users(id) ON DELETE CASCADE,
  video_id UUID REFERENCES public.videos(id) ON DELETE SET NULL,
  tier_id TEXT NOT NULL,
  coins INTEGER NOT NULL CHECK (coins > 0),
  note TEXT DEFAULT '',
  created_at TIMESTAMPTZ NOT NULL DEFAULT NOW(),
  CONSTRAINT no_self_tip CHECK (sender_id <> recipient_id)
);

CREATE INDEX IF NOT EXISTS idx_creator_tips_recipient ON public.creator_tips (recipient_id, created_at DESC);
