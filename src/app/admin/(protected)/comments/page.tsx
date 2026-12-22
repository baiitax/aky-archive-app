import type { Metadata } from 'next';
import { requireAdminPage, MODERATION_ROLES, sval, firstParam } from '@/lib/admin/server-helpers';
import { roleHasPermission } from '@/lib/auth/permissions';
import { AdminFlash } from '@/components/admin/admin-flash';
import { PowerTable, PageHeaderBar, type PowerColumn, type PowerRowData } from '@/components/admin/power-table';
import { cleanSearchTerm, parsePageParam } from '@/lib/admin/crud-helpers';
import { COMMENT_STATUS_OPTIONS } from '@/lib/admin-constants';
import { updateCommentStatusAction, deleteCommentAction } from './actions';

export const dynamic = 'force-dynamic';

export const metadata: Metadata = { title: 'Comments Moderation' };

const COLUMNS: PowerColumn[] = [
  { key: 'name', label: 'Commenter', kind: 'primary' },
  { key: 'comment', label: 'Comment (plain text)', kind: 'multiline' },
  { key: 'article', label: 'Article' },
  { key: 'status', label: 'Status', kind: 'badge' },
  { key: 'created_at', label: 'Submitted', kind: 'datetime' },
];

export default async function CommentsAdminPage({
  searchParams,
}: {
  searchParams: Promise<Record<string, string | string[] | undefined>>;
}) {
  const ctx = await requireAdminPage(...MODERATION_ROLES);
  const sp = await searchParams;
  const search = cleanSearchTerm(firstParam(sp.search));
  const rawStatus = firstParam(sp.status);
  const statusFilter = COMMENT_STATUS_OPTIONS.some((o) => o.value === rawStatus) ? rawStatus : '';
  const { from, to, perPage, page: reqPage } = parsePageParam(sp.page, 10);

  const canMod = roleHasPermission(ctx.role, 'comments.moderate');
  const canDelete = ctx.role === 'super_admin' || ctx.role === 'admin';

  let q = ctx.supabase
    .from('comments')
    .select('id, article_id, name, email, comment, status, created_at', { count: 'exact' });
  if (statusFilter) q = q.eq('status', statusFilter);
  if (search) q = q.or(`name.ilike.%${search}%,comment.ilike.%${search}%,email.ilike.%${search}%`);

  const [res, sPending, sApproved, sRejected, sAll] = await Promise.all([
    q.order('created_at', { ascending: false }).range(from, to),
    ctx.supabase.from('comments').select('id', { count: 'exact', head: true }).eq('status', 'pending'),
    ctx.supabase.from('comments').select('id', { count: 'exact', head: true }).eq('status', 'approved'),
    ctx.supabase.from('comments').select('id', { count: 'exact', head: true }).eq('status', 'rejected'),
    ctx.supabase.from('comments').select('id', { count: 'exact', head: true }),
  ]);

  const rows = (res.error ? [] : (res.data ?? [])) as unknown as Record<string, unknown>[];
  const total = res.count ?? 0;
  const totalPages = Math.max(1, Math.ceil(total / perPage));
  const currentPage = Math.min(reqPage, totalPages);

  const articleIds = [...new Set(rows.map((r) => sval(r.article_id)).filter(Boolean))];
  const articleMap = new Map<string, string>();
  if (articleIds.length > 0) {
    const { data: artData } = await ctx.supabase.from('news_articles').select('id, title').in('id', articleIds);
    for (const a of (artData ?? []) as Record<string, unknown>[]) {
      articleMap.set(sval(a.id), sval(a.title));
    }
  }

  const cPending = sPending.count ?? 0;
  const cApproved = sApproved.count ?? 0;
  const cRejected = sRejected.count ?? 0;

  const tabs = [
    { label: 'All', href: '/admin/comments', active: !statusFilter, count: sAll.count ?? 0 },
    { label: 'Pending', href: '/admin/comments?status=pending', active: statusFilter === 'pending', count: cPending },
    { label: 'Approved', href: '/admin/comments?status=approved', active: statusFilter === 'approved', count: cApproved },
    { label: 'Rejected', href: '/admin/comments?status=rejected', active: statusFilter === 'rejected', count: cRejected },
  ];

  const mappedRows: PowerRowData[] = rows.map((r) => ({
    id: sval(r.id),
    title: sval(r.name) || 'Anonymous',
    subtitle: sval(r.email),
    values: {
      // Citizen text is plain string rendered ONLY as JSX text in PowerTable (never HTML)
      comment: sval(r.comment),
      article: articleMap.get(sval(r.article_id)) || 'General / Unlinked',
      status: sval(r.status, 'pending'),
      created_at: sval(r.created_at),
    },
  }));

  return (
    <div className="space-y-4">
      <PageHeaderBar
        eyebrow="Community Moderation"
        title="Comments"
        description="Review citizen comments before publication. Comment text is displayed strictly as plain text; hard delete is limited to administrators."
      />
      <AdminFlash status={firstParam(sp.msg) || firstParam(sp.status) || null} error={firstParam(sp.err) || firstParam(sp.error) || null} />
      <PowerTable
        searchValue={search}
        searchPlaceholder="Search commenter name or comment text…"
        tabs={tabs}
        columns={COLUMNS}
        rows={mappedRows}
        total={total}
        page={currentPage}
        perPage={perPage}
        canWrite={false}
        bulkTarget={{ mode: 'comments' }}
        canDeleteRow={canDelete}
        deleteAction={deleteCommentAction}
        deleteConfirm="Permanently delete this comment? This cannot be undone."
        moderation={canMod ? { action: updateCommentStatusAction, field: 'status', options: COMMENT_STATUS_OPTIONS } : undefined}
        emptyTitle={statusFilter || search ? 'No comments in this queue' : 'No comments yet'}
        emptyDescription="Citizen comments submitted from the public site will appear here for moderation."
      />
    </div>
  );
}
