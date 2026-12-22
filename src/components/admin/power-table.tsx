'use client';

import { useEffect, useId, useState } from 'react';
import Link from 'next/link';
import { usePathname, useRouter, useSearchParams } from 'next/navigation';
import { useFormStatus } from 'react-dom';
import { LuSearch, LuPlus, LuChevronLeft, LuChevronRight, LuInbox, LuExternalLink, LuTrash2 } from 'react-icons/lu';
import { formatAdminDateTime, formatShortDate } from '@/lib/text';
import { bulkContentAction, bulkModerationAction } from '@/app/admin/(protected)/bulk-actions';

export interface PowerColumn {
  key: string;
  label: string;
  kind?: 'primary' | 'text' | 'muted' | 'badge' | 'date' | 'datetime' | 'mono' | 'multiline' | 'number';
}

export interface PowerRowData {
  id: string;
  title: string;
  subtitle?: string | null;
  thumbUrl?: string | null;
  values: Record<string, string | number | null>;
  editHref?: string | null;
  viewHref?: string | null; // internal admin detail view
  publicHref?: string | null; // public site URL
}

export interface PowerFilterDef {
  param: string;
  label: string;
  value: string;
  options: readonly { value: string; label: string }[];
}

export function PowerStatusBadge({ value }: { value: string | number | null | undefined }) {
  const s = String(value ?? '');
  const lower = s.toLowerCase();
  let cls = 'bg-[#F1F5F9] text-[#334155] dark:bg-white/10 dark:text-slate-200';
  let dot = 'bg-slate-500';
  if (lower === 'published' || lower === 'approved' || lower === 'completed' || lower === 'active' || lower === 'read' || lower === 'replied') {
    cls = 'bg-[#E8F3EE] text-[#0B4D32] dark:bg-emerald-500/15 dark:text-emerald-300';
    dot = 'bg-[#0B4D32] dark:bg-emerald-300';
  } else if (lower === 'draft' || lower === 'pending' || lower === 'in progress' || lower === 'new' || lower === 'review') {
    cls = 'bg-[#FEF3C7] text-[#92400E] dark:bg-amber-500/15 dark:text-amber-200';
    dot = 'bg-[#B45309] dark:bg-amber-300';
  } else if (lower === 'rejected' || lower === 'spam' || lower === 'inactive' || lower === 'archived' || lower === 'deleted (soft)') {
    cls = lower === 'archived' ? 'bg-[#F1F5F9] text-[#475569] dark:bg-white/10 dark:text-slate-200' : 'bg-[#FEE2E2] text-[#991B1B] dark:bg-red-500/15 dark:text-red-300';
    dot = lower === 'archived' ? 'bg-slate-500' : 'bg-[#B91C1C]';
  } else if (lower === 'not started') {
    cls = 'bg-[#EEF2F6] text-[#475569] dark:bg-slate-500/20 dark:text-slate-200';
    dot = 'bg-[#64748B]';
  }
  return (
    <span className={`inline-flex items-center gap-1.5 rounded-full px-2.5 py-1 text-xs font-semibold whitespace-nowrap ${cls}`}>
      <span className={`h-1.5 w-1.5 shrink-0 rounded-full ${dot}`} aria-hidden="true" />
      <span>{s || '—'}</span>
    </span>
  );
}

function BulkActionButton({
  op,
  label,
  formId,
  disabled,
  variant = 'neutral',
  confirmMessage,
}: {
  op: string;
  label: string;
  formId: string;
  disabled: boolean;
  variant?: 'primary' | 'neutral' | 'danger';
  confirmMessage?: string;
}) {
  const { pending } = useFormStatus();
  const cls =
    variant === 'primary'
      ? 'bg-[#0B4D32] text-white hover:bg-[#093d28]'
      : variant === 'danger'
        ? 'bg-[#FEE2E2] text-[#991B1B] hover:bg-[#fecaca] dark:bg-red-950/50 dark:text-red-200'
        : 'bg-[var(--wb-surface)] text-[var(--wb-ink-soft)] border border-[var(--wb-line-strong)] hover:bg-[var(--wb-surface-muted)]';
  return (
    <button
      type="submit"
      name="op"
      value={op}
      form={formId}
      disabled={disabled || pending}
      onClick={(e) => {
        if (confirmMessage && !window.confirm(confirmMessage)) e.preventDefault();
      }}
      className={`inline-flex min-h-[34px] items-center justify-center rounded-lg px-3 text-xs font-semibold transition-colors disabled:cursor-not-allowed disabled:opacity-45 ${cls}`}
    >
      {label}
    </button>
  );
}

