import { HistoricalBackgroundView } from '@/components/public/kano-views';
import type { Metadata } from 'next';

export const dynamic = 'force-dynamic';

export const metadata: Metadata = {
  alternates: { canonical: '/kano/historical-background' },
};

export default function Page() {
  return <HistoricalBackgroundView />;
}
