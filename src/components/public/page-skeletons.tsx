import type { ReactNode } from 'react';

/**
 * Matched-skeleton fallbacks for the 11 public index/discovery routes.
 * Pure server-safe markup using the `.skeleton` class (opacity pulse disabled under `prefers-reduced-motion`).
 * Layout shapes mirror each route's real page structure to avoid layout shift on navigation.
 */

function HeaderBandSkeleton({ countWidth = 'w-28' }: { countWidth?: string }) {
  return (
    <div className="border-b border-line bg-surface">
      <div className="shell py-10 sm:py-14">
        <div className="skeleton h-3 w-40 rounded" />
        <div className="mt-3 flex items-center gap-2">
          <div className="skeleton h-2.5 w-10 rounded" />
          <div className="skeleton h-2.5 w-24 rounded" />
        </div>
        <div className="mt-5 skeleton h-11 w-72 max-w-full rounded-lg" />
        <div className="mt-4 space-y-2">
          <div className="skeleton h-3.5 w-full max-w-xl rounded" />
          <div className="skeleton h-3.5 w-full max-w-md rounded" />
        </div>
        <div className={`mt-5 skeleton h-8 ${countWidth} rounded-full`} />
      </div>
    </div>
  );
}

function SearchBarSkeleton() {
  return (
    <div className="mb-6 flex w-full max-w-md gap-2">
      <div className="skeleton h-[44px] flex-1 rounded-lg" />
      <div className="skeleton h-[44px] w-16 shrink-0 rounded-lg" />
    </div>
  );
}

function PillRowSkeleton({ count = 5 }: { count?: number }) {
  const widths = ['w-20', 'w-28', 'w-24', 'w-32', 'w-24', 'w-28'];
  return (
    <div className="mt-4 mb-8 flex flex-wrap items-center gap-2">
      {Array.from({ length: count }).map((_, i) => (
        <div key={i} className={`skeleton h-[44px] ${widths[i % widths.length]} rounded-full`} />
      ))}
    </div>
  );
}

function CardGridSkeleton({
  count = 6,
  aspect = 'aspect-[16/10]',
  gridClass = 'grid grid-cols-1 gap-7 md:grid-cols-2 lg:grid-cols-3',
}: {
  count?: number;
  aspect?: string;
  gridClass?: string;
}) {
  return (
    <div className={gridClass}>
      {Array.from({ length: count }).map((_, i) => (
        <div key={i} className="flex flex-col overflow-hidden rounded-2xl border border-line bg-surface p-3">
          <div className={`skeleton w-full ${aspect}`} />
          <div className="mt-4 space-y-2.5 px-2 pb-2">
            <div className="skeleton h-3 w-24 rounded" />
            <div className="skeleton h-5 w-11/12 rounded" />
            <div className="skeleton h-3.5 w-full rounded" />
            <div className="skeleton h-3.5 w-3/4 rounded" />
          </div>
        </div>
      ))}
    </div>
  );
}

function Shell({ label, kind, children }: { label: string; kind: string; children: ReactNode }) {
  return (
    <div data-skeleton={kind} aria-busy="true" className="w-full">
      <span className="sr-only">{label}</span>
      <div aria-hidden="true">{children}</div>
    </div>
  );
}

