'use client';

import Link from 'next/link';
import { ERROR_500 } from '@/lib/legacy-content/site';

export default function PublicError({ reset }: { error: Error & { digest?: string }; reset: () => void }) {
  return (
    <main className="main">
      <section className="error-404 section">
        <div className="container text-center">
          <div className="error-code">{ERROR_500.code}</div>
          <div className="error-title pt-3 pb-2">{ERROR_500.title}</div>
          <div className="error-text pb-4">{ERROR_500.text}</div>
          <div className="error-action">
            <Link href="/" className="btn btn-primary" onClick={() => reset()}>{ERROR_500.buttonText}</Link>
          </div>
        </div>
      </section>
    </main>
  );
}
