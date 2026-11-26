-- OUR LITTLE CORNER: initial Supabase schema
-- Run this entire file in Supabase SQL Editor.
-- Enable email confirmation in Auth settings before inviting the second participant.

create extension if not exists pgcrypto;

create table if not exists public.profiles (
  id uuid primary key references auth.users(id) on delete cascade,
  display_name text not null default 'Friend',
  avatar_url text,
  created_at timestamptz not null default now()
);

create table if not exists public.shared_spaces (
  id uuid primary key default gen_random_uuid(),
  name text not null default 'Our Little Corner',
  invite_code text not null unique,
  created_by uuid not null references auth.users(id),
  created_at timestamptz not null default now()
);

create table if not exists public.space_members (
  space_id uuid not null references public.shared_spaces(id) on delete cascade,
  user_id uuid not null references auth.users(id) on delete cascade,
  role text not null default 'member' check (role in ('owner','member')),
  joined_at timestamptz not null default now(),
  primary key(space_id,user_id)
);

create or replace function public.is_space_member(target_space uuid)
returns boolean language sql stable security definer set search_path = public
as $$ select exists(select 1 from public.space_members where space_id=target_space and user_id=auth.uid()); $$;

create or replace function public.is_space_owner(target_space uuid)
returns boolean language sql stable security definer set search_path = public
as $$ select exists(select 1 from public.space_members where space_id=target_space and user_id=auth.uid() and role='owner'); $$;

create table if not exists public.daily_tasks (
  id uuid primary key default gen_random_uuid(),
  space_id uuid not null references public.shared_spaces(id) on delete cascade,
  owner_id uuid not null references auth.users(id) on delete cascade,
  title text not null check (char_length(title) between 1 and 180),
  task_date date not null default current_date,
  is_done boolean not null default false,
  visibility text not null default 'shared' check (visibility in ('private','shared')),
  completed_at timestamptz,
  created_at timestamptz not null default now()
);

create table if not exists public.capsules (
  id uuid primary key default gen_random_uuid(),
  space_id uuid not null references public.shared_spaces(id) on delete cascade,
  title text not null default 'A letter to the future',
  reveal_at timestamptz not null,
  status text not null default 'draft' check(status in ('draft','sealed','processing','sent','failed')),
  created_by uuid not null references auth.users(id),
  created_at timestamptz not null default now()
);

create table if not exists public.capsule_letters (
  id uuid primary key default gen_random_uuid(),
  capsule_id uuid not null references public.capsules(id) on delete cascade,
  author_id uuid not null references auth.users(id),
  recipient_email text not null,
  recipient_name text not null,
  body text not null check(char_length(body) between 1 and 12000),
  delivery_status text not null default 'sealed' check(delivery_status in ('sealed','sent','failed')),
  sent_at timestamptz,
  resend_id text,
  created_at timestamptz not null default now(),
  unique(capsule_id,author_id)
);

create table if not exists public.memories (
  id uuid primary key default gen_random_uuid(),
  space_id uuid not null references public.shared_spaces(id) on delete cascade,
  created_by uuid not null references auth.users(id),
  title text not null,
  description text,
  image_url text,
  happened_on date default current_date,
  created_at timestamptz not null default now()
);

create table if not exists public.messages (
  id uuid primary key default gen_random_uuid(),
  space_id uuid not null references public.shared_spaces(id) on delete cascade,
  sender_id uuid not null references auth.users(id),
  body text not null check(char_length(body) between 1 and 4000),
  created_at timestamptz not null default now()
);

create table if not exists public.game_rounds (
  id uuid primary key default gen_random_uuid(),
  space_id uuid not null references public.shared_spaces(id) on delete cascade,
  game_type text not null default 'name-animal-place',
  letter text not null check(char_length(letter)=1),
  caller_id uuid not null references auth.users(id),
  status text not null default 'active' check(status in ('active','locked','marking','complete')),
  round_number integer not null default 1,
  created_at timestamptz not null default now(),
  locked_at timestamptz
);

