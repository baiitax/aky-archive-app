'use client';

import { useActionState } from 'react';
import Link from 'next/link';
import {
  forgotPasswordAction,
  loginAction,
  resetPasswordAction,
  type AuthFormState,
} from '@/app/admin/auth-actions';

const initialState: AuthFormState = { ok: true };

const inputCls =
  'w-full rounded-xl border border-[var(--wb-line-strong)] bg-[var(--wb-surface)] px-3.5 py-3 text-sm text-[var(--wb-ink)] outline-none transition-colors placeholder:text-[var(--wb-muted)] focus:border-[#0B4D32] focus:ring-2 focus:ring-[#0B4D32]/15';
const labelCls = 'mb-1.5 block text-xs font-semibold text-[var(--wb-ink)]';
const btnPrimary =
  'inline-flex min-h-[46px] w-full items-center justify-center rounded-xl bg-[#0B4D32] px-4 text-sm font-semibold text-white transition-colors hover:bg-[#093d28] disabled:cursor-not-allowed disabled:opacity-60';

export function LoginForm({ successMessage }: { successMessage?: string }) {
  const [state, formAction, isPending] = useActionState(loginAction, initialState);

  return (
    <form action={formAction} noValidate className="space-y-4">
      {successMessage ? (
        <div className="rounded-xl border border-emerald-200 bg-[#E8F3EE] px-4 py-3 text-xs font-medium text-[#0B4D32] dark:border-emerald-500/30 dark:bg-emerald-500/10 dark:text-emerald-200" role="alert">
          {successMessage}
        </div>
      ) : null}
      {state.message ? (
        <div className="rounded-xl border border-red-200 bg-[#FEE2E2] px-4 py-3 text-xs font-medium text-[#991B1B] dark:border-red-500/30 dark:bg-red-500/10 dark:text-red-200" role="alert">
          {state.message}
        </div>
      ) : null}

      <div>
        <label htmlFor="emailInput" className={labelCls}>Email Address</label>
        <input type="email" name="email" className={inputCls} id="emailInput" required autoComplete="email" placeholder="you@example.gov.ng" />
      </div>
      <div>
        <label htmlFor="passwordInput" className={labelCls}>Password</label>
        <input type="password" name="password" className={inputCls} id="passwordInput" required autoComplete="current-password" placeholder="Your password" />
      </div>
      <div className="flex flex-wrap items-center justify-between gap-2 pt-1">
        <label className="flex cursor-pointer items-center gap-2 text-xs text-[var(--wb-ink-soft)]">
          <input type="checkbox" className="h-4 w-4 accent-[#0B4D32]" id="flexCheckChecked" name="remember" defaultChecked />
          <span>Remember this device</span>
        </label>
        <Link className="text-xs font-semibold text-[#0B4D32] hover:underline dark:text-emerald-300" href="/admin/forgot-password">
          Forgot password?
        </Link>
      </div>
      <div className="pt-2">
        <button type="submit" className={btnPrimary} disabled={isPending}>
          {isPending ? 'Signing in…' : 'Sign in to Workbench'}
        </button>
      </div>
    </form>
  );
}

export function ForgotPasswordForm() {
  const [state, formAction, isPending] = useActionState(forgotPasswordAction, initialState);

  return (
    <form action={formAction} className="mt-5 space-y-4">
      {state.message ? (
        <div
          className={
            state.ok
              ? 'rounded-xl border border-emerald-200 bg-[#E8F3EE] px-4 py-3 text-xs font-medium text-[#0B4D32] dark:border-emerald-500/30 dark:bg-emerald-500/10 dark:text-emerald-200'
              : 'rounded-xl border border-red-200 bg-[#FEE2E2] px-4 py-3 text-xs font-medium text-[#991B1B] dark:border-red-500/30 dark:bg-red-500/10 dark:text-red-200'
          }
          role={state.ok ? 'status' : 'alert'}
        >
          {state.message}
        </div>
      ) : null}
      <div>
        <label htmlFor="forgotEmail" className={labelCls}>Email Address</label>
        <input id="forgotEmail" className={inputCls} type="email" name="email" required placeholder="Email address" autoComplete="email" />
      </div>
      <button className={btnPrimary} type="submit" disabled={isPending}>
        {isPending ? 'Sending…' : 'Send Reset Link'}
      </button>
      <p className="text-center text-xs">
        <Link href="/admin/login" className="font-semibold text-[#0B4D32] hover:underline dark:text-emerald-300">Back to sign in</Link>
      </p>
    </form>
  );
}

export function ResetPasswordForm() {
  const [state, formAction, isPending] = useActionState(resetPasswordAction, initialState);

  return (
    <form action={formAction} className="mt-4 space-y-4">
      {state.message ? (
        <div className="rounded-xl border border-red-200 bg-[#FEE2E2] px-4 py-3 text-xs font-medium text-[#991B1B] dark:border-red-500/30 dark:bg-red-500/10 dark:text-red-200" role="alert">
          {state.message}
        </div>
      ) : null}
      <div>
        <label htmlFor="resetPw1" className={labelCls}>New Password</label>
        <input id="resetPw1" className={inputCls} type="password" name="password" required placeholder="New password" autoComplete="new-password" />
      </div>
      <div>
        <label htmlFor="resetPw2" className={labelCls}>Confirm New Password</label>
        <input id="resetPw2" className={inputCls} type="password" name="password_confirm" required placeholder="Confirm new password" autoComplete="new-password" />
      </div>
      <button className={btnPrimary} type="submit" disabled={isPending}>
        {isPending ? 'Updating…' : 'Reset Password'}
      </button>
      <p className="text-center text-xs">
        <Link href="/admin/login" className="font-semibold text-[#0B4D32] hover:underline dark:text-emerald-300">Back to sign in</Link>
      </p>
    </form>
  );
}
