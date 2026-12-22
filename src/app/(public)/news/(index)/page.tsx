import Link from 'next/link';
import type { Metadata } from 'next';
import { JsonLd } from '@/components/seo/JsonLd';
import { breadcrumbSchema } from '@/lib/seo/structured-data';
import { buildPageMetadata } from '@/lib/seo/metadata';
import { LuSearch, LuNewspaper, LuEye, LuArrowUpRight, LuChevronLeft, LuChevronRight } from 'react-icons/lu';
import { getNewsPageData } from '@/lib/data/public';
import { formatLongDate, formatShortDate, plainTextSnippet } from '@/lib/text';
import { EmptyArchiveState } from '@/components/ui/display';
import { TrackPageVisit } from '@/components/public/track-visit';
import ExecutivePageHeader from '@/components/public/ExecutivePageHeader';
import { defaultHeaderArtwork } from '@/lib/server/asset-presence';

export const dynamic = 'force-dynamic';

export const metadata: Metadata = buildPageMetadata({
  title: 'Official News & Dispatches',
  description: 'Official news, announcements, and field dispatches from the Government of Kano State under Governor Abba Kabir Yusuf, preserved in the AKY Archive.',
  path: '/news',
});

function firstStr(v: string | string[] | undefined): string {
  return Array.isArray(v) ? v[0] ?? '' : v ?? '';
}

