'use server';

import { redirect } from 'next/navigation';
import { z } from 'zod';
import { requireRole, LEGACY_PERMISSION_MESSAGE } from '@/lib/auth/guards';
import { createAdminSupabaseClient } from '@/lib/supabase/admin';
import {
  flashUrl,
  runFormAction,
  writeAudit,
  revalidateMany,
  findAdminRow,
  sval,
  isUuid,
  type ActionState,
} from '@/lib/admin/server-helpers';
import { APP_ROLES_LIST, SUCCESS_MESSAGES } from '@/lib/admin-constants';
import { txt } from '@/lib/admin/crud-helpers';
import type { AppRole } from '@/lib/models';

const LIST_PATH = '/admin/users';
const EMAIL_RE = /^[^\s@]+@[^\s@]+\.[^\s@]+$/;

const userCreateSchema = z.object({
  full_name: z.string().min(1).max(200),
  username: z.string().min(1).max(80),
  email: z.string().min(3).max(320),
  password: z.string().min(8).max(128),
  role: z.string(),
  status: z.string(),
});

const userEditSchema = z.object({
  full_name: z.string().min(1).max(200),
  username: z.string().min(1).max(80),
  email: z.string().min(3).max(320),
  role: z.string(),
  status: z.string(),
});

function getAdminClientOrNull() {
  try {
    if (!process.env.SUPABASE_SERVICE_ROLE_KEY) return null;
    return createAdminSupabaseClient();
  } catch {
    return null;
  }
}

export async function createUserAction(fd: FormData): Promise<void> {
  const res = await runFormAction(async (): Promise<ActionState> => {
    // Strictly gated super_admin guard BEFORE any service-role client is instantiated
    const ctx = await requireRole('super_admin');

    const parsed = userCreateSchema.safeParse({
      full_name: txt(fd, 'full_name'),
      username: txt(fd, 'username'),
      email: txt(fd, 'email').toLowerCase(),
      password: txt(fd, 'password'),
      role: txt(fd, 'role') || 'viewer',
      status: txt(fd, 'status') || 'Active',
    });
    const passwordConfirm = txt(fd, 'password_confirm');

    if (!txt(fd, 'full_name') || !txt(fd, 'username') || !txt(fd, 'email') || !txt(fd, 'password')) {
      return { ok: false, message: 'Please fill all required fields.' };
    }
    if (!EMAIL_RE.test(parsed.success ? parsed.data.email : txt(fd, 'email'))) {
      return { ok: false, message: 'Invalid email format.' };
    }
    if (parsed.success === false && txt(fd, 'password').length < 8) {
      return { ok: false, message: 'Password must be at least 8 characters long.' };
    }
    if (!parsed.success) {
      return { ok: false, message: 'Please fill all required fields.' };
    }
    if (parsed.data.password !== passwordConfirm) {
      return { ok: false, message: 'Passwords do not match.' };
    }

    const appRole: AppRole = (APP_ROLES_LIST as readonly string[]).includes(parsed.data.role)
      ? (parsed.data.role as AppRole)
      : 'viewer';
    const isActive = parsed.data.status !== 'Inactive';

    // Check username availability via user-context (`profiles` unique username)
    const { data: dupUser } = await ctx.supabase
      .from('profiles')
      .select('id')
      .eq('username', parsed.data.username)
      .limit(1);
    if (dupUser && dupUser.length > 0) {
      return { ok: false, message: 'Username or email already exists.' };
    }

    const adminClient = getAdminClientOrNull();
    if (!adminClient) {
      return { ok: false, message: 'User provisioning service is not configured.' };
    }

    // Create Supabase Auth user (`handle_new_user` trigger creates `viewer` profile row atomically)
    const { data: created, error: createErr } = await adminClient.auth.admin.createUser({
      email: parsed.data.email,
      password: parsed.data.password,
      email_confirm: true,
      user_metadata: { full_name: parsed.data.full_name },
    });
    if (createErr || !created?.user) {
      if (createErr && /already|registered|exists/i.test(createErr.message)) {
        return { ok: false, message: 'Username or email already exists.' };
      }
      return { ok: false, message: 'Error creating user.' };
    }

    const newUserId = created.user.id;
    // Set assigned role, username, full_name, active status on `profiles` (service_role allowed by trigger)
    const { error: profErr } = await adminClient
      .from('profiles')
      .update({
        full_name: parsed.data.full_name,
        username: parsed.data.username,
        email: parsed.data.email,
        app_role: appRole,
        is_active: isActive,
      })
      .eq('id', newUserId);

    if (profErr) {
      // Rollback orphaned auth user so failed provisioning leaves no half-created account
      try {
        await adminClient.auth.admin.deleteUser(newUserId);
      } catch {
        // Best-effort rollback
      }
      if (/duplicate|unique/i.test(profErr.message)) {
        return { ok: false, message: 'Username or email already exists.' };
      }
      return { ok: false, message: 'Error creating user.' };
    }

    await writeAudit(ctx, 'user.create', 'profiles', newUserId, `Created user ${parsed.data.username} (${appRole})`);
    revalidateMany([LIST_PATH, '/admin']);
    return { ok: true, message: SUCCESS_MESSAGES.userCreated };
  }, 'Error creating user.');
  redirect(flashUrl(res.ok ? LIST_PATH : '/admin/users/new', res.ok ? 'status' : 'error', res.message || 'Error creating user.'));
}

