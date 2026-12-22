-- ============================================================================
-- 0003_rls_policies.sql
-- Row Level Security on EVERY `public` table (all 22 tables created in 0001).
--
-- Guarantees:
-- - `private.has_role(app_role[])` SECURITY DEFINER `set search_path = ''` reads `profiles.app_role`
--   for `(select auth.uid())` and `is_active = true` (never trusts client-editable user_metadata).
-- - anon SELECT only on published, non-deleted public content (`content_status = 'published'` and
--   `deleted_at is null`; `news_articles` also `status = 'published'`), approved comments (`status='approved'`),
--   publicly uploaded `media_assets` (`public_url is not null`), and public URL `legacy_redirects` rows.
-- - NO anon access to `profiles`, `contact_messages` SELECT, `audit_logs`, analytics tables SELECT,
--   drafts (`content_status <> 'published'`), archived, or soft-deleted rows, or `site_settings`.
-- - Public comment inserts FORCED to `status = 'pending'` (never auto-published!).
-- - Public contact message inserts FORCED to `status = 'new'`.
-- - Role escalation blocked by RLS (`profiles` update policies) + `protect_profile_privileges` trigger.
-- - `audit_logs` is append-only: SELECT `super_admin`/`admin`, INSERT authenticated self rows, NO update/delete.
-- - Signup trigger `handle_new_user()` assigns `app_role = 'viewer'` ignoring metadata role.
-- - Narrow `SECURITY DEFINER` counter RPCs (`increment_archive_view`, `increment_document_download`,
--   `increment_news_like`) allow public view/download/like counters WITHOUT exposing general UPDATE rights.
-- ============================================================================

set search_path = public, extensions, pg_catalog;

create schema if not exists private;
revoke all on schema private from public;
grant usage on schema private to anon, authenticated, service_role;

-- ----------------------------------------------------------------------------
-- private.has_role(roles public.app_role[]) -> boolean
-- SECURITY DEFINER owned by postgres (bypasses RLS on profiles internally, avoiding recursion on profiles RLS).
-- ----------------------------------------------------------------------------
create or replace function private.has_role(roles public.app_role[])
returns boolean
language sql
stable
security definer
set search_path = ''
as $$
  select exists (
    select 1
    from public.profiles p
    where p.id = (select auth.uid())
      and p.is_active = true
      and p.app_role = any(roles)
  );
$$;

comment on function private.has_role(public.app_role[]) is 'Checks caller (`(select auth.uid())`) has one of `roles` in active profiles row. SECURITY DEFINER with empty search_path.';

revoke all on function private.has_role(public.app_role[]) from public;
grant execute on function private.has_role(public.app_role[]) to anon, authenticated, service_role;

-- ----------------------------------------------------------------------------
-- Auth user provisioning profile trigger (hardcoded default `viewer` role — ignores client metadata roles)
-- ----------------------------------------------------------------------------
create or replace function public.handle_new_user()
returns trigger
language plpgsql
security definer
set search_path = ''
as $$
begin
  insert into public.profiles (id, full_name, username, email, app_role, is_active)
  values (
    new.id,
    nullif(left(coalesce(new.raw_user_meta_data ->> 'full_name', ''), 200), ''),
    null, -- username chosen later on profile edit (avoids unique collisions from arbitrary metadata)
    new.email,
    'viewer'::public.app_role, -- NEVER read role from raw_user_meta_data (prevents privilege escalation at signup)
    true
  )
  on conflict (id) do nothing;
  return new;
end;
$$;

drop trigger if exists on_auth_user_created on auth.users;
create trigger on_auth_user_created
  after insert on auth.users
  for each row execute function public.handle_new_user();

revoke all on function public.handle_new_user() from public, anon, authenticated;

-- Keep profiles.email in sync if auth user email changes via Supabase Auth
create or replace function public.sync_auth_user_email()
returns trigger
language plpgsql
security definer
set search_path = ''
as $$
begin
  if new.email is distinct from old.email then
    update public.profiles set email = new.email where id = new.id;
  end if;
  return new;
end;
$$;

