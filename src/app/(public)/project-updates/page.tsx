import Link from 'next/link';
import type { Metadata } from 'next';
import { JsonLd } from '@/components/seo/JsonLd';
import { breadcrumbSchema } from '@/lib/seo/structured-data';
import { buildPageMetadata } from '@/lib/seo/metadata';
import { LuSearch, LuHistory } from 'react-icons/lu';
import { getAllPublishedProjects, getProjectUpdatesAll } from '@/lib/data/public';
import { formatLongDate, plainTextSnippet, parseMilestonesJson } from '@/lib/text';
import { Eyebrow, EmptyArchiveState } from '@/components/ui/display';
import { TrackPageVisit } from '@/components/public/track-visit';
import { ChevronPagination } from '@/components/public/pagination';

export const dynamic = 'force-dynamic';

export const metadata: Metadata = buildPageMetadata({
  title: 'Project Updates',
  description: 'Chronological project milestones and implementation updates from the public project archive of Kano State Government.',
  path: '/project-updates',
});

function firstStr(v: string | string[] | undefined): string {
  return Array.isArray(v) ? v[0] ?? '' : v ?? '';
}

const PER_PAGE = 10;

export default async function ProjectUpdatesPage({ searchParams }: { searchParams: Promise<Record<string, string | string[] | undefined>> }) {
  const sp = await searchParams;
  const search = firstStr(sp.search).trim();
  const reqPage = Math.max(1, Number.parseInt(firstStr(sp.page) || '1', 10) || 1);

  const [projects, updates] = await Promise.all([getAllPublishedProjects(), getProjectUpdatesAll()]);
  const byId = new Map(projects.map((p) => [p.id, p]));

  interface Row {
    key: string;
    slug: string;
    projectTitle: string;
    title: string;
    description: string;
    date: string;
  }
  const combined: Row[] = [];
  for (const u of updates) {
    const p = byId.get(u.project_id);
    if (!p) continue;
    combined.push({
      key: `u-${u.id}`,
      slug: p.slug,
      projectTitle: p.title,
      title: u.title,
      description: u.description ? plainTextSnippet(u.description, 400) : '',
      date: u.update_date,
    });
  }
  for (const p of projects) {
    for (const m of parseMilestonesJson(p.milestones)) {
      combined.push({
        key: `m-${p.id}-${m.date}-${m.title}`,
        slug: p.slug,
        projectTitle: p.title,
        title: m.title,
        description: plainTextSnippet(m.description || '', 400),
        date: m.date,
      });
    }
  }

  const ql = search.toLowerCase();
  const filtered = combined
    .filter((r) => !ql || r.title.toLowerCase().includes(ql) || r.projectTitle.toLowerCase().includes(ql) || r.description.toLowerCase().includes(ql))
    .sort((a, b) => String(b.date).localeCompare(String(a.date)));

  const totalPages = Math.ceil(filtered.length / PER_PAGE);
  const currentPage = Math.min(reqPage, Math.max(1, totalPages));
  const items = filtered.slice((currentPage - 1) * PER_PAGE, currentPage * PER_PAGE);

  return (
    <div className="shell py-10 sm:py-14">
      <TrackPageVisit slug="project-updates" />
      <JsonLd data={breadcrumbSchema([{ name: 'Home', path: '/' }, { name: 'Project Updates', path: '/project-updates' }])} />
      <div className="max-w-3xl">
        <Eyebrow>Milestones</Eyebrow>
        <h1 className="mt-3 font-serif text-4xl font-medium text-ink sm:text-5xl">Project Updates</h1>
        <p className="mt-4 text-sm leading-relaxed text-muted sm:text-base">
          Official project update entries published across archived projects, ordered from newest to oldest.
        </p>
      </div>

      <form action="/project-updates" method="get" className="mt-8 flex flex-col gap-3 sm:max-w-xl sm:flex-row" role="search">
        <label htmlFor="upd-search" className="sr-only">Search project updates</label>
        <input id="upd-search" type="search" name="search" defaultValue={search} placeholder="Search update or project title…" className="field-input" />
        <button type="submit" className="btn-primary shrink-0"><LuSearch className="h-4 w-4" /> Search</button>
      </form>

      {items.length === 0 ? (
        <EmptyArchiveState
          className="mt-10"
          icon={<LuHistory className="h-6 w-6" />}
          title={search ? 'No project updates match your search' : 'No project updates published yet'}
          description={
            search
              ? 'Try clearing your search term to view all recorded project updates.'
              : 'The migrated project updates log is empty. Published milestone entries will appear here as they are added to the archive.'
          }
          action={<Link href="/projects" className="btn-secondary">Explore Projects</Link>}
        />
      ) : (
        <ol className="mt-10 space-y-6">
          {items.map((r) => (
            <li key={r.key} className="rounded-2xl border border-line bg-surface p-6">
              <time dateTime={r.date} className="font-mono text-xs font-semibold text-brand tabular">{formatLongDate(r.date)}</time>
              <h2 className="mt-2 font-serif text-2xl font-semibold text-ink">{r.title}</h2>
              <Link href={`/projects/${r.slug}`} className="mt-1 inline-block text-xs font-medium text-muted hover:text-brand">
                {r.projectTitle}
              </Link>
              {r.description ? <p className="mt-3 text-sm leading-relaxed text-muted">{r.description}</p> : null}
            </li>
          ))}
        </ol>
      )}

      <ChevronPagination basePath="/project-updates" params={{ search }} currentPage={currentPage} totalPages={totalPages} />
    </div>
  );
}
