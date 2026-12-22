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
  isUuid,
  type ActionState,
} from '@/lib/admin/server-helpers';
import { CONTENT_STATUS_OPTIONS } from '@/lib/admin-constants';
import { txt } from '@/lib/admin/crud-helpers';
import type { ContentStatus } from '@/lib/models';

const LIST_PATH = '/admin/ministries';
const PUBLIC_PATHS = ['/projects', '/projects-by-category', '/projects-by-ministry', '/sitemap.xml'];

function cleanContentStatus(raw: string): ContentStatus {
  return CONTENT_STATUS_OPTIONS.some((o) => o.value === raw) ? (raw as ContentStatus) : 'published';
}

export async function createMinistryAction(fd: FormData): Promise<void> {
  const res = await runFormAction(async (): Promise<ActionState> => {
    const ctx = await requireRole(...CONTENT_ROLES);
    const name = txt(fd, 'name');
    if (!name) return { ok: false, message: 'Ministry name is required.' };
    if (name.length > 200) return { ok: false, message: 'Ministry name is too long.' };

    const { data: existing } = await ctx.supabase
      .from('ministries')
      .select('id')
      .eq('name', name)
      .is('deleted_at', null)
      .limit(1);
    if (existing && existing.length > 0) {
      return { ok: false, message: 'A ministry with this name already exists.' };
    }

    const slug = await ensureUniqueSlug(ctx.supabase, 'ministries', name);
    const { data: inserted, error } = await ctx.supabase
      .from('ministries')
      .insert({
        name,
        slug,
        content_status: cleanContentStatus(txt(fd, 'content_status')),
        created_by: ctx.profile ? ctx.user.id : null,
        updated_by: ctx.profile ? ctx.user.id : null,
      } as never)
      .select('id')
      .limit(1);
    if (error || !inserted || inserted.length === 0) return { ok: false, message: 'An error occurred. Please try again.' };
    const newId = String((inserted[0] as { id: unknown }).id);
    await writeAudit(ctx, 'create', 'ministries', newId, `Created ministry: ${name}`);
    revalidateMany([LIST_PATH, ...PUBLIC_PATHS]);
    return { ok: true, message: 'Ministry added successfully.' };
  }, 'An error occurred. Please try again.');
  redirect(flashUrl(res.ok ? LIST_PATH : `${LIST_PATH}/new`, res.ok ? 'status' : 'error', res.message || 'An error occurred. Please try again.'));
}

export async function updateMinistryAction(idParam: string, fd: FormData): Promise<void> {
  const backPath = `${LIST_PATH}/${encodeURIComponent(idParam)}/edit`;
  const res = await runFormAction(async (): Promise<ActionState> => {
    const ctx = await requireRole(...CONTENT_ROLES);
    if (!isUuid(idParam) && !/^\d+$/.test(idParam)) return { ok: false, message: 'Invalid ministry ID.' };
    const existing = await findAdminRow(ctx.supabase, 'ministries', idParam, 'id, name, slug');
    if (!existing) return { ok: false, message: 'Ministry not found.' };

    const name = txt(fd, 'name');
    if (!name) return { ok: false, message: 'Ministry name is required.' };
    if (name.length > 200) return { ok: false, message: 'Ministry name is too long.' };
    const rowUuid = sval(existing.id);

    const { data: dup } = await ctx.supabase
      .from('ministries')
      .select('id')
      .eq('name', name)
      .neq('id', rowUuid)
      .is('deleted_at', null)
      .limit(1);
    if (dup && dup.length > 0) return { ok: false, message: 'A ministry with this name already exists.' };

    const oldName = sval(existing.name);
    const { error } = await ctx.supabase
      .from('ministries')
      .update({
        name,
        content_status: cleanContentStatus(txt(fd, 'content_status')),
        updated_by: ctx.profile ? ctx.user.id : null,
      } as never)
      .eq('id', rowUuid);
    if (error) return { ok: false, message: 'An error occurred. Please try again.' };

    // `projects.ministry` stores the ministry NAME string — keep project references consistent on rename
    if (oldName && oldName !== name) {
      await ctx.supabase.from('projects').update({ ministry: name } as never).eq('ministry', oldName);
    }

    await writeAudit(ctx, 'update', 'ministries', rowUuid, `Updated ministry: ${name}`);
    revalidateMany([LIST_PATH, backPath, ...PUBLIC_PATHS, '/admin/projects', '/admin/projects/new']);
    return { ok: true, message: 'Ministry updated successfully.' };
  }, 'An error occurred. Please try again.');
  redirect(flashUrl(res.ok ? LIST_PATH : backPath, res.ok ? 'status' : 'error', res.message || 'An error occurred. Please try again.'));
}

export async function deleteMinistryAction(fd: FormData): Promise<void> {
  const res = await runFormAction(async (): Promise<ActionState> => {
    const ctx = await requireRole(...CONTENT_ROLES);
    const id = String(fd.get('id') ?? '');
    if (!isUuid(id)) return { ok: false, message: 'Invalid ministry ID.' };
    const { data: updated, error } = await ctx.supabase
      .from('ministries')
      .update({ deleted_at: new Date().toISOString(), updated_by: ctx.profile ? ctx.user.id : null } as never)
      .eq('id', id)
      .is('deleted_at', null)
      .select('id');
    if (error || !updated || updated.length === 0) {
      return { ok: false, message: 'Ministry not found.' };
    }
    await writeAudit(ctx, 'soft_delete', 'ministries', id, 'Deleted ministry');
    revalidateMany([LIST_PATH, ...PUBLIC_PATHS, '/admin/projects', '/admin/projects/new']);
    return { ok: true, message: 'Ministry deleted successfully.' };
  }, 'An error occurred. Please try again.');
  redirect(flashUrl(LIST_PATH, res.ok ? 'status' : 'error', res.message || 'An error occurred. Please try again.'));
}