drop trigger if exists on_auth_user_email_updated on auth.users;
create trigger on_auth_user_email_updated
  after update of email on auth.users
  for each row execute function public.sync_auth_user_email();

revoke all on function public.sync_auth_user_email() from public, anon, authenticated;

-- ----------------------------------------------------------------------------
-- Protect role escalation / status change on profiles (defense-in-depth alongside RLS).
-- Super_admin, service_role, and postgres allowed to change app_role/is_active; nobody else.
-- ----------------------------------------------------------------------------
create or replace function private.protect_profile_privileges()
returns trigger
language plpgsql
security definer
set search_path = ''
as $$
declare
  invoker_role text := coalesce(current_setting('role', true), 'none');
begin
  -- service_role / supabase_admin maintenance API bypass (service role used only by migration or gated super_admin provisioning)
  if invoker_role in ('service_role', 'supabase_admin', 'postgres') then
    return new;
  end if;
  -- Direct database owner psql session (no SET ROLE active) bypasses via session_user superuser
  if invoker_role in ('none', '') and session_user in ('postgres', 'supabase_admin') then
    return new;
  end if;

  -- Otherwise caller is `anon` or `authenticated`: only super_admin may change role, active status, id, or email.
  if not private.has_role(array['super_admin']::public.app_role[]) then
    if new.app_role is distinct from old.app_role
       or new.is_active is distinct from old.is_active
       or new.id is distinct from old.id
       or new.email is distinct from old.email then
      raise exception 'Only super_admin may change role or active status.' using errcode = '42501';
    end if;
  end if;
  return new;
end;
$$;

drop trigger if exists protect_profile_privileges_trigger on public.profiles;
create trigger protect_profile_privileges_trigger
  before update on public.profiles
  for each row execute function private.protect_profile_privileges();

-- Immutable audit_logs protection trigger (blocks UPDATE and DELETE for everyone through normal SQL roles).
create or replace function private.block_audit_logs_mutation()
returns trigger
language plpgsql
security definer
set search_path = ''
as $$
begin
  raise exception 'audit_logs is append-only and cannot be modified.' using errcode = '42501';
end;
$$;

-- ----------------------------------------------------------------------------
-- Enable RLS on ALL 22 public tables (verified by script count == 22)
-- ----------------------------------------------------------------------------
alter table public.profiles enable row level security;
alter table public.site_settings enable row level security;
alter table public.ministries enable row level security;
alter table public.projects enable row level security;
alter table public.project_updates enable row level security;
alter table public.news_articles enable row level security;
alter table public.press_releases enable row level security;
alter table public.council_meetings enable row level security;
alter table public.governor_visitations enable row level security;
alter table public.governors_gallery enable row level security;
alter table public.video_gallery enable row level security;
alter table public.page_views enable row level security;
alter table public.page_visits enable row level security;
alter table public.comments enable row level security;
alter table public.contact_messages enable row level security;
alter table public.governor_routine_events enable row level security;
alter table public.weekly_recaps enable row level security;
alter table public.kano_info_sections enable row level security;
alter table public.governor_profile enable row level security;
alter table public.media_assets enable row level security;
alter table public.legacy_redirects enable row level security;
alter table public.audit_logs enable row level security;

-- ----------------------------------------------------------------------------
-- Public editorial content read policies
-- `projects` visibility uses `content_status = 'published' and deleted_at is null` (never progress `status`).
-- `news_articles` also checks mirrored `status = 'published'`.
-- Signed-in staff (`authenticated` with active profile) can read all statuses for CMS management.
-- ----------------------------------------------------------------------------

-- helper macro pattern written explicitly per table for clarity & auditability:

-- ministries
create policy ministries_public_read on public.ministries for select to anon using (content_status = 'published'::public.content_status and deleted_at is null);
create policy ministries_authenticated_read on public.ministries for select to authenticated using (private.has_role(array['super_admin','admin','editor','moderator','viewer']::public.app_role[]) or (content_status = 'published'::public.content_status and deleted_at is null));
create policy ministries_staff_write on public.ministries for insert to authenticated with check (private.has_role(array['super_admin','admin','editor']::public.app_role[]));
create policy ministries_staff_update on public.ministries for update to authenticated using (private.has_role(array['super_admin','admin','editor']::public.app_role[])) with check (private.has_role(array['super_admin','admin','editor']::public.app_role[]));
create policy ministries_staff_delete on public.ministries for delete to authenticated using (private.has_role(array['super_admin','admin','editor']::public.app_role[]));

