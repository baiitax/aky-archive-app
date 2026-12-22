'use client';

import { useCallback, useEffect, useMemo, useState } from 'react';
import { LuSearch, LuImages, LuMaximize2, LuCalendarDays } from 'react-icons/lu';
import { AkyLightbox, type AkyLightboxSlide } from '@/components/public/aky-lightbox';
import { BRAND, REPO_PHOTOS, type StaticPhoto } from '@/lib/brand';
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

interface DigitisedPhotoItem {
  key: string;
  photo: StaticPhoto;
  collection: string;
}

// Verified clean repository photographs only (all 10 exist in public/legacy-assets and src/lib/brand.ts).
const DIGITISED_PHOTOS: DigitisedPhotoItem[] = [
  { key: 'governorParade', photo: REPO_PHOTOS.governorParade, collection: REPO_PHOTOS.governorParade.tag || 'Official Ceremony' },
  { key: 'governorPortrait', photo: REPO_PHOTOS.governorPortrait, collection: REPO_PHOTOS.governorPortrait.tag || 'Executive Office' },
  { key: 'kanoAerial', photo: REPO_PHOTOS.kanoAerial, collection: REPO_PHOTOS.kanoAerial.tag || 'Kano Cityscape' },
  { key: 'dalaHill', photo: REPO_PHOTOS.dalaHill, collection: REPO_PHOTOS.dalaHill.tag || 'Origins' },
  { key: 'cityWalls', photo: REPO_PHOTOS.cityWalls, collection: REPO_PHOTOS.cityWalls.tag || 'Heritage Walls' },
  { key: 'emirPalace', photo: REPO_PHOTOS.emirPalace, collection: REPO_PHOTOS.emirPalace.tag || 'Royal Heritage' },
  { key: 'kurmiMarket', photo: REPO_PHOTOS.kurmiMarket, collection: REPO_PHOTOS.kurmiMarket.tag || 'Commerce' },
  { key: 'dyePits', photo: REPO_PHOTOS.dyePits, collection: REPO_PHOTOS.dyePits.tag || 'Craft' },
  { key: 'durbar', photo: REPO_PHOTOS.durbar, collection: REPO_PHOTOS.durbar.tag || 'Festival' },
  { key: 'gidanMakama', photo: REPO_PHOTOS.gidanMakama, collection: REPO_PHOTOS.gidanMakama.tag || 'Museum' },
];

type Availability = 'all' | 'digitised' | 'pending';

function normalizeAvailability(v: string | null): Availability {
  const s = (v || '').trim().toLowerCase();
  if (s === 'digitised' || s === 'digitized' || s === 'available' || s === 'with digitised image' || s === 'image') return 'digitised';
  if (s === 'pending' || s === 'pending digitisation' || s === 'unavailable' || s === 'catalogue') return 'pending';
  return 'all';
}

