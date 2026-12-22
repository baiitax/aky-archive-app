import type { Metadata } from 'next';
import { KanoHubView } from '@/components/public/kano-views';

export const dynamic = 'force-dynamic';

export const metadata: Metadata = {
  alternates: { canonical: '/kano' },
};

export default function Page() {
  return <KanoHubView />;
}
