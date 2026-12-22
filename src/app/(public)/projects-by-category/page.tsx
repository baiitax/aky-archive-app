import Link from 'next/link';
import type { Metadata } from 'next';
import { buildPageMetadata } from '@/lib/seo/metadata';
import { JsonLd } from '@/components/seo/JsonLd';
import { breadcrumbSchema } from '@/lib/seo/structured-data';
import { LuChevronRight, LuSearch, LuFolderOpen } from 'react-icons/lu';
import { getProjectsByCategoryData, resolveImages } from '@/lib/data/public';
import { TrackPageVisit } from '@/components/public/track-visit';
import { NumberedPagination } from '@/components/public/pagination';
import { StatusPill, ArchiveVisual, EmptyArchiveState, Eyebrow } from '@/components/ui/display';

export const dynamic = 'force-dynamic';

export const metadata: Metadata = buildPageMetadata({
  title: 'Projects by Category',
  description: 'Browse documented Kano State Government projects grouped by sector and development category in the AKY Archive project tracker.',
  path: '/projects-by-category',
});

function firstStr(v: string | string[] | undefined): string {
  return Array.isArray(v) ? v[0] ?? '' : v ?? '';
}

export default async function ProjectsByCategoryPage({ searchParams }: { searchParams: Promise<Record<string, string | string[] | undefined>> }) {
  const sp = await searchParams;
  const category = firstStr(sp.category);
  const search = firstStr(sp.search);
  const page = Number.parseInt(firstStr(sp.page) || '1', 10);

  if (!category) {
    return (
      <>
        <JsonLd data={breadcrumbSchema([{ name: 'Home', path: '/' }, { name: 'Projects by Category', path: '/projects-by-category' }])} />
        <div className="shell py-16 sm:py-24">
          <EmptyArchiveState
          icon={<LuFolderOpen className="h-6 w-6" />}
          title="No category specified."
          description="Choose a sector from the project tracker to browse projects in that category."
            action={<Link href="/projects" className="btn-primary">Browse All Projects</Link>}
          />
        </div>
      </>
    );
  }

  const data = await getProjectsByCategoryData(category, search, Number.isFinite(page) ? page : 1);
  const images = await resolveImages(data.items.map((p) => p.image));

  return (
    <div className="shell py-10 sm:py-14">
      <JsonLd data={breadcrumbSchema([{ name: 'Home', path: '/' }, { name: 'Projects by Category', path: '/projects-by-category' }])} />
      <TrackPageVisit slug="projects-by-category" />
      <nav className="flex items-center gap-1.5 text-xs text-muted" aria-label="Breadcrumb">
        <Link href="/" className="hover:text-brand">Home</Link>
        <LuChevronRight className="h-3 w-3" />
        <Link href="/projects" className="hover:text-brand">Projects</Link>
        <LuChevronRight className="h-3 w-3" />
        <span className="font-medium text-ink">{data.category}</span>
      </nav>

      <div className="mt-6 flex flex-col justify-between gap-6 md:flex-row md:items-end">
        <div>
          <Eyebrow>Sector Archive</Eyebrow>
          <h1 className="mt-3 font-serif text-3xl font-medium text-ink sm:text-5xl break-words">Projects: {data.category}</h1>
        </div>
        <Link href="/projects" className="btn-secondary self-start md:self-auto">Open Interactive Tracker</Link>
      </div>

      <form action="/projects-by-category" method="get" className="mt-8 flex flex-col gap-3 sm:flex-row" role="search">
        <input type="hidden" name="category" value={category} />
        <label htmlFor="cat-search" className="sr-only">Search in category</label>
        <input id="cat-search" type="search" name="search" defaultValue={search} placeholder="Search in this category…" className="field-input" />
        <button type="submit" className="btn-primary shrink-0">
          <LuSearch className="h-4 w-4" /> Search
        </button>
      </form>

      {data.items.length === 0 ? (
        <EmptyArchiveState
          className="mt-10"
          title="No projects found in this category"
          description="Try a broader search term or browse all published projects."
          action={<Link href="/projects" className="btn-primary">All Projects</Link>}
        />
      ) : (
        <>
          <div className="mt-8 grid grid-cols-1 gap-6 sm:grid-cols-2 lg:grid-cols-3">
            {data.items.map((p, i) => (
              <Link key={p.id} href={`/projects/${p.slug}`} className="group overflow-hidden rounded-2xl border border-line bg-surface hover:border-brand">
                <ArchiveVisual src={images[i]?.url ?? null} width={images[i]?.width} height={images[i]?.height} alt={p.title} category={p.category} aspectClass="aspect-[16/10]" />
                <div className="p-5">
                  <StatusPill label={p.status} />
                  <h2 className="mt-3 font-serif text-xl font-semibold leading-snug text-ink group-hover:text-brand line-clamp-3 break-words">{p.title}</h2>
                  {p.ministry ? <p className="mt-2 text-xs text-muted line-clamp-1">{p.ministry}</p> : null}
                </div>
              </Link>
            ))}
          </div>
          <NumberedPagination
            basePath="/projects-by-category"
            params={{ category, search }}
            currentPage={data.currentPage}
            totalPages={data.totalPages}
          />
        </>
      )}
    </div>
  );
}
