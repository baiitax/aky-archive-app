import type { Metadata } from 'next';
import { requireAdminPage, sval, firstParam } from '@/lib/admin/server-helpers';
import { AdminFlash } from '@/components/admin/admin-flash';
import { NewsForm } from '@/components/admin/news-form';
import { createArticleAction } from '../actions';

export const dynamic = 'force-dynamic';

export const metadata: Metadata = { title: 'Add New Article' };

export default async function NewNewsPage({
  searchParams,
}: {
  searchParams: Promise<Record<string, string | string[] | undefined>>;
}) {
  const ctx = await requireAdminPage('super_admin', 'admin', 'editor');
  const sp = await searchParams;
  const [{ data: mData }, { data: pData }] = await Promise.all([
    ctx.supabase.from('ministries').select('name').is('deleted_at', null).order('name'),
    ctx.supabase.from('profiles').select('id, full_name, username, email, legacy_id').order('full_name'),
  ]);
  const ministries = (mData ?? []).map((m) => sval((m as { name: unknown }).name)).filter(Boolean);
  const authors = ((pData ?? []) as Array<Record<string, unknown>>).map((p) => ({
    id: sval(p.id),
    label: sval(p.full_name) || sval(p.username) || sval(p.email) || sval(p.id),
    legacy_id: p.legacy_id === null || p.legacy_id === undefined ? null : Number(p.legacy_id),
  }));

  return (
    <>
      <AdminFlash error={firstParam(sp.error) || null} />
      <NewsForm action={createArticleAction} ministries={ministries} authors={authors} isEdit={false} />
    </>
  );
}
