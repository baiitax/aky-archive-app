'use client';

import { useMemo, useState } from 'react';
import Link from 'next/link';
import { motion } from 'framer-motion';
import { LuArrowUpRight, LuPlay, LuImages, LuLayers } from 'react-icons/lu';
import { StatusPill } from '@/components/ui/display';
import { AkyLightbox } from '@/components/public/aky-lightbox';
import { CountUp, Reveal } from '@/components/public/motion-primitives';
import { BRAND, type StaticPhoto } from '@/lib/brand';

export interface HomeTrackerProject {
  slug: string;
  title: string;
  category: string | null;
  ministry: string | null;
  status: string;
  progress: number;
}

export function HomeTrackerPreview({ projects, totalPublished }: { projects: HomeTrackerProject[]; totalPublished: number }) {
  const tabs = ['All', 'In Progress', 'Completed', 'Not Started'] as const;
  const [tab, setTab] = useState<(typeof tabs)[number]>('All');

  const statusCounts = useMemo(() => {
    const m = new Map<string, number>();
    for (const p of projects) m.set(p.status, (m.get(p.status) || 0) + 1);
    return m;
  }, [projects]);

  const bars = ['Not Started', 'In Progress', 'Completed']
    .map((label) => {
      const count = statusCounts.get(label) || 0;
      const pct = totalPublished > 0 ? (count / totalPublished) * 100 : 0;
      return { label, count, pct };
    })
    .filter((b) => b.count > 0 || ['Not Started', 'In Progress', 'Completed'].includes(b.label));

  const visible = (tab === 'All' ? projects : projects.filter((p) => p.status === tab)).slice(0, 8);

  return (
    <div className="grid grid-cols-1 gap-8 lg:grid-cols-12 lg:gap-10">
      {/* Status distribution (real counts, clearly labeled share of published catalogue) */}
      <div className="rounded-2xl border border-line bg-surface p-6 sm:p-8 lg:col-span-5">
        <div className="flex items-center gap-2.5 text-brand">
          <LuLayers className="h-4 w-4" aria-hidden="true" />
          <p className="font-mono text-xs font-semibold tracking-[0.14em] uppercase">Catalogue Status</p>
        </div>
        <h3 className="mt-3 font-serif text-2xl font-semibold leading-tight text-ink sm:text-3xl">
          Published projects by status
        </h3>
        <p className="mt-2 text-sm leading-relaxed text-muted">
          Share of the <span className="font-mono font-semibold text-ink tabular">{totalPublished}</span> published projects in each progress status, computed from archive records.
        </p>

        <div className="mt-8 space-y-6">
          {bars.map((b) => {
            const widthPct = b.pct;
            return (
              <div key={b.label}>
                <div className="flex items-baseline justify-between gap-2 text-sm">
                  <span className="font-semibold text-ink">{b.label}</span>
                  <span className="font-mono text-xs text-muted tabular">
                    <strong className="text-sm text-ink">{b.count}</strong> projects
                  </span>
                </div>
                <div className="mt-2.5 h-2 w-full overflow-hidden rounded-full bg-surface-muted" role="img" aria-label={`${b.label}: ${b.count} of ${totalPublished} published projects (${widthPct.toFixed(1)}%)`}>
                  <motion.div
                    initial={{ width: 0 }}
                    whileInView={{ width: `${widthPct}%` }}
                    viewport={{ once: true }}
                    transition={{ duration: 0.9, ease: [0.22, 1, 0.36, 1] }}
                    className={`h-full rounded-full ${
                      b.label === 'Completed' ? 'bg-status-completed' : b.label === 'In Progress' ? 'bg-brass' : 'bg-status-notstarted'
                    }`}
                    style={{
                      backgroundColor: b.label === 'Completed' ? '#0B4D32' : b.label === 'In Progress' ? '#C49B47' : '#475569',
                    }}
                  />
                </div>
              </div>
            );
          })}
        </div>

        <Link href="/projects" className="btn-primary mt-9 w-full sm:w-auto">
          Open Full Project Tracker <LuArrowUpRight className="h-4 w-4" />
        </Link>
      </div>

      {/* Live status filter list */}
      <div className="min-w-0 lg:col-span-7">
        <div className="flex flex-wrap items-center gap-2" role="tablist" aria-label="Filter preview by status">
          {tabs.map((t) => {
            const active = tab === t;
            return (
              <button
                key={t}
                type="button"
                role="tab"
                aria-selected={active}
                onClick={() => setTab(t)}
                className={`relative min-h-[40px] rounded-full px-4 text-xs font-semibold transition-colors ${
                  active ? 'text-white' : 'text-muted hover:text-ink'
                }`}
              >
                {active ? (
                  <motion.span
                    layoutId="home-tracker-pill"
                    className="absolute inset-0 rounded-full bg-[#0B4D32]"
                    transition={{ type: 'spring', stiffness: 420, damping: 32 }}
                  />
                ) : null}
                <span className="relative z-10">{t}</span>
              </button>
            );
          })}
        </div>

        <div className="mt-5 divide-y divide-line overflow-hidden rounded-2xl border border-line bg-surface">
          {visible.map((p) => (
            <Link
              key={p.slug}
              href={`/projects/${p.slug}`}
              className="group flex flex-col gap-3 p-4 transition-colors hover:bg-surface-muted/70 sm:flex-row sm:items-center sm:justify-between sm:gap-6 sm:px-6"
            >
              <div className="min-w-0 flex-1">
                <p className="line-clamp-2 text-sm font-semibold leading-snug text-ink break-words [overflow-wrap:anywhere] group-hover:text-brand sm:text-[15px]">
                  {p.title}
                </p>
                <p className="mt-1.5 flex flex-wrap items-center gap-x-3 gap-y-1 font-mono text-[11px] text-muted">
                  {p.category ? <span>{p.category}</span> : null}
                  {p.ministry ? <span className="truncate max-w-full sm:max-w-[320px]">{p.ministry}</span> : null}
                </p>
              </div>
              <div className="flex shrink-0 items-center gap-3">
                <StatusPill label={p.status} />
              </div>
            </Link>
          ))}
        </div>
      </div>
    </div>
  );
}

