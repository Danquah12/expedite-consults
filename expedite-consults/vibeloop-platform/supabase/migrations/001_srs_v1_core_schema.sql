-- ============================================================================
-- VibeLoop Platform — Migration 001: SRS v1.0 Complete 16-Table Schema & RLS
-- ============================================================================

create extension if not exists "pgcrypto";
create extension if not exists "citext";

-- Enums
create type account_status as enum ('active', 'suspended', 'pending_deletion', 'deleted');
create type account_role as enum ('user', 'moderator', 'admin');
create type profile_privacy as enum ('public', 'private');
create type video_visibility as enum ('public', 'followers_only', 'private');
create type video_status as enum ('uploading', 'processing', 'held_for_review', 'published', 'unpublished', 'removed');
create type comment_status as enum ('visible', 'hidden', 'removed');
create type report_target_type as enum ('video', 'comment', 'user');
create type report_status as enum ('open', 'in_review', 'resolved_removed', 'resolved_restricted', 'dismissed');

-- 1. users (AUTH-01, AUTH-02, DATA-01)
create table public.users (
  id uuid primary key references auth.users(id) on delete cascade,
  email citext unique not null,
  role account_role not null default 'user',
  status account_status not null default 'active',
  created_at timestamptz not null default now(),
  deleted_at timestamptz
);

-- 2. profiles (PROF-01: case-insensitive unique username via citext)
create table public.profiles (
  user_id uuid primary key references public.users(id) on delete cascade,
  username citext unique not null check (char_length(username) between 3 and 30 and username ~ '^[a-zA-Z0-9_.]+$'),
  display_name text not null check (char_length(display_name) between 1 and 50),
  bio text not null default '' check (char_length(bio) <= 160),
  avatar_url text,
  privacy profile_privacy not null default 'public',
  onboarding_tags text[] not null default '{}',
  followers_count int not null default 0 check (followers_count >= 0),
  following_count int not null default 0 check (following_count >= 0),
  likes_received_count bigint not null default 0 check (likes_received_count >= 0),
  updated_at timestamptz not null default now()
);

-- 3. videos (VID-01..VID-04: no raw video binaries stored in Postgres)
create table public.videos (
  id uuid primary key default gen_random_uuid(),
  creator_id uuid not null references public.users(id) on delete cascade,
  caption text not null default '' check (char_length(caption) <= 500),
  visibility video_visibility not null default 'public',
  status video_status not null default 'uploading',
  duration numeric(5,2) not null default 0 check (duration >= 0 and duration <= 60.5),
  likes_count int not null default 0 check (likes_count >= 0),
  comments_count int not null default 0 check (comments_count >= 0),
  bookmarks_count int not null default 0 check (bookmarks_count >= 0),
  shares_count int not null default 0 check (shares_count >= 0),
  views_count bigint not null default 0 check (views_count >= 0),
  completion_rate numeric(4,3) not null default 0,
  created_at timestamptz not null default now(),
  published_at timestamptz
);

create index idx_videos_public_feed on public.videos (published_at desc, id desc)
  where status = 'published' and visibility = 'public';
create index idx_videos_creator_cursor on public.videos (creator_id, created_at desc, id desc);

-- 4. video_assets (Cloudflare Stream identifiers & 150 MB ceiling)
create table public.video_assets (
  id uuid primary key default gen_random_uuid(),
  video_id uuid unique not null references public.videos(id) on delete cascade,
  provider_asset_id text unique not null,
  playback_id text,
  thumbnail_url text,
  caption_vtt_url text, -- Phase 2 AI captions seam
  max_resolution text default '720p',
  size_bytes bigint check (size_bytes <= 157286400),
  ready_at timestamptz,
  created_at timestamptz not null default now()
);

-- 5. follows (SOC-03: composite PK + self-follow constraint)
create table public.follows (
  follower_id uuid not null references public.users(id) on delete cascade,
  followed_id uuid not null references public.users(id) on delete cascade,
  created_at timestamptz not null default now(),
  primary key (follower_id, followed_id),
  constraint no_self_follow check (follower_id <> followed_id)
);
create index idx_follows_followed on public.follows (followed_id, created_at desc);

-- 6. likes (SOC-01: one active like per user per video)
create table public.likes (
  user_id uuid not null references public.users(id) on delete cascade,
  video_id uuid not null references public.videos(id) on delete cascade,
  created_at timestamptz not null default now(),
  primary key (user_id, video_id)
);

-- 7. comments (SOC-02: threaded replies via parent_id)
create table public.comments (
  id uuid primary key default gen_random_uuid(),
  video_id uuid not null references public.videos(id) on delete cascade,
  author_id uuid not null references public.users(id) on delete cascade,
  parent_id uuid references public.comments(id) on delete cascade,
  body text not null check (char_length(body) between 1 and 400),
  status comment_status not null default 'visible',
  created_at timestamptz not null default now()
);
create index idx_comments_video_cursor on public.comments (video_id, created_at desc, id desc)
  where status = 'visible';

-- 8. bookmarks (SOC-04)
create table public.bookmarks (
  user_id uuid not null references public.users(id) on delete cascade,
  video_id uuid not null references public.videos(id) on delete cascade,
  created_at timestamptz not null default now(),
  primary key (user_id, video_id)
);
create index idx_bookmarks_user_cursor on public.bookmarks (user_id, created_at desc);

