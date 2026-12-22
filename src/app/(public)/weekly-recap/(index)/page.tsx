import Link from 'next/link';
import type { Metadata } from 'next';
import { JsonLd } from '@/components/seo/JsonLd';
import { breadcrumbSchema } from '@/lib/seo/structured-data';
import { buildPageMetadata } from '@/lib/seo/metadata';
import { LuSearch, LuCalendarRange, LuChevronLeft, LuChevronRight, LuFileText, LuArrowUpRight, LuNotebookText } from 'react-icons/lu';
import { getWeeklyRecapData, getWeeklyRecapsInRange } from '@/lib/data/public';
import { BRAND } from '@/lib/brand';
import {
  addDaysToIso, formatLongDate, formatShortDate, getLegacyWeekRange, plainTextSnippet, todayIsoUtc,
} from '@/lib/text';
import { EmptyArchiveState, StatusPill } from '@/components/ui/display';
import { TrackPageVisit } from '@/components/public/track-visit';
import { PrintButton } from '@/components/public/print-button';
import ExecutivePageHeader from '@/components/public/ExecutivePageHeader';
import { defaultHeaderArtwork } from '@/lib/server/asset-presence';

export const dynamic = 'force-dynamic';

export const metadata: Metadata = buildPageMetadata({
  title: 'Weekly Governance Recap',
  description: 'Weekly recaps of Executive Council meetings, Governor visitations, and official press releases issued by Kano State Government.',
  path: '/weekly-recap',
});

function firstStr(v: string | string[] | undefined): string {
  return Array.isArray(v) ? v[0] ?? '' : v ?? '';
}

