import type { Metadata } from 'next';
import { requireAdminPage, sval } from '@/lib/admin/server-helpers';
import { AdminFlash } from '@/components/admin/admin-flash';
import { ProjectForm } from '@/components/admin/project-form';
import { createProjectAction } from '../actions';
import { firstParam } from '@/lib/admin/server-helpers';

export const dynamic = 'force-dynamic';

export const metadata: Metadata = { title: 'Add New Project' };

export default async function NewProjectPage({
  searchParams,
}: {
  searchParams: Promise<Record<string, string | string[] | undefined>>;
}) {
  const ctx = await requireAdminPage('super_admin', 'admin', 'editor');
  const sp = await searchParams;
  const { data } = await ctx.supabase.from('ministries').select('name').is('deleted_at', null).order('name');
  const ministries = (data ?? []).map((m) => sval((m as { name: unknown }).name)).filter(Boolean);

  return (
    <>
      <AdminFlash error={firstParam(sp.error) || null} />
      <ProjectForm action={createProjectAction} ministries={ministries} isEdit={false} />
    </>
  );
}
