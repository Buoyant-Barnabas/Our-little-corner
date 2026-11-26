-- Stage 5: website-only time capsules. Letters remain readable by their author;
-- the other member can read them only after the server-side reveal timestamp.
begin;

alter table public.capsules
  add column if not exists updated_at timestamptz not null default now();

alter table public.capsule_letters alter column recipient_email drop not null;
alter table public.capsule_letters alter column delivery_status set default 'draft';
alter table public.capsule_letters
  add column if not exists is_sealed boolean not null default false,
  add column if not exists sealed_at timestamptz,
  add column if not exists updated_at timestamptz not null default now();

-- Retire email-delivery states from the original starter schema.
alter table public.capsule_letters drop constraint if exists capsule_letters_delivery_status_check;
update public.capsule_letters set delivery_status='sealed' where delivery_status in ('sent','failed');
alter table public.capsule_letters add constraint capsule_letters_delivery_status_check
  check (delivery_status in ('draft','sealed'));

-- No browser-side write can forge another author or bypass the seal workflow.
drop policy if exists "authors read own letters" on public.capsule_letters;
drop policy if exists "authors create own letters" on public.capsule_letters;
drop policy if exists "authors update own unsent letters" on public.capsule_letters;
drop policy if exists "capsule letters author and timed reveal" on public.capsule_letters;
create policy "capsule letters author and timed reveal" on public.capsule_letters
for select to authenticated using (
  author_id = auth.uid()
  or exists (
    select 1 from public.capsules c
    where c.id = capsule_id
      and c.reveal_at <= now()
      and public.is_space_member(c.space_id)
  )
);
revoke insert, update, delete on public.capsule_letters from anon, authenticated;
grant select on public.capsule_letters to authenticated;

-- Save or revise a private draft. A sealed letter cannot be changed.
create or replace function public.capsule_save_my_letter(
  p_capsule_id uuid, p_recipient_name text, p_body text
) returns uuid
language plpgsql security definer set search_path=public
as $$
declare c public.capsules%rowtype; letter_id uuid;
begin
  if auth.uid() is null then raise exception 'Sign in first'; end if;
  select * into c from public.capsules where id=p_capsule_id for update;
  if not found or not public.is_space_member(c.space_id) then raise exception 'Capsule not found'; end if;
  if c.reveal_at <= now() then raise exception 'This capsule has already opened'; end if;
  if char_length(trim(coalesce(p_body,''))) < 1 or char_length(p_body) > 12000 then raise exception 'Your letter must contain 1 to 12,000 characters'; end if;
  if char_length(trim(coalesce(p_recipient_name,''))) < 1 or char_length(p_recipient_name) > 100 then raise exception 'Enter the recipient name'; end if;
  if exists(select 1 from public.capsule_letters where capsule_id=p_capsule_id and author_id=auth.uid() and is_sealed) then
    raise exception 'Your letter is sealed and can no longer be edited';
  end if;
  insert into public.capsule_letters(capsule_id,author_id,recipient_email,recipient_name,body,delivery_status,is_sealed,updated_at)
  values(p_capsule_id,auth.uid(),null,trim(p_recipient_name),trim(p_body),'draft',false,now())
  on conflict(capsule_id,author_id) do update set recipient_email=null,recipient_name=excluded.recipient_name,body=excluded.body,delivery_status='draft',updated_at=now()
  returning id into letter_id;
  update public.capsules set updated_at=now() where id=p_capsule_id;
  return letter_id;
end;
$$;

create or replace function public.capsule_seal_my_letter(p_capsule_id uuid)
returns void language plpgsql security definer set search_path=public
as $$
declare c public.capsules%rowtype;
begin
  if auth.uid() is null then raise exception 'Sign in first'; end if;
  select * into c from public.capsules where id=p_capsule_id for update;
  if not found or not public.is_space_member(c.space_id) then raise exception 'Capsule not found'; end if;
  if c.reveal_at <= now() then raise exception 'This capsule has already opened'; end if;
  update public.capsule_letters set is_sealed=true,delivery_status='sealed',sealed_at=now(),updated_at=now()
  where capsule_id=p_capsule_id and author_id=auth.uid() and is_sealed=false and delivery_status='draft';
  if not found then raise exception 'Save your letter before sealing it, or it may already be sealed'; end if;
  update public.capsules set status='sealed',updated_at=now() where id=p_capsule_id;
end;
$$;

-- Safe metadata only: never returns either letter's contents or recipient details.
create or replace function public.capsule_get_status(p_space_id uuid)
returns table(
  capsule_id uuid,title text,reveal_at timestamptz,created_at timestamptz,
  my_letter_state text,partner_letter_state text,my_letter_updated_at timestamptz
)
language plpgsql security definer set search_path=public
as $$
declare partner_id uuid;
begin
  if auth.uid() is null or not public.is_space_member(p_space_id) then raise exception 'Not a member of this space'; end if;
  select sm.user_id into partner_id from public.space_members sm where sm.space_id=p_space_id and sm.user_id<>auth.uid() limit 1;
  return query
  select c.id,c.title,c.reveal_at,c.created_at,
    coalesce((select case when l.is_sealed then 'sealed' else 'draft' end from public.capsule_letters l where l.capsule_id=c.id and l.author_id=auth.uid()),'not_written'),
    coalesce((select case when l.is_sealed then 'sealed' else 'draft' end from public.capsule_letters l where l.capsule_id=c.id and l.author_id=partner_id),'not_written'),
    (select l.updated_at from public.capsule_letters l where l.capsule_id=c.id and l.author_id=auth.uid())
  from public.capsules c where c.space_id=p_space_id order by c.reveal_at desc;
end;
$$;

revoke all on function public.capsule_save_my_letter(uuid,text,text) from public;
revoke all on function public.capsule_seal_my_letter(uuid) from public;
revoke all on function public.capsule_get_status(uuid) from public;
grant execute on function public.capsule_save_my_letter(uuid,text,text) to authenticated;
grant execute on function public.capsule_seal_my_letter(uuid) to authenticated;
grant execute on function public.capsule_get_status(uuid) to authenticated;

do $$ begin
  alter publication supabase_realtime add table public.capsules;
exception when duplicate_object then null; when undefined_object then null; end $$;

commit;
