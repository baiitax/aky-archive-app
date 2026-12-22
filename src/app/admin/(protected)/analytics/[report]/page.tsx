import type { Metadata } from 'next';
import Link from 'next/link';
import { EChartsBox } from '@/components/charts/echarts-box';
import { notFound } from 'next/navigation';
import { requireAdminPage, sval, nowMs } from '@/lib/admin/server-helpers';
import { ANALYTICS_CARDS } from '@/lib/admin-constants';
import { isoDateOnly, formatShortDate } from '@/lib/text';

export const dynamic = 'force-dynamic';

function num(v: unknown): number {
  const n = Number(v);
  return Number.isFinite(n) ? n : 0;
}

export async function generateMetadata({ params }: { params: Promise<{ report: string }> }): Promise<Metadata> {
  const { report } = await params;
  const card = ANALYTICS_CARDS.find((c) => c.id === report);
  return { title: card ? card.title : 'Analytics' };
}

export default async function AnalyticsReportPage({ params }: { params: Promise<{ report: string }> }) {
  const { report } = await params;
  const card = ANALYTICS_CARDS.find((c) => c.id === report);
  if (!card) notFound();

  const ctx = await requireAdminPage();

  let summaryBoxes: { label: string; value: string }[] = [];
  let breakdownTitle = '';
  let breakdown: { label: string; value: number }[] = [];
  let tableHead: string[] = [];
  let tableRows: string[][] = [];

  if (card.id === 'page-visits') {
    const [{ count }, { data }] = await Promise.all([
      ctx.supabase.from('page_visits').select('id', { count: 'exact', head: true }),
      ctx.supabase.from('page_visits').select('page_slug, visit_timestamp').order('visit_timestamp', { ascending: false }).limit(15000),
    ]);
    const rows = (data ?? []) as Array<{ page_slug: string; visit_timestamp: string }>;
    const now = nowMs();
    const last7 = now - 7 * 86400_000;
    const last30 = now - 30 * 86400_000;
    let v7 = 0;
    let v30 = 0;
    const byPage = new Map<string, number>();
    const byDay = new Map<string, number>();
    for (const r of rows) {
      const t = new Date(r.visit_timestamp).getTime();
      if (Number.isFinite(t)) {
        if (t >= last7) v7++;
        if (t >= last30) v30++;
      }
      byPage.set(r.page_slug, (byPage.get(r.page_slug) ?? 0) + 1);
      const day = sval(r.visit_timestamp).slice(0, 10);
      byDay.set(day, (byDay.get(day) ?? 0) + 1);
    }
    summaryBoxes = [
      { label: 'Page visits logged', value: (count ?? rows.length).toLocaleString() },
      { label: 'Last 7 Days', value: v7.toLocaleString() },
      { label: 'Last 30 Days', value: v30.toLocaleString() },
    ];
    breakdownTitle = 'Top Pages by Visits';
    breakdown = [...byPage.entries()]
      .sort((a, b) => b[1] - a[1])
      .slice(0, 15)
      .map(([label, value]) => ({ label, value }));
    tableHead = ['Page Slug', 'Visits'];
    tableRows = [...byPage.entries()]
      .sort((a, b) => b[1] - a[1])
      .slice(0, 100)
      .map(([slug, v]) => [slug, v.toLocaleString()]);
  } else if (card.id === 'projects') {
    const { data } = await ctx.supabase.from('projects').select('title, status, category, content_status, views').is('deleted_at', null).limit(5000);
    const rows = (data ?? []) as Array<Record<string, unknown>>;
    const totalViews = rows.reduce((acc, r) => acc + num(r.views), 0);
    summaryBoxes = [
      { label: 'Total Projects', value: rows.length.toLocaleString() },
      { label: 'Total Views', value: totalViews.toLocaleString() },
      { label: 'Published', value: rows.filter((r) => r.content_status === 'published').length.toLocaleString() },
    ];
    const byStatus = new Map<string, number>();
    for (const r of rows) {
      const st = sval(r.status, 'Not Started');
      byStatus.set(st, (byStatus.get(st) ?? 0) + 1);
    }
    breakdownTitle = 'Projects by Status';
    breakdown = [...byStatus.entries()].map(([label, value]) => ({ label, value }));
    tableHead = ['Project Title', 'Category', 'Status', 'Views'];
    tableRows = [...rows]
      .sort((a, b) => num(b.views) - num(a.views))
      .slice(0, 100)
      .map((r) => [sval(r.title), sval(r.category, '—') || '—', sval(r.status), num(r.views).toLocaleString()]);
  } else if (card.id === 'news') {
    const { data } = await ctx.supabase.from('news_articles').select('title, views, likes, content_status').is('deleted_at', null).limit(5000);
    const rows = (data ?? []) as Array<Record<string, unknown>>;
    summaryBoxes = [
      { label: 'Total Articles', value: rows.length.toLocaleString() },
      { label: 'Total Views', value: rows.reduce((a, r) => a + num(r.views), 0).toLocaleString() },
      { label: 'Total Likes', value: rows.reduce((a, r) => a + num(r.likes), 0).toLocaleString() },
    ];
    const bySt = new Map<string, number>();
    for (const r of rows) {
      const st = sval(r.content_status, 'published');
      bySt.set(st, (bySt.get(st) ?? 0) + 1);
    }
    breakdownTitle = 'Articles by Status';
    breakdown = [...bySt.entries()].map(([label, value]) => ({ label, value }));
    tableHead = ['Title', 'Status', 'Views', 'Likes'];
    tableRows = [...rows]
      .sort((a, b) => num(b.views) - num(a.views))
      .map((r) => [sval(r.title), sval(r.content_status), num(r.views).toLocaleString(), num(r.likes).toLocaleString()]);
  } else if (card.id === 'council-meetings') {
    const { data } = await ctx.supabase.from('council_meetings').select('title, date, views, download_count').is('deleted_at', null).limit(5000);
    const rows = (data ?? []) as Array<Record<string, unknown>>;
    summaryBoxes = [
      { label: 'Council Meetings', value: rows.length.toLocaleString() },
      { label: 'Total Views', value: rows.reduce((a, r) => a + num(r.views), 0).toLocaleString() },
      { label: 'Downloads', value: rows.reduce((a, r) => a + num(r.download_count), 0).toLocaleString() },
    ];
    tableHead = ['Title', 'Date', 'Views', 'Downloads'];
    tableRows = [...rows]
      .sort((a, b) => num(b.views) - num(a.views))
      .map((r) => [sval(r.title), isoDateOnly(sval(r.date)), num(r.views).toLocaleString(), num(r.download_count).toLocaleString()]);
  } else if (card.id === 'press-releases') {
    const { data } = await ctx.supabase.from('press_releases').select('title, release_date, views, download_count').is('deleted_at', null).limit(5000);
    const rows = (data ?? []) as Array<Record<string, unknown>>;
    summaryBoxes = [
      { label: 'Press Releases', value: rows.length.toLocaleString() },
      { label: 'Total Views', value: rows.reduce((a, r) => a + num(r.views), 0).toLocaleString() },
      { label: 'Downloads', value: rows.reduce((a, r) => a + num(r.download_count), 0).toLocaleString() },
    ];
    tableHead = ['Title', 'Release Date', 'Views', 'Downloads'];
    tableRows = [...rows]
      .sort((a, b) => num(b.views) - num(a.views))
      .map((r) => [sval(r.title), isoDateOnly(sval(r.release_date)), num(r.views).toLocaleString(), num(r.download_count).toLocaleString()]);
  } else if (card.id === 'governor-visitations') {
    const { data } = await ctx.supabase.from('governor_visitations').select('title, visitation_date, location, views').is('deleted_at', null).limit(5000);
    const rows = (data ?? []) as Array<Record<string, unknown>>;
    summaryBoxes = [
      { label: 'Visitations', value: rows.length.toLocaleString() },
      { label: 'Total Views', value: rows.reduce((a, r) => a + num(r.views), 0).toLocaleString() },
      {
        label: 'Locations',
        value: new Set(rows.map((r) => sval(r.location)).filter(Boolean)).size.toLocaleString(),
      },
    ];
    tableHead = ['Title', 'Visitation Date', 'Location', 'Views'];
    tableRows = [...rows]
      .sort((a, b) => num(b.views) - num(a.views))
      .map((r) => [
        sval(r.title),
        r.visitation_date ? formatShortDate(sval(r.visitation_date)) : '—',
        sval(r.location) || '—',
        num(r.views).toLocaleString(),
      ]);
  }

  const maxBreak = breakdown.reduce((m, b) => Math.max(m, b.value), 1);
  const title = card.id === 'page-visits' ? 'Page visits logged' : card.title;
  const chartOption: Record<string, unknown> = {
    tooltip: { trigger: 'axis' },
    grid: { left: '3%', right: '6%', bottom: '4%', top: '6%', containLabel: true },
    xAxis: { type: 'value', boundaryGap: [0, 0.01] },
    yAxis: { type: 'category', data: breakdown.slice(0, 10).map((b) => b.label).reverse(), axisLabel: { fontSize: 11, width: 150, overflow: 'truncate' } },
    series: [
      {
        name: breakdownTitle || 'Count',
        type: 'bar',
        data: breakdown.slice(0, 10).map((b) => b.value).reverse(),
        itemStyle: { color: '#0B4D32', borderRadius: [0, 5, 5, 0] },
      },
    ],
  };

  return (
    <div className="space-y-5">
      <div className="flex flex-col justify-between gap-4 rounded-2xl border border-[var(--wb-line)] bg-[var(--wb-surface)] p-5 sm:flex-row sm:items-center sm:p-6">
        <div>
          <p className="font-mono text-[10px] font-semibold uppercase tracking-[0.16em] text-[#0B4D32] dark:text-emerald-300">Analytics Report</p>
          <h1 className="mt-1 font-serif text-2xl font-semibold text-[var(--wb-ink)] sm:text-3xl">{title}</h1>
          <p className="mt-1.5 text-xs text-[var(--wb-muted)] sm:text-sm">{card.description}</p>
        </div>
        <div className="flex flex-wrap gap-2">
          <Link href="/admin/analytics" className="inline-flex min-h-[40px] items-center rounded-xl border border-[var(--wb-line-strong)] px-3.5 text-xs font-semibold text-[var(--wb-ink)] hover:border-[#0B4D32]">
            All reports
          </Link>
          <Link href="/admin" className="inline-flex min-h-[40px] items-center rounded-xl bg-[#0B4D32] px-3.5 text-xs font-semibold text-white hover:bg-[#093d28]">
            Dashboard
          </Link>
        </div>
      </div>

      <div className="grid grid-cols-1 gap-4 sm:grid-cols-3">
        {summaryBoxes.map((b) => (
          <div key={b.label} className="rounded-2xl border border-[var(--wb-line)] bg-[var(--wb-surface)] p-5">
            <p className="text-xs font-semibold uppercase tracking-wide text-[var(--wb-muted)]">{b.label}</p>
            <p className="mt-2 font-serif text-3xl font-semibold text-[var(--wb-ink)] tabular">{b.value}</p>
          </div>
        ))}
      </div>

      {breakdown.length > 0 ? (
        <section className="rounded-2xl border border-[var(--wb-line)] bg-[var(--wb-surface)] p-5">
          <h2 className="font-serif text-lg font-semibold text-[var(--wb-ink)]">{breakdownTitle}</h2>
          <div className="mt-4">
            <EChartsBox option={chartOption} height={Math.max(260, Math.min(breakdown.length, 10) * 42 + 60)} />
          </div>
          <div className="mt-5 space-y-3">
            {breakdown.map((b) => (
              <div key={b.label}>
                <div className="mb-1 flex items-center justify-between gap-3 text-xs">
                  <span className="text-[var(--wb-ink-soft)] [overflow-wrap:anywhere]">{b.label}</span>
                  <span className="font-mono font-semibold tabular text-[var(--wb-ink)]">{b.value.toLocaleString()}</span>
                </div>
                <div className="h-2 w-full overflow-hidden rounded-full bg-[var(--wb-surface-muted)]" role="progressbar" aria-valuenow={b.value} aria-valuemin={0} aria-valuemax={maxBreak} aria-label={b.label}>
                  <div className="h-full rounded-full bg-[#0B4D32] dark:bg-emerald-500" style={{ width: `${Math.max(2, Math.round((b.value / maxBreak) * 100))}%` }} />
                </div>
              </div>
            ))}
          </div>
        </section>
      ) : null}

      <section className="rounded-2xl border border-[var(--wb-line)] bg-[var(--wb-surface)]">
        <div className="border-b border-[var(--wb-line)] px-5 py-4">
          <h2 className="font-serif text-lg font-semibold text-[var(--wb-ink)]">Detailed breakdown</h2>
          <p className="text-xs text-[var(--wb-muted)]">Showing up to 100 top rows from live records.</p>
        </div>
        <div className="overflow-x-auto rounded-b-2xl">
          <table className="w-full border-collapse text-left text-xs sm:text-sm">
            <thead>
              <tr className="border-b border-[var(--wb-line)] bg-[var(--wb-surface-muted)]">
                {tableHead.map((h) => (
                  <th key={h} scope="col" className="whitespace-nowrap px-4 py-3 font-mono text-[10px] uppercase tracking-wider text-[var(--wb-muted)]">{h}</th>
                ))}
              </tr>
            </thead>
            <tbody>
              {tableRows.length === 0 ? (
                <tr>
                  <td colSpan={tableHead.length} className="px-5 py-10 text-center text-sm text-[var(--wb-muted)]">No records found.</td>
                </tr>
              ) : (
                tableRows.map((r, i) => (
                  <tr key={i} className="border-b border-[var(--wb-line)] last:border-0 hover:bg-[var(--wb-surface-soft)]">
                    {r.map((cell, ci) => (
                      <td key={ci} className={ci === 0 ? 'max-w-md px-4 py-3 font-medium text-[var(--wb-ink)] [overflow-wrap:anywhere]' : 'whitespace-nowrap px-4 py-3 text-[var(--wb-ink-soft)]'}>{cell}</td>
                    ))}
                  </tr>
                ))
              )}
            </tbody>
          </table>
        </div>
      </section>
    </div>
  );
}
