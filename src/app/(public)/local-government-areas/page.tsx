import { LgasView } from '@/components/public/kano-views';
import type { Metadata } from 'next';

export const dynamic = 'force-dynamic';

export const metadata: Metadata = {
  alternates: { canonical: '/kano/local-government-areas' },
};

export default function Page() {
  return <LgasView />;
}
