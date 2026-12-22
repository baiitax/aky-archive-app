'use client';

import { useEffect, useState } from 'react';
import ExecutivePageHeader from '@/components/public/ExecutivePageHeader';
import { resolveSectorByCategory } from '@/lib/archive/sector-media';

export interface ProjectsPageHeaderProps {
  initialSearch?: string;
  totalCount: number;
  categoryCounts: Record<string, number>;
  exactCategoryCounts?: Record<string, number>;
  sectorArt: Record<string, string | null>;
  defaultArt?: string | null;
  description?: string;
}

function readCategoryFromQs(qs: string): string {
  const clean = qs.startsWith('?') ? qs.slice(1) : qs;
  return new URLSearchParams(clean).get('category') ?? '';
}

export default function ProjectsPageHeader({
  initialSearch = '',
  totalCount,
  categoryCounts,
  exactCategoryCounts = {},
  sectorArt,
  defaultArt = null,
  description,
}: ProjectsPageHeaderProps) {
  const [searchQs, setSearchQs] = useState(initialSearch);

  useEffect(() => {
    const syncFromLocation = () => setSearchQs(window.location.search);
    const onCustomSync = (event: Event) => {
      const detail = (event as CustomEvent<{ search?: string }>).detail;
      setSearchQs(typeof detail?.search === 'string' ? detail.search : window.location.search);
    };
    window.addEventListener('popstate', syncFromLocation);
    window.addEventListener('aky:projects-url-sync', onCustomSync);
    return () => {
      window.removeEventListener('popstate', syncFromLocation);
      window.removeEventListener('aky:projects-url-sync', onCustomSync);
    };
  }, []);

  const rawCategory = readCategoryFromQs(searchQs).trim();
  const sector = resolveSectorByCategory(rawCategory);
  const backgroundImage = sector ? (sectorArt[sector.slug] ?? null) : defaultArt;
  const count = sector
    ? (categoryCounts[sector.slug] ?? 0)
    : rawCategory
      ? (exactCategoryCounts[rawCategory] ?? 0)
      : totalCount;

  const title = rawCategory ? `${sector ? sector.label : rawCategory} Projects` : 'Projects Tracker';

  return (
    <ExecutivePageHeader
      eyebrow={rawCategory ? 'Sector Project Register' : 'Public Project Register'}
      title={title}
      description={description}
      breadcrumbs={[
        { label: 'Home', href: '/' },
        ...(rawCategory ? [{ label: 'Projects', href: '/projects' }] : []),
        { label: rawCategory || 'Projects' },
      ]}
      count={count}
      countLabel={count === 1 ? 'published project' : 'published projects'}
      backgroundImage={backgroundImage}
      backgroundAlt={sector ? `${sector.label} sector banner` : 'AKY Archive executive projects header'}
      sector={sector}
    />
  );
}
