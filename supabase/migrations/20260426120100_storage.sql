-- Trip Planner V1 — Storage bucket and policies for ticket PDFs.
-- Apply via Supabase SQL editor after the initial migration.

-- Create the private bucket (idempotent).
insert into storage.buckets (id, name, public)
values ('ticket-pdfs', 'ticket-pdfs', false)
on conflict (id) do nothing;

-- Path convention: <trip_id>/<upload_id>.pdf
-- The first path segment is the trip id; we check membership against it.

drop policy if exists "ticket-pdfs select members" on storage.objects;
create policy "ticket-pdfs select members" on storage.objects
  for select using (
    bucket_id = 'ticket-pdfs'
    and public.is_trip_member(
      ((storage.foldername(name))[1])::uuid,
      auth.uid()
    )
  );

drop policy if exists "ticket-pdfs insert members" on storage.objects;
create policy "ticket-pdfs insert members" on storage.objects
  for insert with check (
    bucket_id = 'ticket-pdfs'
    and public.is_trip_member(
      ((storage.foldername(name))[1])::uuid,
      auth.uid()
    )
  );

drop policy if exists "ticket-pdfs delete owners" on storage.objects;
create policy "ticket-pdfs delete owners" on storage.objects
  for delete using (
    bucket_id = 'ticket-pdfs'
    and exists (
      select 1 from public.trips t
      where t.id = ((storage.foldername(name))[1])::uuid
        and t.owner_id = auth.uid()
    )
  );
