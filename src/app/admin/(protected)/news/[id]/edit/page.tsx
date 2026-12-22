import type { Metadata } from 'next';
import { redirect } from 'next/navigation';
import { requireAdminPage, findAdminRow, sval, flashUrl, firstParam } from '@/lib/admin/server-helpers';
import { AdminFlash } from '@/components/admin/admin-flash';
import { NewsForm } from '@/components/admin/news-form';
import { updateArticleAction } from '../../actions';

export const dynamic = 'force-dynamic';

export const metadata: Metadata = { title: 'Edit Article' };

export default async function EditNewsPage({
  params,
  searchParams,
}: {
  params: Promise<{ id: string }>;
  searchParams: Promise<Record<string, string | string[] | undefined>>;
}) {
  const ctx = await requireAdminPage('super_admin', 'admin', 'editor');
  const { id } = await params;
  const sp = await searchParams;
  if (!/^\d+$/.test(id) && !/^[0-9a-f-]{36}$/i.test(id)) {
    redirect(flashUrl('/admin/news', 'error', 'Invalid article ID.'));
  }
  const article = await findAdminRow(ctx.supabase, 'news_articles', id);
  if (!article) {
    redirect(flashUrl('/admin/news', 'error', 'Article not found.'));
  }

  const [{ data: mData }, { data: pData }] = await Promise.all([
    ctx.supabase.from('ministries').select('name').is('deleted_at', null).order('name'),
    ctx.supabase.from('profiles').select('id, full_name, username, email, legacy_id').order('full_name'),
  ]);
  const ministries = (mData ?? []).map((m) => sval((m as { name: unknown }).name)).filter(Boolean);
  const currentMinistry = sval(article.ministry);
  if (currentMinistry && !ministries.includes(currentMinistry)) ministries.push(currentMinistry);

  const authors = ((pData ?? []) as Array<Record<string, unknown>>).map((p) => ({
    id: sval(p.id),
    label: sval(p.full_name) || sval(p.username) || sval(p.email) || sval(p.id),
    legacy_id: p.legacy_id === null || p.legacy_id === undefined ? null : Number(p.legacy_id),
  }));

  return (
    <>
      <AdminFlash status={firstParam(sp.status) || null} error={firstParam(sp.error) || null} />
      <NewsForm
        action={updateArticleAction.bind(null, sval(article.id))}
        initial={article}
        ministries={ministries}
        authors={authors}
        isEdit={true}
      />
    </>
  );
}
