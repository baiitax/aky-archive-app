import Link from 'next/link';
import { LuArrowLeft, LuSearch, LuFileQuestion } from 'react-icons/lu';
import { ERROR_404 } from '@/lib/legacy-content/site';
import { BRAND } from '@/lib/brand';

export default function GlobalNotFound() {
  return (
    <div className="flex min-h-[80vh] items-center justify-center bg-canvas px-4 py-20">
      <div className="w-full max-w-2xl rounded-3xl border border-line bg-surface p-8 text-center sm:p-14">
        <div className="mx-auto flex h-20 w-20 items-center justify-center rounded-2xl bg-brand-tint">
          <img src={BRAND.crest} alt="Kano State coat of arms" width={56} height={56} className="h-14 w-14 object-contain" />
        </div>
        <p className="mt-8 font-mono text-xs font-semibold uppercase tracking-[0.22em] text-brand">Error {ERROR_404.code}</p>
        <h1 className="mt-3 font-serif text-4xl font-medium text-ink sm:text-5xl">{ERROR_404.title}</h1>
        <p className="mx-auto mt-4 max-w-md text-sm leading-relaxed text-muted sm:text-base">{ERROR_404.text}</p>

        <div className="mt-10 flex flex-wrap items-center justify-center gap-3">
          <Link href="/" className="btn-primary">
            <LuArrowLeft className="h-4 w-4" /> {ERROR_404.buttonText}
          </Link>
          <Link href="/search" className="btn-secondary">
            <LuSearch className="h-4 w-4 text-brand" /> Search the Archive
          </Link>
          <Link href="/projects" className="btn-secondary">
            <LuFileQuestion className="h-4 w-4 text-brand" /> Projects
          </Link>
        </div>
      </div>
    </div>
  );
}
