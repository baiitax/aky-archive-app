import type { Metadata } from 'next';
import { requireAdminPage, sval, firstParam } from '@/lib/admin/server-helpers';
import { roleHasPermission } from '@/lib/auth/permissions';
import { AdminFlash } from '@/components/admin/admin-flash';
import { PowerTable, PageHeaderBar, type PowerColumn, type PowerRowData } from '@/components/admin/power-table';
import { cleanSearchTerm, parsePageParam } from '@/lib/admin/crud-helpers';
import { CONTENT_STATUS_OPTIONS } from '@/lib/admin-constants';
import { deleteMeetingAction } from './actions';

export const dynamic = 'force-dynamic';

export const metadata: Metadata = { title: "Council Meetings" };

const COLUMNS: PowerColumn[] = [
  { key: 'title', label: 'Meeting', kind: 'primary' },
  { key: 'date', label: 'Date', kind: 'date' },
  { key: 'views', label: 'Views', kind: 'number' },
  { key: 'content_status', label: 'Status', kind: 'badge' },
];

export default async function AdminCouncilMeetingsListPage({
  searchParams,
}: {
  searchParams: Promise<Record<string, string | string[] | undefined>>;
}) {
  const ctx = await requireAdminPage('super_admin', 'admin', 'editor', 'moderator', 'viewer');
  const sp = await searchParams;
  const search = cleanSearchTerm(firstParam(sp.search) || firstParam(sp.q));
  const statusFilter = firstParam(sp.content_status) || '';
  const { from, to, perPage, page: reqPage } = parsePageParam(sp.page, 10);

  const canWrite = roleHasPermission(ctx.role, 'content.update');

  let query = ctx.supabase
    .from('council_meetings')
    .select('id, slug, title, date, content_status, views, created_at', { count: 'exact' })
    .is('deleted_at', null);

  if (search) {
    query = query.or(`title.ilike.%${search}%,description.ilike.%${search}%`);
  }
  if (statusFilter) {
    query = query.eq('content_status', statusFilter);
  }

  const { data, error, count } = await query.order('date', { ascending: false }).range(from, to);
  const total = count ?? 0;
  const totalPages = Math.max(1, Math.ceil(total / perPage));
  const currentPage = Math.min(reqPage, totalPages);
  const rows = (error ? [] : (data ?? [])) as unknown as Record<string, unknown>[];

  const mappedRows: PowerRowData[] = rows.map((r) => ({
      id: sval(r.id),
      title: sval(r.title),
      values: {
        date: sval(r.date),
        views: Number(r.views ?? 0),
        content_status: sval(r.content_status),
      },
      editHref: `/admin/council-meetings/${sval(r.id)}/edit`,
      viewHref: `/admin/council-meetings/${sval(r.id)}`,
      publicHref: sval(r.slug) ? `/council-meetings/${sval(r.slug)}` : '/council-meetings',
    }));

  return (
    <div className="space-y-4">
      <PageHeaderBar
        eyebrow="Content Archive"
        title="Council Meetings"
        description="Executive council sittings, meeting dates, public views, and publication state."
        actionHref={canWrite ? '/admin/council-meetings/new' : undefined}
        actionLabel="New Meeting"
      />
      <AdminFlash
        status={firstParam(sp.status) || firstParam(sp.msg) || null}
        error={firstParam(sp.error) || firstParam(sp.err) || null}
      />
      <PowerTable
        searchValue={search}
        searchPlaceholder="Search council meetings\u2026"
        filter={{ param: 'content_status', label: 'Status', value: statusFilter, options: CONTENT_STATUS_OPTIONS }}
        columns={COLUMNS}
        rows={mappedRows}
        total={total}
        page={currentPage}
        perPage={perPage}
        
        canWrite={canWrite}
        canDeleteRow={canWrite}
        deleteAction={deleteMeetingAction}
        bulkTarget={{ mode: 'content', table: 'council_meetings' }}
        emptyTitle={search || statusFilter ? "No matching council meetings" : "No council meetings yet"}
        emptyDescription={search || statusFilter ? 'Try clearing your search term or choosing a different status filter.' : 'Create the first record using the button above.'}
      />
    </div>
  );
}
