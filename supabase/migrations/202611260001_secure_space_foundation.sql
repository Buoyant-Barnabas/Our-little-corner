-- Our Little Corner: secure space foundation (upgrade migration)
-- Apply AFTER the original supabase/schema.sql on an existing project.
-- Safe to re-run. Does not drop user data.

-- This product is intentionally a two-person shared space: each account may
-- belong to only one space. If upgrading data with duplicate memberships, resolve
-- those rows before applying this index.
create unique index if not exists space_members_one_space_per_user
on public.space_members(user_id);

-- Atomic space creation: the space and its owner membership are committed together.
create or replace function public.create_shared_space(space_name text default 'Our Little Corner')
returns uuid
language plpgsql
security definer
set search_path = public, pg_temp
as $$
declare
  new_space uuid;
  new_code text;
begin
  if auth.uid() is null then raise exception 'You must be signed in'; end if;
  if exists (select 1 from public.space_members where user_id = auth.uid()) then
    raise exception 'You already belong to a shared space';
  end if;

  -- Retry the unlikely invite-code collision without exposing code generation to clients.
  loop
    new_code := upper(substr(encode(gen_random_bytes(8), 'hex'), 1, 10));
    begin
      insert into public.shared_spaces(name, invite_code, created_by)
      values (coalesce(nullif(trim(space_name), ''), 'Our Little Corner'), new_code, auth.uid())
      returning id into new_space;
      exit;
    exception when unique_violation then
      -- A collision on invite_code is safe to retry.
      if exists (select 1 from public.shared_spaces where invite_code = new_code) then
        continue;
      end if;
      raise;
    end;
  end loop;

  insert into public.space_members(space_id, user_id, role)
  values (new_space, auth.uid(), 'owner');
  return new_space;
end;
$$;
revoke all on function public.create_shared_space(text) from public, anon;
grant execute on function public.create_shared_space(text) to authenticated;

-- Serialize invitation joins on the space row so two simultaneous joins cannot
-- both observe a free slot and exceed the two-person limit.
create or replace function public.join_space_with_code(invite text)
returns uuid
language plpgsql
security definer
set search_path = public, pg_temp
as $$
declare
  target_space uuid;
  member_count integer;
begin
  if auth.uid() is null then raise exception 'You must be signed in'; end if;
  if exists (select 1 from public.space_members where user_id = auth.uid()) then
    raise exception 'You already belong to a shared space';
  end if;

  select id into target_space
  from public.shared_spaces
  where invite_code = upper(trim(invite))
  for update;

  if target_space is null then raise exception 'Invitation code not found'; end if;

  select count(*) into member_count
  from public.space_members
  where space_id = target_space;

  if member_count >= 2 then raise exception 'This space already has two members'; end if;

  insert into public.space_members(space_id, user_id, role)
  values(target_space, auth.uid(), 'member');
  return target_space;
end;
$$;
revoke all on function public.join_space_with_code(text) from public, anon;
grant execute on function public.join_space_with_code(text) to authenticated;

-- Return only the other participant's deliberately public profile fields.
-- Direct profile table reads remain self-only under the existing RLS policy.
create or replace function public.get_space_member_profiles(target_space uuid)
returns table(user_id uuid, display_name text, avatar_url text, joined_at timestamptz)
language plpgsql
stable
security definer
set search_path = public, pg_temp
as $$
begin
  if auth.uid() is null or not public.is_space_member(target_space) then
    raise exception 'You are not a member of this space';
  end if;

  return query
  select p.id, p.display_name, p.avatar_url, sm.joined_at
  from public.space_members sm
  join public.profiles p on p.id = sm.user_id
  where sm.space_id = target_space
  order by sm.joined_at;
end;
$$;
revoke all on function public.get_space_member_profiles(uuid) from public, anon;
grant execute on function public.get_space_member_profiles(uuid) to authenticated;

-- Close a membership-check gap in task deletion.
drop policy if exists "owners delete own tasks" on public.daily_tasks;
create policy "owners delete own tasks" on public.daily_tasks
for delete using (owner_id = auth.uid() and public.is_space_member(space_id));

-- Keep users from changing a space's ownership or invite code through direct table updates.
drop policy if exists "owner update space" on public.shared_spaces;
create policy "owner update space" on public.shared_spaces
for update using (public.is_space_owner(id))
with check (public.is_space_owner(id) and created_by = auth.uid());

-- Membership rows are managed by the two security-definer workflows above.
drop policy if exists "creator adds self" on public.space_members;
create policy "creator adds self" on public.space_members
for insert with check (
  user_id = auth.uid()
  and role = 'owner'
  and exists (select 1 from public.shared_spaces s where s.id = space_id and s.created_by = auth.uid())
);

-- No client-side game state mutation is allowed. Dedicated, narrowly-scoped
-- game RPCs will be introduced with the Playroom implementation stage.
drop policy if exists "members update game rounds" on public.game_rounds;
drop policy if exists "players update own answers while active" on public.game_answers;
drop policy if exists "members read game answers" on public.game_answers;
create policy "players read own game answers" on public.game_answers
for select using (player_id = auth.uid());

