'use client';

import { useEffect } from 'react';

/**
 * Non-blocking visit tracker -> POSTs to `/api/analytics/track` (bot User-Agent filtered + IP hashed server-side;
 * inserts only `page_slug` and `referrer` — zero raw IP stored in `page_visits`).
 */
export function TrackPageVisit({ slug }: { slug: string }) {
  useEffect(() => {
    if (!slug) return;
    const payload = JSON.stringify({
      page_slug: slug,
      referrer: typeof document !== 'undefined' ? document.referrer || '' : '',
      path: window.location.pathname,
    });
    try {
      void fetch('/api/analytics/track', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: payload,
        keepalive: true,
      }).catch(() => undefined);
    } catch {
      // Non-blocking analytics must never affect page UX
    }
  }, [slug]);

  return null;
}
