'use client';

import { useState } from 'react';
import { LuMaximize2 } from 'react-icons/lu';
import { AkyLightbox, type AkyLightboxSlide } from '@/components/public/aky-lightbox';

export function ProjectGalleryLightbox({
  photos,
  title,
}: {
  photos: { url: string; alt: string }[];
  title: string;
}) {
  const [index, setIndex] = useState(-1);
  const slides: AkyLightboxSlide[] = photos.map((p) => ({
    src: p.url,
    alt: p.alt || title,
    title,
    download: p.url,
  }));

  if (photos.length === 0) return null;

  return (
    <>
      <div className="mt-4 grid grid-cols-2 gap-4 sm:grid-cols-3">
        {photos.map((g, idx) => (
          <button
            key={`${g.url}-${idx}`}
            type="button"
            onClick={() => setIndex(idx)}
            aria-label={`Enlarge project photograph ${idx + 1}: ${title}`}
            className="group relative flex aspect-[4/3] w-full items-center justify-center overflow-hidden rounded-xl border border-line bg-surface-muted focus-visible:outline-2 focus-visible:outline-brand"
          >
            {/* eslint-disable-next-line @next/next/no-img-element */}
            <img
              src={g.url}
              alt={g.alt || title}
              loading="lazy"
              className="h-full w-full object-contain"
            />
            <span className="absolute right-2 bottom-2 inline-flex h-9 w-9 items-center justify-center rounded-full bg-[#090D16]/75 text-white transition-opacity group-hover:opacity-100 sm:opacity-90" aria-hidden="true">
              <LuMaximize2 className="h-4 w-4" />
            </span>
          </button>
        ))}
      </div>
      <AkyLightbox
        slides={slides}
        index={index >= 0 && index < slides.length ? index : -1}
        onClose={() => setIndex(-1)}
        onIndexChange={setIndex}
      />
    </>
  );
}
