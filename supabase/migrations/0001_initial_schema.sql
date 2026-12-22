-- ============================================================================
-- 0001_initial_schema.sql
-- Kano Archive (AKY Archive) -> PostgreSQL / Supabase initial schema
--
-- Preserves exact legacy column names/values alongside clean Supabase columns:
-- - uuid id PK default gen_random_uuid()
-- - unique legacy_id integer (original MySQL auto-increment id preserved for ?id=N redirects)
-- - unique non-null slug text on content/entity tables
-- - content_status enum ('draft','published','archived') default 'published'
-- - deleted_at soft delete + created_by/updated_by/created_at/updated_at audit columns
--
-- IMPORTANT RECONCILIATION (documented in MIGRATION_AUDIT.md):
-- - `projects.status` in legacy is PROGRESS text ('Not Started', 'In Progress', 'Completed',
--   'Ongoing', 'On Hold'), NEVER publication state. We keep `status` for progress and use
--   `content_status` for editorial publication ('published' on all imported projects so all
--   230 real projects render publicly like legacy project-tracker.php `WHERE 1=1`).
-- - `news_articles` keeps legacy `status` (`content_status` enum values) mirrored with
--   `content_status` via trigger in 0005.
-- - Legacy `news_articles.author_id` (int = 7) and `projects.user_id` (int = 7) are integer
--   columns preserved verbatim WITHOUT FK to UUID `profiles` (they point at omitted `users`).
--   New Supabase authors link via nullable `author_profile_id uuid -> profiles(id)`.
-- - Legacy `gallery` and `milestones` JSON strings are stored as `text` so exact JSON string
--   formatting from dump is preserved byte-for-byte (never re-serialized by jsonb).
-- - `password_resets` is intentionally NOT a custom table: handled by Supabase Auth.
-- - 5 omitted tables -> `profiles` (with Supabase `auth.users`), `comments`, `contact_messages`,
--   `site_settings` (for legacy `settings`), and Supabase Auth for `password_resets`.
-- - PHP-discovered tables not in README's 5 omissions: `governor_routine` -> `governor_routine_events`,
--   plus `governor_profile` and `weekly_recaps` (recap_date from sitemap.php).
-- ============================================================================

set search_path = public, extensions, pg_catalog;

create extension if not exists pgcrypto;

create schema if not exists private;

do $$
begin
  if not exists (select 1 from pg_type t join pg_namespace n on n.oid = t.typnamespace where t.typname = 'app_role' and n.nspname = 'public') then
    create type public.app_role as enum ('super_admin', 'admin', 'editor', 'moderator', 'viewer');
  end if;
  if not exists (select 1 from pg_type t join pg_namespace n on n.oid = t.typnamespace where t.typname = 'content_status' and n.nspname = 'public') then
    create type public.content_status as enum ('draft', 'published', 'archived');
  end if;
  if not exists (select 1 from pg_type t join pg_namespace n on n.oid = t.typnamespace where t.typname = 'comment_status' and n.nspname = 'public') then
    create type public.comment_status as enum ('pending', 'approved', 'rejected', 'spam');
  end if;
  if not exists (select 1 from pg_type t join pg_namespace n on n.oid = t.typnamespace where t.typname = 'contact_message_status' and n.nspname = 'public') then
    create type public.contact_message_status as enum ('new', 'read', 'replied', 'archived');
  end if;
end $$;

-- ----------------------------------------------------------------------------
-- 1. Profiles — replaces omitted MySQL `users` table, references Supabase auth.users
-- Never stores passwords or reset tokens (those live in Supabase Auth auth.users).
-- app_role default is 'viewer' (`moderator`/`editor`/`admin`/`super_admin` assigned by super_admin).
-- Starts EMPTY (0 rows seeded by migration).
-- ----------------------------------------------------------------------------
create table if not exists public.profiles (
  id uuid primary key references auth.users(id) on delete cascade,
  legacy_id integer unique,
  full_name text,
  username text unique,
  email text,
  bio text,
  profile_image text,
  app_role public.app_role not null default 'viewer'::public.app_role,
  is_active boolean not null default true,
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now()
);
comment on table public.profiles is 'Supabase Auth profile (replaces omitted legacy users table). app_role values: super_admin, admin, editor, moderator, viewer; default viewer. Legacy author maps to viewer; legacy status maps to is_active.';
comment on column public.profiles.app_role is 'Allowed roles: super_admin, admin, editor, moderator, viewer. Escalation blocked by RLS + trigger in 0003.';

