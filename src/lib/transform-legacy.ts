import { buildDeterministicSlugs, slugify } from '@/lib/slug';
import { normalizeLegacyDate, normalizeLegacyTimestamp } from '../../scripts/lib/mysql-dump-parser';
import { sanitizeEditorialHtml, findStrippedTagCounts } from '@/lib/sanitize-core';

type LegacyRow = Record<string, unknown>;

export interface SlugMaps {
  ministries: Map<number | null, string>;
  projects: Map<number | null, string>;
  news: Map<number | null, string>;
  press: Map<number | null, string>;
  council: Map<number | null, string>;
  visitations: Map<number | null, string>;
  gallery: Map<number | null, string>;
  video: Map<number | null, string>;
}

function str(v: unknown): string {
  return v === null || v === undefined ? '' : String(v);
}
function strOrNull(v: unknown): string | null {
  return v === null || v === undefined ? null : String(v);
}
function num(v: unknown, fallback = 0): number {
  if (v === null || v === undefined || v === '') return fallback;
  const n = Number(v);
  return Number.isFinite(n) ? n : fallback;
}

export function computeLegacySlugMaps(rows: Record<string, LegacyRow[]>): SlugMaps {
  const mapOf = (table: string, field = 'title') =>
    buildDeterministicSlugs(
      (rows[table] ?? []).map((r) => ({ title: str(r[field] ?? r.name ?? 'record'), legacy_id: r.id === null || r.id === undefined ? null : Number(r.id) }))
    );
  return {
    ministries: buildDeterministicSlugs((rows.ministries ?? []).map((r) => ({ title: str(r.name), legacy_id: r.id == null ? null : Number(r.id) }))),
    projects: mapOf('projects'),
    news: mapOf('news_articles'),
    press: mapOf('press_releases'),
    council: mapOf('council_meetings'),
    visitations: mapOf('governor_visitations'),
    gallery: mapOf('governors_gallery'),
    video: mapOf('video_gallery'),
  };
}

export function ministrySlug(name: string, used?: Set<string>): string {
  const base = slugify(name || 'ministry');
  if (!used) return base;
  let c = base, i = 2;
  while (used.has(c)) { c = `${base}-${i++}`; }
  used.add(c);
  return c;
}

