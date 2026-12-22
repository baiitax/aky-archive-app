import Link from 'next/link';
import type { Metadata } from 'next';
import { buildPageMetadata } from '@/lib/seo/metadata';
import { LuSearch, LuArrowUpRight, LuClock, LuCompass } from 'react-icons/lu';
import { runArchiveSearch, SEARCH_MODULES, type SearchModuleKey } from '@/lib/data/search';
import { getAllPublishedProjects, getAllPublishedNews, getAllPublishedPress, getAllPublishedCouncil } from '@/lib/data/public';
import { formatShortDate } from '@/lib/text';
import { EmptyArchiveState } from '@/components/ui/display';
import { TrackPageVisit } from '@/components/public/track-visit';
import ExecutivePageHeader from '@/components/public/ExecutivePageHeader';
import { defaultHeaderArtwork } from '@/lib/server/asset-presence';

export const dynamic = 'force-dynamic';

export const metadata: Metadata = buildPageMetadata({
  title: 'Search the Archive',
  description: 'Search across projects, news, press releases, Executive Council meetings, and governor visitations in the official Kano State digital archive.',
  path: '/search',
  robots: { index: false, follow: true },
});

function firstStr(v: string | string[] | undefined): string {
  return Array.isArray(v) ? v[0] ?? '' : v ?? '';
}

/** Splits plain text safely and wraps matches in React <mark> — zero innerHTML. */
function Highlight({ text, query }: { text: string; query: string }) {
  const q = query.trim();
  if (!q || !text) return <>{text}</>;
  const escaped = q.replace(/[.*+?^${}()|[\]\\]/g, '\\$&');
  const re = new RegExp(`(${escaped})`, 'gi');
  const parts = text.split(re);
  return (
    <>
      {parts.map((part, i) =>
        part.toLowerCase() === q.toLowerCase() ? (
          <mark key={i} className="rounded-[2px] bg-[#FCE7A6] px-0.5 font-medium text-[#0F172A]">
            {part}
          </mark>
        ) : (
          <span key={i}>{part}</span>
        )
      )}
    </>
  );
}

