-- Stage 6: Our Archive — shared memories, links, photographs and little firsts.
begin;
alter table public.memories
  add column if not exists memory_type text not null default 'moment',
  add column if not exists tags text[] not null default '{}',
  add column if not exists source_url text,
  add column if not exists is_favourite boolean not null default false;

alter table public.memories drop constraint if exists memories_memory_type_check;
alter table public.memories add constraint memories_memory_type_check
  check (memory_type in ('moment','photo','song','discovery','quote','first','milestone'));
alter table public.memories drop constraint if exists memories_title_length_check;
alter table public.memories add constraint memories_title_length_check
  check (char_length(trim(title)) between 1 and 120);
alter table public.memories drop constraint if exists memories_description_length_check;
alter table public.memories add constraint memories_description_length_check
  check (description is null or char_length(description) <= 5000);
alter table public.memories drop constraint if exists memories_source_url_check;
alter table public.memories add constraint memories_source_url_check
  check (source_url is null or source_url ~* '^https?://');

create index if not exists memories_space_happened_idx on public.memories(space_id,happened_on desc,created_at desc);
create index if not exists memories_space_type_idx on public.memories(space_id,memory_type);

-- Preserve shared reading and author-only editing/deletion from the foundation schema.
commit;
