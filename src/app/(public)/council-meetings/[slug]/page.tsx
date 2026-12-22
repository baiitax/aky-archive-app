import Link from 'next/link';
import { notFound } from 'next/navigation';
import type { Metadata } from 'next';
import { LuChevronRight, LuArrowLeft, LuCalendar, LuLandmark, LuEye, LuDownload } from 'react-icons/lu';
import { getCouncilMeetingByParam, getAllPublishedCouncil } from '@/lib/data/public';
import { getCouncilPdfMetaMap, NO_PDF_META } from '@/lib/data/documents';
import { formatLongDate, formatShortDate, plainTextSnippet } from '@/lib/text';
import { formatFileSize } from '@/lib/brand';
import { Eyebrow, Sha256Badge, VerifiedDocBadge } from '@/components/ui/display';
import { SafeRichHtml } from '@/components/public/safe-rich-html';
import { JsonLd } from '@/components/seo/JsonLd';
import { buildPageMetadata, notFoundSeoMetadata, toPlainMetaDescription, toPlainText } from '@/lib/seo/metadata';
import { breadcrumbSchema, digitalDocumentSchema } from '@/lib/seo/structured-data';
import { TrackPageVisit } from '@/components/public/track-visit';
import { ViewIncrement } from '@/components/public/view-increment';
import { PdfPreviewButton } from '@/components/public/pdf-preview';

export const dynamic = 'force-dynamic';

export async function generateMetadata({ params }: { params: Promise<{ slug: string }> }): Promise<Metadata> {
  const { slug } = await params;
  const data = await getCouncilMeetingByParam(slug);
  if (!data) return notFoundSeoMetadata();
  const meeting = data.meeting;
  const desc =
    toPlainMetaDescription(meeting.description || meeting.title, 158) ||
    `Executive Council meeting record dated ${formatLongDate(meeting.date)}.`;
  return buildPageMetadata({
    title: meeting.title,
    description: desc,
    path: `/council-meetings/${meeting.slug}`,
    coverImages: data.featuredImage
      ? [{ url: data.featuredImage.url, width: data.featuredImage.width, height: data.featuredImage.height, alt: meeting.title }]
      : undefined,
  });
}

