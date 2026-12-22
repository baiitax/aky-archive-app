import type { MetadataRoute } from 'next';
import { getPublicSupabaseEnv } from '@/lib/supabase/env';
import { SITE_URL } from '@/lib/seo/site-config';

// Render dynamically on demand (uses live Supabase when configured) and never fail an offline build.
export const dynamic = 'force-dynamic';

type StaticSitemapSpec = {
  path: string;
  changeFrequency: NonNullable<MetadataRoute.Sitemap[number]['changeFrequency']>;
  priority: number;
};

// Only canonical public routes (alias URLs like `/about-kano` canonicalize to `/kano/...` and `/search` is noindex).
const STATIC_SITEMAP_SPECS: StaticSitemapSpec[] = [
  { path: '/', changeFrequency: 'daily', priority: 1.0 },
  { path: '/projects', changeFrequency: 'daily', priority: 0.9 },
  { path: '/news', changeFrequency: 'daily', priority: 0.9 },
  { path: '/press-releases', changeFrequency: 'weekly', priority: 0.8 },
  { path: '/council-meetings', changeFrequency: 'weekly', priority: 0.8 },
  { path: '/governor-visitations', changeFrequency: 'weekly', priority: 0.8 },
  { path: '/governors-gallery', changeFrequency: 'weekly', priority: 0.8 },
  { path: '/video-gallery', changeFrequency: 'weekly', priority: 0.8 },
  { path: '/weekly-recap', changeFrequency: 'weekly', priority: 0.8 },
  { path: '/governors-routine', changeFrequency: 'weekly', priority: 0.8 },
  { path: '/kano', changeFrequency: 'monthly', priority: 0.8 },
  { path: '/contact', changeFrequency: 'monthly', priority: 0.8 },
  { path: '/meet-the-governor', changeFrequency: 'monthly', priority: 0.8 },
  { path: '/project-updates', changeFrequency: 'weekly', priority: 0.8 },
  { path: '/projects-by-category', changeFrequency: 'weekly', priority: 0.8 },
  { path: '/kano/about-kano', changeFrequency: 'monthly', priority: 0.8 },
  { path: '/kano/historical-background', changeFrequency: 'monthly', priority: 0.8 },
  { path: '/kano/local-government-areas', changeFrequency: 'monthly', priority: 0.8 },
  { path: '/kano/economy-and-investment', changeFrequency: 'monthly', priority: 0.8 },
  { path: '/kano/culture-and-tourism', changeFrequency: 'monthly', priority: 0.8 },
];

interface SitemapSlugRow {
  slug: string | null;
  updated_at: string | null;
}

interface DynamicTableSpec {
  table: string;
  pathPrefix: string;
  extraFilter?: string;
}

const DYNAMIC_TABLE_SPECS: DynamicTableSpec[] = [
  { table: 'projects', pathPrefix: '/projects' },
  { table: 'news_articles', pathPrefix: '/news', extraFilter: '&status=eq.published' },
  { table: 'press_releases', pathPrefix: '/press-releases' },
  { table: 'council_meetings', pathPrefix: '/council-meetings' },
  { table: 'governor_visitations', pathPrefix: '/governor-visitations' },
  { table: 'weekly_recaps', pathPrefix: '/weekly-recap' },
];

async function fetchModuleUrls(
  env: { url: string; publishableKey: string },
  spec: DynamicTableSpec
): Promise<MetadataRoute.Sitemap> {
  try {
    const url = `${env.url.replace(/\/$/, '')}/rest/v1/${spec.table}?select=slug,updated_at&content_status=eq.published&deleted_at=is.null${spec.extraFilter ?? ''}&limit=10000`;
    const res = await fetch(url, {
      method: 'GET',
      headers: {
        apikey: env.publishableKey,
        Authorization: `Bearer ${env.publishableKey}`,
        Accept: 'application/json',
      },
      cache: 'no-store',
      signal: AbortSignal.timeout(6000),
    });
    if (!res.ok) return [];
    const rows = (await res.json()) as SitemapSlugRow[];
    if (!Array.isArray(rows)) return [];

    const entries: MetadataRoute.Sitemap = [];
    const seenSlugs = new Set<string>();
    for (const r of rows) {
      const slug = r && typeof r.slug === 'string' ? r.slug.trim() : '';
      if (!slug || seenSlugs.has(slug)) continue;
      seenSlugs.add(slug);
      const lastModified = r.updated_at && !Number.isNaN(Date.parse(r.updated_at)) ? new Date(r.updated_at) : new Date();
      entries.push({
        url: `${SITE_URL}${spec.pathPrefix}/${encodeURIComponent(slug)}`,
        lastModified,
        changeFrequency: 'monthly',
        priority: 0.7,
      });
    }
    return entries;
  } catch {
    // Offline build / network failure / timeout -> omit this module's dynamic rows gracefully.
    return [];
  }
}

export default async function sitemap(): Promise<MetadataRoute.Sitemap> {
  const now = new Date();
  const staticEntries: MetadataRoute.Sitemap = STATIC_SITEMAP_SPECS.map((s) => ({
    url: s.path === '/' ? `${SITE_URL}/` : `${SITE_URL}${s.path}`,
    lastModified: now,
    changeFrequency: s.changeFrequency,
    priority: s.priority,
  }));

  const env = getPublicSupabaseEnv();
  if (!env) return staticEntries;

  const groups = await Promise.all(DYNAMIC_TABLE_SPECS.map((spec) => fetchModuleUrls(env, spec)));
  const combined = [...staticEntries, ...groups.flat()];

  // Final guard: de-duplicate by URL and never emit an /admin URL.
  const seen = new Set<string>();
  const result: MetadataRoute.Sitemap = [];
  for (const entry of combined) {
    if (seen.has(entry.url) || entry.url.includes('/admin')) continue;
    seen.add(entry.url);
    result.push(entry);
  }
  return result;
}