-- Site settings replacing omitted legacy `settings` (`setting_name` -> `key`, `setting_value` -> `value` jsonb).
create table if not exists public.site_settings (
  key text primary key,
  value jsonb not null default 'null'::jsonb,
  updated_by uuid references public.profiles(id) on delete set null,
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now()
);
comment on table public.site_settings is 'Key/value jsonb site settings (replaces omitted legacy settings table with setting_name/setting_value). super_admin managed.';

-- ----------------------------------------------------------------------------
-- 2. Ministries (10 rows in dump)
-- ----------------------------------------------------------------------------
create table if not exists public.ministries (
  id uuid primary key default gen_random_uuid(),
  legacy_id integer unique,
  name text not null,
  slug text not null unique,
  content_status public.content_status not null default 'published'::public.content_status,
  deleted_at timestamptz,
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now(),
  created_by uuid references public.profiles(id) on delete set null,
  updated_by uuid references public.profiles(id) on delete set null
);
create index if not exists ministries_name_idx on public.ministries (name);

-- ----------------------------------------------------------------------------
-- 3. Projects (230 rows in dump)
-- Exact legacy columns preserved: title, lead, overview, ministry, category, status (progress!),
-- status_class, progress, start_date, completion_date, image, gallery (text JSON), video, user_id (int),
-- map_embed, milestones (text JSON), views, created_at, updated_at.
-- ----------------------------------------------------------------------------
create table if not exists public.projects (
  id uuid primary key default gen_random_uuid(),
  legacy_id integer unique,
  slug text not null unique,
  title text not null,
  lead text,
  overview text,
  ministry text,
  category text,
  status text not null default 'Not Started', -- legacy progress status (Not Started / In Progress / Ongoing / On Hold / Completed)
  status_class text default 'bg-secondary',
  progress integer default 0 check (progress >= 0 and progress <= 100),
  start_date date,
  completion_date date,
  image text,
  gallery text, -- legacy longtext JSON array string preserved verbatim
  video text, -- legacy string ('0' in dump or YouTube URL) preserved verbatim
  user_id integer, -- legacy integer user id preserved verbatim (no FK to uuid profiles)
  map_embed text, -- raw legacy field preserved in DB; rendered via safe Google Maps src extraction only, never raw HTML
  milestones text, -- legacy JSON array string preserved verbatim ('[]' on all 230 dump rows)
  views integer default 0,
  content_status public.content_status not null default 'published'::public.content_status,
  deleted_at timestamptz,
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now(),
  created_by uuid references public.profiles(id) on delete set null,
  updated_by uuid references public.profiles(id) on delete set null
);
comment on column public.projects.status is 'Project progress text (Not Started / In Progress / Ongoing / On Hold / Completed), NOT publication status. Use content_status for editorial state.';
create index if not exists projects_views_idx on public.projects (views); -- legacy idx_views
create index if not exists projects_start_date_idx on public.projects (start_date desc nulls last);
create index if not exists projects_category_idx on public.projects (category);
create index if not exists projects_status_progress_idx on public.projects (status);
create index if not exists projects_ministry_idx on public.projects (ministry);
create index if not exists projects_content_status_deleted_idx on public.projects (content_status, deleted_at);