export function GalleryMuseum({ items }: { items: MuseumPlate[] }) {
  // Section 1 — Digitised photographs collection filter (local to the repository photograph gallery, NOT in DB URL filters)
  const [collection, setCollection] = useState<string>('all');
  const [photoIndex, setPhotoIndex] = useState(-1);

  const collections = useMemo(() => {
    const set: string[] = [];
    for (const it of DIGITISED_PHOTOS) if (!set.includes(it.collection)) set.push(it.collection);
    return set;
  }, []);

  const filteredPhotos = useMemo(
    () => (collection === 'all' ? DIGITISED_PHOTOS : DIGITISED_PHOTOS.filter((d) => d.collection === collection)),
    [collection],
  );

  const photoSlides: AkyLightboxSlide[] = useMemo(
    () =>
      filteredPhotos.map((d) => ({
        src: d.photo.src,
        alt: d.photo.alt,
        title: d.photo.caption || d.photo.alt,
        description: d.collection,
        download: d.photo.src,
      })),
    [filteredPhotos],
  );

  // Section 2 — Database catalogue filters synced to URL params: q, availability, year
  const [q, setQ] = useState('');
  const [availability, setAvailability] = useState<Availability>('all');
  const [year, setYear] = useState<string>('all');
  const [plateLightboxIndex, setPlateLightboxIndex] = useState(-1);

  // Read state from URL (used on mount and on popstate — never writes to history)
  const readFromLocation = useCallback(() => {
    const sp = new URLSearchParams(window.location.search);
    setQ(sp.get('q') ?? '');
    setAvailability(normalizeAvailability(sp.get('availability')));
    setYear(sp.get('year') || 'all');
  }, []);

  // Skip clobbering initial URL on first render: only mount-populated from URL, no initial URL write
  useEffect(() => {
    const initialTimer = window.setTimeout(readFromLocation, 0);
    const onPop = () => readFromLocation();
    window.addEventListener('popstate', onPop);
    return () => {
      window.clearTimeout(initialTimer);
      window.removeEventListener('popstate', onPop);
    };
  }, [readFromLocation]);

  const buildFilterUrl = (nextQ: string, nextAvailability: Availability, nextYear: string) => {
    const url = new URL(window.location.href);
    url.searchParams.delete('search');
    if (nextQ) url.searchParams.set('q', nextQ);
    else url.searchParams.delete('q');
    if (nextAvailability !== 'all') url.searchParams.set('availability', nextAvailability);
    else url.searchParams.delete('availability');
    if (nextYear !== 'all') url.searchParams.set('year', nextYear);
    else url.searchParams.delete('year');
    return url.pathname + url.search;
  };

  // Typing q -> replaceState (URL updates immediately without flooding browser back stack)
  const handleQChange = (value: string) => {
    setQ(value);
    const nextUrl = buildFilterUrl(value, availability, year);
    window.history.replaceState(window.history.state, '', nextUrl);
  };

  // Discrete filter commits -> pushState
  const handleAvailabilityChange = (value: Availability) => {
    setAvailability(value);
    setPlateLightboxIndex(-1);
    const nextUrl = buildFilterUrl(q, value, year);
    window.history.pushState(window.history.state, '', nextUrl);
  };

  const handleYearChange = (value: string) => {
    setYear(value);
    setPlateLightboxIndex(-1);
    const nextUrl = buildFilterUrl(q, availability, value);
    window.history.pushState(window.history.state, '', nextUrl);
  };

  const years = useMemo(() => {
    const counts = new Map<string, number>();
    for (const it of items) {
      const y = it.created_at ? String(new Date(it.created_at).getFullYear()) : '';
      if (/^\d{4}$/.test(y)) counts.set(y, (counts.get(y) ?? 0) + 1);
    }
    return [...counts.entries()].sort((a, b) => b[0].localeCompare(a[0])).map(([y, count]) => ({ year: y, count }));
  }, [items]);

  const filteredCatalogue = useMemo(() => {
    const s = q.trim().toLowerCase();
    return items.filter((it) => {
      if (availability === 'digitised' && !it.imageUrl) return false;
      if (availability === 'pending' && it.imageUrl) return false;
      if (year !== 'all') {
        if (!it.created_at || Number.isNaN(new Date(it.created_at).getTime())) return false;
        if (String(new Date(it.created_at).getFullYear()) !== year) return false;
      }
      if (!s) return true;
      const ref = it.legacy_id ? `img-${it.legacy_id} ${it.legacy_id}` : '';
      return `${it.title} ${it.description ?? ''} ${ref} ${formatShortDate(it.created_at)}`.toLowerCase().includes(s);
    });
  }, [items, q, availability, year]);

  const { plateSlides, slideIndexById } = useMemo(() => {
    const s: AkyLightboxSlide[] = [];
    const map = new Map<string, number>();
    for (const it of filteredCatalogue) {
      if (!it.imageUrl) continue; // never open missing image URLs in lightbox
      map.set(it.id, s.length);
      s.push({
        src: it.imageUrl,
        alt: it.title,
        title: it.title,
        description: it.description || (it.legacy_id ? `Archive reference IMG-${it.legacy_id}` : undefined),
        download: it.imageUrl,
      });
    }
    return { plateSlides: s, slideIndexById: map };
  }, [filteredCatalogue]);

  const digitisedCount = items.filter((i) => i.imageUrl).length;
  const clearCatalogueFilters = () => {
    setQ('');
    setAvailability('all');
    setYear('all');
    const nextUrl = buildFilterUrl('', 'all', 'all');
    window.history.pushState(window.history.state, '', nextUrl);
  };

  return (
    <div className="space-y-16">
      {/* ================= SECTION 1: DIGITISED PHOTOGRAPHS (REPO VERIFIED IMAGES) ================= */}
      <section aria-labelledby="digitised-photos-h">
        <div className="flex flex-wrap items-end justify-between gap-4">
          <div className="max-w-2xl">
            <p className="font-mono text-xs font-semibold uppercase tracking-[0.16em] text-brand">Verified Archive Photography</p>
            <h2 id="digitised-photos-h" className="mt-2 font-serif text-2xl font-semibold text-ink sm:text-3xl">
              Digitised Photographs
            </h2>
            <p className="mt-2 text-sm leading-[1.7] text-muted">
              Curated, verified photographs from the archive repository. Open any photograph full screen — displayed uncropped with Captions, Counter, Share, and Download controls.
            </p>
          </div>
          <p className="font-mono text-xs text-muted tabular">{filteredPhotos.length} photographs</p>
        </div>

        <div className="mt-6 flex flex-wrap items-center gap-2" role="group" aria-label="Photograph collections">
          <button
            type="button"
            onClick={() => { setCollection('all'); setPhotoIndex(-1); }}
            aria-pressed={collection === 'all'}
            className={`inline-flex min-h-[44px] items-center rounded-full px-4 text-xs font-semibold transition-colors ${
              collection === 'all' ? 'bg-[#0B4D32] text-white' : 'border border-line-strong bg-surface text-muted hover:text-ink'
            }`}
          >
            All ({DIGITISED_PHOTOS.length})
          </button>
          {collections.map((c) => {
            const active = collection === c;
            return (
              <button
                key={c}
                type="button"
                onClick={() => { setCollection(c); setPhotoIndex(-1); }}
                aria-pressed={active}
                className={`inline-flex min-h-[44px] items-center rounded-full px-4 text-xs font-semibold transition-colors ${
                  active ? 'bg-[#0B4D32] text-white' : 'border border-line-strong bg-surface text-muted hover:text-ink'
                }`}
              >
                {c}
              </button>
            );
          })}
        </div>

        <div className="mt-8 columns-1 gap-6 sm:columns-2 lg:columns-3 [&>figure]:mb-6 [&>figure]:break-inside-avoid">
          {filteredPhotos.map((d) => {
            const idx = filteredPhotos.findIndex((x) => x.key === d.key);
            return (
              <figure key={d.key} className="flex flex-col overflow-hidden rounded-2xl border border-line bg-surface">
                <button
                  type="button"
                  onClick={() => setPhotoIndex(idx)}
                  className="group relative block w-full overflow-hidden bg-surface-muted text-left focus-visible:outline-2 focus-visible:outline-brand"
                  aria-label={`Open photograph: ${d.photo.alt}`}
                >
                  {/* eslint-disable-next-line @next/next/no-img-element */}
                  <img
                    src={d.photo.src}
                    alt={d.photo.alt}
                    width={d.photo.width}
                    height={d.photo.height}
                    loading="lazy"
                    className="h-auto w-full object-contain transition-transform duration-500 group-hover:scale-[1.02] motion-reduce:transition-none motion-reduce:transform-none"
                  />
                  <span className="absolute right-3 bottom-3 inline-flex h-11 w-11 items-center justify-center rounded-full bg-[#090D16]/80 text-white sm:opacity-0 sm:transition-opacity sm:group-hover:opacity-100" aria-hidden="true">
                    <LuMaximize2 className="h-4 w-4" />
                  </span>
                </button>
                <figcaption className="flex flex-1 flex-col p-5">
                  <span className="font-mono text-[11px] font-semibold uppercase tracking-wider text-brand">{d.collection}</span>
                  <p className="mt-2 text-sm font-medium leading-[1.7] text-ink break-words">{d.photo.caption || d.photo.alt}</p>
                </figcaption>
              </figure>
            );
          })}
        </div>

        <AkyLightbox
          slides={photoSlides}
          index={photoIndex >= 0 && photoIndex < photoSlides.length ? photoIndex : -1}
          onClose={() => setPhotoIndex(-1)}
          onIndexChange={setPhotoIndex}
        />
      </section>

      {/* ================= SECTION 2: DATABASE CATALOGUE REGISTER (130 PUBLISHED RECORDS) ================= */}
      <section aria-labelledby="catalogue-plates-h" className="border-t border-line pt-12">
        <div className="max-w-2xl">
          <p className="font-mono text-xs font-semibold uppercase tracking-[0.16em] text-brand">Governor’s Gallery Database Records</p>
          <h2 id="catalogue-plates-h" className="mt-2 font-serif text-2xl font-semibold text-ink sm:text-3xl">
            Published Catalogue Records ({items.length})
          </h2>
          <p className="mt-2 text-sm leading-[1.7] text-muted">
            Live records from the published governors_gallery register ({digitisedCount} with a digitised image file, {items.length - digitisedCount} with legacy image files pending digitisation). Unavailable files are shown honestly in archival housing — never replaced with stock images.
          </p>
        </div>

        {/* Filters: q (search), availability, year — reflected in URL */}
        <div className="mt-6 grid grid-cols-1 gap-4 rounded-2xl border border-line bg-surface p-4 sm:p-5 md:grid-cols-3">
          <div className="min-w-0">
            <label htmlFor="gallery-q" className="block font-mono text-[11px] font-semibold uppercase tracking-wider text-muted">
              Search
            </label>
            <div className="relative mt-1.5">
              <LuSearch className="pointer-events-none absolute left-3.5 top-1/2 h-4 w-4 -translate-y-1/2 text-muted" aria-hidden="true" />
              <input
                id="gallery-q"
                name="q"
                type="search"
                value={q}
                onChange={(e) => handleQChange(e.target.value)}
                placeholder="Search title or reference…"
                className="field-input w-full !pl-10"
              />
            </div>
          </div>

          <div className="min-w-0">
            <label htmlFor="availability" className="block font-mono text-[11px] font-semibold uppercase tracking-wider text-muted">
              Availability
            </label>
            <select
              id="availability"
              name="availability"
              value={availability}
              onChange={(e) => handleAvailabilityChange(e.target.value as Availability)}
              className="field-input mt-1.5 w-full"
            >
              <option value="all">All</option>
              <option value="digitised">With digitised image</option>
              <option value="pending">Pending digitisation</option>
            </select>
          </div>

          <div className="min-w-0">
            <label htmlFor="year" className="block font-mono text-[11px] font-semibold uppercase tracking-wider text-muted">
              <span className="inline-flex items-center gap-1.5"><LuCalendarDays className="h-3.5 w-3.5" aria-hidden="true" /> Year</span>
            </label>
            <select
              id="year"
              name="year"
              value={year}
              onChange={(e) => handleYearChange(e.target.value)}
              className="field-input mt-1.5 w-full"
            >
              <option value="all">All years</option>
              {years.map((y) => (
                <option key={y.year} value={y.year}>
                  {y.year}
                </option>
              ))}
            </select>
          </div>
        </div>

        <p className="mt-3 font-mono text-xs text-muted tabular" aria-live="polite">
          Showing {filteredCatalogue.length} of {items.length} published catalogue records
        </p>

        {items.length === 0 || filteredCatalogue.length === 0 ? (
          <EmptyArchiveState
            className="mt-8"
            icon={<LuImages className="h-6 w-6" />}
            title={
              items.length === 0
                ? 'No gallery records published yet'
                : availability === 'digitised'
                  ? 'No digitised image files linked in catalogue yet'
                  : 'No catalogue records match your filters'
            }
            description={
              items.length === 0
                ? 'Published photographs from the governor’s gallery will appear here.'
                : availability === 'digitised'
                  ? `All ${items.length} published governors_gallery records currently have legacy image paths pending digitisation (${items.length - digitisedCount} pending). Browse the verified digitised photographs above, or view all catalogue records.`
                  : 'Try clearing the year or availability filter, or searching a different reference.'
            }
            action={
              q || availability !== 'all' || year !== 'all' ? (
                <button type="button" onClick={clearCatalogueFilters} className="btn-primary">
                  Clear Filters
                </button>
              ) : undefined
            }
          />
        ) : (
          <div className="mt-8 grid grid-cols-1 gap-5 sm:grid-cols-2 lg:grid-cols-3 xl:grid-cols-4">
            {filteredCatalogue.map((it, i) => {
              const slideIdx = slideIndexById.get(it.id);
              const refLabel = it.legacy_id ? `IMG-${String(it.legacy_id).padStart(3, '0')}` : `NO. ${i + 1}`;
              return (
                <figure key={it.id} className="flex min-w-0 flex-col rounded-2xl border border-line bg-surface p-3">
                  {it.imageUrl ? (
                    <button
                      type="button"
                      onClick={() => setPlateLightboxIndex(slideIdx ?? -1)}
                      className="relative flex aspect-[4/3] w-full items-center justify-center overflow-hidden rounded-xl bg-surface-muted text-left focus-visible:outline-2 focus-visible:outline-brand"
                      aria-label={`Enlarge photograph record ${refLabel}`}
                    >
                      {/* eslint-disable-next-line @next/next/no-img-element */}
                      <img src={it.imageUrl} alt={it.title} loading="lazy" className="h-full w-full object-contain" />
                    </button>
                  ) : (
                    <div
                      className="flex aspect-[4/3] w-full flex-col items-center justify-center rounded-xl border border-line bg-surface-muted p-4 text-center"
                      role="img"
                      aria-label={`${refLabel} — catalogue record, image file pending digitisation`}
                    >
                      {/* eslint-disable-next-line @next/next/no-img-element */}
                      <img src={BRAND.crest} alt="" aria-hidden="true" loading="lazy" className="h-12 w-12 object-contain opacity-40" />
                      <p className="mt-3 font-mono text-[10px] font-semibold uppercase tracking-wider text-brand">{refLabel}</p>
                      <p className="mt-1 font-mono text-[10px] leading-relaxed text-muted">Image file pending digitisation</p>
                    </div>
                  )}

                  <figcaption className="mt-3 flex flex-1 flex-col px-1 pb-1">
                    <div className="flex flex-wrap items-center justify-between gap-x-2 gap-y-1">
                      <p className="min-w-0 font-serif text-sm font-semibold text-ink break-words">{it.title}</p>
                      <span className="font-mono text-[10px] font-semibold text-muted tabular">{refLabel}</span>
                    </div>
                    <p className="mt-1 font-mono text-[11px] text-muted tabular">
                      {it.created_at ? formatShortDate(it.created_at) : 'Date not recorded'}
                    </p>
                  </figcaption>
                </figure>
              );
            })}
          </div>
        )}

        <AkyLightbox
          slides={plateSlides}
          index={plateLightboxIndex >= 0 && plateLightboxIndex < plateSlides.length ? plateLightboxIndex : -1}
          onClose={() => setPlateLightboxIndex(-1)}
          onIndexChange={setPlateLightboxIndex}
        />
      </section>
    </div>
  );
}
