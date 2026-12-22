import type { Metadata } from 'next';
import Link from 'next/link';
import { LuChevronLeft, LuChevronRight, LuScrollText } from 'react-icons/lu';
import { requireAdminPage, sval, firstParam } from '@/lib/admin/server-helpers';
import { cleanSearchTerm, parsePageParam } from '@/lib/admin/crud-helpers';
import { formatAdminDateTime } from '@/lib/text';

export const dynamic = 'force-dynamic';

export const metadata: Metadata = { title: 'Audit Logs' };

function isRecord(v: unknown): v is Record<string, unknown> {
  return Boolean(v) && typeof v === 'object' && !Array.isArray(v);
}

function flattenSnapshot(snap: unknown): Map<string, string> {
  const m = new Map<string, string>();
  const items = Array.isArray(snap) ? snap : snap !== undefined && snap !== null ? [snap] : [];
  for (const item of items) {
    if (!isRecord(item)) continue;
    const prefix = sval(item.id).slice(0, 8);
    for (const [k, v] of Object.entries(item)) {
      if (k === 'id' && items.length === 1) continue;
      const key = items.length > 1 ? `${prefix ? `${prefix}… ` : ''}${k}` : k;
      const val = v === null || v === undefined ? '' : typeof v === 'object' ? JSON.stringify(v) : String(v);
      m.set(key, val);
    }
  }
  return m;
}

function ChangeDiff({ metadata }: { metadata: unknown }) {
  if (!isRecord(metadata)) return null;
  const hasBefore = 'before' in metadata;
  const hasAfter = 'after' in metadata;
  const otherMeta = Object.entries(metadata).filter(([k]) => k !== 'before' && k !== 'after' && k !== 'role');

  if (!hasBefore && !hasAfter) {
    return otherMeta.length > 0 ? (
      <dl className="mt-3 grid grid-cols-1 gap-2 rounded-xl bg-[var(--wb-surface-muted)] p-3 text-xs sm:grid-cols-2">
        {otherMeta.map(([k, v]) => (
          <div key={k} className="min-w-0">
            <dt className="font-mono text-[10px] uppercase text-[var(--wb-muted)]">{k}</dt>
            <dd className="break-all font-mono text-[var(--wb-ink-soft)]">{typeof v === 'string' ? v : JSON.stringify(v)}</dd>
          </div>
        ))}
      </dl>
    ) : null;
  }

  const bMap = flattenSnapshot(metadata.before);
  const aMap = flattenSnapshot(metadata.after);
  const keys = [...new Set([...bMap.keys(), ...aMap.keys()])];
  const changes = keys
    .map((k) => ({ key: k, before: bMap.get(k) ?? '', after: aMap.get(k) ?? '' }))
    .filter((c) => c.before !== c.after);

  return (
    <div className="mt-3 overflow-hidden rounded-xl border border-[var(--wb-line)]">
      <div className="flex items-center justify-between bg-[var(--wb-surface-muted)] px-3 py-2 font-mono text-[10px] uppercase tracking-wider text-[var(--wb-muted)]">
        <span>Recorded changes</span>
        <span>{changes.length} field{changes.length === 1 ? '' : 's'}</span>
      </div>
      {changes.length === 0 ? (
        <p className="px-3 py-3 text-xs text-[var(--wb-muted)]">Snapshot recorded (no field-level difference in stored keys).</p>
      ) : (
        <div className="divide-y divide-[var(--wb-line)]">
          {changes.slice(0, 30).map((c) => (
            <div key={c.key} className="grid grid-cols-1 gap-2 px-3 py-2 text-xs sm:grid-cols-3 sm:items-start">
              <span className="font-mono font-semibold text-[var(--wb-ink)] [overflow-wrap:anywhere] sm:col-span-1">{c.key}</span>
              <span className="min-w-0 rounded-lg bg-red-500/5 px-2 py-1 font-mono text-[11px] text-red-800 dark:text-red-300 [overflow-wrap:anywhere]">
                {c.before || '(empty)'}
              </span>
              <span className="min-w-0 rounded-lg bg-emerald-500/5 px-2 py-1 font-mono text-[11px] text-emerald-800 dark:text-emerald-300 [overflow-wrap:anywhere]">
                {c.after || '(empty)'}
              </span>
            </div>
          ))}
        </div>
      )}
      {changes.length > 30 ? <p className="px-3 py-2 text-[11px] text-[var(--wb-muted)]">+{changes.length - 30} more changed fields not expanded here.</p> : null}
    </div>
  );
}

