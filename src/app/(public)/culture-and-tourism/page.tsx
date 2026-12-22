import { CultureTourismView } from '@/components/public/kano-views';
import type { Metadata } from 'next';

export const dynamic = 'force-dynamic';

export const metadata: Metadata = {
  alternates: { canonical: '/kano/culture-and-tourism' },
};

export default function Page() {
  return <CultureTourismView />;
}
