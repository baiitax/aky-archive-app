import { ECONOMY_INVESTMENT } from '@/lib/legacy-content/kano-info';
import { EconomyInvestmentView } from '@/components/public/kano-views';
import type { Metadata } from 'next';
import { buildPageMetadata } from '@/lib/seo/metadata';

export const dynamic = 'force-dynamic';

export const metadata: Metadata = buildPageMetadata({ title: ECONOMY_INVESTMENT.h1, description: ECONOMY_INVESTMENT.paragraphs[0], path: '/kano/economy-and-investment' });

export default function Page() {
  return <EconomyInvestmentView />;
}