export function buildTransformedDumpRows(
  rawRows: Record<string, LegacyRow[]>,
  slugMaps: SlugMaps
): {
  rowsByTable: Record<string, LegacyRow[]>;
  strippedTags: { byTag: Record<string, number>; totalCount: number; records: { table: string; legacyId: number | null; tags: Record<string, number> }[] };
} {
  const rowsByTable: Record<string, LegacyRow[]> = {};
  const tagAgg: Record<string, number> = {};
  const records: { table: string; legacyId: number | null; tags: Record<string, number> }[] = [];
  let totalCount = 0;

  const sanitizeTracked = (html: unknown, table: string, legacyId: number | null): string => {
    if (typeof html !== 'string' || !html) return typeof html === 'string' ? html : '';
    const removed = findStrippedTagCounts(html);
    let n = 0;
    for (const [t, c] of Object.entries(removed)) { tagAgg[t] = (tagAgg[t] ?? 0) + c; n += c; }
    if (n > 0) {
      totalCount += n;
      records.push({ table, legacyId, tags: removed });
    }
    return sanitizeEditorialHtml(html);
  };

  // ministries
  rowsByTable.ministries = (rawRows.ministries ?? []).map((r) => {
    const lid = r.id == null ? null : Number(r.id);
    return {
      legacy_id: lid,
      slug: slugMaps.ministries.get(lid) ?? slugify(str(r.name)),
      name: str(r.name),
      content_status: 'published',
      deleted_at: null,
      created_at: normalizeLegacyTimestamp(r.created_at),
    };
  }).filter(r => r.created_at !== null ? true : true);

  // projects — keep exact legacy status (progress), status_class, lead/overview text & gallery/milestones JSON strings.
  rowsByTable.projects = (rawRows.projects ?? []).map((r) => {
    const lid = r.id == null ? null : Number(r.id);
    return {
      legacy_id: lid,
      slug: slugMaps.projects.get(lid) ?? `project-${lid ?? 'new'}`,
      title: str(r.title),
      lead: strOrNull(r.lead), // '' preserved as ''!
      overview: typeof r.overview === 'string' ? sanitizeTracked(r.overview, 'projects.overview', lid) : null, // rich editorial sanitized on write/migrate; words preserved!
      ministry: strOrNull(r.ministry),
      category: strOrNull(r.category),
      status: str(r.status) || 'Not Started', // progress status verbatim!
      status_class: strOrNull(r.status_class), // '0' preserved verbatim in column!
      progress: num(r.progress, 0),
      start_date: normalizeLegacyDate(r.start_date),
      completion_date: normalizeLegacyDate(r.completion_date),
      image: strOrNull(r.image), // uploads/... path kept verbatim until uploaded to Storage!
      gallery: strOrNull(r.gallery), // JSON text string preserved verbatim!
      video: strOrNull(r.video), // '0' string preserved verbatim!
      user_id: r.user_id == null ? null : Number(r.user_id), // legacy int 7 preserved!
      map_embed: strOrNull(r.map_embed), // '' preserved
      milestones: strOrNull(r.milestones), // '[]' string preserved verbatim!
      views: num(r.views, 0),
      content_status: 'published',
      deleted_at: null,
      created_at: normalizeLegacyTimestamp(r.created_at),
      updated_at: normalizeLegacyTimestamp(r.updated_at),
    };
  });

  // news_articles
  rowsByTable.news_articles = (rawRows.news_articles ?? []).map((r) => {
    const lid = r.id == null ? null : Number(r.id);
    const st = str(r.status || 'draft');
    return {
      legacy_id: lid,
      slug: slugMaps.news.get(lid) ?? `news-${lid ?? 'new'}`,
      title: str(r.title),
      excerpt: strOrNull(r.excerpt), // '' preserved!
      content: sanitizeTracked(str(r.content), 'news_articles.content', lid),
      featured_image: strOrNull(r.featured_image),
      category: strOrNull(r.category), // '' preserved verbatim
      author_id: r.author_id == null ? null : Number(r.author_id), // legacy int 7 preserved!
      author_profile_id: null,
      status: st, // legacy publication status preserved
      content_status: st,
      published_at: normalizeLegacyTimestamp(r.published_at),
      views: num(r.views, 0),
      likes: num(r.likes, 0),
      created_at: normalizeLegacyTimestamp(r.created_at),
      updated_at: normalizeLegacyTimestamp(r.updated_at),
    };
  });

  // press_releases
  rowsByTable.press_releases = (rawRows.press_releases ?? []).map((r) => {
    const lid = r.id == null ? null : Number(r.id);
    return {
      legacy_id: lid,
      slug: slugMaps.press.get(lid) ?? `press-${lid ?? 'new'}`,
      title: str(r.title),
      content: sanitizeTracked(str(r.content), 'press_releases.content', lid),
      release_date: normalizeLegacyDate(r.release_date),
      featured_image: strOrNull(r.featured_image),
      pdf_path: strOrNull(r.pdf_path),
      gallery: strOrNull(r.gallery),
      views: num(r.views, 0),
      content_status: 'published', // legacy public list had no status filter -> all 47 visible
      deleted_at: null,
      created_at: normalizeLegacyTimestamp(r.created_at),
      updated_at: normalizeLegacyTimestamp(r.updated_at),
    };
  });

  // council_meetings
  rowsByTable.council_meetings = (rawRows.council_meetings ?? []).map((r) => {
    const lid = r.id == null ? null : Number(r.id);
    return {
      legacy_id: lid,
      slug: slugMaps.council.get(lid) ?? `meeting-${lid ?? 'new'}`,
      title: str(r.title),
      description: strOrNull(r.description), // '' preserved verbatim (public renders plain with pre-line like legacy nl2br(htmlspecialchars))
      date: normalizeLegacyDate(r.date),
      featured_image: strOrNull(r.featured_image), // '' on all 19 rows preserved
      pdf_path: strOrNull(r.pdf_path), // '' on 18, uploads/pdfs/... on 1 preserved verbatim
      pdf_storage_path: null,
      pdf_filename: null,
      sha256_checksum: null, // only computed when real PDF bytes exist — never invent checksums for missing files!
      download_count: 0,
      video: strOrNull(r.video), // '' preserved
      gallery: strOrNull(r.gallery), // JSON text preserved
      views: num(r.views, 0),
      content_status: 'published',
      deleted_at: null,
      created_at: normalizeLegacyTimestamp(r.created_at),
      updated_at: normalizeLegacyTimestamp(r.updated_at),
    };
  });

  // governor_visitations (0 rows in dump)
  rowsByTable.governor_visitations = (rawRows.governor_visitations ?? []).map((r) => {
    const lid = r.id == null ? null : Number(r.id);
    return {
      legacy_id: lid,
      slug: slugMaps.visitations.get(lid) ?? `visitation-${lid ?? 'new'}`,
      title: str(r.title),
      description: typeof r.description === 'string' && r.description.includes('<')
        ? sanitizeTracked(r.description, 'governor_visitations.description', lid)
        : strOrNull(r.description),
      visitation_date: normalizeLegacyDate(r.visitation_date),
      location: strOrNull(r.location),
      featured_image: strOrNull(r.featured_image),
      video_url: strOrNull(r.video_url),
      gallery: strOrNull(r.gallery),
      views: num(r.views, 0),
      content_status: 'published',
      deleted_at: null,
      created_at: normalizeLegacyTimestamp(r.created_at),
      updated_at: normalizeLegacyTimestamp(r.updated_at),
    };
  });

  // governors_gallery (130 rows — title 'Untitled' and description '' preserved verbatim!)
  rowsByTable.governors_gallery = (rawRows.governors_gallery ?? []).map((r) => {
    const lid = r.id == null ? null : Number(r.id);
    return {
      legacy_id: lid,
      slug: slugMaps.gallery.get(lid) ?? `gallery-${lid ?? 'new'}`,
      title: str(r.title), // 'Untitled' verbatim!
      description: strOrNull(r.description), // '' verbatim!
      image_path: str(r.image_path),
      content_status: 'published',
      deleted_at: null,
      created_at: normalizeLegacyTimestamp(r.created_at),
    };
  });

  // video_gallery (0 rows in dump)
  rowsByTable.video_gallery = (rawRows.video_gallery ?? []).map((r) => {
    const lid = r.id == null ? null : Number(r.id);
    return {
      legacy_id: lid,
      slug: slugMaps.video.get(lid) ?? `video-${lid ?? 'new'}`,
      title: str(r.title),
      description: strOrNull(r.description),
      video_path: strOrNull(r.video_path),
      video_url: strOrNull(r.video_url),
      thumbnail_url: strOrNull(r.thumbnail_url),
      content_status: 'published',
      deleted_at: null,
      created_at: normalizeLegacyTimestamp(r.created_at),
    };
  });

  // page_views (0 rows in dump)
  rowsByTable.page_views = (rawRows.page_views ?? []).map((r) => ({
    legacy_id: r.id == null ? null : Number(r.id),
    page_url: str(r.page_url),
    referrer_url: strOrNull(r.referrer_url),
    view_timestamp: normalizeLegacyTimestamp(r.view_timestamp),
  }));

  // page_visits (8,782 rows)
  rowsByTable.page_visits = (rawRows.page_visits ?? []).map((r) => ({
    legacy_id: r.id == null ? null : Number(r.id),
    page_slug: str(r.page_slug), // exact case preserved ('Homepage' and 'homepage' distinct as in legacy!)
    visit_timestamp: normalizeLegacyTimestamp(r.visit_timestamp),
    referrer: str(r.referrer), // '' preserved (NOT NULL in Postgres with default '' matches!)
  }));

  return {
    rowsByTable,
    strippedTags: { byTag: tagAgg, totalCount, records },
  };
}
