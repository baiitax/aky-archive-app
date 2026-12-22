'use client';

import { useEffect, useState } from 'react';
import { LuArrowUp } from 'react-icons/lu';

export function BackToTop() {
  const [visible, setVisible] = useState(false);

  useEffect(() => {
    const onScroll = () => setVisible(window.scrollY > 320);
    onScroll();
    window.addEventListener('scroll', onScroll, { passive: true });
    return () => window.removeEventListener('scroll', onScroll);
  }, []);

  if (!visible) return null;

  const handleClick = () => {
    const prefersReduced =
      typeof window !== 'undefined' &&
      typeof window.matchMedia === 'function' &&
      window.matchMedia('(prefers-reduced-motion: reduce)').matches;
    window.scrollTo({ top: 0, behavior: prefersReduced ? 'auto' : 'smooth' });
  };

  return (
    <button
      id="back-to-top"
      type="button"
      data-back-to-top
      onClick={handleClick}
      aria-label="Back to top"
      title="Back to top"
      className="no-print fixed right-4 bottom-5 z-40 inline-flex min-h-[44px] min-w-[44px] items-center gap-2 rounded-full border border-[#C49B47]/60 bg-[#0B4D32] px-4 text-xs font-semibold text-white shadow-lg transition-transform hover:-translate-y-0.5 motion-reduce:transition-none motion-reduce:hover:transform-none sm:right-6 sm:bottom-6"
    >
      <LuArrowUp className="h-4 w-4" aria-hidden="true" />
      <span>Back to top</span>
    </button>
  );
}

export default BackToTop;