-- Project updates / milestones child table (CRUD-managed; dump had milestones='[]' on all 230 rows -> starts EMPTY).
create table if not exists public.project_updates (
  id uuid primary key default gen_random_uuid(),
  legacy_id integer unique,
  slug text not null unique,
  project_id uuid not null references public.projects(id) on delete cascade,
  title text not null,
  description text,
  update_date date not null, -- legacy milestone `date` value mapped here (also merged with projects.milestones JSON on public view)
  content_status public.content_status not null default 'published'::public.content_status,
  deleted_at timestamptz,
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now(),
  created_by uuid references public.profiles(id) on delete set null,
  updated_by uuid references public.profiles(id) on delete set null
);
create index if not exists project_updates_project_date_idx on public.project_updates (project_id, update_date desc);

-- ----------------------------------------------------------------------------
-- 4. News articles (2 published rows in dump)
-- ----------------------------------------------------------------------------
create table if not exists public.news_articles (
  id uuid primary key default gen_random_uuid(),
  legacy_id integer unique,
  slug text not null unique,
  title text not null,
  excerpt text,
  content text,
  featured_image text,
  category varchar(100),
  ministry text, -- additive nullable column so optional ministry dropdown on legacy add-news form persists (dump rows stay NULL)
  author_id integer, -- legacy integer user id (=7 in dump) preserved verbatim
  author_profile_id uuid references public.profiles(id) on delete set null, -- Supabase Auth author link for new content
  status public.content_status not null default 'published'::public.content_status, -- legacy `status` column preserved, mirrored with content_status by trigger
  content_status public.content_status not null default 'published'::public.content_status,
  published_at timestamptz,
  views integer default 0,
  likes integer not null default 0, -- legacy likes column (like_article.php incremented it)
  deleted_at timestamptz,
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now(),
  created_by uuid references public.profiles(id) on delete set null,
  updated_by uuid references public.profiles(id) on delete set null
);
create index if not exists news_articles_views_idx on public.news_articles (views); -- legacy idx_views
create index if not exists news_articles_author_id_idx on public.news_articles (author_id); -- legacy key news_articles_ibfk_1 (FK to users omitted in dump, Supabase link is author_profile_id)
create index if not exists news_articles_author_profile_idx on public.news_articles (author_profile_id);
create index if not exists news_articles_published_at_idx on public.news_articles (published_at desc);
create index if not exists news_articles_category_idx on public.news_articles (category);
create index if not exists news_articles_content_status_deleted_idx on public.news_articles (content_status, deleted_at);

-- ----------------------------------------------------------------------------
-- 5. Press releases (47 rows in dump; legacy table had NO status column -> content_status added default published)
-- ----------------------------------------------------------------------------
create table if not exists public.press_releases (
  id uuid primary key default gen_random_uuid(),
  legacy_id integer unique,
  slug text not null unique,
  title text not null,
  content text, -- TinyMCE HTML sanitized on write/migration; words 100% verbatim
  release_date date not null,
  featured_image text,
  pdf_path text,
  pdf_storage_path text,
  pdf_filename text,
  pdf_mime_type text,
  sha256_checksum text,
  download_count integer not null default 0,
  gallery text, -- legacy longtext JSON array string ('[]' on all 47 dump rows)
  views integer not null default 0,
  ministry text, -- additive nullable column for optional ministry select in legacy add-press-release.php
  content_status public.content_status not null default 'published'::public.content_status,
  deleted_at timestamptz,
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now(),
  created_by uuid references public.profiles(id) on delete set null,
  updated_by uuid references public.profiles(id) on delete set null
);
create index if not exists press_releases_release_date_idx on public.press_releases (release_date desc);
create index if not exists press_releases_views_idx on public.press_releases (views);
create index if not exists press_releases_content_status_deleted_idx on public.press_releases (content_status, deleted_at);

