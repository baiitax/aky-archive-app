import Link from 'next/link';
import { notFound } from 'next/navigation';
import type { Metadata } from 'next';
import { LuChevronRight, LuArrowLeft } from 'react-icons/lu';
import { getWeeklyRecapByParam } from '@/lib/data/public';
import { formatLongDate, plainTextSnippet } from '@/lib/text';
import { Eyebrow } from '@/components/ui/display';
import { SafeRichHtml } from '@/components/public/safe-rich-html';
import { PrintButton } from '@/components/public/print-button';
import { TrackPageVisit } from '@/components/public/track-visit';

export const dynamic = 'force-dynamic';

export async function generateMetadata({ params }: { params: Promise<{ slug: string }> }): Promise<Metadata> {
  const { slug } = await params;
  const recap = await getWeeklyRecapByParam(slug);
  if (!recap) return { title: 'Weekly Brief Not Found' };
  return {
    title: recap.title,
    description: recap.summary || plainTextSnippet(recap.content, 160) || `Weekly recap for ${formatLongDate(recap.recap_date)}.`,
    alternates: { canonical: `/weekly-recap/${recap.slug}` },
  };
}

export default async function WeeklyRecapDetailPage({ params }: { params: Promise<{ slug: string }> }) {
  const { slug } = await params;
  const recap = await getWeeklyRecapByParam(slug);
  if (!recap) notFound();

  return (
    <div className="shell py-10 sm:py-16">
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

      <div className="mt-10 max-w-3xl">
        {recap.summary ? <p className="mb-6 text-base leading-relaxed text-ink">{recap.summary}</p> : null}
        {recap.content ? <SafeRichHtml html={recap.content} className="editorial-body" /> : null}
      </div>

      <div className="mt-12 flex flex-wrap gap-3">
        <Link href="/weekly-recap" className="btn-secondary">
          <LuArrowLeft className="h-4 w-4" /> Weekly Digest
        </Link>
        <PrintButton label="Print Brief" className="btn-secondary" />
      </div>
    </div>
  );
}
