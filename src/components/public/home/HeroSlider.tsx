'use client';

import { useCallback, useEffect, useRef, useState } from 'react';
import Link from 'next/link';
import Image from 'next/image';
import { AnimatePresence, motion, useReducedMotion } from 'framer-motion';
import { LuChevronLeft, LuChevronRight, LuPause, LuPlay, LuSearch } from 'react-icons/lu';

interface HeroSlide {
  id: string;
  src: string;
  tab: string;
  alt: string;
}

const SLIDES: HeroSlide[] = [
  {
    id: 'archive',
    src: '/images/hero/slide-1-aky-archive.jpg',
    tab: '01 · The Archive',
    alt: "AKY Archive — Documenting Governance, Projects & Public Records. Official artwork featuring Governor Abba Kabir Yusuf on the right in a white babban riga and red cap raising both hands in greeting before arched courtyard architecture, with 'KANO STATE DIGITAL ARCHIVE', 'AKY Archive' and 'Documenting Governance, Projects & Public Records' on a deep emerald background on the left.",
  },
  {
    id: 'sacred-trust',
    src: '/images/hero/slide-2-sacred-trust.jpg',
    tab: '02 · Sacred Trust',
    alt: "Service Is Our Sacred Trust. Official artwork of Governor Abba Kabir Yusuf on the left in white traditional attire and maroon cap before historic Kano courtyard arches, with 'TO THE PEOPLE OF KANO', 'Service Is Our Sacred Trust' and 'Building with integrity today, preserving our shared legacy for generations to come.' on a deep emerald background on the right.",
  },
  {
    id: 'legacy',
    src: '/images/hero/slide-3-legacy.jpg',
    tab: '03 · Measured by Legacy',
    alt: "Leadership Measured by Legacy. Official seated portrait of Governor Abba Kabir Yusuf on the left in a red cap with hands clasped against wood-paneled walls, with 'GOVERNANCE FOR POSTERITY', 'Leadership Measured by Legacy' and 'Every decision documented, every promise preserved' on a deep emerald background on the right.",
  },
];

const AUTOPLAY_MS = 6500;
const SWIPE_THRESHOLD_PX = 50;
const SLIDE_COUNT = SLIDES.length;

export interface HeroSliderProps {
  onFirstSlideReady?: () => void;
  className?: string;
}

