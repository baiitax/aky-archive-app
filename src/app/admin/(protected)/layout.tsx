import type { ReactNode } from 'react';
import { redirect } from 'next/navigation';
import { getAdminViewerInfo, requireSessionClaims } from '@/lib/auth/guards';
import { logoutAction } from '@/app/admin/auth-actions';
import { AdminShell } from '@/components/admin/admin-shell';
import { resolveSingleImage } from '@/lib/data/public';

export const dynamic = 'force-dynamic';

export default async function ProtectedAdminLayout({ children }: { children: ReactNode }) {
  // Verifies Supabase JWT via `supabase.auth.getClaims()` (never `getSession()`); redirects to `/admin/login` if absent.
  const { supabase, userId } = await requireSessionClaims();
  const { profile, role } = await getAdminViewerInfo(userId, supabase);

  if (profile && profile.is_active === false) {
    await supabase.auth.signOut();
    redirect('/admin/login');
  }

  const avatar = profile?.profile_image ? await resolveSingleImage(profile.profile_image) : null;
  const fullName = profile?.full_name?.trim() || profile?.email || profile?.username || 'Admin';
  const username = profile?.username || '';

  return (
    <AdminShell
      role={role}
      fullName={fullName}
      username={username}
      profileImageUrl={avatar?.url ?? null}
      logoutAction={logoutAction}
    >
      {children}
    </AdminShell>
  );
}
