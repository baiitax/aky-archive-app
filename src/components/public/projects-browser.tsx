'use client';

import { useEffect, useMemo, useRef, useState } from 'react';
import Link from 'next/link';
import { usePathname } from 'next/navigation';
import * as Dialog from '@radix-ui/react-dialog';
import {
  LuSearch, LuSlidersHorizontal, LuLayoutGrid, LuTable, LuX, LuArrowUp, LuArrowDown,
  LuChevronLeft, LuChevronRight, LuChartBar, LuChevronUp, LuArrowUpDown,
} from 'react-icons/lu';
import { EChartsBox, type ChartEventParam } from '@/components/charts/echarts-box';
import { StatusPill, ArchiveVisual, EmptyArchiveState } from '@/components/ui/display';
import { useTheme } from '@/components/providers/theme-provider';
import { formatShortDate } from '@/lib/text';

export interface ProjectBrowserItem {
  slug: string;
  title: string;
  ministry: string | null;
  category: string | null;
  status: string;
  progress: number;
  createdAt: string;
  updatedAt: string;
  legacyId: number | null;
  imageUrl: string | null;
  imageW: number | null;
  imageH: number | null;
  summary: string;
}

export interface ProjectFilterState {
  q: string;
  ministry: string;
  category: string;
  status: string;
  sort: 'latest' | 'progress' | 'title';
  view: 'grid' | 'table';
  page: number;
}

interface Props {
  items: ProjectBrowserItem[];
  categories: string[];
  ministries: string[];
  statuses: string[];
  initial: ProjectFilterState;
}

const PAGE_SIZE_GRID = 12;
const PAGE_SIZE_TABLE = 15;

