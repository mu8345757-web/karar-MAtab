-- ============================================================================
-- Karar Matab — Persistent User Session Metadata (Supabase / PostgreSQL)
-- Keeps non-sensitive remember-session & last-visit tracking per user.
-- Real authentication tokens are managed securely by Supabase Auth
-- (persistSession: true, autoRefreshToken: true in localStorage).
-- ============================================================================

create table if not exists public.user_sessions_meta (
  id uuid primary key default gen_random_uuid(),
  user_id uuid not null unique references auth.users(id) on delete cascade,
  email text not null,
  remember_me boolean not null default true,
  last_device_label text,
  last_seen_at timestamptz not null default now(),
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now()
);

create index if not exists idx_user_sessions_meta_user_id
  on public.user_sessions_meta(user_id);

create index if not exists idx_user_sessions_meta_last_seen
  on public.user_sessions_meta(last_seen_at desc);

-- Auto-update updated_at timestamp
create or replace function public.set_user_sessions_meta_updated_at()
returns trigger
language plpgsql
as $$
begin
  new.updated_at = now();
  return new;
end;
$$;

drop trigger if exists trg_user_sessions_meta_updated_at on public.user_sessions_meta;
create trigger trg_user_sessions_meta_updated_at
  before update on public.user_sessions_meta
  for each row execute function public.set_user_sessions_meta_updated_at();

-- Enable Row Level Security (strict per-user isolation)
alter table public.user_sessions_meta enable row level security;

drop policy if exists "Users can view own session metadata" on public.user_sessions_meta;
create policy "Users can view own session metadata"
  on public.user_sessions_meta
  for select
  to authenticated
  using (auth.uid() = user_id);

drop policy if exists "Users can insert own session metadata" on public.user_sessions_meta;
create policy "Users can insert own session metadata"
  on public.user_sessions_meta
  for insert
  to authenticated
  with check (auth.uid() = user_id);

drop policy if exists "Users can update own session metadata" on public.user_sessions_meta;
create policy "Users can update own session metadata"
  on public.user_sessions_meta
  for update
  to authenticated
  using (auth.uid() = user_id)
  with check (auth.uid() = user_id);

-- RPC helper to refresh last_seen_at safely for the current signed-in user
create or replace function public.touch_my_session(p_device_label text default null)
returns void
language plpgsql
security definer
set search_path = public
as $$
declare
  v_uid uuid := auth.uid();
  v_email text;
begin
  if v_uid is null then
    raise exception 'Not authenticated';
  end if;

  select email into v_email from auth.users where id = v_uid;

  insert into public.user_sessions_meta (user_id, email, remember_me, last_device_label, last_seen_at)
  values (v_uid, coalesce(v_email, ''), true, p_device_label, now())
  on conflict (user_id) do update
  set last_seen_at = now(),
      last_device_label = coalesce(excluded.last_device_label, public.user_sessions_meta.last_device_label),
      updated_at = now();
end;
$$;

revoke all on function public.touch_my_session(text) from public;
grant execute on function public.touch_my_session(text) to authenticated;
