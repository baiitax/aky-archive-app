'use server';

import { redirect } from 'next/navigation';
import { requireRole } from '@/lib/auth/guards';
import {
  flashUrl,
  runFormAction,
  writeAudit,
  revalidateMany,
  type ActionState,
} from '@/lib/admin/server-helpers';
import { txt } from '@/lib/admin/crud-helpers';

export async function updateSettingsAction(fd: FormData): Promise<void> {
  const res = await runFormAction(async (): Promise<ActionState> => {
    // `site_settings` RLS ALL policy is restricted to `super_admin` (`private.has_role(['super_admin'])`)
    const ctx = await requireRole('super_admin');
    const siteName = txt(fd, 'site_name');
    const adminEmail = txt(fd, 'admin_email');
    const themeRaw = txt(fd, 'default_theme') || 'light';
    const defaultTheme = themeRaw === 'dark' ? 'dark' : 'light';

    if (adminEmail && !/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(adminEmail)) {
      return { ok: false, message: 'Invalid email format.' };
    }

    const rows = [
      { key: 'site_name', value: siteName, updated_by: ctx.user.id },
      { key: 'admin_email', value: adminEmail, updated_by: ctx.user.id },
      { key: 'default_theme', value: defaultTheme, updated_by: ctx.user.id },
    ];

    const { error } = await ctx.supabase.from('site_settings').upsert(rows as never, { onConflict: 'key' });
    if (error) return { ok: false, message: 'An error occurred. Please try again.' };

    await writeAudit(ctx, 'settings.update', 'site_settings', null, 'Updated application settings');
    revalidateMany(['/admin/settings']);
    return { ok: true, message: 'Settings updated successfully.' };
  }, 'An error occurred. Please try again.');
  redirect(flashUrl('/admin/settings', res.ok ? 'status' : 'error', res.message || 'An error occurred. Please try again.'));
}
