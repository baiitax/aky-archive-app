import 'server-only';

import snapshotJson from '@/data/legacy-snapshot.json';
import { getServerSupabaseClient } from '@/lib/supabase/server';
import { resolveSingleImage } from '@/lib/data/public';
import { plainTextSnippet } from '@/lib/text';
import type { SearchResultItem } from '@/lib/models';

export interface ArchiveSearchHit {
  id: string;
  moduleKey: string;
  entityType: string;
  href: string;
  title: string;
  snippet: string;
  imageUrl: string | null;
  date: string | null;
}

export const SEARCH_MODULES = [
  { key: 'all', label: 'All Records', filter: null as string | null },
  { key: 'projects', label: 'Projects', filter: 'projects' as string | null },
  { key: 'news', label: 'News', filter: 'news' as string | null },
  { key: 'press-releases', label: 'Press Releases', filter: 'press-releases' as string | null },
  { key: 'council-meetings', label: 'Council Meetings', filter: 'council-meetings' as string | null },
  { key: 'visitations', label: 'Visitations', filter: 'visitations' as string | null },
] as const;

export type SearchModuleKey = (typeof SEARCH_MODULES)[number]['key'];

export function moduleHref(entityType: string, slug: string): string {
  switch (entityType) {
    case 'Project':
      return `/projects/${encodeURIComponent(slug)}`;
    case 'News':
      return `/news/${encodeURIComponent(slug)}`;
    case 'Press Release':
      return `/press-releases/${encodeURIComponent(slug)}`;
    case 'Council Meeting':
      return `/council-meetings/${encodeURIComponent(slug)}`;
    case 'Visitation':
    case 'Governor Visitation':
      return `/governor-visitations/${encodeURIComponent(slug)}`;
    default:
      return `/search?q=${encodeURIComponent(slug)}`;
  }
}

function moduleKeyForEntity(entityType: string): string {
  switch (entityType) {
    case 'Project':
      return 'projects';
    case 'News':
      return 'news';
    case 'Press Release':
      return 'press-releases';
    case 'Council Meeting':
      return 'council-meetings';
    case 'Visitation':
    case 'Governor Visitation':
      return 'visitations';
    default:
      return 'all';
  }
}

type Row = Record<string, unknown>;
const SNAP = snapshotJson as unknown as Record<string, Row[]>;

async function offlineSearch(query: string, moduleFilter: string | null): Promise<SearchResultItem[]> {
  const q = query.trim().toLowerCase();
  const out: SearchResultItem[] = [];
  const match = (fields: (string | null | undefined)[]) => fields.some((f) => (f || '').toLowerCase().includes(q));

  const include = (...keys: string[]) => !moduleFilter || keys.includes(moduleFilter);

  if (include('projects')) {
    for (const r of SNAP.projects ?? []) {
      if (r.content_status !== 'published' || r.deleted_at) continue;
      const overview = plainTextSnippet(String(r.overview ?? r.lead ?? ''), 50000);
      if (!match([String(r.title ?? ''), String(r.ministry ?? ''), String(r.category ?? ''), overview])) continue;
      const img = await resolveSingleImage(r.image ? String(r.image) : null);
      out.push({
        entity_type: 'Project', entity_id: String(r.id), slug: String(r.slug),
        title: String(r.title ?? ''), snippet: overview.slice(0, 220),
        image_url: img?.url ?? null, published_at: r.start_date ? String(r.start_date) : String(r.created_at ?? ''), rank: 1,
      });
    }
  }
  if (include('news')) {
    for (const r of SNAP.news_articles ?? []) {
      if (r.content_status !== 'published' || r.deleted_at) continue;
      const body = plainTextSnippet(String(r.excerpt || r.content || ''), 50000);
      if (!match([String(r.title ?? ''), body])) continue;
      const img = await resolveSingleImage(r.featured_image ? String(r.featured_image) : null);
      out.push({
        entity_type: 'News', entity_id: String(r.id), slug: String(r.slug),
        title: String(r.title ?? ''), snippet: body.slice(0, 220),
        image_url: img?.url ?? null, published_at: String(r.published_at || r.created_at || ''), rank: 1,
      });
    }
  }
  if (include('press-releases')) {
    for (const r of SNAP.press_releases ?? []) {
      if (r.content_status !== 'published' || r.deleted_at) continue;
      const body = plainTextSnippet(String(r.content || ''), 50000);
      if (!match([String(r.title ?? ''), body])) continue;
      const img = await resolveSingleImage(r.featured_image ? String(r.featured_image) : null);
      out.push({
        entity_type: 'Press Release', entity_id: String(r.id), slug: String(r.slug),
        title: String(r.title ?? ''), snippet: body.slice(0, 220),
        image_url: img?.url ?? null, published_at: String(r.release_date || ''), rank: 1,
      });
    }
  }
  if (include('council-meetings')) {
    for (const r of SNAP.council_meetings ?? []) {
      if (r.content_status !== 'published' || r.deleted_at) continue;
      const body = plainTextSnippet(String(r.description || ''), 50000);
      if (!match([String(r.title ?? ''), body])) continue;
      out.push({
        entity_type: 'Council Meeting', entity_id: String(r.id), slug: String(r.slug),
        title: String(r.title ?? ''), snippet: body.slice(0, 220),
        image_url: null, published_at: String(r.date || ''), rank: 1,
      });
    }
  }
  // governor_visitations: 0 rows in migrated snapshot — intentionally 0 hits unless real DB rows exist.
  return out;
}

