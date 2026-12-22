'use client';

import { useMemo, useState } from 'react';
import { LuSearch, LuImages, LuMaximize2 } from 'react-icons/lu';
import { AkyLightbox, type AkyLightboxSlide } from '@/components/public/aky-lightbox';
import { BRAND } from '@/lib/brand';
import { EmptyArchiveState } from '@/components/ui/display';
import { formatShortDate } from '@/lib/text';

export interface MuseumPlate {
  id: string;
  legacy_id: number | null;
  title: string;
  description: string | null;
  imageUrl: string | null;
  width: number;
  height: number;
  created_at: string;
}

export function GalleryMuseum({ items }: { items: MuseumPlate[] }) {
  const [q, setQ] = useState('');
  const [lightboxIndex, setLightboxIndex] = useState(-1);

  const filtered = useMemo(() => {
    const s = q.trim().toLowerCase();
    if (!s) return items;
    return items.filter((it) => {
      const ref = it.legacy_id ? `img-${it.legacy_id} ref-${it.legacy_id} ${it.legacy_id}` : '';
      return `${it.title} ${it.description ?? ''} ${ref} ${formatShortDate(it.created_at)}`.toLowerCase().includes(s);
    });
  }, [items, q]);

  // Build lightbox slides ONLY for entries with a verified non-null image URL, and keep a lookup from item id -> slide index
  const { slides, slideIndexById } = useMemo(() => {
    const s: AkyLightboxSlide[] = [];
    const map = new Map<string, number>();
    for (const it of filtered) {
      if (!it.imageUrl) continue; // never put null/unresolved imageUrl in lightbox
      map.set(it.id, s.length);
      s.push({
        src: it.imageUrl,
        alt: it.title,
        title: it.title,
        description: it.description || (it.legacy_id ? `Archive reference IMG-${it.legacy_id}` : undefined),
        download: it.imageUrl,
      });
    }
    return { slides: s, slideIndexById: map };
  }, [filtered]);

  const realCount = items.filter((i) => i.imageUrl).length;

  return (
    <div>
      <div className="flex flex-col justify-between gap-4 sm:flex-row sm:items-center">
        <div className="relative w-full sm:max-w-md">
          <LuSearch className="pointer-events-none absolute left-3.5 top-1/2 h-4 w-4 -translate-y-1/2 text-muted" aria-hidden="true" />
          <label htmlFor="gallery-q" className="sr-only">Search photographs or references</label>
          <input
            id="gallery-q"
            type="search"
            value={q}
            onChange={(e) => setQ(e.target.value)}
            placeholder="Filter by title, reference (e.g. IMG-14), or month…"
            className="field-input !pl-10"
          />
        </div>
        <p className="font-mono text-xs text-muted tabular">
          {filtered.length} of {items.length} records · {realCount} with digitised image files
        </p>
      </div>

      {filtered.length === 0 ? (
        <EmptyArchiveState
          className="mt-10"
          icon={<LuImages className="h-6 w-6" />}
          title={items.length === 0 ? 'No gallery records published yet' : 'No plates match your filter'}
          description={
            items.length === 0
              ? 'Published photographs from the governor’s gallery will appear here.'
              : 'Try searching by a different reference number or month.'
          }
          action={q ? <button type="button" onClick={() => setQ('')} className="btn-primary">Clear Filter</button> : undefined}
        />
      ) : (
        <div className="mt-10 grid grid-cols-2 gap-5 sm:grid-cols-3 md:gap-7 xl:grid-cols-4">
          {filtered.map((it, i) => {
            const slideIdx = slideIndexById.get(it.id);
            const refLabel = it.legacy_id ? `IMG-${String(it.legacy_id).padStart(3, '0')}` : `NO. ${i + 1}`;
            return (
              <figure
                key={it.id}
                className="group flex min-w-0 flex-col rounded-[14px] border border-[#E6E2D6] bg-[#FCFBF7] p-3 shadow-[0_1px_3px_rgba(15,23,42,0.04)] transition-shadow hover:shadow-[0_10px_28px_-12px_rgba(11,77,50,0.22)] dark:border-line dark:bg-surface"
              >
                {it.imageUrl ? (
                  <button
                    type="button"
                    onClick={() => setLightboxIndex(slideIdx ?? -1)}
                    className="relative block aspect-[4/3] w-full overflow-hidden rounded-[8px] bg-[#EEF1F0] text-left focus-visible:outline-2 focus-visible:outline-brand"
                    aria-label={`Enlarge photograph: ${it.title}`}
                  >
                    <img
                      src={it.imageUrl}
                      alt={it.title}
                      width={it.width}
                      height={it.height}
                      loading="lazy"
                      className="h-full w-full object-cover transition-transform duration-500 group-hover:scale-[1.03]"
                    />
                    <span className="absolute right-2.5 bottom-2.5 inline-flex h-8 w-8 items-center justify-center rounded-full bg-[#090D16]/70 text-white opacity-0 transition-opacity group-hover:opacity-100">
                      <LuMaximize2 className="h-4 w-4" />
                    </span>
                  </button>
                ) : (
                  /* Mat plate — honest archival housing for records whose image file is not digitised locally */
                  <div
                    className="relative flex aspect-[4/3] w-full flex-col items-center justify-center overflow-hidden rounded-[8px] border border-[#ECE8DC] bg-gradient-to-b from-[#F5F2E9] to-[#ECE8DC] p-3 text-center"
                    role="img"
                    aria-label={`${it.title} — image file pending digitisation`}
                  >
                    <img
                      src={BRAND.crest}
                      alt=""
                      aria-hidden="true"
                      loading="lazy"
                      className="h-14 w-14 object-contain opacity-25 sm:h-20 sm:w-20"
                    />
                    <p className="mt-3 font-serif text-sm font-semibold tracking-wide text-[#0B4D32] sm:text-base">{it.title}</p>
                    <p className="mt-1 font-mono text-[9px] uppercase tracking-[0.14em] text-[#475569] sm:text-[10px]">
                      Image file pending digitisation
                    </p>
                  </div>
                )}

                <figcaption className="mt-3 flex flex-1 flex-col px-0.5 pb-1">
                  <div className="flex items-center justify-between gap-2">
                    <p className="font-serif text-sm font-semibold text-[#0F172A] dark:text-ink sm:text-base">{it.title}</p>
                    <span className="font-mono text-[10px] font-semibold text-[#475569] dark:text-muted tabular">{refLabel}</span>
                  </div>
                  <p className="mt-1 font-mono text-[11px] text-[#475569] dark:text-muted tabular">
                    {it.created_at ? formatShortDate(it.created_at) : 'Date not recorded'}
                  </p>
                </figcaption>
              </figure>
            );
          })}
        </div>
      )}

      {/* Lightbox mounts with real slides ONLY; index stays -1 unless user clicked a real photo */}
      <AkyLightbox
        slides={slides}
        index={lightboxIndex >= 0 && lightboxIndex < slides.length ? lightboxIndex : -1}
        onClose={() => setLightboxIndex(-1)}
        onIndexChange={(next) => setLightboxIndex(next)}
      />
    </div>
  );
}