-- projects
create policy projects_public_read on public.projects for select to anon using (content_status = 'published'::public.content_status and deleted_at is null);
create policy projects_authenticated_read on public.projects for select to authenticated using (private.has_role(array['super_admin','admin','editor','moderator','viewer']::public.app_role[]) or (content_status = 'published'::public.content_status and deleted_at is null));
create policy projects_staff_insert on public.projects for insert to authenticated with check (private.has_role(array['super_admin','admin','editor']::public.app_role[]));
create policy projects_staff_update on public.projects for update to authenticated using (private.has_role(array['super_admin','admin','editor']::public.app_role[])) with check (private.has_role(array['super_admin','admin','editor']::public.app_role[]));
create policy projects_staff_delete on public.projects for delete to authenticated using (private.has_role(array['super_admin','admin','editor']::public.app_role[]));

-- project_updates
create policy project_updates_public_read on public.project_updates for select to anon using (content_status = 'published'::public.content_status and deleted_at is null);
create policy project_updates_authenticated_read on public.project_updates for select to authenticated using (private.has_role(array['super_admin','admin','editor','moderator','viewer']::public.app_role[]) or (content_status = 'published'::public.content_status and deleted_at is null));
create policy project_updates_staff_insert on public.project_updates for insert to authenticated with check (private.has_role(array['super_admin','admin','editor']::public.app_role[]));
create policy project_updates_staff_update on public.project_updates for update to authenticated using (private.has_role(array['super_admin','admin','editor']::public.app_role[])) with check (private.has_role(array['super_admin','admin','editor']::public.app_role[]));
create policy project_updates_staff_delete on public.project_updates for delete to authenticated using (private.has_role(array['super_admin','admin','editor']::public.app_role[]));

-- news_articles (checks BOTH content_status and legacy mirrored status = 'published'!)
create policy news_articles_public_read on public.news_articles for select to anon using (content_status = 'published'::public.content_status and status = 'published'::public.content_status and deleted_at is null);
create policy news_articles_authenticated_read on public.news_articles for select to authenticated using (private.has_role(array['super_admin','admin','editor','moderator','viewer']::public.app_role[]) or (content_status = 'published'::public.content_status and status = 'published'::public.content_status and deleted_at is null));
create policy news_articles_staff_insert on public.news_articles for insert to authenticated with check (private.has_role(array['super_admin','admin','editor']::public.app_role[]));
create policy news_articles_staff_update on public.news_articles for update to authenticated using (private.has_role(array['super_admin','admin','editor']::public.app_role[])) with check (private.has_role(array['super_admin','admin','editor']::public.app_role[]));
create policy news_articles_staff_delete on public.news_articles for delete to authenticated using (private.has_role(array['super_admin','admin','editor']::public.app_role[]));

-- press_releases
create policy press_releases_public_read on public.press_releases for select to anon using (content_status = 'published'::public.content_status and deleted_at is null);
create policy press_releases_authenticated_read on public.press_releases for select to authenticated using (private.has_role(array['super_admin','admin','editor','moderator','viewer']::public.app_role[]) or (content_status = 'published'::public.content_status and deleted_at is null));
create policy press_releases_staff_insert on public.press_releases for insert to authenticated with check (private.has_role(array['super_admin','admin','editor']::public.app_role[]));
create policy press_releases_staff_update on public.press_releases for update to authenticated using (private.has_role(array['super_admin','admin','editor']::public.app_role[])) with check (private.has_role(array['super_admin','admin','editor']::public.app_role[]));
create policy press_releases_staff_delete on public.press_releases for delete to authenticated using (private.has_role(array['super_admin','admin','editor']::public.app_role[]));

