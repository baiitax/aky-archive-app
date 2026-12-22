'use client';

import { useEffect, useRef, useState } from 'react';
import { AnimatePresence, motion, useReducedMotion } from 'framer-motion';
import { BRAND } from '@/lib/brand';

const PRELOADER_SESSION_KEY = 'aky-t1-seen';
export const T1_EXIT_DURATION_S = 0.55;
export const T1_EXIT_EASE: [number, number, number, number] = [0.22, 1, 0.36, 1];
export const T1_HOLD_MS = 135;
export const T1_TOTAL_CAP_MS = 710; // hard DOM-removal failsafe (well under 750ms total budget)

function CornerLinework({ position }: { position: 'tl' | 'tr' | 'bl' | 'br' }) {
  const posClass =
    position === 'tl'
      ? 'left-4 top-4 sm:left-8 sm:top-8'
      : position === 'tr'
        ? 'right-4 top-4 rotate-90 sm:right-8 sm:top-8'
        : position === 'bl'
          ? 'left-4 bottom-4 -rotate-90 sm:left-8 sm:bottom-8'
          : 'right-4 bottom-4 rotate-180 sm:right-8 sm:bottom-8';
  return (
    <svg
      viewBox="0 0 120 120"
      className={`pointer-events-none absolute h-20 w-20 sm:h-28 sm:w-28 ${posClass}`}
      fill="none"
      aria-hidden="true"
    >
      <path d="M4 116V28C4 14.7 14.7 4 28 4H116" stroke="#C49B47" strokeWidth="1" opacity="0.38" />
      <path d="M16 116V34C16 24.1 24.1 16 34 16H116" stroke="#C49B47" strokeWidth="0.75" opacity="0.24" />
      <path d="M4 28L28 4M4 44L44 4" stroke="#C49B47" strokeWidth="0.6" opacity="0.22" />
      <circle cx="28" cy="28" r="5" stroke="#C49B47" strokeWidth="0.8" opacity="0.32" />
      <circle cx="116" cy="4" r="1.5" fill="#C49B47" opacity="0.4" />
    </svg>
  );
}

