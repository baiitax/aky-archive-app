import type { Metadata } from 'next';
import Image from 'next/image';
import Link from 'next/link';
import { redirect } from 'next/navigation';
import { ResetPasswordForm } from '@/components/admin/auth-forms';
import { firstParam } from '@/lib/admin/server-helpers';

export const dynamic = 'force-dynamic';

export const metadata: Metadata = { title: 'Set New Password' };

export default async function ResetPasswordPage({
  searchParams,
}: {
  searchParams: Promise<Record<string, string | string[] | undefined>>;
}) {
  const sp = await searchParams;
  const code = firstParam(sp.code);

  if (code) {
    redirect(`/auth/callback?code=${encodeURIComponent(code)}&next=${encodeURIComponent('/admin/reset-password')}`);
  }

  const linkError = Boolean(firstParam(sp.error)) || Boolean(firstParam(sp.error_code));

  return (
    <div className="admin-workbench flex min-h-[100dvh] items-center justify-center px-4 py-12">
      <div className="w-full max-w-md">
        <div className="rounded-3xl border border-[var(--wb-line)] bg-[var(--wb-surface)] p-6 sm:p-8">
          <div className="mb-5 flex items-center gap-3">
            <Image src="/legacy-assets/img/logo.webp" alt="Kano State coat of arms" width={44} height={44} className="h-11 w-11 object-contain" />
            <h1 className="font-serif text-xl font-semibold text-[var(--wb-ink)]">Set New Password</h1>
          </div>
          {linkError ? (
            <div className="space-y-4">
              <div className="rounded-xl border border-red-200 bg-[#FEE2E2] px-4 py-3 text-xs font-medium text-[#991B1B]" role="alert">
                Invalid or expired password reset token.
              </div>
              <Link href="/admin/forgot-password" className="block text-center text-xs font-semibold text-[#0B4D32] hover:underline dark:text-emerald-300">
                Request a new reset link
              </Link>
            </div>
          ) : (
            <ResetPasswordForm />
          )}
        </div>
      </div>
    </div>
  );
}
