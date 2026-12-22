import type { Metadata } from 'next';
import { redirect } from 'next/navigation';
import { requireAdminPage, findAdminRow, sval, flashUrl } from '@/lib/admin/server-helpers';
import { AdminFlash } from '@/components/admin/admin-flash';
import { ProjectForm } from '@/components/admin/project-form';
import { updateProjectAction } from '../../actions';
import { firstParam } from '@/lib/admin/server-helpers';

export const dynamic = 'force-dynamic';

export const metadata: Metadata = { title: 'Edit Project' };

export default async function EditProjectPage({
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
    redirect(flashUrl('/admin/projects', 'error', 'Invalid project ID.'));
  }
  const project = await findAdminRow(ctx.supabase, 'projects', id);
  if (!project) {
    redirect(flashUrl('/admin/projects', 'error', 'Project not found.'));
  }

  const { data } = await ctx.supabase.from('ministries').select('name').is('deleted_at', null).order('name');
  const ministries = (data ?? []).map((m) => sval((m as { name: unknown }).name)).filter(Boolean);
  const currentMinistry = sval(project.ministry);
  if (currentMinistry && !ministries.includes(currentMinistry)) ministries.push(currentMinistry);

  return (
    <>
      <AdminFlash status={firstParam(sp.status) || null} error={firstParam(sp.error) || null} />
      <ProjectForm
        action={updateProjectAction.bind(null, sval(project.id))}
        initial={project}
        ministries={ministries}
        isEdit={true}
      />
    </>
  );
}
