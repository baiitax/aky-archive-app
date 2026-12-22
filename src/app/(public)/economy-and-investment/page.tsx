import { EconomyInvestmentView } from '@/components/public/kano-views';
import type { Metadata } from 'next';

export const dynamic = 'force-dynamic';

export const metadata: Metadata = {
  alternates: { canonical: '/kano/economy-and-investment' },
};

export default function Page() {
  return <EconomyInvestmentView />;
}