function CellValue({ col, value }: { col: PowerColumn; value: string | number | null | undefined }) {
  const str = value === null || value === undefined ? '' : String(value);
  switch (col.kind) {
    case 'badge':
      return <PowerStatusBadge value={str || '—'} />;
    case 'date':
      return <span className="whitespace-nowrap font-mono text-xs text-[var(--wb-muted)] tabular">{str ? formatShortDate(str) : '—'}</span>;
    case 'datetime':
      return <span className="whitespace-nowrap font-mono text-xs text-[var(--wb-muted)] tabular">{str ? formatAdminDateTime(str) : '—'}</span>;
    case 'mono':
      return <span className="font-mono text-xs text-[var(--wb-ink-soft)] break-all">{str || '—'}</span>;
    case 'muted':
      return <span className="text-xs text-[var(--wb-muted)]">{str || '—'}</span>;
    case 'multiline':
      return <div className="max-w-[360px] whitespace-pre-wrap text-xs leading-relaxed text-[var(--wb-ink-soft)] [overflow-wrap:anywhere]">{str || '—'}</div>;
    case 'number':
      return <span className="font-mono text-xs tabular text-[var(--wb-ink-soft)]">{str ? Number(str).toLocaleString('en-NG') : '0'}</span>;
    default:
      return <span className="text-xs text-[var(--wb-ink-soft)] [overflow-wrap:anywhere]">{str || '—'}</span>;
  }
}