export function ProjectsBrowser({ items, categories, ministries, statuses, initial }: Props) {
  const pathname = usePathname() || '/projects';
  const { theme } = useTheme();
  const isDark = theme === 'dark';

  const [state, setState] = useState<ProjectFilterState>(initial);
  const [searchDraft, setSearchDraft] = useState(initial.q);
  const [sheetOpen, setSheetOpen] = useState(false);
  const [chartsOpen, setChartsOpen] = useState(true);

  // History discipline:
  // - explicit filter/sort/view/page commits -> pushState
  // - debounced searchDraft typing            -> replaceState
  // - first mount & popstate restore          -> never pushState (never clobber initial URL)
  const historyModeRef = useRef<'push' | 'replace' | 'silent'>('silent');
  const didMountUrlSyncRef = useRef(false);
  const lastSyncedUrlRef = useRef('');
  const didMountDraftRef = useRef(false);

  useEffect(() => {
    const buildNextUrl = (st: ProjectFilterState) => {
      const params = new URLSearchParams();
      if (st.q) params.set('q', st.q);
      if (st.ministry) params.set('ministry', st.ministry);
      if (st.category) params.set('category', st.category);
      if (st.status) params.set('status', st.status);
      if (st.sort !== 'latest') params.set('sort', st.sort);
      if (st.view !== 'grid') params.set('view', st.view);
      if (st.page > 1) params.set('page', String(st.page));
      const qs = params.toString();
      return { url: qs ? `${pathname}?${qs}` : pathname, search: qs ? `?${qs}` : '' };
    };

    // Populate lastSyncedUrlRef on mount WITHOUT touching browser URL
    if (!didMountUrlSyncRef.current) {
      didMountUrlSyncRef.current = true;
      lastSyncedUrlRef.current = window.location.pathname + window.location.search;
      return;
    }

    const { url: nextUrl, search } = buildNextUrl(state);
    const mode = historyModeRef.current;
    if (nextUrl !== window.location.pathname + window.location.search) {
      if (mode === 'push') {
        window.history.pushState(window.history.state, '', nextUrl);
      } else if (mode === 'replace') {
        window.history.replaceState(window.history.state, '', nextUrl);
      }
    }
    lastSyncedUrlRef.current = nextUrl;
    historyModeRef.current = 'silent';
    window.dispatchEvent(new CustomEvent('aky:projects-url-sync', { detail: { search, mode } }));
  }, [state, pathname]);

  useEffect(() => {
    const onPop = () => {
      const sp = new URLSearchParams(window.location.search);
      const q = sp.get('q') || sp.get('search') || '';
      const s = sp.get('sort');
      const v = sp.get('view');
      const next: ProjectFilterState = {
        q,
        ministry: sp.get('ministry') || '',
        category: sp.get('category') || '',
        status: sp.get('status') || '',
        sort: s === 'progress' || s === 'title' ? s : 'latest',
        view: v === 'table' ? 'table' : 'grid',
        page: Math.max(1, Number(sp.get('page') || 1) || 1),
      };
      historyModeRef.current = 'silent';
      lastSyncedUrlRef.current = window.location.pathname + window.location.search;
      setState(next);
      setSearchDraft(q);
    };
    window.addEventListener('popstate', onPop);
    return () => window.removeEventListener('popstate', onPop);
  }, []);

  // Debounced search input -> state (replaceState ONLY for typing)
  useEffect(() => {
    if (!didMountDraftRef.current) {
      didMountDraftRef.current = true;
      return;
    }
    const timer = setTimeout(() => {
      historyModeRef.current = 'replace';
      setState((prev) => (prev.q === searchDraft.trim() ? prev : { ...prev, q: searchDraft.trim(), page: 1 }));
    }, 200);
    return () => clearTimeout(timer);
  }, [searchDraft]);

  const patch = (p: Partial<ProjectFilterState>) => {
    historyModeRef.current = 'push';
    setState((prev) => ({ ...prev, ...p, page: p.page ?? 1 }));
  };

  const filtered = useMemo(() => {
    const ql = state.q.trim().toLowerCase();
    const list = items.filter((p) => {
      if (state.status && p.status !== state.status) return false;
      if (state.category && (p.category || '') !== state.category) return false;
      if (state.ministry && (p.ministry || '') !== state.ministry) return false;
      if (ql) {
        const hay = `${p.title} ${p.ministry || ''} ${p.category || ''} ${p.summary}`.toLowerCase();
        if (!hay.includes(ql)) return false;
      }
      return true;
    });

    const statusRank: Record<string, number> = { Completed: 3, 'In Progress': 2, Ongoing: 2, 'Not Started': 1 };
    const sorted = [...list];
    if (state.sort === 'title') {
      sorted.sort((a, b) => a.title.localeCompare(b.title, undefined, { sensitivity: 'base' }));
    } else if (state.sort === 'progress') {
      sorted.sort(
        (a, b) =>
          b.progress - a.progress ||
          (statusRank[b.status] || 0) - (statusRank[a.status] || 0) ||
          a.title.localeCompare(b.title)
      );
    } else {
      sorted.sort((a, b) => String(b.createdAt || b.updatedAt).localeCompare(String(a.createdAt || a.updatedAt)));
    }
    return sorted;
  }, [items, state.q, state.ministry, state.category, state.status, state.sort]);

  const perPage = state.view === 'table' ? PAGE_SIZE_TABLE : PAGE_SIZE_GRID;
  const totalPages = Math.max(1, Math.ceil(filtered.length / perPage));
  const safePage = Math.min(state.page, totalPages);
  const pageItems = filtered.slice((safePage - 1) * perPage, safePage * perPage);

  const activeFilters: { key: string; label: string }[] = [];
  if (state.q) activeFilters.push({ key: 'q', label: `“${state.q}”` });
  if (state.ministry) activeFilters.push({ key: 'ministry', label: state.ministry });
  if (state.category) activeFilters.push({ key: 'category', label: state.category });
  if (state.status) activeFilters.push({ key: 'status', label: state.status });

  const clearFilter = (key: string) => {
    historyModeRef.current = 'push';
    if (key === 'q') {
      setState((s) => ({ ...s, q: '', page: 1 }));
      setSearchDraft('');
    } else if (key === 'ministry') {
      setState((s) => ({ ...s, ministry: '', page: 1 }));
    } else if (key === 'category') {
      setState((s) => ({ ...s, category: '', page: 1 }));
    } else if (key === 'status') {
      setState((s) => ({ ...s, status: '', page: 1 }));
    }
  };
  const activeCount = activeFilters.length;

  const resetAll = () => {
    historyModeRef.current = 'push';
    setSearchDraft('');
    setState((s) => ({ ...s, q: '', ministry: '', category: '', status: '', page: 1 }));
  };

  // Chart datasets computed from ALL published items (so charts act as global cross-filter instruments)
  const statusData = useMemo(() => {
    return statuses.map((s) => ({
      name: s,
      value: items.filter((p) => p.status === s).length,
    }));
  }, [items, statuses]);

  const ministryData = useMemo(() => {
    const counts = new Map<string, number>();
    for (const p of items) {
      const key = p.ministry && p.ministry.trim() ? p.ministry.trim() : null;
      if (key) counts.set(key, (counts.get(key) || 0) + 1);
    }
    return [...counts.entries()]
      .map(([name, count]) => ({ name, count }))
      .sort((a, b) => b.count - a.count)
      .slice(0, 8)
      .reverse();
  }, [items]);

  const axisText = isDark ? '#E2E8F0' : '#0F172A';
  const subText = isDark ? '#CBD5E1' : '#475569';

  const statusOption = useMemo(
    () => ({
      tooltip: { trigger: 'item', confine: true, textStyle: { fontSize: 12 } },
      legend: {
        bottom: 0,
        type: 'scroll',
        textStyle: { color: subText, fontSize: 11 },
        itemWidth: 10,
        itemHeight: 10,
      },
      series: [
        {
          type: 'pie',
          radius: ['56%', '78%'],
          center: ['50%', '43%'],
          avoidLabelOverlap: true,
          itemStyle: { borderColor: isDark ? '#111827' : '#FFFFFF', borderWidth: 3, borderRadius: 6 },
          label: { show: false },
          emphasis: { scaleSize: 4 },
          data: statusData.map((d) => ({
            name: d.name,
            value: d.value,
            itemStyle: {
              color: d.name === 'Completed' ? '#0B4D32' : d.name === 'In Progress' ? '#C49B47' : '#94A3B8',
              opacity: !state.status || state.status === d.name ? 1 : 0.3,
            },
          })),
        },
      ],
    }),
    [statusData, state.status, isDark, subText]
  );

  const ministryOption = useMemo(
    () => ({
      grid: { left: 4, right: 28, top: 8, bottom: 4, containLabel: true },
      tooltip: { trigger: 'axis', axisPointer: { type: 'shadow' }, confine: true, textStyle: { fontSize: 12 } },
      xAxis: { type: 'value', minInterval: 1, axisLabel: { color: subText, fontSize: 10 }, splitLine: { lineStyle: { color: isDark ? 'rgba(255,255,255,0.06)' : '#F1F5F9' } } },
      yAxis: {
        type: 'category',
        data: ministryData.map((m) => m.name),
        axisLine: { show: false },
        axisTick: { show: false },
        axisLabel: { color: axisText, fontSize: 11, width: 150, overflow: 'truncate' },
      },
      series: [
        {
          type: 'bar',
          barWidth: 14,
          itemStyle: { borderRadius: [0, 6, 6, 0] },
          label: { show: true, position: 'right', color: subText, fontSize: 11, fontFamily: 'monospace' },
          data: ministryData.map((m) => ({
            name: m.name,
            value: m.count,
            itemStyle: {
              color: !state.ministry || state.ministry === m.name ? '#0B4D32' : '#A7C4B5',
            },
          })),
        },
      ],
    }),
    [ministryData, state.ministry, isDark, axisText, subText]
  );

  const filteredInProgress = filtered.filter((p) => p.status === 'In Progress' || p.status === 'Ongoing').length;
  const filteredCompleted = filtered.filter((p) => p.status === 'Completed').length;

  return (
    <div className="space-y-8">
      {/* KPI summary row (computed live from real filter results — zero fake trends) */}
      <div className="grid grid-cols-2 gap-3 lg:grid-cols-4">
        {[
          { label: 'Matching Projects', val: filtered.length, note: `of ${items.length} published` },
          { label: 'In Progress', val: filteredInProgress, note: 'in current view' },
          { label: 'Completed', val: filteredCompleted, note: 'in current view' },
          { label: 'Statuses Shown', val: new Set(filtered.map((p) => p.status)).size, note: 'distinct statuses' },
        ].map((k) => (
          <div key={k.label} className="rounded-xl border border-line bg-surface p-4">
            <p className="font-mono text-[10px] font-medium uppercase tracking-[0.12em] text-muted">{k.label}</p>
            <p className="mt-1.5 font-serif text-2xl font-semibold text-ink tabular sm:text-3xl">{k.val}</p>
            <p className="mt-0.5 text-xs text-muted">{k.note}</p>
          </div>
        ))}
      </div>

      {/* Cross-filtering ECharts panel */}
      <div className="rounded-2xl border border-line bg-surface">
        <div className="flex items-center justify-between border-b border-line px-5 py-3.5">
          <div className="flex items-center gap-2 text-sm font-semibold text-ink">
            <LuChartBar className="h-4 w-4 text-brand" aria-hidden="true" />
            <span>Cross-Filter by Status or Ministry</span>
          </div>
          <button
            type="button"
            onClick={() => setChartsOpen((v) => !v)}
            className="inline-flex min-h-[44px] items-center gap-1 rounded-lg px-2 text-xs font-medium text-muted hover:bg-surface-muted hover:text-ink"
            aria-expanded={chartsOpen}
          >
            {chartsOpen ? <LuChevronUp className="h-4 w-4" /> : <LuChevronDownIcon />}
            {chartsOpen ? 'Collapse' : 'Expand'}
          </button>
        </div>
        {chartsOpen ? (
          <div className="grid grid-cols-1 gap-6 p-5 lg:grid-cols-12 lg:p-6">
            <div className="min-w-0 lg:col-span-5">
              <p className="mb-2 font-mono text-xs uppercase tracking-wider text-muted">Status — click slice to filter</p>
              <EChartsBox
                option={statusOption}
                height={250}
                onEvents={{
                  click: (p: ChartEventParam) => {
                    if (p.name) patch({ status: state.status === p.name ? '' : String(p.name) });
                  },
                }}
              />
            </div>
            <div className="min-w-0 border-t border-line pt-5 lg:col-span-7 lg:border-t-0 lg:border-l lg:pt-0 lg:pl-6">
              <p className="mb-2 font-mono text-xs uppercase tracking-wider text-muted">Top Ministries by Project Count — click bar to filter</p>
              <EChartsBox
                option={ministryOption}
                height={250}
                onEvents={{
                  click: (p: ChartEventParam) => {
                    if (p.name) patch({ ministry: state.ministry === p.name ? '' : String(p.name) });
                  },
                }}
              />
            </div>
          </div>
        ) : null}
      </div>

      {/* Facet toolbar */}
      <div className="rounded-2xl border border-line bg-surface p-4 sm:p-5">
        <div className="flex flex-col gap-3 lg:flex-row lg:items-center lg:justify-between">
          <div className="relative min-w-0 flex-1">
            <LuSearch className="pointer-events-none absolute left-3.5 top-1/2 h-4 w-4 -translate-y-1/2 text-muted" aria-hidden="true" />
            <label htmlFor="proj-search" className="sr-only">Search projects</label>
            <input
              id="proj-search"
              type="search"
              value={searchDraft}
              onChange={(e) => setSearchDraft(e.target.value)}
              placeholder="Search project title, ministry, or category…"
              className="field-input !pl-10"
            />
          </div>

          {/* Desktop selects */}
          <div className="hidden items-center gap-2.5 md:flex md:flex-wrap lg:flex-nowrap">
            <label className="sr-only" htmlFor="f-ministry">Ministry</label>
            <select id="f-ministry" className="field-input w-auto max-w-[210px]" value={state.ministry} onChange={(e) => patch({ ministry: e.target.value })}>
              <option value="">All Ministries</option>
              {ministries.map((m) => (
                <option key={m} value={m}>{m}</option>
              ))}
            </select>
            <label className="sr-only" htmlFor="f-category">Category</label>
            <select id="f-category" className="field-input w-auto" value={state.category} onChange={(e) => patch({ category: e.target.value })}>
              <option value="">All Categories</option>
              {categories.map((c) => (
                <option key={c} value={c}>{c}</option>
              ))}
            </select>
            <label className="sr-only" htmlFor="f-status">Status</label>
            <select id="f-status" className="field-input w-auto" value={state.status} onChange={(e) => patch({ status: e.target.value })}>
              <option value="">All Statuses</option>
              {statuses.map((s) => (
                <option key={s} value={s}>{s}</option>
              ))}
            </select>
          </div>

          <div className="flex flex-wrap items-center justify-between gap-2 sm:justify-end">
            <button
              type="button"
              onClick={() => setSheetOpen(true)}
              className="btn-secondary !min-h-[44px] !py-2 text-xs md:hidden"
            >
              <LuSlidersHorizontal className="h-4 w-4" /> Filters
              {activeCount > 0 ? (
                <span className="ml-1 inline-flex h-5 min-w-5 items-center justify-center rounded-full bg-brand px-1 font-mono text-[10px] text-white">{activeCount}</span>
              ) : null}
            </button>

            <div className="flex items-center gap-2">
              <label htmlFor="sort-select" className="hidden text-xs font-medium text-muted sm:inline">Sort</label>
              <select
                id="sort-select"
                value={state.sort}
                onChange={(e) => patch({ sort: e.target.value as ProjectFilterState['sort'] })}
                className="field-input !min-h-[44px] w-auto !py-1.5 text-xs"
              >
                <option value="latest">Latest</option>
                <option value="progress">Progress</option>
                <option value="title">Title</option>
              </select>

              <div className="flex items-center rounded-lg border border-line-strong bg-surface-muted p-0.5" role="group" aria-label="View mode">
                <button
                  type="button"
                  onClick={() => patch({ view: 'grid' })}
                  aria-pressed={state.view === 'grid'}
                  className={`inline-flex h-11 w-11 min-h-[44px] min-w-[44px] items-center justify-center rounded-md ${state.view === 'grid' ? 'bg-surface text-brand shadow-xs' : 'text-muted hover:text-ink'}`}
                  aria-label="Grid view"
                >
                  <LuLayoutGrid className="h-4 w-4" />
                </button>
                <button
                  type="button"
                  onClick={() => patch({ view: 'table' })}
                  aria-pressed={state.view === 'table'}
                  className={`inline-flex h-11 w-11 min-h-[44px] min-w-[44px] items-center justify-center rounded-md ${state.view === 'table' ? 'bg-surface text-brand shadow-xs' : 'text-muted hover:text-ink'}`}
                  aria-label="Table view"
                >
                  <LuTable className="h-4 w-4" />
                </button>
              </div>
            </div>
          </div>
        </div>

        {/* Active filter chips */}
        <div className="mt-4 flex flex-wrap items-center gap-2">
          {activeCount > 0 ? (
            <>
              <span className="mr-1 font-mono text-xs text-muted tabular">{filtered.length} matching</span>
              {activeFilters.map((f) => (
                <button
                  key={f.key}
                  type="button"
                  onClick={() => clearFilter(f.key)}
                  className="inline-flex min-h-[44px] max-w-full items-center gap-1.5 rounded-full bg-brand-tint px-3 text-xs font-semibold text-brand hover:opacity-90"
                >
                  <span className="max-w-[180px] truncate sm:max-w-[280px]">{f.label}</span>
                  <LuX className="h-3.5 w-3.5 shrink-0" aria-hidden="true" />
                </button>
              ))}
              <button type="button" onClick={resetAll} className="min-h-[44px] px-2 text-xs font-semibold text-muted underline-offset-2 hover:text-ink hover:underline">
                Reset all
              </button>
            </>
          ) : (
            <p className="text-xs text-muted">
              Showing all <span className="font-mono font-semibold text-ink tabular">{items.length}</span> published projects · {categories.length} sectors
            </p>
          )}
        </div>
      </div>

      {/* Results */}
      {pageItems.length === 0 ? (
        <EmptyArchiveState
          icon={<LuSearch className="h-6 w-6" />}
          title={items.length === 0 ? 'No published projects yet' : 'No projects match these filters'}
          description={
            items.length === 0
              ? 'Published projects from the project tracker will appear here as they are added.'
              : 'Try clearing a ministry or status filter, or searching with a broader term.'
          }
          action={items.length > 0 ? <button type="button" onClick={resetAll} className="btn-primary">Clear Filters</button> : undefined}
        />
      ) : state.view === 'grid' ? (
        <div className="grid grid-cols-1 gap-6 sm:grid-cols-2 xl:grid-cols-3">
          {pageItems.map((p) => (
            <article key={p.slug} className="group flex min-w-0 flex-col overflow-hidden rounded-2xl border border-line bg-surface transition-colors hover:border-brand">
              <Link href={`/projects/${p.slug}`} className="block">
                <ArchiveVisual
                  src={p.imageUrl}
                  width={p.imageW}
                  height={p.imageH}
                  alt={p.title}
                  category={p.category}
                  reference={p.legacyId ? `PRJ-${p.legacyId}` : undefined}
                  aspectClass="aspect-[16/10]"
                />
              </Link>
              <div className="flex flex-1 flex-col p-5">
                <div className="flex flex-wrap items-center gap-2">
                  <StatusPill label={p.status} />
                  {p.category ? <span className="font-mono text-[11px] text-muted">{p.category}</span> : null}
                </div>
                <Link href={`/projects/${p.slug}`} className="mt-3 block">
                  <h3 className="font-serif text-xl font-semibold leading-snug text-ink transition-colors group-hover:text-brand break-words [overflow-wrap:anywhere] line-clamp-3">
                    {p.title}
                  </h3>
                </Link>
                {p.summary ? <p className="mt-2 text-sm leading-relaxed text-muted line-clamp-2">{p.summary}</p> : null}
                <div className="mt-auto pt-5">
                  {p.ministry ? <p className="mb-3 truncate text-xs font-medium text-muted" title={p.ministry}>{p.ministry}</p> : null}
                  <div className="h-1 w-full overflow-hidden rounded-full bg-surface-muted" title={`Recorded progress: ${p.progress}%`}>
                    <div className="h-full rounded-full bg-brand" style={{ width: `${Math.max(0, Math.min(100, p.progress))}%` }} />
                  </div>
                  <div className="mt-2 flex items-center justify-between text-[11px] text-muted">
                    <span>Recorded progress</span>
                    <span className="font-mono font-semibold text-ink tabular">{p.progress}%</span>
                  </div>
                </div>
              </div>
            </article>
          ))}
        </div>
      ) : (
        <>
          {/* Desktop dense sortable table with sticky title col */}
          <div className="wb-table-wrap hidden md:block">
            <table className="wb-table" style={{ minWidth: 900 }}>
              <thead>
                <tr>
                  <SortableTh label="Title" field="title" current={state.sort} onSort={(s) => patch({ sort: s })} sticky />
                  <SortableTh label="Category" onClickSort={() => patch({ category: '' })} />
                  <th scope="col">Ministry</th>
                  <th scope="col"><span className="inline-flex items-center gap-1">Status <LuArrowUpDown className="h-3 w-3" /></span></th>
                  <SortableTh label="Progress" field="progress" current={state.sort} onSort={(s) => patch({ sort: s })} />
                  <SortableTh label="Updated" field="latest" current={state.sort} onSort={(s) => patch({ sort: s })} />
                </tr>
              </thead>
              <tbody>
                {pageItems.map((p) => (
                  <tr key={p.slug}>
                    <td className="sticky left-0 z-10 max-w-[380px] bg-surface" style={{ boxShadow: '1px 0 0 var(--line)' }}>
                      <Link href={`/projects/${p.slug}`} className="block font-semibold text-ink hover:text-brand break-words">
                        {p.title}
                      </Link>
                      {p.legacyId ? <span className="mt-0.5 block font-mono text-[11px] text-muted">Ref. {p.legacyId}</span> : null}
                    </td>
                    <td className="whitespace-nowrap text-muted">{p.category || '—'}</td>
                    <td className="max-w-[240px] text-xs text-muted"><span className="line-clamp-2">{p.ministry || '—'}</span></td>
                    <td className="whitespace-nowrap"><StatusPill label={p.status} /></td>
                    <td className="font-mono text-xs tabular">{p.progress}%</td>
                    <td className="whitespace-nowrap font-mono text-xs text-muted tabular">{formatShortDate(p.updatedAt || p.createdAt)}</td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>

          {/* Mobile adaptation for table view: never horizontal scroll at 360px */}
          <div className="grid grid-cols-1 gap-4 md:hidden">
            {pageItems.map((p) => (
              <Link key={p.slug} href={`/projects/${p.slug}`} className="block rounded-2xl border border-line bg-surface p-4">
                <div className="flex items-center justify-between gap-2">
                  <span className="font-mono text-[11px] text-muted">{p.category || 'Project'}</span>
                  <StatusPill label={p.status} />
                </div>
                <h3 className="mt-2 font-serif text-lg font-semibold leading-snug text-ink break-words">{p.title}</h3>
                {p.ministry ? <p className="mt-2 text-xs text-muted">{p.ministry}</p> : null}
              </Link>
            ))}
          </div>
        </>
      )}

      {/* Pagination */}
      {totalPages > 1 ? (
        <nav className="flex flex-wrap items-center justify-between gap-3 pt-4" aria-label="Projects pagination">
          <p className="font-mono text-xs text-muted tabular">
            Page {safePage} of {totalPages} · {filtered.length} results
          </p>
          <div className="flex flex-wrap items-center gap-1.5">
            <button
              type="button"
              disabled={safePage <= 1}
              onClick={() => { historyModeRef.current = 'push'; setState((s) => ({ ...s, page: Math.max(1, safePage - 1) })); }}
              className="btn-secondary !min-h-[44px] !px-3"
              aria-label="Previous page"
            >
              <LuChevronLeft className="h-4 w-4" />
            </button>
            {Array.from({ length: totalPages }, (_, i) => i + 1)
              .filter((n) => n === 1 || n === totalPages || Math.abs(n - safePage) <= 1)
              .map((n, idx, arr) => (
                <span key={n} className="inline-flex items-center gap-1.5">
                  {idx > 0 && arr[idx - 1] !== n - 1 ? <span className="px-1 text-xs text-muted">…</span> : null}
                  <button
                    type="button"
                    onClick={() => { historyModeRef.current = 'push'; setState((s) => ({ ...s, page: n })); }}
                    aria-current={n === safePage ? 'page' : undefined}
                    className={`min-h-[44px] min-w-[44px] rounded-lg px-2.5 font-mono text-xs font-semibold tabular ${
                      n === safePage ? 'bg-brand text-white' : 'border border-line-strong bg-surface text-ink hover:bg-surface-muted'
                    }`}
                    style={n === safePage ? { backgroundColor: '#0B4D32', color: '#FFFFFF' } : undefined}
                  >
                    {n}
                  </button>
                </span>
              ))}
            <button
              type="button"
              disabled={safePage >= totalPages}
              onClick={() => { historyModeRef.current = 'push'; setState((s) => ({ ...s, page: Math.min(totalPages, safePage + 1) })); }}
              className="btn-secondary !min-h-[44px] !px-3"
              aria-label="Next page"
            >
              <LuChevronRight className="h-4 w-4" />
            </button>
          </div>
        </nav>
      ) : null}

      {/* Mobile filter bottom sheet */}
      <Dialog.Root open={sheetOpen} onOpenChange={setSheetOpen}>
        <Dialog.Portal>
          <Dialog.Overlay className="fixed inset-0 z-[110] bg-[#090D16]/55 md:hidden" />
          <Dialog.Content className="fixed inset-x-0 bottom-0 z-[115] max-h-[88dvh] overflow-y-auto rounded-t-2xl border-t border-line bg-surface p-5 shadow-2xl focus:outline-none md:hidden">
            <div className="flex items-center justify-between border-b border-line pb-3">
              <Dialog.Title className="font-serif text-xl font-semibold text-ink">Filter Projects</Dialog.Title>
              <Dialog.Close className="inline-flex h-10 w-10 items-center justify-center rounded-lg text-muted hover:bg-surface-muted" aria-label="Close filters">
                <LuX className="h-5 w-5" />
              </Dialog.Close>
            </div>
            <div className="mt-4 space-y-4">
              <div>
                <label htmlFor="m-ministry" className="field-label">Ministry</label>
                <select id="m-ministry" className="field-input" value={state.ministry} onChange={(e) => patch({ ministry: e.target.value })}>
                  <option value="">All Ministries</option>
                  {ministries.map((m) => <option key={m} value={m}>{m}</option>)}
                </select>
              </div>
              <div>
                <label htmlFor="m-category" className="field-label">Category</label>
                <select id="m-category" className="field-input" value={state.category} onChange={(e) => patch({ category: e.target.value })}>
                  <option value="">All Categories</option>
                  {categories.map((c) => <option key={c} value={c}>{c}</option>)}
                </select>
              </div>
              <div>
                <label htmlFor="m-status" className="field-label">Status</label>
                <select id="m-status" className="field-input" value={state.status} onChange={(e) => patch({ status: e.target.value })}>
                  <option value="">All Statuses</option>
                  {statuses.map((st) => <option key={st} value={st}>{st}</option>)}
                </select>
              </div>
            </div>
            <div className="mt-6 flex items-center justify-between gap-3 border-t border-line pt-4">
              <button type="button" onClick={resetAll} className="btn-secondary">Clear all</button>
              <Dialog.Close className="btn-primary">Show {filtered.length} projects</Dialog.Close>
            </div>
          </Dialog.Content>
        </Dialog.Portal>
      </Dialog.Root>
    </div>
  );
}

function LuChevronDownIcon() {
  return <LuChevronLeft className="h-4 w-4 -rotate-90" />;
}

function SortableTh({
  label,
  field,
  current,
  onSort,
  sticky,
  onClickSort,
}: {
  label: string;
  field?: 'title' | 'progress' | 'latest';
  current?: 'latest' | 'progress' | 'title';
  onSort?: (f: 'title' | 'progress' | 'latest') => void;
  sticky?: boolean;
  onClickSort?: () => void;
}) {
  const active = field && current === field;
  return (
    <th scope="col" className={sticky ? 'sticky left-0 z-20 bg-surface-muted' : undefined}>
      {field && onSort ? (
        <button type="button" onClick={() => onSort(field)} className="inline-flex min-h-[44px] items-center gap-1 text-inherit hover:text-brand">
          {label}
          {active ? (field === 'title' ? <LuArrowDown className="h-3 w-3" /> : <LuArrowUp className="h-3 w-3" />) : null}
        </button>
      ) : (
        <span onClick={onClickSort} className={onClickSort ? 'cursor-pointer' : undefined}>{label}</span>
      )}
    </th>
  );
}
