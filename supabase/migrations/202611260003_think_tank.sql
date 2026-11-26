-- Stage 3: shared completion records for Think Tank challenges.
-- Challenge content is versioned in the frontend; this table stores only each member's completion.
begin;
create table if not exists public.think_tank_progress (
  id uuid primary key default gen_random_uuid(),
  space_id uuid not null references public.shared_spaces(id) on delete cascade,
  user_id uuid not null references auth.users(id) on delete cascade,
  challenge_id text not null check (challenge_id in ('switches','sequence','two-doors','crossing','med-dose','weighing')),
  solved_at timestamptz not null default now(),
  unique(space_id,user_id,challenge_id)
);
alter table public.think_tank_progress enable row level security;
drop policy if exists "members view think tank progress" on public.think_tank_progress;
drop policy if exists "members record own think tank progress" on public.think_tank_progress;
create policy "members view think tank progress" on public.think_tank_progress for select to authenticated
  using (public.is_space_member(space_id));
create policy "members record own think tank progress" on public.think_tank_progress for insert to authenticated
  with check (user_id=auth.uid() and public.is_space_member(space_id));
revoke update,delete on public.think_tank_progress from anon,authenticated;
grant select,insert on public.think_tank_progress to authenticated;
commit;
