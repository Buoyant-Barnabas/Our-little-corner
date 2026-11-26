-- Stage 2: secure two-player Name, Animal, Place, Thing & Food game.
-- Apply after 202611260001_secure_space_foundation.sql.
begin;

alter table public.game_answers
  add column if not exists marks jsonb not null default '{}'::jsonb,
  add column if not exists category_scores jsonb not null default '{}'::jsonb,
  add column if not exists mark_submitted boolean not null default false;

create unique index if not exists one_open_playroom_round_per_space
  on public.game_rounds(space_id) where status in ('active','locked','marking');

-- Direct table writes are intentionally unavailable. All mutations go through RPCs.
drop policy if exists "members read game rounds" on public.game_rounds;
drop policy if exists "members create game rounds" on public.game_rounds;
drop policy if exists "players read own game answers" on public.game_answers;
drop policy if exists "players insert own answers" on public.game_answers;
revoke all on public.game_rounds from anon, authenticated;
revoke all on public.game_answers from anon, authenticated;
grant select on public.game_rounds to authenticated;
grant select on public.game_answers to authenticated;
create policy "space members read round metadata" on public.game_rounds for select to authenticated
  using (public.is_space_member(space_id));
create policy "players read own answer row" on public.game_answers for select to authenticated
  using (player_id = auth.uid());

create or replace function public.playroom_start_round(p_space_id uuid, p_letter text)
returns uuid language plpgsql security definer set search_path=public,pg_temp as $$
declare v_count int; v_last_caller uuid; v_me uuid:=auth.uid(); v_round uuid; v_number int; v_caller uuid;
begin
  if v_me is null or not public.is_space_member(p_space_id) then raise exception 'You are not a member of this space'; end if;
  if p_letter !~ '^[A-Za-z]$' then raise exception 'Choose one letter from A to Z'; end if;
  perform pg_advisory_xact_lock(hashtext(p_space_id::text));
  select count(*) into v_count from public.space_members where space_id=p_space_id;
  if v_count<>2 then raise exception 'Exactly two participants must join before playing'; end if;
  if exists(select 1 from public.game_rounds where space_id=p_space_id and status in ('active','locked','marking')) then raise exception 'Finish the current round first'; end if;
  select count(*)+1 into v_number from public.game_rounds where space_id=p_space_id and game_type='name-animal-place';
  select caller_id into v_last_caller from public.game_rounds where space_id=p_space_id and game_type='name-animal-place' order by round_number desc limit 1;
  if v_last_caller is null then v_caller:=v_me;
  else select user_id into v_caller from public.space_members where space_id=p_space_id and user_id<>v_last_caller limit 1; end if;
  insert into public.game_rounds(space_id,game_type,letter,caller_id,status,round_number)
    values(p_space_id,'name-animal-place',upper(p_letter),v_caller,'active',v_number) returning id into v_round;
  return v_round;
end $$;

create or replace function public.playroom_save_answers(p_round_id uuid,p_answers jsonb)
returns void language plpgsql security definer set search_path=public,pg_temp as $$
declare v_space uuid; v_status text;
begin
  select space_id,status into v_space,v_status from public.game_rounds where id=p_round_id for update;
  if v_space is null or not public.is_space_member(v_space) then raise exception 'Round not found'; end if;
  if v_status<>'active' then raise exception 'Answers are locked'; end if;
  if jsonb_typeof(p_answers)<>'object' then raise exception 'Invalid answers'; end if;
  insert into public.game_answers(round_id,player_id,answers) values(p_round_id,auth.uid(),
    jsonb_build_object('name',left(coalesce(p_answers->>'name',''),100),'animal',left(coalesce(p_answers->>'animal',''),100),'place',left(coalesce(p_answers->>'place',''),100),'thing',left(coalesce(p_answers->>'thing',''),100),'food',left(coalesce(p_answers->>'food',''),100)))
  on conflict(round_id,player_id) do update set answers=excluded.answers;
end $$;

create or replace function public.playroom_lock_round(p_round_id uuid)
returns void language plpgsql security definer set search_path=public,pg_temp as $$
declare v_space uuid; v_status text; v_caller uuid; v_n int;
begin
  select space_id,status,caller_id into v_space,v_status,v_caller from public.game_rounds where id=p_round_id for update;
  if v_space is null or not public.is_space_member(v_space) then raise exception 'Round not found'; end if;
  if v_caller<>auth.uid() then raise exception 'Only the caller can stop the round'; end if;
  if v_status<>'active' then raise exception 'This round is no longer active'; end if;
  select count(*) into v_n from public.game_answers where round_id=p_round_id;
  if v_n<>2 then raise exception 'Both players must submit at least one answer before the caller can stop'; end if;
  update public.game_rounds set status='marking',locked_at=now() where id=p_round_id;
end $$;