-- ----------------------------------------------------------------------------
-- 6. Council meetings (19 rows in dump; pdf metadata + sha256_checksum + download_count)
-- ----------------------------------------------------------------------------
create table if not exists public.council_meetings (
  id uuid primary key default gen_random_uuid(),
  legacy_id integer unique,
  slug text not null unique,
  title text not null,
  description text,
  date date not null,
  featured_image text,
  pdf_path text, -- legacy path preserved verbatim; Storage PDF URL or storage path stored here on CMS upload
  pdf_storage_path text, -- object path inside `archive-documents` bucket
  pdf_filename text, -- original_filename of uploaded PDF
  pdf_mime_type text,
  pdf_byte_size bigint,
  sha256_checksum text, -- SHA-256 hex of actual uploaded PDF binary (NULL until real binary uploaded — never fabricated)
  download_count integer not null default 0, -- atomically incremented by increment_document_download() RPC via /api/documents/[id]
  video text,
  gallery text, -- legacy longtext JSON string preserved verbatim
  views integer default 0,
  content_status public.content_status not null default 'published'::public.content_status,
  deleted_at timestamptz,
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now(),
  created_by uuid references public.profiles(id) on delete set null,
  updated_by uuid references public.profiles(id) on delete set null
);
comment on column public.council_meetings.sha256_checksum is 'SHA-256 checksum of stored PDF bytes; returned as X-SHA256-Checksum header on downloads when available.';
create index if not exists council_meetings_views_idx on public.council_meetings (views); -- legacy idx_views
create index if not exists council_meetings_date_idx on public.council_meetings (date desc);
create index if not exists council_meetings_content_status_deleted_idx on public.council_meetings (content_status, deleted_at);

-- ----------------------------------------------------------------------------
-- 7. Governor visitations (0 rows in dump; columns exact from dump)
-- ----------------------------------------------------------------------------
create table if not exists public.governor_visitations (
  id uuid primary key default gen_random_uuid(),
  legacy_id integer unique,
  slug text not null unique,
  title text not null,
  description text, -- rich HTML from TinyMCE in legacy, sanitized server-side
  visitation_date date not null,
  location text,
  featured_image text,
  video_url text, -- exact legacy column name (`video_url` here vs `video` on projects/council_meetings!)
  gallery text, -- legacy longtext JSON string
  views integer not null default 0,
  content_status public.content_status not null default 'published'::public.content_status,
  deleted_at timestamptz,
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now(),
  created_by uuid references public.profiles(id) on delete set null,
  updated_by uuid references public.profiles(id) on delete set null
);
create index if not exists governor_visitations_date_idx on public.governor_visitations (visitation_date desc); -- legacy index visitation_date
create index if not exists governor_visitations_views_idx on public.governor_visitations (views);
create index if not exists governor_visitations_content_status_deleted_idx on public.governor_visitations (content_status, deleted_at);

-- ----------------------------------------------------------------------------
-- 8. Governors gallery (130 rows in dump, all `title='Untitled'`, `description=''` — kept verbatim)
-- ----------------------------------------------------------------------------
create table if not exists public.governors_gallery (
  id uuid primary key default gen_random_uuid(),
  legacy_id integer unique,
  slug text not null unique,
  title text not null,
  description text,
  image_path text not null, -- legacy column name (NOT `image`!)
  content_status public.content_status not null default 'published'::public.content_status,
  deleted_at timestamptz,
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now(),
  created_by uuid references public.profiles(id) on delete set null,
  updated_by uuid references public.profiles(id) on delete set null
);
create index if not exists governors_gallery_created_at_idx on public.governors_gallery (created_at desc);
create index if not exists governors_gallery_content_status_deleted_idx on public.governors_gallery (content_status, deleted_at);

-- ----------------------------------------------------------------------------
-- 9. Video gallery (0 rows in dump; keeps BOTH `video_path` and `video_url` from dump)
-- ----------------------------------------------------------------------------
create table if not exists public.video_gallery (
  id uuid primary key default gen_random_uuid(),
  legacy_id integer unique,
  slug text not null unique,
  title text not null,
  description text,
  video_path text,
  video_url text,
  thumbnail_url text,
  content_status public.content_status not null default 'published'::public.content_status,
  deleted_at timestamptz,
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now(),
  created_by uuid references public.profiles(id) on delete set null,
  updated_by uuid references public.profiles(id) on delete set null
);
create index if not exists video_gallery_created_at_idx on public.video_gallery (created_at desc);
create index if not exists video_gallery_content_status_deleted_idx on public.video_gallery (content_status, deleted_at);