export default async function NewsPage({ searchParams }: { searchParams: Promise<Record<string, string | string[] | undefined>> }) {
  const sp = await searchParams;
  const category = firstStr(sp.category);
  const search = firstStr(sp.search) || firstStr(sp.q);
  const page = Math.max(1, Number.parseInt(firstStr(sp.page) || '1', 10) || 1);

  const data = await getNewsPageData({ category, search, page });
  const entries = data.articles; // { article, image }[]
  const categories = data.sidebarCategories;

  const qsFor = (p: number) => {
    const params = new URLSearchParams();
    if (category) params.set('category', category);
    if (search) params.set('search', search);
    if (p > 1) params.set('page', String(p));
    const q = params.toString();
    return q ? `/news?${q}` : '/news';
  };

  return (
    <>
      <TrackPageVisit slug="news" />
      <JsonLd data={breadcrumbSchema([{ name: 'Home', path: '/' }, { name: 'News', path: '/news' }])} />

      <ExecutivePageHeader
        eyebrow={category || 'News'}
        title="News & Updates"
        description="Official news from the Kano State Government, preserved verbatim with its original publication date."
        breadcrumbs={[{ label: 'Home', href: '/' }, { label: 'News & Updates' }]}
        count={data.totalItems}
        countLabel={category ? `in ${category}` : 'published articles'}
        backgroundImage={defaultHeaderArtwork()}
      />

      <div className="shell pt-8 pb-12 sm:pt-10 sm:pb-16">
        <form action="/news" method="get" className="flex w-full max-w-md gap-2" role="search">
          {category ? <input type="hidden" name="category" value={category} /> : null}
          <label htmlFor="news-q" className="sr-only">Search news</label>
          <input id="news-q" type="search" name="search" defaultValue={search} placeholder="Search news…" className="field-input" />
          <button type="submit" className="btn-primary shrink-0 px-4" aria-label="Search news">
            <LuSearch className="h-4 w-4" />
          </button>
        </form>

      <nav aria-label="News categories" className="mt-8 flex flex-wrap items-center gap-2 border-b border-line pb-5">
        <Link
          href={search ? `/news?search=${encodeURIComponent(search)}` : '/news'}
          className={`inline-flex min-h-[40px] items-center rounded-full px-4 text-xs font-semibold ${
            !category ? 'bg-[#0B4D32] text-white' : 'border border-line-strong bg-surface text-muted hover:text-ink'
          }`}
        >
          All News
        </Link>
        {categories.map((c) => (
          <Link
            key={c.category}
            href={`/news?category=${encodeURIComponent(c.category)}`}
            className={`inline-flex min-h-[40px] items-center gap-2 rounded-full px-4 text-xs font-semibold ${
              category === c.category ? 'bg-[#0B4D32] text-white' : 'border border-line-strong bg-surface text-muted hover:text-ink'
            }`}
          >
            <span>{c.category}</span>
            <span className="font-mono text-[10px] opacity-75 tabular">{c.count}</span>
          </Link>
        ))}
      </nav>

      {entries.length === 0 ? (
        <EmptyArchiveState
          className="mt-12"
          icon={<LuNewspaper className="h-6 w-6" />}
          title="No published news found"
          description={
            search || category
              ? 'No published news items match the current search or filter.'
              : 'Published news articles will appear here once published by the archive team.'
          }
          action={search || category ? <Link href="/news" className="btn-primary">Show All News</Link> : undefined}
        />
      ) : (
        <div className="mt-12 grid grid-cols-1 gap-8 lg:grid-cols-12">
          <div className="space-y-12 lg:col-span-8">
            {entries.map(({ article: n, image }, idx) => {
              const catLabel = (n.category || '').trim();
              const isLead = idx === 0 && !search && !category;
              const dateIso = n.published_at || n.created_at;
              return (
                <article
                  key={n.id}
                  className={`group overflow-hidden rounded-3xl border border-line bg-surface ${
                    !isLead && idx % 2 === 0 && entries.length > 1 ? 'lg:ml-10' : ''
                  }`}
                >
                  {image ? (
                    <Link href={`/news/${n.slug}`} className="block overflow-hidden bg-surface-muted">
                      <img
                        src={image.url}
                        alt={n.title}
                        width={image.width}
                        height={image.height}
                        className={`w-full object-contain transition-transform duration-500 group-hover:scale-[1.02] ${isLead ? 'aspect-[16/9]' : 'aspect-[16/8]'}`}
                      />
                    </Link>
                  ) : (
                    <div className={`border-b border-line bg-surface-muted ${isLead ? 'px-8 py-12 sm:px-12 sm:py-16' : 'px-7 py-8 sm:px-10'}`}>
                      <div className="flex items-center justify-between gap-4 font-mono text-xs text-muted">
                        <span className="font-semibold uppercase tracking-[0.16em] text-brand">{catLabel || 'Official News'}</span>
                        <span className="tabular">{formatShortDate(dateIso)}</span>
                      </div>
                      <p className={`mt-5 font-serif italic leading-snug text-ink/70 ${isLead ? 'text-3xl sm:text-4xl' : 'text-xl sm:text-2xl'}`}>
                        Kano State Government · Press &amp; Information
                      </p>
                    </div>
                  )}

                  <div className={`${isLead ? 'p-6 sm:p-10' : 'p-6 sm:p-8'}`}>
                    <div className="flex flex-wrap items-center gap-3 text-xs text-muted">
                      <span className="rounded-md bg-brand-tint px-2.5 py-1 font-semibold text-brand">{catLabel || 'News'}</span>
                      <time dateTime={dateIso}>{formatLongDate(dateIso)}</time>
                      <span className="inline-flex items-center gap-1">
                        <LuEye className="h-3.5 w-3.5" aria-hidden="true" /> {n.views}
                      </span>
                    </div>
                    <Link href={`/news/${n.slug}`} className="mt-4 block">
                      <h2 className={`font-serif font-semibold leading-snug text-ink transition-colors group-hover:text-brand break-words [overflow-wrap:anywhere] ${isLead ? 'text-2xl sm:text-4xl' : 'text-xl sm:text-2xl'}`}>
                        {n.title}
                      </h2>
                    </Link>
                    {n.content && plainTextSnippet(n.content, 5) ? (
                      <p className="mt-4 text-sm leading-relaxed text-muted sm:text-base line-clamp-4">
                        {plainTextSnippet(n.content, isLead ? 320 : 220)}
                      </p>
                    ) : null}
                    <Link href={`/news/${n.slug}`} className="mt-6 inline-flex min-h-[44px] items-center gap-2 text-sm font-semibold text-brand hover:underline">
                      Read full story <LuArrowUpRight className="h-4 w-4" />
                    </Link>
                  </div>
                </article>
              );
            })}
          </div>

          <aside className="space-y-6 lg:col-span-4">
            {data.sidebarMilestones.length > 0 ? (
              <div className="rounded-2xl border border-line bg-surface p-6">
                <h2 className="font-serif text-xl font-semibold text-ink">Recent Milestones</h2>
                <ul className="mt-4 space-y-4">
                  {data.sidebarMilestones.map((m, i) => (
                    <li key={`${m.projectSlug}-${i}`} className="border-b border-line pb-4 last:border-0 last:pb-0">
                      <Link href={`/projects/${m.projectSlug}`} className="group block">
                        <span className="font-mono text-[11px] text-brand">{m.milestoneDate ? formatShortDate(m.milestoneDate) : ''}</span>
                        <p className="mt-1 text-sm font-medium leading-snug text-ink group-hover:text-brand line-clamp-2">{m.milestoneTitle}</p>
                      </Link>
                    </li>
                  ))}
                </ul>
              </div>
            ) : null}

            <div className="rounded-2xl border border-line bg-surface p-6">
              <h2 className="font-serif text-xl font-semibold text-ink">Press Releases</h2>
              <p className="mt-2 text-sm leading-relaxed text-muted">
                Read formal statements verbatim in the Press Releases archive.
              </p>
              <Link href="/press-releases" className="btn-secondary mt-5 w-full text-xs">
                Press Releases <LuArrowUpRight className="h-3.5 w-3.5" />
              </Link>
            </div>
          </aside>
        </div>
      )}

      {data.totalPages > 1 ? (
        <nav aria-label="News pagination" className="mt-16 flex items-center justify-center gap-4">
          {data.currentPage > 1 ? (
            <Link href={qsFor(data.currentPage - 1)} className="btn-secondary text-sm"><LuChevronLeft className="h-4 w-4" /> Previous</Link>
          ) : null}
          <span className="font-mono text-xs text-muted tabular">Page {data.currentPage} of {data.totalPages}</span>
          {data.currentPage < data.totalPages ? (
            <Link href={qsFor(data.currentPage + 1)} className="btn-secondary text-sm">Next <LuChevronRight className="h-4 w-4" /></Link>
          ) : null}
        </nav>
      ) : null}
    </div>
      </>
  );
}
