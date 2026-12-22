'use server';

import { redirect } from 'next/navigation';
import { requireRole } from '@/lib/auth/guards';
import {
  CONTENT_ROLES,
  flashUrl,
  runFormAction,
  writeAudit,
  revalidateMany,
  ensureUniqueSlug,
  findAdminRow,
  sval,
  makeSoftDeleteFormHandler,
  type ActionState,
} from '@/lib/admin/server-helpers';
import { CONTENT_STATUS_OPTIONS } from '@/lib/admin-constants';
import { txt, optStr, dateOrNull } from '@/lib/admin/crud-helpers';
import type { ContentStatus } from '@/lib/models';

const LIST_PATH = '/admin/project-updates';
const PUBLIC_PATHS = ['/project-updates', '/projects', '/sitemap.xml'];
const _deleteHandler = makeSoftDeleteFormHandler('project_updates', LIST_PATH, PUBLIC_PATHS, 'Project update deleted successfully.', 'project update');

function cleanStatus(raw: string): ContentStatus {
  return CONTENT_STATUS_OPTIONS.some((o) => o.value === raw) ? (raw as ContentStatus) : 'published';
}

async function validateProjectAndFields(ctx: { supabase: Parameters<typeof findAdminRow>[0] }, fd: FormData) {
  const projectId = txt(fd, 'project_id');
  const title = txt(fd, 'title');
  const updateDate = dateOrNull(fd, 'update_date');
  if (!projectId || !title || !updateDate) {
    return { error: 'Project, Title and Update Date are required.' as const };
  }
  const { data: proj } = await ctx.supabase.from('projects').select('id').eq('id', projectId).is('deleted_at', null).limit(1);
  if (!proj || proj.length === 0) {
    return { error: 'Please select a valid project.' as const };
  }
  return {
    projectId,
    title,
    updateDate,
    description: optStr(fd, 'description'),
    content_status: cleanStatus(txt(fd, 'content_status')),
  };
}

export async function createProjectUpdateAction(fd: FormData): Promise<void> {
  const res = await runFormAction(async (): Promise<ActionState> => {
    const ctx = await requireRole(...CONTENT_ROLES);
    const v = await validateProjectAndFields(ctx, fd);
    if ('error' in v) return { ok: false, message: v.error };
    const slug = await ensureUniqueSlug(ctx.supabase, 'project_updates', v.title);
    const { data, error } = await ctx.supabase
      .from('project_updates')
      .insert({
        project_id: v.projectId,
        title: v.title,
        description: v.description,
        update_date: v.updateDate,
        slug,
        content_status: v.content_status,
        created_by: ctx.profile ? ctx.user.id : null,
        updated_by: ctx.profile ? ctx.user.id : null,
      } as never)
      .select('id');
    if (error || !data || data.length === 0) return { ok: false, message: 'An error occurred. Please try again.' };
    await writeAudit(ctx, 'create', 'project_updates', sval((data[0] as { id: unknown }).id), `Created project update: ${v.title}`);
    revalidateMany([LIST_PATH, ...PUBLIC_PATHS]);
    return { ok: true, message: 'Project update added successfully.' };
  }, 'An error occurred. Please try again.');
  redirect(flashUrl(res.ok ? LIST_PATH : `${LIST_PATH}/new`, res.ok ? 'status' : 'error', res.message || 'An error occurred. Please try again.'));
}

export async function updateProjectUpdateAction(idParam: string, fd: FormData): Promise<void> {
  const backPath = `${LIST_PATH}/${encodeURIComponent(idParam)}/edit`;
  const res = await runFormAction(async (): Promise<ActionState> => {
    const ctx = await requireRole(...CONTENT_ROLES);
    const existing = await findAdminRow(ctx.supabase, 'project_updates', idParam, 'id, slug');
    if (!existing) return { ok: false, message: 'Project update not found.' };
    const v = await validateProjectAndFields(ctx, fd);
    if ('error' in v) return { ok: false, message: v.error };
    const rowId = sval(existing.id);
    const { error } = await ctx.supabase
      .from('project_updates')
      .update({
        project_id: v.projectId,
        title: v.title,
        description: v.description,
        update_date: v.updateDate,
        content_status: v.content_status,
        updated_by: ctx.profile ? ctx.user.id : null,
      } as never)
      .eq('id', rowId);
    if (error) return { ok: false, message: 'An error occurred. Please try again.' };
    await writeAudit(ctx, 'update', 'project_updates', rowId, `Updated project update: ${v.title}`);
    revalidateMany([LIST_PATH, backPath, ...PUBLIC_PATHS]);
    return { ok: true, message: 'Project update updated successfully.' };
  }, 'An error occurred. Please try again.');
  redirect(flashUrl(res.ok ? LIST_PATH : backPath, res.ok ? 'status' : 'error', res.message || 'An error occurred. Please try again.'));
}

export async function deleteProjectUpdateAction(fd: FormData): Promise<void> {
  return _deleteHandler(fd);
}
