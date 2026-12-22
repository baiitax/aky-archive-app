import Link from 'next/link';
import type { Metadata } from 'next';
import { JsonLd } from '@/components/seo/JsonLd';
import { breadcrumbSchema } from '@/lib/seo/structured-data';
import { buildPageMetadata } from '@/lib/seo/metadata';
import { LuSearch, LuMegaphone, LuFileText } from 'react-icons/lu';
import { getPressReleasesData } from '@/lib/data/public';
import { getPressPdfMetaMap, NO_PDF_META } from '@/lib/data/documents';
import { formatLongDate, plainTextSnippet } from '@/lib/text';
import { EmptyArchiveState } from '@/components/ui/display';
import { TrackPageVisit } from '@/components/public/track-visit';
import ExecutivePageHeader from '@/components/public/ExecutivePageHeader';
import { defaultHeaderArtwork } from '@/lib/server/asset-presence';
import { ChevronPagination } from '@/components/public/pagination';
import { PdfPreviewButton } from '@/components/public/pdf-preview';

export const dynamic = 'force-dynamic';

export const metadata: Metadata = buildPageMetadata({
  title: 'Official Press Releases',
  description: 'Official press releases issued by the Government of Kano State, preserved verbatim in the AKY Archive by date, reference, and publication record.',
  path: '/press-releases',
});

function firstStr(v: string | string[] | undefined): string {
  return Array.isArray(v) ? v[0] ?? '' : v ?? '';
}

export default async function PressReleasesPage({ searchParams }: { searchParams: Promise<Record<string, string | string[] | undefined>> }) {
  const sp = await searchParams;
  const search = firstStr(sp.search) || firstStr(sp.q);
  const page = Math.max(1, Number.parseInt(firstStr(sp.page) || '1', 10) || 1);

  const data = await getPressReleasesData({ search, page });
  const items = data.items;
  const pdfMap = await getPressPdfMetaMap(items.map(({ press }) => press.id));

  return (
    <>
      <TrackPageVisit slug="press-releases" />
      <JsonLd data={breadcrumbSchema([{ name: 'Home', path: '/' }, { name: 'Press Releases', path: '/press-releases' }])} />

      <ExecutivePageHeader
        eyebrow="Official Statements"
        title="Press Releases"
        description="Official statements and press releases preserved in full text. Downloadable PDF copies appear only where verified files are archived."
        breadcrumbs={[{ label: 'Home', href: '/' }, { label: 'Press Releases' }]}
        count={data.totalItems}
        countLabel={search ? 'matching releases' : 'press releases'}
        backgroundImage={defaultHeaderArtwork()}
      />

      <div className="shell pt-8 pb-12 sm:pt-10 sm:pb-16">
        <form action="/press-releases" method="get" className="mb-4 flex w-full max-w-md gap-2" role="search">
          <label htmlFor="press-q" className="sr-only">Search press releases</label>
          <input id="press-q" type="search" name="search" defaultValue={search} placeholder="Search press releases…" className="field-input" />
          <button type="submit" className="btn-primary shrink-0 px-4" aria-label="Search press releases">
            <LuSearch className="h-4 w-4" />
          </button>
        </form>

      {items.length === 0 ? (
        <EmptyArchiveState
          className="mt-12"
          icon={<LuMegaphone className="h-6 w-6" />}
          title={search ? 'No press releases match your search' : 'No press releases published yet'}
          description={search ? 'Try a different keyword or clear your search.' : 'Published press releases will appear here.'}
          action={search ? <Link href="/press-releases" className="btn-primary">Show All Press Releases</Link> : undefined}
        />
      ) : (
        <div className="mt-12 grid grid-cols-1 gap-7 md:grid-cols-2 lg:grid-cols-3">
          {items.map(({ press, image }, idx) => {
            const meta = pdfMap[press.id] ?? NO_PDF_META;
            return (
              <article
                key={press.id}
                className="group flex min-w-0 flex-col overflow-hidden rounded-2xl border border-line bg-surface transition-colors hover:border-brand"
              >
                {image ? (
                  <Link href={`/press-releases/${press.slug}`} className="block overflow-hidden">
                    <img src={image.url} alt={press.title} width={image.width} height={image.height} className="aspect-[16/10] w-full bg-surface-muted object-contain" />
                  </Link>
                ) : (
                  /* Typographic letterpress plate — never a fake photo */
                  <Link
                    href={`/press-releases/${press.slug}`}
                    className="block border-b border-line bg-surface-muted px-6 pb-7 pt-6"
                  >
                    <div className="flex items-center justify-between border-b border-line-strong pb-3 font-mono text-[10px] uppercase tracking-[0.18em] text-muted">
                      <span className="text-brand">Press Release</span>
                      <span className="tabular">#{press.legacy_id ?? page * 6 - 5 + idx}</span>
                    </div>
                    <p className="mt-6 font-serif text-lg italic leading-snug text-muted">
                      Official Communication
                    </p>
                  </Link>
                )}

                <div className="flex flex-1 flex-col p-6">
                  <time dateTime={press.release_date} className="font-mono text-xs font-semibold text-brand tabular">
                    {formatLongDate(press.release_date)}
                  </time>
                  <Link href={`/press-releases/${press.slug}`} className="mt-3 block">
                    <h2 className="font-serif text-xl font-semibold leading-snug text-ink transition-colors group-hover:text-brand break-words [overflow-wrap:anywhere] line-clamp-4">
                      {press.title}
                    </h2>
                  </Link>
                  {press.content ? (
                    <p className="mt-3 text-sm leading-relaxed text-muted line-clamp-4">
                      {plainTextSnippet(press.content, 200)}
                    </p>
                  ) : null}
                  <div className="mt-auto flex flex-wrap items-center gap-3 pt-6">
                    <Link href={`/press-releases/${press.slug}`} className="btn-secondary !min-h-[40px] !py-2 text-xs">
                      <LuFileText className="h-3.5 w-3.5" /> Read Release
                    </Link>
                    <PdfPreviewButton
                      documentId={press.id}
                      kind="press"
                      title={press.title}
                      dateIso={press.release_date}
                      meta={meta}
                      label="Preview PDF"
                      buttonClass="btn-secondary !min-h-[40px] !py-2 text-xs"
                    />
                  </div>
                </div>
              </article>
            );
          })}
        </div>
      )}

      <ChevronPagination
        basePath="/press-releases"
        params={{ search }}
        currentPage={data.currentPage}
        totalPages={data.totalPages}
      />
    </div>
      </>
  );
}
