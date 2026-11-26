-- Stage 8: Little Surprises — shared notes.
begin;
create table if not exists public.surprise_notes (
  id uuid primary key default gen_random_uuid(),
  space_id uuid not null references public.shared_spaces(id) on delete cascade,
  author_id uuid not null references auth.users(id) on delete cascade,
  note_text text not null check (char_length(trim(note_text)) between 1 and 800),
  created_at timestamptz not null default now()
);
create index if not exists surprise_notes_space_created_idx
  on public.surprise_notes(space_id, created_at desc);
alter table public.surprise_notes enable row level security;
drop policy if exists surprise_notes_member_read on public.surprise_notes;
create policy surprise_notes_member_read on public.surprise_notes
  for select to authenticated
  using (exists (select 1 from public.space_members sm where sm.space_id=surprise_notes.space_id and sm.user_id=auth.uid()));
drop policy if exists surprise_notes_member_insert on public.surprise_notes;
create policy surprise_notes_member_insert on public.surprise_notes
  for insert to authenticated
  with check (author_id=auth.uid() and exists (select 1 from public.space_members sm where sm.space_id=surprise_notes.space_id and sm.user_id=auth.uid()));
drop policy if exists surprise_notes_author_delete on public.surprise_notes;
create policy surprise_notes_author_delete on public.surprise_notes
  for delete to authenticated
  using (author_id=auth.uid() and exists (select 1 from public.space_members sm where sm.space_id=surprise_notes.space_id and sm.user_id=auth.uid()));
revoke all on public.surprise_notes from anon;
grant select, insert, delete on public.surprise_notes to authenticated;
do $$ begin
  alter publication supabase_realtime add table public.surprise_notes;
exception when duplicate_object then null; when undefined_object then null; end $$;
commit;
