'use server';

import { redirect } from 'next/navigation';
import { revalidatePath } from 'next/cache';
import { headers } from 'next/headers';
import { z } from 'zod';
import { getServerSupabaseClient } from '@/lib/supabase/server';
import { getClientIpFromHeaders, hashIpAddress } from '@/lib/security/ip-hash';
import { SlidingWindowRateLimiter } from '@/lib/security/rate-limit';
import { AuthGuardError, LEGACY_PERMISSION_MESSAGE } from '@/lib/auth/guards';

export interface AuthFormState {
  ok: boolean;
  message?: string;
}

// Exact legacy brute-force constants from `admin/index-2.php`
const MAX_LOGIN_ATTEMPTS = 5;
const LOCKOUT_TIME = 300; // seconds (5 minutes)

const failedLoginAttempts = new Map<string, number[]>();

function pruneAttempts(key: string, now: number): number[] {
  const cutoff = now - LOCKOUT_TIME * 1000;
  const arr = (failedLoginAttempts.get(key) ?? []).filter((t) => t > cutoff);
  failedLoginAttempts.set(key, arr);
  return arr;
}

function remainingLockoutSeconds(key: string, now: number): number {
  const arr = pruneAttempts(key, now);
  if (arr.length < MAX_LOGIN_ATTEMPTS) return 0;
  const oldest = arr[0] ?? now;
  return Math.max(1, Math.ceil((oldest + LOCKOUT_TIME * 1000 - now) / 1000));
}

function recordFailedLogin(key: string, now: number): number {
  const arr = pruneAttempts(key, now);
  arr.push(now);
  failedLoginAttempts.set(key, arr);
  return arr.length;
}

function clearFailedLogins(key: string): void {
  failedLoginAttempts.delete(key);
}

const resetEmailLimiter = new SlidingWindowRateLimiter({ windowMs: 15 * 60 * 1000, maxHits: 10 });

function isSafeSiteOrigin(raw: string | null): string | null {
  if (!raw) return null;
  try {
    const u = new URL(raw);
    if (u.protocol !== 'http:' && u.protocol !== 'https:') return null;
    return u.origin;
  } catch {
    return null;
  }
}

async function requestSiteOrigin(): Promise<string> {
  const envOrigin = isSafeSiteOrigin(process.env.NEXT_PUBLIC_SITE_URL ?? null);
  if (envOrigin) return envOrigin;
  const h = await headers();
  const originHeader = isSafeSiteOrigin(h.get('origin'));
  if (originHeader) return originHeader;
  const host = h.get('host');
  if (host && /^[a-z0-9.:-]+$/i.test(host)) {
    const proto = h.get('x-forwarded-proto') || (host.startsWith('localhost') || host.startsWith('127.0.0.1') ? 'http' : 'https');
    return `${proto}://${host}`;
  }
  return 'http://localhost:3000';
}

