'use client';

import { useId, type ReactNode } from 'react';
import Link from 'next/link';
import Image from 'next/image';
import { AnimatePresence, motion, useReducedMotion } from 'framer-motion';
import { LuChevronRight } from 'react-icons/lu';
import type { SectorMediaConfig } from '@/lib/archive/sector-media';

export interface ExecutiveBreadcrumbItem {
  label: string;
  href?: string;
}

export interface ExecutivePageHeaderProps {
  eyebrow: string;
  title: string;
  description?: string;
  breadcrumbs?: ExecutiveBreadcrumbItem[];
  count?: number | string;
  countLabel?: string;
  backgroundImage?: string | null;
  backgroundAlt?: string;
  sector?: SectorMediaConfig | null;
  actions?: ReactNode;
  className?: string;
}

/**
 * Brass geometric lattice inspired by Kano's traditional interlaced octagon motifs.
 * Pure inline SVG — never obscures baked-in artwork text and never hits the network.
 */
function GeometricBrassArtwork({ subtle = false }: { subtle?: boolean }) {
  return (
    <svg
      viewBox="0 0 640 420"
      fill="none"
      aria-hidden="true"
      className={`h-full w-full ${subtle ? 'opacity-[0.16]' : ''}`}
    >
      <defs>
        <radialGradient id="aky-brass-glow" cx="50%" cy="50%" r="55%">
          <stop offset="0%" stopColor="#C49B47" stopOpacity={subtle ? '0.16' : '0.22'} />
          <stop offset="60%" stopColor="#0B4D32" stopOpacity="0.1" />
          <stop offset="100%" stopColor="#062417" stopOpacity="0" />
        </radialGradient>
        <g id="aky-oct-star">
          <rect x="-54" y="-54" width="108" height="108" stroke="#C49B47" strokeWidth="1.2" />
          <rect
            x="-54"
            y="-54"
            width="108"
            height="108"
            stroke="#C49B47"
            strokeWidth="1.2"
            transform="rotate(45)"
          />
          <circle cx="0" cy="0" r="34" stroke="#C49B47" strokeWidth="0.9" strokeOpacity="0.65" />
        </g>
      </defs>
      <circle cx="360" cy="210" r="260" fill="url(#aky-brass-glow)" />
      {/* Concentric architectural brass arcs */}
      <circle cx="360" cy="210" r="188" stroke="#C49B47" strokeOpacity="0.22" strokeWidth="1" />
      <circle cx="360" cy="210" r="152" stroke="#C49B47" strokeOpacity="0.3" strokeWidth="1" strokeDasharray="3 6" />
      <circle cx="360" cy="210" r="116" stroke="#C49B47" strokeOpacity="0.4" strokeWidth="1.2" />
      <use href="#aky-oct-star" transform="translate(360 210) scale(0.85)" opacity="0.75" />
      <use href="#aky-oct-star" transform="translate(175 92) scale(0.42)" opacity="0.3" />
      <use href="#aky-oct-star" transform="translate(545 92) scale(0.42)" opacity="0.3" />
      <use href="#aky-oct-star" transform="translate(175 328) scale(0.42)" opacity="0.3" />
      <use href="#aky-oct-star" transform="translate(545 328) scale(0.42)" opacity="0.3" />
      {/* Fine connecting lattice */}
      <path
        d="M175 92 L360 210 L545 92 M175 328 L360 210 L545 328 M360 22 L360 398 M172 210 L548 210"
        stroke="#C49B47"
        strokeOpacity="0.16"
        strokeWidth="1"
      />
    </svg>
  );
}

