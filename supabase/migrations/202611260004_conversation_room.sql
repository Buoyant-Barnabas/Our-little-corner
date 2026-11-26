-- Stage 4: private shared conversation responses.
begin;
create table if not exists public.conversation_responses (
  id uuid primary key default gen_random_uuid(),
  space_id uuid not null references public.shared_spaces(id) on delete cascade,
  user_id uuid not null references auth.users(id) on delete cascade,
  activity_type text not null check (activity_type in ('knowing','rather','truths','guess')),
  activity_key text not null check (char_length(activity_key) between 1 and 100),
  prompt text not null check (char_length(prompt) between 1 and 600),
  response text not null check (char_length(response) between 1 and 3000),
  created_at timestamptz not null default now(),
  unique(space_id,user_id,activity_key)
);
alter table public.conversation_responses enable row level security;
drop policy if exists "space members read conversation responses" on public.conversation_responses;
drop policy if exists "members write own conversation responses" on public.conversation_responses;
drop policy if exists "members update own conversation responses" on public.conversation_responses;
create policy "space members read conversation responses" on public.conversation_responses
  for select to authenticated using (public.is_space_member(space_id));
create policy "members write own conversation responses" on public.conversation_responses
  for insert to authenticated with check (user_id=auth.uid() and public.is_space_member(space_id));
create policy "members update own conversation responses" on public.conversation_responses
  for update to authenticated using (user_id=auth.uid() and public.is_space_member(space_id))
  with check (user_id=auth.uid() and public.is_space_member(space_id));
revoke delete on public.conversation_responses from anon,authenticated;
grant select,insert,update on public.conversation_responses to authenticated;
do $$ begin
  alter publication supabase_realtime add table public.conversation_responses;
exception when duplicate_object then null;
end $$;
commit;