export function HomeMediaTheater({ photos, galleryCount }: { photos: StaticPhoto[]; galleryCount: number }) {
  const [index, setIndex] = useState(-1);
  const slides = photos.map((p) => ({ src: p.src, alt: p.alt, title: p.alt, description: p.caption }));

  return (
    <section className="theater-dark bg-[#090D16] py-20 text-[#F4F1EA] sm:py-24" aria-labelledby="home-media-heading">
      <div className="shell">
        <div className="flex flex-col justify-between gap-6 md:flex-row md:items-end">
          <div>
            <div className="flex items-center gap-2.5 font-mono text-xs uppercase tracking-[0.16em] text-[#C49B47]">
              <LuImages className="h-4 w-4" /> <span>Media Archive</span>
            </div>
            <h2 id="home-media-heading" className="mt-3 font-serif text-3xl font-medium tracking-tight text-white sm:text-4xl lg:text-5xl">
              Kano in Pictures
            </h2>
            <p className="mt-3 max-w-xl text-sm leading-relaxed text-slate-300 sm:text-base">
              Official photography from the archive and heritage collection — original images presented uncropped in the viewer.
            </p>
          </div>

          <div className="flex flex-wrap items-center gap-5">
            <div className="rounded-xl border border-white/10 bg-white/5 px-4 py-2.5">
              <p className="font-serif text-2xl font-semibold text-white">
                <CountUp value={galleryCount} />
              </p>
              <p className="font-mono text-[10px] uppercase tracking-wider text-slate-300">Gallery catalogue records</p>
            </div>
            <div className="flex flex-wrap gap-3">
              <Link href="/governors-gallery" className="inline-flex min-h-[44px] items-center gap-2 rounded-lg bg-white px-4 text-sm font-semibold text-[#090D16] hover:bg-slate-100">
                Photo Catalogue <LuArrowUpRight className="h-4 w-4" />
              </Link>
              <Link href="/video-gallery" className="inline-flex min-h-[44px] items-center gap-2 rounded-lg border border-white/20 bg-white/5 px-4 text-sm font-semibold text-white hover:bg-white/10">
                <LuPlay className="h-4 w-4" /> Video Theater
              </Link>
            </div>
          </div>
        </div>

        <div className="mt-10 grid grid-cols-1 gap-4 sm:grid-cols-2 lg:grid-cols-12">
          {photos.map((p, idx) => {
            const span =
              idx === 0 ? 'lg:col-span-7' : idx === 1 ? 'lg:col-span-5' : idx === 2 ? 'lg:col-span-5' : 'lg:col-span-7';
            const aspect = idx === 1 || idx === 2 ? 'aspect-[16/11]' : 'aspect-[16/10]';
            return (
              <Reveal key={p.src} delay={idx * 0.05} className={span}>
                <button
                  type="button"
                  onClick={() => setIndex(idx)}
                  className={`group relative block w-full overflow-hidden rounded-2xl border border-white/10 bg-[#111827] text-left ${aspect}`}
                  aria-label={`Open full-size image: ${p.alt}`}
                >
                  <img
                    src={p.src}
                    alt={p.alt}
                    width={p.width}
                    height={p.height}
                    loading="lazy"
                    className={`h-full w-full transition-transform duration-700 ease-out group-hover:scale-[1.03] motion-reduce:transition-none ${
                      p.focusClass || 'object-cover'
                    }`}
                  />
                  <div className="pointer-events-none absolute inset-0 bg-gradient-to-t from-[#090D16]/90 via-[#090D16]/20 to-transparent" />
                  <div className="absolute inset-x-0 bottom-0 p-5">
                    {p.tag ? (
                      <span className="inline-flex rounded-full bg-white/15 px-2.5 py-1 font-mono text-[10px] font-medium uppercase tracking-widest text-white">
                        {p.tag}
                      </span>
                    ) : null}
                    <p className="mt-2 font-serif text-lg text-white sm:text-xl">{p.alt}</p>
                  </div>
                </button>
              </Reveal>
            );
          })}
        </div>

        <div className="mt-8 flex flex-wrap items-center justify-between gap-4 rounded-xl border border-white/10 bg-[#111827] px-5 py-4">
          <div className="flex items-center gap-3">
            <img src={BRAND.crest} alt="" width={36} height={36} className="h-9 w-9 object-contain" />
            <p className="text-xs text-slate-300 sm:text-sm">
              The video theatre draws only from published <span className="font-mono text-white">video_gallery</span> records — no placeholder footage is used.
            </p>
          </div>
          <Link href="/video-gallery" className="text-sm font-semibold text-[#C49B47] hover:underline">
            Open Video Theatre →
          </Link>
        </div>
      </div>

      <AkyLightbox slides={slides} index={index} onClose={() => setIndex(-1)} onIndexChange={setIndex} />
    </section>
  );
}
