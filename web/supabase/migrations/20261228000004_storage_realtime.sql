-- Private photo storage and realtime change feeds (Supabase-specific objects).

-- Pickup photos and weighing-scale photos. Private: no storage.objects policies are created, so
-- browsers can neither list nor read objects directly. The server hands out signed upload URLs
-- (path always starts with the uploader's user id) and short-lived signed read URLs.
insert into storage.buckets (id, name, public, file_size_limit, allowed_mime_types)
values ('pickup-photos', 'pickup-photos', false, 5242880, array['image/jpeg', 'image/png', 'image/webp'])
on conflict (id) do update
  set public = false, file_size_limit = excluded.file_size_limit, allowed_mime_types = excluded.allowed_mime_types;

-- Realtime: pickups, batches and notifications stream to signed-in browsers. Supabase Realtime
-- applies the RLS read policies above, so each user only receives rows they may see.
do $$
declare t text;
begin
  if exists (select 1 from pg_publication where pubname = 'supabase_realtime') then
    foreach t in array array['pickups', 'batches', 'notifications'] loop
      if not exists (
        select 1 from pg_publication_tables where pubname = 'supabase_realtime' and schemaname = 'public' and tablename = t
      ) then
        execute format('alter publication supabase_realtime add table public.%I', t);
      end if;
    end loop;
  end if;
end $$;
