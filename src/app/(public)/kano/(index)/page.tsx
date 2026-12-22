import type { Metadata } from 'next';
import { JsonLd } from '@/components/seo/JsonLd';
import { breadcrumbSchema } from '@/lib/seo/structured-data';
import { buildPageMetadata } from '@/lib/seo/metadata';
import { KanoHubView } from '@/components/public/kano-views';

export const dynamic = 'force-dynamic';

export const metadata: Metadata = buildPageMetadata({
  title: 'Discover Kano — History, Economy, Culture & Tourism',
  description: 'Explore Kano State’s history, ancient Hausa heritage, economy, culture, tourism landmarks, and 44 local government areas in an official digital monograph.',
  path: '/kano',
});

export default function Page() {
  return (
    <>
      <JsonLd data={breadcrumbSchema([{ name: 'Home', path: '/' }, { name: 'Discover Kano', path: '/kano' }])} />
      <KanoHubView />
    </>
  );
}