-- ----------------------------------------------------------------------------
-- 10. Analytics: page_views (0 rows in dump, unused by PHP SQL) & page_visits (8,782 rows)
-- NO raw IP addresses stored — nullable `ip_hash` (HMAC-SHA256 hex) only.
-- ----------------------------------------------------------------------------
create table if not exists public.page_views (
  id uuid primary key default gen_random_uuid(),
  legacy_id integer unique,
  page_url text not null,
  referrer_url text,
  view_timestamp timestamptz not null default now(),
  ip_hash text
);
create index if not exists page_views_timestamp_idx on public.page_views (view_timestamp desc);
create index if not exists page_views_url_idx on public.page_views (page_url);

create table if not exists public.page_visits (
  id uuid primary key default gen_random_uuid(),
  legacy_id integer unique,
  page_slug text not null, -- legacy column (`page_slug`, preserving exact case like 'Homepage' vs 'homepage')
  visit_timestamp timestamptz not null default now(),
  referrer varchar(512) not null default '', -- dump default `''` on all 8,782 rows; default '' allows `insert (page_slug)` like legacy
  ip_hash text
);
comment on table public.page_visits is 'Page visit analytics (8,782 rows in dump). Used by admin dashboard (PHPDoc mentioned page_views but SQL queried page_visits). No raw IP stored.';
create index if not exists page_visits_timestamp_idx on public.page_visits (visit_timestamp desc);
create index if not exists page_visits_slug_idx on public.page_visits (page_slug);

-- ----------------------------------------------------------------------------
-- 11. Omitted `comments` table — plain text `comment`, moderation status `pending|approved|rejected|spam`
-- Public sees ONLY `approved`; public INSERT forced to `status = 'pending'` by RLS in 0003.
-- Rendered strictly as plain JSX text in public and admin (zero dangerouslySetInnerHTML).
-- Starts EMPTY (0 rows). `comment` is the exact legacy column name used in news-details.php.
-- ----------------------------------------------------------------------------
create table if not exists public.comments (
  id uuid primary key default gen_random_uuid(),
  article_id uuid not null references public.news_articles(id) on delete cascade, -- uuid FK to Postgres news_articles(id); legacy article_id int was MySQL
  name text not null check (char_length(name) <= 200),
  email text not null check (char_length(email) <= 320),
  comment text not null check (char_length(comment) <= 5000), -- plain text citizen comment
  status public.comment_status not null default 'pending'::public.comment_status,
  ip_hash text,
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now()
);
comment on column public.comments.comment is 'Plain-text comment body (legacy column name `comment` preserved). Never rendered via dangerouslySetInnerHTML.';
create index if not exists comments_article_status_idx on public.comments (article_id, status, created_at desc);
create index if not exists comments_status_created_idx on public.comments (status, created_at desc);

-- ----------------------------------------------------------------------------
-- 12. Omitted `contact_messages` table — plain text, status `new|read|replied|archived`,
-- `admin_notes` + `ip_hash` (no raw IP). Starts EMPTY.
-- Legacy status `unread` maps to `new` (legacy PHP used both `unread` and `read`/`archived`).
-- ----------------------------------------------------------------------------
create table if not exists public.contact_messages (
  id uuid primary key default gen_random_uuid(),
  name text not null check (char_length(name) <= 200),
  email text not null check (char_length(email) <= 320),
  subject text not null check (char_length(subject) <= 255),
  message text not null check (char_length(message) <= 10000), -- plain text message
  status public.contact_message_status not null default 'new'::public.contact_message_status,
  admin_notes text, -- internal admin notes (plain text)
  ip_hash text, -- hashed IP for abuse investigation only; never raw IP
  replied_at timestamptz,
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now()
);
comment on table public.contact_messages is 'Citizen contact messages (plain text only, never dangerouslySetInnerHTML). status: new, read, replied, archived. Starts empty.';
create index if not exists contact_messages_status_created_idx on public.contact_messages (status, created_at desc);