-- council_meetings
create policy council_meetings_public_read on public.council_meetings for select to anon using (content_status = 'published'::public.content_status and deleted_at is null);
create policy council_meetings_authenticated_read on public.council_meetings for select to authenticated using (private.has_role(array['super_admin','admin','editor','moderator','viewer']::public.app_role[]) or (content_status = 'published'::public.content_status and deleted_at is null));
create policy council_meetings_staff_insert on public.council_meetings for insert to authenticated with check (private.has_role(array['super_admin','admin','editor']::public.app_role[]));
create policy council_meetings_staff_update on public.council_meetings for update to authenticated using (private.has_role(array['super_admin','admin','editor']::public.app_role[])) with check (private.has_role(array['super_admin','admin','editor']::public.app_role[]));
create policy council_meetings_staff_delete on public.council_meetings for delete to authenticated using (private.has_role(array['super_admin','admin','editor']::public.app_role[]));

-- governor_visitations
create policy governor_visitations_public_read on public.governor_visitations for select to anon using (content_status = 'published'::public.content_status and deleted_at is null);
create policy governor_visitations_authenticated_read on public.governor_visitations for select to authenticated using (private.has_role(array['super_admin','admin','editor','moderator','viewer']::public.app_role[]) or (content_status = 'published'::public.content_status and deleted_at is null));
create policy governor_visitations_staff_insert on public.governor_visitations for insert to authenticated with check (private.has_role(array['super_admin','admin','editor']::public.app_role[]));
create policy governor_visitations_staff_update on public.governor_visitations for update to authenticated using (private.has_role(array['super_admin','admin','editor']::public.app_role[])) with check (private.has_role(array['super_admin','admin','editor']::public.app_role[]));
create policy governor_visitations_staff_delete on public.governor_visitations for delete to authenticated using (private.has_role(array['super_admin','admin','editor']::public.app_role[]));

-- governors_gallery
create policy governors_gallery_public_read on public.governors_gallery for select to anon using (content_status = 'published'::public.content_status and deleted_at is null);
create policy governors_gallery_authenticated_read on public.governors_gallery for select to authenticated using (private.has_role(array['super_admin','admin','editor','moderator','viewer']::public.app_role[]) or (content_status = 'published'::public.content_status and deleted_at is null));
create policy governors_gallery_staff_insert on public.governors_gallery for insert to authenticated with check (private.has_role(array['super_admin','admin','editor']::public.app_role[]));
create policy governors_gallery_staff_update on public.governors_gallery for update to authenticated using (private.has_role(array['super_admin','admin','editor']::public.app_role[])) with check (private.has_role(array['super_admin','admin','editor']::public.app_role[]));
create policy governors_gallery_staff_delete on public.governors_gallery for delete to authenticated using (private.has_role(array['super_admin','admin','editor']::public.app_role[]));

-- video_gallery
create policy video_gallery_public_read on public.video_gallery for select to anon using (content_status = 'published'::public.content_status and deleted_at is null);
create policy video_gallery_authenticated_read on public.video_gallery for select to authenticated using (private.has_role(array['super_admin','admin','editor','moderator','viewer']::public.app_role[]) or (content_status = 'published'::public.content_status and deleted_at is null));
create policy video_gallery_staff_insert on public.video_gallery for insert to authenticated with check (private.has_role(array['super_admin','admin','editor']::public.app_role[]));
create policy video_gallery_staff_update on public.video_gallery for update to authenticated using (private.has_role(array['super_admin','admin','editor']::public.app_role[])) with check (private.has_role(array['super_admin','admin','editor']::public.app_role[]));
create policy video_gallery_staff_delete on public.video_gallery for delete to authenticated using (private.has_role(array['super_admin','admin','editor']::public.app_role[]));

