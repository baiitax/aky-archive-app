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
import { CONTACT_STATUS_OPTIONS } from '@/lib/admin-constants';
import { modFlashUrl } from '@/lib/admin/crud-helpers';

function safeBack(raw: unknown): string {
  if (typeof raw !== 'string' || !raw.startsWith('/admin/contact-messages')) return '/admin/contact-messages';
  const path = raw.split('?')[0];
  return /^\/admin\/contact-messages(?:\/[0-9a-f-]+)?$/i.test(path) ? path : '/admin/contact-messages';
}

export async function updateContactStatusAction(fd: FormData): Promise<void> {
  const id = String(fd.get('id') ?? '');
  const backBase = safeBack(fd.get('return_to'));
  const res = await runFormAction(async (): Promise<ActionState> => {
    const ctx = await requireRole(...MODERATION_ROLES);
    const status = String(fd.get('status') ?? '');
    if (!isUuid(id) || !CONTACT_STATUS_OPTIONS.some((o) => o.value === status)) {
      return { ok: false, message: 'Invalid message ID.' };
    }
    const update: Record<string, unknown> = { status };
    if (status === 'replied') update.replied_at = new Date().toISOString();
    const { error } = await ctx.supabase.from('contact_messages').update(update as never).eq('id', id);
    if (error) return { ok: false, message: 'An error occurred. Please try again.' };
    await writeAudit(ctx, 'message.status', 'contact_messages', id, `Set message status to ${status}`);
    revalidateMany(['/admin/contact-messages', backBase, '/admin']);
    return { ok: true, message: 'Message status updated.' };
  }, 'An error occurred. Please try again.');
  redirect(modFlashUrl(backBase, res.ok, res.message || 'An error occurred. Please try again.'));
}

export async function updateContactDetailsAction(idParam: string, fd: FormData): Promise<void> {
  const backBase = `/admin/contact-messages/${encodeURIComponent(idParam)}`;
  const res = await runFormAction(async (): Promise<ActionState> => {
    const ctx = await requireRole(...MODERATION_ROLES);
    if (!isUuid(idParam)) return { ok: false, message: 'Invalid message ID.' };
    const status = String(fd.get('status') ?? '');
    if (!CONTACT_STATUS_OPTIONS.some((o) => o.value === status)) {
      return { ok: false, message: 'Invalid data provided.' };
    }
    const rawNotes = fd.get('admin_notes');
    const adminNotes = typeof rawNotes === 'string' ? rawNotes.trim().slice(0, 5000) || null : null;
    const update: Record<string, unknown> = { status, admin_notes: adminNotes };
    if (status === 'replied') update.replied_at = new Date().toISOString();
    const { error } = await ctx.supabase.from('contact_messages').update(update as never).eq('id', idParam);
    if (error) return { ok: false, message: 'An error occurred. Please try again.' };
    await writeAudit(ctx, 'message.update', 'contact_messages', idParam, `Updated message details (status: ${status})`);
    revalidateMany(['/admin/contact-messages', backBase, '/admin']);
    return { ok: true, message: 'Message updated successfully.' };
  }, 'An error occurred. Please try again.');
  redirect(modFlashUrl(backBase, res.ok, res.message || 'An error occurred. Please try again.'));
}

export async function deleteContactMessageAction(fd: FormData): Promise<void> {
  const res = await runFormAction(async (): Promise<ActionState> => {
    const ctx = await requireRole('super_admin', 'admin');
    const id = String(fd.get('id') ?? '');
    if (!isUuid(id)) return { ok: false, message: 'Invalid message ID.' };
    const { error } = await ctx.supabase.from('contact_messages').delete().eq('id', id);
    if (error) return { ok: false, message: 'An error occurred. Please try again.' };
    await writeAudit(ctx, 'delete', 'contact_messages', id, 'Deleted contact message');
    revalidateMany(['/admin/contact-messages', '/admin']);
    return { ok: true, message: 'Message deleted.' };
  }, 'An error occurred. Please try again.');
  redirect(modFlashUrl('/admin/contact-messages', res.ok, res.message || 'An error occurred. Please try again.'));
}
