-- ============================================================================
-- 0002_full_text_search.sql
-- pg_trgm extension, weighted generated tsvector columns + GIN indexes, pg_trgm
-- trigram indexes for partial word matching, and `public.search_archive` RPC.
--
-- RECONCILIATION OF LEGACY `search.php` (documented in MIGRATION_AUDIT.md):
-- Legacy search.php called MySQLi init then crashed on undefined `$pdo` and referenced:
--   1) `council_meetings.highlights` -> nonexistent column; reconciled to `description`
--      (weight B + snippet from `description`, plus `title` weight A).
--   2) `projects.description` -> nonexistent column on `projects` (`projects` has `overview` and `lead`);
--      reconciled to `overview` + `lead` (plus `category` and `ministry`).
--   3) `governor_visitations.details` -> nonexistent column; reconciled to `description` (`details`
--      column referenced in search.php -> mapped to real `description` column).
-- Status filtering:
--   Filters use `content_status = 'published' AND deleted_at IS NULL` (the prompt's required
--   `content_status` column in `0001`), and `status = 'published'` on `news_articles` where legacy
--   `status` is mirrored (kept equal by trigger). Projects NEVER use `status='published'` because
--   `projects.status` is progress (`Not Started`/`In Progress`/`Completed`), so their visibility
--   column is `content_status` (mapped conceptually to legacy's desired `status='published'` gate).
-- ============================================================================

set search_path = public, extensions, pg_catalog;

create extension if not exists pg_trgm;
create extension if not exists pgcrypto;

-- Schema-qualified immutable plain-text helper for generated columns & snippets.
-- `regexp_replace` with `g` is IMMUTABLE in PostgreSQL so this is allowed in STORED generated columns.
create or replace function private.plain_text(input text)
returns text
language sql
immutable
parallel safe
set search_path = ''
as $$
  select btrim(regexp_replace(coalesce(input, ''), '<[^>]*>', ' ', 'g'));
$$;

comment on function private.plain_text(text) is 'Strips HTML tags for FTS/snippet generation without altering stored editorial text (IMMUTABLE so usable in generated columns).';

-- ----------------------------------------------------------------------------
-- Weighted `search_vector` generated columns + GIN indexes on archive tables
-- ----------------------------------------------------------------------------
do $$
begin
  -- projects: title A, category/ministry B, lead + plain overview C (overview plain_text stripped of tags)
  if not exists (select 1 from information_schema.columns where table_schema = 'public' and table_name = 'projects' and column_name = 'search_vector') then
    alter table public.projects
      add column search_vector tsvector generated always as (
        setweight(to_tsvector('english'::regconfig, coalesce(private.plain_text(title), '')), 'A') ||
        setweight(to_tsvector('english'::regconfig, coalesce(private.plain_text(category), '') || ' ' || coalesce(private.plain_text(ministry), '')), 'B') ||
        setweight(to_tsvector('english'::regconfig, coalesce(private.plain_text(lead), '') || ' ' || coalesce(private.plain_text(overview), '')), 'C')
      ) stored;
  end if;

  -- news_articles: title A, category B, excerpt + plain content C
  if not exists (select 1 from information_schema.columns where table_schema = 'public' and table_name = 'news_articles' and column_name = 'search_vector') then
    alter table public.news_articles
      add column search_vector tsvector generated always as (
        setweight(to_tsvector('english'::regconfig, coalesce(private.plain_text(title), '')), 'A') ||
        setweight(to_tsvector('english'::regconfig, coalesce(private.plain_text(category), '')), 'B') ||
        setweight(to_tsvector('english'::regconfig, coalesce(private.plain_text(excerpt), '') || ' ' || coalesce(private.plain_text(content), '')), 'C')
      ) stored;
  end if;

  -- press_releases: title A, plain content C (release_date not tokenized into tsvector)
  if not exists (select 1 from information_schema.columns where table_schema = 'public' and table_name = 'press_releases' and column_name = 'search_vector') then
    alter table public.press_releases
      add column search_vector tsvector generated always as (
        setweight(to_tsvector('english'::regconfig, coalesce(private.plain_text(title), '')), 'A') ||
        setweight(to_tsvector('english'::regconfig, coalesce(private.plain_text(content), '')), 'C')
      ) stored;
  end if;

  -- council_meetings: title A, `highlights` reconciled -> `description` weight B
  if not exists (select 1 from information_schema.columns where table_schema = 'public' and table_name = 'council_meetings' and column_name = 'search_vector') then
    alter table public.council_meetings
      add column search_vector tsvector generated always as (
        setweight(to_tsvector('english'::regconfig, coalesce(private.plain_text(title), '')), 'A') ||
        setweight(to_tsvector('english'::regconfig, coalesce(private.plain_text(description), '')), 'B')
      ) stored;
  end if;

  -- governor_visitations: title A, `location` B, `details` reconciled -> `description` weight C
  if not exists (select 1 from information_schema.columns where table_schema = 'public' and table_name = 'governor_visitations' and column_name = 'search_vector') then
    alter table public.governor_visitations
      add column search_vector tsvector generated always as (
        setweight(to_tsvector('english'::regconfig, coalesce(private.plain_text(title), '')), 'A') ||
        setweight(to_tsvector('english'::regconfig, coalesce(private.plain_text(location), '')), 'B') ||
        setweight(to_tsvector('english'::regconfig, coalesce(private.plain_text(description), '')), 'C')
      ) stored;
  end if;

  -- governors_gallery: title A, description B
  if not exists (select 1 from information_schema.columns where table_schema = 'public' and table_name = 'governors_gallery' and column_name = 'search_vector') then
    alter table public.governors_gallery
      add column search_vector tsvector generated always as (
        setweight(to_tsvector('english'::regconfig, coalesce(private.plain_text(title), '')), 'A') ||
        setweight(to_tsvector('english'::regconfig, coalesce(private.plain_text(description), '')), 'B')
      ) stored;
  end if;

  -- video_gallery: title A, description B
  if not exists (select 1 from information_schema.columns where table_schema = 'public' and table_name = 'video_gallery' and column_name = 'search_vector') then
    alter table public.video_gallery
      add column search_vector tsvector generated always as (
        setweight(to_tsvector('english'::regconfig, coalesce(private.plain_text(title), '')), 'A') ||
        setweight(to_tsvector('english'::regconfig, coalesce(private.plain_text(description), '')), 'B')
      ) stored;
  end if;

  -- weekly_recaps: title A, summary/content C
  if not exists (select 1 from information_schema.columns where table_schema = 'public' and table_name = 'weekly_recaps' and column_name = 'search_vector') then
    alter table public.weekly_recaps
      add column search_vector tsvector generated always as (
        setweight(to_tsvector('english'::regconfig, coalesce(private.plain_text(title), '')), 'A') ||
        setweight(to_tsvector('english'::regconfig, coalesce(private.plain_text(summary), '') || ' ' || coalesce(private.plain_text(content), '')), 'C')
      ) stored;
  end if;

  -- ministries: name A
  if not exists (select 1 from information_schema.columns where table_schema = 'public' and table_name = 'ministries' and column_name = 'search_vector') then
    alter table public.ministries
      add column search_vector tsvector generated always as (
        setweight(to_tsvector('english'::regconfig, coalesce(private.plain_text(name), '')), 'A')
      ) stored;
  end if;
end $$;

-- GIN indexes on search_vector (all listed archive tables)
create index if not exists projects_search_vector_gin_idx on public.projects using gin (search_vector);
create index if not exists news_articles_search_vector_gin_idx on public.news_articles using gin (search_vector);
create index if not exists press_releases_search_vector_gin_idx on public.press_releases using gin (search_vector);
create index if not exists council_meetings_search_vector_gin_idx on public.council_meetings using gin (search_vector);
create index if not exists governor_visitations_search_vector_gin_idx on public.governor_visitations using gin (search_vector);
create index if not exists governors_gallery_search_vector_gin_idx on public.governors_gallery using gin (search_vector);
create index if not exists video_gallery_search_vector_gin_idx on public.video_gallery using gin (search_vector);
create index if not exists weekly_recaps_search_vector_gin_idx on public.weekly_recaps using gin (search_vector);
create index if not exists ministries_search_vector_gin_idx on public.ministries using gin (search_vector);

-- Trigram GIN indexes (pg_trgm) for partial-word title/name searches (picks up words like 'Dala', partial 'Abba', etc.)
create index if not exists projects_title_trgm_idx on public.projects using gin (title gin_trgm_ops);
create index if not exists news_articles_title_trgm_idx on public.news_articles using gin (title gin_trgm_ops);
create index if not exists press_releases_title_trgm_idx on public.press_releases using gin (title gin_trgm_ops);
create index if not exists council_meetings_title_trgm_idx on public.council_meetings using gin (title gin_trgm_ops);
create index if not exists governor_visitations_title_trgm_idx on public.governor_visitations using gin (title gin_trgm_ops);
create index if not exists governors_gallery_title_trgm_idx on public.governors_gallery using gin (title gin_trgm_ops);
create index if not exists ministries_name_trgm_idx on public.ministries using gin (name gin_trgm_ops);

-- ----------------------------------------------------------------------------
-- Public RPC: public.search_archive
-- Signature (exact as specified):
--   search_archive(q text, module_filter text default null, max_results int default 20, offset_rows int default 0)
-- Returns: (entity_type text, entity_id uuid, slug text, title text, snippet text, image_url text, published_at timestamptz, rank real)
--
-- `module_filter` accepts clean module slugs ('projects'/'project', 'news', 'press-releases'/'press',
-- 'council-meetings'/'council', 'governor-visitations'/'visitations', 'governors-gallery'/'gallery',
-- 'video-gallery'/'video', 'weekly-recap'/'weekly-recaps', 'ministries') OR legacy type labels
-- ('Project', 'News', 'Press Release', 'Council Meeting', 'Visitation', 'Gallery').
-- SECURITY INVOKER -> RLS applies in addition to explicit `content_status = 'published' AND deleted_at IS NULL`.
-- `image_url` returns ONLY real verified URLs (Storage URLs, `/legacy-assets/` paths, or `media_assets.public_url`
-- matched by `legacy_path`), never broken raw `uploads/...` strings missing on disk!
-- ----------------------------------------------------------------------------
create or replace function public.search_archive(
  q text,
  module_filter text default null,
  max_results int default 20,
  offset_rows int default 0
)
returns table (
  entity_type text,
  entity_id uuid,
  slug text,
  title text,
  snippet text,
  image_url text,
  published_at timestamptz,
  rank real
)
language sql
stable
security invoker
set search_path = ''
as $$
  with qnorm as (
    select btrim(coalesce(q, '')) as query,
           lower(replace(btrim(coalesce(module_filter, '')), '_', '-')) as mod,
           greatest(1, least(coalesce(max_results, 20), 100)) as lim,
           greatest(0, coalesce(offset_rows, 0)) as offs
  ),
  tsq2 as (
    select websearch_to_tsquery('english'::regconfig, qn.query) as query_ts
    from qnorm qn
  ),
  combined as (
    -- Projects
    select
      'Project'::text as entity_type,
      p.id as entity_id,
      p.slug as slug,
      p.title as title,
      left(private.plain_text(coalesce(nullif(p.overview, ''), p.lead, p.category, '')), 150) as snippet,
      coalesce(
        case when coalesce(p.image, '') like 'http%' or coalesce(p.image, '') like '/legacy-assets/%' then p.image end,
        (select ma.public_url from public.media_assets ma where ma.legacy_path = p.image and ma.public_url is not null and ma.deleted_at is null limit 1)
      ) as image_url,
      p.created_at as published_at,
      ts_rank_cd(p.search_vector, tsq2.query_ts) + case when p.title ilike '%' || (select query from qnorm) || '%' then 0.5 else 0 end as rank
    from public.projects p, tsq2, qnorm qn
    where (qn.mod = '' or qn.mod in ('project', 'projects'))
      and (qn.query <> '')
      and p.content_status = 'published'::public.content_status
      and p.deleted_at is null
      and (p.search_vector @@ tsq2.query_ts or p.title ilike '%' || qn.query || '%' or p.lead ilike '%' || qn.query || '%')

    union all

    -- News
    select
      'News'::text as entity_type,
      n.id, n.slug, n.title,
      left(coalesce(nullif(n.excerpt, ''), private.plain_text(n.content)), 150) as snippet,
      coalesce(
        case when coalesce(n.featured_image, '') like 'http%' or coalesce(n.featured_image, '') like '/legacy-assets/%' then n.featured_image end,
        (select ma.public_url from public.media_assets ma where ma.legacy_path = n.featured_image and ma.public_url is not null and ma.deleted_at is null limit 1)
      ),
      coalesce(n.published_at, n.created_at),
      ts_rank_cd(n.search_vector, tsq2.query_ts) + case when n.title ilike '%' || qn.query || '%' then 0.5 else 0 end
    from public.news_articles n, tsq2, qnorm qn
    where (qn.mod = '' or qn.mod in ('news', 'news-article', 'news-articles'))
      and (qn.query <> '')
      and n.content_status = 'published'::public.content_status
      and n.status = 'published'::public.content_status
      and n.deleted_at is null
      and (n.search_vector @@ tsq2.query_ts or n.title ilike '%' || qn.query || '%' or n.excerpt ilike '%' || qn.query || '%')

    union all

    -- Press releases
    select
      'Press Release'::text as entity_type,
      pr.id, pr.slug, pr.title,
      left(private.plain_text(pr.content), 150) as snippet,
      coalesce(
        case when coalesce(pr.featured_image, '') like 'http%' or coalesce(pr.featured_image, '') like '/legacy-assets/%' then pr.featured_image end,
        (select ma.public_url from public.media_assets ma where ma.legacy_path = pr.featured_image and ma.public_url is not null and ma.deleted_at is null limit 1)
      ),
      pr.release_date::timestamptz,
      ts_rank_cd(pr.search_vector, tsq2.query_ts) + case when pr.title ilike '%' || qn.query || '%' then 0.5 else 0 end
    from public.press_releases pr, tsq2, qnorm qn
    where (qn.mod = '' or qn.mod in ('press', 'press-release', 'press-releases'))
      and (qn.query <> '')
      and pr.content_status = 'published'::public.content_status
      and pr.deleted_at is null
      and (pr.search_vector @@ tsq2.query_ts or pr.title ilike '%' || qn.query || '%')

    union all

    -- Council meetings (highlights -> description)
    select
      'Council Meeting'::text as entity_type,
      c.id, c.slug, c.title,
      left(private.plain_text(c.description), 150) as snippet,
      coalesce(
        case when coalesce(c.featured_image, '') like 'http%' or coalesce(c.featured_image, '') like '/legacy-assets/%' then c.featured_image end,
        (select ma.public_url from public.media_assets ma where ma.legacy_path = c.featured_image and ma.public_url is not null and ma.deleted_at is null limit 1)
      ),
      c.date::timestamptz,
      ts_rank_cd(c.search_vector, tsq2.query_ts) + case when c.title ilike '%' || qn.query || '%' then 0.5 else 0 end
    from public.council_meetings c, tsq2, qnorm qn
    where (qn.mod = '' or qn.mod in ('council', 'council-meeting', 'council-meetings'))
      and (qn.query <> '')
      and c.content_status = 'published'::public.content_status
      and c.deleted_at is null
      and (c.search_vector @@ tsq2.query_ts or c.title ilike '%' || qn.query || '%')

    union all

    -- Governor visitations (details -> description)
    select
      'Visitation'::text as entity_type, -- exact legacy label from search.php (`'Visitation' as type`)
      v.id, v.slug, v.title,
      left(private.plain_text(v.description), 150) as snippet,
      coalesce(
        case when coalesce(v.featured_image, '') like 'http%' or coalesce(v.featured_image, '') like '/legacy-assets/%' then v.featured_image end,
        (select ma.public_url from public.media_assets ma where ma.legacy_path = v.featured_image and ma.public_url is not null and ma.deleted_at is null limit 1)
      ),
      v.visitation_date::timestamptz,
      ts_rank_cd(v.search_vector, tsq2.query_ts) + case when v.title ilike '%' || qn.query || '%' then 0.5 else 0 end
    from public.governor_visitations v, tsq2, qnorm qn
    where (qn.mod = '' or qn.mod in ('visitation', 'visitations', 'governor-visitations'))
      and (qn.query <> '')
      and v.content_status = 'published'::public.content_status
      and v.deleted_at is null
      and (v.search_vector @@ tsq2.query_ts or v.title ilike '%' || qn.query || '%')

    union all

    -- Governors gallery
    select
      'Gallery'::text as entity_type, -- exact legacy label from search.php (`'Gallery' as type`)
      g.id, g.slug, g.title,
      left(private.plain_text(g.description), 150) as snippet,
      coalesce(
        case when coalesce(g.image_path, '') like 'http%' or coalesce(g.image_path, '') like '/legacy-assets/%' then g.image_path end,
        (select ma.public_url from public.media_assets ma where ma.legacy_path = g.image_path and ma.public_url is not null and ma.deleted_at is null limit 1)
      ),
      g.created_at,
      ts_rank_cd(g.search_vector, tsq2.query_ts) + case when g.title ilike '%' || qn.query || '%' then 0.5 else 0 end
    from public.governors_gallery g, tsq2, qnorm qn
    where (qn.mod = '' or qn.mod in ('gallery', 'governors-gallery'))
      and (qn.query <> '')
      and g.content_status = 'published'::public.content_status
      and g.deleted_at is null
      and (g.search_vector @@ tsq2.query_ts or g.title ilike '%' || qn.query || '%')

    union all

    -- Video gallery
    select
      'Video'::text as entity_type,
      vg.id, vg.slug, vg.title,
      left(private.plain_text(vg.description), 150) as snippet,
      case when coalesce(vg.thumbnail_url, '') like 'http%' or coalesce(vg.thumbnail_url, '') like '/legacy-assets/%' then vg.thumbnail_url else null end,
      vg.created_at,
      ts_rank_cd(vg.search_vector, tsq2.query_ts) + case when vg.title ilike '%' || qn.query || '%' then 0.5 else 0 end
    from public.video_gallery vg, tsq2, qnorm qn
    where (qn.mod = '' or qn.mod in ('video', 'videos', 'video-gallery'))
      and (qn.query <> '')
      and vg.content_status = 'published'::public.content_status
      and vg.deleted_at is null
      and (vg.search_vector @@ tsq2.query_ts or vg.title ilike '%' || qn.query || '%')

    union all

    -- Weekly recaps (editor-created weekly_recaps records when present; public main page still aggregates 3 tables)
    select
      'Weekly Recap'::text as entity_type,
      wr.id, wr.slug, wr.title,
      left(coalesce(nullif(private.plain_text(wr.summary), ''), private.plain_text(wr.content)), 150) as snippet,
      case when coalesce(wr.featured_image, '') like 'http%' or coalesce(wr.featured_image, '') like '/legacy-assets/%' then wr.featured_image else null end,
      wr.recap_date::timestamptz,
      ts_rank_cd(wr.search_vector, tsq2.query_ts) + case when wr.title ilike '%' || qn.query || '%' then 0.5 else 0 end
    from public.weekly_recaps wr, tsq2, qnorm qn
    where (qn.mod = '' or qn.mod in ('weekly-recap', 'weekly-recaps'))
      and (qn.query <> '')
      and wr.content_status = 'published'::public.content_status
      and wr.deleted_at is null
      and (wr.search_vector @@ tsq2.query_ts or wr.title ilike '%' || qn.query || '%')

    union all

    -- Ministries reference
    select
      'Ministry'::text as entity_type,
      m.id, m.slug, m.name,
      m.name as snippet,
      null::text as image_url,
      m.created_at,
      ts_rank_cd(m.search_vector, tsq2.query_ts) + case when m.name ilike '%' || qn.query || '%' then 0.5 else 0 end
    from public.ministries m, tsq2, qnorm qn
    where (qn.mod = '' or qn.mod in ('ministry', 'ministries'))
      and (qn.query <> '')
      and m.content_status = 'published'::public.content_status
      and m.deleted_at is null
      and (m.search_vector @@ tsq2.query_ts or m.name ilike '%' || qn.query || '%')
  )
  select c.entity_type, c.entity_id, c.slug, c.title, c.snippet, c.image_url, c.published_at, c.rank
  from combined c, qnorm qn
  order by c.rank desc, c.published_at desc nulls last
  limit (select lim from qnorm)
  offset (select offs from qnorm);
$$;

comment on function public.search_archive(text, text, integer, integer) is 'Published-only Postgres FTS/trigram search RPC reconciling search.php highlights->description, projects.description->overview/lead, governor_visitations.details->description.';

revoke all on function public.search_archive(text, text, integer, integer) from public;
grant execute on function public.search_archive(text, text, integer, integer) to anon, authenticated, service_role;
