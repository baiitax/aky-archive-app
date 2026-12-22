import type { Metadata } from 'next';
import { requireAdminPage, sval, firstParam } from '@/lib/admin/server-helpers';
import { roleHasPermission } from '@/lib/auth/permissions';
import { AdminFlash } from '@/components/admin/admin-flash';
import { PowerTable, PageHeaderBar, type PowerColumn, type PowerRowData } from '@/components/admin/power-table';
import { cleanSearchTerm, parsePageParam } from '@/lib/admin/crud-helpers';
import { CONTENT_STATUS_OPTIONS } from '@/lib/admin-constants';
import { resolveImages } from '@/lib/data/public';
import { deleteGalleryItemAction } from './actions';

export const dynamic = 'force-dynamic';

export const metadata: Metadata = { title: "Governors Gallery" };

const COLUMNS: PowerColumn[] = [
  { key: 'title', label: 'Photo', kind: 'primary' },
  { key: 'content_status', label: 'Status', kind: 'badge' },
  { key: 'created_at', label: 'Added', kind: 'date' },
];

export default async function AdminGovernorsGalleryListPage({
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
    .from('governors_gallery')
    .select('id, slug, title, description, image_path, content_status, created_at', { count: 'exact' })
    .is('deleted_at', null);

  if (search) {
    query = query.or(`title.ilike.%${search}%,description.ilike.%${search}%`);
  }
  if (statusFilter) {
    query = query.eq('content_status', statusFilter);
  }

  const { data, error, count } = await query.order('created_at', { ascending: false }).range(from, to);
  const total = count ?? 0;
  const totalPages = Math.max(1, Math.ceil(total / perPage));
  const currentPage = Math.min(reqPage, totalPages);
  const rows = (error ? [] : (data ?? [])) as unknown as Record<string, unknown>[];
  const thumbs = await resolveImages(rows.map((r) => sval(r.image_path)));

  const mappedRows: PowerRowData[] = rows.map((r, i) => ({
      id: sval(r.id),
      title: sval(r.title),
      subtitle: sval(r.description) || null,
      thumbUrl: thumbs[i]?.url ?? null,
      values: {
        content_status: sval(r.content_status),
        created_at: sval(r.created_at),
      },
      editHref: `/admin/governors-gallery/${sval(r.id)}/edit`,
      publicHref: '/governors-gallery',
    }));

  return (
    <div className="space-y-4">
      <PageHeaderBar
        eyebrow="Content Archive"
        title="Governor's Gallery"
        description="Curated photographic archive with verified local or Storage thumbnails."
        actionHref={canWrite ? '/admin/governors-gallery/new' : undefined}
        actionLabel="Upload Photos"
      />
      <AdminFlash
        status={firstParam(sp.status) || firstParam(sp.msg) || null}
        error={firstParam(sp.error) || firstParam(sp.err) || null}
      />
      <PowerTable
        searchValue={search}
        searchPlaceholder="Search photo items\u2026"
        filter={{ param: 'content_status', label: 'Status', value: statusFilter, options: CONTENT_STATUS_OPTIONS }}
        columns={COLUMNS}
        rows={mappedRows}
        total={total}
        page={currentPage}
        perPage={perPage}
        showThumb
        canWrite={canWrite}
        canDeleteRow={canWrite}
        deleteAction={deleteGalleryItemAction}
        bulkTarget={{ mode: 'content', table: 'governors_gallery' }}
        emptyTitle={search || statusFilter ? "No matching photo items" : "No photo items yet"}
        emptyDescription={search || statusFilter ? 'Try clearing your search term or choosing a different status filter.' : 'Create the first record using the button above.'}
      />
    </div>
  );
}
