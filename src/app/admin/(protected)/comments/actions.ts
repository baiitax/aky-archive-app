'use server';

import { redirect } from 'next/navigation';
import { requireRole } from '@/lib/auth/guards';
import {
  MODERATION_ROLES,
  runFormAction,
  writeAudit,
  revalidateMany,
  isUuid,
  type ActionState,
} from '@/lib/admin/server-helpers';
import { COMMENT_STATUS_OPTIONS } from '@/lib/admin-constants';
import { modFlashUrl } from '@/lib/admin/crud-helpers';

export async function updateCommentStatusAction(fd: FormData): Promise<void> {
  const res = await runFormAction(async (): Promise<ActionState> => {
    const ctx = await requireRole(...MODERATION_ROLES);
    const id = String(fd.get('id') ?? '');
    const status = String(fd.get('status') ?? '');
    if (!isUuid(id) || !COMMENT_STATUS_OPTIONS.some((s) => s.value === status)) {
      return { ok: false, message: 'Invalid data provided.' };
    }
    const { error } = await ctx.supabase.from('comments').update({ status } as never).eq('id', id);
    if (error) return { ok: false, message: 'An error occurred. Please try again.' };
    await writeAudit(ctx, 'comment.status', 'comments', id, `Set comment status to ${status}`);
    revalidateMany(['/admin/comments']);
    return { ok: true, message: 'Comment status updated.' };
  }, 'An error occurred. Please try again.');
  redirect(modFlashUrl('/admin/comments', res.ok, res.message || 'An error occurred. Please try again.'));
}

export async function deleteCommentAction(fd: FormData): Promise<void> {
  const res = await runFormAction(async (): Promise<ActionState> => {
    const ctx = await requireRole('super_admin', 'admin');
    const id = String(fd.get('id') ?? '');
    if (!isUuid(id)) return { ok: false, message: 'Invalid data provided.' };
    const { error } = await ctx.supabase.from('comments').delete().eq('id', id);
    if (error) return { ok: false, message: 'An error occurred. Please try again.' };
    await writeAudit(ctx, 'delete', 'comments', id, 'Deleted comment');
    revalidateMany(['/admin/comments']);
    return { ok: true, message: 'Comment deleted.' };
  }, 'An error occurred. Please try again.');
  redirect(modFlashUrl('/admin/comments', res.ok, res.message || 'An error occurred. Please try again.'));
}