-- weekly_recaps (editor-created recap entries only; main public weekly-recap page aggregates meetings/visitations/press)
create policy weekly_recaps_public_read on public.weekly_recaps for select to anon using (content_status = 'published'::public.content_status and deleted_at is null);
create policy weekly_recaps_authenticated_read on public.weekly_recaps for select to authenticated using (private.has_role(array['super_admin','admin','editor','moderator','viewer']::public.app_role[]) or (content_status = 'published'::public.content_status and deleted_at is null));
create policy weekly_recaps_staff_insert on public.weekly_recaps for insert to authenticated with check (private.has_role(array['super_admin','admin','editor']::public.app_role[]));
create policy weekly_recaps_staff_update on public.weekly_recaps for update to authenticated using (private.has_role(array['super_admin','admin','editor']::public.app_role[])) with check (private.has_role(array['super_admin','admin','editor']::public.app_role[]));
create policy weekly_recaps_staff_delete on public.weekly_recaps for delete to authenticated using (private.has_role(array['super_admin','admin','editor']::public.app_role[]));

-- governor_routine_events
create policy governor_routine_events_public_read on public.governor_routine_events for select to anon using (content_status = 'published'::public.content_status and deleted_at is null);
create policy governor_routine_events_authenticated_read on public.governor_routine_events for select to authenticated using (private.has_role(array['super_admin','admin','editor','moderator','viewer']::public.app_role[]) or (content_status = 'published'::public.content_status and deleted_at is null));
create policy governor_routine_events_staff_insert on public.governor_routine_events for insert to authenticated with check (private.has_role(array['super_admin','admin','editor']::public.app_role[]));
create policy governor_routine_events_staff_update on public.governor_routine_events for update to authenticated using (private.has_role(array['super_admin','admin','editor']::public.app_role[])) with check (private.has_role(array['super_admin','admin','editor']::public.app_role[]));
create policy governor_routine_events_staff_delete on public.governor_routine_events for delete to authenticated using (private.has_role(array['super_admin','admin','editor']::public.app_role[]));

-- kano_info_sections
create policy kano_info_sections_public_read on public.kano_info_sections for select to anon using (content_status = 'published'::public.content_status and deleted_at is null);
create policy kano_info_sections_authenticated_read on public.kano_info_sections for select to authenticated using (private.has_role(array['super_admin','admin','editor','moderator','viewer']::public.app_role[]) or (content_status = 'published'::public.content_status and deleted_at is null));
create policy kano_info_sections_staff_insert on public.kano_info_sections for insert to authenticated with check (private.has_role(array['super_admin','admin','editor']::public.app_role[]));
create policy kano_info_sections_staff_update on public.kano_info_sections for update to authenticated using (private.has_role(array['super_admin','admin','editor']::public.app_role[])) with check (private.has_role(array['super_admin','admin','editor']::public.app_role[]));
create policy kano_info_sections_staff_delete on public.kano_info_sections for delete to authenticated using (private.has_role(array['super_admin','admin','editor']::public.app_role[]));

-- governor_profile
create policy governor_profile_public_read on public.governor_profile for select to anon using (content_status = 'published'::public.content_status and deleted_at is null);
create policy governor_profile_authenticated_read on public.governor_profile for select to authenticated using (private.has_role(array['super_admin','admin','editor','moderator','viewer']::public.app_role[]) or (content_status = 'published'::public.content_status and deleted_at is null));
create policy governor_profile_staff_insert on public.governor_profile for insert to authenticated with check (private.has_role(array['super_admin','admin','editor']::public.app_role[]));
create policy governor_profile_staff_update on public.governor_profile for update to authenticated using (private.has_role(array['super_admin','admin','editor']::public.app_role[])) with check (private.has_role(array['super_admin','admin','editor']::public.app_role[]));
create policy governor_profile_staff_delete on public.governor_profile for delete to authenticated using (private.has_role(array['super_admin','admin','editor']::public.app_role[]));

