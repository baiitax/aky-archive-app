import type { MetadataRoute } from 'next';
import { getSitemapRecords } from '@/lib/data/public';

export const dynamic = 'force-dynamic';

export default async function sitemap(): Promise<MetadataRoute.Sitemap> {
  const base = (process.env.NEXT_PUBLIC_SITE_URL || 'http://localhost:3000').replace(/\/$/, '');
  const now = new Date().toISOString().slice(0, 10);

  const staticRoutes = [
    '/',
    '/projects',
    '/project-updates',
    '/news',
    '/press-releases',
    '/council-meetings',
    '/governor-visitations',
    '/governors-gallery',
    '/video-gallery',
    '/weekly-recap',
    '/governors-routine',
    '/meet-the-governor',
    '/kano',
    '/kano/about-kano',
    '/kano/historical-background',
    '/kano/local-government-areas',
    '/kano/economy-and-investment',
    '/kano/culture-and-tourism',
    '/about-kano',
    '/historical-background',
    '/local-government-areas',
    '/economy-and-investment',
    '/culture-and-tourism',
    '/contact',
  ];

  const records = await getSitemapRecords();
  const dynamicUrls: MetadataRoute.Sitemap = [
    ...records.projects.map((r) => ({ url: `${base}/projects/${r.slug}`, lastModified: r.lastmod })),
    ...records.news.map((r) => ({ url: `${base}/news/${r.slug}`, lastModified: r.lastmod })),
    ...records.press.map((r) => ({ url: `${base}/press-releases/${r.slug}`, lastModified: r.lastmod })),
    ...records.council.map((r) => ({ url: `${base}/council-meetings/${r.slug}`, lastModified: r.lastmod })),
    ...records.visitations.map((r) => ({ url: `${base}/governor-visitations/${r.slug}`, lastModified: r.lastmod })),
  ];

  return [
    ...staticRoutes.map((path) => ({
      url: `${base}${path}`,
      lastModified: now,
      changeFrequency: 'weekly' as const,
      priority: 0.8,
    })),
    ...dynamicUrls.map((d) => ({ ...d, changeFrequency: 'monthly' as const, priority: 0.7 })),
  ];
}
