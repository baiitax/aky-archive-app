import type { Metadata } from 'next';
import { JsonLd } from '@/components/seo/JsonLd';
import { breadcrumbSchema } from '@/lib/seo/structured-data';
import { buildPageMetadata } from '@/lib/seo/metadata';
import { getAllPublishedProjects, resolveImages } from '@/lib/data/public';
import { plainTextSnippet } from '@/lib/text';
import { TrackPageVisit } from '@/components/public/track-visit';
import { ProjectsBrowser, type ProjectFilterState } from '@/components/public/projects-browser';
import ProjectsPageHeader from '@/components/public/projects/projects-page-header';
import { SECTOR_MEDIA_LIST } from '@/lib/archive/sector-media';
import { defaultHeaderArtwork, existingPublicImage } from '@/lib/server/asset-presence';

export const dynamic = 'force-dynamic';

export const metadata: Metadata = buildPageMetadata({
  title: 'Government Project Tracker',
  description: 'Browse documented Kano State Government projects by ministry, sector, and progress status in the official project tracker of Governor Abba Kabir Yusuf’s administration.',
  path: '/projects',
});

function s(v: string | string[] | undefined): string {
  return Array.isArray(v) ? v[0] ?? '' : v ?? '';
}

export default async function ProjectsPage({ searchParams }: { searchParams: Promise<Record<string, string | string[] | undefined>> }) {
  const sp = await searchParams;
  const all = await getAllPublishedProjects();
  const resolved = await resolveImages(all.map((p) => p.image));

  const items = all.map((p, i) => ({
    slug: p.slug,
    title: p.title,
    ministry: p.ministry || null,
    category: p.category || null,
    status: p.status || 'Not Started',
    progress: typeof p.progress === 'number' && Number.isFinite(p.progress) ? p.progress : 0,
    createdAt: p.created_at,
    updatedAt: p.updated_at || p.created_at,
    legacyId: p.legacy_id,
    imageUrl: resolved[i]?.url ?? null,
    imageW: resolved[i]?.width ?? null,
    imageH: resolved[i]?.height ?? null,
    summary: p.overview ? plainTextSnippet(p.overview, 180) : '',
  }));

  const categories = [...new Set(all.map((p) => (p.category || '').trim()).filter(Boolean))].sort((a, b) => a.localeCompare(b));
  const ministries = [...new Set(all.map((p) => (p.ministry || '').trim()).filter(Boolean))].sort((a, b) => a.localeCompare(b));
  const order = ['In Progress', 'Completed', 'Not Started', 'Ongoing', 'On Hold'];
  const statuses = [...new Set(all.map((p) => p.status).filter(Boolean))].sort((a, b) => {
    const ia = order.indexOf(a);
    const ib = order.indexOf(b);
    if (ia === -1 && ib === -1) return a.localeCompare(b);
    if (ia === -1) return 1;
    if (ib === -1) return -1;
    return ia - ib;
  });

  const sortRaw = s(sp.sort);
  const sort: ProjectFilterState['sort'] = sortRaw === 'progress' || sortRaw === 'title' ? sortRaw : 'latest';
  const pageNum = Math.max(1, Number(s(sp.page)) || 1);

  const initial: ProjectFilterState = {
    q: s(sp.q) || s(sp.search),
    ministry: s(sp.ministry),
    category: s(sp.category),
    status: s(sp.status),
    sort,
    view: s(sp.view) === 'table' ? 'table' : 'grid',
    page: pageNum,
  };

  const sectorCounts: Record<string, number> = {};
  const sectorArt: Record<string, string | null> = {};
  for (const cfg of SECTOR_MEDIA_LIST) {
    sectorCounts[cfg.slug] = all.filter(
      (p) => (p.category || '').trim().toLowerCase() === cfg.label.toLowerCase(),
    ).length;
    sectorArt[cfg.slug] = existingPublicImage(cfg.bannerImage);
  }
  const exactCategoryCounts: Record<string, number> = {};
  for (const cat of categories) {
    exactCategoryCounts[cat] = all.filter((p) => (p.category || '') === cat).length;
  }
  const initialQsParams = new URLSearchParams();
  for (const key of Object.keys(sp)) {
    const val = s(sp[key]);
    if (val) initialQsParams.set(key, val);
  }
  const initialQs = initialQsParams.toString();

  return (
    <div>
      <TrackPageVisit slug="project-tracker" />
      <JsonLd data={breadcrumbSchema([{ name: 'Home', path: '/' }, { name: 'Government Projects', path: '/projects' }])} />
      <ProjectsPageHeader
        key={`projects-header-${initialQs}`}
        initialSearch={initialQs}
        totalCount={all.length}
        categoryCounts={sectorCounts}
        exactCategoryCounts={exactCategoryCounts}
        sectorArt={sectorArt}
        defaultArt={defaultHeaderArtwork()}
        description="Explore published projects across Kano State ministries and sectors. Filter by ministry, category, or status, or use the charts below to cross-filter."
      />
      <div className="shell py-8 sm:py-12">
        <ProjectsBrowser
          key={`projects-browser-${initialQs}`}
          items={items}
          categories={categories}
          ministries={ministries}
          statuses={statuses}
          initial={initial}
        />
      </div>
    </div>
  );
}
