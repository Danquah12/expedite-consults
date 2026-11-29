-- ============================================================================
-- Migration 004: Phase 3 — Side-by-Side Duet / Reaction Videos & Takeaway Cards
-- ============================================================================

ALTER TABLE public.videos
  ADD COLUMN IF NOT EXISTS duet_of_video_id uuid REFERENCES public.videos(id) ON DELETE SET NULL,
  ADD COLUMN IF NOT EXISTS duet_layout text CHECK (duet_layout IN ('split_50_50', 'pip_corner')),
  ADD COLUMN IF NOT EXISTS duets_count integer NOT NULL DEFAULT 0;

CREATE INDEX IF NOT EXISTS idx_videos_duet_of ON public.videos(duet_of_video_id);

CREATE TABLE IF NOT EXISTS public.video_takeaway_cards (
  video_id uuid PRIMARY KEY REFERENCES public.videos(id) ON DELETE CASCADE,
  title text NOT NULL DEFAULT 'Key Takeaways & Steps',
  bullets jsonb NOT NULL DEFAULT '[]'::jsonb,
  cta_label text NOT NULL DEFAULT '',
  cta_url text NOT NULL DEFAULT '',
  updated_at timestamptz NOT NULL DEFAULT now()
);