-- ----------------------------------------------------------------------------
-- `profiles` — NO anon policies at all (anon has zero access to profiles)
-- Authenticated active profiles can read staff directory (for author pickers); can only UPDATE own basic fields
-- (role/status/escalation prevented by protect_profile_privileges trigger above!).
-- ----------------------------------------------------------------------------
create policy profiles_authenticated_select on public.profiles for select to authenticated using (private.has_role(array['super_admin','admin','editor','moderator','viewer']::public.app_role[]) or (select auth.uid()) = id);
create policy profiles_own_update on public.profiles for update to authenticated using ((select auth.uid()) = id) with check ((select auth.uid()) = id);
create policy profiles_super_admin_update on public.profiles for update to authenticated using (private.has_role(array['super_admin']::public.app_role[])) with check (private.has_role(array['super_admin']::public.app_role[]));
create policy profiles_super_admin_insert on public.profiles for insert to authenticated with check (private.has_role(array['super_admin']::public.app_role[]));
create policy profiles_super_admin_delete on public.profiles for delete to authenticated using (private.has_role(array['super_admin']::public.app_role[]));

-- ----------------------------------------------------------------------------
-- `comments` — approved visible publicly, insert forced `status = 'pending'`
-- Moderation (`approved`, `rejected`, `spam`, `pending`) restricted to super_admin/admin/moderator.
-- ----------------------------------------------------------------------------
create policy comments_public_read_approved on public.comments for select to anon using (status = 'approved'::public.comment_status);
create policy comments_staff_read on public.comments for select to authenticated using (private.has_role(array['super_admin','admin','moderator']::public.app_role[]) or status = 'approved'::public.comment_status);
create policy comments_public_insert_pending on public.comments for insert to anon, authenticated with check (status = 'pending'::public.comment_status);
create policy comments_moderator_update on public.comments for update to authenticated using (private.has_role(array['super_admin','admin','moderator']::public.app_role[])) with check (private.has_role(array['super_admin','admin','moderator']::public.app_role[]));
create policy comments_admin_delete on public.comments for delete to authenticated using (private.has_role(array['super_admin','admin']::public.app_role[]));

-- ----------------------------------------------------------------------------
-- `contact_messages` — public INSERT forced `status = 'new'`; NO anon SELECT; inbox restricted.
-- ----------------------------------------------------------------------------
create policy contact_messages_public_insert_new on public.contact_messages for insert to anon, authenticated with check (status = 'new'::public.contact_message_status);
create policy contact_messages_staff_read on public.contact_messages for select to authenticated using (private.has_role(array['super_admin','admin','moderator']::public.app_role[]));
create policy contact_messages_staff_update on public.contact_messages for update to authenticated using (private.has_role(array['super_admin','admin','moderator']::public.app_role[])) with check (private.has_role(array['super_admin','admin','moderator']::public.app_role[]));
create policy contact_messages_admin_delete on public.contact_messages for delete to authenticated using (private.has_role(array['super_admin','admin']::public.app_role[]));

-- ----------------------------------------------------------------------------
-- `site_settings` — `super_admin` ONLY (`SELECT`, `INSERT`, `UPDATE`, `DELETE` — prompt settings super_admin only!)
-- ----------------------------------------------------------------------------
create policy site_settings_super_admin_read on public.site_settings for select to authenticated using (private.has_role(array['super_admin']::public.app_role[]));
create policy site_settings_super_admin_insert on public.site_settings for insert to authenticated with check (private.has_role(array['super_admin']::public.app_role[]));
create policy site_settings_super_admin_update on public.site_settings for update to authenticated using (private.has_role(array['super_admin']::public.app_role[])) with check (private.has_role(array['super_admin']::public.app_role[]));
create policy site_settings_super_admin_delete on public.site_settings for delete to authenticated using (private.has_role(array['super_admin']::public.app_role[]));

-- ----------------------------------------------------------------------------
-- Analytics `page_views` & `page_visits` — NO anon SELECT; public/staff beacon INSERT allowed (non-sensitive rows only)
-- ----------------------------------------------------------------------------
create policy page_views_staff_read on public.page_views for select to authenticated using (private.has_role(array['super_admin','admin','editor','moderator','viewer']::public.app_role[]));
create policy page_views_analytics_insert on public.page_views for insert to anon, authenticated with check (char_length(page_url) > 0 and char_length(page_url) <= 2000);