export function ProjectsSkeleton() {
  return (
    <Shell label="Loading Projects Tracker…" kind="projects">
      <HeaderBandSkeleton countWidth="w-36" />
      <div className="shell py-8 sm:py-12">
        {/* Cross-filter ECharts panel skeleton (donut + ministries bars) */}
        <div className="rounded-2xl border border-line bg-surface">
          <div className="flex items-center justify-between border-b border-line px-5 py-4">
            <div className="skeleton h-4 w-56 rounded" />
            <div className="skeleton h-6 w-16 rounded" />
          </div>
          <div className="grid grid-cols-1 gap-6 p-5 lg:grid-cols-12 lg:p-6">
            <div className="flex flex-col items-center lg:col-span-5">
              <div className="skeleton h-3 w-44 self-start rounded" />
              <div className="skeleton mt-4 h-48 w-48 rounded-full" />
            </div>
            <div className="space-y-3 border-t border-line pt-5 lg:col-span-7 lg:border-t-0 lg:border-l lg:pt-0 lg:pl-6">
              <div className="skeleton h-3 w-64 max-w-full rounded" />
              {[80, 62, 50, 40, 30].map((w, i) => (
                <div key={i} className="skeleton h-6 rounded" style={{ width: `${w}%` }} />
              ))}
            </div>
          </div>
        </div>

        {/* Facet toolbar */}
        <div className="mt-6 rounded-2xl border border-line bg-surface p-4 sm:p-5">
          <div className="flex flex-wrap items-center justify-between gap-3">
            <div className="skeleton h-11 min-w-0 flex-1 rounded-lg sm:min-w-[240px]" />
            <div className="flex flex-wrap gap-2">
              <div className="skeleton h-11 w-36 rounded-lg" />
              <div className="skeleton h-11 w-32 rounded-lg" />
              <div className="skeleton h-11 w-24 rounded-lg" />
            </div>
          </div>
        </div>

        <div className="mt-8 grid grid-cols-1 gap-6 sm:grid-cols-2 xl:grid-cols-3">
          {Array.from({ length: 6 }).map((_, i) => (
            <div key={i} className="overflow-hidden rounded-2xl border border-line bg-surface">
              <div className="skeleton aspect-[16/9] w-full rounded-none" />
              <div className="space-y-3 p-5">
                <div className="skeleton h-4 w-3/4 rounded" />
                <div className="skeleton h-3 w-1/2 rounded" />
                <div className="skeleton h-2.5 w-full rounded-full" />
              </div>
            </div>
          ))}
        </div>
      </div>
    </Shell>
  );
}

export function NewsSkeleton() {
  return (
    <Shell label="Loading Official News & Dispatches…" kind="news">
      <HeaderBandSkeleton />
      <div className="shell pt-8 pb-12 sm:pt-10 sm:pb-16">
        <SearchBarSkeleton />
        <PillRowSkeleton count={4} />
        <div className="mt-6 grid grid-cols-1 items-start gap-8 lg:grid-cols-12">
          <div className="space-y-12 lg:col-span-8">
            {[0, 1, 2].map((i) => (
              <article
                key={i}
                className={`overflow-hidden rounded-3xl border border-line bg-surface ${i === 2 ? 'lg:ml-10' : ''}`}
              >
                <div className={`skeleton w-full rounded-none ${i === 0 ? 'aspect-[16/9]' : 'aspect-[16/8]'}`} />
                <div className="space-y-3 p-6 sm:p-8">
                  <div className="skeleton h-3 w-28 rounded" />
                  <div className="skeleton h-7 w-11/12 rounded" />
                  <div className="skeleton h-4 w-full rounded" />
                  <div className="skeleton h-4 w-2/3 rounded" />
                </div>
              </article>
            ))}
          </div>
          <div className="space-y-6 lg:col-span-4">
            <div className="skeleton h-56 w-full rounded-2xl" />
            <div className="skeleton h-72 w-full rounded-2xl" />
          </div>
        </div>
      </div>
    </Shell>
  );
}

export function PressReleasesSkeleton() {
  return (
    <Shell label="Loading Official Press Releases…" kind="press-releases">
      <HeaderBandSkeleton />
      <div className="shell pt-8 pb-12 sm:pt-10 sm:pb-16">
        <SearchBarSkeleton />
        <PillRowSkeleton count={4} />
        <div className="mt-8 grid grid-cols-1 gap-7 md:grid-cols-2 lg:grid-cols-3">
          {Array.from({ length: 6 }).map((_, i) => (
            <div key={i} className="overflow-hidden rounded-2xl border border-line bg-surface">
              <div className="skeleton aspect-[16/9] w-full rounded-none" />
              <div className="space-y-3 p-6">
                <div className="skeleton h-3 w-24 rounded" />
                <div className="skeleton h-5 w-full rounded" />
                <div className="skeleton h-3.5 w-11/12 rounded" />
              </div>
            </div>
          ))}
        </div>
      </div>
    </Shell>
  );
}

export function CouncilMeetingsSkeleton() {
  return (
    <Shell label="Loading Executive Council Meeting Records…" kind="council-meetings">
      <HeaderBandSkeleton countWidth="w-36" />
      <div className="shell pt-8 pb-12 sm:pt-10 sm:pb-16">
        <SearchBarSkeleton />
        <div className="mt-12 grid grid-cols-1 gap-6 lg:grid-cols-2">
          {Array.from({ length: 6 }).map((_, i) => (
            <div key={i} className="rounded-2xl border border-line bg-surface p-6">
              <div className="flex items-start justify-between gap-4">
                <div className="flex-1 space-y-3">
                  <div className="skeleton h-3 w-32 rounded" />
                  <div className="skeleton h-6 w-11/12 rounded" />
                </div>
                <div className="skeleton h-8 w-20 shrink-0 rounded-full" />
              </div>
            </div>
          ))}
        </div>
      </div>
    </Shell>
  );
}

