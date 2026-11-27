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

-- ===== FIXES (v2) =====
-- 1) Creating a space failed before: the insert tried to read the new row back before the creator was a member.
--    This server-side function creates the space AND the owner membership in one safe step.
create or replace function public.create_space(space_name text)
returns text language plpgsql security definer set search_path = public
as $$
declare sid uuid; code text;
begin
  if auth.uid() is null then raise exception 'You must be signed in'; end if;
  if exists(select 1 from public.space_members where user_id=auth.uid()) then raise exception 'You already belong to a space'; end if;
  code := upper(substr(replace(gen_random_uuid()::text,'-',''),1,10));
  insert into public.shared_spaces(name,invite_code,created_by)
    values(coalesce(nullif(trim(space_name),''),'Our Little Corner'),code,auth.uid()) returning id into sid;
  insert into public.space_members(space_id,user_id,role) values(sid,auth.uid(),'owner');
  return code;
end; $$;
revoke all on function public.create_space(text) from public;
grant execute on function public.create_space(text) to authenticated;

-- 2) You could not see your partner's name because profiles were readable only by their owner.
drop policy if exists "profile select space mates" on public.profiles;
create policy "profile select space mates" on public.profiles for select using (
  exists(select 1 from public.space_members a join public.space_members b on a.space_id=b.space_id
         where a.user_id=auth.uid() and b.user_id=profiles.id));

-- ===== v3: merged ChatGPT fixes + new modules =====
drop function if exists public.create_space(text);

create or replace function public.create_shared_space(space_name text default 'Our Little Corner')
returns uuid language plpgsql security definer set search_path = public, pg_temp
as $$
declare new_space uuid; new_code text;
begin
  if auth.uid() is null then raise exception 'You must be signed in'; end if;
  if exists (select 1 from public.space_members where user_id = auth.uid()) then raise exception 'You already belong to a shared space'; end if;
  loop
    new_code := upper(substr(replace(gen_random_uuid()::text,'-',''),1,10));
    begin
      insert into public.shared_spaces(name,invite_code,created_by)
      values (coalesce(nullif(trim(space_name),''),'Our Little Corner'),new_code,auth.uid()) returning id into new_space;
      exit;
    exception when unique_violation then
      if exists (select 1 from public.shared_spaces where invite_code = new_code) then continue; end if;
      raise;
    end;
  end loop;
  insert into public.space_members(space_id,user_id,role) values (new_space,auth.uid(),'owner');
  return new_space;
end; $$;
revoke all on function public.create_shared_space(text) from public, anon;
grant execute on function public.create_shared_space(text) to authenticated;

-- Tables your grants referenced but the schema never created
create table if not exists public.think_tank_progress (id uuid primary key default gen_random_uuid(), space_id uuid not null references public.shared_spaces(id) on delete cascade, user_id uuid not null references auth.users(id), puzzle_key text not null, solved_at timestamptz default now());
create table if not exists public.conversation_responses (id uuid primary key default gen_random_uuid(), space_id uuid not null references public.shared_spaces(id) on delete cascade, user_id uuid not null references auth.users(id), question text not null, answer text not null, day date not null default current_date);
create table if not exists public.challenge_items (id uuid primary key default gen_random_uuid(), space_id uuid not null references public.shared_spaces(id) on delete cascade, created_by uuid not null references auth.users(id), title text not null);
create table if not exists public.challenge_completions (id uuid primary key default gen_random_uuid(), space_id uuid not null references public.shared_spaces(id) on delete cascade, item_id uuid not null references public.challenge_items(id) on delete cascade, user_id uuid not null references auth.users(id), day date not null default current_date);
create table if not exists public.surprise_notes (id uuid primary key default gen_random_uuid(), space_id uuid not null references public.shared_spaces(id) on delete cascade, author_id uuid not null references auth.users(id), body text not null, created_at timestamptz default now());
-- New: countdown events
create table if not exists public.events (id uuid primary key default gen_random_uuid(), space_id uuid not null references public.shared_spaces(id) on delete cascade, created_by uuid not null references auth.users(id), title text not null check(char_length(title) between 1 and 80), event_date date not null);

