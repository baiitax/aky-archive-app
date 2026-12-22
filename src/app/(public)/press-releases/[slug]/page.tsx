import Link from 'next/link';
import { notFound } from 'next/navigation';
import type { Metadata } from 'next';
import { LuChevronRight, LuArrowLeft, LuEye } from 'react-icons/lu';
import { getPressReleaseByParam, getAllPublishedPress } from '@/lib/data/public';
import { getPressPdfMetaMap, NO_PDF_META } from '@/lib/data/documents';
import { formatLongDate, formatShortDate, plainTextSnippet } from '@/lib/text';
import { Eyebrow, Sha256Badge } from '@/components/ui/display';
import { SafeRichHtml } from '@/components/public/safe-rich-html';
import { JsonLd } from '@/components/seo/JsonLd';
import { buildPageMetadata, isSocialSafeJpegOrPng, notFoundSeoMetadata, toPlainMetaDescription, toPlainText } from '@/lib/seo/metadata';
import { breadcrumbSchema, newsArticleSchema } from '@/lib/seo/structured-data';
import { SITE_PUBLISHER_ORG_NAME } from '@/lib/seo/site-config';
import { ReadingRoomFrame } from '@/components/public/reading-room';
import { PdfPreviewButton } from '@/components/public/pdf-preview';
import { ViewIncrement } from '@/components/public/view-increment';
import { TrackPageVisit } from '@/components/public/track-visit';

export const dynamic = 'force-dynamic';

export async function generateMetadata({ params }: { params: Promise<{ slug: string }> }): Promise<Metadata> {
  const { slug } = await params;
  const data = await getPressReleaseByParam(slug);
  if (!data) return notFoundSeoMetadata();
  const press = data.press;
  const desc =
    toPlainMetaDescription(press.content || press.title, 158) ||
    `Official press release from the Government of Kano State dated ${formatLongDate(press.release_date)}.`;
  return buildPageMetadata({
    title: press.title,
    description: desc,
    path: `/press-releases/${press.slug}`,
    ogType: 'article',
    publishedTime: press.release_date,
    modifiedTime: press.updated_at || press.release_date,
    authors: [SITE_PUBLISHER_ORG_NAME],
    coverImages: data.image
      ? [{ url: data.image.url, width: data.image.width, height: data.image.height, alt: press.title }]
      : undefined,
  });
}

