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
import { CONTENT_STATUS_OPTIONS, SUCCESS_MESSAGES } from '@/lib/admin-constants';
import { txt, optStr, dateOrNull } from '@/lib/admin/crud-helpers';
import type { ContentStatus } from '@/lib/models';

const LIST_PATH = '/admin/routine';
const PUBLIC_PATHS = ['/governors-routine', '/sitemap.xml'];
const _deleteHandler = makeSoftDeleteFormHandler(
  'governor_routine_events',
  LIST_PATH,
  PUBLIC_PATHS,
  SUCCESS_MESSAGES.routineDeleted,
  'routine entry'
);

function cleanStatus(raw: string): ContentStatus {
  return CONTENT_STATUS_OPTIONS.some((o) => o.value === raw) ? (raw as ContentStatus) : 'published';
}

function timeOrNull(fd: FormData, name: string): string | null {
  const v = txt(fd, name);
  if (!v) return null;
  return /^\d{2}:\d{2}(:\d{2})?$/.test(v) ? v : null;
}

export async function createRoutineAction(fd: FormData): Promise<void> {
  const res = await runFormAction(async (): Promise<ActionState> => {
    const ctx = await requireRole(...CONTENT_ROLES);
    const routineDate = dateOrNull(fd, 'routine_date');
    const title = txt(fd, 'title');
    if (!routineDate || !title) return { ok: false, message: 'Date and Title are required.' };

    const slug = await ensureUniqueSlug(ctx.supabase, 'governor_routine_events', `${title}-${routineDate}`);
    const { data, error } = await ctx.supabase
      .from('governor_routine_events')
      .insert({
        routine_date: routineDate,
        title,
        description: optStr(fd, 'description'),
        start_time: timeOrNull(fd, 'start_time'),
        end_time: timeOrNull(fd, 'end_time'),
        location: optStr(fd, 'location'),
        slug,
        content_status: cleanStatus(txt(fd, 'content_status')),
        created_by: ctx.profile ? ctx.user.id : null,
        updated_by: ctx.profile ? ctx.user.id : null,
      } as never)
      .select('id');
    if (error || !data || data.length === 0) return { ok: false, message: 'An error occurred. Please try again.' };
    await writeAudit(ctx, 'create', 'governor_routine_events', sval((data[0] as { id: unknown }).id), `Created routine entry: ${title}`);
    revalidateMany([LIST_PATH, ...PUBLIC_PATHS]);
    return { ok: true, message: SUCCESS_MESSAGES.routineCreated };
  }, 'An error occurred. Please try again.');
  redirect(flashUrl(res.ok ? LIST_PATH : `${LIST_PATH}/new`, res.ok ? 'status' : 'error', res.message || 'An error occurred. Please try again.'));
}

export async function updateRoutineAction(idParam: string, fd: FormData): Promise<void> {
  const backPath = `${LIST_PATH}/${encodeURIComponent(idParam)}/edit`;
  const res = await runFormAction(async (): Promise<ActionState> => {
    const ctx = await requireRole(...CONTENT_ROLES);
    const existing = await findAdminRow(ctx.supabase, 'governor_routine_events', idParam, 'id, title');
    if (!existing) return { ok: false, message: 'Routine entry not found.' };
    const routineDate = dateOrNull(fd, 'routine_date');
    const title = txt(fd, 'title');
    if (!routineDate || !title) return { ok: false, message: 'Date and Title are required.' };

    const rowId = sval(existing.id);
    const { error } = await ctx.supabase
      .from('governor_routine_events')
      .update({
        routine_date: routineDate,
        title,
        description: optStr(fd, 'description'),
        start_time: timeOrNull(fd, 'start_time'),
        end_time: timeOrNull(fd, 'end_time'),
        location: optStr(fd, 'location'),
        content_status: cleanStatus(txt(fd, 'content_status')),
        updated_by: ctx.profile ? ctx.user.id : null,
      } as never)
      .eq('id', rowId);
    if (error) return { ok: false, message: 'An error occurred. Please try again.' };
    await writeAudit(ctx, 'update', 'governor_routine_events', rowId, `Updated routine entry: ${title}`);
    revalidateMany([LIST_PATH, backPath, ...PUBLIC_PATHS]);
    return { ok: true, message: SUCCESS_MESSAGES.routineUpdated };
  }, 'An error occurred. Please try again.');
  redirect(flashUrl(res.ok ? LIST_PATH : backPath, res.ok ? 'status' : 'error', res.message || 'An error occurred. Please try again.'));
}

export async function deleteRoutineAction(fd: FormData): Promise<void> {
  return _deleteHandler(fd);
}