do $$ declare t text; begin
  foreach t in array array['think_tank_progress','conversation_responses','challenge_items','challenge_completions','surprise_notes','events'] loop
    execute format('alter table public.%I enable row level security',t);
    execute format('drop policy if exists "members all" on public.%I',t);
    execute format('create policy "members all" on public.%I for all using(public.is_space_member(space_id)) with check(public.is_space_member(space_id))',t);
  end loop; end $$;

-- Letters to your own future self (each person uses their own email). Sealed in one secure step.
create or replace function public.seal_my_letter(letter_title text, reveal timestamptz, to_email text, to_name text, letter_body text)
returns uuid language plpgsql security definer set search_path = public, pg_temp
as $$
declare sid uuid; cid uuid;
begin
  if auth.uid() is null then raise exception 'You must be signed in'; end if;
  select space_id into sid from public.space_members where user_id=auth.uid() limit 1;
  if sid is null then raise exception 'Join a space first'; end if;
  if reveal <= now() + interval '1 minute' then raise exception 'Pick a date in the future'; end if;
  insert into public.capsules(space_id,title,reveal_at,status,created_by)
    values(sid,coalesce(nullif(trim(letter_title),''),'A letter to my future self'),reveal,'sealed',auth.uid()) returning id into cid;
  insert into public.capsule_letters(capsule_id,author_id,recipient_email,recipient_name,body)
    values(cid,auth.uid(),trim(to_email),trim(to_name),letter_body);
  return cid;
end; $$;
revoke all on function public.seal_my_letter(text,timestamptz,text,text,text) from public, anon;
grant execute on function public.seal_my_letter(text,timestamptz,text,text,text) to authenticated;

-- Consolidated table permissions (from your ChatGPT fixes, plus chat + events)
grant select, insert, update on public.profiles to authenticated;
grant select on public.shared_spaces, public.space_members, public.capsule_letters, public.game_rounds, public.game_answers to authenticated;
grant select, insert, update, delete on public.daily_tasks, public.memories, public.conversation_responses to authenticated;
grant select, insert, update on public.capsules to authenticated;
grant select, insert on public.think_tank_progress, public.messages to authenticated;
grant select, insert, delete on public.challenge_items, public.challenge_completions, public.surprise_notes, public.events to authenticated;

-- ===== v4: archive photos, lists, pings, game-round rule =====
create table if not exists public.pings (id uuid primary key default gen_random_uuid(), space_id uuid not null references public.shared_spaces(id) on delete cascade, sender_id uuid not null references auth.users(id), msg text not null check(char_length(msg) between 1 and 120), created_at timestamptz default now());
create table if not exists public.shared_lists (id uuid primary key default gen_random_uuid(), space_id uuid not null references public.shared_spaces(id) on delete cascade, created_by uuid not null references auth.users(id), kind text not null check(kind in ('bucket','song')), title text not null check(char_length(title) between 1 and 120), is_done boolean not null default false, created_at timestamptz default now());
do $$ declare t text; begin foreach t in array array['pings','shared_lists'] loop
  execute format('alter table public.%I enable row level security',t);
  execute format('drop policy if exists "members all" on public.%I',t);
  execute format('create policy "members all" on public.%I for all using(public.is_space_member(space_id)) with check(public.is_space_member(space_id))',t);
end loop; end $$;
grant select, insert on public.pings to authenticated;
grant select, insert, update, delete on public.shared_lists to authenticated;
do $$ begin alter publication supabase_realtime add table public.pings; exception when duplicate_object then null; when undefined_object then null; end $$;

-- Private photo bucket: only members of the space (first folder = space id) can see or add photos.
insert into storage.buckets(id,name,public) values('memories','memories',false) on conflict (id) do nothing;
drop policy if exists "space photos select" on storage.objects;
create policy "space photos select" on storage.objects for select using (bucket_id='memories' and public.is_space_member(((storage.foldername(name))[1])::uuid));
drop policy if exists "space photos insert" on storage.objects;
create policy "space photos insert" on storage.objects for insert with check (bucket_id='memories' and public.is_space_member(((storage.foldername(name))[1])::uuid));
drop policy if exists "space photos delete" on storage.objects;
create policy "space photos delete" on storage.objects for delete using (bucket_id='memories' and owner=auth.uid());

