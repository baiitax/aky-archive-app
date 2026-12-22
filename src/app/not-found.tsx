import Link from 'next/link';
import type { Metadata } from 'next';
import { LuArrowLeft, LuSearch } from 'react-icons/lu';
import { BRAND } from '@/lib/brand';

export const metadata: Metadata = {
  title: { absolute: 'Record Not Found' },
  // Empty robots object emits no extra tag so Next's built-in NonIndex renders the single robots=noindex tag.
  robots: {},
};

export default function GlobalNotFound() {
  return (
    <div className="flex min-h-screen flex-col bg-[#FAF9F6] text-[#0F172A]">
      <div className="border-b border-[#E2E8F0] bg-white">
        <div className="mx-auto flex max-w-5xl items-center gap-3 px-4 py-4 sm:px-6">
          <Link href="/" className="inline-flex min-h-[44px] items-center gap-3">
            {/* eslint-disable-next-line @next/next/no-img-element */}
            <img src={BRAND.crest} alt="" width={40} height={40} className="h-10 w-10 object-contain" />
            <span className="font-serif text-lg font-semibold">the AKY ARCHIVE</span>
          </Link>
        </div>
      </div>
      <main id="main-content" className="flex flex-1 items-center justify-center px-4 py-16">
        <div className="w-full max-w-2xl rounded-3xl border border-[#E2E8F0] bg-white p-8 text-center shadow-sm sm:p-14">
          <p className="font-mono text-xs font-semibold uppercase tracking-[0.22em] text-[#0B4D32]">Error 404</p>
          <h1 className="mt-3 font-serif text-4xl font-medium sm:text-5xl">Record Not Found</h1>
          <p className="mx-auto mt-4 max-w-md text-base leading-[1.7] text-[#475569]">
            This record could not be located in the official archive. Return to the homepage or search published records.
          </p>
          <div className="mt-10 flex flex-wrap items-center justify-center gap-3">
            <Link href="/" className="btn-primary min-h-[44px]">
              <LuArrowLeft className="h-4 w-4" aria-hidden="true" /> Return Home
            </Link>
            <Link href="/search" className="btn-secondary min-h-[44px]">
              <LuSearch className="h-4 w-4" aria-hidden="true" /> Search Archive
            </Link>
          </div>
        </div>
      </main>
    </div>
  );
}