export default async function AuditLogsPage({
  searchParams,
}: {
  searchParams: Promise<Record<string, string | string[] | undefined>>;
}) {
  const ctx = await requireAdminPage('super_admin', 'admin');
  const sp = await searchParams;
  const actionFilter = cleanSearchTerm(firstParam(sp.q) || firstParam(sp.search));
  const { from, to, perPage, page: reqPage } = parsePageParam(sp.page, 30);

  let q = ctx.supabase
    .from('audit_logs')
    .select('id, actor_user_id, action, entity_type, entity_id, summary, metadata, created_at', { count: 'exact' });
  if (actionFilter) q = q.or(`action.ilike.%${actionFilter}%,entity_type.ilike.%${actionFilter}%,summary.ilike.%${actionFilter}%`);

  const { data, error, count } = await q.order('created_at', { ascending: false }).range(from, to);
  const total = count ?? 0;
  const totalPages = Math.max(1, Math.ceil(total / perPage));
  const currentPage = Math.min(reqPage, totalPages);
  const rows = (error ? [] : (data ?? [])) as unknown as Record<string, unknown>[];

  const actorIds = [...new Set(rows.map((r) => sval(r.actor_user_id)).filter(Boolean))];
  const nameMap = new Map<string, string>();
  if (actorIds.length > 0) {
    const { data: profs } = await ctx.supabase.from('profiles').select('id, full_name, username, email').in('id', actorIds);
    for (const p of (profs ?? []) as Record<string, unknown>[]) {
      nameMap.set(sval(p.id), sval(p.full_name) || sval(p.username) || sval(p.email));
    }
  }

  const pageHref = (p: number) => {
    const params = new URLSearchParams();
    if (actionFilter) params.set('q', actionFilter);
    if (p > 1) params.set('page', String(p));
    const qs = params.toString();
    return `/admin/audit-logs${qs ? `?${qs}` : ''}`;
  };

  return (
    <div className="space-y-4">
      <div className="flex flex-col justify-between gap-4 rounded-2xl border border-[var(--wb-line)] bg-[var(--wb-surface)] p-5 sm:flex-row sm:items-center sm:p-6">
        <div>
          <p className="font-mono text-[10px] font-semibold uppercase tracking-[0.16em] text-[#0B4D32] dark:text-emerald-300">Immutable Trail · Append Only</p>
          <h1 className="mt-1 font-serif text-2xl font-semibold text-[var(--wb-ink)] sm:text-3xl">Audit Logs</h1>
          <p className="mt-1.5 text-xs text-[var(--wb-muted)] sm:text-sm">Read-only record of administrative and editorial actions. Logs cannot be edited or deleted from the workbench.</p>
        </div>
        <span className="self-start rounded-full bg-[var(--wb-surface-muted)] px-3 py-1 font-mono text-xs text-[var(--wb-muted)]">{total.toLocaleString()} entries</span>
      </div>

      <form method="GET" action="/admin/audit-logs" className="flex flex-wrap items-center gap-2 rounded-2xl border border-[var(--wb-line)] bg-[var(--wb-surface)] p-4">
        <label htmlFor="audit-q" className="sr-only">Search audit logs</label>
        <input
          id="audit-q"
          type="text"
          name="q"
          placeholder="Filter by action, module, or summary…"
          defaultValue={actionFilter}
          className="min-w-0 flex-1 rounded-xl border border-[var(--wb-line-strong)] bg-[var(--wb-surface)] px-3.5 py-2.5 text-xs text-[var(--wb-ink)] outline-none focus:border-[#0B4D32] sm:text-sm"
        />
        <button type="submit" className="min-h-[40px] rounded-xl bg-[#0B4D32] px-4 text-xs font-semibold text-white hover:bg-[#093d28]">Filter</button>
        {actionFilter ? (
          <Link href="/admin/audit-logs" className="inline-flex min-h-[40px] items-center rounded-xl border border-[var(--wb-line-strong)] px-3 text-xs font-semibold text-[var(--wb-ink-soft)]">Reset</Link>
        ) : null}
      </form>

      <div className="rounded-2xl border border-[var(--wb-line)] bg-[var(--wb-surface)]">
        {rows.length === 0 ? (
          <div className="flex flex-col items-center px-6 py-16 text-center">
            <LuScrollText className="h-10 w-10 text-[#0B4D32]/50 dark:text-emerald-300/50" aria-hidden="true" />
            <p className="mt-3 font-serif text-lg font-semibold text-[var(--wb-ink)]">No audit log entries found</p>
            <p className="mt-1 text-xs text-[var(--wb-muted)]">Actions taken in the workbench will appear here in chronological order.</p>
          </div>
        ) : (
          <ul className="divide-y divide-[var(--wb-line)]">
            {rows.map((r) => {
              const actorId = sval(r.actor_user_id);
              const actor = actorId ? nameMap.get(actorId) || `${actorId.slice(0, 8)}…` : 'System';
              const meta = isRecord(r.metadata) ? r.metadata : {};
              const roleTag = sval(meta.role);
              return (
                <li key={sval(r.id)} className="px-4 py-3.5 sm:px-5">
                  <div className="flex flex-col gap-2 sm:flex-row sm:items-start sm:justify-between sm:gap-4">
                    <div className="min-w-0">
                      <p className="text-xs font-semibold leading-relaxed text-[var(--wb-ink)] sm:text-sm [overflow-wrap:anywhere]">{sval(r.summary) || sval(r.action)}</p>
                      <div className="mt-1.5 flex flex-wrap items-center gap-2 text-[11px] text-[var(--wb-muted)]">
                        <span className="font-medium text-[var(--wb-ink-soft)]">{actor}</span>
                        <span aria-hidden="true">·</span>
                        <code className="rounded bg-[var(--wb-surface-muted)] px-1.5 py-0.5 font-mono text-[10px] text-[var(--wb-ink-soft)]">{sval(r.action)}</code>
                        <span className="font-mono text-[11px]">{sval(r.entity_type)}</span>
                        {roleTag ? <span className="rounded-full bg-[#E8F3EE] px-2 py-0.5 text-[10px] font-semibold text-[#0B4D32] dark:bg-emerald-500/15 dark:text-emerald-300">{roleTag}</span> : null}
                      </div>
                    </div>
                    <time dateTime={sval(r.created_at)} className="shrink-0 font-mono text-[11px] text-[var(--wb-muted)] tabular">
                      {formatAdminDateTime(sval(r.created_at))}
                    </time>
                  </div>
                  {('before' in meta || 'after' in meta) || Object.keys(meta).some((k) => k !== 'role') ? (
                    <details className="mt-2">
                      <summary className="cursor-pointer text-[11px] font-semibold text-[#0B4D32] hover:underline dark:text-emerald-300">Inspect details / before &amp; after</summary>
                      <ChangeDiff metadata={meta} />
                    </details>
                  ) : null}
                </li>
              );
            })}
          </ul>
        )}

        {totalPages > 1 ? (
          <div className="flex items-center justify-between border-t border-[var(--wb-line)] px-4 py-3 sm:px-5">
            {currentPage > 1 ? (
              <Link href={pageHref(currentPage - 1)} className="inline-flex items-center gap-1 rounded-lg border border-[var(--wb-line-strong)] px-3 py-2 text-xs font-semibold text-[var(--wb-ink)]">
                <LuChevronLeft className="h-3.5 w-3.5" /> Prev
              </Link>
            ) : <span />}
            <span className="font-mono text-xs text-[var(--wb-muted)]">Page {currentPage} of {totalPages}</span>
            {currentPage < totalPages ? (
              <Link href={pageHref(currentPage + 1)} className="inline-flex items-center gap-1 rounded-lg border border-[var(--wb-line-strong)] px-3 py-2 text-xs font-semibold text-[var(--wb-ink)]">
                Next <LuChevronRight className="h-3.5 w-3.5" />
              </Link>
            ) : <span />}
          </div>
        ) : null}
      </div>
    </div>
  );
}
