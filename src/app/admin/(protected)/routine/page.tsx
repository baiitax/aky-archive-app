import type { Metadata } from 'next';
import { requireAdminPage, sval, firstParam } from '@/lib/admin/server-helpers';
import { roleHasPermission } from '@/lib/auth/permissions';
import { AdminFlash } from '@/components/admin/admin-flash';
import { RoutineCalendar } from '@/components/admin/routine-calendar';
import { PowerTable, PageHeaderBar, type PowerColumn, type PowerRowData } from '@/components/admin/power-table';
import { cleanSearchTerm, parsePageParam } from '@/lib/admin/crud-helpers';
import { CONTENT_STATUS_OPTIONS } from '@/lib/admin-constants';
import { deleteRoutineAction } from './actions';

export const dynamic = 'force-dynamic';

export const metadata: Metadata = { title: 'Governor Routine' };

const COLUMNS: PowerColumn[] = [
  { key: 'title', label: 'Activity', kind: 'primary' },
  { key: 'routine_date', label: 'Date', kind: 'date' },
  { key: 'start_time', label: 'Start', kind: 'mono' },
  { key: 'location', label: 'Location' },
  { key: 'content_status', label: 'Status', kind: 'badge' },
];

export default async function RoutineAdminListPage({
  searchParams,
}: {
  searchParams: Promise<Record<string, string | string[] | undefined>>;
}) {
  const ctx = await requireAdminPage();
  const sp = await searchParams;
  const q = cleanSearchTerm(firstParam(sp.search) || firstParam(sp.q));
  const statusFilter = firstParam(sp.content_status) || '';
  const { from, to, perPage, page: reqPage } = parsePageParam(sp.page, 20);
  const canWrite = roleHasPermission(ctx.role, 'content.update');

  let query = ctx.supabase
    .from('governor_routine_events')
    .select('id, routine_date, title, start_time, end_time, location, content_status', { count: 'exact' })
    .is('deleted_at', null);
  if (q) query = query.or(`title.ilike.%${q}%,location.ilike.%${q}%`);
  if (statusFilter) query = query.eq('content_status', statusFilter);

  const [mainRes, calRes] = await Promise.all([
    query.order('routine_date', { ascending: false }).range(from, to),
    ctx.supabase
      .from('governor_routine_events')
      .select('id, routine_date, title, start_time')
      .is('deleted_at', null)
      .order('routine_date', { ascending: true })
      .limit(3000),
  ]);

  const total = mainRes.count ?? 0;
  const totalPages = Math.max(1, Math.ceil(total / perPage));
  const currentPage = Math.min(reqPage, totalPages);
  const rows = (mainRes.error ? [] : (mainRes.data ?? [])) as unknown as Record<string, unknown>[];
  const calEvents = ((calRes.data ?? []) as Record<string, unknown>[]).map((e) => ({
    id: sval(e.id),
    title: sval(e.title),
    start: sval(e.start_time)
      ? `${sval(e.routine_date).slice(0, 10)}T${sval(e.start_time).slice(0, 5)}:00`
      : sval(e.routine_date).slice(0, 10),
  }));

  const mappedRows: PowerRowData[] = rows.map((r) => ({
    id: sval(r.id),
    title: sval(r.title),
    subtitle: sval(r.routine_date).slice(0, 10),
    values: {
      routine_date: sval(r.routine_date),
      start_time: sval(r.start_time) ? sval(r.start_time).slice(0, 5) : '',
      location: sval(r.location),
      content_status: sval(r.content_status),
    },
    editHref: `/admin/routine/${sval(r.id)}/edit`,
  }));

  return (
    <div className="space-y-4">
      <PageHeaderBar
        eyebrow="Schedule & Engagements"
        title="Governor Routine"
        description="Daily official engagements — manage list entries below or open the calendar planner."
        actionHref={canWrite ? '/admin/routine/new' : undefined}
        actionLabel="New Routine Entry"
      />
      <AdminFlash
        status={firstParam(sp.status) || firstParam(sp.msg) || null}
        error={firstParam(sp.error) || firstParam(sp.err) || null}
      />
      <details className="rounded-2xl border border-[var(--wb-line)] bg-[var(--wb-surface)] p-4 sm:p-5">
        <summary className="cursor-pointer text-sm font-semibold text-[var(--wb-ink)]">Calendar Planner (expand)</summary>
        <div className="mt-4 overflow-x-auto">
          <RoutineCalendar events={calEvents} canEdit={canWrite} />
        </div>
      </details>
      <PowerTable
        searchValue={q}
        searchPlaceholder="Search routine title or location…"
        filter={{ param: 'content_status', label: 'Status', value: statusFilter, options: CONTENT_STATUS_OPTIONS }}
        columns={COLUMNS}
        rows={mappedRows}
        total={total}
        page={currentPage}
        perPage={perPage}
        canWrite={canWrite}
        canDeleteRow={canWrite}
        deleteAction={deleteRoutineAction}
        bulkTarget={{ mode: 'content', table: 'governor_routine_events' }}
        emptyTitle={q || statusFilter ? 'No matching routine events' : 'No routine events yet'}
        emptyDescription={q || statusFilter ? 'Try clearing your search term or choosing a different status filter.' : 'Add a schedule entry using the button above.'}
      />
    </div>
  );
}