create or replace function public.playroom_submit_marks(p_round_id uuid,p_marks jsonb)
returns void language plpgsql security definer set search_path=public,pg_temp as $$
declare v_space uuid; v_status text; v_opponent uuid; v_count int;
begin
  select space_id,status into v_space,v_status from public.game_rounds where id=p_round_id for update;
  if v_space is null or not public.is_space_member(v_space) then raise exception 'Round not found'; end if;
  if v_status<>'marking' then raise exception 'This round is not accepting marks'; end if;
  select player_id into v_opponent from public.game_answers where round_id=p_round_id and player_id<>auth.uid();
  if v_opponent is null then raise exception 'Your partner has not submitted answers'; end if;
  if jsonb_typeof(p_marks)<>'object' then raise exception 'Invalid marks'; end if;
  update public.game_answers set marks=jsonb_build_object(
    'name',coalesce((p_marks->>'name')::boolean,false),'animal',coalesce((p_marks->>'animal')::boolean,false),
    'place',coalesce((p_marks->>'place')::boolean,false),'thing',coalesce((p_marks->>'thing')::boolean,false),
    'food',coalesce((p_marks->>'food')::boolean,false)),mark_submitted=true,marked_by=auth.uid(),marked_at=now()
    where round_id=p_round_id and player_id=v_opponent;
  select count(*) into v_count from public.game_answers where round_id=p_round_id and mark_submitted;
  if v_count=2 then
    -- Each answer is marked by the other player. Award 5 for same correct answer,
    -- 10 for distinct correct answers, 0 for blank/incorrect. Human marks are authoritative.
    with pairs as (
      select a.player_id,a.answers,b.answers as other_answers,a.marks as opponent_marks,b.marks as own_marks
      from public.game_answers a join public.game_answers b on b.round_id=a.round_id and b.player_id<>a.player_id
      where a.round_id=p_round_id
    ), category_points as (
      select p.player_id,k as category,
        case when coalesce((p.opponent_marks->>k)::boolean,false) and trim(coalesce(p.answers->>k,''))<>''
          then case when lower(trim(p.answers->>k))=lower(trim(coalesce(p.other_answers->>k,''))) then case when coalesce((p.own_marks->>k)::boolean,false) then 5 else 0 end else 10 end else 0 end as pts
      from pairs p cross join unnest(array['name','animal','place','thing','food']) k
    ), totals as (
      select player_id,sum(pts)::int as total,jsonb_object_agg(category,pts) as breakdown
      from category_points group by player_id
    ) update public.game_answers a set score=t.total,category_scores=t.breakdown from totals t where a.round_id=p_round_id and a.player_id=t.player_id;
    update public.game_rounds set status='complete' where id=p_round_id;
  end if;
end $$;

create or replace function public.playroom_get_state(p_space_id uuid)
returns jsonb language plpgsql security definer set search_path=public,pg_temp as $$
declare v_round public.game_rounds%rowtype; v_me uuid:=auth.uid(); v_other uuid; v_my jsonb:='{}'; v_their jsonb:='{}'; v_marks jsonb:='{}'; v_my_categories jsonb:='{}'; v_their_categories jsonb:='{}'; v_scores jsonb; v_history jsonb;
begin
  if v_me is null or not public.is_space_member(p_space_id) then raise exception 'You are not a member of this space'; end if;
  select user_id into v_other from public.space_members where space_id=p_space_id and user_id<>v_me limit 1;
  select * into v_round from public.game_rounds where space_id=p_space_id and game_type='name-animal-place' order by round_number desc limit 1;
  if v_round.id is not null then
    select coalesce(answers,'{}'),coalesce(category_scores,'{}') into v_my,v_my_categories from public.game_answers where round_id=v_round.id and player_id=v_me;
    if v_round.status in ('marking','complete') then
      select coalesce(answers,'{}'),coalesce(marks,'{}'),coalesce(category_scores,'{}') into v_their,v_marks,v_their_categories from public.game_answers where round_id=v_round.id and player_id=v_other;
    end if;
  end if;
  select jsonb_build_object('mine',coalesce(sum(score) filter(where player_id=v_me),0),'theirs',coalesce(sum(score) filter(where player_id=v_other),0)) into v_scores from public.game_answers a join public.game_rounds r on r.id=a.round_id where r.space_id=p_space_id;
  select coalesce(jsonb_agg(jsonb_build_object('round_number',r.round_number,'letter',r.letter,'status',r.status,
    'my_score',coalesce(me.score,0),'opponent_score',coalesce(ot.score,0)) order by r.round_number desc),'[]') into v_history
    from public.game_rounds r left join public.game_answers me on me.round_id=r.id and me.player_id=v_me
    left join public.game_answers ot on ot.round_id=r.id and ot.player_id=v_other where r.space_id=p_space_id and r.status='complete';
  return jsonb_build_object('round',case when v_round.id is null then null else jsonb_build_object('id',v_round.id,'letter',v_round.letter,'status',v_round.status,'round_number',v_round.round_number,'caller_id',v_round.caller_id,
    'my_mark_submitted',exists(select 1 from public.game_answers where round_id=v_round.id and player_id=v_other and mark_submitted),
    'my_score',coalesce((select score from public.game_answers where round_id=v_round.id and player_id=v_me),0),
    'opponent_score',coalesce((select score from public.game_answers where round_id=v_round.id and player_id=v_other),0)) end,
    'my_answers',v_my,'opponent_answers',v_their,'my_marks',v_marks,'my_category_scores',v_my_categories,'opponent_category_scores',v_their_categories,'scores',v_scores,'history',v_history,
    'members',(select coalesce(jsonb_agg(jsonb_build_object('id',sm.user_id,'name',coalesce(pr.display_name,'Player'))),'[]') from public.space_members sm left join public.profiles pr on pr.id=sm.user_id where sm.space_id=p_space_id));
end $$;

revoke all on function public.playroom_start_round(uuid,text) from public,anon;
revoke all on function public.playroom_save_answers(uuid,jsonb) from public,anon;
revoke all on function public.playroom_lock_round(uuid) from public,anon;
revoke all on function public.playroom_submit_marks(uuid,jsonb) from public,anon;
revoke all on function public.playroom_get_state(uuid) from public,anon;
grant execute on function public.playroom_start_round(uuid,text) to authenticated;
grant execute on function public.playroom_save_answers(uuid,jsonb) to authenticated;
grant execute on function public.playroom_lock_round(uuid) to authenticated;
grant execute on function public.playroom_submit_marks(uuid,jsonb) to authenticated;
grant execute on function public.playroom_get_state(uuid) to authenticated;

do $$ begin
  alter publication supabase_realtime add table public.game_rounds;
exception when duplicate_object then null;
end $$;
commit;