-- ----------------------------------------------------------------------------
-- 13. PHP-discovered modules & prompt modules
-- governor_routine_events -> maps legacy table `governor_routine` (queried by governor-daily-routine.php
-- and governor_routine_actions.php: routine_date, title, description, start_time, end_time, location,
-- created_at, updated_at). Starts EMPTY (0 fake schedule entries!).
-- ----------------------------------------------------------------------------
create table if not exists public.governor_routine_events (
  id uuid primary key default gen_random_uuid(),
  legacy_id integer unique,
  slug text not null unique,
  routine_date date not null,
  title text not null,
  description text, -- plain text on legacy timeline (nl2br(htmlspecialchars(...)))
  start_time time,
  end_time time,
  location text,
  content_status public.content_status not null default 'published'::public.content_status,
  deleted_at timestamptz,
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now(),
  created_by uuid references public.profiles(id) on delete set null,
  updated_by uuid references public.profiles(id) on delete set null
);
comment on table public.governor_routine_events is 'Governor routine schedule events (corresponds to legacy PHP table governor_routine). Rendered via FullCalendar + legacy timeline.';
create index if not exists governor_routine_events_date_idx on public.governor_routine_events (routine_date, start_time);

-- `weekly_recaps` table referenced by `sitemap.php` (`recap_date` column!) and prompt.
-- Starts EMPTY — public /weekly-recap aggregates council_meetings, governor_visitations, press_releases live as legacy did.
create table if not exists public.weekly_recaps (
  id uuid primary key default gen_random_uuid(),
  legacy_id integer unique,
  slug text not null unique,
  title text not null,
  recap_date date not null, -- exact column name referenced in legacy sitemap.php (`addDynamicUrls(..., 'weekly_recaps', ..., 'recap_date')`)
  summary text,
  content text,
  featured_image text,
  content_status public.content_status not null default 'published'::public.content_status,
  deleted_at timestamptz,
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now(),
  created_by uuid references public.profiles(id) on delete set null,
  updated_by uuid references public.profiles(id) on delete set null
);
create index if not exists weekly_recaps_recap_date_idx on public.weekly_recaps (recap_date desc);

-- Kano info pages (`about-kano`, `historical-background`, `local-government-areas`, `economy-and-investment`, `culture-and-tourism`)
-- Seeded with 5 verbatim rows from hardcoded PHP content (structured JSONB `content` + title verbatim).
create table if not exists public.kano_info_sections (
  id uuid primary key default gen_random_uuid(),
  legacy_id integer unique,
  slug text not null unique,
  page_key text not null, -- 'about-kano' | 'historical-background' | 'local-government-areas' | 'economy-and-investment' | 'culture-and-tourism'
  title text not null,
  content jsonb not null default '{}'::jsonb, -- verbatim structured section strings/arrays/images from legacy PHP
  content_status public.content_status not null default 'published'::public.content_status,
  deleted_at timestamptz,
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now(),
  created_by uuid references public.profiles(id) on delete set null,
  updated_by uuid references public.profiles(id) on delete set null
);
create index if not exists kano_info_sections_page_key_idx on public.kano_info_sections (page_key);

-- Governor profile (table queried by `edit-governor-profile.php` with hardcoded id=1).
-- Seeded with 1 verbatim row from static `$profile` PHP array in `meet-the-governor.php` (`legacy_id` NULL).
create table if not exists public.governor_profile (
  id uuid primary key default gen_random_uuid(),
  legacy_id integer unique,
  slug text not null unique,
  name text not null,
  title text not null,
  profile_image text,
  biography text, -- exact 4 <p> paragraphs from $profile['biography'] in PHP (words verbatim)
  priorities text, -- exact priorities list text/markup from $profile['priorities'] in PHP (words verbatim)
  content_status public.content_status not null default 'published'::public.content_status,
  deleted_at timestamptz,
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now(),
  created_by uuid references public.profiles(id) on delete set null,
  updated_by uuid references public.profiles(id) on delete set null
);