-- Game rounds: only the caller can change a round.
drop policy if exists "members update game rounds" on public.game_rounds;
create policy "caller updates game rounds" on public.game_rounds for update using(caller_id=auth.uid() and public.is_space_member(space_id));

-- ===== v5: daily question (answers stay hidden until both reply) =====
drop policy if exists "members all" on public.conversation_responses;
create unique index if not exists one_answer_per_day on public.conversation_responses(space_id, user_id, day);
create or replace function public.i_answered(sid uuid, d date) returns boolean
language sql security definer stable set search_path = public, pg_temp
as $$ select exists(select 1 from public.conversation_responses where space_id=sid and user_id=auth.uid() and day=d) $$;
revoke all on function public.i_answered(uuid,date) from public, anon;
grant execute on function public.i_answered(uuid,date) to authenticated;
drop policy if exists "read own or after answering" on public.conversation_responses;
create policy "read own or after answering" on public.conversation_responses for select
  using (public.is_space_member(space_id) and (user_id = auth.uid() or public.i_answered(space_id, day)));
drop policy if exists "answer as myself" on public.conversation_responses;
create policy "answer as myself" on public.conversation_responses for insert with check (user_id = auth.uid() and public.is_space_member(space_id));
drop policy if exists "delete own answer" on public.conversation_responses;
create policy "delete own answer" on public.conversation_responses for delete using (user_id = auth.uid());

-- ===== v6: live Name-Animal-Place-Thing + emoji reactions =====
create table if not exists public.nap_rounds (id uuid primary key default gen_random_uuid(), space_id uuid not null references public.shared_spaces(id) on delete cascade, created_by uuid not null references auth.users(id), letter text not null check(letter ~ '^[A-Z]$'), created_at timestamptz default now());
create table if not exists public.nap_answers (id uuid primary key default gen_random_uuid(), round_id uuid not null references public.nap_rounds(id) on delete cascade, space_id uuid not null references public.shared_spaces(id) on delete cascade, user_id uuid not null references auth.users(id), name text not null default '' check(char_length(name)<=40), animal text not null default '' check(char_length(animal)<=40), place text not null default '' check(char_length(place)<=40), thing text not null default '' check(char_length(thing)<=40), unique(round_id,user_id));
create table if not exists public.reactions (id uuid primary key default gen_random_uuid(), space_id uuid not null references public.shared_spaces(id) on delete cascade, user_id uuid not null references auth.users(id), target_type text not null check(target_type in ('message','memory')), target_id uuid not null, emoji text not null check(char_length(emoji)<=8), unique(target_id,user_id,emoji));
alter table public.nap_rounds enable row level security; alter table public.nap_answers enable row level security; alter table public.reactions enable row level security;
create or replace function public.nap_answered(rid uuid) returns boolean language sql security definer stable set search_path = public, pg_temp
as $$ select exists(select 1 from public.nap_answers where round_id=rid and user_id=auth.uid()) $$;
revoke all on function public.nap_answered(uuid) from public, anon; grant execute on function public.nap_answered(uuid) to authenticated;
drop policy if exists "rounds read" on public.nap_rounds; create policy "rounds read" on public.nap_rounds for select using(public.is_space_member(space_id));
drop policy if exists "rounds add" on public.nap_rounds; create policy "rounds add" on public.nap_rounds for insert with check(created_by=auth.uid() and public.is_space_member(space_id));
drop policy if exists "answers read" on public.nap_answers; create policy "answers read" on public.nap_answers for select using(public.is_space_member(space_id) and (user_id=auth.uid() or public.nap_answered(round_id)));
drop policy if exists "answers add" on public.nap_answers; create policy "answers add" on public.nap_answers for insert with check(user_id=auth.uid() and public.is_space_member(space_id));
drop policy if exists "rx read" on public.reactions; create policy "rx read" on public.reactions for select using(public.is_space_member(space_id));
drop policy if exists "rx add" on public.reactions; create policy "rx add" on public.reactions for insert with check(user_id=auth.uid() and public.is_space_member(space_id));
drop policy if exists "rx remove" on public.reactions; create policy "rx remove" on public.reactions for delete using(user_id=auth.uid());
grant select, insert on public.nap_rounds, public.nap_answers to authenticated;
grant select, insert, delete on public.reactions to authenticated;

