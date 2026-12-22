import type { Metadata } from 'next';
import Link from 'next/link';
import Image from 'next/image';
import { redirect } from 'next/navigation';
import { requireAdminPage, findAdminRow, sval, flashUrl, isUuid } from '@/lib/admin/server-helpers';
import { resolveSingleImage, resolveImages } from '@/lib/data/public';
import { formatLongDate, parseJsonStringArray } from '@/lib/text';
import { roleHasPermission } from '@/lib/auth/permissions';
import { PowerStatusBadge } from '@/components/admin/power-table';

export const dynamic = 'force-dynamic';

export const metadata: Metadata = { title: 'View Council Meeting' };

export default async function ViewCouncilMeetingPage({ params }: { params: Promise<{ id: string }> }) {
  const ctx = await requireAdminPage();
  const { id } = await params;
  if (!isUuid(id) && !/^\d+$/.test(id)) {
    redirect(flashUrl('/admin/council-meetings', 'error', 'Invalid meeting ID.'));
  }
  const row = await findAdminRow(ctx.supabase, 'council_meetings', id);
  if (!row) {
    redirect(flashUrl('/admin/council-meetings', 'error', 'Council meeting not found.'));
  }

  const [featured, galleryResolved] = await Promise.all([
    row.featured_image ? resolveSingleImage(sval(row.featured_image)) : Promise.resolve(null),
    resolveImages(parseJsonStringArray(sval(row.gallery))),
  ]);
  const galleryItems = galleryResolved.filter((g): g is NonNullable<typeof g> => Boolean(g));

  const pdfPath = sval(row.pdf_path);
  const pdfHref = row.pdf_storage_path || pdfPath.startsWith('https://') ? `/api/documents/${sval(row.id)}` : null;
  const canWrite = roleHasPermission(ctx.role, 'content.update');
  const rid = sval(row.id);

  return (
    <div className="space-y-4">
      <div className="flex flex-col justify-between gap-4 rounded-2xl border border-[var(--wb-line)] bg-[var(--wb-surface)] p-5 sm:flex-row sm:items-start sm:p-6">
        <div className="min-w-0">
          <p className="font-mono text-[10px] font-semibold uppercase tracking-[0.16em] text-[#0B4D32] dark:text-emerald-300">Council Meeting</p>
          <h1 className="mt-1 font-serif text-2xl font-semibold leading-snug text-[var(--wb-ink)] sm:text-3xl [overflow-wrap:anywhere]">{sval(row.title)}</h1>
          <div className="mt-2 flex flex-wrap items-center gap-3 text-xs text-[var(--wb-muted)]">
            <span>{formatLongDate(sval(row.date))}</span>
            <span>·</span>
            <span>{Number(row.views ?? 0).toLocaleString()} views</span>
            {row.content_status ? <PowerStatusBadge value={sval(row.content_status)} /> : null}
          </div>
        </div>
        <div className="flex flex-wrap items-center gap-2">
          <Link href="/admin/council-meetings" className="inline-flex min-h-[40px] items-center rounded-xl border border-[var(--wb-line-strong)] px-3.5 text-xs font-semibold text-[var(--wb-ink)] hover:border-[#0B4D32]">
            Back to list
          </Link>
          {canWrite ? (
            <Link href={`/admin/council-meetings/${rid}/edit`} className="inline-flex min-h-[40px] items-center rounded-xl bg-[#0B4D32] px-4 text-xs font-semibold text-white hover:bg-[#093d28]">
              Edit meeting
            </Link>
          ) : null}
        </div>
      </div>

      <div className="grid grid-cols-1 gap-4 lg:grid-cols-12">
        <div className="space-y-4 lg:col-span-8">
          <section className="rounded-2xl border border-[var(--wb-line)] bg-[var(--wb-surface)] p-5 sm:p-6">
            <h2 className="font-serif text-lg font-semibold text-[var(--wb-ink)]">Meeting notes</h2>
            <p className="mt-3 whitespace-pre-line text-sm leading-relaxed text-[var(--wb-ink-soft)] [overflow-wrap:anywhere]">
              {sval(row.description) || 'No meeting description was recorded for this sitting.'}
            </p>
            {pdfHref ? (
              <div className="mt-5 border-t border-[var(--wb-line)] pt-4">
                <a href={pdfHref} target="_blank" rel="noopener noreferrer" className="inline-flex min-h-[40px] items-center rounded-xl bg-[#E8F3EE] px-4 text-xs font-semibold text-[#0B4D32] hover:bg-[#d6ebdf] dark:bg-emerald-500/15 dark:text-emerald-300">
                  Open PDF document
                </a>
              </div>
            ) : null}
          </section>
        </div>

        <aside className="space-y-4 lg:col-span-4">
          {featured ? (
            <div className="rounded-2xl border border-[var(--wb-line)] bg-[var(--wb-surface)] p-4">
              <p className="mb-3 text-xs font-semibold uppercase tracking-wide text-[var(--wb-muted)]">Featured image</p>
              <Image
                src={featured.url}
                alt={sval(row.title) || 'Featured image'}
                width={featured.width}
                height={featured.height}
                className="h-auto w-full rounded-xl object-cover"
                unoptimized
              />
            </div>
          ) : null}
        </aside>
      </div>

      {galleryItems.length > 0 ? (
        <section className="rounded-2xl border border-[var(--wb-line)] bg-[var(--wb-surface)] p-5 sm:p-6">
          <h2 className="font-serif text-lg font-semibold text-[var(--wb-ink)]">Meeting gallery ({galleryItems.length})</h2>
          <div className="mt-4 grid grid-cols-2 gap-3 sm:grid-cols-3 lg:grid-cols-4">
            {galleryItems.map((g, i) => (
              <div key={`${g.url}-${i}`} className="overflow-hidden rounded-xl border border-[var(--wb-line)] bg-[var(--wb-surface-soft)]">
                <Image src={g.url} alt="" width={g.width || 300} height={g.height || 200} className="h-36 w-full object-cover sm:h-44" unoptimized />
              </div>
            ))}
          </div>
        </section>
      ) : null}
    </div>
  );
}
