import Link from 'next/link';
import { LuChevronLeft, LuChevronRight } from 'react-icons/lu';

function buildHref(basePath: string, params: Record<string, string>, page: number): string {
  const sp = new URLSearchParams();
  for (const [k, v] of Object.entries(params)) {
    if (v !== undefined && v !== '' && k !== 'page') sp.set(k, v);
  }
  if (page > 1) sp.set('page', String(page));
  const qs = sp.toString();
  return qs ? `${basePath}?${qs}` : basePath;
}

export function NumberedPagination({
  basePath,
  params,
  currentPage,
  totalPages,
  listUnstyled = true,
  wrapClass = '',
}: {
  basePath: string;
  params: Record<string, string>;
  currentPage: number;
  totalPages: number;
  listUnstyled?: boolean;
  wrapClass?: string;
}) {
  void listUnstyled;
  if (totalPages <= 1) return null;
  const pages = Array.from({ length: totalPages }, (_, i) => i + 1).filter(
    (n) => n === 1 || n === totalPages || Math.abs(n - currentPage) <= 1
  );

  return (
    <nav aria-label="Pagination" className={`mt-10 flex flex-wrap items-center justify-center gap-1.5 ${wrapClass}`}>
      {pages.map((n, idx, arr) => (
        <span key={n} className="inline-flex items-center gap-1.5">
          {idx > 0 && arr[idx - 1] !== n - 1 ? <span className="px-1.5 font-mono text-xs text-muted">…</span> : null}
          <Link
            href={buildHref(basePath, params, n)}
            aria-current={n === currentPage ? 'page' : undefined}
            className={`inline-flex h-11 min-w-[44px] items-center justify-center rounded-lg px-3 font-mono text-sm font-semibold tabular ${
              n === currentPage
                ? 'bg-[#0B4D32] text-white'
                : 'border border-line bg-surface text-ink hover:border-brand hover:text-brand'
            }`}
          >
            {n}
          </Link>
        </span>
      ))}
    </nav>
  );
}

export function ChevronPagination({
  basePath,
  params,
  currentPage,
  totalPages,
  wrapClass = '',
}: {
  basePath: string;
  params: Record<string, string>;
  currentPage: number;
  totalPages: number;
  wrapClass?: string;
}) {
  if (totalPages <= 1) return null;
  return (
    <nav aria-label="Pagination" className={`mt-10 flex flex-wrap items-center justify-center gap-3 ${wrapClass}`}>
      {currentPage > 1 ? (
        <Link href={buildHref(basePath, params, currentPage - 1)} className="btn-secondary !min-h-[44px] text-sm">
          <LuChevronLeft className="h-4 w-4" /> Previous
        </Link>
      ) : (
        <span className="btn-secondary pointer-events-none opacity-40 !min-h-[44px] text-sm" aria-hidden="true">
          <LuChevronLeft className="h-4 w-4" /> Previous
        </span>
      )}
      <span className="font-mono text-xs text-muted tabular">
        Page {currentPage} of {totalPages}
      </span>
      {currentPage < totalPages ? (
        <Link href={buildHref(basePath, params, currentPage + 1)} className="btn-secondary !min-h-[44px] text-sm">
          Next <LuChevronRight className="h-4 w-4" />
        </Link>
      ) : (
        <span className="btn-secondary pointer-events-none opacity-40 !min-h-[44px] text-sm" aria-hidden="true">
          Next <LuChevronRight className="h-4 w-4" />
        </span>
      )}
    </nav>
  );
}