export async function updateUserAction(idParam: string, fd: FormData): Promise<void> {
  const backPath = `/admin/users/${encodeURIComponent(idParam)}/edit`;
  const res = await runFormAction(async (): Promise<ActionState> => {
    const ctx = await requireRole('super_admin');

    const existing = await findAdminRow(ctx.supabase, 'profiles', idParam, 'id, email, app_role, is_active, username');
    if (!existing) return { ok: false, message: 'Invalid user ID.' };
    const targetUuid = sval(existing.id);
    const isSelf = targetUuid === ctx.user.id;

    const parsed = userEditSchema.safeParse({
      full_name: txt(fd, 'full_name'),
      username: txt(fd, 'username'),
      email: txt(fd, 'email').toLowerCase(),
      role: txt(fd, 'role') || 'viewer',
      status: txt(fd, 'status') || 'Active',
    });
    if (!parsed.success) return { ok: false, message: 'Please fill all required fields.' };
    if (!EMAIL_RE.test(parsed.data.email)) return { ok: false, message: 'Invalid email format.' };

    const password = txt(fd, 'password');
    if (password && password.length < 8) return { ok: false, message: 'Password must be at least 8 characters long.' };
    if (password && password !== txt(fd, 'password_confirm')) return { ok: false, message: 'Passwords do not match.' };

    // Duplicate username check excluding target user
    const { data: dupUser } = await ctx.supabase
      .from('profiles')
      .select('id')
      .eq('username', parsed.data.username)
      .neq('id', targetUuid)
      .limit(1);
    if (dupUser && dupUser.length > 0) return { ok: false, message: 'Username or email already exists.' };

    const requestedRole: AppRole = (APP_ROLES_LIST as readonly string[]).includes(parsed.data.role)
      ? (parsed.data.role as AppRole)
      : 'viewer';
    // Verbatim `edit-user.php` / `user_actions.php` self-protection: user cannot change their own role or status
    const effectiveRole: AppRole = isSelf ? (sval(existing.app_role, ctx.role) as AppRole) : requestedRole;
    const effectiveActive = isSelf ? Boolean(existing.is_active !== false) : parsed.data.status !== 'Inactive';

    const emailChanged = parsed.data.email !== sval(existing.email).toLowerCase();
    const adminClient = getAdminClientOrNull();
    if (adminClient) {
      const authUpdates: { email?: string; email_confirm?: boolean; password?: string } = {};
      if (emailChanged) {
        authUpdates.email = parsed.data.email;
        authUpdates.email_confirm = true;
      }
      if (password) authUpdates.password = password;
      if (Object.keys(authUpdates).length > 0) {
        const { error: authErr } = await adminClient.auth.admin.updateUserById(targetUuid, authUpdates);
        if (authErr) {
          if (/already|registered|exists/i.test(authErr.message)) return { ok: false, message: 'Username or email already exists.' };
          return { ok: false, message: 'Error updating user.' };
        }
      }
    }

    // Update profiles — super_admin RLS (`protect_profile_privileges` trigger allows super_admin role/email/active changes).
    // Use service_role client ONLY when email changed in auth so `profiles.email` stays synced (never on normal profile edits by self).
    const updater = adminClient && emailChanged ? adminClient : ctx.supabase;
    const profilePatch: Record<string, unknown> = {
      full_name: parsed.data.full_name,
      username: parsed.data.username,
      app_role: effectiveRole,
      is_active: effectiveActive,
    };
    if (emailChanged) {
      profilePatch.email = parsed.data.email;
    }
    const { error: upErr } = await updater.from('profiles').update(profilePatch).eq('id', targetUuid);
    if (upErr) {
      if (/duplicate|unique/i.test(upErr.message)) return { ok: false, message: 'Username or email already exists.' };
      return { ok: false, message: upErr.message.includes('Only super_admin') ? LEGACY_PERMISSION_MESSAGE : 'Error updating user.' };
    }

    await writeAudit(ctx, 'user.update', 'profiles', targetUuid, `Updated user ${parsed.data.username}`);
    revalidateMany([LIST_PATH, backPath, '/admin/profile']);
    return { ok: true, message: SUCCESS_MESSAGES.userUpdated };
  }, 'Error updating user.');
  redirect(flashUrl(res.ok ? LIST_PATH : backPath, res.ok ? 'status' : 'error', res.message || 'Error updating user.'));
}

export async function deleteUserAction(fd: FormData): Promise<void> {
  const res = await runFormAction(async (): Promise<ActionState> => {
    const ctx = await requireRole('super_admin');
    const idParam = String(fd.get('id') ?? '');
    const existing = await findAdminRow(ctx.supabase, 'profiles', idParam, 'id, username');
    if (!existing) return { ok: false, message: 'Invalid user ID.' };
    const targetUuid = sval(existing.id);
    if (targetUuid === ctx.user.id) {
      return { ok: false, message: 'You cannot delete your own account.' };
    }

    const adminClient = getAdminClientOrNull();
    let deletedAuth = false;
    if (adminClient && isUuid(targetUuid)) {
      const { error: delErr } = await adminClient.auth.admin.deleteUser(targetUuid);
      if (delErr) return { ok: false, message: 'Error deleting user.' };
      deletedAuth = true; // FK `profiles.id -> auth.users(id) on delete cascade` removes profile row
    }
    if (!deletedAuth) {
      const { error } = await ctx.supabase.from('profiles').delete().eq('id', targetUuid);
      if (error) return { ok: false, message: 'Error deleting user.' };
    }

    await writeAudit(ctx, 'user.delete', 'profiles', targetUuid, `Deleted user ${sval(existing.username)}`);
    revalidateMany([LIST_PATH, '/admin']);
    return { ok: true, message: SUCCESS_MESSAGES.userDeleted };
  }, 'Error deleting user.');
  redirect(flashUrl(LIST_PATH, res.ok ? 'status' : 'error', res.message || 'Error deleting user.'));
}
