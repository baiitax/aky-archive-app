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
  uploadSingleImageIfProvided,
  makeSoftDeleteFormHandler,
  type ActionState,
} from '@/lib/admin/server-helpers';
import { CONTENT_STATUS_OPTIONS } from '@/lib/admin-constants';
import { txt, optStr, richHtml, dateOrNull } from '@/lib/admin/crud-helpers';
import type { ContentStatus } from '@/lib/models';

const LIST_PATH = '/admin/weekly-recap';
const PUBLIC_PATHS = ['/weekly-recap', '/sitemap.xml'];
const _deleteHandler = makeSoftDeleteFormHandler('weekly_recaps', LIST_PATH, PUBLIC_PATHS, 'Weekly recap deleted successfully.', 'weekly recap');

function cleanStatus(raw: string): ContentStatus {
  return CONTENT_STATUS_OPTIONS.some((o) => o.value === raw) ? (raw as ContentStatus) : 'published';
}

export async function createWeeklyRecapAction(fd: FormData): Promise<void> {
  const res = await runFormAction(async (): Promise<ActionState> => {
    const ctx = await requireRole(...CONTENT_ROLES);
    const title = txt(fd, 'title');
    const recapDate = dateOrNull(fd, 'recap_date');
    if (!title || !recapDate) return { ok: false, message: 'Title and Recap Date are required.' };

    const up = await uploadSingleImageIfProvided(ctx, fd, 'featured_image', 'weekly-recaps');
    if (up.error) return { ok: false, message: up.error };

    const slug = await ensureUniqueSlug(ctx.supabase, 'weekly_recaps', title);
    const { data, error } = await ctx.supabase
      .from('weekly_recaps')
      .insert({
        title,
        recap_date: recapDate,
        summary: optStr(fd, 'summary'),
        content: richHtml(fd, 'content'),
        featured_image: up.url,
        slug,
        content_status: cleanStatus(txt(fd, 'content_status')),
        created_by: ctx.profile ? ctx.user.id : null,
        updated_by: ctx.profile ? ctx.user.id : null,
      } as never)
      .select('id');
    if (error || !data || data.length === 0) return { ok: false, message: 'An error occurred. Please try again.' };
    await writeAudit(ctx, 'create', 'weekly_recaps', sval((data[0] as { id: unknown }).id), `Created weekly recap: ${title}`);
    revalidateMany([LIST_PATH, ...PUBLIC_PATHS]);
    return { ok: true, message: 'Weekly recap added successfully.' };
  }, 'An error occurred. Please try again.');
  redirect(flashUrl(res.ok ? LIST_PATH : `${LIST_PATH}/new`, res.ok ? 'status' : 'error', res.message || 'An error occurred. Please try again.'));
}

export async function updateWeeklyRecapAction(idParam: string, fd: FormData): Promise<void> {
  const backPath = `${LIST_PATH}/${encodeURIComponent(idParam)}/edit`;
  const res = await runFormAction(async (): Promise<ActionState> => {
    const ctx = await requireRole(...CONTENT_ROLES);
    const existing = await findAdminRow(ctx.supabase, 'weekly_recaps', idParam);
    if (!existing) return { ok: false, message: 'Weekly recap not found.' };
    const title = txt(fd, 'title');
    const recapDate = dateOrNull(fd, 'recap_date');
    if (!title || !recapDate) return { ok: false, message: 'Title and Recap Date are required.' };

    const up = await uploadSingleImageIfProvided(ctx, fd, 'featured_image', 'weekly-recaps');
    if (up.error) return { ok: false, message: up.error };

    const rowId = sval(existing.id);
    const { error } = await ctx.supabase
      .from('weekly_recaps')
      .update({
        title,
        recap_date: recapDate,
        summary: optStr(fd, 'summary'),
        content: richHtml(fd, 'content'),
        featured_image: up.url || sval(existing.featured_image) || null,
        content_status: cleanStatus(txt(fd, 'content_status')),
        updated_by: ctx.profile ? ctx.user.id : null,
      } as never)
      .eq('id', rowId);
    if (error) return { ok: false, message: 'An error occurred. Please try again.' };
    await writeAudit(ctx, 'update', 'weekly_recaps', rowId, `Updated weekly recap: ${title}`);
    revalidateMany([LIST_PATH, backPath, ...PUBLIC_PATHS]);
    return { ok: true, message: 'Weekly recap updated successfully.' };
  }, 'An error occurred. Please try again.');
  redirect(flashUrl(res.ok ? LIST_PATH : backPath, res.ok ? 'status' : 'error', res.message || 'An error occurred. Please try again.'));
}

export async function deleteWeeklyRecapAction(fd: FormData): Promise<void> {
  return _deleteHandler(fd);
}
