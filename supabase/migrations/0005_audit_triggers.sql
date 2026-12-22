-- ============================================================================
-- 0005_audit_triggers.sql
-- - `updated_at` maintenance triggers on every table with `updated_at` column.
--   Trigger only stamps `now()` when caller did NOT explicitly supply/change `updated_at`
--   so migrated legacy timestamps from dump are preserved on import/upsert!
-- - Keeps `news_articles.status` and `news_articles.content_status` mirrored in sync.
-- - Profile role/status change audit trigger -> appends into `audit_logs` (SECURITY DEFINER).
-- - `set_updated_at` on `legacy_redirects`, `media_assets`, `site_settings`, `profiles`, etc.
-- ============================================================================

set search_path = public, extensions, pg_catalog;

create or replace function private.touch_updated_at()
returns trigger
language plpgsql
set search_path = ''
as $$
begin
  if TG_OP = 'INSERT' then
    if NEW.updated_at is null then
      NEW.updated_at := now();
    end if;
    return NEW;
  end if;

  -- UPDATE: if caller didn't explicitly modify updated_at, bump to now(); if caller supplied explicit timestamp (migration), keep it.
  if NEW.updated_at is not distinct from OLD.updated_at then
    NEW.updated_at := now();
  end if;
  return NEW;
end;
$$;

revoke all on function private.touch_updated_at() from public, anon, authenticated;

-- Attach touch_updated_at on every table that has `updated_at` in public schema (via explicit statements for clarity)
drop trigger if exists trg_profiles_touch_updated on public.profiles;
create trigger trg_profiles_touch_updated before insert or update on public.profiles for each row execute function private.touch_updated_at();

drop trigger if exists trg_site_settings_touch_updated on public.site_settings;
create trigger trg_site_settings_touch_updated before insert or update on public.site_settings for each row execute function private.touch_updated_at();

drop trigger if exists trg_ministries_touch_updated on public.ministries;
create trigger trg_ministries_touch_updated before insert or update on public.ministries for each row execute function private.touch_updated_at();

drop trigger if exists trg_projects_touch_updated on public.projects;
create trigger trg_projects_touch_updated before insert or update on public.projects for each row execute function private.touch_updated_at();

drop trigger if exists trg_project_updates_touch_updated on public.project_updates;
create trigger trg_project_updates_touch_updated before insert or update on public.project_updates for each row execute function private.touch_updated_at();

drop trigger if exists trg_news_articles_touch_updated on public.news_articles;
create trigger trg_news_articles_touch_updated before insert or update on public.news_articles for each row execute function private.touch_updated_at();

drop trigger if exists trg_press_releases_touch_updated on public.press_releases;
create trigger trg_press_releases_touch_updated before insert or update on public.press_releases for each row execute function private.touch_updated_at();

drop trigger if exists trg_council_meetings_touch_updated on public.council_meetings;
create trigger trg_council_meetings_touch_updated before insert or update on public.council_meetings for each row execute function private.touch_updated_at();

drop trigger if exists trg_governor_visitations_touch_updated on public.governor_visitations;
create trigger trg_governor_visitations_touch_updated before insert or update on public.governor_visitations for each row execute function private.touch_updated_at();

drop trigger if exists trg_governors_gallery_touch_updated on public.governors_gallery;
create trigger trg_governors_gallery_touch_updated before insert or update on public.governors_gallery for each row execute function private.touch_updated_at();

drop trigger if exists trg_video_gallery_touch_updated on public.video_gallery;
create trigger trg_video_gallery_touch_updated before insert or update on public.video_gallery for each row execute function private.touch_updated_at();

drop trigger if exists trg_comments_touch_updated on public.comments;
create trigger trg_comments_touch_updated before insert or update on public.comments for each row execute function private.touch_updated_at();

drop trigger if exists trg_contact_messages_touch_updated on public.contact_messages;
create trigger trg_contact_messages_touch_updated before insert or update on public.contact_messages for each row execute function private.touch_updated_at();

drop trigger if exists trg_governor_routine_events_touch_updated on public.governor_routine_events;
create trigger trg_governor_routine_events_touch_updated before insert or update on public.governor_routine_events for each row execute function private.touch_updated_at();

drop trigger if exists trg_weekly_recaps_touch_updated on public.weekly_recaps;
create trigger trg_weekly_recaps_touch_updated before insert or update on public.weekly_recaps for each row execute function private.touch_updated_at();

drop trigger if exists trg_kano_info_sections_touch_updated on public.kano_info_sections;
create trigger trg_kano_info_sections_touch_updated before insert or update on public.kano_info_sections for each row execute function private.touch_updated_at();

drop trigger if exists trg_governor_profile_touch_updated on public.governor_profile;
create trigger trg_governor_profile_touch_updated before insert or update on public.governor_profile for each row execute function private.touch_updated_at();

drop trigger if exists trg_media_assets_touch_updated on public.media_assets;
create trigger trg_media_assets_touch_updated before insert or update on public.media_assets for each row execute function private.touch_updated_at();

drop trigger if exists trg_legacy_redirects_touch_updated on public.legacy_redirects;
create trigger trg_legacy_redirects_touch_updated before insert or update on public.legacy_redirects for each row execute function private.touch_updated_at();

-- Sync `news_articles.status` and `content_status` so public `status='published'` gate and `content_status` never diverge.
create or replace function private.sync_news_articles_status()
returns trigger
language plpgsql
set search_path = ''
as $$
begin
  if TG_OP = 'INSERT' then
    -- Both supplied on migration (identical); on new CMS rows `content_status` is canonical.
    NEW.status := NEW.content_status;
    return NEW;
  end if;

  if NEW.content_status is distinct from OLD.content_status then
    NEW.status := NEW.content_status;
  elsif NEW.status is distinct from OLD.status then
    NEW.content_status := NEW.status;
  end if;
  return NEW;
end;
$$;

revoke all on function private.sync_news_articles_status() from public, anon, authenticated;

drop trigger if exists trg_news_articles_sync_status on public.news_articles;
create trigger trg_news_articles_sync_status before insert or update on public.news_articles for each row execute function private.sync_news_articles_status();

-- Audit trigger for role / active-status changes on `profiles` (records who granted role via `(select auth.uid())`).
create or replace function private.audit_profile_role_change()
returns trigger
language plpgsql
security definer
set search_path = ''
as $$
begin
  if new.app_role is distinct from old.app_role or new.is_active is distinct from old.is_active then
    insert into public.audit_logs (actor_user_id, action, entity_type, entity_id, summary, metadata)
    values (
      (select auth.uid()),
      case when new.app_role is distinct from old.app_role then 'profile.role_changed' else 'profile.status_changed' end,
      'profiles',
      new.id::text,
      'Profile role or active status updated',
      jsonb_build_object(
        'previous_role', old.app_role::text,
        'new_role', new.app_role::text,
        'previous_is_active', old.is_active,
        'new_is_active', new.is_active
      )
    );
  end if;
  return new;
end;
$$;

revoke all on function private.audit_profile_role_change() from public, anon, authenticated;

drop trigger if exists trg_profiles_audit_role on public.profiles;
create trigger trg_profiles_audit_role after update on public.profiles for each row execute function private.audit_profile_role_change();
