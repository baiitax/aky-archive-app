import type { Metadata } from 'next';
import Image from 'next/image';
import Link from 'next/link';
import { redirect } from 'next/navigation';
import { getSessionClaims } from '@/lib/auth/guards';
import { LoginForm } from '@/components/admin/auth-forms';
import { firstParam } from '@/lib/admin/server-helpers';

export const dynamic = 'force-dynamic';

export const metadata: Metadata = {
  title: 'Sign in',
};

export default async function AdminLoginPage({
  searchParams,
}: {
  searchParams: Promise<Record<string, string | string[] | undefined>>;
}) {
  const sp = await searchParams;
  const claims = await getSessionClaims();
  if (claims) redirect('/admin');

  const resetSuccess = firstParam(sp.reset) === 'success';
  const successMessage = resetSuccess ? 'Your password has been reset successfully. Please log in.' : undefined;

  return (
    <div className="admin-workbench min-h-[100dvh]">
      <div className="grid min-h-[100dvh] lg:grid-cols-12">
        <aside className="relative hidden flex-col justify-between bg-[#0B4D32] p-10 text-white lg:col-span-5 lg:flex">
          <div className="flex items-center gap-3">
            <Image src="/legacy-assets/img/logo.webp" alt="Kano State coat of arms" width={56} height={56} className="h-14 w-14 object-contain" />
            <div>
              <p className="font-mono text-[10px] uppercase tracking-[0.2em] text-emerald-100">Kano State Archive</p>
              <p className="font-serif text-xl font-semibold">AKY Archive Workbench</p>
            </div>
          </div>
          <div className="my-12">
            <h2 className="max-w-sm font-serif text-4xl leading-tight font-semibold">Stewarding the public record of governance.</h2>
            <p className="mt-4 max-w-md text-sm leading-relaxed text-emerald-50/85">
              Editorial, moderation, and publishing workspace for authorized administrators of the Abba Kabir Yusuf archive.
            </p>
          </div>
          <p className="font-mono text-[11px] text-emerald-100/80">Authorized personnel only · All actions are audited</p>
        </aside>

        <main className="flex items-center justify-center px-4 py-10 sm:px-8 lg:col-span-7">
          <div className="w-full max-w-md">
            <div className="mb-6 flex items-center gap-3 lg:hidden">
              <Image src="/legacy-assets/img/logo.webp" alt="Kano State coat of arms" width={44} height={44} className="h-11 w-11 object-contain" />
              <div>
                <p className="font-serif text-lg font-semibold text-[var(--wb-ink)]">AKY Archive Workbench</p>
                <p className="text-xs text-[var(--wb-muted)]">Authorized personnel sign in</p>
              </div>
            </div>
            <div className="rounded-3xl border border-[var(--wb-line)] bg-[var(--wb-surface)] p-6 sm:p-8">
              <h1 className="font-serif text-2xl font-semibold text-[var(--wb-ink)] sm:text-3xl">Welcome back</h1>
              <p className="mt-1.5 mb-6 text-xs text-[var(--wb-muted)] sm:text-sm">Sign in with your administrator credentials to continue.</p>
              <LoginForm successMessage={successMessage} />
            </div>
            <p className="mt-5 text-center text-xs text-[var(--wb-muted)]">
              <Link href="/" className="hover:underline">← Return to public archive</Link>
            </p>
          </div>
        </main>
      </div>
    </div>
  );
}