export default async function PressReleaseDetailPage({ params }: { params: Promise<{ slug: string }> }) {
  const { slug } = await params;
  const data = await getPressReleaseByParam(slug);
  if (!data) notFound();

  const { press, image } = data;
  const [pdfMap, allPress] = await Promise.all([
    getPressPdfMetaMap([press.id]),
    getAllPublishedPress(),
  ]);
  const meta = pdfMap[press.id] ?? NO_PDF_META;
  const related = allPress.filter((p) => p.id !== press.id).slice(0, 4);

  const pressCanonicalPath = `/press-releases/${press.slug}`;
  const pressLdImages = image && isSocialSafeJpegOrPng(image.url) ? [image.url] : [];
  const breadcrumbData = breadcrumbSchema([
    { name: 'Home', path: '/' },
    { name: 'Press Releases', path: '/press-releases' },
    { name: toPlainText(press.title), path: pressCanonicalPath },
  ]);
  const pressLd = newsArticleSchema({
    headline: toPlainText(press.title),
    description: toPlainMetaDescription(press.content || press.title, 220),
    canonicalPath: pressCanonicalPath,
    publishedTime: press.release_date,
    modifiedTime: press.updated_at || press.release_date,
    authorName: SITE_PUBLISHER_ORG_NAME,
    imageUrls: pressLdImages,
  });

  return (
    <div>
      <JsonLd data={breadcrumbData} />
      <JsonLd data={pressLd} />
      <TrackPageVisit slug={`press-${press.slug}`} />
      <ViewIncrement table="press_releases" itemId={press.id} />

      <div className="shell pt-8 pb-20 sm:pt-12">
        <nav className="flex flex-wrap items-center gap-1.5 text-xs text-muted no-print" aria-label="Breadcrumb">
          <Link href="/" className="hover:text-brand">Home</Link>
          <LuChevronRight className="h-3 w-3" />
          <Link href="/press-releases" className="hover:text-brand">Press Releases</Link>
          <LuChevronRight className="h-3 w-3" />
          <span className="max-w-[240px] truncate font-medium text-ink sm:max-w-md">{press.title}</span>
        </nav>

        <div className="mt-8 max-w-4xl">
          <Eyebrow>Press Release</Eyebrow>
          <h1 className="mt-4 font-serif text-3xl font-medium leading-[1.12] tracking-tight text-ink sm:text-5xl break-words [overflow-wrap:anywhere]">
            {press.title}
          </h1>
          <div className="mt-5 flex flex-wrap items-center gap-x-5 gap-y-2 text-xs text-muted">
            <time dateTime={press.release_date} className="font-mono font-semibold text-ink tabular">
              {formatLongDate(press.release_date)}
            </time>
            <span className="inline-flex items-center gap-1.5">
              <LuEye className="h-4 w-4" aria-hidden="true" /> {press.views} views
            </span>
          </div>
        </div>

        <div className="mt-10 grid grid-cols-1 items-start gap-12 lg:grid-cols-12">
          <article className="min-w-0 lg:col-span-8">
            {image ? (
              <figure className="mb-10 overflow-hidden rounded-2xl border border-line bg-surface-muted">
                <img src={image.url} alt={press.title} width={image.width} height={image.height} className="w-full bg-surface-muted object-contain" />
              </figure>
            ) : null}

            <ReadingRoomFrame
              title={press.title}
              dateIso={press.release_date}
              reference={press.legacy_id ? `PR-${press.legacy_id}` : undefined}
              category="Press Release"
              plainText={plainTextSnippet(press.content, 300000)}
            >
              <SafeRichHtml html={press.content ?? ''} className="editorial-body" />
            </ReadingRoomFrame>

            {/* PDF tools appear ONLY when verified Storage PDF bytes exist */}
            {meta.hasPdf ? (
              <div className="mt-10 rounded-2xl border border-line bg-surface p-6 no-print">
                <h2 className="font-serif text-xl font-semibold text-ink">Official PDF Copy</h2>
                <div className="mt-4 flex flex-wrap items-center gap-3">
                  <PdfPreviewButton
                    documentId={press.id}
                    kind="press"
                    title={press.title}
                    dateIso={press.release_date}
                    meta={meta}
                  />
                  {meta.sha256 ? <Sha256Badge sha256={meta.sha256} /> : null}
                </div>
              </div>
            ) : null}
          </article>

          <aside className="space-y-8 lg:col-span-4 lg:sticky lg:top-24 no-print">
            <div className="rounded-2xl border border-line bg-surface p-6">
              <h2 className="font-serif text-xl font-semibold text-ink">Latest Press Releases</h2>
              <ul className="mt-4 space-y-4">
                {related.map((r) => (
                  <li key={r.id} className="border-b border-line pb-4 last:border-0 last:pb-0">
                    <Link href={`/press-releases/${r.slug}`} className="group block">
                      <span className="font-mono text-[10px] uppercase tracking-wider text-muted tabular">{formatShortDate(r.release_date)}</span>
                      <p className="mt-1 font-serif text-sm font-medium leading-snug text-ink group-hover:text-brand line-clamp-3">{r.title}</p>
                    </Link>
                  </li>
                ))}
              </ul>
            </div>
            <Link href="/press-releases" className="btn-secondary w-full">
              <LuArrowLeft className="h-4 w-4" /> All Press Releases
            </Link>
          </aside>
        </div>
      </div>
    </div>
  );
}
