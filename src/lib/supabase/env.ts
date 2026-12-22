export interface PublicSupabaseEnv {
  url: string;
  publishableKey: string;
}

function isValidHttpUrl(raw: string | undefined): raw is string {
  if (!raw || !raw.trim()) return false;
  try {
    const u = new URL(raw);
    return u.protocol === 'https:' || u.protocol === 'http:';
  } catch {
    return false;
  }
}

/**
 * Only two NEXT_PUBLIC_ Supabase env vars are ever used in browser/shared code:
 * NEXT_PUBLIC_SUPABASE_URL and NEXT_PUBLIC_SUPABASE_PUBLISHABLE_KEY.
 * Returns null when unconfigured or still holding .env.example placeholder values.
 */
export function getPublicSupabaseEnv(): PublicSupabaseEnv | null {
  const url = process.env.NEXT_PUBLIC_SUPABASE_URL;
  const publishableKey = process.env.NEXT_PUBLIC_SUPABASE_PUBLISHABLE_KEY;
  if (!isValidHttpUrl(url)) return null;
  if (!publishableKey || publishableKey.includes('replace_me') || publishableKey.length < 10) return null;
  return { url, publishableKey };
}
