'use server';

import { redirect } from 'next/navigation';
import { requireRole } from '@/lib/auth/guards';
import { roleHasPermission } from '@/lib/auth/permissions';
import {
  flashUrl,
  runFormAction,
  writeAudit,
  revalidateMany,
  uploadImageAsset,
  getUploadedFile,
  sval,
  type ActionState,
} from '@/lib/admin/server-helpers';
import { SUCCESS_MESSAGES } from '@/lib/admin-constants';
import { txt, optStr } from '@/lib/admin/crud-helpers';

/**
 * Self-profile update via USER-CONTEXT client (`ctx.supabase`) — touches ONLY the caller's own row (`id = auth.uid()`)
 * and ONLY non-privileged own fields (`full_name`, `username`, `bio`, `profile_image`).
 * NEVER updates `email`, `app_role`, or `is_active` (also blocked by `protect_profile_privileges` trigger & RLS).
 */
export async function updateOwnProfileAction(fd: FormData): Promise<void> {
  const res = await runFormAction(async (): Promise<ActionState> => {
    const ctx = await requireRole(); // any active authenticated user
    const fullName = txt(fd, 'full_name');
    const username = txt(fd, 'username');
    if (!fullName || !username) {
      return { ok: false, message: 'Full Name is required.' };
    }
    if (username.length > 80) {
      return { ok: false, message: 'Username is too long.' };
    }

    const { data: dup } = await ctx.supabase
      .from('profiles')
      .select('id')
      .eq('username', username)
      .neq('id', ctx.user.id)
      .limit(1);
    if (dup && dup.length > 0) {
      return { ok: false, message: 'Username or email already exists.' };
    }

    const patch: Record<string, unknown> = {
      full_name: fullName,
      username,
      bio: optStr(fd, 'bio'),
    };

    // Storage write policies on `archive-media` allow super_admin/admin/editor (matching `storage.upload` permission)
    if (roleHasPermission(ctx.role, 'storage.upload')) {
      const imgFile = getUploadedFile(fd, 'profile_image');
      if (imgFile) {
        const up = await uploadImageAsset(ctx, imgFile, 'profiles');
        if (!up.ok) return { ok: false, message: up.error };
        patch.profile_image = up.publicUrl;
      }
    }

    const { error } = await ctx.supabase.from('profiles').update(patch).eq('id', ctx.user.id);
    if (error) {
      if (/duplicate|unique/i.test(error.message)) return { ok: false, message: 'Username or email already exists.' };
      return { ok: false, message: 'Error updating profile.' };
    }

    await writeAudit(ctx, 'profile.update', 'profiles', ctx.user.id, `Updated own profile (${sval(username)})`);
    revalidateMany(['/admin/profile', '/admin/profile/edit']);
    return { ok: true, message: SUCCESS_MESSAGES.profileUpdated };
  }, 'Error updating profile.');
  redirect(flashUrl(res.ok ? '/admin/profile' : '/admin/profile/edit', res.ok ? 'status' : 'error', res.message || 'Error updating profile.'));
}
