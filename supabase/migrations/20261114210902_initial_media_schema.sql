create table public.genres (
  id text primary key,
  name text not null unique,
  constraint genres_id_not_blank
    check (id = btrim(id) and id <> ''),
  constraint genres_name_not_blank
    check (name = btrim(name) and name <> '')
);

create table public.media_entries (
  id uuid primary key default gen_random_uuid(),
  owner_id uuid not null references auth.users(id) on delete cascade,
  genre_id text not null references public.genres(id)
    on update cascade on delete restrict,
  title text not null,
  description text not null,
  kind text not null,
  release_year integer not null,
  status text not null,
  rating integer,
  is_favorite boolean not null default false,
  created_at timestamptz not null default now(),
  constraint media_entries_title_length
    check (char_length(btrim(title)) between 3 and 100),
  constraint media_entries_description_not_blank
    check (description = btrim(description) and description <> ''),
  constraint media_entries_kind_allowed
    check (kind in ('movie', 'series')),
  constraint media_entries_release_year_valid
    check (release_year >= 1888),
  constraint media_entries_status_allowed
    check (status in ('planned', 'watching', 'watched')),
  constraint media_entries_rating_valid
    check (rating is null or rating between 1 and 10)
);

alter table public.genres enable row level security;
alter table public.media_entries enable row level security;

revoke all on table public.genres from public, anon, authenticated;
revoke all on table public.media_entries from public, anon, authenticated;

grant select on table public.genres to anon, authenticated;

create policy "genres are publicly readable"
on public.genres
for select
to anon, authenticated
using (true);
