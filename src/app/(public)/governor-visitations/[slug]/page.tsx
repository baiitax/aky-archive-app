import Link from 'next/link';
import { notFound } from 'next/navigation';
import type { Metadata } from 'next';
import { LuChevronRight, LuArrowLeft, LuMapPin, LuCalendar } from 'react-icons/lu';
import { getVisitationByParam } from '@/lib/data/public';
import { formatLongDate } from '@/lib/text';
import { Eyebrow } from '@/components/ui/display';
import { SafeRichHtml } from '@/components/public/safe-rich-html';
import { ViewIncrement } from '@/components/public/view-increment';
import { TrackPageVisit } from '@/components/public/track-visit';
import { JsonLd } from '@/components/seo/JsonLd';
import { buildPageMetadata, notFoundSeoMetadata, toPlainMetaDescription, toPlainText } from '@/lib/seo/metadata';
import { breadcrumbSchema } from '@/lib/seo/structured-data';
import { RecordActions } from '@/components/public/record-actions';

export const dynamic = 'force-dynamic';

export async function generateMetadata({ params }: { params: Promise<{ slug: string }> }): Promise<Metadata> {
  const { slug } = await params;
  const data = await getVisitationByParam(slug);
  if (!data) return notFoundSeoMetadata();
  const v = data.visitation;
  const desc =
    toPlainMetaDescription(v.description || v.title, 158) ||
    `Governor's visitation record on ${formatLongDate(v.visitation_date)}${v.location ? ` at ${v.location}` : ''}.`;
  return buildPageMetadata({
    title: v.title,
    description: desc,
    path: `/governor-visitations/${v.slug}`,
    coverImages: data.galleryImages.length > 0
      ? data.galleryImages.slice(0, 1).map((g) => ({ url: g.url, width: g.width, height: g.height, alt: v.title }))
      : undefined,
  });
}

export default async function VisitationDetailPage({ params }: { params: Promise<{ slug: string }> }) {
  const { slug } = await params;
  const data = await getVisitationByParam(slug);
  if (!data) notFound();

  const { visitation: v, galleryImages } = data;

  return (
    <div className="shell py-10 sm:py-16">
      <JsonLd data={breadcrumbSchema([{ name: 'Home', path: '/' }, { name: "Governor's Visitations", path: '/governor-visitations' }, { name: toPlainText(v.title), path: `/governor-visitations/${v.slug}` }])} />
      <TrackPageVisit slug={`visitation-${v.slug}`} />
      <ViewIncrement table="governor_visitations" itemId={v.id} />

      <nav className="flex flex-wrap items-center gap-1.5 text-xs text-muted no-print" aria-label="Breadcrumb">
        <Link href="/" className="hover:text-brand">Home</Link>
        <LuChevronRight className="h-3 w-3" />
        <Link href="/governor-visitations" className="hover:text-brand">Governor’s Visitations</Link>
        <LuChevronRight className="h-3 w-3" />
        <span className="max-w-[240px] truncate font-medium text-ink sm:max-w-md">{v.title}</span>
      </nav>

      <div className="mt-8 max-w-4xl">
        <Eyebrow>Governor’s Visitation</Eyebrow>
        <h1 className="mt-4 font-serif text-3xl font-medium leading-tight text-ink sm:text-5xl break-words [overflow-wrap:anywhere]">{v.title}</h1>
        <div className="mt-5 flex flex-wrap items-center gap-x-6 gap-y-2 text-sm text-muted">
          <span className="inline-flex items-center gap-2 font-medium text-ink">
            <LuCalendar className="h-4 w-4 text-brand" />
            <time dateTime={v.visitation_date}>{formatLongDate(v.visitation_date)}</time>
          </span>
          {v.location ? (
            <span className="inline-flex items-center gap-1.5">
              <LuMapPin className="h-4 w-4 text-brand" /> {v.location}
            </span>
          ) : null}
        </div>
      </div>

      {galleryImages.length > 0 ? (
        <div className="mt-10 grid grid-cols-1 gap-5 sm:grid-cols-2">
          {galleryImages.map((g) => (
            <img key={g.url} src={g.url} alt={v.title} width={g.width} height={g.height} className="w-full rounded-2xl border border-line bg-surface-muted object-contain" />
          ))}
        </div>
      ) : null}

      {v.description ? (
        <div className="mt-10">
          <SafeRichHtml html={v.description} className="editorial-body measure" />
        </div>
      ) : null}

      <div className="mt-12 flex flex-wrap gap-4">
        <Link href="/governor-visitations" className="btn-secondary">
          <LuArrowLeft className="h-4 w-4" /> All Visitations
        </Link>
        <RecordActions title={v.title} dateIso={v.visitation_date} />
      </div>
    </div>
  );
}