create policy page_visits_staff_read on public.page_visits for select to authenticated using (private.has_role(array['super_admin','admin','editor','moderator','viewer']::public.app_role[]));
create policy page_visits_analytics_insert on public.page_visits for insert to anon, authenticated with check (char_length(page_slug) > 0 and char_length(page_slug) <= 255);

-- ----------------------------------------------------------------------------
-- `media_assets` — public SELECT only for rows with real uploaded `public_url` (never incomplete/unuploaded refs)
-- Staff roles super_admin/admin/editor can insert/update/delete media registry entries.
-- ----------------------------------------------------------------------------
create policy media_assets_public_read on public.media_assets for select to anon using (is_public = true and deleted_at is null and public_url is not null);
create policy media_assets_authenticated_read on public.media_assets for select to authenticated using (private.has_role(array['super_admin','admin','editor','moderator','viewer']::public.app_role[]) or (is_public = true and deleted_at is null and public_url is not null));
create policy media_assets_staff_insert on public.media_assets for insert to authenticated with check (private.has_role(array['super_admin','admin','editor']::public.app_role[]));
create policy media_assets_staff_update on public.media_assets for update to authenticated using (private.has_role(array['super_admin','admin','editor']::public.app_role[])) with check (private.has_role(array['super_admin','admin','editor']::public.app_role[]));
create policy media_assets_staff_delete on public.media_assets for delete to authenticated using (private.has_role(array['super_admin','admin','editor']::public.app_role[]));

-- ----------------------------------------------------------------------------
-- `legacy_redirects` — public SELECT of URL mapping records; super_admin/admin write
-- ----------------------------------------------------------------------------
create policy legacy_redirects_public_read on public.legacy_redirects for select to anon using (true);
create policy legacy_redirects_authenticated_read on public.legacy_redirects for select to authenticated using (true);
create policy legacy_redirects_admin_insert on public.legacy_redirects for insert to authenticated with check (private.has_role(array['super_admin','admin']::public.app_role[]));
create policy legacy_redirects_admin_update on public.legacy_redirects for update to authenticated using (private.has_role(array['super_admin','admin']::public.app_role[])) with check (private.has_role(array['super_admin','admin']::public.app_role[]));
create policy legacy_redirects_admin_delete on public.legacy_redirects for delete to authenticated using (private.has_role(array['super_admin','admin']::public.app_role[]));

-- ----------------------------------------------------------------------------
-- `audit_logs` — super_admin/admin read only, authenticated self-attribution insert, immutable (no update/delete)
-- ----------------------------------------------------------------------------
create policy audit_logs_admin_read on public.audit_logs for select to authenticated using (private.has_role(array['super_admin','admin']::public.app_role[]));
create policy audit_logs_authenticated_insert on public.audit_logs for insert to authenticated with check ((select auth.uid()) is not null and (actor_user_id is null or actor_user_id = (select auth.uid())));
drop trigger if exists audit_logs_immutable_trigger on public.audit_logs;
create trigger audit_logs_immutable_trigger
  before update or delete on public.audit_logs
  for each row execute function private.block_audit_logs_mutation();

-- ----------------------------------------------------------------------------
-- Narrow public counter RPCs (SECURITY DEFINER, fixed search_path, strict whitelists) so public pages
-- can increment view/download/like counts WITHOUT general UPDATE permission on content tables.
-- ----------------------------------------------------------------------------
create or replace function public.increment_archive_view(target_table text, target_id uuid)
returns void
language plpgsql
security definer
set search_path = ''
as $$
begin
  if target_table = 'projects' then
    update public.projects set views = coalesce(views, 0) + 1 where id = target_id and content_status = 'published'::public.content_status and deleted_at is null;
  elsif target_table = 'council_meetings' then
    update public.council_meetings set views = coalesce(views, 0) + 1 where id = target_id and content_status = 'published'::public.content_status and deleted_at is null;
  elsif target_table = 'news_articles' then
    update public.news_articles set views = coalesce(views, 0) + 1 where id = target_id and content_status = 'published'::public.content_status and deleted_at is null;
  elsif target_table = 'governor_visitations' then
    update public.governor_visitations set views = coalesce(views, 0) + 1 where id = target_id and content_status = 'published'::public.content_status and deleted_at is null;
  elsif target_table = 'press_releases' then
    -- Allowed by whitelist just like legacy increment_view_count (public template itself only displays views)
    update public.press_releases set views = coalesce(views, 0) + 1 where id = target_id and content_status = 'published'::public.content_status and deleted_at is null;
  end if;
