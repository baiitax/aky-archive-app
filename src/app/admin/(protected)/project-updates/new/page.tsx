import type { Metadata } from 'next';
import { requireAdminPage, CONTENT_ROLES, sval, firstParam } from '@/lib/admin/server-helpers';
import { AdminFlash } from '@/components/admin/admin-flash';
import { ProjectUpdateForm } from '@/components/admin/project-update-form';
import { createProjectUpdateAction } from '../actions';

export const dynamic = 'force-dynamic';

export const metadata: Metadata = { title: 'Add Project Update' };

export default async function NewProjectUpdatePage({
  searchParams,
}: {
  searchParams: Promise<Record<string, string | string[] | undefined>>;
}) {
  const ctx = await requireAdminPage(...CONTENT_ROLES);
  const sp = await searchParams;
  const { data } = await ctx.supabase.from('projects').select('id, title').is('deleted_at', null).order('title', { ascending: true }).limit(2000);
  const projects = ((data ?? []) as Array<{ id: string; title: string }>).map((p) => ({ id: sval(p.id), title: sval(p.title) }));

  return (
    <>
      <AdminFlash error={firstParam(sp.error) || null} />
      <ProjectUpdateForm action={createProjectUpdateAction} projects={projects} isEdit={false} />
    </>
  );
}
