import type { Metadata } from 'next';
import { redirect } from 'next/navigation';
import { requireAdminPage, CONTENT_ROLES, findAdminRow, sval, flashUrl, firstParam } from '@/lib/admin/server-helpers';
import { AdminFlash } from '@/components/admin/admin-flash';
import { ProjectUpdateForm } from '@/components/admin/project-update-form';
import { updateProjectUpdateAction } from '../../actions';

export const dynamic = 'force-dynamic';

export const metadata: Metadata = { title: 'Edit Project Update' };

export default async function EditProjectUpdatePage({
  params,
  searchParams,
}: {
  params: Promise<{ id: string }>;
  searchParams: Promise<Record<string, string | string[] | undefined>>;
}) {
  const ctx = await requireAdminPage(...CONTENT_ROLES);
  const { id } = await params;
  const sp = await searchParams;
  const row = await findAdminRow(ctx.supabase, 'project_updates', id);
  if (!row) redirect(flashUrl('/admin/project-updates', 'error', 'Project update not found.'));

  const { data } = await ctx.supabase.from('projects').select('id, title').is('deleted_at', null).order('title', { ascending: true }).limit(2000);
  const projects = ((data ?? []) as Array<{ id: string; title: string }>).map((p) => ({ id: sval(p.id), title: sval(p.title) }));

  return (
    <>
      <AdminFlash error={firstParam(sp.error) || null} />
      <ProjectUpdateForm action={updateProjectUpdateAction.bind(null, sval(row.id))} initial={row} projects={projects} isEdit={true} />
    </>
  );
}