end;
$$;

revoke all on function public.increment_archive_view(text, uuid) from public;
grant execute on function public.increment_archive_view(text, uuid) to anon, authenticated;

create or replace function public.increment_document_download(doc_id uuid, kind text default 'council')
returns void
language plpgsql
security definer
set search_path = ''
as $$
begin
  if kind = 'press' then
    update public.press_releases
      set download_count = coalesce(download_count, 0) + 1
      where id = doc_id
        and content_status = 'published'::public.content_status
        and deleted_at is null
        and (pdf_storage_path is not null or (pdf_path is not null and pdf_path <> ''));
  else
    update public.council_meetings
      set download_count = coalesce(download_count, 0) + 1
      where id = doc_id
        and content_status = 'published'::public.content_status
        and deleted_at is null
        and (pdf_storage_path is not null or (pdf_path is not null and pdf_path <> ''));
  end if;
end;
$$;

revoke all on function public.increment_document_download(uuid, text) from public;
grant execute on function public.increment_document_download(uuid, text) to anon, authenticated;

create or replace function public.increment_news_like(target_id uuid)
returns integer
language plpgsql
security definer
set search_path = ''
as $$
declare
  new_likes integer;
begin
  update public.news_articles
    set likes = coalesce(likes, 0) + 1
    where id = target_id and content_status = 'published'::public.content_status and status = 'published'::public.content_status and deleted_at is null;
  select likes into new_likes from public.news_articles where id = target_id;
  return coalesce(new_likes, 0);
end;
$$;

revoke all on function public.increment_news_like(uuid) from public;
grant execute on function public.increment_news_like(uuid) to anon, authenticated;

-- ----------------------------------------------------------------------------
-- Explicit least-privilege table-level GRANTs (defense in depth alongside RLS policies above).
-- anon has NO table privileges at all on profiles, contact_messages (INSERT only), site_settings, audit_logs, analytics SELECT.
-- ----------------------------------------------------------------------------
grant usage on schema public to anon, authenticated, service_role;

grant select on public.ministries, public.projects, public.project_updates, public.news_articles, public.press_releases, public.council_meetings, public.governor_visitations, public.governors_gallery, public.video_gallery, public.governor_routine_events, public.weekly_recaps, public.kano_info_sections, public.governor_profile to anon, authenticated;
grant select, insert, update, delete on public.ministries, public.projects, public.project_updates, public.news_articles, public.press_releases, public.council_meetings, public.governor_visitations, public.governors_gallery, public.video_gallery, public.governor_routine_events, public.weekly_recaps, public.kano_info_sections, public.governor_profile to authenticated;

grant select, insert on public.comments to anon;
grant select, insert, update, delete on public.comments to authenticated;

grant insert on public.contact_messages to anon; -- insert-only for anon (status forced 'new' by RLS); SELECT forbidden even by privileges!
grant select, insert, update, delete on public.contact_messages to authenticated;

grant select, insert, update, delete on public.profiles to authenticated; -- NO anon grant at all
grant select, insert, update, delete on public.site_settings to authenticated; -- NO anon grant at all (RLS super_admin only)

grant insert on public.page_views, public.page_visits to anon; -- beacon insert only; SELECT forbidden for anon
grant select, insert on public.page_views, public.page_visits to authenticated; -- RLS restricts select to staff

grant select on public.media_assets, public.legacy_redirects to anon;
grant select, insert, update, delete on public.media_assets, public.legacy_redirects to authenticated;

grant select, insert on public.audit_logs to authenticated; -- append-only (RLS + trigger forbid mutations); NO anon grants

grant execute on function private.plain_text(text) to anon, authenticated, service_role;
grant execute on function private.has_role(public.app_role[]) to anon, authenticated, service_role;