export async function loginAction(_prev: AuthFormState, formData: FormData): Promise<AuthFormState> {
  const now = Date.now();
  const hdrs = await headers();
  const ipHash = hashIpAddress(getClientIpFromHeaders(hdrs)) ?? 'unknown-client';
  const key = `login:${ipHash}`;

  const lockedSec = remainingLockoutSeconds(key, now);
  if (lockedSec > 0) {
    return {
      ok: false,
      message: `Too many failed login attempts. Please try again in ${lockedSec} seconds.`,
    };
  }

  const email = String(formData.get('email') ?? '').trim();
  const password = String(formData.get('password') ?? '');

  if (!z.string().email().safeParse(email).success) {
    return { ok: false, message: 'Invalid email format.' };
  }
  if (!password) {
    return { ok: false, message: 'Password is required.' };
  }

  const supabase = await getServerSupabaseClient();
  if (!supabase) {
    return { ok: false, message: 'A server error occurred. Please try again later.' };
  }

  try {
    const { data, error } = await supabase.auth.signInWithPassword({ email, password });
    if (error || !data?.user) {
      const attempts = recordFailedLogin(key, now);
      if (attempts >= MAX_LOGIN_ATTEMPTS) {
        return { ok: false, message: 'Too many failed login attempts. Please try again in 5 minutes.' };
      }
      return { ok: false, message: 'Invalid email or password.' };
    }

    // Verify user from Auth server (never `getSession()`) and check `profiles.is_active`
    const { data: userData, error: userErr } = await supabase.auth.getUser();
    if (userErr || !userData.user) {
      await supabase.auth.signOut();
      return { ok: false, message: 'Invalid email or password.' };
    }

    const { data: prof } = await supabase
      .from('profiles')
      .select('is_active')
      .eq('id', userData.user.id)
      .maybeSingle();
    if (prof && (prof as { is_active?: boolean }).is_active === false) {
      await supabase.auth.signOut();
      return { ok: false, message: LEGACY_PERMISSION_MESSAGE };
    }

    clearFailedLogins(key);
    try {
      await supabase.from('audit_logs').insert({
        actor_user_id: userData.user.id,
        action: 'login',
        entity_type: 'session',
        entity_id: userData.user.id,
        summary: 'Signed in to admin panel',
      });
    } catch {
      // Best-effort audit entry
    }
  } catch (err) {
    if (err instanceof AuthGuardError) return { ok: false, message: err.message };
    return { ok: false, message: 'A server error occurred. Please try again later.' };
  }

  revalidatePath('/', 'layout');
  redirect('/admin');
}

export async function forgotPasswordAction(_prev: AuthFormState, formData: FormData): Promise<AuthFormState> {
  const hdrs = await headers();
  const ipHash = hashIpAddress(getClientIpFromHeaders(hdrs)) ?? 'anon';
  resetEmailLimiter.hit(`forgot:${ipHash}`);

  const email = String(formData.get('email') ?? '').trim();
  if (!z.string().email().safeParse(email).success) {
    return { ok: false, message: 'Invalid email format.' };
  }

  const successMsg = 'If an account with that email exists, a password reset link has been sent.';

  try {
    const supabase = await getServerSupabaseClient();
    if (!supabase) return { ok: true, message: successMsg };
    const origin = await requestSiteOrigin();
    const redirectTo = `${origin}/auth/callback?next=${encodeURIComponent('/admin/reset-password')}`;
    await supabase.auth.resetPasswordForEmail(email, { redirectTo });
  } catch {
    // Never leak whether account exists or provider errors
  }

  return { ok: true, message: successMsg };
}

export async function resetPasswordAction(_prev: AuthFormState, formData: FormData): Promise<AuthFormState> {
  const password = String(formData.get('password') ?? '');
  const passwordConfirm = String(formData.get('password_confirm') ?? '');

  if (!password || !passwordConfirm) {
    return { ok: false, message: 'Please fill in both password fields.' };
  }
  if (password.length < 8) {
    return { ok: false, message: 'Password must be at least 8 characters long.' };
  }
  if (password !== passwordConfirm) {
    return { ok: false, message: 'Passwords do not match.' };
  }

  const supabase = await getServerSupabaseClient();
  if (!supabase) {
    return { ok: false, message: 'An error occurred. Please try again.' };
  }

  let ok = false;
  try {
    const { data: userData, error: userError } = await supabase.auth.getUser();
    if (userError || !userData.user) {
      return { ok: false, message: 'Invalid or expired password reset token.' };
    }
    const { error } = await supabase.auth.updateUser({ password });
    if (!error) {
      ok = true;
      await supabase.from('audit_logs').insert({
        actor_user_id: userData.user.id,
        action: 'password_reset',
        entity_type: 'auth',
        entity_id: userData.user.id,
        summary: 'Password reset completed',
      });
    }
  } catch {
    ok = false;
  }

  if (!ok) {
    return { ok: false, message: 'An error occurred. Please try again.' };
  }

  await supabase.auth.signOut();
  redirect('/admin/login?reset=success');
}

export async function logoutAction(): Promise<void> {
  try {
    const supabase = await getServerSupabaseClient();
    if (supabase) {
      await supabase.auth.signOut();
    }
  } catch {
    // Always clear session redirect to login even if network error
  }
  revalidatePath('/', 'layout');
  redirect('/admin/login');
}
