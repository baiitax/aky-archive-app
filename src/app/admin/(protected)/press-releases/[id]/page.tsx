import type { Metadata } from 'next';
import Link from 'next/link';
import { redirect } from 'next/navigation';
import { requireAdminPage, findAdminRow, sval, flashUrl, isUuid } from '@/lib/admin/server-helpers';
import { SafeRichHtml } from '@/components/public/safe-rich-html';
import { formatMDay } from '@/lib/text';
import { roleHasPermission } from '@/lib/auth/permissions';
import { PowerStatusBadge } from '@/components/admin/power-table';

export const dynamic = 'force-dynamic';

export const metadata: Metadata = { title: 'View Press Release' };

export default async function ViewPressReleasePage({ params }: { params: Promise<{ id: string }> }) {
  const ctx = await requireAdminPage();
  const { id } = await params;
  if (!isUuid(id) && !/^\d+$/.test(id)) {
    redirect(flashUrl('/admin/press-releases', 'error', 'Invalid press release ID.'));
  }
  const row = await findAdminRow(ctx.supabase, 'press_releases', id);
  if (!row) {
    redirect(flashUrl('/admin/press-releases', 'error', 'Press release not found.'));
  }

  const pdfPath = sval(row.pdf_path);
  const hasStoragePdf = Boolean(sval(row.pdf_storage_path));
  const pdfHref = hasStoragePdf
    ? `/api/documents/${sval(row.id)}?kind=press`
    : pdfPath.startsWith('https://')
      ? `/api/documents/${sval(row.id)}?kind=press`
      : null;
  const canWrite = roleHasPermission(ctx.role, 'content.update');
  const rid = sval(row.id);

  return (
    <div className="space-y-4">
      <div className="flex flex-col justify-between gap-4 rounded-2xl border border-[var(--wb-line)] bg-[var(--wb-surface)] p-5 sm:flex-row sm:items-start sm:p-6">
        <div className="min-w-0">
          <p className="font-mono text-[10px] font-semibold uppercase tracking-[0.16em] text-[#0B4D32] dark:text-emerald-300">Press Release</p>
          <h1 className="mt-1 font-serif text-2xl font-semibold leading-snug text-[var(--wb-ink)] sm:text-3xl [overflow-wrap:anywhere]">{sval(row.title)}</h1>
          <div className="mt-2 flex flex-wrap items-center gap-3 text-xs text-[var(--wb-muted)]">
            <span>{formatMDay(sval(row.release_date))}</span>
            <span>·</span>
            <span>{Number(row.views ?? 0).toLocaleString()} views</span>
            {row.content_status ? <PowerStatusBadge value={sval(row.content_status)} /> : null}
          </div>
        </div>
        <div className="flex flex-wrap items-center gap-2">
          <Link href="/admin/press-releases" className="inline-flex min-h-[40px] items-center rounded-xl border border-[var(--wb-line-strong)] px-3.5 text-xs font-semibold text-[var(--wb-ink)] hover:border-[#0B4D32]">
            Back to list
          </Link>
          {canWrite ? (
            <Link href={`/admin/press-releases/${rid}/edit`} className="inline-flex min-h-[40px] items-center rounded-xl bg-[#0B4D32] px-4 text-xs font-semibold text-white hover:bg-[#093d28]">
              Edit release
            </Link>
          ) : null}
        </div>
      </div>

      <article className="rounded-2xl border border-[var(--wb-line)] bg-[var(--wb-surface)] p-5 sm:p-8">
        <div className="wb-rich-body">
          <SafeRichHtml html={sval(row.content)} />
        </div>
        {pdfHref ? (
          <div className="mt-6 border-t border-[var(--wb-line)] pt-5">
            <a href={pdfHref} target="_blank" rel="noopener noreferrer" className="inline-flex min-h-[42px] items-center rounded-xl bg-[#E8F3EE] px-4 text-xs font-semibold text-[#0B4D32] hover:bg-[#d6ebdf] dark:bg-emerald-500/15 dark:text-emerald-300">
              View PDF document
            </a>
          </div>
        ) : null}
      </article>
    </div>
  );
}
