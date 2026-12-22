import Link from 'next/link';
import { notFound } from 'next/navigation';
import type { Metadata } from 'next';
import { LuArrowLeft, LuBuilding2, LuCalendar, LuLayers, LuClock3, LuHistory, LuChevronRight } from 'react-icons/lu';
import { getProjectByParam, getAllPublishedProjects, getProjectUpdatesAll, resolveImages } from '@/lib/data/public';
import { plainTextSnippet, formatShortDate, formatLongDate } from '@/lib/text';
import { StatusPill, ArchiveVisual, EmptyArchiveState } from '@/components/ui/display';
import { SafeRichHtml } from '@/components/public/safe-rich-html';
import { JsonLd } from '@/components/seo/JsonLd';
import { buildPageMetadata, isSocialSafeJpegOrPng, notFoundSeoMetadata, toPlainMetaDescription, toPlainText } from '@/lib/seo/metadata';
import { breadcrumbSchema, projectCreativeWorkSchema } from '@/lib/seo/structured-data';
import { RecordActions } from '@/components/public/record-actions';
import { ProjectGalleryLightbox } from '@/components/public/project-gallery-lightbox';
import { ViewIncrement } from '@/components/public/view-increment';
import { TrackPageVisit } from '@/components/public/track-visit';

export const dynamic = 'force-dynamic';

export async function generateMetadata({ params }: { params: Promise<{ slug: string }> }): Promise<Metadata> {
  const { slug } = await params;
  const data = await getProjectByParam(slug);
  if (!data) return notFoundSeoMetadata();
  const p = data.project;
  const desc =
    toPlainMetaDescription(p.overview || p.lead || p.title, 158) ||
    `Documented government project in Kano State${p.ministry ? ` — ${p.ministry}` : ''}, recorded in the AKY Archive.`;
  return buildPageMetadata({
    title: p.title,
    description: desc,
    path: `/projects/${p.slug}`,
    coverImages: data.mainImage
      ? [{ url: data.mainImage.url, width: data.mainImage.width, height: data.mainImage.height, alt: p.title }]
      : undefined,
  });
}

