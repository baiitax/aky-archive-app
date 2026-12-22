import Link from 'next/link';
import type { Metadata } from 'next';
import { LuArrowLeft } from 'react-icons/lu';
import { ERROR_500 } from '@/lib/legacy-content/site';

export const metadata: Metadata = { title: `Error ${ERROR_500.code}` };

export default function Page500() {
  return (
    <div className="shell py-20 text-center">
      <p className="font-mono text-sm font-semibold text-brand">Error {ERROR_500.code}</p>
      <h1 className="mt-4 font-serif text-4xl font-semibold text-ink sm:text-5xl">{ERROR_500.title}</h1>
      <p className="mx-auto mt-4 max-w-md text-sm text-muted">{ERROR_500.text}</p>
      <Link href="/" className="btn-primary mt-8"><LuArrowLeft className="h-4 w-4" /> {ERROR_500.buttonText}</Link>
    </div>
  );
}
