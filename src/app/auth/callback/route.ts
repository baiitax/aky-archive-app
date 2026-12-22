import { NextResponse } from 'next/server';
import type { EmailOtpType } from '@supabase/supabase-js';
import { getServerSupabaseClient } from '@/lib/supabase/server';

export const runtime = 'nodejs';
export const dynamic = 'force-dynamic';

function safeNextPath(raw: string | null): string {
  if (!raw || !raw.startsWith('/') || raw.startsWith('//')) return '/admin';
  return raw;
}

/**
 * Supabase Auth PKCE / recovery code exchange Route Handler.
 * Cookies can be written here (unlike Server Components), so `server.ts` `setAll` persists the session cookie.
 */
export async function GET(request: Request) {
  const url = new URL(request.url);
  const code = url.searchParams.get('code');
  const tokenHash = url.searchParams.get('token_hash');
  const otpType = url.searchParams.get('type');
  const nextPath = safeNextPath(url.searchParams.get('next'));

  const supabase = await getServerSupabaseClient();
  let ok = false;

  if (supabase) {
    try {
      if (code) {
        const { error } = await supabase.auth.exchangeCodeForSession(code);
        ok = !error;
      } else if (tokenHash && otpType) {
        const { error } = await supabase.auth.verifyOtp({
          token_hash: tokenHash,
          type: otpType as EmailOtpType,
        });
        ok = !error;
      }
    } catch {
      ok = false;
    }
  }

  if (!ok) {
    const dest = nextPath.startsWith('/admin')
      ? new URL(`/admin/reset-password?error=invalid_code`, url.origin)
      : new URL('/admin/login?error=invalid_code', url.origin);
    return NextResponse.redirect(dest);
  }

  return NextResponse.redirect(new URL(nextPath, url.origin));
}
