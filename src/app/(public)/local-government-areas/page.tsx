import { LGAS_CONTENT } from '@/lib/legacy-content/kano-info';
import { LgasView } from '@/components/public/kano-views';
import type { Metadata } from 'next';
import { buildPageMetadata } from '@/lib/seo/metadata';

export const dynamic = 'force-dynamic';

export const metadata: Metadata = buildPageMetadata({ title: LGAS_CONTENT.h1, description: LGAS_CONTENT.headerP, path: '/kano/local-government-areas' });

export default function Page() {
  return <LgasView />;
}