export function PowerTable({
  searchValue = '',
  searchPlaceholder = 'Search records…',
  filter,
  tabs,
  columns,
  rows,
  total,
  page,
  perPage,
  showThumb = false,
  bulkTarget,
  canWrite = false,
  deleteAction,
  canDeleteRow = false,
  deleteConfirm = 'Are you sure you want to delete this item?',
  moderation,
  emptyTitle = 'No records found',
  emptyDescription = 'Try adjusting your search or filter.',
}: {
  searchValue?: string;
  searchPlaceholder?: string;
  filter?: PowerFilterDef;
  tabs?: { label: string; href: string; active: boolean; count?: number }[];
  columns: PowerColumn[];
  rows: PowerRowData[];
  total: number;
  page: number;
  perPage: number;
  showThumb?: boolean;
  bulkTarget?: { mode: 'content'; table: string } | { mode: 'comments' } | { mode: 'messages' };
  canWrite?: boolean;
  deleteAction?: (fd: FormData) => Promise<void>;
  canDeleteRow?: boolean;
  deleteConfirm?: string;
  moderation?: { action: (fd: FormData) => Promise<void>; field?: string; options: readonly { value: string; label: string }[] };
  emptyTitle?: string;
  emptyDescription?: string;
}) {
  const router = useRouter();
  const pathname = usePathname() || '/admin';
  const sp = useSearchParams();

  const formId = useId();
  const [query, setQuery] = useState(searchValue);
  const [selected, setSelected] = useState<Set<string>>(new Set());

  const rowsKey = rows.map((r) => r.id).join(',');
  const [prevSync, setPrevSync] = useState(`${searchValue}::${rowsKey}`);
  const nextSync = `${searchValue}::${rowsKey}`;
  if (prevSync !== nextSync) {
    setPrevSync(nextSync);
    if (searchValue !== query) setQuery(searchValue);
    setSelected(new Set());
  }

  const buildHref = (updates: Record<string, string | null>) => {
    const next = new URLSearchParams(sp.toString());
    for (const [k, v] of Object.entries(updates)) {
      if (v === null || v === '') next.delete(k);
      else next.set(k, v);
    }
    // Drop flash params only (moderation pages legitimately use `status` as a filter param)
    next.delete('msg');
    next.delete('err');
    const qs = next.toString();
    return qs ? `${pathname}?${qs}` : pathname;
  };

  useEffect(() => {
    const trimmed = query.trim();
    if (trimmed === searchValue) return;
    const t = setTimeout(() => {
      const next = new URLSearchParams(window.location.search);
      if (trimmed) next.set('search', trimmed);
      else next.delete('search');
      next.delete('page');
      next.delete('msg');
      next.delete('err');
      router.replace(`${pathname}${next.toString() ? `?${next.toString()}` : ''}`);
    }, 320);
    return () => clearTimeout(t);
  }, [query, searchValue, pathname, router]);

  const totalPages = Math.max(1, Math.ceil(Math.max(0, total) / perPage));
  const safePage = Math.min(Math.max(1, page), totalPages);
  const fromItem = total === 0 ? 0 : (safePage - 1) * perPage + 1;
  const toItem = Math.min(total, safePage * perPage);

  const allIds = rows.map((r) => r.id);
  const selectedCount = [...selected].filter((id) => allIds.includes(id)).length;
  const allSelected = rows.length > 0 && selectedCount === rows.length;

  const toggleAll = () => {
    if (allSelected) setSelected(new Set());
    else setSelected(new Set(allIds));
  };
  const toggleOne = (id: string) => {
    setSelected((prev) => {
      const next = new Set(prev);
      if (next.has(id)) next.delete(id);
      else next.add(id);
      return next;
    });
  };

  const pageNumbers = Array.from({ length: totalPages }, (_, i) => i + 1).filter(
    (n) => n === 1 || n === totalPages || Math.abs(n - safePage) <= 1
  );

  const canBulkStatus = canWrite && bulkTarget;

  return (
    <div className="space-y-4">
      {/* Tabs (moderation queues etc.) */}
      {tabs && tabs.length > 0 ? (
        <div className="flex flex-wrap items-center gap-2">
          {tabs.map((t) => (
            <Link
              key={t.href}
              href={t.href}
              aria-current={t.active ? 'page' : undefined}
              className={`inline-flex min-h-[38px] items-center gap-2 rounded-full px-3.5 text-xs font-semibold transition-colors ${
                t.active
                  ? 'bg-[#0B4D32] text-white'
                  : 'border border-[var(--wb-line-strong)] bg-[var(--wb-surface)] text-[var(--wb-muted)] hover:text-[var(--wb-ink)]'
              }`}
            >
              <span>{t.label}</span>
              {typeof t.count === 'number' ? <span className="font-mono text-[11px] tabular opacity-85">{t.count}</span> : null}
            </Link>
          ))}
        </div>
      ) : null}

      {/* Search & Filter Bar */}
      <div className="rounded-2xl border border-[var(--wb-line)] bg-[var(--wb-surface)] p-3.5 sm:p-4">
        <div className="flex flex-col gap-3 lg:flex-row lg:items-center lg:justify-between">
          <div className="relative min-w-0 flex-1">
            <LuSearch className="pointer-events-none absolute left-3.5 top-1/2 h-4 w-4 -translate-y-1/2 text-[var(--wb-muted)]" aria-hidden="true" />
            <label className="sr-only" htmlFor={`pt-search-${formId}`}>Search list</label>
            <input
              id={`pt-search-${formId}`}
              type="search"
              value={query}
              onChange={(e) => setQuery(e.target.value)}
              placeholder={searchPlaceholder}
              className="w-full rounded-xl border border-[var(--wb-line-strong)] bg-[var(--wb-surface)] py-2.5 pl-10 pr-4 text-sm text-[var(--wb-ink)] outline-none placeholder:text-[var(--wb-muted)] focus:border-[#0B4D32] focus:ring-2 focus:ring-[#0B4D32]/15"
            />
          </div>
          {filter ? (
            <div className="flex items-center gap-2.5">
              <label htmlFor={`pt-filter-${formId}`} className="shrink-0 text-xs font-semibold text-[var(--wb-muted)]">
                {filter.label}
              </label>
              <select
                id={`pt-filter-${formId}`}
                value={filter.value}
                onChange={(e) => router.push(buildHref({ [filter.param]: e.target.value || null, page: null }))}
                className="min-h-[42px] max-w-full rounded-xl border border-[var(--wb-line-strong)] bg-[var(--wb-surface)] px-3 text-sm font-medium text-[var(--wb-ink)] outline-none focus:border-[#0B4D32]"
              >
                <option value="">All</option>
                {filter.options.map((o) => (
                  <option key={o.value} value={o.value}>{o.label}</option>
                ))}
              </select>
            </div>
          ) : null}
        </div>
      </div>

      {/* Bulk Bar (separate single <form> — checkboxes/buttons attach via `form` attr to avoid nesting forms) */}
      {bulkTarget ? (
        <div className="flex flex-wrap items-center justify-between gap-3 rounded-2xl border border-[var(--wb-line)] bg-[var(--wb-surface)] px-4 py-3">
          <div className="flex items-center gap-3">
            <input
              type="checkbox"
              checked={allSelected}
              onChange={toggleAll}
              aria-label="Select all rows on this page"
              className="h-4 w-4 accent-[#0B4D32]"
            />
            <span className="text-xs font-medium text-[var(--wb-muted)]">
              {selectedCount > 0 ? `${selectedCount} selected` : `Select items to apply bulk actions`}
            </span>
            {selectedCount > 0 ? (
              <button type="button" onClick={() => setSelected(new Set())} className="text-xs font-semibold text-[#0B4D32] hover:underline dark:text-emerald-300">
                Clear selection
              </button>
            ) : null}
          </div>

          <form
            id={formId}
            action={bulkTarget.mode === 'content' ? bulkContentAction : bulkModerationAction}
            className="flex flex-wrap items-center gap-2"
          >
            <input type="hidden" name="returnTo" value={pathname} />
            {bulkTarget.mode === 'content' ? (
              <input type="hidden" name="table" value={bulkTarget.table} />
            ) : (
              <input type="hidden" name="kind" value={bulkTarget.mode} />
            )}

            {canBulkStatus ? (
              bulkTarget.mode === 'content' ? (
                <>
                  <BulkActionButton op="publish" label="Publish" formId={formId} disabled={selectedCount === 0} variant="primary" />
                  <BulkActionButton op="draft" label="Draft" formId={formId} disabled={selectedCount === 0} />
                  <BulkActionButton op="archive" label="Archive" formId={formId} disabled={selectedCount === 0} />
                </>
              ) : bulkTarget.mode === 'comments' ? (
                <>
                  <BulkActionButton op="approved" label="Approve" formId={formId} disabled={selectedCount === 0} variant="primary" />
                  <BulkActionButton op="pending" label="Pending" formId={formId} disabled={selectedCount === 0} />
                  <BulkActionButton op="rejected" label="Reject" formId={formId} disabled={selectedCount === 0} />
                </>
              ) : (
                <>
                  <BulkActionButton op="read" label="Mark Read" formId={formId} disabled={selectedCount === 0} variant="primary" />
                  <BulkActionButton op="archived" label="Archive" formId={formId} disabled={selectedCount === 0} />
                </>
              )
            ) : null}

            {canDeleteRow ? (
              <BulkActionButton
                op="delete"
                label="Delete Selected"
                formId={formId}
                disabled={selectedCount === 0}
                variant="danger"
                confirmMessage={`Move/delete the ${selectedCount} selected item(s)?`}
              />
            ) : null}
          </form>
        </div>
      ) : null}

      {/* Rows */}
      <div className="rounded-2xl border border-[var(--wb-line)] bg-[var(--wb-surface)]">
        {rows.length === 0 ? (
          <div className="flex flex-col items-center justify-center px-6 py-16 text-center">
            <div className="flex h-14 w-14 items-center justify-center rounded-2xl bg-[#E8F3EE] text-[#0B4D32] dark:bg-emerald-500/15 dark:text-emerald-300">
              <LuInbox className="h-7 w-7" aria-hidden="true" />
            </div>
            <h3 className="mt-4 font-serif text-xl font-semibold text-[var(--wb-ink)]">{emptyTitle}</h3>
            <p className="mt-2 max-w-md text-xs leading-relaxed text-[var(--wb-muted)] sm:text-sm">{emptyDescription}</p>
          </div>
        ) : (
          <>
            {/* Desktop table */}
            <div className="hidden md:block overflow-x-auto rounded-2xl">
              <table className="w-full border-collapse text-left text-sm" style={{ minWidth: Math.max(680, columns.length * 150 + 160) }}>
                <thead>
                  <tr className="border-b border-[var(--wb-line)] bg-[var(--wb-surface-muted)]">
                    {bulkTarget ? (
                      <th scope="col" className="sticky left-0 z-20 w-11 bg-[var(--wb-surface-muted)] px-3 py-3" style={{ boxShadow: '1px 0 0 var(--wb-line)' }}>
                        <span className="sr-only">Select</span>
                      </th>
                    ) : null}
                    {columns.map((col, i) => {
                      const isFirstTitleCol = i === 0;
                      return (
                        <th
                          key={col.key}
                          scope="col"
                          className={`px-4 py-3 font-mono text-[10px] font-semibold uppercase tracking-[0.1em] text-[var(--wb-muted)] ${
                            isFirstTitleCol ? `sticky z-20 bg-[var(--wb-surface-muted)]` : 'whitespace-nowrap'
                          }`}
                          style={isFirstTitleCol ? { left: bulkTarget ? 44 : 0, boxShadow: '1px 0 0 var(--wb-line)' } : undefined}
                        >
                          {col.label}
                        </th>
                      );
                    })}
                    {(canWrite || canDeleteRow || moderation || rows.some((r) => r.editHref || r.viewHref || r.publicHref)) ? (
                      <th scope="col" className="whitespace-nowrap px-4 py-3 text-right font-mono text-[10px] font-semibold uppercase tracking-[0.1em] text-[var(--wb-muted)]">
                        Actions
                      </th>
                    ) : null}
                  </tr>
                </thead>
                <tbody>
                  {rows.map((r) => (
                    <tr key={r.id} className="group border-b border-[var(--wb-line)] last:border-0 hover:bg-[var(--wb-surface-soft)]">
                      {bulkTarget ? (
                        <td
                          className="sticky z-10 px-3 py-3 align-middle bg-[var(--wb-surface)] group-hover:bg-[var(--wb-surface-soft)]"
                          style={{ left: 0, boxShadow: '1px 0 0 var(--wb-line)' }}
                        >
                          <input
                            type="checkbox"
                            form={formId}
                            name="ids"
                            value={r.id}
                            checked={selected.has(r.id)}
                            onChange={() => toggleOne(r.id)}
                            aria-label={`Select ${r.title}`}
                            className="h-4 w-4 accent-[#0B4D32]"
                          />
                        </td>
                      ) : null}

                      {columns.map((col, i) => {
                        const isFirstTitleCol = i === 0;
                        return (
                          <td
                            key={col.key}
                            className={isFirstTitleCol ? 'sticky z-10 max-w-[340px] align-middle px-4 py-3.5 bg-[var(--wb-surface)] group-hover:bg-[var(--wb-surface-soft)]' : 'max-w-[320px] align-middle px-4 py-3.5'}
                            style={isFirstTitleCol ? { left: bulkTarget ? 44 : 0, boxShadow: '1px 0 0 var(--wb-line)' } : undefined}
                          >
                            {col.kind === 'primary' || isFirstTitleCol ? (
                              <div className="flex min-w-0 items-start gap-3">
                                {showThumb ? (
                                  r.thumbUrl ? (
                                    <img src={r.thumbUrl} alt="" width={46} height={46} loading="lazy" className="h-11 w-11 shrink-0 rounded-lg object-cover ring-1 ring-black/5" />
                                  ) : (
                                    <span className="flex h-11 w-11 shrink-0 items-center justify-center rounded-lg bg-[#E8F3EE] font-serif text-base font-semibold text-[#0B4D32] dark:bg-emerald-500/15 dark:text-emerald-300" aria-hidden="true">
                                      {(r.title.trim()[0] || 'R').toUpperCase()}
                                    </span>
                                  )
                                ) : null}
                                <div className="min-w-0">
                                  {r.editHref && canWrite ? (
                                    <Link href={r.editHref} className="block font-semibold leading-snug text-[var(--wb-ink)] hover:text-[#0B4D32] [overflow-wrap:anywhere]">
                                      {r.title || 'Untitled'}
                                    </Link>
                                  ) : r.viewHref ? (
                                    <Link href={r.viewHref} className="block font-semibold leading-snug text-[var(--wb-ink)] hover:text-[#0B4D32] [overflow-wrap:anywhere]">
                                      {r.title || 'Untitled'}
                                    </Link>
                                  ) : (
                                    <p className="font-semibold leading-snug text-[var(--wb-ink)] [overflow-wrap:anywhere]">{r.title || 'Untitled'}</p>
                                  )}
                                  {r.subtitle ? <p className="mt-1 text-xs text-[var(--wb-muted)] line-clamp-2 [overflow-wrap:anywhere]">{r.subtitle}</p> : null}
                                </div>
                              </div>
                            ) : col.kind === 'badge' ? (
                              <PowerStatusBadge value={r.values[col.key]} />
                            ) : (
                              <CellValue col={col} value={r.values[col.key]} />
                            )}
                          </td>
                        );
                      })}

                      {(canWrite || canDeleteRow || moderation || r.editHref || r.viewHref || r.publicHref) ? (
                        <td className="px-4 py-3.5 text-right align-middle">
                          <div className="flex flex-wrap items-center justify-end gap-2">
                            {moderation ? (
                              <form action={moderation.action} className="flex items-center gap-1.5">
                                <input type="hidden" name="id" value={r.id} />
                                <select
                                  name={moderation.field || 'status'}
                                  defaultValue={String(r.values[moderation.field || 'status'] ?? '')}
                                  aria-label={`Status for ${r.title}`}
                                  className="min-h-[34px] rounded-lg border border-[var(--wb-line-strong)] bg-[var(--wb-surface)] px-2 text-xs text-[var(--wb-ink)]"
                                >
                                  {moderation.options.map((o) => (
                                    <option key={o.value} value={o.value}>{o.label}</option>
                                  ))}
                                </select>
                                <button type="submit" className="min-h-[34px] rounded-lg bg-[#0B4D32] px-2.5 text-xs font-semibold text-white hover:bg-[#093d28]">
                                  Save
                                </button>
                              </form>
                            ) : null}

                            {r.viewHref ? (
                              <Link href={r.viewHref} className="inline-flex min-h-[34px] items-center rounded-lg border border-[var(--wb-line-strong)] px-2.5 text-xs font-semibold text-[var(--wb-ink-soft)] hover:border-[#0B4D32] hover:text-[#0B4D32]">
                                View
                              </Link>
                            ) : null}

                            {r.editHref && canWrite ? (
                              <Link href={r.editHref} className="inline-flex min-h-[34px] items-center rounded-lg bg-[#E8F3EE] px-2.5 text-xs font-semibold text-[#0B4D32] hover:bg-[#d6ebdf] dark:bg-emerald-500/15 dark:text-emerald-300">
                                Edit
                              </Link>
                            ) : null}

                            {r.publicHref ? (
                              <Link href={r.publicHref} target="_blank" rel="noopener noreferrer" title="Open public page" className="inline-flex h-[34px] w-[34px] items-center justify-center rounded-lg border border-[var(--wb-line)] text-[var(--wb-muted)] hover:text-[#0B4D32]" aria-label={`Open public page for ${r.title}`}>
                                <LuExternalLink className="h-3.5 w-3.5" />
                              </Link>
                            ) : null}

                            {r.editHref && !canWrite ? null : null}

                            {deleteAction && canDeleteRow ? (
                              <form action={deleteAction} onSubmit={(e) => { if (!window.confirm(deleteConfirm)) e.preventDefault(); }}>
                                <input type="hidden" name="id" value={r.id} />
                                <button type="submit" className="inline-flex h-[34px] w-[34px] items-center justify-center rounded-lg bg-[#FEE2E2] text-[#991B1B] hover:bg-[#fecaca] dark:bg-red-950/40 dark:text-red-300" aria-label={`Delete ${r.title}`} title="Delete">
                                  <LuTrash2 className="h-3.5 w-3.5" />
                                </button>
                              </form>
                            ) : null}
                          </div>
                        </td>
                      ) : null}
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>

            {/* Mobile adaptation — cards, NEVER horizontal page scroll */}
            <ul className="divide-y divide-[var(--wb-line)] md:hidden">
              {rows.map((r) => (
                <li key={r.id} className="p-4">
                  <div className="flex items-start gap-3">
                    {bulkTarget ? (
                      <input
                        type="checkbox"
                        form={formId}
                        name="ids"
                        value={r.id}
                        checked={selected.has(r.id)}
                        onChange={() => toggleOne(r.id)}
                        aria-label={`Select ${r.title}`}
                        className="mt-1 h-4 w-4 shrink-0 accent-[#0B4D32]"
                      />
                    ) : null}
                    {showThumb ? (
                      r.thumbUrl ? (
                        <img src={r.thumbUrl} alt="" width={48} height={48} loading="lazy" className="h-12 w-12 shrink-0 rounded-lg object-cover" />
                      ) : (
                        <span className="flex h-12 w-12 shrink-0 items-center justify-center rounded-lg bg-[#E8F3EE] font-serif text-base font-semibold text-[#0B4D32]" aria-hidden="true">
                          {(r.title.trim()[0] || 'R').toUpperCase()}
                        </span>
                      )
                    ) : null}
                    <div className="min-w-0 flex-1">
                      <p className="font-semibold leading-snug text-[var(--wb-ink)] [overflow-wrap:anywhere]">
                        {r.title || 'Untitled'}
                      </p>
                      {r.subtitle ? <p className="mt-1 text-xs text-[var(--wb-muted)] [overflow-wrap:anywhere]">{r.subtitle}</p> : null}
                    </div>
                  </div>

                  <dl className="mt-3 space-y-2 border-t border-[var(--wb-line)] pt-3">
                    {columns.slice(1).map((col) => (
                      <div key={col.key} className={`flex gap-x-3 gap-y-1 ${col.kind === 'multiline' ? 'flex-col' : 'flex-wrap items-start justify-between'}`}>
                        <dt className="font-mono text-[10px] uppercase tracking-wider text-[var(--wb-muted)]">{col.label}</dt>
                        <dd className={col.kind === 'multiline' ? 'min-w-0 w-full text-left' : 'min-w-0 max-w-full flex-1 text-right text-xs'}>
                          {col.kind === 'badge' ? (
                            <span className="inline-flex justify-end"><PowerStatusBadge value={r.values[col.key]} /></span>
                          ) : (
                            <CellValue col={col} value={r.values[col.key]} />
                          )}
                        </dd>
                      </div>
                    ))}
                  </dl>

                  <div className="mt-3 flex flex-wrap items-center gap-2 border-t border-[var(--wb-line)] pt-3">
                    {moderation ? (
                      <form action={moderation.action} className="flex w-full items-center gap-2 sm:w-auto">
                        <input type="hidden" name="id" value={r.id} />
                        <select
                          name={moderation.field || 'status'}
                          defaultValue={String(r.values[moderation.field || 'status'] ?? '')}
                          aria-label={`Status for ${r.title}`}
                          className="min-h-[40px] flex-1 rounded-lg border border-[var(--wb-line-strong)] bg-[var(--wb-surface)] px-2 text-xs text-[var(--wb-ink)]"
                        >
                          {moderation.options.map((o) => (
                            <option key={o.value} value={o.value}>{o.label}</option>
                          ))}
                        </select>
                        <button type="submit" className="min-h-[40px] rounded-lg bg-[#0B4D32] px-3 text-xs font-semibold text-white">Save</button>
                      </form>
                    ) : null}

                    {r.viewHref ? (
                      <Link href={r.viewHref} className="inline-flex min-h-[40px] items-center rounded-lg border border-[var(--wb-line-strong)] px-3 text-xs font-semibold text-[var(--wb-ink-soft)]">
                        View
                      </Link>
                    ) : null}
                    {r.editHref && canWrite ? (
                      <Link href={r.editHref} className="inline-flex min-h-[40px] items-center rounded-lg bg-[#E8F3EE] px-3 text-xs font-semibold text-[#0B4D32] dark:bg-emerald-500/15 dark:text-emerald-300">
                        Edit
                      </Link>
                    ) : null}
                    {r.publicHref ? (
                      <Link href={r.publicHref} target="_blank" rel="noopener noreferrer" className="inline-flex min-h-[40px] items-center gap-1 rounded-lg border border-[var(--wb-line)] px-3 text-xs font-semibold text-[var(--wb-muted)]">
                        View Live <LuExternalLink className="h-3 w-3" />
                      </Link>
                    ) : null}
                    {deleteAction && canDeleteRow ? (
                      <form action={deleteAction} className="ml-auto" onSubmit={(e) => { if (!window.confirm(deleteConfirm)) e.preventDefault(); }}>
                        <input type="hidden" name="id" value={r.id} />
                        <button type="submit" className="inline-flex min-h-[40px] items-center gap-1 rounded-lg bg-[#FEE2E2] px-3 text-xs font-semibold text-[#991B1B] dark:bg-red-950/40 dark:text-red-300">
                          <LuTrash2 className="h-3.5 w-3.5" /> Delete
                        </button>
                      </form>
                    ) : null}
                  </div>
                </li>
              ))}
            </ul>
          </>
        )}

        {/* Pagination Footer */}
        <div className="flex flex-col items-center justify-between gap-3 border-t border-[var(--wb-line)] px-4 py-3.5 sm:flex-row">
          <p className="font-mono text-xs text-[var(--wb-muted)] tabular">
            {total === 0 ? '0 results' : `Showing ${fromItem}–${toItem} of ${total}`}
          </p>
          {totalPages > 1 ? (
            <nav aria-label="Pagination" className="flex flex-wrap items-center justify-center gap-1">
              <Link
                href={buildHref({ page: safePage > 1 ? String(safePage - 1) : null })}
                aria-disabled={safePage <= 1}
                className={`inline-flex h-9 items-center gap-1 rounded-lg border px-2.5 text-xs font-semibold ${
                  safePage <= 1 ? 'pointer-events-none border-[var(--wb-line)] text-[var(--wb-muted)] opacity-45' : 'border-[var(--wb-line-strong)] text-[var(--wb-ink)] hover:border-[#0B4D32]'
                }`}
              >
                <LuChevronLeft className="h-3.5 w-3.5" /> Prev
              </Link>
              {pageNumbers.map((n, idx, arr) => (
                <span key={n} className="inline-flex items-center gap-1">
                  {idx > 0 && arr[idx - 1] !== n - 1 ? <span className="px-1 text-xs text-[var(--wb-muted)]">…</span> : null}
                  <Link
                    href={buildHref({ page: n === 1 ? null : String(n) })}
                    aria-current={n === safePage ? 'page' : undefined}
                    className={`inline-flex h-9 min-w-9 items-center justify-center rounded-lg px-2 font-mono text-xs font-semibold tabular ${
                      n === safePage ? 'bg-[#0B4D32] text-white' : 'border border-[var(--wb-line-strong)] text-[var(--wb-ink)] hover:border-[#0B4D32]'
                    }`}
                  >
                    {n}
                  </Link>
                </span>
              ))}
              <Link
                href={buildHref({ page: safePage < totalPages ? String(safePage + 1) : null })}
                aria-disabled={safePage >= totalPages}
                className={`inline-flex h-9 items-center gap-1 rounded-lg border px-2.5 text-xs font-semibold ${
                  safePage >= totalPages ? 'pointer-events-none border-[var(--wb-line)] text-[var(--wb-muted)] opacity-45' : 'border-[var(--wb-line-strong)] text-[var(--wb-ink)] hover:border-[#0B4D32]'
                }`}
              >
                Next <LuChevronRight className="h-3.5 w-3.5" />
              </Link>
            </nav>
          ) : null}
        </div>
      </div>
    </div>
  );
}

export function PageHeaderBar({
  eyebrow,
  title,
  description,
  actionHref,
  actionLabel,
  extraActions,
}: {
  eyebrow?: string;
  title: string;
  description?: string;
  actionHref?: string;
  actionLabel?: string;
  extraActions?: React.ReactNode;
}) {
  return (
    <div className="mb-5 flex flex-col justify-between gap-4 rounded-2xl border border-[var(--wb-line)] bg-[var(--wb-surface)] p-5 sm:flex-row sm:items-center sm:p-6">
      <div className="min-w-0">
        {eyebrow ? <p className="font-mono text-[10px] font-semibold uppercase tracking-[0.16em] text-[#0B4D32] dark:text-emerald-300">{eyebrow}</p> : null}
        <h1 className="mt-1 font-serif text-2xl font-semibold tracking-tight text-[var(--wb-ink)] sm:text-3xl">{title}</h1>
        {description ? <p className="mt-1.5 max-w-2xl text-xs leading-relaxed text-[var(--wb-muted)] sm:text-sm">{description}</p> : null}
      </div>
      <div className="flex flex-wrap items-center gap-2.5">
        {extraActions}
        {actionHref && actionLabel ? (
          <Link href={actionHref} className="inline-flex min-h-[44px] items-center gap-2 rounded-xl bg-[#0B4D32] px-4 text-sm font-semibold text-white transition-colors hover:bg-[#093d28]">
            <LuPlus className="h-4 w-4" /> {actionLabel}
          </Link>
        ) : null}
      </div>
    </div>
  );
}
