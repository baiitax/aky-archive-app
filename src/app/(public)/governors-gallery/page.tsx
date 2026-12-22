import type { Metadata } from 'next';
import { getGalleryAllMuseumItems } from '@/lib/data/public';
import { TrackPageVisit } from '@/components/public/track-visit';
import ExecutivePageHeader from '@/components/public/ExecutivePageHeader';
import { defaultHeaderArtwork } from '@/lib/server/asset-presence';
import { GalleryMuseum } from '@/components/public/gallery-museum';

export const dynamic = 'force-dynamic';

export const metadata: Metadata = {
  title: 'Governor’s Gallery',
  description: 'Photographic records and archival plates from the Office of the Governor, Kano State.',
  alternates: { canonical: '/governors-gallery' },
};

export default async function GovernorsGalleryPage() {
  const items = await getGalleryAllMuseumItems();

  return (
    <>
      <TrackPageVisit slug="governors-gallery" />

      <ExecutivePageHeader
        eyebrow="Museum Collection"
        title="Governor’s Gallery"
        description="Archival catalogue plates from the Governor’s photographic collection. Records are displayed in archival housing; photographs open in full-screen view where digitised image files are available."
        breadcrumbs={[{ label: 'Home', href: '/' }, { label: 'Governor’s Gallery' }]}
        count={items.length}
        countLabel={items.length === 1 ? 'catalogue plate' : 'catalogue plates'}
        backgroundImage={defaultHeaderArtwork()}
      />

      <div className="shell pb-12 sm:pb-16">

      <div className="mt-10">
        <GalleryMuseum items={items} />
      </div>
    </div>
      </>
  );
}