async function fetchModuleResults(query: string, moduleFilter: string | null): Promise<SearchResultItem[]> {
  const sb = await getServerSupabaseClient();
  if (sb) {
    try {
      const all: SearchResultItem[] = [];
      const batchSize = 100;
      // Page through real RPC results in batches of 100 so per-module counts are exact (bounded at 2,000 for safety).
      for (let offset = 0; offset < 2000; offset += batchSize) {
        const { data, error } = await sb.rpc('search_archive', {
          q: query.trim(),
          module_filter: moduleFilter || null,
          max_results: batchSize,
          offset_rows: offset,
        });
        if (error || !data) throw new Error(error?.message || 'rpc error');
        const rows = data as unknown as {
          entity_type: string; entity_id: string; slug: string; title: string;
          snippet: string | null; image_url: string | null; published_at: string | null; rank: number;
        }[];
        for (const r of rows) {
          const imageUrl =
            r.image_url && (r.image_url.startsWith('/legacy-assets/') || r.image_url.startsWith('https://'))
              ? r.image_url
              : null;
          all.push({
            entity_type: r.entity_type,
            entity_id: r.entity_id,
            slug: r.slug,
            title: r.title,
            snippet: r.snippet ? plainTextSnippet(r.snippet, 400) : null,
            image_url: imageUrl,
            published_at: r.published_at,
            rank: Number(r.rank ?? 0),
          });
        }
        if (rows.length < batchSize) break;
      }
      return all;
    } catch {
      // Fall through to offline snapshot over real dump rows
    }
  }
  return offlineSearch(query, moduleFilter);
}

export async function runArchiveSearch(
  query: string,
  activeModule: SearchModuleKey | string = 'all'
): Promise<{
  query: string;
  activeModule: string;
  totalCount: number;
  allTotal: number;
  items: ArchiveSearchHit[];
  moduleCounts: Record<string, number>;
}> {
  const clean = query.trim().slice(0, 200);
  const modDef = SEARCH_MODULES.find((m) => m.key === activeModule) ?? SEARCH_MODULES[0];
  const validActive = modDef.key;

  if (!clean) {
    return {
      query: clean,
      activeModule: validActive,
      totalCount: 0,
      allTotal: 0,
      items: [],
      moduleCounts: Object.fromEntries(SEARCH_MODULES.map((m) => [m.key, 0])),
    };
  }

  // Compute exact counts per module from real results.
  const perModule = await Promise.all(
    SEARCH_MODULES.filter((m) => m.key !== 'all').map(async (m) => ({
      key: m.key,
      rows: await fetchModuleResults(clean, m.filter),
    }))
  );

  const moduleCounts: Record<string, number> = { all: 0 };
  for (const { key, rows } of perModule) moduleCounts[key] = rows.length;
  moduleCounts.all = perModule.reduce((sum, m) => sum + m.rows.length, 0);

  let selected: SearchResultItem[];
  if (validActive === 'all') {
    selected = perModule.flatMap((m) => m.rows);
    // Sort combined by title starts-with relevance then published date desc
    const ql = clean.toLowerCase();
    selected.sort((a, b) => {
      const ta = a.title.toLowerCase().startsWith(ql) ? 1 : 0;
      const tb = b.title.toLowerCase().startsWith(ql) ? 1 : 0;
      if (ta !== tb) return tb - ta;
      return String(b.published_at || '').localeCompare(String(a.published_at || ''));
    });
  } else {
    selected = perModule.find((m) => m.key === validActive)?.rows ?? [];
  }

  const hits: ArchiveSearchHit[] = selected.map((r) => ({
    id: r.entity_id,
    moduleKey: moduleKeyForEntity(r.entity_type),
    entityType: r.entity_type,
    href: moduleHref(r.entity_type, r.slug),
    title: r.title,
    snippet: r.snippet || '',
    imageUrl: r.image_url,
    date: r.published_at,
  }));

  return {
    query: clean,
    activeModule: validActive,
    totalCount: hits.length,
    allTotal: moduleCounts.all,
    items: hits,
    moduleCounts,
  };
}