export default function HeroSlider({ onFirstSlideReady, className = '' }: HeroSliderProps) {
  const prefersReducedMotion = useReducedMotion();
  const reducedMotion = Boolean(prefersReducedMotion);

  const [index, setIndex] = useState(0);
  const [manualPaused, setManualPaused] = useState(false);
  const [hoverPaused, setHoverPaused] = useState(false);
  const [focusPaused, setFocusPaused] = useState(false);
  const [tabHidden, setTabHidden] = useState(
    () => typeof document !== 'undefined' && document.visibilityState !== 'visible',
  );

  const readyRef = useRef(false);
  const readyCallbackRef = useRef(onFirstSlideReady);
  const elapsedRef = useRef(0);
  const progressBarRef = useRef<HTMLSpanElement | null>(null);
  const touchStartXRef = useRef<number | null>(null);

  useEffect(() => {
    readyCallbackRef.current = onFirstSlideReady;
  }, [onFirstSlideReady]);

  const markFirstSlideReady = useCallback(() => {
    if (readyRef.current) return;
    readyRef.current = true;
    readyCallbackRef.current?.();
    if (typeof window !== 'undefined') {
      window.dispatchEvent(new CustomEvent('aky:hero-ready', { detail: { slide: 1 } }));
    }
  }, []);

  // Preload slide 1 immediately via an Image object as a safety net alongside <Image onLoad>.
  useEffect(() => {
    if (typeof window === 'undefined') return;
    let deferredTimer: number | undefined;
    const preloadRemainingSlides = () => {
      for (const slide of SLIDES.slice(1)) {
        const bgImg = new window.Image();
        bgImg.src = slide.src;
      }
    };
    const onFirstReady = () => {
      markFirstSlideReady();
      window.clearTimeout(deferredTimer);
      deferredTimer = window.setTimeout(preloadRemainingSlides, 800);
    };

    const preloader = new window.Image();
    preloader.onload = onFirstReady;
    preloader.src = SLIDES[0].src;
    if (preloader.complete) onFirstReady();
    const fallbackTimer = window.setTimeout(markFirstSlideReady, 5000);
    return () => {
      window.clearTimeout(fallbackTimer);
      window.clearTimeout(deferredTimer);
      preloader.onload = null;
    };
  }, [markFirstSlideReady]);

  useEffect(() => {
    function onVisibilityChange() {
      setTabHidden(document.visibilityState !== 'visible');
    }
    document.addEventListener('visibilitychange', onVisibilityChange);
    return () => document.removeEventListener('visibilitychange', onVisibilityChange);
  }, []);

  const isPlaying =
    !manualPaused && !hoverPaused && !focusPaused && !tabHidden && !reducedMotion;

  const goTo = useCallback((target: number) => {
    elapsedRef.current = 0;
    if (progressBarRef.current) {
      progressBarRef.current.style.transform = 'scaleX(0)';
    }
    setIndex(((target % SLIDE_COUNT) + SLIDE_COUNT) % SLIDE_COUNT);
  }, []);

  const goNext = useCallback(() => {
    elapsedRef.current = 0;
    setIndex((i) => (i + 1) % SLIDE_COUNT);
  }, []);

  const goPrev = useCallback(() => {
    elapsedRef.current = 0;
    setIndex((i) => (i - 1 + SLIDE_COUNT) % SLIDE_COUNT);
  }, []);

  // Synchronized 6.5s autoplay + brass progress fill driven by requestAnimationFrame.
  useEffect(() => {
    if (!isPlaying) return;
    let rafId = 0;
    let lastTick = performance.now();

    const step = (now: number) => {
      const delta = now - lastTick;
      lastTick = now;
      elapsedRef.current += delta;

      if (elapsedRef.current >= AUTOPLAY_MS) {
        elapsedRef.current = 0;
        setIndex((i) => (i + 1) % SLIDE_COUNT);
        return;
      }

      const ratio = Math.min(1, elapsedRef.current / AUTOPLAY_MS);
      if (progressBarRef.current) {
        progressBarRef.current.style.transform = `scaleX(${ratio})`;
      }
      rafId = requestAnimationFrame(step);
    };

    rafId = requestAnimationFrame(step);
    return () => cancelAnimationFrame(rafId);
  }, [isPlaying, index]);

  function handleKeyDown(e: React.KeyboardEvent<HTMLElement>) {
    if (e.key === 'ArrowRight') {
      e.preventDefault();
      goNext();
    } else if (e.key === 'ArrowLeft') {
      e.preventDefault();
      goPrev();
    }
  }

  function handleBlur(e: React.FocusEvent<HTMLElement>) {
    if (!e.currentTarget.contains(e.relatedTarget as Node | null)) {
      setFocusPaused(false);
    }
  }

  function handleTouchStart(e: React.TouchEvent<HTMLDivElement>) {
    touchStartXRef.current = e.touches[0]?.clientX ?? null;
  }

  function handleTouchEnd(e: React.TouchEvent<HTMLDivElement>) {
    const startX = touchStartXRef.current;
    touchStartXRef.current = null;
    if (startX === null) return;
    const endX = e.changedTouches[0]?.clientX ?? startX;
    const delta = endX - startX;
    if (Math.abs(delta) >= SWIPE_THRESHOLD_PX) {
      if (delta < 0) goNext();
      else goPrev();
    }
  }

  function openSearch() {
    window.dispatchEvent(new CustomEvent('aky:open-command'));
  }

  return (
    <section
      aria-label="AKY Archive official showcase"
      onKeyDown={handleKeyDown}
      onMouseEnter={() => setHoverPaused(true)}
      onMouseLeave={() => setHoverPaused(false)}
      onFocus={() => setFocusPaused(true)}
      onBlur={handleBlur}
      className={`relative w-full bg-[#062417] text-white ${className}`}
    >
      <h1 className="sr-only">AKY Archive — Documenting Governance, Projects &amp; Public Records</h1>

      {/* 16:9 uncropped stage — zero HTML text overlaid on the artwork */}
      <div
        onTouchStart={handleTouchStart}
        onTouchEnd={handleTouchEnd}
        className="relative aspect-video w-full touch-pan-y select-none overflow-hidden bg-[#062417]"
      >
        <AnimatePresence mode="sync" initial={false}>
          <motion.div
            key={SLIDES[index].src}
            initial={{ opacity: 0 }}
            animate={{ opacity: 1 }}
            exit={{ opacity: 0 }}
            transition={{ duration: reducedMotion ? 0 : 0.75, ease: 'easeInOut' }}
            className="absolute inset-0"
          >
            <Image
              src={SLIDES[index].src}
              alt={SLIDES[index].alt}
              fill
              unoptimized
              priority={index === 0}
              fetchPriority={index === 0 ? 'high' : 'auto'}
              sizes="100vw"
              onLoad={() => {
                if (index === 0) markFirstSlideReady();
              }}
              className="pointer-events-none object-contain"
              draggable={false}
            />
          </motion.div>
        </AnimatePresence>
      </div>

      {/* 1px brass bottom rule separating artwork stage from docked action bar */}
      <div className="h-px w-full bg-[#C49B47]" aria-hidden="true" />

      {/* Docked action bar — sits strictly BELOW the image stage, never over the artwork */}
      <div className="bg-[#062417] text-white">
        <div className="shell flex flex-col gap-4 py-4 sm:gap-5 sm:py-5">
          {/* Slide selector tabs with live brass progress bar */}
          <div className="grid grid-cols-1 gap-2 min-[480px]:grid-cols-3 min-[480px]:gap-3" role="group" aria-label="Choose hero slide">
            {SLIDES.map((slide, i) => {
              const active = i === index;
              return (
                <button
                  key={slide.id}
                  type="button"
                  onClick={() => goTo(i)}
                  aria-current={active ? 'true' : undefined}
                  className={`group relative flex min-h-[44px] w-full flex-col justify-center overflow-hidden rounded-sm border px-3.5 py-2.5 text-left transition-colors ${
                    active
                      ? 'border-[#C49B47]/60 bg-white/[0.07]'
                      : 'border-white/10 bg-white/[0.02] hover:border-[#C49B47]/35 hover:bg-white/[0.05]'
                  }`}
                >
                  <span
                    className={`font-mono text-xs font-medium tracking-wide sm:text-[13px] ${
                      active ? 'text-[#E7C77E]' : 'text-white/75 group-hover:text-white'
                    }`}
                  >
                    {slide.tab}
                  </span>
                  <span className="absolute inset-x-0 bottom-0 block h-[3px] bg-white/10" aria-hidden="true">
                    {active ? (
                      <span
                        ref={progressBarRef}
                        className="block h-full w-full origin-left bg-[#C49B47] will-change-transform"
                        style={{ transform: reducedMotion ? 'scaleX(1)' : 'scaleX(0)' }}
                      />
                    ) : null}
                  </span>
                </button>
              );
            })}
          </div>

          {/* Actions & transport controls */}
          <div className="flex flex-col gap-3 lg:flex-row lg:items-center lg:justify-between">
            <div className="grid grid-cols-1 gap-2.5 min-[420px]:grid-cols-2 lg:flex lg:flex-wrap lg:items-center lg:gap-3">
              <Link
                href="/projects"
                className="inline-flex min-h-[44px] items-center justify-center rounded-sm bg-[#C49B47] px-5 py-2.5 text-sm font-semibold tracking-tight text-[#062417] transition-colors hover:bg-[#D7B163] focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-[#C49B47]"
              >
                <span>Explore Project Tracker</span>
                <span aria-hidden="true" className="ml-2 text-base leading-none">→</span>
              </Link>
              <button
                type="button"
                onClick={openSearch}
                aria-label="Search Archive (keyboard shortcut Command or Control K)"
                className="inline-flex min-h-[44px] items-center justify-center gap-2.5 rounded-sm border border-[#C49B47]/45 bg-white/[0.04] px-4 py-2.5 text-sm font-medium text-white transition-colors hover:border-[#C49B47] hover:bg-white/[0.09] focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-[#C49B47]"
              >
                <LuSearch className="h-4 w-4 text-[#C49B47]" aria-hidden="true" />
                <span>Search Archive</span>
                <kbd className="rounded border border-[#C49B47]/40 bg-[#062417] px-1.5 py-0.5 font-mono text-[11px] leading-none text-[#E7C77E]">
                  ⌘K
                </kbd>
              </button>
            </div>

            <div className="flex items-center justify-between gap-3 sm:justify-between lg:justify-end">
              <p className="font-mono text-xs tabular-nums text-white/65" aria-live="polite">
                <span className="text-[#E7C77E]">{String(index + 1).padStart(2, '0')}</span>
                <span className="mx-1.5 text-white/35">/</span>
                <span>{String(SLIDE_COUNT).padStart(2, '0')}</span>
              </p>

              <div className="flex items-center gap-2" role="group" aria-label="Slide playback controls">
                <button
                  type="button"
                  onClick={goPrev}
                  aria-label="Previous slide"
                  className="inline-flex min-h-[44px] min-w-[44px] items-center justify-center rounded-sm border border-white/15 bg-white/[0.04] text-white transition-colors hover:border-[#C49B47]/60 hover:text-[#E7C77E]"
                >
                  <LuChevronLeft className="h-5 w-5" aria-hidden="true" />
                </button>
                <button
                  type="button"
                  onClick={() => setManualPaused((p) => !p)}
                  aria-label={manualPaused ? 'Play slideshow' : 'Pause slideshow'}
                  aria-pressed={manualPaused}
                  className="inline-flex min-h-[44px] min-w-[92px] items-center justify-center gap-2 rounded-sm border border-white/15 bg-white/[0.04] px-3 text-xs font-medium text-white transition-colors hover:border-[#C49B47]/60 hover:text-[#E7C77E]"
                >
                  {manualPaused ? (
                    <>
                      <LuPlay className="h-4 w-4 text-[#C49B47]" aria-hidden="true" />
                      <span>Play</span>
                    </>
                  ) : (
                    <>
                      <LuPause className="h-4 w-4 text-[#C49B47]" aria-hidden="true" />
                      <span>Pause</span>
                    </>
                  )}
                </button>
                <button
                  type="button"
                  onClick={goNext}
                  aria-label="Next slide"
                  className="inline-flex min-h-[44px] min-w-[44px] items-center justify-center rounded-sm border border-white/15 bg-white/[0.04] text-white transition-colors hover:border-[#C49B47]/60 hover:text-[#E7C77E]"
                >
                  <LuChevronRight className="h-5 w-5" aria-hidden="true" />
                </button>
              </div>
            </div>
          </div>
        </div>
      </div>
    </section>
  );
}
