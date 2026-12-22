import type { Metadata } from 'next';
import { requireAdminPage, sval, firstParam } from '@/lib/admin/server-helpers';
import { roleHasPermission } from '@/lib/auth/permissions';
import { AdminFlash } from '@/components/admin/admin-flash';
import { PowerTable, PageHeaderBar, type PowerColumn, type PowerRowData } from '@/components/admin/power-table';
import { cleanSearchTerm, parsePageParam } from '@/lib/admin/crud-helpers';
import { CONTENT_STATUS_OPTIONS } from '@/lib/admin-constants';
import { deleteMinistryAction } from './actions';

export const dynamic = 'force-dynamic';

export const metadata: Metadata = { title: "Ministries" };

const COLUMNS: PowerColumn[] = [
  { key: 'title', label: 'Ministry', kind: 'primary' },
  { key: 'slug', label: 'Slug', kind: 'mono' },
  { key: 'content_status', label: 'Status', kind: 'badge' },
  { key: 'created_at', label: 'Created', kind: 'date' },
];

export default async function AdminMinistriesListPage({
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
    .from('ministries')
    .select('id, name, slug, content_status, created_at', { count: 'exact' })
    .is('deleted_at', null);

  if (search) {
    query = query.ilike('name', `%${search}%`);
  }
  if (statusFilter) {
    query = query.eq('content_status', statusFilter);
  }

  const { data, error, count } = await query.order('name', { ascending: true }).range(from, to);
  const total = count ?? 0;
  const totalPages = Math.max(1, Math.ceil(total / perPage));
  const currentPage = Math.min(reqPage, totalPages);
  const rows = (error ? [] : (data ?? [])) as unknown as Record<string, unknown>[];

  const mappedRows: PowerRowData[] = rows.map((r) => ({
      id: sval(r.id),
      title: sval(r.name),
      subtitle: `/${sval(r.slug)}`,
      values: {
        slug: sval(r.slug),
        content_status: sval(r.content_status),
        created_at: sval(r.created_at),
      },
      editHref: `/admin/ministries/${sval(r.id)}/edit`,
    }));

  return (
    <div className="space-y-4">
      <PageHeaderBar
        eyebrow="Content Archive"
        title="Ministries & MDAs"
        description="Ministries, departments, and agencies referenced across projects and governance records."
        actionHref={canWrite ? '/admin/ministries/new' : undefined}
        actionLabel="New Ministry"
      />
      <AdminFlash
        status={firstParam(sp.status) || firstParam(sp.msg) || null}
        error={firstParam(sp.error) || firstParam(sp.err) || null}
      />
      <PowerTable
        searchValue={search}
        searchPlaceholder="Search ministrys\u2026"
        filter={{ param: 'content_status', label: 'Status', value: statusFilter, options: CONTENT_STATUS_OPTIONS }}
        columns={COLUMNS}
        rows={mappedRows}
        total={total}
        page={currentPage}
        perPage={perPage}
        
        canWrite={canWrite}
        canDeleteRow={canWrite}
        deleteAction={deleteMinistryAction}
        bulkTarget={{ mode: 'content', table: 'ministries' }}
        emptyTitle={search || statusFilter ? "No matching ministrys" : "No ministrys yet"}
        emptyDescription={search || statusFilter ? 'Try clearing your search term or choosing a different status filter.' : 'Create the first record using the button above.'}
      />
    </div>
  );
}
