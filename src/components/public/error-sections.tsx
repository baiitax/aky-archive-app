import Link from 'next/link';
import { ERROR_404, ERROR_500 } from '@/lib/legacy-content/site';

export function Error404Section() {
  return (
    <section className="error-404 section">
      <div className="container text-center" data-aos="fade-up">
        <div className="error-code">{ERROR_404.code}</div>
        <div className="error-title pt-3 pb-2">{ERROR_404.title}</div>
        <div className="error-text pb-4">{ERROR_404.text}</div>
        <Link href="/" className="btn btn-outline-success">{ERROR_404.buttonText}</Link>
      </div>
    </section>
  );
}

export function Error500Section() {
  return (
    <section className="error-404 section">
      <div className="container text-center" data-aos="fade-up">
        <div className="error-code">{ERROR_500.code}</div>
        <div className="error-title pt-3 pb-2">{ERROR_500.title}</div>
        <div className="error-text pb-4">{ERROR_500.text}</div>
        <div className="error-action">
          <Link href="/" className="btn btn-primary">{ERROR_500.buttonText}</Link>
        </div>
      </div>
    </section>
  );
}
