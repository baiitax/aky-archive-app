import Link from 'next/link';
import type { Metadata } from 'next';
import { JsonLd } from '@/components/seo/JsonLd';
import { breadcrumbSchema } from '@/lib/seo/structured-data';
import { buildPageMetadata } from '@/lib/seo/metadata';
import { LuSearch, LuMapPin, LuArrowUpRight, LuCalendarClock, LuCircleCheck, LuClock } from 'react-icons/lu';
import { getVisitationsData } from '@/lib/data/public';
import { formatLongDate, plainTextSnippet } from '@/lib/text';
import { EmptyArchiveState } from '@/components/ui/display';
import { TrackPageVisit } from '@/components/public/track-visit';
import ExecutivePageHeader from '@/components/public/ExecutivePageHeader';
import { defaultHeaderArtwork } from '@/lib/server/asset-presence';
import { ChevronPagination } from '@/components/public/pagination';
import { REPO_PHOTOS } from '@/lib/brand';

export const dynamic = 'force-dynamic';

export const metadata: Metadata = buildPageMetadata({
  title: "Governor's Official Visitations",
  description: 'Official visits, inspections, and field engagements of Governor Abba Kabir Yusuf across communities and local government areas of Kano State.',
  path: '/governor-visitations',
});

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
      <JsonLd data={breadcrumbSchema([{ name: 'Home', path: '/' }, { name: "Governor's Visitations", path: '/governor-visitations' }])} />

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
        {/* Summary — honest published record counts from the database */}
        <div className="mb-8 grid grid-cols-1 gap-4 sm:grid-cols-3">
          <div className="rounded-2xl border border-line bg-surface p-5">
            <p className="flex items-center gap-2 font-mono text-xs uppercase tracking-wider text-muted">
              <LuCalendarClock className="h-4 w-4 text-brand" aria-hidden="true" /> Published visits
            </p>
            <p className="mt-2 font-serif text-3xl font-semibold text-ink tabular">{data.totalItems}</p>
            <p className="mt-1 text-xs text-muted">Official visitation records in the published archive</p>
          </div>
          <div className="rounded-2xl border border-line bg-surface p-5">
            <p className="flex items-center gap-2 font-mono text-xs uppercase tracking-wider text-muted">
              <LuCircleCheck className="h-4 w-4 text-brand" aria-hidden="true" /> Linked to detail pages
            </p>
            <p className="mt-2 font-serif text-3xl font-semibold text-ink tabular">{data.items.filter((x) => x.visitation.slug).length}</p>
            <p className="mt-1 text-xs text-muted">Records on this page with an archived detail page</p>
          </div>
          <div className="rounded-2xl border border-line bg-surface p-5">
            <p className="flex items-center gap-2 font-mono text-xs uppercase tracking-wider text-muted">
              <LuClock className="h-4 w-4 text-brand" aria-hidden="true" /> Archive status
            </p>
            <p className="mt-2 font-serif text-xl font-semibold text-ink">{data.totalItems > 0 ? 'Published' : 'Awaiting records'}</p>
            <p className="mt-1 text-xs text-muted">{data.totalItems > 0 ? 'Live timeline below' : '0 published visitation records in Supabase'}</p>
          </div>
        </div>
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
              className="h-auto w-full object-contain"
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
          <section className="mt-10" aria-labelledby="visitations-timeline-h">
            <h2 id="visitations-timeline-h" className="font-serif text-2xl font-semibold text-ink sm:text-3xl">Chronological Timeline of Visitations</h2>
            <p className="mt-2 text-sm text-muted">Arranged by recorded visitation date from published official records. Visits with an archived detail page link to that page; all dates and locations are taken from the record.</p>
            <ol className="relative mt-10 space-y-8 border-l-2 border-brass/60 pl-6 sm:ml-3 sm:pl-10">
              {data.items.map(({ visitation: v, image }) => (
                <li key={v.id} className="relative">
                  <span className="absolute -left-[33px] top-1.5 h-4 w-4 rounded-full border-2 border-surface bg-brand ring-4 ring-brand-tint sm:-left-[51px]" aria-hidden="true" />
                  <article className="flex flex-col overflow-hidden rounded-2xl border border-line bg-surface sm:grid sm:grid-cols-12">
                    {image ? (
                      <div className="bg-surface-muted sm:col-span-4">
                        <img src={image.url} alt={v.title} width={image.width} height={image.height} loading="lazy" className="aspect-[4/3] h-full w-full object-contain" />
                      </div>
                    ) : null}
                    <div className={`flex flex-1 flex-col p-6 ${image ? 'sm:col-span-8' : 'sm:col-span-12'}`}>
                      <time dateTime={v.visitation_date} className="font-mono text-xs font-semibold text-brand tabular">{formatLongDate(v.visitation_date)}</time>
                      {v.location ? <p className="mt-1.5 flex items-center gap-1.5 text-xs text-muted"><LuMapPin className="h-3.5 w-3.5 shrink-0 text-brass-ink" aria-hidden="true" /> {v.location}</p> : null}
                      {v.slug ? (
                        <Link href={`/governor-visitations/${v.slug}`} className="mt-3 font-serif text-xl font-semibold leading-snug text-ink hover:text-brand break-words">
                          {v.title}
                        </Link>
                      ) : (
                        <h3 className="mt-3 font-serif text-xl font-semibold leading-snug text-ink break-words">{v.title}</h3>
                      )}
                      {v.description ? <p className="mt-3 max-w-[67ch] text-sm leading-[1.7] text-muted line-clamp-4">{plainTextSnippet(v.description, 300)}</p> : null}
                      {v.slug ? (
                        <Link href={`/governor-visitations/${v.slug}`} className="mt-4 inline-flex min-h-[44px] w-fit items-center gap-1.5 text-xs font-semibold text-brand hover:underline">
                          View visitation record <LuArrowUpRight className="h-3.5 w-3.5" aria-hidden="true" />
                        </Link>
                      ) : null}
                    </div>
                  </article>
                </li>
              ))}
            </ol>
          </section>
          <ChevronPagination basePath="/governor-visitations" params={{ search }} currentPage={data.currentPage} totalPages={data.totalPages} />
        </>
      )}
    </div>
      </>
  );
}