export default async function ProjectDetailPage({ params }: { params: Promise<{ slug: string }> }) {
  const { slug } = await params;
  const data = await getProjectByParam(slug);
  if (!data) notFound();

  const { project, mainImage, galleryImages } = data;
  const [allUpdates, allProjects] = await Promise.all([getProjectUpdatesAll(), getAllPublishedProjects()]);

  // Strictly `project_updates` rows for this project (0 in migrated dump -> honest empty state)
  const projectUpdates = allUpdates
    .filter((u) => u.project_id === project.id)
    .sort((a, b) => String(a.update_date).localeCompare(String(b.update_date)));

  const relatedPool = allProjects.filter((p) => p.id !== project.id && (p.category || '') === (project.category || ''));
  const related = (relatedPool.length >= 3 ? relatedPool : allProjects.filter((p) => p.id !== project.id)).slice(0, 3);
  const relatedImages = await resolveImages(related.map((p) => p.image));

  const progress = Math.max(0, Math.min(100, Number.isFinite(project.progress) ? project.progress : 0));
  const ringR = 42;
  const circumference = 2 * Math.PI * ringR;

  const metaItems: { label: string; value: string; icon: React.ReactNode }[] = [];
  if (project.ministry) metaItems.push({ label: 'Ministry', value: project.ministry, icon: <LuBuilding2 className="h-4 w-4 text-brand" /> });
  if (project.category) metaItems.push({ label: 'Category', value: project.category, icon: <LuLayers className="h-4 w-4 text-brand" /> });
  if (project.start_date) metaItems.push({ label: 'Start Date', value: formatLongDate(project.start_date), icon: <LuCalendar className="h-4 w-4 text-brand" /> });
  if (project.completion_date) metaItems.push({ label: 'Completion Date', value: formatLongDate(project.completion_date), icon: <LuCalendar className="h-4 w-4 text-brand" /> });
  metaItems.push({ label: 'Last Updated', value: formatLongDate(project.updated_at || project.created_at), icon: <LuClock3 className="h-4 w-4 text-brand" /> });

  return (
    <div>
      <JsonLd data={breadcrumbSchema([{ name: 'Home', path: '/' }, { name: 'Projects', path: '/projects' }, { name: toPlainText(project.title), path: `/projects/${project.slug}` }])} />
      <JsonLd
        data={projectCreativeWorkSchema({
          name: toPlainText(project.title),
          description: toPlainMetaDescription(project.overview || project.lead || project.title, 240),
          canonicalPath: `/projects/${project.slug}`,
          dateModified: project.updated_at || project.created_at || project.completion_date || new Date().toISOString(),
          dateCreated: project.start_date || project.created_at || null,
          category: project.category,
          ministry: project.ministry,
          imageUrls: mainImage && isSocialSafeJpegOrPng(mainImage.url) ? [mainImage.url] : [],
        })}
      />
      <TrackPageVisit slug={`project-${project.slug}`} />
      <ViewIncrement table="projects" itemId={project.id} />

      {/* Header */}
      <section className="border-b border-line bg-surface">
        <div className="shell pt-8 pb-12 sm:pt-12 sm:pb-16">
          <nav className="flex flex-wrap items-center gap-1.5 text-xs text-muted no-print" aria-label="Breadcrumb">
            <Link href="/" className="hover:text-brand">Home</Link>
            <LuChevronRight className="h-3 w-3" />
            <Link href="/projects" className="hover:text-brand">Projects</Link>
            <LuChevronRight className="h-3 w-3" />
            <span className="max-w-[260px] truncate font-medium text-ink sm:max-w-md">{project.title}</span>
          </nav>

          <div className="mt-8 grid grid-cols-1 items-start gap-8 lg:grid-cols-12">
            <div className="min-w-0 lg:col-span-8">
              <div className="flex flex-wrap items-center gap-2.5">
                <StatusPill label={project.status} />
                {project.category ? (
                  <Link
                    href={`/projects?category=${encodeURIComponent(project.category)}`}
                    className="rounded-full bg-surface-muted px-3 py-1 font-mono text-xs text-muted hover:text-brand"
                  >
                    {project.category}
                  </Link>
                ) : null}
                {project.legacy_id ? (
                  <span className="font-mono text-xs text-muted">ID #{project.legacy_id}</span>
                ) : null}
              </div>

              <h1 className="mt-5 max-w-[24ch] font-serif text-3xl font-medium leading-[1.12] tracking-tight text-ink sm:text-5xl break-words [overflow-wrap:anywhere]">
                {project.title}
              </h1>

              <p className="mt-5 font-mono text-xs text-muted tabular">
                Recorded in the AKY Archive · Updated {formatShortDate(project.updated_at || project.created_at)}
              </p>
            </div>

            {/* Progress instrument */}
            <div className="rounded-2xl border border-line bg-surface-muted p-5 lg:col-span-4 lg:justify-self-end w-full lg:max-w-[360px]">
              <div className="flex items-center gap-5">
                <div className="relative h-28 w-28 shrink-0" role="img" aria-label={`Recorded project progress ${progress}%`}>
                  <svg viewBox="0 0 100 100" className="h-full w-full -rotate-90" aria-hidden="true">
                    <circle cx="50" cy="50" r={ringR} fill="none" stroke="var(--line)" strokeWidth="8" />
                    <circle
                      cx="50"
                      cy="50"
                      r={ringR}
                      fill="none"
                      stroke="#0B4D32"
                      strokeWidth="8"
                      strokeLinecap="round"
                      strokeDasharray={`${(progress / 100) * circumference} ${circumference}`}
                    />
                  </svg>
                  <div className="absolute inset-0 flex items-center justify-center font-mono text-xl font-semibold text-ink tabular">
                    {progress}%
                  </div>
                </div>
                <div className="min-w-0">
                  <p className="font-mono text-[10px] uppercase tracking-wider text-muted">Recorded Progress</p>
                  <p className="mt-1 font-serif text-xl font-semibold text-ink">Progress</p>
                  <p className="mt-2 text-xs leading-relaxed text-muted">
                    Values reflect the percentage reported in the public project register.
                  </p>
                </div>
              </div>
            </div>
          </div>
        </div>
      </section>

      {/* Main two-column body */}
      <div className="shell py-10 sm:py-14">
        <div className="grid grid-cols-1 items-start gap-10 lg:grid-cols-12">
          <div className="min-w-0 space-y-12 lg:col-span-8">
            {mainImage ? (
              <figure className="overflow-hidden rounded-2xl border border-line bg-surface-muted">
                <img
                  src={mainImage.url}
                  alt={project.title}
                  width={mainImage.width}
                  height={mainImage.height}
                  className="max-h-[70vh] h-auto w-full object-contain"
                />
              </figure>
            ) : (
              <div className="overflow-hidden rounded-2xl border border-line bg-surface">
                <ArchiveVisual
                  alt={project.title}
                  category={project.category}
                  reference={project.legacy_id ? `PRJ-${project.legacy_id}` : undefined}
                  aspectClass="aspect-[16/8]"
                />
              </div>
            )}

            {galleryImages.length > 0 ? (
              <div>
                <h2 className="font-serif text-2xl font-semibold text-ink">Project Gallery</h2>
                <ProjectGalleryLightbox photos={galleryImages.map((g) => ({ url: g.url, alt: project.title }))} title={project.title} />
              </div>
            ) : null}

            <section aria-labelledby="overview-heading">
              <h2 id="overview-heading" className="mb-4 font-mono text-xs font-semibold uppercase tracking-[0.14em] text-brand">Project Overview</h2>
              {project.overview && plainTextSnippet(project.overview, 10) ? (
                <SafeRichHtml html={project.overview} className="editorial-body measure" />
              ) : (
                <div className="rounded-2xl border border-line bg-surface p-6">
                  <p className="font-serif text-lg text-ink">Project overview has not yet been published for this record.</p>
                  <p className="mt-2 text-sm text-muted">
                    Record details are shown from the archived project register: category, ministry, and progress status above.
                  </p>
                </div>
              )}
            </section>

            <section aria-labelledby="timeline-heading">
              <div className="flex items-center gap-2.5">
                <LuHistory className="h-5 w-5 text-brand" aria-hidden="true" />
                <h2 id="timeline-heading" className="font-serif text-2xl font-semibold text-ink sm:text-3xl">
                  Milestone Timeline
                </h2>
              </div>
              <p className="mt-2 text-sm text-muted">Chronological updates published from official project updates.</p>

              {projectUpdates.length === 0 ? (
                <EmptyArchiveState
                  className="mt-6"
                  icon={<LuHistory className="h-6 w-6" />}
                  title="No milestone updates recorded yet"
                  description="The project updates log currently contains 0 published entries for this project. New entries will appear here in chronological order once published by the archive team."
                />
              ) : (
                <ol className="relative mt-8 space-y-8 border-l border-line-strong pl-7 sm:ml-2">
                  {projectUpdates.map((u) => (
                    <li key={u.id} className="relative">
                      <span className="absolute -left-[34px] top-1.5 h-3.5 w-3.5 rounded-full border-2 border-surface bg-brand" aria-hidden="true" />
                      <time dateTime={u.update_date} className="font-mono text-xs font-semibold text-brand tabular">
                        {formatLongDate(u.update_date)}
                      </time>
                      <h3 className="mt-1.5 font-serif text-xl font-semibold text-ink">{u.title}</h3>
                      {u.description ? <p className="mt-2 text-sm leading-relaxed text-muted">{u.description}</p> : null}
                    </li>
                  ))}
                </ol>
              )}
            </section>
          </div>

          {/* Sticky metadata sidebar */}
          <aside className="space-y-5 lg:col-span-4 lg:sticky lg:top-24">
            <div className="rounded-2xl border border-line bg-surface p-6">
              <h2 className="font-mono text-xs font-semibold uppercase tracking-[0.14em] text-brand">Project Record</h2>
              <dl className="mt-4 divide-y divide-line">
                {metaItems.map((m) => (
                  <div key={m.label} className="flex items-start gap-3 py-3 first:pt-0 last:pb-0">
                    <span className="mt-0.5 shrink-0">{m.icon}</span>
                    <div className="min-w-0">
                      <dt className="text-xs text-muted">{m.label}</dt>
                      <dd className="mt-0.5 text-sm font-semibold text-ink break-words">{m.value}</dd>
                    </div>
                  </div>
                ))}
              </dl>
              <div className="mt-6 border-t border-line pt-5">
                <RecordActions title={project.title} dateIso={project.updated_at || project.created_at} layout="stack" />
              </div>
            </div>

            <Link href="/projects" className="btn-secondary w-full no-print">
              <LuArrowLeft className="h-4 w-4" /> Back to All Projects
            </Link>
          </aside>
        </div>

        {/* Related projects */}
        {related.length > 0 ? (
          <section className="mt-20 border-t border-line pt-14" aria-labelledby="related-projects-heading">
            <div className="flex items-end justify-between gap-4">
              <h2 id="related-projects-heading" className="font-serif text-2xl font-semibold text-ink sm:text-3xl">
                Related Projects
              </h2>
              <Link href="/projects" className="text-sm font-semibold text-brand hover:underline">View all →</Link>
            </div>
            <div className="mt-8 grid grid-cols-1 gap-6 sm:grid-cols-2 lg:grid-cols-3">
              {related.map((p, i) => (
                <Link key={p.id} href={`/projects/${p.slug}`} className="group flex flex-col overflow-hidden rounded-2xl border border-line bg-surface hover:border-brand">
                  <ArchiveVisual
                    src={relatedImages[i]?.url ?? null}
                    width={relatedImages[i]?.width}
                    height={relatedImages[i]?.height}
                    alt={p.title}
                    category={p.category}
                    aspectClass="aspect-[16/10]"
                  />
                  <div className="p-5">
                    <StatusPill label={p.status} />
                    <h3 className="mt-3 font-serif text-xl font-semibold leading-snug text-ink group-hover:text-brand line-clamp-3 break-words">
                      {p.title}
                    </h3>
                  </div>
                </Link>
              ))}
            </div>
          </section>
        ) : null}
      </div>
    </div>
  );
}
