import type { Metadata } from 'next';
import { requireAdminPage, sval, firstParam } from '@/lib/admin/server-helpers';
import { roleHasPermission } from '@/lib/auth/permissions';
import { AdminFlash } from '@/components/admin/admin-flash';
import { PowerTable, PageHeaderBar, type PowerColumn, type PowerRowData } from '@/components/admin/power-table';
import { cleanSearchTerm, parsePageParam } from '@/lib/admin/crud-helpers';
import { CONTENT_STATUS_OPTIONS } from '@/lib/admin-constants';
import { deleteArticleAction } from './actions';

export const dynamic = 'force-dynamic';

export const metadata: Metadata = { title: "News Management" };

const COLUMNS: PowerColumn[] = [
  { key: 'title', label: 'Article', kind: 'primary' },
  { key: 'category', label: 'Category' },
  { key: 'author', label: 'Author' },
  { key: 'published_at', label: 'Published', kind: 'date' },
  { key: 'content_status', label: 'Status', kind: 'badge' },
  { key: 'views', label: 'Views', kind: 'number' },
];

export default async function AdminNewsListPage({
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
    .from('news_articles')
    .select('id, slug, title, category, status, content_status, published_at, views, author_profile_id', { count: 'exact' })
    .is('deleted_at', null);

  if (search) {
    query = query.or(`title.ilike.%${search}%,category.ilike.%${search}%`);
  }
  if (statusFilter) {
    query = query.eq('content_status', statusFilter);
  }

  const { data, error, count } = await query.order('created_at', { ascending: false }).range(from, to);
  const total = count ?? 0;
  const totalPages = Math.max(1, Math.ceil(total / perPage));
  const currentPage = Math.min(reqPage, totalPages);
  const rows = (error ? [] : (data ?? [])) as unknown as Record<string, unknown>[];
  const { data: profData } = await ctx.supabase.from('profiles').select('id, full_name, username, email').limit(1000);
  const authors = new Map<string, string>(
    ((profData ?? []) as Record<string, unknown>[]).map((p) => [sval(p.id), sval(p.full_name) || sval(p.username) || sval(p.email)])
  );
  const mappedRows: PowerRowData[] = rows.map((r) => ({
      id: sval(r.id),
      title: sval(r.title),
      values: {
        category: sval(r.category),
        author: authors.get(sval(r.author_profile_id)) || 'Editorial',
        published_at: sval(r.published_at),
        content_status: sval(r.status || r.content_status),
        views: Number(r.views ?? 0),
      },
      editHref: `/admin/news/${sval(r.id)}/edit`,
      publicHref: sval(r.slug) ? `/news/${sval(r.slug)}` : '/news',
    }));

  return (
    <div className="space-y-4">
      <PageHeaderBar
        eyebrow="Content Archive"
        title="News & Stories"
        description="News articles published on the archive, with author attribution and editorial state."
        actionHref={canWrite ? '/admin/news/new' : undefined}
        actionLabel="New Article"
      />
      <AdminFlash
        status={firstParam(sp.status) || firstParam(sp.msg) || null}
        error={firstParam(sp.error) || firstParam(sp.err) || null}
      />
      <PowerTable
        searchValue={search}
        searchPlaceholder="Search news articles\u2026"
        filter={{ param: 'content_status', label: 'Status', value: statusFilter, options: CONTENT_STATUS_OPTIONS }}
        columns={COLUMNS}
        rows={mappedRows}
        total={total}
        page={currentPage}
        perPage={perPage}
        
        canWrite={canWrite}
        canDeleteRow={canWrite}
        deleteAction={deleteArticleAction}
        bulkTarget={{ mode: 'content', table: 'news_articles' }}
        emptyTitle={search || statusFilter ? "No matching news articles" : "No news articles yet"}
        emptyDescription={search || statusFilter ? 'Try clearing your search term or choosing a different status filter.' : 'Create the first record using the button above.'}
      />
    </div>
  );
}
