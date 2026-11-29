-- ============================================================================
-- VibeLoop Platform — Migration 002: Sprint 2 Accounts, Profiles & Privacy RLS
-- ============================================================================

-- 1. Automatic Profile Provisioning on Supabase Auth Sign-Up (AUTH-01, PROF-01)
create or replace function public.handle_new_auth_user()
returns trigger as $$
declare
  raw_username text;
  candidate_username text;
  suffix int := 0;
begin
  insert into public.users (id, email, role, status)
  values (NEW.id, NEW.email, 'user', 'active')
  on conflict (id) do nothing;

  raw_username := coalesce(
    regexp_replace(NEW.raw_user_meta_data->>'username', '[^a-zA-Z0-9_.]', '', 'g'),
    regexp_replace(split_part(NEW.email, '@', 1), '[^a-zA-Z0-9_.]', '', 'g')
  );

  if char_length(raw_username) < 3 then
    raw_username := 'creator_' || substr(replace(NEW.id::text, '-', ''), 1, 6);
  end if;
  raw_username := substr(raw_username, 1, 24);
  candidate_username := raw_username;

  -- Collision-safe case-insensitive username assignment
  while exists (select 1 from public.profiles where username = candidate_username::citext) loop
    suffix := suffix + 1;
    candidate_username := raw_username || '_' || suffix::text;
  end loop;

  insert into public.profiles (user_id, username, display_name, privacy)
  values (
    NEW.id,
    candidate_username,
    coalesce(nullif(trim(NEW.raw_user_meta_data->>'display_name'), ''), candidate_username),
    'public'
  )
  on conflict (user_id) do nothing;

  return NEW;
end;
$$ language plpgsql security definer;

drop trigger if exists on_auth_user_created on auth.users;
create trigger on_auth_user_created
  after insert on auth.users
  for each row execute function public.handle_new_auth_user();

-- 2. Case-Insensitive Username Availability RPC (PROF-01)
create or replace function public.check_username_available(candidate text, current_user_id uuid default null)
returns boolean as $$
declare
  cleaned text := trim(leading '@' from trim(candidate));
begin
  if cleaned !~ '^[a-zA-Z0-9_.]{3,30}$' then
    return false;
  end if;

  return not exists (
    select 1
    from public.profiles p
    where p.username = cleaned::citext
      and (current_user_id is null or p.user_id <> current_user_id)
  );
end;
$$ language plpgsql stable security definer;

-- 3. Avatar Storage Bucket & Scoped Upload Policies (PROF-01)
insert into storage.buckets (id, name, public, file_size_limit, allowed_mime_types)
values (
  'avatars',
  'avatars',
  true,
  5242880, -- 5 MB avatar limit
  array['image/jpeg', 'image/png', 'image/webp']
)
on conflict (id) do nothing;

create policy "Avatar images publicly readable"
  on storage.objects for select
  using (bucket_id = 'avatars');

create policy "Users upload only to their own avatar folder"
  on storage.objects for insert
  with check (
    bucket_id = 'avatars'
    and auth.uid()::text = (storage.foldername(name))[1]
  );

create policy "Users update or delete only their own avatar"
  on storage.objects for update
  using (
    bucket_id = 'avatars'
    and auth.uid()::text = (storage.foldername(name))[1]
  );

-- 4. Privacy & Block-Aware RLS Policies (SAFE-02, PROF-01)
create policy "Users read own user record"
  on public.users for select
  using (auth.uid() = id);

create policy "Users manage own blocks"
  on public.blocks for all
  using (auth.uid() = blocker_id);

create policy "Followers-only videos visible to followers"
  on public.videos for select
  using (
    status = 'published'
    and visibility = 'followers_only'
    and exists (
      select 1 from public.follows f
      where f.follower_id = auth.uid()
        and f.followed_id = videos.creator_id
    )
    and not exists (
      select 1 from public.blocks b
      where (b.blocker_id = videos.creator_id and b.blocked_id = auth.uid())
         or (b.blocker_id = auth.uid() and b.blocked_id = videos.creator_id)
    )
  );
