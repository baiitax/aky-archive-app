import Link from 'next/link';

export function AdminPagination({
  basePath,
  currentPage,
  totalPages,
  params = {},
}: {
  basePath: string;
  currentPage: number;
  totalPages: number;
  params?: Record<string, string>;
}) {
  if (totalPages <= 1) return null;
  const safeCurrent = Math.max(1, Math.min(currentPage, totalPages));
  const pages: number[] = [];
  for (let p = Math.max(1, safeCurrent - 2); p <= Math.min(totalPages, safeCurrent + 2); p++) {
    pages.push(p);
  }

  function hrefFor(p: number): string {
    const sp = new URLSearchParams();
    for (const [k, v] of Object.entries(params)) {
      if (v !== '' && v !== undefined && v !== null) sp.set(k, v);
    }
    if (p > 1) sp.set('page', String(p));
    const qs = sp.toString();
    return qs ? `${basePath}?${qs}` : basePath;
  }

  return (
    <nav aria-label="Page navigation" className="mt-4">
      <ul className="pagination justify-content-center">
        <li className={`page-item${safeCurrent <= 1 ? ' disabled' : ''}`}>
          {safeCurrent <= 1 ? (
            <span className="page-link">Previous</span>
          ) : (
            <Link className="page-link" href={hrefFor(safeCurrent - 1)}>
              Previous
            </Link>
          )}
        </li>
        {pages.map((p) => (
          <li key={p} className={`page-item${p === safeCurrent ? ' active' : ''}`}>
            <Link className="page-link" href={hrefFor(p)}>
              {p}
            </Link>
          </li>
        ))}
        <li className={`page-item${safeCurrent >= totalPages ? ' disabled' : ''}`}>
          {safeCurrent >= totalPages ? (
            <span className="page-link">Next</span>
          ) : (
            <Link className="page-link" href={hrefFor(safeCurrent + 1)}>
              Next
            </Link>
          )}
        </li>
      </ul>
    </nav>
  );
}
