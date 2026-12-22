import Link from 'next/link';
import type { Metadata } from 'next';
import { LuSearch, LuMapPin, LuArrowUpRight } from 'react-icons/lu';
import { getVisitationsData } from '@/lib/data/public';
import { formatLongDate, plainTextSnippet } from '@/lib/text';
import { EmptyArchiveState } from '@/components/ui/display';
import { TrackPageVisit } from '@/components/public/track-visit';
import ExecutivePageHeader from '@/components/public/ExecutivePageHeader';
import { defaultHeaderArtwork } from '@/lib/server/asset-presence';
import { ChevronPagination } from '@/components/public/pagination';
import { REPO_PHOTOS } from '@/lib/brand';

export const dynamic = 'force-dynamic';

export const metadata: Metadata = {
  title: 'Governor’s Visitations',
  description: 'Official visits and field engagements of the Governor of Kano State.',
  alternates: { canonical: '/governor-visitations' },
};

function firstStr(v: string | string[] | undefined): string {
  return Array.isArray(v) ? v[0] ?? '' : v ?? '';
}

export default async function GovernorVisitationsPage({ searchParams }: { searchParams: Promise<Record<string, string | string[] | undefined>> }) {
  const sp = await searchParams;
  const search = firstStr(sp.search) || firstStr(sp.q);
  const page = Math.max(1, Number.parseInt(firstStr(sp.page) || '1', 10) || 1);
  const data = await getVisitationsData({ search, page });

  return (
    <>
      <TrackPageVisit slug="governor-visitations" />

      <ExecutivePageHeader
        eyebrow="Field Engagements"
        title="Governor’s Visitations"
        description="Official visits, inspections, and community engagements of the Governor of Kano State."
        breadcrumbs={[{ label: 'Home', href: '/' }, { label: 'Governor’s Visitations' }]}
        count={data.totalItems}
        countLabel={search ? 'matching visits' : 'visitation records'}
        backgroundImage={defaultHeaderArtwork()}
      />

      <div className="shell pt-8 pb-12 sm:pt-10 sm:pb-16">
        <form action="/governor-visitations" method="get" className="mb-4 flex w-full max-w-md gap-2" role="search">
          <label htmlFor="vis-q" className="sr-only">Search visitations</label>
          <input id="vis-q" type="search" name="search" defaultValue={search} placeholder="Search visits by location or keyword…" className="field-input" />
          <button type="submit" className="btn-primary shrink-0 px-4" aria-label="Search visitations">
            <LuSearch className="h-4 w-4" />
          </button>
        </form>

      {data.items.length === 0 ? (
        <div className="mt-14 space-y-10">
          <EmptyArchiveState
            icon={<LuMapPin className="h-6 w-6" />}
            title={search ? 'No visitations match your search' : 'No governor visitations published yet'}
            description={
              search
                ? 'Try clearing the search box to view all published visitation records.'
                : 'The visitation archive currently contains 0 published records. Official field visits and engagements will appear here once published by the archive team.'
            }
            action={search ? <Link href="/governor-visitations" className="btn-primary">Clear Search</Link> : undefined}
          />

          {/* Verbatim repository photo of Governor Yusuf in official duty — labelled as archive photography */}
          <figure className="overflow-hidden rounded-3xl border border-line bg-surface-muted">
            <img
              src={REPO_PHOTOS.governorParade.src}
              alt={REPO_PHOTOS.governorParade.alt}
              width={REPO_PHOTOS.governorParade.width}
              height={REPO_PHOTOS.governorParade.height}
              className="max-h-[480px] w-full object-cover"
              style={{ objectPosition: 'center 28%' }}
            />
            <figcaption className="flex flex-wrap items-center justify-between gap-4 border-t border-line bg-surface px-6 py-4 text-xs text-muted">
              <span>{REPO_PHOTOS.governorParade.caption || REPO_PHOTOS.governorParade.alt}</span>
              <Link href="/meet-the-governor" className="inline-flex items-center gap-1 font-semibold text-brand hover:underline">
                Meet the Governor <LuArrowUpRight className="h-3.5 w-3.5" />
              </Link>
            </figcaption>
          </figure>
        </div>
      ) : (
        <>
          <div className="mt-12 grid grid-cols-1 gap-8 sm:grid-cols-2 lg:grid-cols-3">
            {data.items.map(({ visitation: v, image }) => (
              <article key={v.id} className="flex flex-col overflow-hidden rounded-2xl border border-line bg-surface">
                {image ? (
                  <Link href={`/governor-visitations/${v.slug}`}>
                    <img src={image.url} alt={v.title} width={image.width} height={image.height} className="aspect-[16/10] w-full object-cover" />
                  </Link>
                ) : null}
                <div className="flex flex-1 flex-col p-6">
                  <time dateTime={v.visitation_date} className="font-mono text-xs font-semibold text-brand tabular">
                    {formatLongDate(v.visitation_date)}
                  </time>
                  {v.location ? <p className="mt-1.5 flex items-center gap-1 text-xs text-muted"><LuMapPin className="h-3.5 w-3.5" /> {v.location}</p> : null}
                  <Link href={`/governor-visitations/${v.slug}`} className="mt-3 font-serif text-xl font-semibold leading-snug text-ink hover:text-brand break-words">
                    {v.title}
                  </Link>
                  {v.description ? <p className="mt-3 text-sm text-muted line-clamp-3">{plainTextSnippet(v.description, 200)}</p> : null}
                </div>
              </article>
            ))}
          </div>
          <ChevronPagination basePath="/governor-visitations" params={{ search }} currentPage={data.currentPage} totalPages={data.totalPages} />
        </>
      )}
    </div>
      </>
  );
}