create table if not exists public.game_answers (
  id uuid primary key default gen_random_uuid(),
  round_id uuid not null references public.game_rounds(id) on delete cascade,
  player_id uuid not null references auth.users(id),
  answers jsonb not null default '{}'::jsonb,
  score integer not null default 0,
  marked_by uuid references auth.users(id),
  marked_at timestamptz,
  unique(round_id,player_id)
);

-- RLS
alter table public.profiles enable row level security;
alter table public.shared_spaces enable row level security;
alter table public.space_members enable row level security;
alter table public.daily_tasks enable row level security;
alter table public.capsules enable row level security;
alter table public.capsule_letters enable row level security;
alter table public.memories enable row level security;
alter table public.messages enable row level security;
alter table public.game_rounds enable row level security;
alter table public.game_answers enable row level security;

drop policy if exists "profile select self" on public.profiles;
create policy "profile select self" on public.profiles for select using(id=auth.uid());
drop policy if exists "profile insert self" on public.profiles;
create policy "profile insert self" on public.profiles for insert with check(id=auth.uid());
drop policy if exists "profile update self" on public.profiles;
create policy "profile update self" on public.profiles for update using(id=auth.uid()) with check(id=auth.uid());

drop policy if exists "members can read own spaces" on public.shared_spaces;
create policy "members can read own spaces" on public.shared_spaces for select using(public.is_space_member(id));
drop policy if exists "authenticated can create space" on public.shared_spaces;
create policy "authenticated can create space" on public.shared_spaces for insert with check(created_by=auth.uid());
drop policy if exists "owner update space" on public.shared_spaces;
create policy "owner update space" on public.shared_spaces for update using(public.is_space_owner(id));

drop policy if exists "members read memberships" on public.space_members;
create policy "members read memberships" on public.space_members for select using(public.is_space_member(space_id));
drop policy if exists "user joins as self" on public.space_members;
drop policy if exists "creator adds self" on public.space_members;
create policy "creator adds self" on public.space_members
for insert with check (
  user_id=auth.uid()
  and exists(select 1 from public.shared_spaces s where s.id=space_id and s.created_by=auth.uid())
);

-- Invite joining is performed server-side: users cannot join by guessing a space UUID.
create or replace function public.join_space_with_code(invite text)
returns uuid
language plpgsql
security definer
set search_path = public
as $$
declare target_space uuid;
declare member_count integer;
begin
  if auth.uid() is null then raise exception 'You must be signed in'; end if;
  select id into target_space from public.shared_spaces where invite_code=upper(trim(invite));
  if target_space is null then raise exception 'Invitation code not found'; end if;
  select count(*) into member_count from public.space_members where space_id=target_space;
  if member_count >= 2 then raise exception 'This space already has two members'; end if;
  insert into public.space_members(space_id,user_id,role)
  values(target_space,auth.uid(),'member')
  on conflict(space_id,user_id) do nothing;
  return target_space;
end;
$$;
revoke all on function public.join_space_with_code(text) from public;
grant execute on function public.join_space_with_code(text) to authenticated;

drop policy if exists "tasks visible by owner or shared members" on public.daily_tasks;
create policy "tasks visible by owner or shared members" on public.daily_tasks for select using(public.is_space_member(space_id) and (visibility='shared' or owner_id=auth.uid()));
drop policy if exists "members insert own tasks" on public.daily_tasks;
create policy "members insert own tasks" on public.daily_tasks for insert with check(public.is_space_member(space_id) and owner_id=auth.uid());
drop policy if exists "owners update own tasks" on public.daily_tasks;
create policy "owners update own tasks" on public.daily_tasks for update using(owner_id=auth.uid() and public.is_space_member(space_id)) with check(owner_id=auth.uid() and public.is_space_member(space_id));
drop policy if exists "owners delete own tasks" on public.daily_tasks;
create policy "owners delete own tasks" on public.daily_tasks for delete using(owner_id=auth.uid());

