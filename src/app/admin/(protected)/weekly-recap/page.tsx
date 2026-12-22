import type { Metadata } from 'next';
import { requireAdminPage, sval, firstParam } from '@/lib/admin/server-helpers';
import { roleHasPermission } from '@/lib/auth/permissions';
import { AdminFlash } from '@/components/admin/admin-flash';
import { PowerTable, PageHeaderBar, type PowerColumn, type PowerRowData } from '@/components/admin/power-table';
import { cleanSearchTerm, parsePageParam } from '@/lib/admin/crud-helpers';
import { CONTENT_STATUS_OPTIONS } from '@/lib/admin-constants';
import { deleteWeeklyRecapAction } from './actions';

export const dynamic = 'force-dynamic';

export const metadata: Metadata = { title: "Weekly Recap" };

const COLUMNS: PowerColumn[] = [
  { key: 'title', label: 'Recap', kind: 'primary' },
  { key: 'recap_date', label: 'Recap Date', kind: 'date' },
  { key: 'content_status', label: 'Status', kind: 'badge' },
];

export default async function AdminWeeklyRecapListPage({
  searchParams,
}: {
  searchParams: Promise<Record<string, string | string[] | undefined>>;
}) {
  const ctx = await requireAdminPage();
  const sp = await searchParams;
  const search = cleanSearchTerm(firstParam(sp.search) || firstParam(sp.q));
  const statusFilter = firstParam(sp.content_status) || '';
  const { from, to, perPage, page: reqPage } = parsePageParam(sp.page, 20);

  const canWrite = roleHasPermission(ctx.role, 'content.update');

  let query = ctx.supabase
    .from('weekly_recaps')
    .select('id, title, recap_date, content_status', { count: 'exact' })
    .is('deleted_at', null);

  if (search) {
    query = query.ilike('title', `%${search}%`);
  }
  if (statusFilter) {
    query = query.eq('content_status', statusFilter);
  }

  const { data, error, count } = await query.order('recap_date', { ascending: false }).range(from, to);
  const total = count ?? 0;
  const totalPages = Math.max(1, Math.ceil(total / perPage));
  const currentPage = Math.min(reqPage, totalPages);
  const rows = (error ? [] : (data ?? [])) as unknown as Record<string, unknown>[];

  const mappedRows: PowerRowData[] = rows.map((r) => ({
      id: sval(r.id),
      title: sval(r.title),
      values: {
        recap_date: sval(r.recap_date),
        content_status: sval(r.content_status),
      },
      editHref: `/admin/weekly-recap/${sval(r.id)}/edit`,
    }));

  return (
    <div className="space-y-4">
      <PageHeaderBar
        eyebrow="Content Archive"
        title="Weekly Recap"
        description="Weekly summaries of the Governor\u2019s official schedule and engagements."
        actionHref={canWrite ? '/admin/weekly-recap/new' : undefined}
        actionLabel="New Recap"
      />
      <AdminFlash
        status={firstParam(sp.status) || firstParam(sp.msg) || null}
        error={firstParam(sp.error) || firstParam(sp.err) || null}
      />
      <PowerTable
        searchValue={search}
        searchPlaceholder="Search weekly recaps\u2026"
        filter={{ param: 'content_status', label: 'Status', value: statusFilter, options: CONTENT_STATUS_OPTIONS }}
        columns={COLUMNS}
        rows={mappedRows}
        total={total}
        page={currentPage}
        perPage={perPage}
        
        canWrite={canWrite}
        canDeleteRow={canWrite}
        deleteAction={deleteWeeklyRecapAction}
        bulkTarget={{ mode: 'content', table: 'weekly_recaps' }}
        emptyTitle={search || statusFilter ? "No matching weekly recaps" : "No weekly recaps yet"}
        emptyDescription={search || statusFilter ? 'Try clearing your search term or choosing a different status filter.' : 'Create the first record using the button above.'}
      />
    </div>
  );
}
