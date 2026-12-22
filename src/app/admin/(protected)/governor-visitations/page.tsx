import type { Metadata } from 'next';
import { requireAdminPage, sval, firstParam } from '@/lib/admin/server-helpers';
import { roleHasPermission } from '@/lib/auth/permissions';
import { AdminFlash } from '@/components/admin/admin-flash';
import { PowerTable, PageHeaderBar, type PowerColumn, type PowerRowData } from '@/components/admin/power-table';
import { cleanSearchTerm, parsePageParam } from '@/lib/admin/crud-helpers';
import { CONTENT_STATUS_OPTIONS } from '@/lib/admin-constants';
import { resolveImages } from '@/lib/data/public';
import { deleteVisitationAction } from './actions';

export const dynamic = 'force-dynamic';

export const metadata: Metadata = { title: "Governor Visitations" };

const COLUMNS: PowerColumn[] = [
  { key: 'title', label: 'Visitation', kind: 'primary' },
  { key: 'location', label: 'Location' },
  { key: 'visitation_date', label: 'Date', kind: 'date' },
  { key: 'views', label: 'Views', kind: 'number' },
  { key: 'content_status', label: 'Status', kind: 'badge' },
];

export default async function AdminGovernorVisitationsListPage({
  searchParams,
}: {
  searchParams: Promise<Record<string, string | string[] | undefined>>;
}) {
  const ctx = await requireAdminPage('super_admin', 'admin', 'editor', 'moderator', 'viewer');
  const sp = await searchParams;
  const search = cleanSearchTerm(firstParam(sp.search) || firstParam(sp.q));
  const statusFilter = firstParam(sp.content_status) || '';
  const { from, to, perPage, page: reqPage } = parsePageParam(sp.page, 15);

  const canWrite = roleHasPermission(ctx.role, 'content.update');

  let query = ctx.supabase
    .from('governor_visitations')
    .select('id, slug, title, visitation_date, location, featured_image, content_status, views', { count: 'exact' })
    .is('deleted_at', null);

  if (search) {
    query = query.or(`title.ilike.%${search}%,location.ilike.%${search}%`);
  }
  if (statusFilter) {
    query = query.eq('content_status', statusFilter);
  }

  const { data, error, count } = await query.order('visitation_date', { ascending: false }).range(from, to);
  const total = count ?? 0;
  const totalPages = Math.max(1, Math.ceil(total / perPage));
  const currentPage = Math.min(reqPage, totalPages);
  const rows = (error ? [] : (data ?? [])) as unknown as Record<string, unknown>[];
  const thumbs = await resolveImages(rows.map((r) => sval(r.featured_image)));

  const mappedRows: PowerRowData[] = rows.map((r, i) => ({
      id: sval(r.id),
      title: sval(r.title),
      subtitle: sval(r.location) || null,
      thumbUrl: thumbs[i]?.url ?? null,
      values: {
        location: sval(r.location),
        visitation_date: sval(r.visitation_date),
        views: Number(r.views ?? 0),
        content_status: sval(r.content_status),
      },
      editHref: `/admin/governor-visitations/${sval(r.id)}/edit`,
      publicHref: sval(r.slug) ? `/governor-visitations/${sval(r.slug)}` : '/governor-visitations',
    }));

  return (
    <div className="space-y-4">
      <PageHeaderBar
        eyebrow="Content Archive"
        title="Governor's Visitations"
        description="Record of official visitations across Kano's 44 local government areas and beyond."
        actionHref={canWrite ? '/admin/governor-visitations/new' : undefined}
        actionLabel="New Visitation"
      />
      <AdminFlash
        status={firstParam(sp.status) || firstParam(sp.msg) || null}
        error={firstParam(sp.error) || firstParam(sp.err) || null}
      />
      <PowerTable
        searchValue={search}
        searchPlaceholder="Search visitations\u2026"
        filter={{ param: 'content_status', label: 'Status', value: statusFilter, options: CONTENT_STATUS_OPTIONS }}
        columns={COLUMNS}
        rows={mappedRows}
        total={total}
        page={currentPage}
        perPage={perPage}
        showThumb
        canWrite={canWrite}
        canDeleteRow={canWrite}
        deleteAction={deleteVisitationAction}
        bulkTarget={{ mode: 'content', table: 'governor_visitations' }}
        emptyTitle={search || statusFilter ? "No matching visitations" : "No visitations yet"}
        emptyDescription={search || statusFilter ? 'Try clearing your search term or choosing a different status filter.' : 'Create the first record using the button above.'}
      />
    </div>
  );
}