export default async function CouncilMeetingDetailPage({ params }: { params: Promise<{ slug: string }> }) {
  const { slug } = await params;
  const data = await getCouncilMeetingByParam(slug);
  if (!data) notFound();

  const { meeting, featuredImage, galleryItems } = data;
  const [pdfMap, allMeetings] = await Promise.all([
    getCouncilPdfMetaMap([meeting.id]),
    getAllPublishedCouncil(),
  ]);
  const meta = pdfMap[meeting.id] ?? NO_PDF_META;
  const related = allMeetings.filter((m) => m.id !== meeting.id).slice(0, 5);
  const resolvedGallery = galleryItems.map((g) => g.image).filter((g): g is NonNullable<typeof g> => Boolean(g));

  const councilCanonicalPath = `/council-meetings/${meeting.slug}`;
  const breadcrumbData = breadcrumbSchema([
    { name: 'Home', path: '/' },
    { name: 'Council Meetings', path: '/council-meetings' },
    { name: toPlainText(meeting.title), path: councilCanonicalPath },
  ]);
  const councilDocLd = digitalDocumentSchema({
    documentId: meeting.id,
    name: toPlainText(meeting.title),
    description: toPlainMetaDescription(meeting.description || meeting.title, 220),
    canonicalPath: councilCanonicalPath,
    datePublished: meeting.date,
    dateModified: meeting.updated_at || meeting.created_at || null,
    hasPdf: meta.hasPdf,
    pdfByteSize: meta.byteSize,
    sha256: meta.sha256,
  });

  return (
    <div>
      <JsonLd data={breadcrumbData} />
      <JsonLd data={councilDocLd} />
      <TrackPageVisit slug={`council-${meeting.slug}`} />
      <ViewIncrement table="council_meetings" itemId={meeting.id} />

      <section className="border-b border-line bg-surface">
        <div className="shell pt-8 pb-14 sm:pt-12 sm:pb-16">
          <nav className="flex flex-wrap items-center gap-1.5 text-xs text-muted no-print" aria-label="Breadcrumb">
            <Link href="/" className="hover:text-brand">Home</Link>
            <LuChevronRight className="h-3 w-3" />
            <Link href="/council-meetings" className="hover:text-brand">Council Meetings</Link>
            <LuChevronRight className="h-3 w-3" />
            <span className="max-w-[240px] truncate font-medium text-ink sm:max-w-md">{meeting.title}</span>
          </nav>

          <div className="mt-10 grid grid-cols-1 items-start gap-10 lg:grid-cols-12">
            <div className="min-w-0 lg:col-span-8">
              <Eyebrow><LuLandmark className="mr-1 inline h-3.5 w-3.5" /> Executive Council Meeting</Eyebrow>
              <h1 className="mt-4 max-w-[26ch] font-serif text-3xl font-medium leading-[1.1] tracking-tight text-ink sm:text-5xl break-words [overflow-wrap:anywhere]">
                {meeting.title}
              </h1>
              <div className="mt-6 flex flex-wrap items-center gap-x-6 gap-y-2 text-sm text-muted">
                <span className="inline-flex items-center gap-2 font-medium text-ink">
                  <LuCalendar className="h-4 w-4 text-brand" />
                  <time dateTime={meeting.date}>{formatLongDate(meeting.date)}</time>
                </span>
                <span className="inline-flex items-center gap-1.5 text-xs">
                  <LuEye className="h-4 w-4" aria-hidden="true" /> {meeting.views} views
                </span>
              </div>
            </div>

            <div className="lg:col-span-4">
              <div className="rounded-2xl border border-line bg-surface-muted p-6">
                <p className="font-mono text-[11px] font-semibold uppercase tracking-[0.14em] text-muted">Official Meeting Papers</p>
                {meta.hasPdf ? (
                  <div className="mt-4 space-y-4">
                    <div className="flex flex-wrap items-center gap-2">
                      <VerifiedDocBadge label="Verified PDF" />
                      {meta.byteSize !== null ? <span className="font-mono text-xs text-muted">{formatFileSize(meta.byteSize)}</span> : null}
                    </div>
                    {meta.fileName ? <p className="font-mono text-xs text-muted break-all">{meta.fileName}</p> : null}
                    <div className="flex flex-col gap-2.5">
                      <PdfPreviewButton
                        documentId={meeting.id}
                        title={meeting.title}
                        dateIso={meeting.date}
                        meta={meta}
                        buttonClass="btn-primary w-full"
                      />
                      <a href={`/api/documents/${encodeURIComponent(meeting.id)}`} className="btn-secondary w-full">
                        <LuDownload className="h-4 w-4" /> Download PDF
                      </a>
                    </div>
                    <p className="font-mono text-xs text-muted tabular">{meta.downloadCount} downloads recorded</p>
                    {meta.sha256 ? (
                      <div>
                        <p className="mb-1 font-mono text-[10px] uppercase tracking-wider text-muted">SHA-256 Checksum</p>
                        <Sha256Badge sha256={meta.sha256} />
                      </div>
                    ) : null}
                  </div>
                ) : (
                  <div className="mt-4 space-y-2">
                    <p className="font-serif text-lg font-semibold text-ink">No verified PDF attached</p>
                    <p className="text-xs leading-relaxed text-muted">
                      Downloadable PDF copies are shown only when a verified file is stored in the archive repository.
                    </p>
                  </div>
                )}
              </div>
            </div>
          </div>
        </div>
      </section>

      <div className="shell py-10 sm:py-14">
        <div className="grid grid-cols-1 items-start gap-12 lg:grid-cols-12">
          <div className="min-w-0 lg:col-span-8">
            {featuredImage ? (
              <figure className="mb-10 overflow-hidden rounded-2xl border border-line bg-surface-muted">
                <img src={featuredImage.url} alt={meeting.title} width={featuredImage.width} height={featuredImage.height} className="w-full bg-surface-muted object-contain" />
              </figure>
            ) : null}

            {meeting.description && plainTextSnippet(meeting.description, 5) ? (
              <SafeRichHtml html={meeting.description} className="editorial-body measure" />
            ) : (
              <div className="rounded-2xl border border-line bg-surface p-7 sm:p-9">
                <h2 className="font-serif text-2xl font-semibold text-ink">About this record</h2>
                <p className="mt-3 text-sm leading-relaxed text-muted sm:text-base">
                  This entry in the official Executive Council archive records the convening of the meeting titled <strong className="font-semibold text-ink">{meeting.title}</strong> on {formatLongDate(meeting.date)}. A written summary has not yet been published for this meeting.
                </p>
              </div>
            )}

            {resolvedGallery.length > 0 ? (
              <section className="mt-12" aria-labelledby="cm-gallery-h">
                <h2 id="cm-gallery-h" className="font-serif text-2xl font-semibold text-ink">Meeting Gallery</h2>
                <div className="mt-5 grid grid-cols-2 gap-4 sm:grid-cols-3">
                  {resolvedGallery.map((g) => (
                    <img key={g.url} src={g.url} alt={meeting.title} width={g.width} height={g.height} className="aspect-[4/3] w-full rounded-xl border border-line bg-surface-muted object-contain" />
                  ))}
                </div>
              </section>
            ) : null}
          </div>

          <aside className="space-y-6 lg:col-span-4 lg:sticky lg:top-24 no-print">
            <div className="rounded-2xl border border-line bg-surface p-6">
              <h2 className="font-serif text-xl font-semibold text-ink">Other Council Meetings</h2>
              <ul className="mt-4 space-y-3.5">
                {related.map((m) => (
                  <li key={m.id} className="border-b border-line pb-3.5 last:border-0 last:pb-0">
                    <Link href={`/council-meetings/${m.slug}`} className="group block">
                      <span className="font-mono text-[11px] text-muted tabular">{formatShortDate(m.date)}</span>
                      <p className="mt-1 font-serif text-sm font-medium leading-snug text-ink group-hover:text-brand line-clamp-2">{m.title}</p>
                    </Link>
                  </li>
                ))}
              </ul>
            </div>
            <Link href="/council-meetings" className="btn-secondary w-full">
              <LuArrowLeft className="h-4 w-4" /> All Council Meetings
            </Link>
          </aside>
        </div>
      </div>
    </div>
  );
}