-- ===== v7: shared Time Capsule (stays on the site, no emails) =====
drop function if exists public.seal_my_letter(text,timestamptz,text,text,text);
create table if not exists public.time_capsules (id uuid primary key default gen_random_uuid(), space_id uuid not null references public.shared_spaces(id) on delete cascade, created_by uuid not null references auth.users(id), title text not null check(char_length(title) between 1 and 80), reveal_at timestamptz not null, created_at timestamptz default now());
create table if not exists public.capsule_notes (id uuid primary key default gen_random_uuid(), capsule_id uuid not null references public.time_capsules(id) on delete cascade, space_id uuid not null references public.shared_spaces(id) on delete cascade, author_id uuid not null references auth.users(id), body text not null default '', status text not null default 'draft' check(status in ('draft','sealed')), updated_at timestamptz default now(), unique(capsule_id, author_id));
alter table public.time_capsules enable row level security; alter table public.capsule_notes enable row level security;
drop policy if exists "capsules read" on public.time_capsules; create policy "capsules read" on public.time_capsules for select using(public.is_space_member(space_id));
-- A sealed letter is invisible to EVERYONE (including its author) until the reveal date. Drafts are visible only to their author.
drop policy if exists "notes read" on public.capsule_notes;
create policy "notes read" on public.capsule_notes for select using (public.is_space_member(space_id) and (
  (author_id = auth.uid() and status = 'draft')
  or (status = 'sealed' and exists (select 1 from public.time_capsules c where c.id = capsule_id and c.reveal_at <= now()))));
create or replace function public.create_capsule(capsule_title text, reveal timestamptz) returns uuid
language plpgsql security definer set search_path = public, pg_temp as $$
declare sid uuid; cid uuid;
begin
  select space_id into sid from public.space_members where user_id = auth.uid() limit 1;
  if sid is null then raise exception 'Join a space first'; end if;
  if reveal <= now() + interval '1 hour' then raise exception 'Pick a date in the future'; end if;
  insert into public.time_capsules(space_id,created_by,title,reveal_at) values(sid,auth.uid(),trim(capsule_title),reveal) returning id into cid;
  return cid;
end; $$;
create or replace function public.write_capsule_note(cid uuid, note text, seal boolean) returns void
language plpgsql security definer set search_path = public, pg_temp as $$
declare sid uuid; rv timestamptz; st text;
begin
  select space_id, reveal_at into sid, rv from public.time_capsules where id = cid;
  if sid is null or not public.is_space_member(sid) then raise exception 'Not allowed'; end if;
  if rv <= now() then raise exception 'This capsule has already opened'; end if;
  if char_length(note) > 12000 then raise exception 'Letter is too long'; end if;
  select status into st from public.capsule_notes where capsule_id = cid and author_id = auth.uid();
  if st = 'sealed' then raise exception 'Your letter is already sealed'; end if;
  insert into public.capsule_notes(capsule_id,space_id,author_id,body,status) values(cid,sid,auth.uid(),note,case when seal then 'sealed' else 'draft' end)
  on conflict (capsule_id,author_id) do update set body = excluded.body, status = excluded.status, updated_at = now();
end; $$;
create or replace function public.capsule_progress(cid uuid) returns table(author_id uuid)
language sql security definer stable set search_path = public, pg_temp as $$
  select n.author_id from public.capsule_notes n join public.time_capsules c on c.id = n.capsule_id
  where n.capsule_id = cid and n.status = 'sealed' and public.is_space_member(c.space_id) $$;
revoke all on function public.create_capsule(text,timestamptz), public.write_capsule_note(uuid,text,boolean), public.capsule_progress(uuid) from public, anon;
grant execute on function public.create_capsule(text,timestamptz), public.write_capsule_note(uuid,text,boolean), public.capsule_progress(uuid) to authenticated;
grant select on public.time_capsules, public.capsule_notes to authenticated;
