import Link from 'next/link';
import { notFound } from 'next/navigation';
import type { Metadata } from 'next';
import { LuChevronRight, LuArrowLeft, LuArrowRight } from 'react-icons/lu';
import { getWeeklyRecapByParam, getWeeklyRecapsInRange } from '@/lib/data/public';
import { formatLongDate, formatShortDate } from '@/lib/text';
import { Eyebrow } from '@/components/ui/display';
import { SafeRichHtml } from '@/components/public/safe-rich-html';
import { PrintButton } from '@/components/public/print-button';
import { TrackPageVisit } from '@/components/public/track-visit';
import { JsonLd } from '@/components/seo/JsonLd';
import { buildPageMetadata, notFoundSeoMetadata, toPlainMetaDescription, toPlainText } from '@/lib/seo/metadata';
import { breadcrumbSchema } from '@/lib/seo/structured-data';

export const dynamic = 'force-dynamic';

export async function generateMetadata({ params }: { params: Promise<{ slug: string }> }): Promise<Metadata> {
  const { slug } = await params;
  const recap = await getWeeklyRecapByParam(slug);
  if (!recap) return notFoundSeoMetadata();
  const desc =
    toPlainMetaDescription(recap.summary || recap.content || recap.title, 158) ||
    `Weekly governance recap from Kano State Government for ${formatLongDate(recap.recap_date)}.`;
  return buildPageMetadata({
    title: recap.title,
    description: desc,
    path: `/weekly-recap/${recap.slug}`,
  });
}

export default async function WeeklyRecapDetailPage({ params }: { params: Promise<{ slug: string }> }) {
  const { slug } = await params;
  const recap = await getWeeklyRecapByParam(slug);
  if (!recap) notFound();

  const allPublished = await getWeeklyRecapsInRange('1900-01-01', '2100-01-01');
  const prevWeek = allPublished
    .filter((r) => r.recap_date && r.recap_date < recap.recap_date)
    .sort((a, b) => b.recap_date.localeCompare(a.recap_date))[0] ?? null;
  const nextWeek = allPublished
    .filter((r) => r.recap_date && r.recap_date > recap.recap_date)
    .sort((a, b) => a.recap_date.localeCompare(b.recap_date))[0] ?? null;

  return (
    <div className="shell py-10 sm:py-16">
      <JsonLd data={breadcrumbSchema([{ name: 'Home', path: '/' }, { name: 'Weekly Recap', path: '/weekly-recap' }, { name: toPlainText(recap.title), path: `/weekly-recap/${recap.slug}` }])} />
      <TrackPageVisit slug={`weekly-recap-${recap.slug}`} />
      <nav className="flex flex-wrap items-center gap-1.5 text-xs text-muted no-print" aria-label="Breadcrumb">
        <Link href="/" className="hover:text-brand">Home</Link>
        <LuChevronRight className="h-3 w-3" />
        <Link href="/weekly-recap" className="hover:text-brand">Weekly Recap</Link>
        <LuChevronRight className="h-3 w-3" />
        <span className="font-medium text-ink">{formatLongDate(recap.recap_date)}</span>
      </nav>

      <div className="mt-8 max-w-3xl">
        <Eyebrow>Weekly Brief</Eyebrow>
        <h1 className="mt-3 font-serif text-3xl font-medium leading-tight text-ink sm:text-5xl break-words">{recap.title}</h1>
        <p className="mt-4 font-mono text-xs text-muted tabular">{formatLongDate(recap.recap_date)}</p>
      </div>

      <div className="mt-10 max-w-[67ch]">
        {recap.summary ? <p className="mb-6 text-base leading-[1.7] text-ink">{recap.summary}</p> : null}
        {recap.content ? <SafeRichHtml html={recap.content} className="editorial-body" /> : null}
      </div>

      <nav className="mt-12 grid max-w-4xl grid-cols-1 gap-4 border-t border-line pt-8 sm:grid-cols-2 no-print" aria-label="Previous and next weeks">
        {prevWeek ? (
          <Link href={`/weekly-recap/${prevWeek.slug}`} className="flex min-h-[44px] items-center gap-3 rounded-2xl border border-line bg-surface p-5 hover:border-brand">
            <LuArrowLeft className="h-4 w-4 shrink-0 text-brand" aria-hidden="true" />
            <span>
              <span className="block font-mono text-[11px] uppercase tracking-wider text-muted">Previous week</span>
              <span className="mt-1 block font-serif font-semibold text-ink">{formatShortDate(prevWeek.recap_date)}</span>
            </span>
          </Link>
        ) : (
          <div className="flex min-h-[44px] items-center gap-3 rounded-2xl border border-dashed border-line p-5 text-muted" aria-disabled="true">
            <LuArrowLeft className="h-4 w-4 shrink-0 opacity-50" aria-hidden="true" />
            <span>
              <span className="block font-mono text-[11px] uppercase tracking-wider">Previous week</span>
              <span className="mt-1 block text-xs">No earlier published recap</span>
            </span>
          </div>
        )}
        {nextWeek ? (
          <Link href={`/weekly-recap/${nextWeek.slug}`} className="flex min-h-[44px] items-center justify-end gap-3 rounded-2xl border border-line bg-surface p-5 text-right hover:border-brand">
            <span>
              <span className="block font-mono text-[11px] uppercase tracking-wider text-muted">Next week</span>
              <span className="mt-1 block font-serif font-semibold text-ink">{formatShortDate(nextWeek.recap_date)}</span>
            </span>
            <LuArrowRight className="h-4 w-4 shrink-0 text-brand" aria-hidden="true" />
          </Link>
        ) : (
          <div className="flex min-h-[44px] items-center justify-end gap-3 rounded-2xl border border-dashed border-line p-5 text-right text-muted" aria-disabled="true">
            <span>
              <span className="block font-mono text-[11px] uppercase tracking-wider">Next week</span>
              <span className="mt-1 block text-xs">No later published recap</span>
            </span>
            <LuArrowRight className="h-4 w-4 shrink-0 opacity-50" aria-hidden="true" />
          </div>
        )}
      </nav>

      <div className="mt-8 flex flex-wrap gap-3">
        <Link href="/weekly-recap" className="btn-secondary">
          <LuArrowLeft className="h-4 w-4" /> Weekly Digest
        </Link>
        <PrintButton label="Print Brief" className="btn-secondary" />
      </div>
    </div>
  );
}
