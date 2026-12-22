'use client';

import Link from 'next/link';
import { LuRotateCcw, LuArrowLeft, LuTriangleAlert } from 'react-icons/lu';
import { ERROR_500 } from '@/lib/legacy-content/site';

export default function GlobalError({ reset }: { error: Error & { digest?: string }; reset: () => void }) {
  return (
    <div className="flex min-h-[80vh] items-center justify-center bg-canvas px-4 py-20">
      <div className="w-full max-w-xl rounded-3xl border border-line bg-surface p-10 text-center text-ink">
        <div className="mx-auto flex h-14 w-14 items-center justify-center rounded-2xl bg-amber-100 text-[#B45309] dark:bg-amber-950 dark:text-amber-300">
          <LuTriangleAlert className="h-7 w-7" aria-hidden="true" />
        </div>
        <p className="mt-6 font-mono text-xs font-semibold uppercase tracking-[0.2em] text-brand">Error {ERROR_500.code}</p>
        <h1 className="mt-3 font-serif text-3xl font-semibold sm:text-4xl">{ERROR_500.title}</h1>
        <p className="mt-3 text-sm leading-relaxed text-muted">{ERROR_500.text}</p>
        <div className="mt-8 flex flex-wrap items-center justify-center gap-3">
          <button type="button" onClick={reset} className="btn-primary">
            <LuRotateCcw className="h-4 w-4" /> Try again
          </button>
          <Link href="/" className="btn-secondary">
            <LuArrowLeft className="h-4 w-4" /> {ERROR_500.buttonText}
          </Link>
        </div>
      </div>
    </div>
  );
}
