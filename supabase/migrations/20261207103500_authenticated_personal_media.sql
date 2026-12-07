grant select, insert, update, delete
on table public.media_entries
to authenticated;

create policy "users can read their own media entries"
on public.media_entries
for select
to authenticated
using (owner_id = (select auth.uid()));

create policy "users can create their own media entries"
on public.media_entries
for insert
to authenticated
with check (owner_id = (select auth.uid()));

create policy "users can update their own media entries"
on public.media_entries
for update
to authenticated
using (owner_id = (select auth.uid()))
with check (owner_id = (select auth.uid()));

create policy "users can delete their own media entries"
on public.media_entries
for delete
to authenticated
using (owner_id = (select auth.uid()));