export function VisitationsSkeleton() {
  return (
    <Shell label="Loading Governor’s Visitations…" kind="governor-visitations">
      <HeaderBandSkeleton />
      <div className="shell pt-8 pb-12 sm:pt-10 sm:pb-16">
        <SearchBarSkeleton />
        <div className="mt-12">
          <CardGridSkeleton count={6} gridClass="grid grid-cols-1 gap-8 sm:grid-cols-2 lg:grid-cols-3" />
        </div>
      </div>
    </Shell>
  );
}

export function GallerySkeleton() {
  const heights = [220, 310, 190, 280, 240, 320, 200, 260, 180];
  return (
    <Shell label="Loading Official Photographic Archive…" kind="governors-gallery">
      <HeaderBandSkeleton />
      <div className="shell pb-12 sm:pb-16 pt-8">
        <div className="flex flex-wrap items-center gap-2">
          <div className="skeleton h-11 w-64 max-w-full rounded-lg" />
          <div className="skeleton h-11 w-24 rounded-full" />
          <div className="skeleton h-11 w-32 rounded-full" />
          <div className="skeleton h-11 w-28 rounded-full" />
        </div>
        <div className="mt-8 columns-1 gap-5 sm:columns-2 lg:columns-3 [&>div]:mb-5 [&>div]:break-inside-avoid">
          {heights.map((h, i) => (
            <div key={i} className="overflow-hidden rounded-2xl border border-line bg-surface p-3">
              <div className="skeleton w-full rounded-xl" style={{ height: `${h}px` }} />
              <div className="mt-3 flex items-center justify-between px-1 pb-1">
                <div className="skeleton h-4 w-28 rounded" />
                <div className="skeleton h-3 w-16 rounded" />
              </div>
            </div>
          ))}
        </div>
      </div>
    </Shell>
  );
}

export function VideoGallerySkeleton() {
  return (
    <div className="bg-surface text-white" data-skeleton="video-gallery" aria-busy="true">
      <span className="sr-only">Loading Official Video Archive…</span>
      <div aria-hidden="true">
        <div className="border-b border-line bg-[#111827]">
          <div className="shell py-12 sm:py-16">
            <div className="skeleton h-3 w-40 rounded" />
            <div className="skeleton mt-5 h-11 w-64 max-w-full rounded-lg" />
            <div className="skeleton mt-4 h-4 w-full max-w-lg rounded" />
          </div>
        </div>
        <div className="shell pt-8 pb-16">
          <div className="flex max-w-md gap-2">
            <div className="skeleton h-11 flex-1 rounded-lg" />
            <div className="skeleton h-11 w-24 rounded-lg" />
          </div>
          <div className="mt-10 grid grid-cols-1 gap-8 md:grid-cols-2 xl:grid-cols-3">
            {Array.from({ length: 6 }).map((_, i) => (
              <div key={i} className="overflow-hidden rounded-2xl border border-line bg-surface">
                <div className="skeleton aspect-video w-full rounded-none" />
                <div className="space-y-3 p-5">
                  <div className="skeleton h-3 w-24 rounded" />
                  <div className="skeleton h-5 w-5/6 rounded" />
                </div>
              </div>
            ))}
          </div>
        </div>
      </div>
    </div>
  );
}

export function WeeklyRecapSkeleton() {
  return (
    <Shell label="Loading Weekly Governance Recap…" kind="weekly-recap">
      <HeaderBandSkeleton />
      <div className="shell pt-8 pb-12 sm:pt-10 sm:pb-16">
        <div className="flex flex-wrap items-center justify-between gap-3 rounded-2xl border border-line bg-surface p-4">
          <div className="skeleton h-11 w-28 rounded-lg" />
          <div className="skeleton h-5 w-48 max-w-full rounded" />
          <div className="skeleton h-11 w-28 rounded-lg" />
        </div>
        <div className="mt-6 grid grid-cols-1 gap-4 sm:grid-cols-3">
          {[0, 1, 2].map((i) => (
            <div key={i} className="skeleton h-24 rounded-2xl" />
          ))}
        </div>
        <div className="mt-10 space-y-6">
          {[0, 1, 2].map((i) => (
            <div key={i} className="rounded-2xl border border-line bg-surface p-6">
              <div className="skeleton h-3 w-32 rounded" />
              <div className="mt-3 skeleton h-6 w-2/3 rounded" />
              <div className="mt-4 skeleton h-3.5 w-full rounded" />
            </div>
          ))}
        </div>
      </div>
    </Shell>
  );
}

