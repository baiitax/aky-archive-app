import { AboutKanoView } from '@/components/public/kano-views';
import type { Metadata } from 'next';
import { buildPageMetadata } from '@/lib/seo/metadata';
import { ABOUT_KANO } from '@/lib/legacy-content/kano-info';
import { JsonLd } from '@/components/seo/JsonLd';
import { breadcrumbSchema } from '@/lib/seo/structured-data';

export const dynamic = 'force-dynamic';

export const metadata: Metadata = buildPageMetadata({ title: ABOUT_KANO.h1, description: ABOUT_KANO.paragraphs[0], path: '/kano/about-kano' });

export default function Page() {
  return (
    <>
      <JsonLd data={breadcrumbSchema([{ name: 'Home', path: '/' }, { name: 'Discover Kano', path: '/kano' }, { name: 'About Kano State', path: '/kano/about-kano' }])} />
      <AboutKanoView />
    </>
  );
}
