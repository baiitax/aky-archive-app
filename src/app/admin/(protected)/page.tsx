import type { Metadata } from 'next';
import Link from 'next/link';
import {
  LuFolderKanban,
  LuChartBar,
  LuLandmark,
  LuMegaphone,
  LuNewspaper,
  LuImages,
  LuVideo,
  LuUsers,
  LuMapPin,
  LuArrowUpRight,
  LuPlus,
  LuMessageSquare,
} from 'react-icons/lu';
import { requireAdminPage, nowMs, sval, snullable } from '@/lib/admin/server-helpers';
import { roleHasPermission } from '@/lib/auth/permissions';
import { EChartsBox } from '@/components/charts/echarts-box';
import { legacyTimeAgo, formatAdminDateTime } from '@/lib/text';
import type { SupabaseClient } from '@supabase/supabase-js';

export const dynamic = 'force-dynamic';

export const metadata: Metadata = {
  title: 'Dashboard',
};

function formatMonthDayLabel(date: Date): string {
  const months = ['Jan', 'Feb', 'Mar', 'Apr', 'May', 'Jun', 'Jul', 'Aug', 'Sep', 'Oct', 'Nov', 'Dec'];
  const m = months[date.getUTCMonth()];
  const d = String(date.getUTCDate()).padStart(2, '0');
  return `${m} ${d}`;
}

async function countRows(client: SupabaseClient, table: string, softDelete: boolean): Promise<number> {
  try {
    let q = client.from(table).select('id', { count: 'exact', head: true });
    if (softDelete) q = q.is('deleted_at', null);
    const { count, error } = await q;
    if (error) return 0;
    return count ?? 0;
  } catch {
    return 0;
  }
}

