import type { Metadata } from 'next';
import Image from 'next/image';
import Link from 'next/link';
import { redirect } from 'next/navigation';
import { getSessionClaims } from '@/lib/auth/guards';
import { ForgotPasswordForm } from '@/components/admin/auth-forms';

export const dynamic = 'force-dynamic';

export const metadata: Metadata = { title: 'Reset Password' };

export default async function ForgotPasswordPage() {
  const claims = await getSessionClaims();
  if (claims) redirect('/admin');

  return (
    <div className="admin-workbench flex min-h-[100dvh] items-center justify-center px-4 py-12">
      <div className="w-full max-w-md">
        <div className="rounded-3xl border border-[var(--wb-line)] bg-[var(--wb-surface)] p-6 sm:p-8">
          <div className="mb-5 flex items-center gap-3">
            <Image src="/legacy-assets/img/logo.webp" alt="Kano State coat of arms" width={44} height={44} className="h-11 w-11 object-contain" />
            <div>
              <p className="font-serif text-lg font-semibold text-[var(--wb-ink)]">Reset Password</p>
              <p className="text-xs text-[var(--wb-muted)]">AKY Archive Workbench</p>
            </div>
          </div>
          <p className="text-xs leading-relaxed text-[var(--wb-muted)] sm:text-sm">
            Enter your administrator email address and we will send you a secure link to reset your password.
          </p>
          <ForgotPasswordForm />
        </div>
        <p className="mt-5 text-center text-xs text-[var(--wb-muted)]">
          <Link href="/" className="hover:underline">← Return to public archive</Link>
        </p>
      </div>
    </div>
  );
}
