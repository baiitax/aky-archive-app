import Link from 'next/link';
import type { Metadata } from 'next';
import { LuArrowLeft, LuSearch } from 'react-icons/lu';
import { BRAND } from '@/lib/brand';

export const metadata: Metadata = {
  title: { absolute: 'Record Not Found' },
  // Empty robots object emits no extra tag so Next's built-in NonIndex renders the single robots=noindex tag.
  robots: {},
};

export default function PublicNotFound() {
  return (
    <section className="shell py-16 sm:py-24" aria-labelledby="not-found-title">
      <div className="mx-auto max-w-2xl rounded-3xl border border-line bg-surface p-8 text-center sm:p-14">
        <div className="mx-auto flex h-20 w-20 items-center justify-center rounded-2xl bg-brand-tint">
          {/* eslint-disable-next-line @next/next/no-img-element */}
          <img src={BRAND.crest} alt="" width={56} height={56} className="h-14 w-14 object-contain" />
        </div>
        <p className="mt-6 font-mono text-xs font-semibold uppercase tracking-[0.22em] text-brand">Archive Status · 404</p>
        <h1 id="not-found-title" className="mt-3 font-serif text-4xl font-medium text-ink sm:text-5xl">Record Not Found</h1>
        <p className="mx-auto mt-4 max-w-md text-base leading-[1.7] text-muted">
          The record or page you requested is not available in the published AKY Archive, or its link may have changed.
        </p>
        <div className="mt-10 flex flex-wrap items-center justify-center gap-3">
          <Link href="/" className="btn-primary min-h-[44px]">
            <LuArrowLeft className="h-4 w-4" aria-hidden="true" /> Return Home
          </Link>
          <Link href="/search" className="btn-secondary min-h-[44px]">
            <LuSearch className="h-4 w-4 text-brand" aria-hidden="true" /> Search the Archive
          </Link>
        </div>
      </div>
    </section>
  );
}
