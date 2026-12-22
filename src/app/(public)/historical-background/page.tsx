import { HISTORICAL_BACKGROUND } from '@/lib/legacy-content/kano-info';
import { HistoricalBackgroundView } from '@/components/public/kano-views';
import type { Metadata } from 'next';
import { buildPageMetadata } from '@/lib/seo/metadata';

export const dynamic = 'force-dynamic';

export const metadata: Metadata = buildPageMetadata({ title: HISTORICAL_BACKGROUND.h1, description: HISTORICAL_BACKGROUND.introParagraph, path: '/kano/historical-background' });

export default function Page() {
  return <HistoricalBackgroundView />;
}
