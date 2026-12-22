import type { Metadata } from 'next';
import { requireAdminPage, sval, firstParam } from '@/lib/admin/server-helpers';
import { roleHasPermission } from '@/lib/auth/permissions';
import { AdminFlash } from '@/components/admin/admin-flash';
import { PowerTable, PageHeaderBar, type PowerColumn, type PowerRowData } from '@/components/admin/power-table';
import { cleanSearchTerm, parsePageParam } from '@/lib/admin/crud-helpers';
import { CONTENT_STATUS_OPTIONS } from '@/lib/admin-constants';
import { deletePressReleaseAction } from './actions';

export const dynamic = 'force-dynamic';

export const metadata: Metadata = { title: "Press Releases" };

const COLUMNS: PowerColumn[] = [
  { key: 'title', label: 'Press Release', kind: 'primary' },
  { key: 'release_date', label: 'Release Date', kind: 'date' },
  { key: 'views', label: 'Views', kind: 'number' },
  { key: 'content_status', label: 'Status', kind: 'badge' },
];

export default async function AdminPressReleasesListPage({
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
    .from('press_releases')
    .select('id, slug, title, release_date, content_status, views, created_at', { count: 'exact' })
    .is('deleted_at', null);

  if (search) {
    query = query.ilike('title', `%${search}%`);
  }
  if (statusFilter) {
    query = query.eq('content_status', statusFilter);
  }

  const { data, error, count } = await query.order('release_date', { ascending: false }).range(from, to);
  const total = count ?? 0;
  const totalPages = Math.max(1, Math.ceil(total / perPage));
  const currentPage = Math.min(reqPage, totalPages);
  const rows = (error ? [] : (data ?? [])) as unknown as Record<string, unknown>[];

  const mappedRows: PowerRowData[] = rows.map((r) => ({
      id: sval(r.id),
      title: sval(r.title),
      values: {
        release_date: sval(r.release_date),
        views: Number(r.views ?? 0),
        content_status: sval(r.content_status),
      },
      editHref: `/admin/press-releases/${sval(r.id)}/edit`,
      viewHref: `/admin/press-releases/${sval(r.id)}`,
      publicHref: sval(r.slug) ? `/press-releases/${sval(r.slug)}` : '/press-releases',
    }));

  return (
    <div className="space-y-4">
      <PageHeaderBar
        eyebrow="Content Archive"
        title="Press Releases"
        description="Official government press releases and media statements."
        actionHref={canWrite ? '/admin/press-releases/new' : undefined}
        actionLabel="New Press Release"
      />
      <AdminFlash
        status={firstParam(sp.status) || firstParam(sp.msg) || null}
        error={firstParam(sp.error) || firstParam(sp.err) || null}
      />
      <PowerTable
        searchValue={search}
        searchPlaceholder="Search press releases\u2026"
        filter={{ param: 'content_status', label: 'Status', value: statusFilter, options: CONTENT_STATUS_OPTIONS }}
        columns={COLUMNS}
        rows={mappedRows}
        total={total}
        page={currentPage}
        perPage={perPage}
        
        canWrite={canWrite}
        canDeleteRow={canWrite}
        deleteAction={deletePressReleaseAction}
        bulkTarget={{ mode: 'content', table: 'press_releases' }}
        emptyTitle={search || statusFilter ? "No matching press releases" : "No press releases yet"}
        emptyDescription={search || statusFilter ? 'Try clearing your search term or choosing a different status filter.' : 'Create the first record using the button above.'}
      />
    </div>
  );
}