-- ----------------------------------------------------------------------------
-- Media assets registry — records binary files uploaded byte-for-byte to Supabase Storage
-- (skips files whose sha256_checksum already exists in media_assets). Starts EMPTY at seed
-- because uploads/ is absent from git and only real uploaded bytes create rows (never fake URLs).
-- `storage_bucket` supports 'archive-media' and 'archive-documents' for Storage objects (plus
-- 'public-static' only if restored non-image video binaries are placed in a non-executable static path).
-- ----------------------------------------------------------------------------
create table if not exists public.media_assets (
  id uuid primary key default gen_random_uuid(),
  legacy_path text, -- original legacy path e.g. `uploads/projects/68b60c36bb727-IMG_0419.jpeg` (for public resolver lookup)
  original_filename text not null, -- exact original filename (`original_filename` column saved per prompt)
  storage_bucket text, -- 'archive-media' or 'archive-documents' for Supabase Storage uploads ('public-static' for byte-exact restored video files)
  storage_path text, -- object path inside Storage bucket (never contains executable extensions)
  public_url text, -- public Storage URL (non-null only for genuinely uploaded objects)
  mime_type text,
  byte_size bigint,
  sha256_checksum text, -- real SHA-256 of stored bytes
  width integer,
  height integer,
  is_public boolean not null default true,
  deleted_at timestamptz,
  uploaded_by uuid references public.profiles(id) on delete set null,
  created_by uuid references public.profiles(id) on delete set null,
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now()
);
comment on column public.media_assets.original_filename is 'Original filename saved verbatim (`original_filename`), while Storage keys use safe UUID filenames.';
comment on column public.media_assets.legacy_path is 'Legacy `uploads/...` path string preserved so content columns can be mapped/resolved to uploaded `public_url`.';
create index if not exists media_assets_checksum_idx on public.media_assets (sha256_checksum);
create index if not exists media_assets_legacy_path_idx on public.media_assets (legacy_path);
create index if not exists media_assets_public_select_idx on public.media_assets (public_url) where public_url is not null;

-- Legacy URL redirects table (for `/api/legacy-redirect` and admin/reference lookup alongside fast proxy.ts map).
create table if not exists public.legacy_redirects (
  id uuid primary key default gen_random_uuid(),
  legacy_path text not null unique, -- request path starting `/` (no protocol/host)
  destination text not null check (destination like '/%' and destination not like '//%'), -- internal clean paths only (no open redirect)
  status_code integer not null default 301 check (status_code in (301, 302, 307, 308)),
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now()
);

-- ----------------------------------------------------------------------------
-- Audit logs — append-only (`0003` gives no UPDATE/DELETE RLS policies and `0005` blocks mutations by trigger).
-- ----------------------------------------------------------------------------
create table if not exists public.audit_logs (
  id uuid primary key default gen_random_uuid(),
  actor_user_id uuid references auth.users(id) on delete set null, -- references Supabase Auth user (NULL for system/migration rows)
  action text not null, -- e.g. 'project.create', 'comment.approve'
  entity_type text, -- e.g. 'projects', 'comments'
  entity_id text, -- string form so UUID and composite identifiers both fit
  summary text, -- safe human summary (never secrets/passwords)
  metadata jsonb not null default '{}'::jsonb,
  created_at timestamptz not null default now()
);
comment on table public.audit_logs is 'Append-only audit trail. Immutable: RLS forbids UPDATE/DELETE and DB trigger raises exception on mutation.';
create index if not exists audit_logs_created_idx on public.audit_logs (created_at desc);
create index if not exists audit_logs_entity_idx on public.audit_logs (entity_type, entity_id);