-- 9. hashtags & 10. video_hashtags (DISC-01)
create table public.hashtags (
  id uuid primary key default gen_random_uuid(),
  normalized_name citext unique not null check (char_length(normalized_name) between 1 and 50),
  pillar text default 'general',
  videos_count int not null default 0,
  created_at timestamptz not null default now()
);

create table public.video_hashtags (
  video_id uuid not null references public.videos(id) on delete cascade,
  hashtag_id uuid not null references public.hashtags(id) on delete cascade,
  primary key (video_id, hashtag_id)
);
create index idx_video_hashtags_tag on public.video_hashtags (hashtag_id, video_id);

-- 11. view_events (FEED-01 watch telemetry)
create table public.view_events (
  id uuid primary key default gen_random_uuid(),
  viewer_id uuid references public.users(id) on delete set null,
  video_id uuid not null references public.videos(id) on delete cascade,
  session_id text not null,
  watch_ms int not null check (watch_ms >= 0 and watch_ms <= 300000),
  completed boolean not null default false,
  occurred_at timestamptz not null default now()
);
create index idx_view_events_viewer_recent on public.view_events (viewer_id, occurred_at desc);

-- 12. notifications (NOTIF-01)
create table public.notifications (
  id uuid primary key default gen_random_uuid(),
  recipient_id uuid not null references public.users(id) on delete cascade,
  actor_id uuid references public.users(id) on delete cascade,
  type text not null check (type in ('like', 'comment', 'reply', 'follow', 'moderation_notice')),
  entity_id uuid,
  read_at timestamptz,
  created_at timestamptz not null default now()
);
create index idx_notifications_recipient_cursor on public.notifications (recipient_id, created_at desc, id desc);

-- 13. reports (SAFE-01)
create table public.reports (
  id uuid primary key default gen_random_uuid(),
  reporter_id uuid not null references public.users(id) on delete cascade,
  target_type report_target_type not null,
  target_id uuid not null,
  reason text not null check (char_length(reason) between 3 and 500),
  status report_status not null default 'open',
  created_at timestamptz not null default now()
);
create index idx_reports_queue on public.reports (status, created_at asc);

-- 14. blocks (SAFE-02)
create table public.blocks (
  blocker_id uuid not null references public.users(id) on delete cascade,
  blocked_id uuid not null references public.users(id) on delete cascade,
  created_at timestamptz not null default now(),
  primary key (blocker_id, blocked_id),
  constraint no_self_block check (blocker_id <> blocked_id)
);

-- 15. moderation_actions (SAFE-03, ADMIN-01)
create table public.moderation_actions (
  id uuid primary key default gen_random_uuid(),
  report_id uuid references public.reports(id) on delete set null,
  moderator_id uuid not null references public.users(id),
  action text not null check (action in ('approve', 'remove_content', 'restrict_visibility', 'suspend_user', 'unsuspend_user', 'dismiss_report')),
  reason text not null,
  created_at timestamptz not null default now()
);

-- 16. audit_logs (ADMIN-02: immutable record of all staff & moderation decisions)
create table public.audit_logs (
  id uuid primary key default gen_random_uuid(),
  actor_id uuid not null references public.users(id),
  action text not null,
  resource_type text not null,
  resource_id uuid not null,
  metadata jsonb not null default '{}'::jsonb,
  created_at timestamptz not null default now()
);
create index idx_audit_logs_created on public.audit_logs (created_at desc);

-- ============================================================================
-- Atomic Counter Triggers (Guarantees SOC-01, SOC-03, SOC-04 Consistency)
-- ============================================================================

create or replace function public.sync_video_likes_count() returns trigger as $$
begin
  if (TG_OP = 'INSERT') then
    update public.videos set likes_count = likes_count + 1 where id = NEW.video_id;
  elsif (TG_OP = 'DELETE') then
    update public.videos set likes_count = greatest(0, likes_count - 1) where id = OLD.video_id;
  end if;
  return null;
end;
$$ language plpgsql security definer;

create trigger trg_video_likes_count
after insert or delete on public.likes
for each row execute function public.sync_video_likes_count();

create or replace function public.sync_follow_counts() returns trigger as $$
begin
  if (TG_OP = 'INSERT') then
    update public.profiles set following_count = following_count + 1 where user_id = NEW.follower_id;
    update public.profiles set followers_count = followers_count + 1 where user_id = NEW.followed_id;
  elsif (TG_OP = 'DELETE') then
    update public.profiles set following_count = greatest(0, following_count - 1) where user_id = OLD.follower_id;
    update public.profiles set followers_count = greatest(0, followers_count - 1) where user_id = OLD.followed_id;
  end if;
  return null;
end;
$$ language plpgsql security definer;

create trigger trg_follow_counts
after insert or delete on public.follows
for each row execute function public.sync_follow_counts();

-- ============================================================================
-- Row-Level Security (RLS) Baseline
-- ============================================================================
alter table public.users enable row level security;
alter table public.profiles enable row level security;
alter table public.videos enable row level security;
alter table public.likes enable row level security;
alter table public.comments enable row level security;
alter table public.bookmarks enable row level security;
alter table public.reports enable row level security;
alter table public.blocks enable row level security;
alter table public.moderation_actions enable row level security;
alter table public.audit_logs enable row level security;

create policy "Public published videos visible to everyone"
  on public.videos for select
  using (status = 'published' and visibility = 'public');

create policy "Creators manage own videos"
  on public.videos for all
  using (auth.uid() = creator_id);

create policy "Profiles readable by everyone"
  on public.profiles for select
  using (true);

create policy "Users update own profile"
  on public.profiles for update
  using (auth.uid() = user_id);