export default async function AdminDashboardPage() {
  const ctx = await requireAdminPage();
  const { supabase } = ctx;
  const canSeeMessages = roleHasPermission(ctx.role, 'messages.moderate');
  const canWrite = roleHasPermission(ctx.role, 'content.create');
  const canManageUsers = roleHasPermission(ctx.role, 'users.manage');

  const [
    projectsCount,
    usersOrVisitCount,
    visitsCount,
    galleryCount,
    videosCount,
    meetingsCount,
    pressCount,
    newsCount,
  ] = await Promise.all([
    countRows(supabase, 'projects', true),
    countRows(supabase, canManageUsers ? 'profiles' : 'governor_visitations', !canManageUsers),
    countRows(supabase, 'page_visits', false),
    countRows(supabase, 'governors_gallery', true),
    countRows(supabase, 'video_gallery', true),
    countRows(supabase, 'council_meetings', true),
    countRows(supabase, 'press_releases', true),
    countRows(supabase, 'news_articles', true),
  ]);

  const kpis = [
    { title: 'Projects', count: projectsCount, href: '/admin/projects', Icon: LuFolderKanban, note: 'Total projects in archive' },
    { title: 'Page visits logged', count: visitsCount, href: '/admin/analytics/page-visits', Icon: LuChartBar, note: 'Recorded entries in page_visits' },
    { title: 'Council meetings', count: meetingsCount, href: '/admin/council-meetings', Icon: LuLandmark, note: 'Council sitting records' },
    { title: 'Press releases', count: pressCount, href: '/admin/press-releases', Icon: LuMegaphone, note: 'Official statements' },
    { title: 'News articles', count: newsCount, href: '/admin/news', Icon: LuNewspaper, note: 'Articles on record' },
    { title: 'Gallery photos', count: galleryCount, href: '/admin/governors-gallery', Icon: LuImages, note: 'Archive photo items' },
    { title: 'Video gallery', count: videosCount, href: '/admin/video-gallery', Icon: LuVideo, note: 'Video archive items' },
    canManageUsers
      ? { title: 'Team accounts', count: usersOrVisitCount, href: '/admin/users', Icon: LuUsers, note: 'User profiles (super admin view)' }
      : { title: 'Visitations', count: usersOrVisitCount, href: '/admin/governor-visitations', Icon: LuMapPin, note: 'Official visitation records' },
  ];

  const tNow = nowMs();
  const dayMs = 86_400_000;
  const startMs = tNow - 6 * dayMs;
  const dayKeys: string[] = [];
  const dayLabels: string[] = [];
  for (let i = 0; i < 7; i++) {
    const d = new Date(startMs + i * dayMs);
    dayKeys.push(d.toISOString().slice(0, 10));
    dayLabels.push(formatMonthDayLabel(d));
  }
  const startIso = `${dayKeys[0]}T00:00:00Z`;

  async function fetchCreatedDates(table: string, col: string, isTimestamp: boolean): Promise<string[]> {
    try {
      let q = supabase.from(table).select(col).is('deleted_at', null);
      q = isTimestamp ? q.gte(col, startIso) : q.gte(col, dayKeys[0]).lte(col, dayKeys[dayKeys.length - 1]);
      const { data, error } = await q.limit(2000);
      if (error || !data) return [];
      return (data as unknown as Record<string, unknown>[]).map((r) => sval(r[col]).slice(0, 10)).filter(Boolean);
    } catch {
      return [];
    }
  }

  const [projDates, newsDates, meetingDates, releaseDates] = await Promise.all([
    fetchCreatedDates('projects', 'created_at', true),
    fetchCreatedDates('news_articles', 'created_at', true),
    fetchCreatedDates('council_meetings', 'date', false),
    fetchCreatedDates('press_releases', 'release_date', false),
  ]);

  function countByDay(dates: string[]): number[] {
    return dayKeys.map((k) => dates.filter((d) => d === k).length);
  }

  const creationTotals = [projDates, newsDates, meetingDates, releaseDates].flat().length;
  const contentOption: Record<string, unknown> = {
    tooltip: { trigger: 'axis', axisPointer: { type: 'shadow' } },
    legend: { data: ['Projects', 'News', 'Meetings', 'Press releases'], top: 'bottom', textStyle: { fontSize: 11 } },
    grid: { left: '2%', right: '4%', bottom: '15%', top: '8%', containLabel: true },
    xAxis: { type: 'category', data: dayLabels, axisLabel: { fontSize: 11 } },
    yAxis: { type: 'value', minInterval: 1, axisLabel: { fontSize: 11 } },
    series: [
      { name: 'Projects', type: 'bar', stack: 'total', data: countByDay(projDates), itemStyle: { color: '#0B4D32' } },
      { name: 'News', type: 'bar', stack: 'total', data: countByDay(newsDates), itemStyle: { color: '#C49B47' } },
      { name: 'Meetings', type: 'bar', stack: 'total', data: countByDay(meetingDates), itemStyle: { color: '#4E7D67' } },
      { name: 'Press releases', type: 'bar', stack: 'total', data: countByDay(releaseDates), itemStyle: { color: '#7C8B82' } },
    ],
  };

  // Latest content items across main tables (real rows only)
  const activitySources = [
    { table: 'projects', type: 'Project', dateCol: 'created_at', linkBase: '/admin/projects', mode: 'edit' },
    { table: 'council_meetings', type: 'Council meeting', dateCol: 'date', linkBase: '/admin/council-meetings', mode: 'view' },
    { table: 'news_articles', type: 'News', dateCol: 'created_at', linkBase: '/admin/news', mode: 'edit' },
    { table: 'press_releases', type: 'Press release', dateCol: 'release_date', linkBase: '/admin/press-releases', mode: 'view' },
    { table: 'governors_gallery', type: 'Photo', dateCol: 'created_at', linkBase: '/admin/governors-gallery', mode: 'edit' },
  ] as const;

  const activityResults = await Promise.all(
    activitySources.map(async (src) => {
      try {
        const { data, error } = await supabase
          .from(src.table)
          .select(`id, title, ${src.dateCol}`)
          .is('deleted_at', null)
          .order(src.dateCol, { ascending: false })
          .limit(5);
        if (error || !data) return [];
        return (data as unknown as Record<string, unknown>[]).map((r) => ({
          id: sval(r.id),
          title: sval(r.title),
          created_at: sval(r[src.dateCol]),
          type: src.type,
          href:
            src.mode === 'view'
              ? `${src.linkBase}/${sval(r.id)}`
              : `${src.linkBase}/${sval(r.id)}/edit`,
        }));
      } catch {
        return [];
      }
    })
  );
  const activities = activityResults
    .flat()
    .sort((a, b) => (b.created_at || '').localeCompare(a.created_at || ''))
    .slice(0, 6);

  async function fetchTopViewed(table: string, limit = 5): Promise<{ titles: string[]; views: number[] }> {
    try {
      const { data, error } = await supabase
        .from(table)
        .select('title, views')
        .is('deleted_at', null)
        .order('views', { ascending: false })
        .limit(limit);
      if (error || !data) return { titles: [], views: [] };
      const rows = data as unknown as Record<string, unknown>[];
      return {
        titles: rows.map((r) => sval(r.title)).filter(Boolean),
        views: rows.map((r) => Number(r.views ?? 0) || 0),
      };
    } catch {
      return { titles: [], views: [] };
    }
  }

  const topProjects = await fetchTopViewed('projects', 5);
  const hasTopProjectViews = topProjects.views.some((v) => v > 0);
  const topProjectsOption: Record<string, unknown> = {
    tooltip: { trigger: 'axis' },
    grid: { left: '3%', right: '6%', bottom: '4%', top: '6%', containLabel: true },
    xAxis: { type: 'value', boundaryGap: [0, 0.01] },
    yAxis: { type: 'category', data: [...topProjects.titles].reverse(), axisLabel: { fontSize: 10, width: 130, overflow: 'truncate' } },
    series: [
      {
        name: 'Views',
        type: 'bar',
        data: [...topProjects.views].reverse(),
        itemStyle: { color: '#0B4D32', borderRadius: [0, 5, 5, 0] },
      },
    ],
  };

  // Moderation snapshot
  let unreadCount = 0;
  let pendingComments = 0;
  let latestMessages: { id: string; subject: string; name: string; created_at: string; status: string }[] = [];
  if (canSeeMessages) {
    try {
      const [unreadRes, commRes, msgData] = await Promise.all([
        supabase.from('contact_messages').select('id', { count: 'exact', head: true }).eq('status', 'new'),
        supabase.from('comments').select('id', { count: 'exact', head: true }).eq('status', 'pending'),
        supabase.from('contact_messages').select('id, name, subject, created_at, status').order('created_at', { ascending: false }).limit(4),
      ]);
      unreadCount = unreadRes.count ?? 0;
      pendingComments = commRes.count ?? 0;
      latestMessages = (msgData.data ?? []).map((m) => {
        const r = m as Record<string, unknown>;
        return {
          id: sval(r.id),
          subject: snullable(r.subject) || '(No subject)',
          name: sval(r.name),
          created_at: sval(r.created_at),
          status: sval(r.status),
        };
      });
    } catch {
      latestMessages = [];
    }
  }

  const shortcuts = [
    canWrite ? { href: '/admin/projects/new', label: 'New project', desc: 'Add an archive project record' } : null,
    canWrite ? { href: '/admin/press-releases/new', label: 'New press release', desc: 'Publish an official statement' } : null,
    canWrite ? { href: '/admin/news/new', label: 'New news article', desc: 'Write a news or governance story' } : null,
    canSeeMessages ? { href: '/admin/comments?status=pending', label: 'Review pending comments', desc: `${pendingComments.toLocaleString()} awaiting moderation` } : null,
    !canWrite && !canSeeMessages ? { href: '/admin/projects', label: 'Browse archive records', desc: 'Search and review projects, news, and meetings' } : null,
    { href: '/admin/analytics', label: 'Open analytics reports', desc: 'Page visits logged and engagement reports' },
  ].filter((s): s is { href: string; label: string; desc: string } => Boolean(s));

  return (
    <div className="space-y-5">
      {/* Welcome / context bar */}
      <div className="flex flex-col justify-between gap-4 rounded-2xl bg-[#0B4D32] p-5 text-white sm:flex-row sm:items-center sm:p-7">
        <div>
          <p className="font-mono text-[10px] font-semibold uppercase tracking-[0.18em] text-emerald-100">AKY Archive Workbench</p>
          <h1 className="mt-1.5 font-serif text-2xl font-semibold tracking-tight sm:text-3xl">Archive overview</h1>
          <p className="mt-1.5 max-w-xl text-xs leading-relaxed text-emerald-50/90 sm:text-sm">
            Signed in as <span className="font-semibold text-white">{ctx.profile?.full_name || ctx.profile?.username || ctx.role}</span> · Role: <span className="font-mono text-xs text-emerald-100">{ctx.role}</span>
          </p>
        </div>
        <div className="flex flex-wrap items-center gap-2">
          <Link href="/" target="_blank" rel="noopener noreferrer" className="inline-flex min-h-[40px] items-center gap-1.5 rounded-xl border border-white/30 px-3.5 text-xs font-semibold text-white hover:bg-white/10">
            View public site <LuArrowUpRight className="h-3.5 w-3.5" />
          </Link>
          {canWrite ? (
            <Link href="/admin/projects/new" className="inline-flex min-h-[40px] items-center gap-1.5 rounded-xl bg-white px-3.5 text-xs font-semibold text-[#0B4D32] hover:bg-emerald-50">
              <LuPlus className="h-3.5 w-3.5" /> New record
            </Link>
          ) : null}
        </div>
      </div>

      {/* KPI Grid — real counts from DB */}
      <div className="grid grid-cols-2 gap-3 sm:gap-4 xl:grid-cols-4">
        {kpis.map((k) => (
          <Link
            key={k.title}
            href={k.href}
            className="group rounded-2xl border border-[var(--wb-line)] bg-[var(--wb-surface)] p-4 transition-colors hover:border-[#0B4D32]/40 sm:p-5"
          >
            <div className="flex items-start justify-between gap-2">
              <span className="flex h-9 w-9 items-center justify-center rounded-xl bg-[#E8F3EE] text-[#0B4D32] dark:bg-emerald-500/15 dark:text-emerald-300">
                <k.Icon className="h-4.5 w-4.5" aria-hidden="true" />
              </span>
              <LuArrowUpRight className="h-4 w-4 text-[var(--wb-muted)] opacity-0 transition-opacity group-hover:opacity-100" aria-hidden="true" />
            </div>
            <p className="mt-3 font-serif text-2xl font-semibold text-[var(--wb-ink)] tabular sm:text-3xl">{k.count.toLocaleString('en-NG')}</p>
            <p className="mt-1 text-xs font-semibold text-[var(--wb-ink-soft)] sm:text-sm">{k.title}</p>
            <p className="mt-0.5 hidden text-[11px] text-[var(--wb-muted)] sm:block">{k.note}</p>
          </Link>
        ))}
      </div>

      {/* Charts */}
      <div className="grid grid-cols-1 gap-4 lg:grid-cols-12">
        <section className="rounded-2xl border border-[var(--wb-line)] bg-[var(--wb-surface)] p-4 sm:p-5 lg:col-span-7">
          <div className="flex flex-wrap items-baseline justify-between gap-2">
            <h2 className="font-serif text-lg font-semibold text-[var(--wb-ink)]">Content activity — last 7 days</h2>
            <span className="font-mono text-xs text-[var(--wb-muted)]">{creationTotals} items</span>
          </div>
          <div className="mt-4">
            <EChartsBox
              option={contentOption}
              height={280}
              emptyMessage={creationTotals === 0 ? 'No new content or dated meetings in the last 7 days.' : undefined}
            />
          </div>
        </section>

        <section className="rounded-2xl border border-[var(--wb-line)] bg-[var(--wb-surface)] p-4 sm:p-5 lg:col-span-5">
          <div className="flex flex-wrap items-baseline justify-between gap-2">
            <h2 className="font-serif text-lg font-semibold text-[var(--wb-ink)]">Most viewed projects</h2>
            <Link href="/admin/analytics/projects" className="text-xs font-semibold text-[#0B4D32] hover:underline dark:text-emerald-300">Report</Link>
          </div>
          <div className="mt-4">
            <EChartsBox
              option={topProjectsOption}
              height={280}
              truncateLabelsLength={28}
              emptyMessage={hasTopProjectViews ? undefined : 'No project page views have been recorded yet. View counters start at zero until logged.'}
            />
          </div>
        </section>
      </div>

      {/* Activity, shortcuts & inbox */}
      <div className={`grid grid-cols-1 gap-4 ${canSeeMessages ? 'lg:grid-cols-12' : 'lg:grid-cols-2'}`}>
        <section className={`rounded-2xl border border-[var(--wb-line)] bg-[var(--wb-surface)] p-4 sm:p-5 ${canSeeMessages ? 'lg:col-span-5' : ''}`}>
          <div className="flex items-center justify-between gap-2">
            <h2 className="font-serif text-lg font-semibold text-[var(--wb-ink)]">Latest content</h2>
            <span className="font-mono text-[10px] uppercase tracking-wider text-[var(--wb-muted)]">Recent 6</span>
          </div>
          {activities.length === 0 ? (
            <p className="mt-4 rounded-xl border border-dashed border-[var(--wb-line-strong)] p-6 text-center text-xs text-[var(--wb-muted)]">No content records have been added yet.</p>
          ) : (
            <ul className="mt-3 divide-y divide-[var(--wb-line)]">
              {activities.map((a) => (
                <li key={`${a.type}-${a.id}`} className="py-2.5">
                  <Link href={a.href} className="block group">
                    <div className="flex items-center justify-between gap-2">
                      <span className="rounded-md bg-[var(--wb-surface-muted)] px-2 py-0.5 font-mono text-[10px] font-semibold uppercase tracking-wide text-[var(--wb-ink-soft)]">{a.type}</span>
                      <span className="text-[11px] text-[var(--wb-muted)]">{legacyTimeAgo(a.created_at) || formatAdminDateTime(a.created_at)}</span>
                    </div>
                    <p className="mt-1 text-sm font-medium text-[var(--wb-ink)] group-hover:text-[#0B4D32] [overflow-wrap:anywhere]">{a.title}</p>
                  </Link>
                </li>
              ))}
            </ul>
          )}
        </section>

        <section className={`rounded-2xl border border-[var(--wb-line)] bg-[var(--wb-surface)] p-4 sm:p-5 ${canSeeMessages ? 'lg:col-span-3' : ''}`}>
          <h2 className="font-serif text-lg font-semibold text-[var(--wb-ink)]">Quick actions</h2>
          <div className="mt-3 space-y-2">
            {shortcuts.map((s) => (
              <Link key={s.href} href={s.href} className="flex items-start justify-between gap-2 rounded-xl border border-[var(--wb-line)] px-3.5 py-2.5 hover:border-[#0B4D32]/50">
                <div>
                  <p className="text-xs font-semibold text-[var(--wb-ink)]">{s.label}</p>
                  <p className="mt-0.5 text-[11px] text-[var(--wb-muted)]">{s.desc}</p>
                </div>
                <LuArrowUpRight className="mt-0.5 h-3.5 w-3.5 shrink-0 text-[#0B4D32] dark:text-emerald-300" />
              </Link>
            ))}
          </div>
        </section>

        {canSeeMessages ? (
          <section className="rounded-2xl border border-[var(--wb-line)] bg-[var(--wb-surface)] p-4 sm:p-5 lg:col-span-4">
            <div className="flex items-center justify-between gap-2">
              <h2 className="flex items-center gap-2 font-serif text-lg font-semibold text-[var(--wb-ink)]">
                <LuMessageSquare className="h-4 w-4 text-[#0B4D32] dark:text-emerald-300" /> Inbox
              </h2>
              <Link href="/admin/contact-messages" className="text-xs font-semibold text-[#0B4D32] hover:underline dark:text-emerald-300">
                {unreadCount} new · View all
              </Link>
            </div>
            {latestMessages.length === 0 ? (
              <p className="mt-4 rounded-xl border border-dashed border-[var(--wb-line-strong)] p-6 text-center text-xs text-[var(--wb-muted)]">No contact messages have been received yet.</p>
            ) : (
              <ul className="mt-3 space-y-2">
                {latestMessages.map((m) => (
                  <li key={m.id}>
                    <Link href={`/admin/contact-messages/${m.id}`} className="block rounded-xl border border-[var(--wb-line)] px-3 py-2.5 hover:border-[#0B4D32]/40">
                      <div className="flex items-center justify-between gap-2">
                        <span className="truncate text-xs font-semibold text-[var(--wb-ink)]">{m.name || 'Sender'}</span>
                        <span className="shrink-0 text-[10px] text-[var(--wb-muted)]">{legacyTimeAgo(m.created_at)}</span>
                      </div>
                      {/* Citizen strings strictly JSX text */}
                      <p className="mt-1 truncate text-xs text-[var(--wb-muted)]">{m.subject}</p>
                    </Link>
                  </li>
                ))}
              </ul>
            )}
          </section>
        ) : null}
      </div>
    </div>
  );
}
