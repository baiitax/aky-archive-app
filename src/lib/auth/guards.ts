import 'server-only';

import { cache } from 'react';
import { redirect } from 'next/navigation';
import type { SupabaseClient, User } from '@supabase/supabase-js';
import { getServerSupabaseClient } from '@/lib/supabase/server';
import type { AppRole, ProfileRow } from '@/lib/models';
import type { Permission } from '@/lib/auth/permissions';
import { ROLE_MATRIX } from '@/lib/auth/permissions';

export const LEGACY_PERMISSION_MESSAGE = 'You do not have permission to perform this action.';

export class AuthGuardError extends Error {
  public readonly code: 'UNAUTHENTICATED' | 'FORBIDDEN';
  constructor(code: 'UNAUTHENTICATED' | 'FORBIDDEN', message: string = LEGACY_PERMISSION_MESSAGE) {
    super(message);
    this.name = 'AuthGuardError';
    this.code = code;
  }
}

export interface AuthContext {
  supabase: SupabaseClient;
  user: User;
  profile: ProfileRow | null;
  role: AppRole;
}

/**
 * Returns Supabase server client + claims from `supabase.auth.getClaims()` (JWT verified, never `getSession()`).
 * Cached per request via React `cache()`. Returns null instead of redirecting when unauthenticated.
 */
export const getSessionClaims = cache(async (): Promise<{ supabase: SupabaseClient; sub: string } | null> => {
  const supabase = await getServerSupabaseClient();
  if (!supabase) return null;
  try {
    const { data, error } = await supabase.auth.getClaims();
    if (error || !data?.claims?.sub) return null;
    return { supabase, sub: data.claims.sub as string };
  } catch {
    return null;
  }
});

/**
 * Protected-layout guard: checks `getClaims()` and redirects unauthenticated users to `/admin/login`.
 * `cache()`-wrapped so layout + child components share one verification per request.
 */
export const requireSessionClaims = cache(async () => {
  const res = await getSessionClaims();
  if (!res) {
    redirect('/admin/login');
  }
  return { supabase: res.supabase, userId: res.sub };
});

/**
 * Fetches `profiles` row for user (`app_role`, `is_active`, display fields). Cached per request.
 */
const loadProfileForUser = cache(async (supabase: SupabaseClient, userId: string): Promise<ProfileRow | null> => {
  try {
    const { data, error } = await supabase
      .from('profiles')
      .select('id, full_name, username, email, bio, profile_image, app_role, is_active, created_at')
      .eq('id', userId)
      .maybeSingle();
    if (error || !data) return null;
    const row = data as ProfileRow;
    if (!row.app_role) row.app_role = 'viewer';
    if (typeof row.is_active !== 'boolean') row.is_active = true;
    return row;
  } catch {
    return null;
  }
});

/**
 * Write guard base — calls `supabase.auth.getUser()` (server-verified user from Auth API) and loads profile.
 * `cache()`-wrapped per request. Throws `AuthGuardError('UNAUTHENTICATED')` when not signed in.
 */
export const requireUserForWrite = cache(async (): Promise<AuthContext> => {
  const supabase = await getServerSupabaseClient();
  if (!supabase) {
    throw new AuthGuardError('UNAUTHENTICATED', 'Authentication is not configured.');
  }
  const { data, error } = await supabase.auth.getUser();
  if (error || !data?.user) {
    throw new AuthGuardError('UNAUTHENTICATED', 'You must be logged in to perform this action.');
  }
  const profile = await loadProfileForUser(supabase, data.user.id);
  const role: AppRole = profile?.app_role ?? 'viewer';
  const isActive = profile ? profile.is_active !== false : true;
  if (!isActive) {
    throw new AuthGuardError('FORBIDDEN', LEGACY_PERMISSION_MESSAGE);
  }
  return { supabase, user: data.user, profile, role };
});

/**
 * Role gate for Server Actions / admin pages. Usage: `await requireRole('super_admin', 'admin', 'editor')`.
 * Calls `getUser()` via `requireUserForWrite()` and enforces role matrix + `is_active`.
 */
export async function requireRole(...roles: AppRole[]): Promise<AuthContext> {
  const ctx = await requireUserForWrite();
  if (roles.length > 0 && !roles.includes(ctx.role)) {
    throw new AuthGuardError('FORBIDDEN', LEGACY_PERMISSION_MESSAGE);
  }
  return ctx;
}

export async function requirePermission(permission: Permission): Promise<AuthContext> {
  return requireRole(...(ROLE_MATRIX[permission] as AppRole[]));
}

/**
 * Page-level admin profile loader (after protected layout already verified `getClaims()`).
 * Returns profile/role for sidebar visibility and breadcrumbs without redirecting for missing profile rows.
 */
export async function getAdminViewerInfo(userId: string, supabase: SupabaseClient): Promise<{ profile: ProfileRow | null; role: AppRole }> {
  const profile = await loadProfileForUser(supabase, userId);
  return { profile, role: profile?.app_role ?? 'viewer' };
}