export function RoutineSkeleton() {
  return (
    <Shell label="Loading Governor’s Official Routine…" kind="governors-routine">
      <HeaderBandSkeleton />
      <div className="shell pt-8 pb-12 sm:pt-10 sm:pb-16">
        <div className="rounded-2xl border border-line bg-surface p-4 sm:p-7">
          <div className="flex flex-wrap items-center justify-between gap-3">
            <div className="flex gap-2">
              <div className="skeleton h-11 w-12 rounded-lg" />
              <div className="skeleton h-11 w-12 rounded-lg" />
            </div>
            <div className="skeleton h-7 w-44 rounded" />
            <div className="flex gap-2">
              <div className="skeleton h-11 w-20 rounded-lg" />
              <div className="skeleton h-11 w-20 rounded-lg" />
              <div className="skeleton h-11 w-20 rounded-lg" />
            </div>
          </div>
          <div className="mt-6 grid grid-cols-7 gap-1">
            {Array.from({ length: 35 }).map((_, i) => (
              <div key={i} className="skeleton h-16 rounded sm:h-24" />
            ))}
          </div>
        </div>
        <div className="mt-8 rounded-2xl border border-line bg-surface p-6">
          <div className="skeleton h-6 w-56 rounded" />
          <div className="mt-4 skeleton h-20 w-full rounded-xl" />
        </div>
      </div>
    </Shell>
  );
}

export function KanoSkeleton() {
  return (
    <Shell label="Loading Discover Kano…" kind="kano">
      <HeaderBandSkeleton countWidth="w-24" />
      <div className="shell py-12 sm:py-16">
        <div className="mb-8 flex flex-wrap items-center gap-2">
          {['w-24', 'w-28', 'w-40', 'w-24'].map((w, i) => (
            <div key={i} className={`skeleton h-11 ${w} rounded-full`} />
          ))}
        </div>
        <div className="grid grid-cols-1 gap-8 md:grid-cols-2">
          {[0, 1, 2, 3, 4].map((i) => (
            <div
              key={i}
              className={`flex flex-col overflow-hidden rounded-3xl border border-line bg-surface ${i === 0 ? 'md:col-span-2 md:grid md:grid-cols-12' : ''}`}
            >
              <div className={`skeleton rounded-none ${i === 0 ? 'aspect-[16/10] md:col-span-7 md:aspect-auto md:min-h-[320px]' : 'aspect-[16/10]'}`} />
              <div className={`space-y-3 p-6 sm:p-8 ${i === 0 ? 'md:col-span-5 md:self-center' : ''}`}>
                <div className="skeleton h-3 w-24 rounded" />
                <div className="skeleton h-7 w-4/5 rounded" />
                <div className="skeleton h-3.5 w-full rounded" />
              </div>
            </div>
          ))}
        </div>
      </div>
    </Shell>
  );
}

export function SearchSkeleton() {
  return (
    <Shell label="Loading Archive Search…" kind="search">
      <HeaderBandSkeleton countWidth="w-32" />
      <div className="shell pt-8 pb-12 sm:pt-10 sm:pb-16">
        <div className="flex max-w-3xl flex-col gap-3 sm:flex-row">
          <div className="skeleton h-[54px] flex-1 rounded-lg" />
          <div className="skeleton h-[54px] w-28 rounded-lg" />
        </div>
        <div className="mt-8 flex flex-wrap items-center gap-2 border-b border-line pb-5">
          {[84, 72, 68, 96, 64].map((w, i) => (
            <div key={i} className="skeleton h-11 rounded-full" style={{ width: `${w}px` }} />
          ))}
        </div>
        <div className="mt-8 space-y-4">
          {[0, 1, 2, 3, 4].map((i) => (
            <div key={i} className="flex flex-col gap-4 rounded-2xl border border-line bg-surface p-5 sm:flex-row sm:items-start sm:p-6">
              <div className="skeleton h-28 w-full shrink-0 rounded-xl sm:w-36" />
              <div className="min-w-0 flex-1 space-y-3">
                <div className="skeleton h-3 w-28 rounded" />
                <div className="skeleton h-6 w-2/3 rounded" />
                <div className="skeleton h-3.5 w-full rounded" />
                <div className="skeleton h-3.5 w-4/5 rounded" />
              </div>
            </div>
          ))}
        </div>
      </div>
    </Shell>
  );
}