export default async function WeeklyRecapPage({ searchParams }: { searchParams: Promise<Record<string, string | string[] | undefined>> }) {
  const sp = await searchParams;
  const dateParam = firstStr(sp.date);
  const searchTerm = firstStr(sp.search);

  const { start, end, selected } = getLegacyWeekRange(dateParam);
  const [data, manualRecaps] = await Promise.all([
    getWeeklyRecapData(start, end, searchTerm),
    getWeeklyRecapsInRange(start, end),
  ]);

  const qLower = (data.search || '').toLowerCase();
  const filteredManual = qLower
    ? manualRecaps.filter(
        (r) =>
          r.title.toLowerCase().includes(qLower) ||
          (r.summary ?? '').toLowerCase().includes(qLower)
      )
    : manualRecaps;

  const prevDate = addDaysToIso(selected, -7);
  const nextDate = addDaysToIso(selected, 7);
  const totalEvents = data.groups.reduce((sum, g) => sum + g.events.length, 0);
  const countByType = {
    council: data.groups.reduce((s, g) => s + g.events.filter((e) => e.type === 'Council Meeting').length, 0),
    press: data.groups.reduce((s, g) => s + g.events.filter((e) => e.type === 'Press Release').length, 0),
    visits: data.groups.reduce((s, g) => s + g.events.filter((e) => e.type === 'Governor Visitation').length, 0),
  };

  return (
    <div>
      <TrackPageVisit slug="weekly-recap" />
      <JsonLd data={breadcrumbSchema([{ name: 'Home', path: '/' }, { name: 'Weekly Recap', path: '/weekly-recap' }])} />

      {/* Printable official brief (visible on paper/print only) */}
      <div className="print-brief">
        <div style={{ borderBottom: '2px solid #0B4D32', paddingBottom: 12, marginBottom: 18 }}>
          <p style={{ fontSize: 10, letterSpacing: 2, textTransform: 'uppercase', color: '#0B4D32', margin: 0 }}>the AKY ARCHIVE · Kano State Government</p>
          <p style={{ fontSize: 22, fontWeight: 700, margin: '8px 0 4px' }}>Official Weekly Brief</p>
          <p style={{ fontSize: 12, margin: 0 }}>
            {formatLongDate(start)} — {formatLongDate(end)} · {totalEvents} recorded items
          </p>
        </div>
        {filteredManual.map((r) => (
          <div key={r.id} style={{ marginBottom: 16 }}>
            <h2 style={{ fontSize: 14 }}>{r.title}</h2>
            {r.summary ? <p>{r.summary}</p> : null}
          </div>
        ))}
        {data.groups.map((g) => (
          <section key={g.date} style={{ marginBottom: 14 }}>
            <h3 style={{ fontSize: 13, marginBottom: 4 }}>{formatLongDate(g.date)}</h3>
            <ul style={{ paddingLeft: 18, margin: 0 }}>
              {g.events.map((ev) => (
                <li key={ev.id} style={{ fontSize: 11, marginBottom: 4 }}>
                  <strong>[{ev.type}]</strong> {ev.title}
                </li>
              ))}
            </ul>
          </section>
        ))}
        {totalEvents === 0 && filteredManual.length === 0 ? (
          <p>No records were published in the archive for this week.</p>
        ) : null}
        <p style={{ fontSize: 9, marginTop: 20, borderTop: '1px solid #ccc', paddingTop: 8 }}>
          Source: the AKY ARCHIVE — {BRAND.authority} · Generated {formatShortDate(todayIsoUtc())}
        </p>
      </div>

      <ExecutivePageHeader
        eyebrow="Weekly Briefing"
        title="Weekly Recap"
        description="A factual weekly digest assembled live from published press releases, council meetings, and visitations recorded for each week."
        breadcrumbs={[{ label: 'Home', href: '/' }, { label: 'Weekly Recap' }]}
        count={totalEvents}
        countLabel={totalEvents === 1 ? 'recorded item' : 'recorded items'}
        backgroundImage={defaultHeaderArtwork()}
        className="no-print"
        actions={
          <PrintButton
            label="Print Weekly Brief"
            className="inline-flex min-h-[44px] items-center justify-center gap-2 rounded-sm bg-[#C49B47] px-5 text-sm font-semibold text-[#062417] transition-colors hover:bg-[#D7B163]"
          />
        }
      />

      <div className="shell pt-8 pb-12 sm:pt-10 sm:pb-16">

        {/* Week selector & search */}
        <div className="mt-0 flex flex-col justify-between gap-4 rounded-2xl border border-line bg-surface p-4 sm:flex-row sm:items-center sm:p-5 no-print">
          <div className="flex items-center justify-between gap-3 sm:justify-start">
            <Link href={`/weekly-recap?date=${prevDate}`} className="btn-secondary !min-h-[44px] !min-w-[44px] !px-3" aria-label="Previous week">
              <LuChevronLeft className="h-4 w-4" />
            </Link>
            <div className="flex min-w-[220px] flex-col items-center text-center sm:min-w-[260px]">
              <span className="font-mono text-[10px] uppercase tracking-wider text-muted">Selected Week</span>
              <span className="mt-0.5 font-serif text-base font-semibold text-ink sm:text-lg">
                {formatShortDate(start)} – {formatShortDate(end)}
              </span>
            </div>
            <Link href={`/weekly-recap?date=${nextDate}`} className="btn-secondary !min-h-[44px] !min-w-[44px] !px-3" aria-label="Next week">
              <LuChevronRight className="h-4 w-4" />
            </Link>
          </div>

          <form action="/weekly-recap" method="get" className="flex gap-2" role="search">
            <input type="hidden" name="date" value={selected} />
            <label htmlFor="recap-q" className="sr-only">Search within week</label>
            <input id="recap-q" type="search" name="search" defaultValue={searchTerm} placeholder="Filter this week…" className="field-input" />
            <button type="submit" className="btn-primary shrink-0 px-3" aria-label="Filter week">
              <LuSearch className="h-4 w-4" />
            </button>
          </form>
        </div>

        {/* Real count summary tiles */}
        <div className="mt-6 grid grid-cols-2 gap-4 lg:grid-cols-4">
          {[
            { label: 'Total Items This Week', value: totalEvents },
            { label: 'Press Releases', value: countByType.press },
            { label: 'Council Meetings', value: countByType.council },
            { label: 'Visitations', value: countByType.visits },
          ].map((s) => (
            <div key={s.label} className="rounded-2xl border border-line bg-surface p-5">
              <p className="font-mono text-[11px] uppercase tracking-wider text-muted">{s.label}</p>
              <p className="mt-2 font-serif text-3xl font-semibold text-ink tabular">{s.value}</p>
            </div>
          ))}
        </div>

        {/* Manual weekly_recaps table entries (0 in dump -> honest note) */}
        {filteredManual.length > 0 ? (
          <section className="mt-10" aria-labelledby="curated-h">
            <h2 id="curated-h" className="font-serif text-2xl font-semibold text-ink">Curated Weekly Briefs</h2>
            <div className="mt-5 grid grid-cols-1 gap-5 sm:grid-cols-2">
              {filteredManual.map((r) => (
                <Link key={r.id} href={`/weekly-recap/${r.slug}`} className="group rounded-2xl border border-line bg-surface p-6 hover:border-brand">
                  <p className="font-mono text-xs text-brand tabular">{formatLongDate(r.recap_date)}</p>
                  <h3 className="mt-2 font-serif text-xl font-semibold text-ink group-hover:text-brand">{r.title}</h3>
                  {r.summary ? <p className="mt-2 text-sm text-muted line-clamp-3">{r.summary}</p> : null}
                </Link>
              ))}
            </div>
          </section>
        ) : null}

        <section className="mt-12" aria-labelledby="chronicle-h">
          <div className="flex items-center gap-2.5">
            <LuCalendarRange className="h-5 w-5 text-brand" aria-hidden="true" />
            <h2 id="chronicle-h" className="font-serif text-2xl font-semibold text-ink sm:text-3xl">Day-by-Day Record</h2>
          </div>

          {data.groups.length === 0 ? (
            <EmptyArchiveState
              className="mt-6 no-print"
              icon={<LuNotebookText className="h-6 w-6" />}
              title={searchTerm ? 'No items match your search this week' : 'No published activities recorded for this week'}
              description={
                searchTerm
                  ? 'Clear the filter box to see all press releases, council meetings, and visitations in this week.'
                  : 'The archive currently holds no dated press releases, council meetings, or visitations between these two dates. Navigate to another week using the arrows above.'
              }
              action={<Link href="/weekly-recap?date=2025-09-12" className="btn-primary">Jump to Week of Sep 8–14, 2025</Link>}
            />
          ) : (
            <div className="mt-8 space-y-10">
              {data.groups.map((g) => (
                <div key={g.date}>
                  <h3 className="border-b border-line pb-3 font-serif text-xl font-semibold text-ink sm:text-2xl">{formatLongDate(g.date)}</h3>
                  <div className="mt-5 grid grid-cols-1 gap-5 lg:grid-cols-3">
                    {g.events.map((ev) => (
                      <article key={`${ev.type}-${ev.id}`} className="flex min-w-0 flex-col rounded-2xl border border-line bg-surface p-5">
                        <div className="flex items-center justify-between gap-2">
                          <StatusPill label={ev.type} tone={ev.type === 'Press Release' ? 'completed' : ev.type === 'Council Meeting' ? 'brass' : 'progress'} />
                          <FileTypeIcon type={ev.type} />
                        </div>
                        <Link href={ev.link} className="mt-3 block">
                          <h4 className="font-serif text-lg font-semibold leading-snug text-ink hover:text-brand line-clamp-3 break-words">
                            {ev.title}
                          </h4>
                        </Link>
                        {ev.description ? (
                          <p className="mt-2 text-xs leading-relaxed text-muted line-clamp-3">{plainTextSnippet(ev.description, 180)}</p>
                        ) : null}
                        <Link href={ev.link} className="mt-auto inline-flex items-center gap-1 pt-4 text-xs font-semibold text-brand hover:underline">
                          Open full record <LuArrowUpRight className="h-3 w-3" />
                        </Link>
                      </article>
                    ))}
                  </div>
                </div>
              ))}
            </div>
          )}
        </section>
      </div>
    </div>
  );
}

function FileTypeIcon({ type }: { type: string }) {
  void type;
  return <LuFileText className="h-4 w-4 text-muted" aria-hidden="true" />;
}