drop policy if exists "members read capsules" on public.capsules;
create policy "members read capsules" on public.capsules for select using(public.is_space_member(space_id));
drop policy if exists "members create capsules" on public.capsules;
create policy "members create capsules" on public.capsules for insert with check(public.is_space_member(space_id) and created_by=auth.uid());
drop policy if exists "creator update draft capsules" on public.capsules;
create policy "creator update draft capsules" on public.capsules for update using(created_by=auth.uid() and status='draft');

-- Capsule letters are private to their author in the browser. The service-role Edge Function sends them.
drop policy if exists "authors read own letters" on public.capsule_letters;
create policy "authors read own letters" on public.capsule_letters for select using(author_id=auth.uid());
drop policy if exists "authors create own letters" on public.capsule_letters;
create policy "authors create own letters" on public.capsule_letters for insert with check(author_id=auth.uid());
drop policy if exists "authors update own unsent letters" on public.capsule_letters;
create policy "authors update own unsent letters" on public.capsule_letters for update using(author_id=auth.uid() and delivery_status='sealed');

drop policy if exists "members read memories" on public.memories;
create policy "members read memories" on public.memories for select using(public.is_space_member(space_id));
drop policy if exists "members create memories" on public.memories;
create policy "members create memories" on public.memories for insert with check(public.is_space_member(space_id) and created_by=auth.uid());
drop policy if exists "creator manage memories" on public.memories;
create policy "creator manage memories" on public.memories for all using(created_by=auth.uid() and public.is_space_member(space_id)) with check(created_by=auth.uid() and public.is_space_member(space_id));

drop policy if exists "members read messages" on public.messages;
create policy "members read messages" on public.messages for select using(public.is_space_member(space_id));
drop policy if exists "members send own messages" on public.messages;
create policy "members send own messages" on public.messages for insert with check(public.is_space_member(space_id) and sender_id=auth.uid());

drop policy if exists "members read game rounds" on public.game_rounds;
create policy "members read game rounds" on public.game_rounds for select using(public.is_space_member(space_id));
drop policy if exists "members create game rounds" on public.game_rounds;
create policy "members create game rounds" on public.game_rounds for insert with check(public.is_space_member(space_id) and caller_id=auth.uid());
drop policy if exists "members update game rounds" on public.game_rounds;
create policy "members update game rounds" on public.game_rounds for update using(public.is_space_member(space_id));
drop policy if exists "members read game answers" on public.game_answers;
create policy "members read game answers" on public.game_answers for select using(exists(select 1 from public.game_rounds r where r.id=round_id and public.is_space_member(r.space_id)));
drop policy if exists "players insert own answers" on public.game_answers;
create policy "players insert own answers" on public.game_answers for insert with check(player_id=auth.uid() and exists(select 1 from public.game_rounds r where r.id=round_id and public.is_space_member(r.space_id) and r.status='active'));
drop policy if exists "players update own answers while active" on public.game_answers;
create policy "players update own answers while active" on public.game_answers for update using(player_id=auth.uid() and exists(select 1 from public.game_rounds r where r.id=round_id and r.status='active')) with check(player_id=auth.uid());

-- Add daily_tasks and messages to Realtime publication (ignore duplicate membership errors).
do $$ begin
  alter publication supabase_realtime add table public.daily_tasks;
exception when duplicate_object then null; when undefined_object then null; end $$;
do $$ begin
  alter publication supabase_realtime add table public.messages;
exception when duplicate_object then null; when undefined_object then null; end $$;

-- Create a profile automatically when a user signs up.
create or replace function public.handle_new_user()
returns trigger language plpgsql security definer set search_path=public
as $$ begin
  insert into public.profiles(id,display_name) values(new.id,coalesce(new.raw_user_meta_data->>'display_name',split_part(new.email,'@',1)));
  return new;
end; $$;
drop trigger if exists on_auth_user_created on auth.users;
create trigger on_auth_user_created after insert on auth.users for each row execute procedure public.handle_new_user();