export default function ExecutivePageHeader({
  eyebrow,
  title,
  description,
  breadcrumbs,
  count,
  countLabel,
  backgroundImage = null,
  backgroundAlt,
  sector = null,
  actions,
  className = '',
}: ExecutivePageHeaderProps) {
  const headingId = useId();
  const prefersReducedMotion = useReducedMotion();
  const reducedMotion = Boolean(prefersReducedMotion);
  const hasArtwork = Boolean(backgroundImage);

  return (
    <section
      aria-labelledby={headingId}
      className={`relative overflow-hidden bg-[#062417] text-white ${className}`}
    >
      {/* Emerald base gradient (always renders, also backs the mobile text block) */}
      <div
        aria-hidden="true"
        className={`pointer-events-none absolute inset-0 bg-gradient-to-br ${sector?.accentClass ?? 'from-[#0B4D32] via-[#0A412B] to-[#062417]'}`}
      />

      {/* Desktop background artwork (lg+): anchored right, scrimmed on left so text never overlaps faces */}
      <AnimatePresence mode="sync" initial={false}>
        {backgroundImage ? (
          <motion.div
            key={backgroundImage}
            initial={{ opacity: 0 }}
            animate={{ opacity: 1 }}
            exit={{ opacity: 0 }}
            transition={{ duration: reducedMotion ? 0 : 0.6, ease: 'easeInOut' }}
            className="pointer-events-none absolute inset-0 hidden lg:block"
            aria-hidden="true"
          >
            <Image
              src={backgroundImage}
              alt=""
              fill
              unoptimized
              sizes="(min-width: 1024px) 100vw, 1px"
              className="object-cover object-right"
            />
            {/* Left-to-right scrim protecting the left ~44% text safe zone */}
            <div
              className="absolute inset-0"
              style={{
                background:
                  'linear-gradient(90deg, #062417 0%, #062417 34%, rgba(6,36,23,0.94) 41%, rgba(8,59,38,0.72) 50%, rgba(6,36,23,0.28) 62%, rgba(6,36,23,0.08) 100%)',
              }}
            />
            <div className="absolute inset-0 bg-gradient-to-t from-[#062417]/60 via-transparent to-[#062417]/15" />
          </motion.div>
        ) : null}
      </AnimatePresence>

      {/* Decorative brass medallion on the right when no custom artwork is present */}
      {!hasArtwork ? (
        <>
          <div aria-hidden="true" className="pointer-events-none absolute -right-6 top-1/2 hidden h-[360px] w-[560px] -translate-y-1/2 lg:block xl:right-8">
            <GeometricBrassArtwork />
          </div>
          <div aria-hidden="true" className="pointer-events-none absolute -right-20 -top-16 h-72 w-72 lg:hidden">
            <GeometricBrassArtwork subtle />
          </div>
        </>
      ) : null}

      {/* Crisp emerald text safe zone */}
      <div className="shell relative z-10">
        <div className="flex items-center py-9 sm:py-11 lg:min-h-[280px] lg:max-h-[360px] lg:py-12">
          <div className="w-full lg:w-[42%]">
            {breadcrumbs && breadcrumbs.length > 0 ? (
              <nav aria-label="Breadcrumb" className="mb-4 flex flex-wrap items-center gap-x-1.5 gap-y-1 text-xs text-white/65">
                {breadcrumbs.map((item, i) => {
                  const isLast = i === breadcrumbs.length - 1;
                  return (
                    <span key={`${item.label}-${i}`} className="inline-flex items-center gap-1.5">
                      {i > 0 ? <LuChevronRight className="h-3 w-3 text-[#C49B47]/70" aria-hidden="true" /> : null}
                      {item.href && !isLast ? (
                        <Link href={item.href} className="transition-colors hover:text-[#C49B47]">
                          {item.label}
                        </Link>
                      ) : (
                        <span className={isLast ? 'font-medium text-white/90' : undefined} aria-current={isLast ? 'page' : undefined}>
                          {item.label}
                        </span>
                      )}
                    </span>
                  );
                })}
              </nav>
            ) : null}

            <div className="flex flex-wrap items-center gap-x-3 gap-y-2">
              <p className="font-mono text-[11px] font-semibold uppercase tracking-[0.22em] text-[#C49B47] sm:text-xs">
                {eyebrow}
              </p>
              {count !== undefined && count !== null ? (
                <span className="inline-flex items-center gap-1.5 rounded-full border border-[#C49B47]/40 bg-[#062417]/75 px-3 py-1 text-xs text-white/85">
                  <span className="font-mono text-sm font-semibold tabular-nums text-[#E7C77E]">
                    {typeof count === 'number' ? count.toLocaleString('en-NG') : count}
                  </span>
                  {countLabel ? <span>{countLabel}</span> : null}
                </span>
              ) : null}
            </div>

            <h1 id={headingId} className="mt-3 font-serif text-3xl font-semibold leading-[1.12] tracking-tight text-white sm:text-4xl lg:text-[2.7rem]">
              {title}
            </h1>

            {description ? (
              <p className="mt-4 max-w-xl text-sm leading-relaxed text-white/80 sm:text-[15px]">
                {description}
              </p>
            ) : null}

            {actions ? <div className="mt-6 flex flex-wrap items-center gap-3">{actions}</div> : null}
          </div>
        </div>

        {/* Mobile & tablet (<lg) framed preview stacked cleanly BELOW text — never overlapping portraits */}
        {hasArtwork && backgroundImage ? (
          <div className="pb-8 sm:pb-10 lg:hidden">
            <div className="relative aspect-[16/10] w-full overflow-hidden rounded-sm border border-[#C49B47]/50 bg-[#062417] shadow-[0_16px_40px_-20px_rgba(0,0,0,0.65)] sm:aspect-[16/8]">
              <AnimatePresence mode="sync" initial={false}>
                <motion.div
                  key={`mobile-${backgroundImage}`}
                  initial={{ opacity: 0 }}
                  animate={{ opacity: 1 }}
                  exit={{ opacity: 0 }}
                  transition={{ duration: reducedMotion ? 0 : 0.6 }}
                  className="absolute inset-0"
                >
                  <Image
                    src={backgroundImage}
                    alt={backgroundAlt ?? title}
                    fill
                    unoptimized
                    sizes="(max-width: 1023px) 100vw, 1px"
                    className="object-cover object-right"
                  />
                </motion.div>
              </AnimatePresence>
            </div>
          </div>
        ) : null}
      </div>

      {/* Signature 1px brass bottom accent */}
      <div className="h-px w-full bg-gradient-to-r from-[#C49B47] via-[#C49B47]/45 to-transparent" aria-hidden="true" />
    </section>
  );
}
