import { CULTURE_TOURISM } from '@/lib/legacy-content/kano-info';
import { CultureTourismView } from '@/components/public/kano-views';
import type { Metadata } from 'next';
import { buildPageMetadata } from '@/lib/seo/metadata';

export const dynamic = 'force-dynamic';

export const metadata: Metadata = buildPageMetadata({ title: CULTURE_TOURISM.h1, description: CULTURE_TOURISM.heroLead, path: '/kano/culture-and-tourism' });

export default function Page() {
  return <CultureTourismView />;
}
