import type { Metadata } from 'next';
import { requireAdminPage, sval, firstParam } from '@/lib/admin/server-helpers';
import { roleHasPermission } from '@/lib/auth/permissions';
import { AdminFlash } from '@/components/admin/admin-flash';
import { PowerTable, PageHeaderBar, type PowerColumn, type PowerRowData } from '@/components/admin/power-table';
import { cleanSearchTerm, parsePageParam } from '@/lib/admin/crud-helpers';
import { CONTENT_STATUS_OPTIONS } from '@/lib/admin-constants';
import { resolveImages } from '@/lib/data/public';
import { deleteProjectAction } from './actions';

export const dynamic = 'force-dynamic';

export const metadata: Metadata = { title: "Projects Management" };

const COLUMNS: PowerColumn[] = [
  { key: 'title', label: 'Project', kind: 'primary' },
  { key: 'ministry', label: 'Ministry' },
  { key: 'category', label: 'Category' },
  { key: 'status', label: 'Project Progress', kind: 'badge' },
  { key: 'content_status', label: 'Publication', kind: 'badge' },
  { key: 'updated_at', label: 'Updated', kind: 'date' },
];

export default async function AdminProjectsListPage({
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
    .from('projects')
    .select('id, slug, title, category, ministry, status, content_status, progress, image, updated_at', { count: 'exact' })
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
  const thumbs = await resolveImages(rows.map((r) => sval(r.image)));

  const mappedRows: PowerRowData[] = rows.map((r, i) => ({
      id: sval(r.id),
      title: sval(r.title),
      subtitle: sval(r.slug) ? `/${sval(r.slug)}` : null,
      thumbUrl: thumbs[i]?.url ?? null,
      values: {
        ministry: sval(r.ministry),
        category: sval(r.category),
        status: sval(r.status),
        content_status: sval(r.content_status),
        updated_at: sval(r.updated_at),
      },
      editHref: `/admin/projects/${sval(r.id)}/edit`,
      publicHref: sval(r.slug) ? `/projects/${sval(r.slug)}` : '/projects',
    }));

  return (
    <div className="space-y-4">
      <PageHeaderBar
        eyebrow="Content Archive"
        title="Projects"
        description="Track executive and state projects by ministry, project progress, and publication status."
        actionHref={canWrite ? '/admin/projects/new' : undefined}
        actionLabel="New Project"
      />
      <AdminFlash
        status={firstParam(sp.status) || firstParam(sp.msg) || null}
        error={firstParam(sp.error) || firstParam(sp.err) || null}
      />
      <PowerTable
        searchValue={search}
        searchPlaceholder="Search projects\u2026"
        filter={{ param: 'content_status', label: 'Status', value: statusFilter, options: CONTENT_STATUS_OPTIONS }}
        columns={COLUMNS}
        rows={mappedRows}
        total={total}
        page={currentPage}
        perPage={perPage}
        showThumb
        canWrite={canWrite}
        canDeleteRow={canWrite}
        deleteAction={deleteProjectAction}
        bulkTarget={{ mode: 'content', table: 'projects' }}
        emptyTitle={search || statusFilter ? "No matching projects" : "No projects yet"}
        emptyDescription={search || statusFilter ? 'Try clearing your search term or choosing a different status filter.' : 'Create the first record using the button above.'}
      />
    </div>
  );
}