export function PreloaderT1() {
  const reducedMotionPref = useReducedMotion();
  // SSR renders the curtain markup so first paint is already the #062417 curtain (no white flash, page content still SSR'd).
  const [mounted, setMounted] = useState(true);
  const [instantExit, setInstantExit] = useState(false);
  const [exiting, setExiting] = useState(false);
  const [progress, setProgress] = useState(0);
  const timersRef = useRef<number[]>([]);

  useEffect(() => {
    const clearAll = () => {
      for (const id of timersRef.current) {
        window.clearTimeout(id);
      }
      timersRef.current = [];
    };

    const prefersReduced =
      Boolean(reducedMotionPref) ||
      (typeof window.matchMedia === 'function' && window.matchMedia('(prefers-reduced-motion: reduce)').matches);

    let alreadySeen = false;
    try {
      alreadySeen = window.sessionStorage.getItem(PRELOADER_SESSION_KEY) === '1';
    } catch {
      alreadySeen = false;
    }

    if (prefersReduced || alreadySeen) {
      // Reduced-motion CSS hides the curtain immediately on paint; schedule state cleanup asynchronously.
      const immediateTimer = window.setTimeout(() => {
        setInstantExit(true);
        setProgress(100);
        setExiting(true);
        setMounted(false);
      }, 0);
      return () => {
        window.clearTimeout(immediateTimer);
      };
    }

    try {
      window.sessionStorage.setItem(PRELOADER_SESSION_KEY, '1');
    } catch {
      // sessionStorage unavailable -> in-memory mounted state still guarantees once-per-mount behavior
    }

    // Fast 0 -> 100% counter over 130ms, landing on 100% at T1_HOLD_MS before the 0.55s curtain exit.
    const counterRaf = { id: 0 };
    const start = performance.now();
    const tick = (now: number) => {
      const t = Math.min(1, Math.max(0, (now - start) / (T1_HOLD_MS - 5)));
      setProgress(Math.min(100, Math.round(t * 100)));
      if (t < 1) {
        counterRaf.id = window.requestAnimationFrame(tick);
      }
    };
    counterRaf.id = window.requestAnimationFrame(tick);

    timersRef.current.push(
      window.setTimeout(() => {
        setProgress(100);
        setExiting(true);
        // Begin AnimatePresence exit immediately after T1_HOLD_MS so 0.55s exit completes at ~685ms total (<750ms budget).
        setMounted(false);
      }, T1_HOLD_MS),
      window.setTimeout(() => {
        setMounted(false);
      }, T1_TOTAL_CAP_MS),
    );

    return () => {
      clearAll();
      window.cancelAnimationFrame(counterRaf.id);
    };
  }, [reducedMotionPref]);

  return (
    <div
      className="contents"
      data-t1-root
      aria-hidden={!mounted || exiting ? 'true' : undefined}
      suppressHydrationWarning
    >
      <AnimatePresence initial={false} mode="sync">
        {mounted ? (
          <motion.div
            key="aky-t1-curtain"
            data-preloader="t1"
            data-t1-curtain
            aria-hidden={exiting ? 'true' : undefined}
            initial={{ opacity: 1 }}
            animate={{ opacity: 1 }}
            exit={
              instantExit
                ? { opacity: 0, transition: { duration: 0 } }
                : { opacity: 0, transition: { duration: T1_EXIT_DURATION_S, ease: T1_EXIT_EASE } }
            }
            className="aky-t1-curtain pointer-events-none fixed inset-0 z-[200] flex select-none items-center justify-center overflow-hidden bg-[#062417] text-white no-print"
          >
            <CornerLinework position="tl" />
            <CornerLinework position="tr" />
            <CornerLinework position="bl" />
            <CornerLinework position="br" />

            <div className="flex flex-col items-center px-6 text-center">
              {/* Crest inside animated brass SVG circle */}
              <div className="relative flex h-28 w-28 items-center justify-center sm:h-32 sm:w-32">
                <motion.svg
                  viewBox="0 0 120 120"
                  className="pointer-events-none absolute inset-0 h-full w-full"
                  fill="none"
                  aria-hidden="true"
                  animate={exiting || reducedMotionPref ? undefined : { rotate: 360 }}
                  transition={
                    exiting || reducedMotionPref
                      ? { duration: 0 }
                      : { duration: 5, ease: 'linear', repeat: Infinity }
                  }
                >
                  <circle cx="60" cy="60" r="56" stroke="#C49B47" strokeOpacity="0.22" strokeWidth="1.5" />
                  <circle
                    cx="60"
                    cy="60"
                    r="56"
                    stroke="#C49B47"
                    strokeWidth="2"
                    strokeLinecap="round"
                    strokeDasharray="88 264"
                  />
                  <circle cx="60" cy="4" r="2.5" fill="#C49B47" />
                </motion.svg>
                <div className="flex h-20 w-20 items-center justify-center rounded-full bg-[#0B4D32]/35 p-2 sm:h-24 sm:w-24">
                  {/* eslint-disable-next-line @next/next/no-img-element */}
                  <img
                    src={BRAND.crest}
                    alt=""
                    width={72}
                    height={72}
                    className="h-full w-full object-contain"
                  />
                </div>
              </div>

              <p className="mt-7 max-w-md font-mono text-[10px] font-medium tracking-[0.2em] text-[#E7C77E] sm:text-xs sm:tracking-[0.24em]">
                ARCHIVE OF THE EXECUTIVE GOVERNOR · KANO STATE
              </p>

              <p className="mt-4 font-mono text-2xl font-semibold tabular-nums text-white">
                {progress}%
              </p>

              <div className="mt-3 h-[2px] w-40 overflow-hidden bg-white/10 sm:w-52" aria-hidden="true">
                <div
                  className="h-full w-full origin-left bg-[#C49B47] will-change-transform"
                  style={{ transform: `scaleX(${progress / 100})` }}
                />
              </div>
            </div>
          </motion.div>
        ) : null}
      </AnimatePresence>
    </div>
  );
}

export default PreloaderT1;
