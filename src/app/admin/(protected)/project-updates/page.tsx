import type { Metadata } from 'next';
import { requireAdminPage, sval, firstParam } from '@/lib/admin/server-helpers';
import { roleHasPermission } from '@/lib/auth/permissions';
import { AdminFlash } from '@/components/admin/admin-flash';
import { PowerTable, PageHeaderBar, type PowerColumn, type PowerRowData } from '@/components/admin/power-table';
import { cleanSearchTerm, parsePageParam } from '@/lib/admin/crud-helpers';
import { CONTENT_STATUS_OPTIONS } from '@/lib/admin-constants';
import { deleteProjectUpdateAction } from './actions';

export const dynamic = 'force-dynamic';

export const metadata: Metadata = { title: "Project Updates" };

const COLUMNS: PowerColumn[] = [
  { key: 'title', label: 'Update', kind: 'primary' },
  { key: 'project', label: 'Project' },
  { key: 'update_date', label: 'Update Date', kind: 'date' },
  { key: 'content_status', label: 'Status', kind: 'badge' },
];

export default async function AdminProjectUpdatesListPage({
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
    .from('project_updates')
    .select('id, project_id, title, update_date, content_status', { count: 'exact' })
    .is('deleted_at', null);

  if (search) {
    query = query.ilike('title', `%${search}%`);
  }
  if (statusFilter) {
    query = query.eq('content_status', statusFilter);
  }

  const { data, error, count } = await query.order('update_date', { ascending: false }).range(from, to);
  const total = count ?? 0;
  const totalPages = Math.max(1, Math.ceil(total / perPage));
  const currentPage = Math.min(reqPage, totalPages);
  const rows = (error ? [] : (data ?? [])) as unknown as Record<string, unknown>[];
  const { data: projData } = await ctx.supabase.from('projects').select('id, title').is('deleted_at', null).limit(3000);
  const projectTitles = new Map<string, string>(((projData ?? []) as Record<string, unknown>[]).map((p) => [sval(p.id), sval(p.title)]));
  const mappedRows: PowerRowData[] = rows.map((r) => ({
      id: sval(r.id),
      title: sval(r.title),
      values: {
        project: projectTitles.get(sval(r.project_id)) || sval(r.project_id),
        update_date: sval(r.update_date),
        content_status: sval(r.content_status),
      },
      editHref: `/admin/project-updates/${sval(r.id)}/edit`,
    }));

  return (
    <div className="space-y-4">
      <PageHeaderBar
        eyebrow="Content Archive"
        title="Project Updates"
        description="Progress reports filed against state projects, with publication status controls."
        actionHref={canWrite ? '/admin/project-updates/new' : undefined}
        actionLabel="New Update"
      />
      <AdminFlash
        status={firstParam(sp.status) || firstParam(sp.msg) || null}
        error={firstParam(sp.error) || firstParam(sp.err) || null}
      />
      <PowerTable
        searchValue={search}
        searchPlaceholder="Search project updates\u2026"
        filter={{ param: 'content_status', label: 'Status', value: statusFilter, options: CONTENT_STATUS_OPTIONS }}
        columns={COLUMNS}
        rows={mappedRows}
        total={total}
        page={currentPage}
        perPage={perPage}
        
        canWrite={canWrite}
        canDeleteRow={canWrite}
        deleteAction={deleteProjectUpdateAction}
        bulkTarget={{ mode: 'content', table: 'project_updates' }}
        emptyTitle={search || statusFilter ? "No matching project updates" : "No project updates yet"}
        emptyDescription={search || statusFilter ? 'Try clearing your search term or choosing a different status filter.' : 'Create the first record using the button above.'}
      />
    </div>
  );
}
