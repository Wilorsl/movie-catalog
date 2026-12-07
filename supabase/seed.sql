insert into public.genres (id, name)
values
  ('science-fiction-drama', 'Фантастика и драма'),
  ('crime-drama', 'Криминальная драма'),
  ('thriller-drama', 'Триллер и драма'),
  ('drama', 'Драма'),
  ('detective-drama', 'Детективная драма')
on conflict (id) do update
set name = excluded.name;
