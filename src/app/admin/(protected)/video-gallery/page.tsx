import type { Metadata } from 'next';
import { requireAdminPage, sval, firstParam } from '@/lib/admin/server-helpers';
import { roleHasPermission } from '@/lib/auth/permissions';
import { AdminFlash } from '@/components/admin/admin-flash';
import { PowerTable, PageHeaderBar, type PowerColumn, type PowerRowData } from '@/components/admin/power-table';
import { cleanSearchTerm, parsePageParam } from '@/lib/admin/crud-helpers';
import { CONTENT_STATUS_OPTIONS } from '@/lib/admin-constants';
import { resolveImages } from '@/lib/data/public';
import { deleteVideoAction } from './actions';

export const dynamic = 'force-dynamic';

export const metadata: Metadata = { title: "Video Gallery" };

const COLUMNS: PowerColumn[] = [
  { key: 'title', label: 'Video', kind: 'primary' },
  { key: 'source', label: 'Source' },
  { key: 'content_status', label: 'Status', kind: 'badge' },
  { key: 'created_at', label: 'Added', kind: 'date' },
];

export default async function AdminVideoGalleryListPage({
  searchParams,
}: {
  searchParams: Promise<Record<string, string | string[] | undefined>>;
}) {
  const ctx = await requireAdminPage('super_admin', 'admin', 'editor', 'moderator', 'viewer');
  const sp = await searchParams;
  const search = cleanSearchTerm(firstParam(sp.search) || firstParam(sp.q));
  const statusFilter = firstParam(sp.content_status) || '';
  const { from, to, perPage, page: reqPage } = parsePageParam(sp.page, 20);

  const canWrite = roleHasPermission(ctx.role, 'content.update');

  let query = ctx.supabase
    .from('video_gallery')
    .select('id, slug, title, video_url, video_path, thumbnail_url, content_status, created_at', { count: 'exact' })
    .is('deleted_at', null);

  if (search) {
    query = query.ilike('title', `%${search}%`);
  }
  if (statusFilter) {
    query = query.eq('content_status', statusFilter);
  }

  const { data, error, count } = await query.order('created_at', { ascending: false }).range(from, to);
  const total = count ?? 0;
  const totalPages = Math.max(1, Math.ceil(total / perPage));
  const currentPage = Math.min(reqPage, totalPages);
  const rows = (error ? [] : (data ?? [])) as unknown as Record<string, unknown>[];
  const thumbs = await resolveImages(rows.map((r) => sval(r.thumbnail_url)));

  const mappedRows: PowerRowData[] = rows.map((r, i) => ({
      id: sval(r.id),
      title: sval(r.title),
      thumbUrl: thumbs[i]?.url ?? null,
      values: {
        source: sval(r.video_url) || sval(r.video_path),
        content_status: sval(r.content_status),
        created_at: sval(r.created_at),
      },
      editHref: `/admin/video-gallery/${sval(r.id)}/edit`,
      publicHref: '/video-gallery',
    }));

  return (
    <div className="space-y-4">
      <PageHeaderBar
        eyebrow="Content Archive"
        title="Video Gallery"
        description="Official video records with thumbnail previews and publication status."
        actionHref={canWrite ? '/admin/video-gallery/new' : undefined}
        actionLabel="Add Video"
      />
      <AdminFlash
        status={firstParam(sp.status) || firstParam(sp.msg) || null}
        error={firstParam(sp.error) || firstParam(sp.err) || null}
      />
      <PowerTable
        searchValue={search}
        searchPlaceholder="Search video items\u2026"
        filter={{ param: 'content_status', label: 'Status', value: statusFilter, options: CONTENT_STATUS_OPTIONS }}
        columns={COLUMNS}
        rows={mappedRows}
        total={total}
        page={currentPage}
        perPage={perPage}
        showThumb
        canWrite={canWrite}
        canDeleteRow={canWrite}
        deleteAction={deleteVideoAction}
        bulkTarget={{ mode: 'content', table: 'video_gallery' }}
        emptyTitle={search || statusFilter ? "No matching video items" : "No video items yet"}
        emptyDescription={search || statusFilter ? 'Try clearing your search term or choosing a different status filter.' : 'Create the first record using the button above.'}
      />
    </div>
  );
}
