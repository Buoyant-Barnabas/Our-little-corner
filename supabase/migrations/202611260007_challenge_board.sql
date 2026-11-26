-- Stage 7: Shared Challenge Board
begin;
create table if not exists public.challenge_items (
  id uuid primary key default gen_random_uuid(),
  space_id uuid not null references public.shared_spaces(id) on delete cascade,
  created_by uuid not null references auth.users(id) on delete cascade,
  title text not null check (char_length(trim(title)) between 1 and 120),
  description text check (description is null or char_length(description) <= 1200),
  category text not null default 'Other' check (category in ('Learning','Vocabulary','Discovery','Creative','Connection','Kindness','Wellbeing','Adventure','Other')),
  cadence text not null default 'once' check (cadence in ('daily','weekly','once')),
  due_on date not null,
  points integer not null default 10 check (points between 1 and 100),
  created_at timestamptz not null default now()
);
create table if not exists public.challenge_completions (
  id uuid primary key default gen_random_uuid(),
  challenge_id uuid not null references public.challenge_items(id) on delete cascade,
  user_id uuid not null references auth.users(id) on delete cascade,
  completed_at timestamptz not null default now(),
  unique(challenge_id,user_id)
);
create index if not exists challenge_items_space_due_idx on public.challenge_items(space_id,due_on,created_at desc);
create index if not exists challenge_completions_challenge_idx on public.challenge_completions(challenge_id);
alter table public.challenge_items enable row level security;
alter table public.challenge_completions enable row level security;
drop policy if exists "challenge items visible to space members" on public.challenge_items;
create policy "challenge items visible to space members" on public.challenge_items for select to authenticated using (
  exists(select 1 from public.space_members sm where sm.space_id=challenge_items.space_id and sm.user_id=auth.uid())
);
drop policy if exists "members can add own challenge items" on public.challenge_items;
create policy "members can add own challenge items" on public.challenge_items for insert to authenticated with check (
  created_by=auth.uid() and exists(select 1 from public.space_members sm where sm.space_id=challenge_items.space_id and sm.user_id=auth.uid())
);
drop policy if exists "authors can delete own challenge items" on public.challenge_items;
create policy "authors can delete own challenge items" on public.challenge_items for delete to authenticated using (created_by=auth.uid());
drop policy if exists "challenge progress visible to space members" on public.challenge_completions;
create policy "challenge progress visible to space members" on public.challenge_completions for select to authenticated using (
  exists(select 1 from public.challenge_items ci join public.space_members sm on sm.space_id=ci.space_id where ci.id=challenge_completions.challenge_id and sm.user_id=auth.uid())
);
drop policy if exists "members can mark own challenge complete" on public.challenge_completions;
create policy "members can mark own challenge complete" on public.challenge_completions for insert to authenticated with check (
  user_id=auth.uid() and exists(select 1 from public.challenge_items ci join public.space_members sm on sm.space_id=ci.space_id where ci.id=challenge_completions.challenge_id and sm.user_id=auth.uid())
);
drop policy if exists "members can undo own challenge completion" on public.challenge_completions;
create policy "members can undo own challenge completion" on public.challenge_completions for delete to authenticated using (user_id=auth.uid());
do $$ begin
  alter publication supabase_realtime add table public.challenge_items;
exception when duplicate_object then null; when undefined_object then null; end $$;
do $$ begin
  alter publication supabase_realtime add table public.challenge_completions;
exception when duplicate_object then null; when undefined_object then null; end $$;
commit;
