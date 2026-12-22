'use client';

import { useRef, useState, type CSSProperties, type ReactNode, type MouseEvent } from 'react';
import { motion, useScroll, useSpring } from 'framer-motion';
import Lightbox from 'yet-another-react-lightbox';
import 'yet-another-react-lightbox/styles.css';
import { LuPrinter, LuCopy, LuShare2, LuMinus, LuPlus, LuClock, LuFileDigit } from 'react-icons/lu';
import { toast } from 'sonner';
import { formatLongDate } from '@/lib/text';

export function buildCitation({ title, dateIso }: { title: string; dateIso?: string | null }): string {
  const url = typeof window !== 'undefined' ? window.location.href : '';
  const published = dateIso ? formatLongDate(dateIso) : 'n.d.';
  const accessed = new Date().toLocaleDateString('en-GB', { day: 'numeric', month: 'long', year: 'numeric' });
  return `the AKY ARCHIVE — Kano State Government. (${published}). ${title}. Retrieved ${accessed}, from ${url}`;
}

export function ReadingRoomFrame({
  title,
  dateIso,
  reference,
  category,
  plainText,
  children,
  aside,
}: {
  title: string;
  dateIso?: string | null;
  reference?: string | null;
  category?: string | null;
  plainText: string;
  children: ReactNode; // Rendered by <SafeRichHtml> on the server — never re-injected via innerHTML!
  aside?: ReactNode;
}) {
  const articleRef = useRef<HTMLDivElement | null>(null);
  const [fontStep, setFontStep] = useState(1); // 0 = small (0.94), 1 = default (1), 2 = large (1.12)
  const [lightboxSlides, setLightboxSlides] = useState<{ src: string }[] | null>(null);
  const [lightboxIndex, setLightboxIndex] = useState(0);

  const { scrollYProgress } = useScroll({
    target: articleRef,
    offset: ['start 90px', 'end end'],
  });
  const smoothProgress = useSpring(scrollYProgress, { stiffness: 140, damping: 26, mass: 0.25 });
  const progressScale = fontStep === 0 ? 0.92 : fontStep === 1 ? 1 : 1.14;

  const words = plainText.trim() ? plainText.trim().split(/\s+/).length : 0;
  const readMinutes = Math.max(1, Math.round(words / 200));

  const onBodyClick = (e: MouseEvent<HTMLDivElement>) => {
    const target = e.target as HTMLElement | null;
    const img = target?.closest('img');
    if (!img || !articleRef.current || !img.src) return;
    const allImgs = [...articleRef.current.querySelectorAll('.editorial-body img')].map((el) => ({ src: (el as HTMLImageElement).currentSrc || (el as HTMLImageElement).src })).filter((s) => s.src);
    const idx = Math.max(0, allImgs.findIndex((s) => s.src === img.src));
    if (allImgs.length > 0) {
      setLightboxSlides(allImgs);
      setLightboxIndex(idx);
    }
  };

  const copyCitation = async () => {
    try {
      await navigator.clipboard.writeText(buildCitation({ title, dateIso }));
      toast.success('Citation copied to clipboard');
    } catch {
      toast.error('Unable to access clipboard');
    }
  };

  const share = async () => {
    if (typeof navigator !== 'undefined' && navigator.share) {
      try {
        await navigator.share({ title, url: window.location.href });
        return;
      } catch {
        return;
      }
    }
    try {
      await navigator.clipboard.writeText(window.location.href);
      toast.success('Link copied');
    } catch {
      toast.error('Unable to copy link');
    }
  };

  return (
    <div className="relative">
      {/* Top reading progress hairline */}
      <div data-reading-progress className="sticky top-0 z-30 h-[3px] w-full bg-transparent no-print" aria-hidden="true">
        <motion.div
          className="h-full origin-left bg-[#0B4D32]"
          style={{ scaleX: smoothProgress }}
        />
      </div>

      <div className={`mx-auto grid w-full max-w-[1440px] grid-cols-1 gap-10 px-4 pb-20 pt-8 sm:px-6 lg:grid-cols-12 lg:px-10 ${aside ? '' : ''}`}>
        {/* Main Reading Room */}
        <article ref={articleRef} className={`min-w-0 ${aside ? 'lg:col-span-8 xl:col-span-8' : 'lg:col-span-12 xl:col-span-12'}`}>
          <div className={aside ? 'mx-auto max-w-[67ch]' : 'mx-auto max-w-[67ch]'}>
            {/* Official Copy metadata header */}
            <div className="mb-8 rounded-2xl border border-line bg-surface p-4 sm:p-5 no-print">
              <div className="flex flex-wrap items-center justify-between gap-3">
                <div className="flex flex-wrap items-center gap-x-4 gap-y-1 font-mono text-xs text-muted tabular">
                  {reference ? (
                    <span className="inline-flex items-center gap-1.5">
                      <LuFileDigit className="h-3.5 w-3.5 text-brand" /> {reference}
                    </span>
                  ) : null}
                  <span className="inline-flex items-center gap-1.5">
                    <LuClock className="h-3.5 w-3.5 text-brand" /> {readMinutes} min read
                  </span>
                </div>

                <div className="flex flex-wrap items-center gap-1.5">
                  <div className="mr-1 flex items-center rounded-lg border border-line bg-surface-muted" role="group" aria-label="Text size">
                    <button
                      type="button"
                      onClick={() => setFontStep((s) => Math.max(0, s - 1))}
                      disabled={fontStep === 0}
                      className="inline-flex h-11 items-center gap-0.5 rounded-l-lg px-2.5 font-serif text-sm font-semibold text-ink hover:bg-surface disabled:opacity-40"
                      aria-label="Decrease text size"
                      title="A-"
                    >
                      A<LuMinus className="h-3 w-3" />
                    </button>
                    <button
                      type="button"
                      onClick={() => setFontStep(1)}
                      className="h-11 min-w-[44px] border-x border-line px-2 font-mono text-[11px] text-muted hover:bg-surface"
                      aria-label="Reset text size"
                    >
                      {Math.round(progressScale * 100)}%
                    </button>
                    <button
                      type="button"
                      onClick={() => setFontStep((s) => Math.min(2, s + 1))}
                      disabled={fontStep === 2}
                      className="inline-flex h-11 items-center gap-0.5 rounded-r-lg px-2.5 font-serif text-base font-semibold text-ink hover:bg-surface disabled:opacity-40"
                      aria-label="Increase text size"
                      title="A+"
                    >
                      A<LuPlus className="h-3 w-3" />
                    </button>
                  </div>
                  <button type="button" onClick={copyCitation} className="btn-secondary !min-h-[44px] !px-3 !py-1.5 text-xs">
                    <LuCopy className="h-3.5 w-3.5" /> Copy Citation
                  </button>
                  <button type="button" onClick={() => window.print()} className="btn-primary !min-h-[44px] !px-3 !py-1.5 text-xs">
                    <LuPrinter className="h-3.5 w-3.5" /> Print Official Copy
                  </button>
                  <button type="button" onClick={share} className="btn-ghost !min-h-[44px] !min-w-[44px] !p-0" aria-label="Share this record" title="Share">
                    <LuShare2 className="h-4 w-4" />
                  </button>
                </div>
              </div>
            </div>

            {/* Print-only institutional masthead */}
            <div className="print-brief mb-6 border-b border-black pb-4">
              <p className="font-mono text-[10px] uppercase tracking-widest text-black">Kano State Government · the AKY ARCHIVE</p>
              <p className="mt-1 font-serif text-2xl font-semibold text-black">{title}</p>
              <p className="mt-1 font-mono text-xs text-black">{dateIso ? formatLongDate(dateIso) : ''} · Official Archive Copy</p>
            </div>

            {category ? (
              <p className="mb-4 font-mono text-xs font-semibold uppercase tracking-[0.16em] text-brand">{category}</p>
            ) : null}

            {/* Reading column constrained to 68ch measure */}
            <div
              className="measure"
              style={{ '--prose-scale': progressScale } as CSSProperties}
              onClick={onBodyClick}
            >
              {children}
            </div>
          </div>
        </article>

        {aside ? <aside className="no-print lg:col-span-4 lg:col-start-9 xl:col-start-10">{aside}</aside> : null}
      </div>

      <Lightbox
        open={Boolean(lightboxSlides && lightboxSlides.length > 0)}
        index={lightboxIndex}
        close={() => setLightboxSlides(null)}
        slides={lightboxSlides ?? []}
        on={{ view: ({ index }) => setLightboxIndex(index) }}
        carousel={{ finite: false }}
      />
    </div>
  );
}
