-- ============================================================================
-- 0004_storage_buckets.sql
-- Two public-read Storage buckets with strict MIME allowlists & size caps:
--   * `archive-media`: public read, JPEG/PNG/WebP/GIF ONLY (NO SVG, NO HTML, NO JS, NO PHP, NO scripts!), max 10MB.
--   * `archive-documents`: public read, PDF / DOC / DOCX ONLY, max 25MB.
-- Writes, updates and deletes on `storage.objects` restricted via Storage RLS to
-- `super_admin`, `admin`, `editor` (via `private.has_role(...)` in `0003`).
-- Storage uploads in Server Actions also enforce magic bytes + extension + size server-side.
-- ============================================================================

set search_path = public, extensions, pg_catalog;

insert into storage.buckets (id, name, public, file_size_limit, allowed_mime_types)
values (
  'archive-media',
  'archive-media',
  true, -- public read
  10485760, -- 10 MB in bytes
  array['image/jpeg', 'image/png', 'image/webp', 'image/gif']::text[]
)
on conflict (id) do update set
  public = excluded.public,
  file_size_limit = excluded.file_size_limit,
  allowed_mime_types = excluded.allowed_mime_types;

insert into storage.buckets (id, name, public, file_size_limit, allowed_mime_types)
values (
  'archive-documents',
  'archive-documents',
  true, -- public read
  26214400, -- 25 MB in bytes
  array[
    'application/pdf',
    'application/msword',
    'application/vnd.openxmlformats-officedocument.wordprocessingml.document'
  ]::text[]
)
on conflict (id) do update set
  public = excluded.public,
  file_size_limit = excluded.file_size_limit,
  allowed_mime_types = excluded.allowed_mime_types;

-- Ensure RLS is enabled on storage.objects (already enabled on Supabase; idempotent here)
alter table storage.objects enable row level security;

-- Public read policy for objects in these two buckets (`public = true` buckets also serve directly via public URLs).
drop policy if exists "AKY archive public read media" on storage.objects;
create policy "AKY archive public read media"
  on storage.objects for select
  to anon, authenticated
  using (bucket_id = 'archive-media');

drop policy if exists "AKY archive public read documents" on storage.objects;
create policy "AKY archive public read documents"
  on storage.objects for select
  to anon, authenticated
  using (bucket_id = 'archive-documents');

-- Insert (`super_admin`, `admin`, `editor` only — plus `service_role` bypasses RLS during migration).
drop policy if exists "AKY archive staff insert" on storage.objects;
create policy "AKY archive staff insert"
  on storage.objects for insert
  to authenticated
  with check (
    bucket_id in ('archive-media', 'archive-documents')
    and private.has_role(array['super_admin', 'admin', 'editor']::public.app_role[])
  );

-- Update (`super_admin`, `admin`, `editor` only).
drop policy if exists "AKY archive staff update" on storage.objects;
create policy "AKY archive staff update"
  on storage.objects for update
  to authenticated
  using (
    bucket_id in ('archive-media', 'archive-documents')
    and private.has_role(array['super_admin', 'admin', 'editor']::public.app_role[])
  )
  with check (
    bucket_id in ('archive-media', 'archive-documents')
    and private.has_role(array['super_admin', 'admin', 'editor']::public.app_role[])
  );

-- Delete (`super_admin`, `admin`, `editor` only).
drop policy if exists "AKY archive staff delete" on storage.objects;
create policy "AKY archive staff delete"
  on storage.objects for delete
  to authenticated
  using (
    bucket_id in ('archive-media', 'archive-documents')
    and private.has_role(array['super_admin', 'admin', 'editor']::public.app_role[])
  );

-- Explicit privileges (RLS still gates rows)
grant usage on schema storage to anon, authenticated, service_role;
grant select on storage.buckets to anon, authenticated;
grant select on storage.objects to anon;
grant select, insert, update, delete on storage.objects to authenticated;
