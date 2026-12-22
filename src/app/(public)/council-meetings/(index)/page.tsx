import Link from 'next/link';
import type { Metadata } from 'next';
import { JsonLd } from '@/components/seo/JsonLd';
import { breadcrumbSchema } from '@/lib/seo/structured-data';
import { buildPageMetadata } from '@/lib/seo/metadata';
import { LuSearch, LuLandmark, LuChevronDown, LuCalendar, LuArrowUpRight, LuFileText } from 'react-icons/lu';
import { getCouncilMeetingsData, resolveImages } from '@/lib/data/public';
import { getCouncilPdfMetaMap, NO_PDF_META } from '@/lib/data/documents';
import { formatLongDate, plainTextSnippet } from '@/lib/text';
import { EmptyArchiveState } from '@/components/ui/display';
import { TrackPageVisit } from '@/components/public/track-visit';
import ExecutivePageHeader from '@/components/public/ExecutivePageHeader';
import { defaultHeaderArtwork } from '@/lib/server/asset-presence';
import { NumberedPagination } from '@/components/public/pagination';
import { PdfPreviewButton } from '@/components/public/pdf-preview';

export const dynamic = 'force-dynamic';

export const metadata: Metadata = buildPageMetadata({
  title: 'Executive Council Meeting Records',
  description: 'Official records, summaries, and meeting papers of the Kano State Executive Council preserved in the state digital archive by meeting date and reference.',
  path: '/council-meetings',
});

function firstStr(v: string | string[] | undefined): string {
  return Array.isArray(v) ? v[0] ?? '' : v ?? '';
}

export default async function CouncilMeetingsPage({ searchParams }: { searchParams: Promise<Record<string, string | string[] | undefined>> }) {
  const sp = await searchParams;
  const search = firstStr(sp.search) || firstStr(sp.q);
  const page = Math.max(1, Number.parseInt(firstStr(sp.page) || '1', 10) || 1);

  const data = await getCouncilMeetingsData({ search, page });
  const items = data.items;
  const [images, pdfMap] = await Promise.all([
    resolveImages(items.map((m) => m.featured_image)),
    getCouncilPdfMetaMap(items.map((m) => m.id)),
  ]);

  return (
    <>
      <TrackPageVisit slug="council-meetings" />
      <JsonLd data={breadcrumbSchema([{ name: 'Home', path: '/' }, { name: 'Council Meetings', path: '/council-meetings' }])} />

      <ExecutivePageHeader
        eyebrow="Executive Council"
        title="Council Meetings"
        description="Records of Executive Council meetings. Expand any record for details, and preview official PDFs where verified copies are archived."
        breadcrumbs={[{ label: 'Home', href: '/' }, { label: 'Council Meetings' }]}
        count={data.totalItems}
        countLabel={search ? 'matching meetings' : 'meeting records'}
        backgroundImage={defaultHeaderArtwork()}
      />

      <div className="shell pt-8 pb-12 sm:pt-10 sm:pb-16">
        <form action="/council-meetings" method="get" className="mb-4 flex w-full max-w-md gap-2" role="search">
          <label htmlFor="cm-q" className="sr-only">Search council meetings</label>
          <input id="cm-q" type="search" name="search" defaultValue={search} placeholder="Search council meetings…" className="field-input" />
          <button type="submit" className="btn-primary shrink-0 px-4" aria-label="Search council meetings">
            <LuSearch className="h-4 w-4" />
          </button>
        </form>

      {items.length === 0 ? (
        <EmptyArchiveState
          className="mt-12"
          icon={<LuLandmark className="h-6 w-6" />}
          title={search ? 'No council meetings match your search' : 'No council meetings published yet'}
          description={search ? 'Try searching with a meeting number, year, or keyword.' : 'Published council meeting records will appear here.'}
          action={search ? <Link href="/council-meetings" className="btn-primary">Show All Meetings</Link> : undefined}
        />
      ) : (
        <div className="mt-12 grid grid-cols-1 gap-6 lg:grid-cols-2">
          {items.map((m, idx) => {
            const meta = pdfMap[m.id] ?? NO_PDF_META;
            const img = images[idx];
            const descText = plainTextSnippet(m.description, 600);
            return (
              <details
                key={m.id}
                className="group flex min-w-0 flex-col rounded-2xl border border-line bg-surface transition-colors open:border-brand"
              >
                <summary className="flex min-h-[120px] cursor-pointer list-none items-start justify-between gap-4 p-6 focus-visible:outline-2 focus-visible:outline-brand [&::-webkit-details-marker]:hidden">
                  <div className="flex min-w-0 items-start gap-4">
                    <div className="flex h-12 w-12 shrink-0 flex-col items-center justify-center rounded-xl bg-brand-tint text-brand">
                      <LuLandmark className="h-5 w-5" aria-hidden="true" />
                    </div>
                    <div className="min-w-0">
                      <p className="flex flex-wrap items-center gap-2 font-mono text-xs font-semibold text-brand tabular">
                        <LuCalendar className="h-3.5 w-3.5" aria-hidden="true" />
                        <time dateTime={m.date}>{formatLongDate(m.date)}</time>
                      </p>
                      <h2 className="mt-2 font-serif text-xl font-semibold leading-snug text-ink sm:text-2xl break-words [overflow-wrap:anywhere]">
                        {m.title}
                      </h2>
                    </div>
                  </div>
                  <LuChevronDown className="mt-1 h-5 w-5 shrink-0 text-muted transition-transform group-open:rotate-180" aria-hidden="true" />
                </summary>

                <div className="border-t border-line px-6 pb-6 pt-5">
                  {img ? (
                    <img src={img.url} alt={m.title} width={img.width} height={img.height} className="mb-4 aspect-[16/9] w-full rounded-xl bg-surface-muted object-contain" />
                  ) : null}

                  {descText ? (
                    <p className="text-sm leading-relaxed text-muted">{descText}</p>
                  ) : (
                    <div className="rounded-xl border border-line bg-surface-muted p-4">
                      <p className="font-serif text-base font-medium text-ink">Meeting summary not published in this record.</p>
                      <p className="mt-1 text-xs text-muted">
                        The archived entry records the meeting title and date above. {meta.hasPdf ? 'Use the preview below to read the official document.' : 'Detailed minutes or a verified PDF attachment have not yet been uploaded to this record.'}
                      </p>
                    </div>
                  )}

                  <div className="mt-5 flex flex-wrap items-center gap-3">
                    <Link href={`/council-meetings/${m.slug}`} className="btn-secondary !min-h-[40px] !py-2 text-xs">
                      Open Record <LuArrowUpRight className="h-3.5 w-3.5" />
                    </Link>
                    <PdfPreviewButton
                      documentId={m.id}
                      title={m.title}
                      dateIso={m.date}
                      meta={meta}
                      label="Preview PDF"
                      buttonClass="btn-primary !min-h-[40px] !py-2 text-xs"
                    />
                    {meta.hasPdf ? (
                      <span className="inline-flex items-center gap-1 font-mono text-xs text-muted">
                        <LuFileText className="h-3.5 w-3.5" /> Verified document
                      </span>
                    ) : null}
                  </div>
                </div>
              </details>
            );
          })}
        </div>
      )}

      <NumberedPagination
        basePath="/council-meetings"
        params={{ search }}
        currentPage={data.currentPage}
        totalPages={data.totalPages}
      />
    </div>
      </>
  );
}
