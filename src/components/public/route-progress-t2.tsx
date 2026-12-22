'use client';

import { useCallback, useEffect, useRef, useState } from 'react';
import { usePathname } from 'next/navigation';

/**
 * T2 route transition feedback for public routes:
 * - 2.5px brass (#C49B47) -> emerald (#0B4D32) bar at `z-50` on internal Link clicks and back/forward (`popstate`).
 * - `Loading Archive Record…` veil ONLY appears when navigation takes >200ms.
 * - `pointer-events-none` throughout; never blocks clicks; cleans up when URL commits or on safety timeout.
 */
export function RouteProgressT2() {
  const pathname = usePathname();
  const [active, setActive] = useState(false);
  const [showVeil, setShowVeil] = useState(false);
  const [progress, setProgress] = useState(0);

  const startRef = useRef(0);
  const rafRef = useRef(0);
  const veilTimerRef = useRef<number | null>(null);
  const doneTimerRef = useRef<number | null>(null);
  const safetyTimerRef = useRef<number | null>(null);
  const pollRef = useRef<number | null>(null);
  const expectedUrlRef = useRef<string | null>(null);
  const baselineUrlRef = useRef<string>('');
  const settledHrefRef = useRef<string>('');

  const currentHref = () => window.location.pathname + window.location.search;

  const clearTimers = useCallback(() => {
    if (rafRef.current) cancelAnimationFrame(rafRef.current);
    if (veilTimerRef.current !== null) window.clearTimeout(veilTimerRef.current);
    if (doneTimerRef.current !== null) window.clearTimeout(doneTimerRef.current);
    if (safetyTimerRef.current !== null) window.clearTimeout(safetyTimerRef.current);
    if (pollRef.current !== null) window.clearInterval(pollRef.current);
    rafRef.current = 0;
    veilTimerRef.current = null;
    doneTimerRef.current = null;
    safetyTimerRef.current = null;
    pollRef.current = null;
  }, []);

  const finish = useCallback(() => {
    if (veilTimerRef.current !== null) {
      window.clearTimeout(veilTimerRef.current);
      veilTimerRef.current = null;
    }
    if (pollRef.current !== null) {
      window.clearInterval(pollRef.current);
      pollRef.current = null;
    }
    setShowVeil(false);
    setProgress(100);
    if (rafRef.current) {
      cancelAnimationFrame(rafRef.current);
      rafRef.current = 0;
    }
    doneTimerRef.current = window.setTimeout(() => {
      setActive(false);
      setProgress(0);
    }, 240);
  }, []);

  const start = useCallback(
    (targetUrl?: string | null, opts?: { isPopState?: boolean }) => {
      const beforeHref = settledHrefRef.current || currentHref();
      clearTimers();
      expectedUrlRef.current = targetUrl ?? (opts?.isPopState ? null : currentHref());
      baselineUrlRef.current = beforeHref;
      startRef.current = performance.now();
      setActive(true);
      setShowVeil(false);
      setProgress(8);

      const tick = (now: number) => {
        const elapsed = now - startRef.current;
        const next = Math.min(88, 8 + 80 * (1 - Math.exp(-elapsed / 900)));
        setProgress(next);
        rafRef.current = requestAnimationFrame(tick);
      };
      rafRef.current = requestAnimationFrame(tick);

      veilTimerRef.current = window.setTimeout(() => {
        setShowVeil(true);
      }, 200);

      pollRef.current = window.setInterval(() => {
        const current = currentHref();
        const hitExpected = expectedUrlRef.current ? current === expectedUrlRef.current : false;
        const changedFromBaseline = current !== baselineUrlRef.current;
        if (hitExpected || changedFromBaseline) {
          settledHrefRef.current = current;
          finish();
        }
      }, 50);

      // Back/forward to an instant history entry still resolves promptly (never waits 8s).
      const maxDuration = opts?.isPopState ? 2000 : 8000;
      safetyTimerRef.current = window.setTimeout(() => {
        settledHrefRef.current = currentHref();
        finish();
      }, maxDuration);
    },
    [clearTimers, finish],
  );

  useEffect(() => {
    settledHrefRef.current = currentHref();

    function onDocumentClick(e: MouseEvent) {
      if (e.defaultPrevented || e.button !== 0 || e.metaKey || e.ctrlKey || e.shiftKey || e.altKey) return;
      const target = e.target as Element | null;
      const anchor = target?.closest('a');
      if (!anchor) return;
      const href = anchor.getAttribute('href');
      if (!href || href.startsWith('#') || href.startsWith('mailto:') || href.startsWith('tel:') || href.startsWith('javascript:')) return;
      if (anchor.target === '_blank' || anchor.hasAttribute('download')) return;
      let url: URL;
      try {
        url = new URL(anchor.href, window.location.origin);
      } catch {
        return;
      }
      if (url.origin !== window.location.origin) return;
      if (url.pathname.startsWith('/api/') || /\.(pdf|ics|xml|txt|webmanifest)$/i.test(url.pathname)) return;
      const nextPath = url.pathname + url.search;
      if (nextPath === currentHref() || (url.pathname === window.location.pathname && href.startsWith('#'))) return;
      start(nextPath);
    }

    function onPopState() {
      // Browser URL has already moved to the history entry; measure from our last settled URL.
      start(null, { isPopState: true });
    }

    function onShallowSync() {
      settledHrefRef.current = currentHref();
    }

    document.addEventListener('click', onDocumentClick, true);
    window.addEventListener('popstate', onPopState);
    window.addEventListener('aky:projects-url-sync', onShallowSync);
    window.addEventListener('aky:routine-date-sync', onShallowSync);
    return () => {
      document.removeEventListener('click', onDocumentClick, true);
      window.removeEventListener('popstate', onPopState);
      window.removeEventListener('aky:projects-url-sync', onShallowSync);
      window.removeEventListener('aky:routine-date-sync', onShallowSync);
      clearTimers();
    };
  }, [start, clearTimers]);

  useEffect(() => {
    settledHrefRef.current = currentHref();
  }, [pathname]);

  useEffect(() => () => clearTimers(), [clearTimers]);

  return (
    <>
      <div
        data-t2-bar
        data-preloader="t2"
        aria-hidden="true"
        className="pointer-events-none fixed inset-x-0 top-0 z-50 no-print"
        style={{ height: '2.5px', opacity: active ? 1 : 0, transition: 'opacity 200ms ease' }}
      >
        <div
          className="h-full w-full origin-left will-change-transform"
          style={{
            height: '2.5px',
            transform: `scaleX(${Math.max(0, Math.min(1, progress / 100))})`,
            backgroundImage: 'linear-gradient(90deg, #C49B47 0%, #A88134 35%, #0B4D32 100%)',
          }}
        />
      </div>

      {showVeil ? (
        <div
          data-t2-veil
          className="aky-t2-veil pointer-events-none fixed inset-0 z-40 flex items-center justify-center bg-canvas/45 px-4 backdrop-blur-[2px] no-print"
        >
          <div
            role="status"
            aria-live="polite"
            className="flex min-h-[56px] items-center gap-3 rounded-xl border border-line-strong bg-surface px-5 py-3 text-sm font-medium text-ink shadow-lg"
          >
            <span
              className="inline-block h-4 w-4 shrink-0 animate-spin rounded-full border-2 border-brand/25 border-t-brand motion-reduce:animate-none"
              aria-hidden="true"
            />
            <span>Loading Archive Record…</span>
          </div>
        </div>
      ) : null}
    </>
  );
}

export default RouteProgressT2;