export default async function SearchPage({ searchParams }: { searchParams: Promise<Record<string, string | string[] | undefined>> }) {
  const sp = await searchParams;
  const q = firstStr(sp.q);
  const rawModule = firstStr(sp.module) || 'all';
  const validModule: SearchModuleKey | string = SEARCH_MODULES.some((m) => m.key === rawModule) ? rawModule : 'all';

  const result = await runArchiveSearch(q, validModule);
  const cleanQ = result.query;

  const [projCount, newsCount, pressCount, councilCount] = cleanQ
    ? [0, 0, 0, 0]
    : await Promise.all([
        getAllPublishedProjects().then((r) => r.length),
        getAllPublishedNews().then((r) => r.length),
        getAllPublishedPress().then((r) => r.length),
        getAllPublishedCouncil().then((r) => r.length),
      ]);

  const tabHref = (key: string) => {
    const params = new URLSearchParams();
    if (cleanQ) params.set('q', cleanQ);
    if (key !== 'all') params.set('module', key);
    const qs = params.toString();
    return qs ? `/search?${qs}` : '/search';
  };

  return (
    <>
      <TrackPageVisit slug="search" />

      <ExecutivePageHeader
        eyebrow="Full-Text Archive Search"
        title="Search the Archive"
        description="Search published projects, news stories, press releases, council meetings, and governor visitations in one place."
        breadcrumbs={[{ label: 'Home', href: '/' }, { label: 'Search the Archive' }]}
        count={cleanQ ? result.allTotal : projCount + newsCount + pressCount + councilCount}
        countLabel={cleanQ ? (result.allTotal === 1 ? 'matching record' : 'matching records') : 'indexed records'}
        backgroundImage={defaultHeaderArtwork()}
      />

      <div className="shell pt-8 pb-12 sm:pt-10 sm:pb-16">
      <form action="/search" method="get" role="search" className="flex max-w-3xl flex-col gap-3 sm:flex-row">
        {validModule !== 'all' ? <input type="hidden" name="module" value={validModule} /> : null}
        <div className="relative flex-1">
          <LuSearch className="pointer-events-none absolute left-4 top-1/2 h-5 w-5 -translate-y-1/2 text-muted" aria-hidden="true" />
          <label htmlFor="search-main" className="sr-only">Search query</label>
          <input
            id="search-main"
            type="search"
            name="q"
            defaultValue={cleanQ}
            maxLength={200}
            placeholder="Try a sector, ministry, keyword, or year — e.g. education, roads, water…"
            className="field-input !min-h-[54px] !pl-12 !text-base"
          />
        </div>
        <button type="submit" className="btn-primary !min-h-[54px] px-8">Search</button>
      </form>

      {/* Module tabs with live per-module counts */}
      <nav aria-label="Search filters by record type" className="mt-8 flex flex-wrap items-center gap-2 border-b border-line pb-5">
        {SEARCH_MODULES.map((m) => {
          const active = result.activeModule === m.key;
          const count = m.key === 'all' ? result.allTotal : result.moduleCounts[m.key] ?? 0;
          return (
            <Link
              key={m.key}
              href={tabHref(m.key)}
              aria-current={active ? 'true' : undefined}
              className={`inline-flex min-h-[42px] items-center gap-2 rounded-full px-4 text-xs font-semibold transition-colors ${
                active ? 'bg-[#0B4D32] text-white' : 'border border-line-strong bg-surface text-muted hover:text-ink'
              }`}
            >
              <span>{m.label}</span>
              {cleanQ ? <span className="font-mono text-[11px] tabular opacity-85">{count}</span> : null}
            </Link>
          );
        })}
      </nav>

      {/* Results body */}
      {cleanQ ? (
        <div className="mt-8">
          <p className="text-sm text-muted">
            <strong className="font-mono font-semibold text-ink tabular">{result.totalCount}</strong> {result.totalCount === 1 ? 'result' : 'results'}{' '}
            for <span className="font-serif text-lg italic text-ink">“{cleanQ}”</span>
            {result.activeModule !== 'all'
              ? ` in ${SEARCH_MODULES.find((m) => m.key === result.activeModule)?.label}`
              : ' across all collections'}
          </p>

          {result.items.length === 0 ? (
            <EmptyArchiveState
              className="mt-8"
              icon={<LuSearch className="h-6 w-6" />}
              title={`No published records found for “${cleanQ}”`}
              description="Only published records appear in search. Try shorter keywords, a ministry name (e.g. Works, Education, Health), or switch to All Records."
              action={<Link href="/search" className="btn-secondary">Clear Search</Link>}
            />
          ) : (
            <ul className="mt-8 space-y-4">
              {result.items.map((hit) => (
                <li key={`${hit.moduleKey}-${hit.id}`}>
                  <Link
                    href={hit.href}
                    className="group flex flex-col gap-4 rounded-2xl border border-line bg-surface p-5 transition-colors hover:border-brand sm:flex-row sm:items-start sm:p-6"
                  >
                    {hit.imageUrl ? (
                      <img
                        src={hit.imageUrl}
                        alt=""
                        className="h-28 w-full shrink-0 rounded-xl bg-surface-muted object-contain sm:w-36"
                      />
                    ) : null}
                    <div className="min-w-0 flex-1">
                      <div className="flex flex-wrap items-center gap-3 font-mono text-[11px]">
                        <span className="rounded-md bg-brand-tint px-2 py-0.5 font-semibold text-brand">{hit.entityType}</span>
                        {hit.date ? (
                          <span className="inline-flex items-center gap-1 text-muted tabular">
                            <LuClock className="h-3 w-3" /> {formatShortDate(hit.date)}
                          </span>
                        ) : null}
                      </div>
                      <h2 className="mt-2.5 font-serif text-xl font-semibold leading-snug text-ink group-hover:text-brand sm:text-2xl break-words [overflow-wrap:anywhere]">
                        <Highlight text={hit.title} query={cleanQ} />
                      </h2>
                      {hit.snippet ? (
                        <p className="mt-2 text-sm leading-relaxed text-muted line-clamp-3">
                          <Highlight text={hit.snippet} query={cleanQ} />
                        </p>
                      ) : null}
                    </div>
                    <LuArrowUpRight className="hidden h-5 w-5 shrink-0 text-muted group-hover:text-brand sm:block" aria-hidden="true" />
                  </Link>
                </li>
              ))}
            </ul>
          )}
        </div>
      ) : (
        <div className="mt-12 grid grid-cols-1 gap-8 lg:grid-cols-12">
          <div className="lg:col-span-7">
            <h2 className="flex items-center gap-2 font-serif text-2xl font-semibold text-ink">
              <LuCompass className="h-5 w-5 text-brand" /> Suggested Searches
            </h2>
            <div className="mt-5 flex flex-wrap gap-2.5">
              {[
                { q: 'education', label: 'Education projects' },
                { q: 'roads', label: 'Roads & infrastructure' },
                { q: 'agriculture', label: 'Agriculture' },
                { q: 'council', label: 'Executive Council' },
                { q: 'health', label: 'Health sector' },
              ].map((s) => (
                <Link
                  key={s.q}
                  href={`/search?q=${encodeURIComponent(s.q)}`}
                  className="inline-flex min-h-[42px] items-center gap-2 rounded-full border border-line-strong bg-surface px-4 text-xs font-semibold text-ink hover:border-brand hover:text-brand"
                >
                  {s.label} <LuArrowUpRight className="h-3.5 w-3.5 text-brand" />
                </Link>
              ))}
            </div>
            <p className="mt-6 text-xs leading-relaxed text-muted">
              Tip: use the module tabs above to narrow results to a specific collection once you enter a search term.
            </p>
          </div>

          <div className="rounded-2xl border border-line bg-surface p-6 lg:col-span-5">
            <h2 className="font-serif text-xl font-semibold text-ink">Published Collections</h2>
            <ul className="mt-4 divide-y divide-line text-sm">
              {[
                { label: 'Projects', count: projCount, href: '/projects' },
                { label: 'Press Releases', count: pressCount, href: '/press-releases' },
                { label: 'Council Meetings', count: councilCount, href: '/council-meetings' },
                { label: 'News Articles', count: newsCount, href: '/news' },
              ].map((c) => (
                <li key={c.label}>
                  <Link href={c.href} className="flex min-h-[48px] items-center justify-between text-muted hover:text-brand">
                    <span>{c.label}</span>
                    <span className="font-mono font-semibold text-ink tabular">{c.count}</span>
                  </Link>
                </li>
              ))}
            </ul>
          </div>
        </div>
      )}
    </div>
      </>
  );
}
